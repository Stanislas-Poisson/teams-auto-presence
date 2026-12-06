import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPresence } from '../../src/content/presence'
import { DEFAULT_CONFIG, NS } from '../../src/shared/presence'

// 2026-12-07 is a Monday: the schedule of the default configuration gives "busy" at 10:00.
const WORKING = new Date(2026, 11, 7, 10, 0)
const LUNCH = new Date(2026, 11, 7, 12, 45)

function setup() {
  const posted: Record<string, unknown>[] = []
  const calls: { url: string; init: RequestInit }[] = []
  const clock = { now: WORKING }
  const answer = { ok: true, status: 200, statusText: 'OK' }
  const fetchMock = vi.fn((url: string, init: RequestInit) => {
    calls.push({ url, init })

    return Promise.resolve({ ...answer })
  })
  const presence = createPresence({
    fetch: fetchMock as unknown as typeof fetch,
    post: (message) => posted.push(message),
    now: () => clock.now,
    uuid: () => 'uuid-1',
  })

  // What Teams does once signed in: a request with the headers of the session.
  const sign = () =>
    presence.observe('https://teams.live.com/api/ping', {
      headers: {
        'x-skypetoken': 'token',
        'x-ms-endpoint-id': 'endpoint',
        'x-ms-session-id': 'session',
        'x-ms-client-version': '1.0',
      },
    })

  return { presence, posted, calls, clock, answer, sign, fetchMock }
}

const states = (posted: Record<string, unknown>[]) =>
  posted.filter((message) => message.type === 'state')

describe('the presence of a Teams page', () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(console, 'debug').mockImplementation(() => undefined)
  })

  it('waits for the token of Teams before it forces a status', async () => {
    const { presence, calls } = setup()

    await presence.checkAndApply()

    expect(calls).toHaveLength(0)
    expect(presence.state().skypeTokenCaptured).toBe(false)
  })

  it('forces the status of the schedule with the headers of the session', async () => {
    const { presence, calls, sign } = setup()
    sign()

    await presence.checkAndApply()

    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toBe(
      'https://teams.live.com/ups/global/v1/me/forceavailability/',
    )
    expect(calls[0]?.init.method).toBe('PUT')
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
      availability: 'Busy',
    })
    expect(calls[0]?.init.headers).toMatchObject({
      'x-skypetoken': 'token',
      'x-ms-endpoint-id': 'endpoint',
      'x-ms-session-id': 'session',
      'x-ms-client-version': '1.0',
      'x-ms-correlation-id': 'uuid-1',
    })
    expect(presence.state().lastApplied).toBe('busy')
  })

  it('reads the headers of a Headers object, and ignores what is not Teams', async () => {
    const { presence, calls } = setup()

    presence.observe('https://example.org/api', {
      headers: { 'x-skypetoken': 'other' },
    })
    presence.observe('https://teams.microsoft.com/api', {
      headers: new Headers({ 'x-skypetoken': 'token' }),
    })
    await presence.checkAndApply()

    expect(calls).toHaveLength(1)
    expect(calls[0]?.url.startsWith('https://teams.microsoft.com')).toBe(true)
  })

  it('forgets a token that Teams refuses, and warns', async () => {
    const { presence, answer, sign } = setup()
    sign()
    Object.assign(answer, {
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
    })

    await presence.checkAndApply()

    expect(presence.state().skypeTokenCaptured).toBe(false)
    expect(presence.state().lastApplied).toBeNull()
  })

  it('does not force anything when the extension is off', async () => {
    const { presence, calls, sign } = setup()
    sign()
    await presence.receive({
      ns: NS,
      type: 'config',
      payload: { config: DEFAULT_CONFIG, enabled: false, debugEnabled: false },
    })

    await presence.checkAndApply()

    expect(calls).toHaveLength(0)
  })

  it('follows the configuration that the bridge sends', async () => {
    const { presence, calls, sign } = setup()
    sign()
    await presence.receive({
      ns: NS,
      type: 'config',
      payload: {
        config: { ...DEFAULT_CONFIG, statusDuringWork: 'doNotDisturb' },
        enabled: true,
        debugEnabled: true,
      },
    })

    await presence.checkAndApply()

    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
      availability: 'DoNotDisturb',
    })
  })

  it('ignores the messages of another namespace', async () => {
    const { presence, calls, sign } = setup()
    sign()
    await presence.receive({
      ns: 'other',
      type: 'config',
      payload: { config: DEFAULT_CONFIG, enabled: false },
    })

    await presence.checkAndApply()

    expect(calls).toHaveLength(1)
  })

  describe('a change made in Teams', () => {
    const manual = (presence: ReturnType<typeof setup>['presence']) =>
      presence.observe(
        'https://teams.live.com/ups/global/v1/me/forceavailability/',
        {
          method: 'PUT',
          body: JSON.stringify({ availability: 'Away' }),
        },
      )

    it('pauses the automation', async () => {
      const { presence, calls, posted, sign } = setup()
      sign()
      manual(presence)

      await presence.checkAndApply()

      expect(calls).toHaveLength(0)
      expect(presence.state().paused).toBe(true)
      expect(states(posted).length).toBeGreaterThan(0)
    })

    it('stops at the next change of the schedule', async () => {
      const { presence, calls, clock, sign } = setup()
      sign()
      manual(presence)
      clock.now = LUNCH

      await presence.checkAndApply()

      expect(presence.state().paused).toBe(false)
      expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
        availability: 'Away',
      })
    })

    it('stops when the popup asks to resume', async () => {
      const { presence, calls, sign } = setup()
      sign()
      manual(presence)

      await presence.receive({
        ns: NS,
        type: 'action',
        name: 'resumeAutomation',
      })

      expect(presence.state().paused).toBe(false)
      expect(calls).toHaveLength(1)
    })

    it('is told in the log, with the status that Teams was given', () => {
      const { presence, posted } = setup()
      manual(presence)

      const lines = posted
        .filter((message) => message.type === 'log')
        .map((message) => String(message.text))

      expect(lines.some((line) => line.includes('Away'))).toBe(true)
    })
  })
})

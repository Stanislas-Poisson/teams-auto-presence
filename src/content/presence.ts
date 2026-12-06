import {
  DEFAULT_CONFIG,
  NS,
  PAYLOADS,
  PRESENCE_API,
  type PresenceConfig,
  type RuntimeState,
  STATIC_HEADERS,
  type Status,
  normalizeConfig,
  targetStatus,
} from '../shared/presence'

// What the script of the Teams page needs from the page, so that it is written once and tested without a browser.
export interface Page {
  // The fetch of the page as it was before the script wrapped it: the calls of the extension go through it, so that
  // the wrapper does not take them for a change that a person made.
  fetch: typeof fetch
  // Sends a message to the bridge (content/bridge.ts), which can read and write the storage.
  post: (message: Record<string, unknown>) => void
  now: () => Date
  uuid: () => string
}

// The settings that the bridge sends to the page: the schedule, whether the extension is on, and the debug flag.
interface PageConfig {
  config: PresenceConfig
  enabled: boolean
  debugEnabled: boolean
}

type Headers = Record<string, string> | { get(name: string): string | null }

const stamp = (date: Date): string => {
  const pad = (n: number): string => String(n).padStart(2, '0')

  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

// The presence of one page of Teams. The session that Teams opens gives a token and some headers: they are read on the
// requests that go by, and the call that sets the presence is made with them.
export function createPresence(page: Page) {
  let settings: PageConfig = {
    config: DEFAULT_CONFIG,
    enabled: true,
    debugEnabled: false,
  }
  let skypeToken: string | null = null
  let endpointId: string | null = null
  let sessionId: string | null = null
  let clientVersion: string | null = null
  let baseUrl: string | null = null
  let lastApplied: Status | null = null
  // A change made in Teams by a person stops the extension from forcing the status again until the schedule moves on to
  // another status: pausedTarget is the status of the schedule at the time of the pause.
  let paused = false
  let pausedTarget: Status | null = null

  const target = (): Status => targetStatus(settings.config, page.now())

  // The log: on the console of the page, and in the log of the extension (shown in its options when it is on).
  function say(level: 'info' | 'warn', text: string): void {
    const line = `[AutoPresence] ${stamp(page.now())} ${text}`

    if (level === 'warn') {
      console.warn(line)
    } else {
      console.info(line)
    }

    page.post({ ns: NS, type: 'log', text })
  }

  function debug(...args: unknown[]): void {
    if (settings.debugEnabled) {
      console.debug('[AutoPresence:DEBUG]', stamp(page.now()), ...args)
    }
  }

  function state(): RuntimeState {
    return {
      target: target(),
      lastApplied,
      paused,
      pausedTargetStatus: pausedTarget,
      skypeTokenCaptured: skypeToken !== null,
      updatedAt: page.now().getTime(),
    }
  }

  const broadcast = (): void => {
    page.post({ ns: NS, type: 'state', payload: state() })
  }

  function describeBody(body: unknown): string {
    try {
      const parsed = (typeof body === 'string' ? JSON.parse(body) : null) as {
        availability?: string
        activity?: string
      } | null

      if (!parsed?.availability) {
        return 'unknown'
      }

      return parsed.activity
        ? `${parsed.availability}/${parsed.activity}`
        : parsed.availability
    } catch {
      return 'unknown'
    }
  }

  // The headers of a request, as an object or as a Headers.
  function header(headers: Headers | undefined, name: string): string | null {
    if (!headers) {
      return null
    }

    if ('get' in headers && typeof headers.get === 'function') {
      return headers.get(name)
    }

    return (headers as Record<string, string>)[name] ?? null
  }

  // Looks at a request of the page before it goes: takes the token and the session, and notices a change of presence
  // made by Teams itself (the calls of the extension do not come through here).
  function observe(input: unknown, init: RequestInit = {}): void {
    try {
      const request = typeof input === 'object' && input !== null ? input : null
      const url =
        typeof input === 'string'
          ? input
          : ((request as Request | null)?.url ?? '')
      const headers = (init.headers ?? (request as Request | null)?.headers) as
        Headers | undefined
      const method = (
        init.method ??
        (request as Request | null)?.method ??
        'GET'
      ).toUpperCase()

      if (
        !url.includes('teams.live.com') &&
        !url.includes('teams.microsoft.com')
      ) {
        return
      }

      if (!baseUrl) {
        try {
          const parsed = new URL(url)
          baseUrl = `${parsed.protocol}//${parsed.host}`
        } catch {
          // A relative address has no host to keep.
        }
      }

      const token = header(headers, 'x-skypetoken')

      debug(
        `fetch intercepted - ${url}`,
        `x-skypetoken present: ${String(!!token)}`,
      )

      if (token && token !== skypeToken) {
        skypeToken = token
        say('info', 'skypetoken captured/refreshed.')
      }

      endpointId = header(headers, 'x-ms-endpoint-id') ?? endpointId
      sessionId = header(headers, 'x-ms-session-id') ?? sessionId
      clientVersion = header(headers, 'x-ms-client-version') ?? clientVersion

      if (method === 'PUT' && url.includes(PRESENCE_API)) {
        const body = init.body ?? null

        debug('External presence PUT intercepted -', url, 'body:', body)
        paused = true
        pausedTarget = target()
        say(
          'info',
          `Manual change detected (Teams sent ${describeBody(body)}), pausing auto re-application until the next schedule change or manual resume.`,
        )
        broadcast()
      }
    } catch (error) {
      debug('Fetch interceptor error -', (error as Error).message)
    }
  }

  // Forces a status with the API of Teams. Gives true when Teams accepted it.
  async function setPresence(status: Status): Promise<boolean> {
    if (!skypeToken) {
      say('warn', 'No skypetoken yet - waiting for the first Teams request.')

      return false
    }

    if (!baseUrl) {
      say('warn', 'baseUrl not resolved.')

      return false
    }

    const headers: Record<string, string> = {
      ...STATIC_HEADERS,
      'x-skypetoken': skypeToken,
    }

    if (endpointId) {
      headers['x-ms-endpoint-id'] = endpointId
    }

    if (sessionId) {
      headers['x-ms-session-id'] = sessionId
    }

    if (clientVersion) {
      headers['x-ms-client-version'] = clientVersion
    }

    headers['x-ms-correlation-id'] = page.uuid()
    headers['x-ms-request-id'] = ''
    headers['x-ms-object-id'] = ''

    const payload = PAYLOADS[status]

    debug(
      `PUT call ${baseUrl}${PRESENCE_API}`,
      `payload: ${JSON.stringify(payload)}`,
    )

    try {
      const response = await page.fetch(`${baseUrl}${PRESENCE_API}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        say('info', `Status set: ${status} (${String(response.status)})`)
        lastApplied = status

        return true
      }

      say(
        'warn',
        `API call failed: ${String(response.status)} ${response.statusText}`,
      )

      if (response.status === 401 || response.status === 403) {
        skypeToken = null
        say('warn', 'Invalid token, waiting for Teams to renew it.')
      }

      return false
    } catch (error) {
      say('warn', `Network error: ${(error as Error).message}`)

      return false
    }
  }

  // One turn of the loop: forces the status of the schedule, unless the extension is off or paused.
  async function checkAndApply(): Promise<void> {
    const wanted = target()

    if (!settings.enabled) {
      debug('The extension is off, nothing to do.')
      broadcast()

      return
    }

    if (paused) {
      if (wanted === pausedTarget) {
        say(
          'info',
          `Paused (manual change), current target: ${wanted}, nothing to do.`,
        )
        broadcast()

        return
      }

      say(
        'info',
        `Automatic resume - schedule change (new target: ${wanted}), ending pause.`,
      )
      paused = false
      pausedTarget = null
    }

    say(
      'info',
      `Check - target: ${wanted}, last applied: ${lastApplied ?? 'none'}`,
    )
    await setPresence(wanted)
    broadcast()
  }

  async function resume(): Promise<void> {
    paused = false
    pausedTarget = null
    say('info', 'Resume requested (popup), re-applying immediately.')
    await checkAndApply()
  }

  // A message of the bridge: the settings, or an action of the popup.
  async function receive(message: unknown): Promise<void> {
    const data = message as {
      ns?: string
      type?: string
      name?: string
      payload?: Partial<PageConfig>
    } | null

    if (data?.ns !== NS) {
      return
    }

    if (data.type === 'config' && data.payload) {
      settings = {
        config: normalizeConfig(data.payload.config),
        enabled: data.payload.enabled !== false,
        debugEnabled: data.payload.debugEnabled === true,
      }
      debug('Config received via the bridge -', settings)

      return
    }

    if (data.type === 'action' && data.name === 'resumeAutomation') {
      await resume()
    }
  }

  return { observe, checkAndApply, receive, state }
}

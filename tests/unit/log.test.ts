import { beforeEach, describe, expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => ({ data: {} as Record<string, unknown> }))

vi.mock('../../src/shared/storage', () => ({
  read: async (defaults: object) =>
    structuredClone({ ...defaults, ...storage.data }),
  write: async (patch: object) => {
    Object.assign(storage.data, structuredClone(patch))
  },
}))

const { log } = await import('../../src/shared/log')

const entries = () => (storage.data.debugLog as { msg: string }[]) ?? []
// A macrotask runs after every chained promise has settled.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('log', () => {
  // The log is off by default in the template: the tests turn it on.
  beforeEach(() => {
    storage.data = { debug: true }
  })

  it('keeps every entry written close together', async () => {
    log('a')
    log('b')
    log('c')
    await settle()
    expect(entries().map((entry) => entry.msg)).toEqual(['a', 'b', 'c'])
  })

  it('keeps the last 100 entries', async () => {
    for (let i = 0; i < 120; i += 1) {
      log(`entry ${String(i)}`)
    }

    await settle()
    expect(entries()).toHaveLength(100)
    expect(entries()[0]?.msg).toBe('entry 20')
  })

  it('writes nothing when the log is turned off, and keeps what was there', async () => {
    log('before')
    await settle()
    storage.data.debug = false
    log('after')
    await settle()
    expect(entries().map((entry) => entry.msg)).toEqual(['before'])
  })

  it('logs again when it is turned back on', async () => {
    storage.data.debug = false
    log('lost')
    await settle()
    storage.data.debug = true
    log('kept')
    await settle()
    expect(entries().map((entry) => entry.msg)).toEqual(['kept'])
  })

  it('writes nothing by default, and for a stored value that is not a boolean', async () => {
    storage.data = {}
    log('a')
    storage.data.debug = 'yes'
    log('b')
    await settle()
    expect(entries()).toHaveLength(0)
  })
})

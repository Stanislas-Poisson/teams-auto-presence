import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => ({
  data: {} as Record<string, unknown>,
  listener: undefined as
    undefined | ((changes: Record<string, unknown>) => void),
}))

vi.mock('../../src/shared/storage', () => ({
  read: async (defaults: object) => ({ ...defaults, ...storage.data }),
  write: async (patch: object) => {
    Object.assign(storage.data, patch)
  },
  onChanged: (callback: (changes: Record<string, unknown>) => void) => {
    storage.listener = callback
  },
}))

const { useLogStore } = await import('../../src/stores/log')

describe('log store', () => {
  beforeEach(() => {
    storage.data = {}
    setActivePinia(createPinia())
  })

  it('starts from the entries that are stored', async () => {
    storage.data = { debugLog: [{ ts: 1, msg: 'a' }] }
    const store = useLogStore()
    await store.start()

    expect(store.entries).toEqual([{ ts: 1, msg: 'a' }])
  })

  it('follows what the devtools page writes, and an emptied log', async () => {
    const store = useLogStore()
    await store.start()

    storage.listener?.({ debugLog: [{ ts: 2, msg: 'b' }] })
    expect(store.entries).toEqual([{ ts: 2, msg: 'b' }])

    storage.listener?.({ debugLog: undefined })
    expect(store.entries).toEqual([])
  })

  it('leaves the entries alone when another key changes', async () => {
    storage.data = { debugLog: [{ ts: 1, msg: 'a' }] }
    const store = useLogStore()
    await store.start()

    storage.listener?.({ nudgePx: 9 })
    expect(store.entries).toEqual([{ ts: 1, msg: 'a' }])
  })

  it('clears the log in the storage', async () => {
    storage.data = { debugLog: [{ ts: 1, msg: 'a' }] }
    await useLogStore().clear()

    expect(storage.data.debugLog).toEqual([])
  })
})

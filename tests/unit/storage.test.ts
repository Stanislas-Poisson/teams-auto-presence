import { beforeEach, describe, expect, it, vi } from 'vitest'

const area = vi.hoisted(() => ({
  data: {} as Record<string, unknown>,
  listeners: [] as ((
    changes: Record<string, { newValue?: unknown }>,
    area: string,
  ) => void)[],
}))

vi.mock('../../src/shared/browser', () => ({
  api: {
    storage: {
      local: {
        get: async (defaults: object) => ({ ...defaults, ...area.data }),
        set: async (patch: object) => {
          Object.assign(area.data, patch)
        },
      },
      onChanged: {
        addListener: (listener: (typeof area.listeners)[number]) => {
          area.listeners.push(listener)
        },
      },
    },
  },
}))

const { onChanged, read, write } = await import('../../src/shared/storage')

describe('storage', () => {
  beforeEach(() => {
    area.data = {}
    area.listeners = []
  })

  it('reads what was written over the defaults, and leaves the defaults alone', async () => {
    const defaults = { enabled: true, nudgePx: 3 }
    await write({ nudgePx: 7 })

    expect(await read(defaults)).toEqual({ enabled: true, nudgePx: 7 })
    expect(defaults).toEqual({ enabled: true, nudgePx: 3 })
  })

  it('tells the new value of the keys that changed in the local storage', () => {
    const calls: Record<string, unknown>[] = []
    onChanged((changes) => calls.push(changes))

    area.listeners[0]?.({ nudgePx: { newValue: 9 }, enabled: {} }, 'local')

    expect(calls).toEqual([{ nudgePx: 9, enabled: undefined }])
  })

  it('ignores the other storage areas', () => {
    const callback = vi.fn()
    onChanged(callback)

    area.listeners[0]?.({ nudgePx: { newValue: 9 } }, 'sync')

    expect(callback).not.toHaveBeenCalled()
  })
})

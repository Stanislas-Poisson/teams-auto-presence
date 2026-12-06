import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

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

const { useSettingsStore } = await import('../../src/stores/settings')

describe('settings store', () => {
  beforeEach(() => {
    storage.data = {}
    setActivePinia(createPinia())
  })

  it('starts from the defaults, then from the storage', async () => {
    storage.data = { enabled: false }
    const settings = useSettingsStore()
    await settings.start()
    expect(settings.enabled).toBe(false)
    expect(settings.locale).toBe('auto')
  })

  it('writes a change to the storage', async () => {
    const settings = useSettingsStore()
    await settings.start()
    settings.locale = 'en'
    await nextTick()
    expect(storage.data.locale).toBe('en')
  })

  it('follows a change made by another page, without writing it back', async () => {
    const settings = useSettingsStore()
    await settings.start()
    storage.listener?.({ enabled: false })
    await nextTick()
    await Promise.resolve()
    expect(settings.enabled).toBe(false)
    expect(storage.data).toEqual({})
  })
})

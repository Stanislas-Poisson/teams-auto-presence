import { defineStore } from 'pinia'
import { reactive, toRefs, watch } from 'vue'
import {
  DEFAULT_SETTINGS,
  type Settings,
  normalizeSettings,
} from '../shared/settings'
import { onChanged, read, write } from '../shared/storage'

// The settings of the extension. The state is the one of the page, in memory; the storage keeps it for the next visit
// and carries a change from one page to another (the options page changes a setting, the popup shows it).
// What a change says about the settings: the keys that are settings, and only those.
function pick(changes: Record<string, unknown>): Partial<Settings> {
  return Object.fromEntries(
    Object.entries(changes).filter(([key]) => key in DEFAULT_SETTINGS),
  ) as Partial<Settings>
}

export const useSettingsStore = defineStore('settings', () => {
  const state = reactive<Settings>({ ...DEFAULT_SETTINGS })
  // True while a change that came from the storage is applied: it must not be written back.
  let applying = false

  // Reads the storage once, then writes every change and follows the changes of the other pages.
  async function start(): Promise<void> {
    applying = true
    Object.assign(state, normalizeSettings(await read(DEFAULT_SETTINGS)))
    applying = false

    watch(state, () => {
      if (!applying) {
        // A plain copy: Firefox cannot store a reactive proxy, which the nested settings (the schedule) are.
        void write(JSON.parse(JSON.stringify(state)) as Settings)
      }
    })

    onChanged((changes) => {
      applying = true
      // A value that is not one of the choices gives the default, as when the storage is read.
      Object.assign(state, normalizeSettings({ ...state, ...pick(changes) }))
      // The watcher runs after this tick: the flag drops once it has seen the change.
      queueMicrotask(() => {
        applying = false
      })
    })
  }

  return { ...toRefs(state), start }
})

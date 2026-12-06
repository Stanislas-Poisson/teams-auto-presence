import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '../shared/browser'
import type { RuntimeState } from '../shared/presence'
import { onChanged, read } from '../shared/storage'
import { teamsUrls } from '../shared/teams'

// What the extension is doing on Teams, as the popup shows it: the state that the page of Teams reports (kept in the
// storage by content/bridge.ts), and whether the browser lets the extension work on Teams.
export const usePresenceStore = defineStore('presence', () => {
  const runtime = ref<RuntimeState | null>(null)
  // Chromium grants the access to Teams when the extension is installed; Firefox leaves it to the person.
  const access = ref(true)

  async function start(): Promise<void> {
    runtime.value = (
      await read<{ runtimeState: RuntimeState | null }>({ runtimeState: null })
    ).runtimeState
    access.value = await api.permissions.contains({ origins: teamsUrls() })

    onChanged((changes) => {
      if ('runtimeState' in changes) {
        runtime.value =
          (changes.runtimeState as RuntimeState | undefined) ?? null
      }
    })
  }

  // Asks for the access to Teams. The browser wants a click of the person for it. Gives whether it was granted.
  async function grantAccess(): Promise<boolean> {
    access.value = await api.permissions.request({ origins: teamsUrls() })

    return access.value
  }

  return { runtime, access, start, grantAccess }
})

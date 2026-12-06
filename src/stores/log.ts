import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { LogEntry } from '../shared/log'
import { onChanged, read, write } from '../shared/storage'

// The log of the extension, as the Debug view shows it: read once, then it follows what the devtools page writes.
export const useLogStore = defineStore('log', () => {
  const entries = ref<LogEntry[]>([])

  async function start(): Promise<void> {
    entries.value = (
      await read<{ debugLog: LogEntry[] }>({ debugLog: [] })
    ).debugLog
    onChanged((changes) => {
      if ('debugLog' in changes) {
        entries.value = (changes.debugLog as LogEntry[] | undefined) ?? []
      }
    })
  }

  async function clear(): Promise<void> {
    await write({ debugLog: [] })
  }

  return { entries, start, clear }
})

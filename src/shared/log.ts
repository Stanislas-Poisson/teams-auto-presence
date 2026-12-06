import { DEFAULT_SETTINGS, normalizeSettings } from './settings'
import { read, write } from './storage'

// A log for pages with no console to look at: it goes to the storage, the Debug view shows it, and `log()` writes
// nothing until the setting `debug` is on.
export interface LogEntry {
  ts: number
  msg: string
}

const LOG_MAX_ENTRIES = 100

// Reading, then writing, is a read-modify-write: two entries fired close together (which happens all the time here)
// can race, the second write overwriting the first before it lands. Chaining them one after the other loses none.
let queue: Promise<void> = Promise.resolve()

// Nothing is written when the log is turned off in the settings; what was logged before stays until it is cleared.
export function log(msg: string): void {
  queue = queue.then(async () => {
    const settings = normalizeSettings(await read(DEFAULT_SETTINGS))
    if (!settings.debug) {
      return
    }

    const { debugLog } = await read<{ debugLog: LogEntry[] }>({ debugLog: [] })
    debugLog.push({ ts: Date.now(), msg })

    if (debugLog.length > LOG_MAX_ENTRIES) {
      debugLog.splice(0, debugLog.length - LOG_MAX_ENTRIES)
    }

    await write({ debugLog })
  })
}

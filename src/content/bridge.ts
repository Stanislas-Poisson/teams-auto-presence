import { api } from '../shared/browser'
import { log } from '../shared/log'
import { NS, type RuntimeState } from '../shared/presence'
import { DEFAULT_SETTINGS, normalizeSettings } from '../shared/settings'
import { onChanged, read, write } from '../shared/storage'

// The script in the isolated world of the Teams page. It has chrome.storage and chrome.runtime, which the script of
// the page (content/main.ts, world MAIN) does not have, and it passes data across with window.postMessage, under NS:
//
//   the settings (storage)         -> main.ts   (type: config)
//   an action of the popup         -> main.ts   (type: action)
//   the state of main.ts           -> storage   (type: state), which the popup reads
//   a line of the log of main.ts   -> the log of the extension (type: log)
async function sendConfig(): Promise<void> {
  const settings = normalizeSettings(await read(DEFAULT_SETTINGS))

  window.postMessage(
    {
      ns: NS,
      type: 'config',
      payload: {
        config: settings.config,
        enabled: settings.enabled,
        debugEnabled: settings.debug,
      },
    },
    window.location.origin,
  )
}

void sendConfig()

// A change made in the options or in the popup reaches the page at once, without waiting for its next turn.
onChanged((changes) => {
  if ('config' in changes || 'enabled' in changes || 'debug' in changes) {
    void sendConfig()
  }
})

api.runtime.onMessage.addListener((message: unknown) => {
  const data = message as { ns?: string; type?: string; name?: string } | null

  if (data?.ns === NS && data.type === 'action') {
    window.postMessage(
      { ns: NS, type: 'action', name: data.name },
      window.location.origin,
    )
  }
})

window.addEventListener('message', (event) => {
  const data = event.data as {
    ns?: string
    type?: string
    text?: unknown
    payload?: RuntimeState
  } | null

  if (event.source !== window || data?.ns !== NS) {
    return
  }

  // The script of the page listens from its own load, which can come after the first message above.
  if (data.type === 'ready') {
    void sendConfig()
  } else if (data.type === 'state') {
    void write({ runtimeState: data.payload })
  } else if (data.type === 'log' && typeof data.text === 'string') {
    log(data.text)
  }
})

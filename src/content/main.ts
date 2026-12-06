import { NS } from '../shared/presence'
import { createPresence } from './presence'

// The script that runs in the page of Teams itself (world MAIN in the manifest). A script of the isolated world gets
// its own fetch, so wrapping it there would never see the requests of Teams: here `window` is the real one. In this
// world there is no chrome.* API: the settings and the actions come from content/bridge.ts through window.postMessage.
const CHECK_INTERVAL = 60_000
const ACTIVITY_INTERVAL = 90_000
// The first application waits for Teams to sign in, and for the bridge to bring the settings.
const FIRST_CHECK_DELAY = 8_000

const original = window.fetch.bind(window)
const presence = createPresence({
  fetch: original,
  post: (message) => {
    window.postMessage(message, window.location.origin)
  },
  now: () => new Date(),
  uuid: () => crypto.randomUUID(),
})

window.fetch = (input, init) => {
  presence.observe(input, init)

  return original(input, init)
}

window.addEventListener('message', (event) => {
  if (event.source === window) {
    void presence.receive(event.data)
  }
})

// The bridge may have sent the settings before this listener existed: ask again.
window.postMessage({ ns: NS, type: 'ready' }, window.location.origin)

// Teams goes to "Away" by itself when it sees no activity: a mouse move keeps it awake.
function simulateActivity(): void {
  document.dispatchEvent(
    new MouseEvent('mousemove', {
      bubbles: true,
      clientX: Math.floor(Math.random() * window.innerWidth),
      clientY: Math.floor(Math.random() * window.innerHeight),
    }),
  )
}

function start(): void {
  setTimeout(() => void presence.checkAndApply(), FIRST_CHECK_DELAY)
  setInterval(() => void presence.checkAndApply(), CHECK_INTERVAL)
  setInterval(simulateActivity, ACTIVITY_INTERVAL)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start)
} else {
  start()
}

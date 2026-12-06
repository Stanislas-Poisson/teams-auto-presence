// Helpers of the end-to-end tests: the built extension, loaded in a real browser.
//
//   BROWSER=chrome|edge|firefox npm run e2e      (default: chrome; the build of the browser must exist in dist/)
//
// The extension is loaded from its build folder, dist/<chromium|firefox>/, the same files as the zip of the store.
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { Browser, Builder } from 'selenium-webdriver'
import chrome from 'selenium-webdriver/chrome.js'
import edge from 'selenium-webdriver/edge.js'
import firefox from 'selenium-webdriver/firefox.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

export const browser = process.env.BROWSER || 'chrome'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Waits until check() returns something truthy, and returns it.
export async function waitFor(
  check,
  { timeout = 60_000, interval = 250, message = 'condition' } = {},
) {
  const end = Date.now() + timeout
  let last
  while (Date.now() < end) {
    try {
      last = await check()
      if (last) {
        return last
      }
    } catch (error) {
      last = error
    }
    await sleep(interval)
  }

  const detail = last instanceof Error ? ` (${last.message})` : ''

  throw new Error(`Timed out waiting for ${message}${detail}`)
}

// The build of the browser under test: Chrome and Edge run the chromium build.
function buildDir() {
  const build = browser === 'firefox' ? 'firefox' : 'chromium'
  const dir = path.join(root, 'dist', build)

  if (!fs.existsSync(path.join(dir, 'manifest.json'))) {
    throw new Error(`${dir} has no build: run npm run build first.`)
  }

  return dir
}

// The id Chromium gives to an unpacked extension: the hash of its path, written with the letters a-p.
function chromiumId(dir) {
  const hash = crypto
    .createHash('sha256')
    .update(dir)
    .digest('hex')
    .slice(0, 32)

  return [...hash]
    .map((char) => String.fromCharCode('a'.charCodeAt(0) + parseInt(char, 16)))
    .join('')
}

// Firefox gives a random address to each install: a fixed one is set for the id of the extension.
const FIREFOX_UUID = '5b8c1f0e-0000-4000-8000-000000000001'

function geckoId() {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(buildDir(), 'manifest.json'), 'utf8'),
  )

  return manifest.browser_specific_settings.gecko.id
}

// Chrome for Testing: the Chrome of a machine ignores --load-extension since Chrome 137 (the extension is then blocked,
// ERR_BLOCKED_BY_CLIENT). Without CHROME_BINARY, Selenium Manager takes the Chrome that is installed, and downloads
// Chrome for Testing only when there is none; a runner that has Chrome gives the path of Chrome for Testing here.
function chromeOptions(args) {
  const options = new chrome.Options()
    .addArguments(...args)
    .excludeSwitches('disable-extensions')

  if (process.env.CHROME_BINARY) {
    options.setChromeBinaryPath(process.env.CHROME_BINARY)
  } else {
    options.setBrowserVersion('stable')
  }

  return options
}

// A browser that ignores --load-extension answers a page of the extension with an error page that counts as loaded, and
// every test would then wait for its limit. The page tells where it is (getCurrentUrl gives the address that was asked).
async function assertExtensionLoaded(driver, base) {
  await driver.get(`${base}options/index.html`)

  const url = await driver.executeScript('return location.href')

  if (!url.startsWith(base)) {
    await driver.quit()
    throw new Error(`the extension is not loaded: the first page is ${url}`)
  }
}

// A copy of the build that also works on another host (http://localhost/*, for a fake Teams page): the host is added to
// the permissions and to the pages of the content scripts. The build of the store is not touched.
function withHost(dir, host) {
  const copy = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), 'extension-')),
  )
  fs.cpSync(dir, copy, { recursive: true })

  const file = path.join(copy, 'manifest.json')
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'))
  manifest.host_permissions.push(host)

  for (const script of manifest.content_scripts) {
    script.matches.push(host)
  }

  fs.writeFileSync(file, JSON.stringify(manifest, null, 2))

  return copy
}

// Starts the browser with the extension loaded, and returns the driver and the base address of its pages. With `host`,
// the extension also works on that host.
//
// On a busy runner a start can hang for good (a driver to download, a browser that does not answer), and the whole suite
// then waits for its limit. A start that does not answer in time is given up and tried again; a browser that answers too
// late is closed, so that nothing keeps the tests from ending.
const START_TIMEOUT = 90_000
const START_ATTEMPTS = 3

export async function launch(options = {}) {
  let lastError

  for (let attempt = 1; attempt <= START_ATTEMPTS; attempt++) {
    let abandoned = false
    const started = start(options)

    started.then(
      async (result) => {
        if (abandoned) {
          await quitBrowser(result.driver)
        }
      },
      () => {},
    )

    let timer

    try {
      return await Promise.race([
        started,
        new Promise((_, reject) => {
          timer = setTimeout(
            () =>
              reject(
                new Error(
                  `${browser} did not start in ${START_TIMEOUT / 1000}s`,
                ),
              ),
            START_TIMEOUT,
          )
        }),
      ])
    } catch (error) {
      abandoned = true
      lastError = error
      console.warn(
        `start ${attempt} of ${START_ATTEMPTS} failed: ${error.message}`,
      )
    } finally {
      clearTimeout(timer)
    }
  }

  throw lastError
}

async function start({ host } = {}) {
  const dir = host ? withHost(buildDir(), host) : buildDir()

  if (browser === 'firefox') {
    const options = new firefox.Options()
      .setBrowserVersion('stable')
      .addArguments('-headless')
      .setPreference(
        'extensions.webextensions.uuids',
        JSON.stringify({ [geckoId()]: FIREFOX_UUID }),
      )
    // geckodriver needs --allow-system-access to open the pages of the extension from the browser interface.
    const service = new firefox.ServiceBuilder().addArguments(
      '--allow-system-access',
    )
    const driver = await new Builder()
      .forBrowser(Browser.FIREFOX)
      .setFirefoxOptions(options)
      .setFirefoxService(service)
      .build()
    await driver.installAddon(dir, true)

    return { driver, base: `moz-extension://${FIREFOX_UUID}/` }
  }

  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--window-size=1280,900',
    `--load-extension=${dir}`,
    // Recent Chrome and Edge ignore --load-extension unless this feature is disabled.
    '--disable-features=DisableLoadExtensionCommandLineSwitch',
  ]
  // chromedriver starts the browser with --disable-extensions: excludeSwitches removes it.
  const driver =
    browser === 'edge'
      ? await new Builder()
          .forBrowser(Browser.EDGE)
          .setEdgeOptions(
            new edge.Options()
              .addArguments(...args)
              .excludeSwitches('disable-extensions')
              .setBrowserVersion('stable'),
          )
          .build()
      : await new Builder()
          .forBrowser(Browser.CHROME)
          .setChromeOptions(chromeOptions(args))
          .build()
  const base = `chrome-extension://${chromiumId(dir)}/`

  await assertExtensionLoaded(driver, base)

  return { driver, base }
}

// Opens a page of the extension and waits until the page has drawn its content (the element `ready`).
// Marionette refuses to navigate to a moz-extension address, so Firefox opens the tab from its own interface.
export async function openPage(driver, url, ready) {
  if (browser === 'firefox') {
    const known = await driver.getAllWindowHandles()
    await driver.setContext(firefox.Context.CHROME)
    await driver.executeScript(
      `const tab = gBrowser.addTab(arguments[0], { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
       gBrowser.selectedTab = tab;`,
      url,
    )
    await driver.setContext(firefox.Context.CONTENT)
    const handle = await waitFor(
      async () =>
        (await driver.getAllWindowHandles()).find((h) => !known.includes(h)),
      {
        message: 'the new tab',
      },
    )
    await driver.switchTo().window(handle)
  } else {
    await driver.switchTo().newWindow('tab')
    await driver.get(url)
  }
  await waitFor(
    async () =>
      await driver.executeScript(
        `return !!document.querySelector(arguments[0])`,
        ready,
      ),
    {
      message: `${url} to draw ${ready}`,
    },
  )
}

export async function quitBrowser(driver) {
  if (driver) {
    await driver.quit().catch(() => {})
  }
}

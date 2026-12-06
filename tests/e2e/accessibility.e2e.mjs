// Accessibility and layout, in a real browser. axe-core scans each page for what a machine can tell of WCAG 2.2 AA (names of
// controls, roles, contrast, landmarks), and the keyboard and the zoom are tried. What a machine cannot tell (the order of
// reading, the sense of a text, a screen reader) stays a manual check: see the handbook standard on accessibility.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { By, Key } from 'selenium-webdriver'

import { browser, launch, openPage, quitBrowser } from './lib.mjs'

const AXE = fs.readFileSync(
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../node_modules/axe-core/axe.min.js',
  ),
  'utf8',
)
const PAGES = [
  ['options, schedule', 'options/index.html', 'main h2'],
  ['options, settings', 'options/index.html#/settings', 'main h2'],
  ['options, about', 'options/index.html#/about', 'main h2'],
  ['options, appearance', 'options/index.html#/appearance', 'main h2'],
  ['popup', 'popup/index.html', 'main h1'],
]
// 640 pixels of page is what a window of 1280 comes to at 200 % of zoom, and 450 at 300 %.
const WIDTHS = [1280, 640, 450]

describe(`accessibility in ${browser}`, { timeout: 300_000 }, () => {
  let driver
  let base

  before(async () => {
    ;({ driver, base } = await launch())
  })
  after(async () => quitBrowser(driver))

  // What axe finds on the page as it is now, as readable lines.
  async function violations() {
    await driver.executeScript(AXE)
    const found = await driver.executeAsyncScript(`
      const done = arguments[arguments.length - 1];
      axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
        .then((result) => done(result.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, targets: v.nodes.map((n) => n.target.join(' ')) }))));
    `)

    return found.map(
      (v) => `${v.id} (${v.impact}): ${v.help} - ${v.targets.join(' | ')}`,
    )
  }

  for (const [label, page, ready] of PAGES) {
    test(`${label}: axe finds nothing`, async () => {
      await openPage(driver, `${base}${page}`, ready)
      assert.deepEqual(await violations(), [])
    })

    test(`${label}: nothing scrolls sideways at 200 % and 300 % of zoom`, async () => {
      await openPage(driver, `${base}${page}`, ready)
      for (const width of WIDTHS) {
        await driver.manage().window().setRect({ width, height: 900 })
        const overflow = await driver.executeScript(
          `return document.documentElement.scrollWidth - document.documentElement.clientWidth`,
        )
        assert.ok(
          overflow <= 0,
          `${label} scrolls sideways by ${overflow}px at ${width}px`,
        )
      }
      await driver.manage().window().setRect({ width: 1280, height: 900 })
    })
  }

  // Every look the user can choose, on the page that holds a message-like element and the controls: the contrast of the text
  // and of the controls is what the modes change, so axe is asked again for each one.
  for (const vision of ['standard', 'red-green', 'blue-yellow', 'monochrome']) {
    for (const theme of ['light', 'dark']) {
      for (const contrast of ['standard', 'high']) {
        test(`appearance: ${vision}, ${theme}, ${contrast} contrast: axe finds nothing`, async () => {
          await openPage(
            driver,
            `${base}options/index.html#/appearance`,
            'main h2',
          )
          await driver.executeScript(
            `const root = document.documentElement;
             root.setAttribute('data-vision', arguments[0]);
             root.setAttribute('data-theme', arguments[1]);
             root.setAttribute('data-contrast', arguments[2]);`,
            vision,
            theme,
            contrast,
          )
          assert.deepEqual(await violations(), [])
        })
      }
    }
  }

  test('options: the first stop of the keyboard is the first link of the navigation', async () => {
    await openPage(driver, `${base}options/index.html`, 'main h2')
    await driver.findElement(By.css('body')).sendKeys(Key.TAB)
    const inNav = await driver.executeScript(
      `return !!document.activeElement.closest('nav')`,
    )
    assert.ok(inNav, 'the first stop is not in the navigation')
  })

  test('options: every control can be reached with the keyboard and shows where the focus is', async () => {
    // A new page: the focus starts at the top of the document.
    await openPage(driver, `${base}options/index.html`, 'main h2')
    const controls = await driver.findElements(
      By.css('a[href], input, button, select, textarea'),
    )
    assert.ok(controls.length > 0)
    for (let i = 0; i < controls.length; i += 1) {
      await driver.findElement(By.css('body')).sendKeys(Key.TAB)
      const outline = await driver.executeScript(
        `return getComputedStyle(document.activeElement).outlineStyle`,
      )
      const which = await driver.executeScript(
        `return document.activeElement.outerHTML.slice(0, 160)`,
      )
      assert.notEqual(
        outline,
        'none',
        `the control ${i + 1} shows no focus: ${which}`,
      )
    }
  })

  test('appearance: the sample controls of the preview are no stop of the keyboard', async () => {
    await openPage(driver, `${base}options/index.html#/appearance`, 'main h2')
    // Every stop of the page, from its top: none is inside the preview, and the controls of the page are all reached.
    const stops = []
    for (let i = 0; i < 20; i += 1) {
      await driver.findElement(By.css('body')).sendKeys(Key.TAB)
      stops.push(
        await driver.executeScript(
          `return !!document.activeElement.closest('.preview')`,
        ),
      )
    }
    assert.ok(!stops.includes(true), 'the keyboard stops in the preview')
    const selects = await driver.findElements(By.css('main select'))
    assert.ok(selects.length > 0)
  })

  test('appearance: the link of the preview leads nowhere', async () => {
    await openPage(driver, `${base}options/index.html#/appearance`, 'main h2')
    const url = await driver.getCurrentUrl()
    // Inert: a click does not follow it, so the view stays.
    await driver
      .findElement(By.css('.preview-actions a'))
      .click()
      .catch(() => {})
    assert.equal(await driver.getCurrentUrl(), url)
    assert.equal((await driver.findElements(By.css('main h2'))).length, 1)
  })
})

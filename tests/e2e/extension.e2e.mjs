// The extension in a real browser: the pages draw, the schedule is checked and kept in the storage, the other pages show
// what one page wrote, and the language follows the setting.
import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'

import { By } from 'selenium-webdriver'

import { browser, launch, openPage, quitBrowser, waitFor } from './lib.mjs'

describe(`the extension in ${browser}`, { timeout: 300_000 }, () => {
  let driver
  let base

  before(async () => {
    ;({ driver, base } = await launch())
  })
  after(async () => quitBrowser(driver))

  // What the storage holds, read from the page of the extension.
  const stored = () =>
    driver.executeAsyncScript(`
      const done = arguments[arguments.length - 1];
      (globalThis.browser ?? chrome).storage.local.get(null).then(done);
    `)

  const value = (id) => driver.findElement(By.id(id)).getAttribute('value')

  // Types a time in a field and says it, as a person would.
  const setValue = (id, text) =>
    driver.executeScript(
      `const field = document.getElementById(arguments[0]);
       field.value = arguments[1];
       field.dispatchEvent(new Event('input', { bubbles: true }));
       field.dispatchEvent(new Event('change', { bubbles: true }));`,
      id,
      text,
    )

  const root = (attribute) =>
    driver.executeScript(
      `return document.documentElement.getAttribute(arguments[0])`,
      attribute,
    )

  test('the options page draws the schedule, with the default times and statuses', async () => {
    await openPage(driver, `${base}options/index.html`, 'main h2')
    await waitFor(async () => (await value('workStart')) === '09:00', {
      message: 'the default start of the day',
    })

    assert.equal(await value('lunchStart'), '12:00')
    assert.equal(await value('lunchEnd'), '13:00')
    assert.equal(await value('workEnd'), '17:00')
    assert.equal(await value('statusDuringWork'), 'busy')
    assert.equal(await value('statusDuringLunch'), 'away')
    assert.equal(await value('statusAfterWork'), 'offline')
    assert.equal((await driver.findElements(By.css('header nav a'))).length, 4)
  })

  test('the current view is marked for a screen reader', async () => {
    const current = await driver.findElement(
      By.css('header nav a[aria-current="page"]'),
    )
    assert.ok((await current.getText()).length > 0)
  })

  test('a schedule that is not in order is refused, and nothing is stored', async () => {
    await openPage(driver, `${base}options/index.html`, 'main h2')
    await waitFor(async () => (await value('workStart')) === '09:00', {
      message: 'the schedule',
    })

    await setValue('lunchStart', '07:00')
    await driver.findElement(By.id('save')).click()

    await waitFor(
      async () => (await driver.findElements(By.id('error'))).length === 1,
      { message: 'the error' },
    )
    assert.equal((await stored()).config, undefined)
  })

  test('the schedule and the statuses are saved, and the defaults come back', async () => {
    await openPage(driver, `${base}options/index.html`, 'main h2')
    await waitFor(async () => (await value('workStart')) === '09:00', {
      message: 'the schedule',
    })

    await setValue('workStart', '09:15')
    await setValue('statusDuringWork', 'doNotDisturb')
    await driver.findElement(By.id('save')).click()
    await waitFor(
      async () => {
        const { config } = await stored()

        return (
          config?.schedule.workStart.h === 9 &&
          config.schedule.workStart.m === 15 &&
          config.statusDuringWork === 'doNotDisturb'
        )
      },
      { message: 'the saved schedule' },
    )

    await driver.findElement(By.id('reset')).click()
    await waitFor(
      async () => (await stored()).config?.statusDuringWork === 'busy',
      { message: 'the default configuration' },
    )
    await waitFor(async () => (await value('workStart')) === '09:00', {
      message: 'the default start of the day in the field',
    })
  })

  test('another view is shown from the navigation, and the address follows', async () => {
    const links = await driver.findElements(By.css('header nav a'))
    await links[links.length - 1].click()
    await waitFor(
      async () => (await driver.getCurrentUrl()).endsWith('#/about'),
      { message: 'the address of the view' },
    )
  })

  test('the automation is turned off from the settings, and the popup says it', async () => {
    await openPage(driver, `${base}options/index.html#/settings`, 'main h2')
    const toggle = await waitFor(
      async () =>
        (await driver.findElements(By.css('input[name="enabled"]')))[0],
      { message: 'the switch' },
    )
    await toggle.click()
    await waitFor(async () => (await stored()).enabled === false, {
      message: 'the setting to be stored',
    })

    await openPage(driver, `${base}popup/index.html`, 'main h1')
    await waitFor(
      async () => (await driver.findElements(By.id('off'))).length === 1,
      { message: 'the notice that the automation is off' },
    )

    await openPage(driver, `${base}options/index.html#/settings`, 'main h2')
    await (
      await waitFor(
        async () =>
          (await driver.findElements(By.css('input[name="enabled"]')))[0],
        { message: 'the switch' },
      )
    ).click()
    await waitFor(async () => (await stored()).enabled === true, {
      message: 'the automation to be on again',
    })
  })

  test('the popup says that no session of Teams was captured, and has nothing to resume', async () => {
    await openPage(driver, `${base}popup/index.html`, 'main h1')
    await waitFor(
      async () =>
        (await driver.findElement(By.id('tokenText')).getText()) ===
        'not captured',
      { message: 'the state of the session' },
    )

    assert.equal((await driver.findElements(By.id('pauseBanner'))).length, 0)
    assert.equal(
      await driver.findElement(By.id('resume')).getAttribute('disabled'),
      'true',
    )
  })

  test('the choice of the language is kept, and the page follows it', async () => {
    await openPage(driver, `${base}options/index.html#/settings`, 'main h2')
    await driver.findElement(By.css('#locale option[value="fr"]')).click()

    await waitFor(async () => (await root('lang')) === 'fr', {
      message: 'lang fr',
    })
    assert.equal(await root('dir'), 'ltr')
    assert.equal((await stored()).locale, 'fr')

    // Read again from the storage, not from the page that was just changed.
    await driver.navigate().refresh()
    await waitFor(
      async () =>
        (await driver.findElement(By.css('main h2')).getText()) === 'Réglages',
      { message: 'the title in French' },
    )

    await driver.findElement(By.css('#locale option[value="auto"]')).click()
    await waitFor(async () => (await stored()).locale === 'auto', {
      message: 'the setting to follow the browser',
    })
  })

  test('the log is off by default, and its view is in the navigation whether it is on or off', async () => {
    await openPage(driver, `${base}options/index.html#/settings`, 'main h2')
    assert.equal((await stored()).debug ?? false, false)
    const inNavigation = async () =>
      (await driver.findElements(By.css('nav a[href$="/debug"]'))).length
    assert.equal(await inNavigation(), 1)
    await driver.findElement(By.css('input[name="debug"]')).click()
    await waitFor(async () => (await stored()).debug === true, {
      message: 'the log to be turned on',
    })
    assert.equal(await inNavigation(), 1)
    await driver.findElement(By.css('input[name="debug"]')).click()
    await waitFor(async () => (await stored()).debug === false, {
      message: 'the log to be turned off again',
    })
    assert.equal(await inNavigation(), 1)
  })

  // The knob of a switch is moved by a transform: it goes the way of the reading, so to the left in a right-to-left page.
  test('the knob of a switch stays in its track in a right-to-left page', async () => {
    await openPage(driver, `${base}options/index.html#/settings`, 'main h2')
    // Without the transition of the knob, the style that is read is the final one, not one on the way.
    await driver.executeScript(`
      const style = document.createElement('style');
      style.textContent = '*, *::before { transition: none !important; }';
      document.head.append(style);
    `)
    const knobShift = () =>
      driver.executeScript(`
        const sw = document.querySelector('input.switch[name="enabled"]');
        const transform = getComputedStyle(sw, '::before').transform;
        if (transform === 'none') {
          return 0;
        }

        return new DOMMatrix(transform).m41;
      `)
    const toggle = await driver.findElement(
      By.css('input.switch[name="enabled"]'),
    )
    // The state of the switch depends on the tests before: it is put on.
    if (!(await toggle.isSelected())) {
      await toggle.click()
    }
    const right = await knobShift()
    assert.ok(right > 0, `the knob does not move to the right (${right})`)

    await driver.executeScript(`document.documentElement.dir = 'rtl'`)
    const left = await knobShift()
    assert.ok(left < 0, `the knob does not move to the left (${left})`)
  })
})

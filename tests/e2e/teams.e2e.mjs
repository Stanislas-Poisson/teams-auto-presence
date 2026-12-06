// The extension on a fake Teams page: it takes the token, forces the status of the schedule with it, shows its state in
// the popup, pauses when a status is set in Teams, and takes over again when the popup asks. The build of the store is
// used, with http://localhost added to the pages it works on.
import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'

import { By } from 'selenium-webdriver'

import { startFakeTeams } from './fake-teams.mjs'
import { browser, launch, openPage, quitBrowser, waitFor } from './lib.mjs'

describe(`the extension on Teams in ${browser}`, { timeout: 300_000 }, () => {
  let driver
  let base
  let teams
  let teamsTab
  let popupTab

  before(async () => {
    teams = await startFakeTeams()
    ;({ driver, base } = await launch({ host: 'http://localhost/*' }))
  })
  after(async () => {
    await quitBrowser(driver)
    await teams?.close()
  })

  const text = async (id) =>
    (await driver.findElement(By.id(id)).getText()).trim()
  const visible = async (id) =>
    (await driver.findElements(By.id(id))).length === 1

  test('the Teams page is reached, with a status for every time slot', async () => {
    // One status for every time slot, so that the test does not depend on the hour or the day.
    await openPage(driver, `${base}options/index.html`, 'main h2')
    const config = {
      schedule: {
        workStart: { h: 8, m: 45 },
        lunchStart: { h: 12, m: 30 },
        lunchEnd: { h: 13, m: 30 },
        workEnd: { h: 16, m: 45 },
      },
      statusDuringWork: 'doNotDisturb',
      statusDuringLunch: 'doNotDisturb',
      statusAfterWork: 'doNotDisturb',
    }
    await driver.executeAsyncScript(
      `const done = arguments[arguments.length - 1];
       (globalThis.browser ?? chrome).storage.local.set({ config: arguments[0] }).then(() => done(true));`,
      config,
    )

    await driver.switchTo().newWindow('tab')
    teamsTab = await driver.getWindowHandle()
    await driver.get(teams.url)
    await waitFor(async () => (await text('ready')) === 'ready', {
      message: 'the fake Teams page',
    })
  })

  test('the status of the schedule is forced with the captured token', async () => {
    // The first application comes 8 seconds after the load.
    const call = await waitFor(() => teams.presenceCalls[0], {
      timeout: 40_000,
      message: 'the first presence call',
    })

    assert.deepEqual(call.body, { availability: 'DoNotDisturb' })
    assert.equal(call.headers['x-skypetoken'], 'fake-skype-token')
    assert.equal(call.headers['x-ms-endpoint-id'], 'endpoint-1')
    assert.equal(call.headers['x-ms-session-id'], 'session-1')
  })

  test('the popup shows the session and the status', async () => {
    await openPage(driver, `${base}popup/index.html`, 'main h1')
    popupTab = await driver.getWindowHandle()
    await waitFor(async () => (await text('tokenText')) === 'captured', {
      message: 'the session in the popup',
    })

    assert.equal(await text('target'), 'Do not disturb')
    assert.equal(await text('lastApplied'), 'Do not disturb')
    assert.equal(await visible('pauseBanner'), false)
  })

  test('a change made in Teams pauses the automation, and the popup resumes it', async () => {
    await driver.switchTo().window(teamsTab)
    await driver.executeScript('window.__manualPresence()')

    await driver.switchTo().window(popupTab)
    await waitFor(() => visible('pauseBanner'), { message: 'the pause notice' })

    const before = teams.presenceCalls.length
    await driver.findElement(By.id('resume')).click()

    await waitFor(() => teams.presenceCalls.length > before, {
      message: 'the presence call after the resume',
    })
    await waitFor(async () => !(await visible('pauseBanner')), {
      message: 'the pause notice to go',
    })
    assert.deepEqual(teams.presenceCalls.at(-1).body, {
      availability: 'DoNotDisturb',
    })
  })
})

// Run with the Auth emulator and a Vite emulator preview on ports 9099 and 4173.
// Set AGENTLEMON_PLAYWRIGHT to the path of a standalone Playwright installation.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'

const { chromium, devices, webkit } = createRequire(import.meta.url)(
  process.env.AGENTLEMON_PLAYWRIGHT || 'playwright',
)
const preview = process.env.AGENTLEMON_PREVIEW || 'http://127.0.0.1:4173'
const attemptLimit = 15_000
const email = `phone-audit-${Date.now()}@example.test`
const googleEmail = `google-${email}`
const password = 'a-practice-password'

const account = await fetch(
  'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key',
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  },
)
assert.ok(account.ok, 'The Auth emulator must accept the test account')

for (const [device, engine] of [
  ['iPhone 13', webkit],
  ['Pixel 7', chromium],
]) {
  test(device, { concurrency: 4 }, async (deviceTest) => {
    const browser = await engine.launch()
    deviceTest.after(() => browser.close())

    await deviceTest.test(
      'a new consent link on the same page is read',
      async (t) => {
        const context = await browser.newContext(devices[device])
        t.after(() => context.close())
        const page = await context.newPage()
        await page.route('**/connect/describe', (route) => {
          assert.equal(route.request().postDataJSON().r, 'next')
          return route.fulfill({
            json: {
              host: 'practice.example.test',
              name: 'Practice client',
              loopback: false,
              scopes: [],
            },
          })
        })
        await page.goto(preview + '/connect')
        await page.getByRole('alert').waitFor()
        await page.evaluate(() => {
          window.location.hash = 'r=next'
        })
        await page.getByText('practice.example.test', { exact: true }).waitFor()
      },
    )

    await deviceTest.test(
      'a malformed consent response shows an error',
      async (t) => {
        const context = await browser.newContext(devices[device])
        t.after(() => context.close())
        const page = await context.newPage()
        await page.route('**/connect/describe', (route) =>
          route.fulfill({ json: { host: 'practice.example.test' } }),
        )
        await page.goto(preview + '/connect#r=malformed')
        const error = page.getByRole('alert')
        await error.waitFor({ timeout: attemptLimit })
        assert.match(
          await error.innerText(),
          /Could not load the connection request/,
        )
      },
    )

    await Promise.all(
      ['site', 'consent'].flatMap((flow) =>
        ['email', 'google', 'blocked', 'slow email', 'slow Google'].map(
          (scenario) =>
            deviceTest.test(`${flow}: ${scenario}`, async (scenarioTest) => {
              const context = await browser.newContext(devices[device])
              scenarioTest.after(() => context.close())
              if (scenario === 'blocked')
                await context.addInitScript(() => {
                  window.open = () => null
                })
              if (scenario === 'slow email')
                await context.route('**/accounts:signInWithPassword*', () => {})
              if (scenario === 'slow Google')
                await context.route('**/emulator/auth/handler*', () => {})

              const page = await context.newPage()
              if (flow === 'consent') {
                await page.route('**/connect/describe', (route) =>
                  route.fulfill({
                    json: {
                      host: 'practice.example.test',
                      name: 'Practice client',
                      loopback: false,
                      scopes: ['items:read', 'items:write'],
                    },
                  }),
                )
              }

              await page.goto(
                preview + (flow === 'consent' ? '/connect#r=practice' : '/'),
                {
                  waitUntil: 'domcontentloaded',
                },
              )
              if (flow === 'site')
                await page
                  .getByRole('button', { name: 'Menu', exact: true })
                  .click()
              const entry =
                flow === 'site'
                  ? page.getByRole('dialog', { name: 'Menu', exact: true })
                  : page.getByRole('main')
              await entry
                .getByRole('button', { name: 'Sign in', exact: true })
                .click()

              const dialog = page.getByRole('dialog', {
                name: 'Sign in to AgentLemon',
              })
              const usingEmail = scenario.toLowerCase().includes('email')
              if (usingEmail) {
                await dialog.getByLabel('Email', { exact: true }).fill(email)
                await dialog
                  .getByLabel('Password', { exact: true })
                  .fill(password)
              }
              const popupPromise =
                scenario === 'google'
                  ? page.waitForEvent('popup', { timeout: attemptLimit })
                  : null
              await dialog
                .getByRole('button', {
                  name: usingEmail ? 'Sign in' : 'Continue with Google',
                  exact: true,
                })
                .click()
              const began = Date.now()

              if (popupPromise) {
                const popup = await popupPromise
                const existing = popup.getByText(googleEmail, { exact: true })
                const create = popup.getByText('Add new account')
                await existing.or(create).first().waitFor({ timeout: 5_000 })
                if (await existing.isVisible()) await existing.click()
                else {
                  await create.click()
                  await popup
                    .getByLabel('Email', { exact: true })
                    .fill(googleEmail)
                  await popup
                    .getByRole('button', { name: 'Sign in with Google.com' })
                    .click()
                }
              }

              if (scenario === 'email' || scenario === 'google') {
                const signedIn =
                  flow === 'consent'
                    ? page.getByRole('button', { name: 'Allow', exact: true })
                    : page.getByRole('button', { name: /^Account:/ })
                await signedIn.waitFor({ timeout: attemptLimit })
                await dialog.waitFor({ state: 'hidden', timeout: attemptLimit })
                assert.ok(await signedIn.isEnabled())
              } else {
                const error = dialog.getByRole('alert')
                await error.waitFor({ timeout: attemptLimit })
                assert.match(
                  await error.innerText(),
                  scenario === 'blocked'
                    ? /blocked the Google window/
                    : /did not finish/,
                )
              }
              const elapsed = Date.now() - began
              scenarioTest.diagnostic(`Terminal state in ${elapsed} ms`)
              assert.ok(
                elapsed < attemptLimit,
                `The attempt took ${elapsed} ms`,
              )
            }),
        ),
      ),
    )
  })
}

import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'

const { chromium } = createRequire(import.meta.url)(
  process.env.AGENTLEMON_PLAYWRIGHT || 'playwright',
)
const preview = process.env.AGENTLEMON_PREVIEW || 'http://127.0.0.1:4173'

test('the not-found page links directly to the agent catalog', async (t) => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.goto(preview + '/missing-practice-route')
  await page.getByRole('link', { name: 'Browse agents' }).click()
  await page
    .getByRole('heading', { name: 'Explore agents', level: 1, exact: true })
    .waitFor()
  assert.equal(new URL(page.url()).pathname, '/agents')
})

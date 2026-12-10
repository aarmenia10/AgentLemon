// Run against the emulator preview with Auth and Firestore emulators running.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const { chromium } = createRequire(import.meta.url)(
  process.env.AGENTLEMON_PLAYWRIGHT || 'playwright',
)
const preview = process.env.AGENTLEMON_PREVIEW || 'http://127.0.0.1:4173'
const projectId = 'demo-agentlemon'
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099')
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080')
const app = initializeApp({ projectId })
const accounts = getAuth(app)
const db = getFirestore(app)

for (const width of [1440, 375]) {
  test(`Enterprise landing and account actions at ${width}px`, async (t) => {
    const browser = await chromium.launch({
      channel: process.env.CHROME_CHANNEL,
    })
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    page.setDefaultTimeout(12000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const domain = `company-${width}-${Date.now()}.example`
    const email = 'employee@' + domain
    const password = 'a-practice-password'
    const { uid } = await accounts.createUser({ email, password })
    const org = db.collection('enterprise_orgs').doc(domain)
    const membership = org.collection('members').doc(uid)
    const request = org.collection('requests').doc(uid)
    await org.set({ name: 'Practice company' })
    await page.addInitScript((id) => {
      localStorage.setItem(
        'agentlemon.profile.' + id,
        JSON.stringify({ welcomed: true }),
      )
    }, uid)

    const main = page.getByRole('main')
    const button = (name) => main.getByRole('button', { name, exact: true })
    const link = (name) => main.getByRole('link', { name, exact: true })
    const hero = main.getByRole('heading', {
      level: 1,
      name: 'A private library for your team’s AI agents and skills',
    })
    const sample = main.getByRole('region', { name: 'Sample company library' })
    const demo = link('Try a demo workspace')
    const back = link('Back to AgentLemon Enterprise')
    const open = link('Open your workspace')
    const join = button('Request workspace access')
    const pending = main.getByText(
      /Waiting for your company administrator’s approval/,
    )
    async function checkLanding() {
      await hero.waitFor()
      assert.equal(await sample.getByRole('listitem').count(), 3)
      assert.equal(await sample.getByText('Skill', { exact: true }).count(), 2)
      assert.equal(await sample.getByText('Agent', { exact: true }).count(), 1)
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      )
      const title = await hero.boundingBox()
      const card = await sample.boundingBox()
      assert.ok(
        width === 375
          ? card.y >= title.y + title.height
          : card.x >= title.x + title.width,
      )
      await demo.waitFor()
      const walkthrough = button('Book a walkthrough')
      await walkthrough.click()
      const dialog = page.getByRole('dialog', { name: 'Request a Demo' })
      await dialog.getByRole('button', { name: 'Close demo request' }).click()
      assert.ok(
        await walkthrough.evaluate((el) => el === document.activeElement),
      )
    }

    await page.goto(preview + '/enterprise')
    await checkLanding()
    await button('Register your company').click()
    await page
      .getByRole('dialog', { name: 'Create your account' })
      .getByRole('button', { name: 'Close', exact: true })
      .click()
    await demo.click()
    await main.getByRole('heading', { name: 'Enterprise Demo' }).waitFor()
    await button('Register company').waitFor()
    await back.click()
    await button('Employee sign in').click()
    const auth = page.getByRole('dialog', { name: 'Sign in to AgentLemon' })
    await auth.getByLabel('Email', { exact: true }).fill(email)
    await auth.getByLabel('Password', { exact: true }).fill(password)
    await auth.getByRole('button', { name: 'Sign in', exact: true }).click()

    await button('Send verification email').waitFor()
    await checkLanding()
    assert.equal(await button('Employee sign in').count(), 0)
    assert.equal(await open.count(), 0)
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().includes('accounts:sendOobCode') && response.ok(),
      ),
      button('Send verification email').click(),
    ])
    await demo.click()
    await button('Send verification email').waitFor()
    await back.click()
    await accounts.updateUser(uid, { emailVerified: true })
    await button('I have verified my email').click()
    await join.waitFor()
    await checkLanding()
    await link('Register your company').click()
    await main.getByLabel('Company name').fill('Practice company')
    await button('Generate verification challenge').click()
    const record = main.getByText(/^Value: agentforce-enterprise=/)
    await record.waitFor()
    const token = await record.textContent()
    await back.click()
    await link('Continue company setup').click()
    assert.equal(await record.textContent(), token)
    await back.click()
    await join.click()
    await pending.waitFor()
    assert.equal((await request.get()).data().email, email)

    let release
    const hold = new Promise((resolve) => {
      release = resolve
    })
    await page.route('**/accounts:lookup*', async (route) => {
      await hold
      await route.continue()
    })
    await page.reload({ waitUntil: 'domcontentloaded' })
    try {
      await main.getByText('Restoring session…').waitFor()
      assert.equal(await button('Employee sign in').count(), 0)
      assert.equal(await demo.count(), 0)
      assert.equal(await open.count(), 0)
    } finally {
      release()
    }
    await pending.waitFor()
    assert.equal(await join.count(), 0)
    await checkLanding()

    await db
      .batch()
      .set(membership, { email, role: 'member', active: true })
      .delete(request)
      .commit()
    await open.waitFor()
    await checkLanding()
    await open.click()
    await main
      .getByText('Practice company · Private repository · Member')
      .waitFor()
    assert.equal(
      await main.getByRole('heading', { name: 'Employee access' }).count(),
      0,
    )
    await page.goBack()
    await open.waitFor()
    await membership.update({ role: 'admin' })
    await open.click()
    await main
      .getByText('Practice company · Private repository · Administrator')
      .waitFor()
    await main.getByRole('heading', { name: 'Employee access' }).waitFor()
    await membership.update({ active: false })
    await main.getByText(/Company access is disabled/).waitFor()
    assert.equal(
      await main.getByRole('heading', { name: 'Company library' }).count(),
      0,
    )
    await back.click()
    await checkLanding()
    assert.equal(await open.count(), 0)

    await demo.click()
    await main
      .getByText(domain + ' · Enterprise Demo · Administrator')
      .waitFor()
    await page.goto(preview + '/enterprise?demo=invite-123')
    assert.equal(
      await main.getByLabel(/invitation code/).inputValue(),
      'invite-123',
    )
    await button('Request demo access').waitFor()
    await back.click()
    await hero.waitFor()
    assert.deepEqual(errors, [])
  })
}

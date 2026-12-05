import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  inAppBrowser,
  popupUnavailable,
  prefersRedirect,
  REDIRECT_MAX_AGE_MS,
  type BrowserTraits,
} from '../src/auth/googleSignIn'

const ROOT = resolve(import.meta.dirname, '..')

class MemoryStorage {
  private values = new Map<string, string>()
  getItem(key: string) {
    return this.values.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.values.set(key, value)
  }
  removeItem(key: string) {
    this.values.delete(key)
  }
}
Object.assign(globalThis, { sessionStorage: new MemoryStorage() })

const UA = {
  iphoneSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1',
  iphoneHomeScreen:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
  iphoneChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/142.0 Mobile/15E148 Safari/604.1',
  iphoneInstagram:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 400.0.0.0.0',
  iphoneFacebook:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/500.0.0]',
  pixelChrome:
    'Mozilla/5.0 (Linux; Android 16; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Mobile Safari/537.36',
  androidWebView:
    'Mozilla/5.0 (Linux; Android 16; Pixel 7; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/142.0 Mobile Safari/537.36',
  androidTikTok:
    'Mozilla/5.0 (Linux; Android 16; Pixel 7; wv) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Mobile Safari/537.36 musical_ly_2024',
  macSafari:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15',
  windowsChrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36',
}

function traits(userAgent: string, extra: Partial<BrowserTraits> = {}) {
  return {
    userAgent,
    standalone: false,
    coarsePointer: false,
    finePointer: true,
    maxTouchPoints: 0,
    ...extra,
  }
}

test('desktop browsers use the popup', () => {
  assert.equal(prefersRedirect(traits(UA.windowsChrome)), false)
  assert.equal(prefersRedirect(traits(UA.macSafari)), false)
})

test('phones, iPads and Home Screen apps use the redirect', () => {
  assert.equal(prefersRedirect(traits(UA.iphoneSafari)), true)
  assert.equal(prefersRedirect(traits(UA.pixelChrome)), true)
  assert.equal(
    prefersRedirect(traits(UA.iphoneHomeScreen, { standalone: true })),
    true,
  )
  // iPadOS Safari reports a Mac user agent.
  assert.equal(
    prefersRedirect(traits(UA.macSafari, { maxTouchPoints: 5 })),
    true,
  )
  // A touch-only screen with no fine pointer.
  assert.equal(
    prefersRedirect(
      traits(UA.windowsChrome, { coarsePointer: true, finePointer: false }),
    ),
    true,
  )
})

test('in-app browsers are named; real browsers and Home Screen apps are not', () => {
  assert.equal(inAppBrowser(traits(UA.iphoneInstagram)), 'Instagram')
  assert.equal(inAppBrowser(traits(UA.iphoneFacebook)), 'Facebook')
  assert.equal(inAppBrowser(traits(UA.androidTikTok)), 'TikTok')
  assert.equal(inAppBrowser(traits(UA.androidWebView)), 'this app')
  // An iOS web view without a named app drops the Safari token.
  assert.equal(inAppBrowser(traits(UA.iphoneHomeScreen)), 'this app')
  assert.equal(
    inAppBrowser(traits(UA.iphoneHomeScreen, { standalone: true })),
    null,
  )
  for (const ua of [
    UA.iphoneSafari,
    UA.iphoneChrome,
    UA.pixelChrome,
    UA.macSafari,
    UA.windowsChrome,
  ])
    assert.equal(inAppBrowser(traits(ua)), null, ua)
})

test('only a popup that cannot open falls back to the redirect', () => {
  const err = (code: string) => Object.assign(new Error(code), { code })
  assert.equal(popupUnavailable(err('auth/popup-blocked')), true)
  assert.equal(
    popupUnavailable(err('auth/operation-not-supported-in-this-environment')),
    true,
  )
  // A second click supersedes the first popup; redirecting would leave the
  // second window orphaned.
  assert.equal(popupUnavailable(err('auth/cancelled-popup-request')), false)
  assert.equal(popupUnavailable(err('auth/popup-closed-by-user')), false)
  assert.equal(popupUnavailable(new Error('offline')), false)
})

test('the site redirect marker is read once and expires', async () => {
  const { markGoogleRedirect, takeGoogleRedirect } =
    await import('../src/auth/redirectFlag')
  markGoogleRedirect(1_000)
  assert.equal(takeGoogleRedirect(2_000), true)
  assert.equal(takeGoogleRedirect(2_000), false)
  markGoogleRedirect(1_000)
  assert.equal(takeGoogleRedirect(1_000 + REDIRECT_MAX_AGE_MS), false)
  assert.equal(takeGoogleRedirect(5_000), false)
})

test('the consent redirect keeps a valid ticket and drops anything else', async () => {
  const { clearConnectRedirect, peekConnectRedirect } =
    await import('../src/services/connectorConsent')
  const key = 'agentlemon.connect.redirect'
  const good = { app: 'connector-abc', r: 'ticket', save: false, at: 1_000 }
  sessionStorage.setItem(key, JSON.stringify(good))
  assert.deepEqual(peekConnectRedirect(2_000), good)
  // Peeking does not consume: React may initialise state twice.
  assert.deepEqual(peekConnectRedirect(2_000), good)
  clearConnectRedirect()
  assert.equal(peekConnectRedirect(2_000), null)

  for (const bad of [
    { ...good, app: '[DEFAULT]' },
    { ...good, r: '' },
    { ...good, save: 'yes' },
    { ...good, at: 1_000 - REDIRECT_MAX_AGE_MS },
  ]) {
    sessionStorage.setItem(key, JSON.stringify(bad))
    assert.equal(peekConnectRedirect(1_000), null, JSON.stringify(bad))
    assert.equal(sessionStorage.getItem(key), null)
  }
  sessionStorage.setItem(key, '{not json')
  assert.equal(peekConnectRedirect(1_000), null)
})

test('the Google button is not cut off by the 12 second auth deadline', () => {
  const dialog = readFileSync(
    resolve(ROOT, 'src/components/auth/SignInDialog.tsx'),
    'utf8',
  )
  const onGoogle = dialog.slice(
    dialog.indexOf('function onGoogle('),
    dialog.indexOf('async function copyLink'),
  )
  assert.ok(onGoogle.includes('GOOGLE_POPUP_WAIT_MS'))
  assert.ok(!onGoogle.includes('withAuthDeadline'))
  assert.match(dialog, /continue in this tab/)
  assert.match(dialog, /Open this page in Safari or Chrome/)
})

test('a returning redirect loads Firebase only for the tab that started it', () => {
  const provider = readFileSync(
    resolve(ROOT, 'src/auth/AuthProvider.tsx'),
    'utf8',
  )
  assert.match(provider, /takeGoogleRedirect\(\)/)
  assert.match(provider, /completeGoogleRedirect\(\)/)
  const consent = readFileSync(
    resolve(ROOT, 'src/services/connectorConsent.ts'),
    'utf8',
  )
  assert.match(consent, /signInWithRedirect/)
  assert.match(consent, /getRedirectResult/)
})

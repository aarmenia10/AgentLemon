/**
 * How "Continue with Google" should run in this browser. No Firebase code here:
 * the sign-in dialog and the startup check read it before Firebase loads.
 *
 * - Popup on desktop browsers, falling back to a full-page redirect when the
 *   popup cannot open.
 * - Redirect on phones, tablets and Home Screen web apps. On an iPhone Home
 *   Screen app a popup opens in a separate Safari window that can never report
 *   back, so the old popup-only flow waited forever.
 * - In-app browsers (Instagram, Facebook, TikTok and other embedded web views)
 *   get a notice: Google refuses sign-in inside embedded web views.
 */

export interface BrowserTraits {
  userAgent: string
  /** iOS `navigator.standalone` or `display-mode: standalone`. */
  standalone: boolean
  coarsePointer: boolean
  finePointer: boolean
  maxTouchPoints: number
}

export function readBrowserTraits(): BrowserTraits {
  const nav = globalThis.navigator as
    (Navigator & { standalone?: boolean }) | undefined
  const media = (query: string) => {
    try {
      return globalThis.matchMedia?.(query).matches ?? false
    } catch {
      return false
    }
  }
  return {
    userAgent: nav?.userAgent ?? '',
    standalone: nav?.standalone === true || media('(display-mode: standalone)'),
    coarsePointer: media('(pointer: coarse)'),
    finePointer: media('(any-pointer: fine)'),
    maxTouchPoints: nav?.maxTouchPoints ?? 0,
  }
}

const IN_APP: Array<[RegExp, string]> = [
  [/Instagram/i, 'Instagram'],
  [/FBAN|FBAV|FB_IAB|FBIOS|\[FB/i, 'Facebook'],
  [/LinkedInApp/i, 'LinkedIn'],
  [/TikTok|musical_ly|BytedanceWebview|\btrill_/i, 'TikTok'],
  [/Snapchat/i, 'Snapchat'],
  [/GmailApp|\bGmail\//i, 'Gmail'],
  [/\bLine\//i, 'LINE'],
  [/Pinterest/i, 'Pinterest'],
]

const IOS = /iPhone|iPad|iPod/i

/**
 * The app whose embedded browser this is, or null for a real browser.
 * Returns 'this app' for an unnamed Android or iOS web view.
 */
export function inAppBrowser(traits: BrowserTraits): string | null {
  const ua = traits.userAgent
  for (const [pattern, name] of IN_APP) if (pattern.test(ua)) return name
  // Android System WebView marks itself with "; wv)".
  if (/Android/i.test(ua) && /;\s?wv\)/.test(ua)) return 'this app'
  // An iOS web view drops the "Safari/" token. Home Screen apps drop it too,
  // so they are excluded; Chrome, Firefox and Edge on iOS keep a browser token.
  if (
    IOS.test(ua) &&
    /AppleWebKit/i.test(ua) &&
    !traits.standalone &&
    !/Safari\//i.test(ua) &&
    !/CriOS|FxiOS|EdgiOS/i.test(ua)
  )
    return 'this app'
  return null
}

/** True on phones, tablets and Home Screen apps, where popups are unreliable. */
export function prefersRedirect(traits: BrowserTraits): boolean {
  const ua = traits.userAgent
  if (traits.standalone) return true
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true
  // iPadOS Safari reports a Mac user agent; touch points give it away.
  if (/Macintosh/i.test(ua) && traits.maxTouchPoints > 1) return true
  return traits.coarsePointer && !traits.finePointer
}

/** Firebase popup errors that mean "a popup cannot work here; redirect instead". */
const POPUP_UNAVAILABLE = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
])

export function popupUnavailable(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? (error as { code: unknown }).code
      : null
  return typeof code === 'string' && POPUP_UNAVAILABLE.has(code)
}

/** How long the dialog spins on a Google window before offering another way. */
export const GOOGLE_POPUP_WAIT_MS = 15_000

/** A redirect sign-in is only finished on return if it started this recently. */
export const REDIRECT_MAX_AGE_MS = 10 * 60_000

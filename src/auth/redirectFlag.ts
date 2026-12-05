import { REDIRECT_MAX_AGE_MS } from './googleSignIn'

/**
 * A one-tab marker that a Google redirect sign-in is in flight. The startup
 * check reads it so a visitor coming back from Google loads Firebase and
 * finishes signing in; every other signed-out visitor still loads no Firebase
 * code. sessionStorage is per tab, which is the lifetime a redirect has.
 */
const KEY = 'agentlemon.auth.redirect'

export function markGoogleRedirect(now = Date.now()): void {
  try {
    sessionStorage.setItem(KEY, String(now))
  } catch {
    // Storage blocked: Firebase cannot finish a redirect either.
  }
}

/** True once per redirect: reading the marker removes it. */
export function takeGoogleRedirect(now = Date.now()): boolean {
  try {
    const at = Number(sessionStorage.getItem(KEY))
    sessionStorage.removeItem(KEY)
    return at > 0 && now - at >= 0 && now - at < REDIRECT_MAX_AGE_MS
  } catch {
    return false
  }
}

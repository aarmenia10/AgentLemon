import { Loader2, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import { isPermissionDenied } from '@/lib/studioErrors'
import { Link } from '@/router/Router'
import { RESERVED_HANDLES } from '@/services/profiles'
import { secondaryButton, textLink } from '../studio/parts'
import {
  friendStanding,
  friendStandingText,
  type FriendStanding,
} from './friendState'
import { readProfileMemory, rememberProfile } from './profileMemory'

type State =
  | { kind: 'checking' }
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'done'; text: string }
  | { kind: 'blocked'; text: string; settings?: boolean; friends?: boolean }

/**
 * "Add friend" on a public profile, for a signed-in visitor who is not this
 * author. A signed-out visitor costs no Firestore reads. A signed-in one costs
 * one read of their own relationship record, so a refresh shows the real
 * state (friends, request sent, request received) and not a fresh button.
 */
export function AddFriendButton({
  handle,
  authorUid,
}: {
  handle: string
  /** From the catalog. Null when the author has no public agents. */
  authorUid: string | null
}) {
  const { status, user } = useAuth()
  const [state, setState] = useState<State>({ kind: 'checking' })
  const me = user?.uid ?? null
  const mine =
    !!user &&
    (authorUid === user.uid || readProfileMemory(user.uid)?.handle === handle)
  const reserved = RESERVED_HANDLES.some((item) => item === handle)
  const active = status === 'signed-in' && !!me && !mine && !reserved

  useEffect(() => {
    if (!active || !me) return
    let live = true
    setState({ kind: 'checking' })
    ;(async () => {
      const profiles = await import('@/services/profiles')
      const target =
        authorUid ?? (await profiles.getProfileByHandle(handle))?.uid ?? null
      // No account to befriend: leave the button, pressing it explains.
      const existing = target ? await profiles.getRelationship(target) : null
      const standing = friendStanding(existing, me)
      if (!live) return
      setState(
        standing === 'none'
          ? { kind: 'idle' }
          : standing === 'incoming'
            ? {
                kind: 'blocked',
                text: friendStandingText(standing, handle),
                friends: true,
              }
            : { kind: 'done', text: friendStandingText(standing, handle) },
      )
    })().catch(() => live && setState({ kind: 'idle' }))
    return () => {
      live = false
    }
  }, [active, me, authorUid, handle])

  if (status !== 'signed-in' || !user) return null
  if (reserved) return null
  if (mine) {
    return (
      <p className="text-sm text-fg-muted">
        This is your profile.{' '}
        <Link to="/settings" className={textLink}>
          Change your name in Settings
        </Link>
      </p>
    )
  }

  async function onAdd() {
    if (!user || state.kind === 'busy' || state.kind === 'checking') return
    if (!user.emailVerified) {
      setState({
        kind: 'blocked',
        text: 'Confirm your email first. Friend requests unlock once it is confirmed.',
        settings: true,
      })
      return
    }
    setState({ kind: 'busy' })
    try {
      const profiles = await import('@/services/profiles')
      if (!readProfileMemory(user.uid)?.handle) {
        const own = await profiles.getProfile(user.uid)
        if (!own) {
          setState({
            kind: 'blocked',
            text: 'Choose a username first. Friends find and add each other by username.',
            settings: true,
          })
          return
        }
        rememberProfile(user.uid, own.handle)
      }
      const target = authorUid
        ? await profiles.getProfile(authorUid)
        : await profiles.getProfileByHandle(handle)
      if (!target) {
        setState({
          kind: 'blocked',
          text: `@${handle} has no account you can add as a friend.`,
        })
        return
      }
      const existing = await profiles.getRelationship(target.uid)
      const standing: FriendStanding = friendStanding(existing, user.uid)
      if (standing === 'none') await profiles.sendFriendRequest(target.uid)
      if (standing === 'incoming') {
        setState({
          kind: 'blocked',
          text: friendStandingText(standing, handle),
          friends: true,
        })
        return
      }
      setState({
        kind: 'done',
        text: friendStandingText(
          standing === 'none' ? 'outgoing' : standing,
          handle,
        ),
      })
    } catch (error) {
      setState({
        kind: 'blocked',
        text: isPermissionDenied(error)
          ? 'The server refused the request. Check that your email is confirmed and your username is set.'
          : 'Could not send the request. Try again.',
      })
    }
  }

  if (state.kind === 'checking')
    return (
      <p aria-busy="true" className="text-sm text-fg-muted">
        Checking friend status.
      </p>
    )

  if (state.kind === 'done')
    return (
      <p role="status" className="text-sm text-success-text">
        {state.text}
      </p>
    )

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={onAdd}
        aria-disabled={state.kind === 'busy' || undefined}
        className={secondaryButton}
      >
        {state.kind === 'busy' ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <UserPlus className="size-4" aria-hidden="true" />
        )}
        Add friend
      </button>
      {state.kind === 'blocked' && (
        <p role="status" className="text-sm text-fg">
          {state.text}{' '}
          {state.settings && (
            <Link to="/settings" className={textLink}>
              Open Settings
            </Link>
          )}
          {state.friends && (
            <Link to="/friends" className={textLink}>
              Answer it on the Friends page
            </Link>
          )}
        </p>
      )}
    </div>
  )
}

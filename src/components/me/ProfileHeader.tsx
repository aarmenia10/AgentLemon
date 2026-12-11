import { ExternalLink, Lock, Settings } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import { rememberProfile } from '@/components/profile/profileMemory'
import { secondaryButton } from '@/components/studio/parts'
import { Link } from '@/router/Router'

type Load =
  | { kind: 'loading' }
  | { kind: 'error' }
  | {
      kind: 'ready'
      handle: string | null
      displayName: string | null
      isPrivate: boolean
      followers: number | null
      following: number | null
    }

/** The user's photo, or a circle with their first initial. */
function BigAvatar({ name, url }: { name: string; url: string | null }) {
  const [failed, setFailed] = useState(false)
  const size = 'size-20 sm:size-28'
  if (url && !failed) {
    return (
      <img
        src={url}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${size} shrink-0 rounded-full object-cover`}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={`${size} grid shrink-0 place-items-center rounded-full bg-accent text-4xl font-semibold uppercase text-accent-ink`}
    >
      {name.trim().charAt(0) || '?'}
    </span>
  )
}

function Stat({ value, label }: { value: number | null; label: string }) {
  return (
    <span className="text-fg-muted">
      <span className="font-semibold text-fg">{value ?? '–'}</span> {label}
    </span>
  )
}

/**
 * The top of the signed-in user's own profile: photo, name, handle, follower
 * and following counts, and the privacy state. Reads only the user's own
 * records and stores nothing new.
 */
export function ProfileHeader() {
  const { user } = useAuth()
  const uid = user?.uid ?? null
  const [load, setLoad] = useState<Load>({ kind: 'loading' })

  useEffect(() => {
    if (!uid) return
    let live = true
    ;(async () => {
      const [profiles, follows] = await Promise.all([
        import('@/services/profiles'),
        import('@/services/follows'),
      ])
      const [profile, isPrivate, followers, following] = await Promise.all([
        profiles.getProfile(uid),
        follows.isAccountPrivate(uid).catch(() => false),
        follows.countFollowers(uid).catch(() => null),
        follows.countFollowing().catch(() => null),
      ])
      if (profile) rememberProfile(uid, profile.handle)
      if (live)
        setLoad({
          kind: 'ready',
          handle: profile?.handle ?? null,
          displayName: profile?.display_name ?? null,
          isPrivate,
          followers,
          following,
        })
    })().catch(() => live && setLoad({ kind: 'error' }))
    return () => {
      live = false
    }
  }, [uid])

  if (!user) return null
  const ready = load.kind === 'ready' ? load : null
  const name =
    ready?.displayName || user.displayName || ready?.handle || 'Your profile'
  const avatar =
    user.avatarUrl && /^https:\/\//.test(user.avatarUrl) ? user.avatarUrl : null

  return (
    <header className="rounded-3xl bg-surface p-6 sm:p-8">
      <div className="flex items-center gap-4 sm:gap-6">
        <BigAvatar name={name} url={avatar} />
        <div className="min-w-0">
          <h1
            tabIndex={-1}
            className="break-words text-3xl font-semibold tracking-[-0.02em] text-fg outline-none sm:text-4xl"
          >
            {name}
          </h1>
          {ready?.handle && (
            <p className="mt-1 font-mono text-sm text-fg-muted">
              @{ready.handle}
            </p>
          )}
          {ready?.isPrivate && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-fg-muted">
              <Lock className="size-4 shrink-0" aria-hidden="true" />
              Private account
            </p>
          )}
        </div>
      </div>

      <div
        className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm"
        aria-busy={load.kind === 'loading' || undefined}
      >
        <Stat
          value={ready?.followers ?? null}
          label={ready?.followers === 1 ? 'follower' : 'followers'}
        />
        <Stat value={ready?.following ?? null} label="following" />
      </div>
      {load.kind === 'error' && (
        <p role="status" className="mt-3 text-sm text-fg-muted">
          Could not load your follower counts. Try again later.
        </p>
      )}
      {load.kind === 'ready' && !ready?.handle && (
        <p className="mt-3 text-sm text-fg-muted">
          You have not chosen a username yet. Pick one in Settings to get a
          public profile.
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        {ready?.handle && (
          <Link to={`/u/${ready.handle}`} className={secondaryButton}>
            <ExternalLink className="size-4" aria-hidden="true" />
            View public profile
          </Link>
        )}
        <Link to="/settings" className={secondaryButton}>
          <Settings className="size-4" aria-hidden="true" />
          Edit profile and privacy
        </Link>
      </div>
    </header>
  )
}

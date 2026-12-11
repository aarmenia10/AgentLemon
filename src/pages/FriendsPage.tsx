import { Loader2, Search } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useId,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { useAuth } from '@/auth/AuthProvider'
import { PersonRow, type PersonInfo } from '@/components/friends/PersonRow'
import RequireAccount from '@/components/RequireAccount'
import { PageShell } from '@/components/PageShell'
import { rememberProfile } from '@/components/profile/profileMemory'
import {
  dangerButton,
  inputClass,
  primaryButton,
  smallButton,
} from '@/components/studio/parts'
import { cn } from '@/components/ui'
import { describeServiceError } from '@/lib/studioErrors'
import { Link } from '@/router/Router'
import { listFriends, unfollowUser } from '@/services/follows'
import {
  getProfile,
  removeFriendship,
  searchProfiles,
} from '@/services/profiles'

export default function FriendsPage() {
  return (
    <RequireAccount
      title="Friends"
      purpose="Sign in to find people by username and see your friends."
      reason="Sign in to see your friends."
    >
      <PageShell title="Friends">
        <Friends />
      </PageShell>
    </RequireAccount>
  )
}

type Load =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready' }

function Friends() {
  const { user } = useAuth()
  const me = user?.uid ?? ''
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [uids, setUids] = useState<string[]>([])
  const [people, setPeople] = useState<Record<string, PersonInfo>>({})
  const [cursor, setCursor] = useState<string | null>(null)
  const [busyUid, setBusyUid] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)

  const loadPage = useCallback(async (after?: string) => {
    const page = await listFriends(after)
    setUids((current) =>
      after ? [...new Set([...current, ...page.uids])] : page.uids,
    )
    setCursor(page.cursor)
    const found = await Promise.all(
      page.uids.map((uid) => getProfile(uid).catch(() => null)),
    )
    setPeople((current) => {
      const next = { ...current }
      page.uids.forEach((uid, index) => {
        const profile = found[index]
        next[uid] = {
          uid,
          handle: profile?.handle ?? null,
          display_name: profile?.display_name ?? null,
        }
      })
      return next
    })
  }, [])

  useEffect(() => {
    if (!me) return
    let active = true
    Promise.all([getProfile(me), loadPage()])
      .then(([profile]) => {
        if (!active) return
        if (profile) rememberProfile(me, profile.handle)
        setLoad({ state: 'ready' })
      })
      .catch(
        (error) =>
          active &&
          setLoad({
            state: 'error',
            message: describeServiceError(error, 'list'),
          }),
      )
    return () => {
      active = false
    }
  }, [me, loadPage])

  if (!user) return null
  if (load.state === 'loading') return <p aria-busy="true">Loading.</p>
  if (load.state === 'error')
    return (
      <p role="alert" className="text-danger-text">
        {load.message}
      </p>
    )

  /** Ending a friendship means unfollowing, plus any old friend record. */
  async function unfriend(uid: string) {
    if (busyUid) return
    setBusyUid(uid)
    setActionError(null)
    try {
      await removeFriendship(uid).catch(() => undefined)
      await unfollowUser(uid)
      setUids((current) => current.filter((item) => item !== uid))
      setConfirmRemove(null)
    } catch (error) {
      setActionError(
        `Could not unfriend. ${describeServiceError(error, 'save')}`,
      )
    } finally {
      setBusyUid(null)
    }
  }

  const personOf = (uid: string): PersonInfo =>
    people[uid] ?? { uid, handle: null, display_name: null }
  const busy = (uid: string) => busyUid === uid

  return (
    <div className="mt-6 space-y-10 text-sm">
      <section aria-labelledby="friends-find" className="space-y-3">
        <h2
          id="friends-find"
          className="text-lg text-fg text-2xl font-semibold"
        >
          Find people
        </h2>
        <p>
          Follow someone from their profile. When you follow each other, you are
          friends and see each other&apos;s friends-only items.
        </p>
        <FindPeople me={me} />
      </section>

      {actionError && (
        <p role="alert" className="text-danger-text">
          {actionError}
        </p>
      )}

      <PeopleList
        id="friends-list"
        title="Friends"
        empty="No friends yet. Follow people and they become friends when they follow you back."
      >
        {uids.map((uid) => {
          const person = personOf(uid)
          const name = person.handle ? `@${person.handle}` : 'this friend'
          return (
            <PersonRow key={uid} person={person}>
              {confirmRemove === uid ? (
                <>
                  <span className="text-fg">Unfollow {name}?</span>
                  <button
                    type="button"
                    onClick={() => void unfriend(uid)}
                    aria-disabled={busy(uid) || undefined}
                    className={cn(dangerButton, 'h-9 px-3 text-xs')}
                  >
                    Unfollow
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRemove(null)}
                    className={smallButton}
                  >
                    Keep
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRemove(uid)}
                  aria-label={`Unfollow ${name} and end the friendship`}
                  className={smallButton}
                >
                  Unfollow
                </button>
              )}
            </PersonRow>
          )
        })}
      </PeopleList>

      <p>
        Follow requests to approve are in{' '}
        <Link
          to="/settings"
          className="font-semibold underline underline-offset-2"
        >
          Settings
        </Link>
        .
      </p>

      {cursor && (
        <button
          type="button"
          onClick={() =>
            void loadPage(cursor).catch((error) =>
              setActionError(describeServiceError(error, 'list')),
            )
          }
          className={smallButton}
        >
          Load more
        </button>
      )}
    </div>
  )
}

function PeopleList({
  id,
  title,
  empty,
  children,
}: {
  id: string
  title: string
  empty: string
  children: ReactNode[]
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-lg text-fg text-2xl font-semibold">
        {title}{' '}
        <span className="font-normal text-fg-muted">({children.length})</span>
      </h2>
      {children.length === 0 ? (
        <p className="mt-2">{empty}</p>
      ) : (
        <ul className="mt-1 divide-y divide-line">{children}</ul>
      )}
    </section>
  )
}

function FindPeople({ me }: { me: string }) {
  const [text, setText] = useState('')
  const [results, setResults] = useState<PersonInfo[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputId = useId()
  const hintId = useId()

  async function onSearch(event: FormEvent) {
    event.preventDefault()
    const prefix = text.trim().replace(/^@/, '').toLowerCase()
    if (!/^[a-z0-9-]{1,30}$/.test(prefix)) {
      setError('Type the start of a username: letters, digits, or hyphens.')
      return
    }
    setSearching(true)
    setError(null)
    try {
      const page = await searchProfiles(prefix, 10)
      setResults(
        page.items.map((p) => ({
          uid: p.uid,
          handle: p.handle,
          display_name: p.display_name,
        })),
      )
    } catch (err) {
      setError(describeServiceError(err, 'list'))
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={onSearch} role="search" className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">
          Username
        </label>
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted"
            aria-hidden="true"
          />
          <input
            id={inputId}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Username, or its first letters"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby={error ? hintId : undefined}
            className={cn(inputClass(Boolean(error)), 'h-10 pl-9')}
          />
        </div>
        <button
          type="submit"
          className={primaryButton}
          aria-disabled={searching || undefined}
        >
          {searching && (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          )}
          Search
        </button>
      </form>
      {error && (
        <p id={hintId} role="alert" className="text-danger-text">
          {error}
        </p>
      )}
      {results && (
        <div aria-live="polite">
          {results.length === 0 ? (
            <p>No one has a username starting with that.</p>
          ) : (
            <ul aria-label="Search results" className="divide-y divide-line">
              {results.map((person) => (
                <PersonRow key={person.uid} person={person}>
                  {person.uid === me ? (
                    <span className="text-xs text-fg-muted">This is you</span>
                  ) : (
                    <Link
                      to={`/u/${person.handle ?? ''}`}
                      className={smallButton}
                    >
                      View profile
                    </Link>
                  )}
                </PersonRow>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

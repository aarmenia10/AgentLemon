import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import type { Firestore, QueryConstraint } from 'firebase/firestore'
import type { Follow, FollowStatus } from './follows'
import type { Page } from './profiles'

function uidPart(uid: string) {
  if (!/^[A-Za-z0-9]{1,128}$/.test(uid)) throw new Error('Invalid user id')
  return uid
}
function pageLimit(size: number) {
  if (!Number.isInteger(size) || size < 1 || size > 50)
    throw new Error('Page size must be 1 to 50')
  return limit(size)
}

/** SDK-backed store; the public facade imports it only after a user action. */
export function createFollowStore(db: Firestore, uid: string) {
  uidPart(uid)
  const followRef = (follower: string, target: string) =>
    doc(db, 'users', uidPart(target), 'followers', uidPart(follower))
  const privacyRef = (owner: string) =>
    doc(db, 'account_privacy', uidPart(owner))
  /** The cursor is the other person's uid, which is what the next page asks for. */
  function pageOf(
    result: Awaited<ReturnType<typeof getDocs>>,
    cursorField: 'follower_uid' | 'target_uid',
  ): Page<Follow> {
    const items = result.docs.map(
      (d) => ({ ...(d.data() as object), id: d.id }) as Follow,
    )
    return { items, cursor: items.at(-1)?.[cursorField] ?? null }
  }
  return {
    async isPrivate(owner: string): Promise<boolean> {
      const snap = await getDoc(privacyRef(owner))
      return snap.exists() && snap.data().private === true
    },
    /** Going public approves any requests still pending, in batches of 400. */
    async setPrivate(value: boolean): Promise<void> {
      await setDoc(privacyRef(uid), { private: value })
      if (value) return
      for (;;) {
        const pending = await getDocs(
          query(
            collection(db, 'users', uid, 'followers'),
            where('status', '==', 'pending'),
            limit(400),
          ),
        )
        if (pending.empty) return
        const batch = writeBatch(db)
        pending.docs.forEach((d) => batch.update(d.ref, { status: 'active' }))
        await batch.commit()
      }
    },
    /** Returns 'active' for a public account and 'pending' for a private one. */
    async follow(target: string): Promise<FollowStatus> {
      if (target === uid) throw new Error('Cannot follow yourself')
      const status: FollowStatus = (await this.isPrivate(target))
        ? 'pending'
        : 'active'
      await setDoc(followRef(uid, target), {
        follower_uid: uid,
        target_uid: target,
        status,
        created_at: serverTimestamp(),
      })
      return status
    },
    /** Also cancels a pending request. */
    async unfollow(target: string): Promise<void> {
      await deleteDoc(followRef(uid, target))
    },
    async approve(follower: string): Promise<void> {
      await updateDoc(followRef(follower, uid), { status: 'active' })
    },
    /** Declines a pending request or removes an approved follower. */
    async removeFollower(follower: string): Promise<void> {
      await deleteDoc(followRef(follower, uid))
    },
    async getFollow(follower: string, target: string): Promise<Follow | null> {
      try {
        const snap = await getDoc(followRef(follower, target))
        return snap.exists()
          ? ({ ...snap.data(), id: snap.id } as Follow)
          : null
      } catch (error) {
        // Rules refuse a read of someone else's missing follow; treat it as none.
        if ((error as { code?: string }).code === 'permission-denied')
          return null
        throw error
      }
    },
    /** Who follows `owner`. Private accounts show active followers only to approved followers and friends. */
    async listFollowers(
      owner: string,
      status: FollowStatus = 'active',
      pageSize = 50,
      afterId?: string,
    ): Promise<Page<Follow>> {
      const constraints: QueryConstraint[] = [
        where('status', '==', status),
        orderBy('created_at', 'desc'),
        pageLimit(pageSize),
      ]
      if (afterId) {
        const after = await getDoc(followRef(afterId, owner))
        if (after.exists()) constraints.splice(2, 0, startAfter(after))
      }
      return pageOf(
        await getDocs(
          query(
            collection(db, 'users', uidPart(owner), 'followers'),
            ...constraints,
          ),
        ),
        'follower_uid',
      )
    },
    /** Your own following list. Other people's lists are not exposed. */
    async listFollowing(
      status: FollowStatus = 'active',
      pageSize = 50,
      afterTarget?: string,
    ): Promise<Page<Follow>> {
      const constraints: QueryConstraint[] = [
        where('follower_uid', '==', uid),
        where('status', '==', status),
        orderBy('created_at', 'desc'),
        pageLimit(pageSize),
      ]
      if (afterTarget) {
        const after = await getDoc(followRef(uid, afterTarget))
        if (after.exists()) constraints.splice(3, 0, startAfter(after))
      }
      return pageOf(
        await getDocs(query(collectionGroup(db, 'followers'), ...constraints)),
        'target_uid',
      )
    },
    /**
     * One scan of my followers that also follow me back: friends are two active
     * follows. A page can hold fewer than `pageSize` people; keep paging while
     * the cursor is set.
     */
    async listFriends(
      pageSize = 50,
      afterFollower?: string,
    ): Promise<{ uids: string[]; cursor: string | null }> {
      const scan = await this.listFollowers(
        uid,
        'active',
        pageSize,
        afterFollower,
      )
      const mine = await Promise.all(
        scan.items.map((f) => getDoc(followRef(uid, f.follower_uid))),
      )
      const uids = scan.items
        .filter(
          (_, i) => mine[i].exists() && mine[i].get('status') === 'active',
        )
        .map((f) => f.follower_uid)
      return {
        uids,
        cursor: scan.items.length === pageSize ? scan.cursor : null,
      }
    },
    async countFollowers(owner: string): Promise<number> {
      const snap = await getCountFromServer(
        query(
          collection(db, 'users', uidPart(owner), 'followers'),
          where('status', '==', 'active'),
        ),
      )
      return snap.data().count
    },
    async countFollowing(): Promise<number> {
      const snap = await getCountFromServer(
        query(
          collectionGroup(db, 'followers'),
          where('follower_uid', '==', uid),
          where('status', '==', 'active'),
        ),
      )
      return snap.data().count
    },
  }
}

import type { Timestamp } from 'firebase/firestore'
import type { Page } from './profiles'

export type FollowStatus = 'pending' | 'active'
export interface Follow {
  id: string
  follower_uid: string
  target_uid: string
  status: FollowStatus
  created_at: Timestamp
}

async function store() {
  const [{ getFirebaseServices }, { createFollowStore }] = await Promise.all([
    import('../lib/firebase'),
    import('./followStore'),
  ])
  const { db, auth } = getFirebaseServices()
  await auth.authStateReady()
  if (!auth.currentUser) throw new Error('Sign in to follow people')
  return createFollowStore(db, auth.currentUser.uid)
}
export async function isAccountPrivate(uid: string) {
  return (await store()).isPrivate(uid)
}
export async function setAccountPrivate(value: boolean) {
  return (await store()).setPrivate(value)
}
/** 'pending' means the account is private and must approve you. */
export async function followUser(uid: string): Promise<FollowStatus> {
  return (await store()).follow(uid)
}
/** Also cancels a pending request. */
export async function unfollowUser(uid: string) {
  return (await store()).unfollow(uid)
}
export async function approveFollower(uid: string) {
  return (await store()).approve(uid)
}
/** Declines a pending request or removes an approved follower. */
export async function removeFollower(uid: string) {
  return (await store()).removeFollower(uid)
}
export async function getFollow(follower: string, target: string) {
  return (await store()).getFollow(follower, target)
}
export async function listFollowers(
  uid: string,
  status?: FollowStatus,
  pageSize?: number,
  afterId?: string,
): Promise<Page<Follow>> {
  return (await store()).listFollowers(uid, status, pageSize, afterId)
}
/** Your own following list only. */
export async function listFollowing(
  status?: FollowStatus,
  pageSize?: number,
  afterTarget?: string,
): Promise<Page<Follow>> {
  return (await store()).listFollowing(status, pageSize, afterTarget)
}
export async function countFollowers(uid: string) {
  return (await store()).countFollowers(uid)
}
/** Your own following count only. */
export async function countFollowing() {
  return (await store()).countFollowing()
}

/**
 * My friends: people who follow me and whom I follow, both approved. The
 * first page also lists old friend records until the one-off migration has
 * turned them into follows.
 */
export async function listFriends(afterFollower?: string) {
  const found = await (await store()).listFriends(50, afterFollower)
  if (afterFollower) return found
  const { listRelationships } = await import('./profiles')
  const legacy = await listRelationships('accepted', 50)
  const uids = new Set(found.uids)
  for (const item of legacy.items) uids.add(item.uid)
  return { uids: [...uids], cursor: found.cursor }
}

export type FollowState = 'none' | 'pending' | 'active'

/** Where two people stand: friends are two active follows, one each way. */
export interface Standing {
  /** My follow of them. */
  follow: FollowState
  /** They follow me and I have not been blocked from seeing it. */
  followsMe: boolean
}

/** Friends: I follow them and they follow me, both approved. */
export function areFriends(standing: Standing): boolean {
  return standing.follow === 'active' && standing.followsMe
}

/** Button text for where the visitor stands with an account. */
export function followLabel(
  follow: FollowState,
  isPrivate: boolean,
  followsMe = false,
): string {
  if (follow === 'active') return followsMe ? 'Friends' : 'Following'
  if (follow === 'pending') return 'Requested'
  if (isPrivate) return 'Request to follow'
  return followsMe ? 'Follow back' : 'Follow'
}

/** Hover text for a button that undoes something. */
export function followTitle(
  follow: FollowState,
  followsMe = false,
): string | undefined {
  if (follow === 'active')
    return followsMe
      ? 'You follow each other. Press to unfollow and end the friendship'
      : 'Press to unfollow'
  if (follow === 'pending') return 'Press to cancel your request'
  return undefined
}

/**
 * Note under the button for a private account. A null follower count means the
 * rules hid it from this visitor, who is not an approved follower or friend.
 */
export function privateNote(
  isPrivate: boolean,
  followers: number | null,
): string | null {
  if (!isPrivate) return null
  return followers === null
    ? 'Private account. Followers are visible once your request is approved.'
    : 'Private account. Follow requests need approval.'
}

export function followerCountLabel(count: number): string {
  return count === 1 ? 'follower' : 'followers'
}

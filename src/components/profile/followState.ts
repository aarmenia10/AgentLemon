export type FollowState = 'none' | 'pending' | 'active'

/** Button text for where the visitor stands with an account. */
export function followLabel(follow: FollowState, isPrivate: boolean): string {
  if (follow === 'active') return 'Following'
  if (follow === 'pending') return 'Requested'
  return isPrivate ? 'Request to follow' : 'Follow'
}

/** Hover text for a button that undoes something. */
export function followTitle(follow: FollowState): string | undefined {
  if (follow === 'active') return 'Press to unfollow'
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

import type { Relationship } from '@/services/profiles'

/** Where a visitor stands with the person whose profile they are viewing. */
export type FriendStanding = 'none' | 'friends' | 'outgoing' | 'incoming'

/**
 * Reads the visitor's own relationship record with the profile owner.
 * The Add friend button asks this on load, so a refresh shows the true
 * state instead of an Add friend button that was never checked.
 */
export function friendStanding(
  existing: Pick<Relationship, 'sender_uid' | 'status'> | null,
  me: string,
): FriendStanding {
  if (!existing) return 'none'
  if (existing.status === 'accepted') return 'friends'
  return existing.sender_uid === me ? 'outgoing' : 'incoming'
}

/** The sentence shown in place of the button for each standing. */
export function friendStandingText(
  standing: Exclude<FriendStanding, 'none'>,
  handle: string,
): string {
  if (standing === 'friends') return `You and @${handle} are friends.`
  if (standing === 'outgoing')
    return `Request sent. It becomes a friendship when @${handle} accepts it.`
  return `@${handle} already sent you a request.`
}

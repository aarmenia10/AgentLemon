import type { AgentManifest, AgentRecord } from '../types/agent'
import type { CouncilManifest, CouncilRecord } from '../types/council'
import type { SkillManifest, SkillRecord } from '../types/skill'

export type RecordIdentity = { handle: string; display_name: string }

type AgentMetadata = Pick<
  AgentRecord,
  'author' | 'stats' | 'saved_from_chat' | 'origin_app'
>
type SkillMetadata = Pick<
  SkillRecord,
  'author' | 'stats' | 'saved_from_chat' | 'origin_app'
>
type CouncilMetadata = Pick<
  CouncilRecord,
  'id' | 'owner_uid' | 'author' | 'saved_from_chat' | 'origin_app'
>

export function buildAgentRecord(
  manifest: AgentManifest,
  uid: string,
  identity: RecordIdentity,
  updatedAt: string,
  previous?: AgentMetadata,
): AgentRecord {
  return {
    ...manifest,
    author: {
      uid,
      name: identity.display_name,
      handle: identity.handle,
      verified: previous?.author.verified ?? false,
    },
    owner_uid: uid,
    shared_with: [],
    review_status: 'pending',
    ...(previous?.saved_from_chat && { saved_from_chat: true }),
    ...(previous?.origin_app && { origin_app: previous.origin_app }),
    stats: {
      stars: previous?.stats.stars ?? 0,
      views: previous?.stats.views ?? 0,
      updated_at: updatedAt,
    },
  }
}

export function buildSkillRecord(
  manifest: SkillManifest,
  uid: string,
  identity: RecordIdentity,
  updatedAt: string,
  previous?: SkillMetadata,
): SkillRecord {
  return {
    ...manifest,
    author: {
      uid,
      name: identity.display_name,
      handle: identity.handle,
      verified: previous?.author.verified ?? false,
    },
    owner_uid: uid,
    review_status: 'pending',
    ...(previous?.saved_from_chat && { saved_from_chat: true }),
    ...(previous?.origin_app && { origin_app: previous.origin_app }),
    stats: {
      // Vote counts belong to the live skill and carry over on edits.
      ...(previous?.stats.thumbs_up !== undefined && {
        thumbs_up: previous.stats.thumbs_up,
      }),
      ...(previous?.stats.thumbs_down !== undefined && {
        thumbs_down: previous.stats.thumbs_down,
      }),
      updated_at: updatedAt,
    },
  }
}

export function buildCouncilEdit(
  manifest: Omit<CouncilManifest, 'author' | 'stats'>,
  previous: CouncilMetadata,
  updatedAt: string,
): CouncilRecord {
  return {
    ...previous,
    ...manifest,
    id: previous.id,
    owner_uid: previous.owner_uid,
    author: previous.author,
    review_status: 'pending',
    stats: { updated_at: updatedAt },
  }
}

// Screens the NAME of every public stack (docs/SAFETY_REVIEW.md, step 4). A
// public stack shows only its name, app and the keys of items that are already
// live, so the name is the only text of its own. Runs on a schedule with Admin
// SDK credentials and the same free model and policy as the item review.
// A name that is rejected, or that the model cannot judge, takes the stack back
// to private and tells the owner why. It never makes anything public.
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import type { Firestore, Timestamp } from 'firebase-admin/firestore'
import { buildMessages, contentHash, parseVerdict } from './aiReview'
import type { Reason } from './aiReview'
import { callGroq } from './groqClient'
import type { AiResult } from './groqClient'

export interface StackEntry {
  id: string
  name: string
}
export interface StackDoc {
  uid: string
  stacks: StackEntry[]
  updatedAt: Timestamp
}
export interface StackVerdict {
  content_hash: string
  state: 'approved' | 'rejected' | 'unsure'
}
export interface StackDeps {
  list(after: Timestamp | null): Promise<StackDoc[]>
  getVerdict(uid: string, id: string): Promise<StackVerdict | null>
  setVerdict(
    uid: string,
    id: string,
    verdict: StackVerdict & { reasons: Reason[]; model: string | null },
  ): Promise<void>
  /** Takes one stack back to private. */
  makePrivate(uid: string, id: string): Promise<void>
  ask(messages: { role: string; content: string }[]): Promise<AiResult>
  log(line: string): void
}

export const verdictId = (uid: string, id: string) => `stack_${uid}_${id}`

/** What the model reads: a short name, labelled so it is judged as a name. */
export const stackText = (name: string) =>
  `## public stack name\nThis is the title a person gave a collection of AI tools. It is shown on their public profile page.\n${name}`

export async function runStackReview(
  deps: StackDeps,
  cursor: Timestamp | null,
): Promise<{ checked: number; hidden: number; cursor: Timestamp | null }> {
  const docs = await deps.list(cursor)
  let checked = 0
  let hidden = 0
  let next = cursor
  for (const doc of docs) {
    let stopped = false
    for (const stack of doc.stacks) {
      const hash = contentHash(stack.name)
      const seen = await deps.getVerdict(doc.uid, stack.id)
      if (seen?.content_hash === hash) {
        // Already judged. A name that was not approved stays private.
        if (seen.state !== 'approved') {
          await deps.makePrivate(doc.uid, stack.id)
          hidden += 1
        }
        continue
      }
      const text = stackText(stack.name)
      const answer = await deps.ask(buildMessages(text))
      if (!answer.ok) {
        deps.log(`stack ${stack.id} waits: ${answer.detail}`)
        stopped = true
        break
      }
      const verdict = parseVerdict(answer.content, text)
      const state =
        verdict.verdict === 'pass'
          ? 'approved'
          : verdict.verdict === 'reject'
            ? 'rejected'
            : 'unsure'
      checked += 1
      await deps.setVerdict(doc.uid, stack.id, {
        content_hash: hash,
        state,
        reasons: state === 'approved' ? [] : verdict.reasons,
        model: answer.model,
      })
      if (state !== 'approved') {
        await deps.makePrivate(doc.uid, stack.id)
        hidden += 1
      }
    }
    // A document waiting on quota is retried next run, with everything after it.
    if (stopped) break
    next = doc.updatedAt
  }
  return { checked, hidden, cursor: next }
}

async function main() {
  const { applicationDefault, initializeApp } =
    await import('firebase-admin/app')
  const { FieldValue, getFirestore } = await import('firebase-admin/firestore')
  const projectId = process.env.GOOGLE_CLOUD_PROJECT
  const apiKey = process.env.GROQ_API_KEY
  if (!projectId || !apiKey) throw new Error('Project or GROQ_API_KEY missing')
  const db: Firestore = getFirestore(
    initializeApp({ credential: applicationDefault(), projectId }),
  )
  const stateRef = db.doc('moderation_state/stacks_watch')
  const cursor: Timestamp | null = (await stateRef.get()).get('cursor') ?? null
  const deps: StackDeps = {
    async list(after) {
      let query = db.collection('profile_stacks').orderBy('updated_at')
      if (after) query = query.where('updated_at', '>', after)
      const snap = await query.limit(100).get()
      return snap.docs.map((d) => ({
        uid: d.id,
        updatedAt: d.get('updated_at') as Timestamp,
        stacks: ((d.get('stacks') as unknown[]) ?? [])
          .filter(
            (s): s is StackEntry =>
              typeof (s as StackEntry)?.id === 'string' &&
              typeof (s as StackEntry)?.name === 'string',
          )
          .map((s) => ({ id: s.id, name: s.name })),
      }))
    },
    async getVerdict(uid, id) {
      const doc = await db.doc(`safety_reviews/${verdictId(uid, id)}`).get()
      return doc.exists ? (doc.data() as StackVerdict) : null
    },
    async setVerdict(uid, id, verdict) {
      await db.doc(`safety_reviews/${verdictId(uid, id)}`).set({
        kind: 'stack',
        item_id: id,
        owner_uid: uid,
        edit: false,
        linter_version: '0',
        reviewed_at: new Date().toISOString(),
        ...verdict,
      })
    },
    async makePrivate(uid, id) {
      const ref = db.doc(`profile_stacks/${uid}`)
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        const stacks = ((snap.get('stacks') as { id?: string }[]) ?? []).filter(
          (s) => s.id !== id,
        )
        // Keep the owner's own write time out of this: the cursor tracks the
        // owner's changes, and this write only removes a stack.
        tx.set(ref, { stacks, updated_at: FieldValue.serverTimestamp() })
      })
    },
    ask: (messages) => callGroq(apiKey, messages),
    log: (line) => console.log(line),
  }
  const result = await runStackReview(deps, cursor)
  if (result.cursor && result.cursor !== cursor)
    await stateRef.set({ cursor: result.cursor })
  console.log(
    `Stack names: ${result.checked} checked, ${result.hidden} taken private`,
  )
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `hidden=${result.hidden}\n`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch((error) => {
    console.error(error)
    process.exit(1)
  })

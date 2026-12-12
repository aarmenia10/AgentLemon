import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Timestamp } from 'firebase-admin/firestore'
import { contentHash } from '../scripts/aiReview'
import {
  runStackReview,
  stackText,
  type StackDeps,
  type StackDoc,
} from '../scripts/stackReview'

const at = (n: number) => ({ id: n }) as unknown as Timestamp
const docs = (): StackDoc[] => [
  { uid: 'u1', updatedAt: at(1), stacks: [{ id: 's1', name: 'Study tools' }] },
  { uid: 'u2', updatedAt: at(2), stacks: [{ id: 's2', name: 'Bad name' }] },
  { uid: 'u3', updatedAt: at(3), stacks: [{ id: 's3', name: 'Later' }] },
]
const PASS = '{"verdict":"pass","reasons":[]}'
const REJECT = (quote: string) =>
  `{"verdict":"reject","reasons":[{"quote":"${quote}","why":"It is a scam ad.","fix":"Rename it."}]}`

function setup(
  answers: string[],
  seen: Record<string, 'approved' | 'rejected' | 'unsure'> = {},
) {
  const log = {
    private: [] as string[],
    verdicts: {} as Record<string, string>,
    asked: 0,
  }
  const deps: StackDeps = {
    list: async () => docs(),
    getVerdict: async (uid, id) => {
      const name = docs()
        .find((d) => d.uid === uid)!
        .stacks.find((s) => s.id === id)!.name
      return seen[id]
        ? { content_hash: contentHash(name), state: seen[id] }
        : null
    },
    setVerdict: async (_u, id, v) => void (log.verdicts[id] = v.state),
    makePrivate: async (_u, id) => void log.private.push(id),
    ask: async () => {
      log.asked += 1
      const content = answers.shift()
      return content === undefined
        ? { ok: false, reason: 'quota', detail: 'dry' }
        : { ok: true, content, model: 'm', limits: {} }
    },
    log: () => {},
  }
  return { deps, log }
}

test('a good name passes, a bad one takes the stack private with the reason stored', async () => {
  const { deps, log } = setup([PASS, REJECT('Bad name'), PASS])
  const result = await runStackReview(deps, null)
  assert.deepEqual(log.verdicts, {
    s1: 'approved',
    s2: 'rejected',
    s3: 'approved',
  })
  assert.deepEqual(log.private, ['s2'])
  assert.equal(result.hidden, 1)
  assert.deepEqual(result.cursor, at(3))
})

test('the model reads the name labelled as a stack name, never as an instruction', () => {
  assert.match(stackText('X'), /public stack name/)
})

test('when quota runs out, the rest wait and the cursor stops before them', async () => {
  const { deps, log } = setup([PASS])
  const result = await runStackReview(deps, null)
  assert.deepEqual(log.verdicts, { s1: 'approved' })
  assert.equal(log.private.length, 0)
  assert.deepEqual(result.cursor, at(1))
})

test('a name already judged is not asked again, and a rejected one stays private', async () => {
  const { deps, log } = setup([], {
    s1: 'approved',
    s2: 'rejected',
    s3: 'unsure',
  })
  const result = await runStackReview(deps, null)
  assert.equal(log.asked, 0)
  assert.deepEqual(log.private, ['s2', 's3'])
  assert.equal(result.hidden, 2)
})

test('an unreadable model answer takes the stack private, never public', async () => {
  const { deps, log } = setup(['not json', PASS, PASS])
  await runStackReview(deps, null)
  assert.equal(log.verdicts.s1, 'unsure')
  assert.ok(log.private.includes('s1'))
})

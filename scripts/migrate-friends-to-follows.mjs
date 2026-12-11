// One-off: turns accepted friend records into mutual follows, then deletes the
// old records. Friends are now two active follows (users/{target}/followers/{follower}).
//
//   node scripts/migrate-friends-to-follows.mjs            dry run, changes nothing
//   node scripts/migrate-friends-to-follows.mjs --apply    writes, then removes old records
//
// Uses Application Default Credentials (or the Firestore emulator when
// FIRESTORE_EMULATOR_HOST is set). Safe to run twice: existing active follows
// are left alone, a pending follow becomes active, and an old record is
// deleted only after both follows are confirmed. Pending friend requests are
// not friendships and are deleted without creating anything.
import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const apply = process.argv.includes('--apply')
const projectId =
  process.env.FIREBASE_PROJECT ||
  process.env.GCLOUD_PROJECT ||
  'demo-agentlemon'
const db = getFirestore(initializeApp({ projectId }))

const pairs = new Map()
const pending = []
const snap = await db.collectionGroup('relationships').get()
for (const doc of snap.docs) {
  const owner = doc.ref.parent.parent.id
  const other = doc.id
  if (doc.get('status') === 'accepted') {
    const key = [owner, other].sort().join(':')
    pairs.set(key, [owner, other].sort())
  } else pending.push(doc.ref)
}
console.log(
  `${apply ? 'APPLY' : 'DRY RUN'} project=${projectId}: ` +
    `${pairs.size} friendships, ${pending.length} pending requests`,
)

async function ensureFollow(follower, target) {
  const ref = db.doc(`users/${target}/followers/${follower}`)
  const existing = await ref.get()
  if (existing.exists && existing.get('status') === 'active') return 'kept'
  if (!apply) return existing.exists ? 'would activate' : 'would create'
  if (existing.exists) {
    await ref.update({ status: 'active' })
    return 'activated'
  }
  await ref.set({
    follower_uid: follower,
    target_uid: target,
    status: 'active',
    created_at: FieldValue.serverTimestamp(),
  })
  return 'created'
}

let done = 0
for (const [a, b] of pairs.values()) {
  const [x, y] = [await ensureFollow(a, b), await ensureFollow(b, a)]
  console.log(`${a} <-> ${b}: ${a}->${b} ${x}, ${b}->${a} ${y}`)
  if (!apply) continue
  const [one, two] = await Promise.all([
    db.doc(`users/${b}/followers/${a}`).get(),
    db.doc(`users/${a}/followers/${b}`).get(),
  ])
  if (one.get('status') !== 'active' || two.get('status') !== 'active') {
    console.error(`  skipped delete: follows not both active`)
    continue
  }
  const batch = db.batch()
  batch.delete(db.doc(`users/${a}/relationships/${b}`))
  batch.delete(db.doc(`users/${b}/relationships/${a}`))
  await batch.commit()
  done++
}
if (apply) {
  for (const ref of pending) await ref.delete()
  console.log(
    `Migrated ${done} friendships, removed ${pending.length} pending requests`,
  )
}

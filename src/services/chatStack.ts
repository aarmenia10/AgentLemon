import {
  doc,
  getDocFromServer,
  runTransaction,
  type Transaction,
} from 'firebase/firestore'
import { getFirebaseServices } from '@/lib/firebase'
import type { ChatItemRef } from '@/lib/chat'
import { loadHomeSources } from '@/lib/homeData'
import { copyItem, itemKey } from '@/lib/stacks'
import { skillRepository } from '@/lib/skillRepository'
import { createAgentStore } from './agentStore'
import { publicCouncils } from './councilPublic'
import { createCouncilStore } from './councilStore'
import { createSkillStore } from './skillStore'
import { createStackStore } from './stackStore'

async function privateId(uid: string, item: ChatItemRef) {
  // A stable per-account copy id makes retries and adding to multiple stacks
  // reuse the same library item without changing the item schema.
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify([uid, item.kind, item.id])),
  )
  return (
    'copy-' +
    Array.from(new Uint8Array(digest).slice(0, 16), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
  )
}

export async function addChatItemToStack(
  uid: string,
  item: ChatItemRef,
  stackId: string,
) {
  const { db, auth } = getFirebaseServices()
  await auth.authStateReady()
  if (auth.currentUser?.uid !== uid || !auth.currentUser.emailVerified)
    throw new Error('Confirm your email address before saving an item.')

  const sources = await loadHomeSources()
  const source = {
    agent: sources.agents,
    skill: sources.skills,
    council: sources.councils,
  }[item.kind].find(({ id }) => id === item.id)
  if (!source) throw new Error('This item is no longer in the public catalog.')

  const store = createStackStore(db, uid)
  const stage = (tx: Transaction, id: string) => {
    const key = itemKey(item.kind, id)
    return store.stageChange(
      tx,
      (base) => copyItem(base, key, stackId, new Date()),
      [{ type: 'move', stack: stackId, item: key, detail: 'copy' }],
    )
  }
  const placeOwnedItem = async (id: string) => {
    const ref = doc(db, `${item.kind}s`, id)
    const record = await getDocFromServer(ref)
    if (!record.exists()) return false
    if (record.get('owner_uid') !== uid)
      throw new Error('The item ID is already in use.')
    await runTransaction(db, async (tx) => {
      const latest = await tx.get(ref)
      if (latest.get('owner_uid') !== uid)
        throw new Error('The item changed. Try again.')
      await stage(tx, id)
    })
    return true
  }
  if (source.author.uid === uid && (await placeOwnedItem(item.id))) return
  const id = await privateId(uid, item)
  if (await placeOwnedItem(id)) return

  const alongside = (tx: Transaction) => stage(tx, id)
  if (item.kind === 'agent') {
    const agent = sources.agents.find((agent) => agent.id === item.id)!
    await createAgentStore(db, uid).createAgent(
      { ...agent, id, visibility: 'private' },
      alongside,
    )
  } else if (item.kind === 'skill') {
    const skill = await skillRepository.getSkillVersion(item.id, source.version)
    await createSkillStore(db, uid).createSkill(
      { ...skill, id, visibility: 'private' },
      alongside,
    )
  } else {
    const { council } = await publicCouncils.get(item.id, source.version)
    await createCouncilStore(db, uid).create(
      { ...council, id, visibility: 'private' },
      alongside,
    )
  }
}

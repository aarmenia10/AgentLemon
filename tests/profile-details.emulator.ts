import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing'
import { doc, setDoc, serverTimestamp, deleteDoc } from 'firebase/firestore'
import { createProfileDetailsStore } from '../src/services/profileDetailsStore'

test('profile details: owner writes preset ids, signed-in people read, nothing else', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'demo-agentlemon',
    firestore: { rules: await readFile('firestore.rules', 'utf8') },
  })
  try {
    await env.clearFirestore()
    await env.withSecurityRulesDisabled(async (c) => {
      for (const u of ['alice', 'bob'])
        await setDoc(doc(c.firestore(), 'users', u), { handle: `${u}-user` })
    })
    const alice = env.authenticatedContext('alice').firestore()
    const bob = env.authenticatedContext('bob').firestore()
    const anon = env.unauthenticatedContext().firestore()
    const mine = createProfileDetailsStore(alice, 'alice')
    const theirs = createProfileDetailsStore(bob, 'bob')

    assert.equal((await mine.get('alice')).bio, '', 'missing reads as defaults')
    await assertSucceeds(
      mine.save({
        bio: 'Finance student.',
        links: ['https://example.com/me'],
        banner: 'dusk',
        avatar: 'google',
      }),
    )
    assert.equal((await theirs.get('alice')).banner, 'dusk')
    await assertFails(createProfileDetailsStore(anon, 'x').get('alice'))
    // Others cannot write your document.
    await assertFails(
      setDoc(doc(bob, 'profile_details', 'alice'), {
        bio: '',
        links: [],
        banner: 'lemon',
        avatar: 'google',
        updated_at: serverTimestamp(),
      }),
    )
    const base = { bio: 'x', links: [], banner: 'lemon', avatar: 'bolt' }
    const write = (extra: Record<string, unknown>) =>
      setDoc(doc(alice, 'profile_details', 'alice'), {
        ...base,
        updated_at: serverTimestamp(),
        ...extra,
      })
    await assertSucceeds(write({}))
    await assertFails(write({ bio: 'x'.repeat(241) }))
    await assertFails(write({ links: ['a', 'b', 'c', 'd', 'e'] }))
    await assertFails(write({ banner: 'x'.repeat(25) }))
    await assertFails(write({ extra: 'field' }))
    await assertFails(write({ updated_at: new Date(0) }))
    await assertFails(write({ bio: 5 }))
    await assertSucceeds(deleteDoc(doc(alice, 'profile_details', 'alice')))
    // A profile must exist before details can be written.
    await assertFails(
      setDoc(
        doc(
          env.authenticatedContext('zed').firestore(),
          'profile_details',
          'zed',
        ),
        {
          ...base,
          updated_at: serverTimestamp(),
        },
      ),
    )
  } finally {
    await env.cleanup()
  }
})

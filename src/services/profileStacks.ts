import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { parsePublicStacks, type PublicStack } from '../lib/profileStacks'

async function parts() {
  const { getFirebaseServices } = await import('../lib/firebase')
  const { db, auth } = getFirebaseServices()
  await auth.authStateReady()
  return { db, uid: auth.currentUser?.uid ?? null }
}

/** A person's public stacks. Empty when they have none or you cannot read them. */
export async function getProfileStacks(owner: string): Promise<PublicStack[]> {
  if (!owner || owner.includes('/')) return []
  const { db } = await parts()
  try {
    const snap = await getDoc(doc(db, 'profile_stacks', owner))
    return snap.exists() ? parsePublicStacks(snap.data()) : []
  } catch {
    return []
  }
}

/** Replace the signed-in user's public stacks. */
export async function saveProfileStacks(stacks: PublicStack[]): Promise<void> {
  const { db, uid } = await parts()
  if (!uid) throw new Error('Sign in to share a stack.')
  await setDoc(doc(db, 'profile_stacks', uid), {
    stacks,
    updated_at: serverTimestamp(),
  })
}

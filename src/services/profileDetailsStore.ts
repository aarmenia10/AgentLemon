import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { checkDetails, parseDetails } from '../lib/profileDetails'
import type { ProfileDetails } from '../lib/profileDetails'

/** SDK-backed store; the public facade imports it only when a profile opens. */
export function createProfileDetailsStore(db: Firestore, uid: string) {
  const ref = (owner: string) => {
    if (!owner || owner.includes('/')) throw new Error('Invalid user id')
    return doc(db, 'profile_details', owner)
  }
  return {
    /** Missing documents read as the defaults. */
    async get(owner: string): Promise<ProfileDetails> {
      const snap = await getDoc(ref(owner))
      return parseDetails(snap.exists() ? snap.data() : undefined)
    },
    async save(input: ProfileDetails): Promise<ProfileDetails> {
      const next = checkDetails(input)
      await setDoc(ref(uid), { ...next, updated_at: serverTimestamp() })
      return next
    },
  }
}

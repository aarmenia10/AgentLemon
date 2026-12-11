import type { ProfileDetails } from '../lib/profileDetails'

async function store() {
  const [{ getFirebaseServices }, { createProfileDetailsStore }] =
    await Promise.all([
      import('../lib/firebase'),
      import('./profileDetailsStore'),
    ])
  const { db, auth } = getFirebaseServices()
  await auth.authStateReady()
  if (!auth.currentUser) throw new Error('Sign in to see profiles')
  return createProfileDetailsStore(db, auth.currentUser.uid)
}

export async function getProfileDetails(uid: string): Promise<ProfileDetails> {
  return (await store()).get(uid)
}

export async function saveProfileDetails(
  input: ProfileDetails,
): Promise<ProfileDetails> {
  return (await store()).save(input)
}

import { useEffect, useState } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import { stackNameHash } from '@/lib/stackNameHash'

export interface NameVerdict {
  state: 'rejected' | 'unsure'
  reasons: { quote: string; why: string; fix: string }[]
}

/**
 * Whether the automatic review turned this stack's current name down. A verdict
 * only counts while its hash matches the name, so renaming clears it.
 */
export function useStackNameVerdict(
  stackId: string,
  name: string,
  isPublic: boolean,
): NameVerdict | null {
  const { user } = useAuth()
  const uid = user?.uid ?? null
  const [verdict, setVerdict] = useState<NameVerdict | null>(null)
  useEffect(() => {
    if (!uid || isPublic) return void setVerdict(null)
    let active = true
    void (async () => {
      try {
        const [{ getFirebaseServices }, { doc, getDoc }, hash] =
          await Promise.all([
            import('@/lib/firebase'),
            import('firebase/firestore'),
            stackNameHash(name),
          ])
        const { db } = getFirebaseServices()
        const snap = await getDoc(
          doc(db, 'safety_reviews', `stack_${uid}_${stackId}`),
        )
        const data = snap.exists() ? snap.data() : null
        if (
          active &&
          data?.content_hash === hash &&
          (data.state === 'rejected' || data.state === 'unsure')
        )
          setVerdict({
            state: data.state,
            reasons: Array.isArray(data.reasons) ? data.reasons : [],
          })
        else if (active) setVerdict(null)
      } catch {
        if (active) setVerdict(null)
      }
    })()
    return () => {
      active = false
    }
  }, [uid, stackId, name, isPublic])
  return verdict
}

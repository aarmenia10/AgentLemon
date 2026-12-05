import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { getFirebaseServices } from '@/lib/firebase'

export type BugReportStatus = 'new' | 'seen' | 'fixed' | 'wontfix'

export interface BugReportInput {
  whatHappened: string
  whatExpected: string
  contactEmail: string
  pagePath: string
  userAgent: string
  screenSize: string
  theme: 'light' | 'dark'
  buildId: string
  uid?: string
}

export interface BugReport extends BugReportInput {
  path: string
  status: BugReportStatus
  createdAt: string
  updatedAt?: string
}

const RATE_WINDOW_MS = 60 * 60 * 1000
const RATE_LIMIT = 3

export class BugReportRateLimitError extends Error {
  constructor(signedIn: boolean) {
    super(
      signedIn
        ? 'Too many bug reports were submitted recently. Please try again in about an hour.'
        : 'Too many reports came in from signed-out visitors in the last hour. Sign in to send yours now, or try again later.',
    )
  }
}

export async function submitBugReport(input: BugReportInput) {
  const { db } = getFirebaseServices()
  const ref = doc(db, 'bug_reports', crypto.randomUUID())
  const userKey = input.uid ?? 'anonymous'
  const rateRef = doc(db, 'bug_report_rate_limits', userKey)

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(rateRef)
    const previous = snapshot.data()
    const windowStartedAt = previous?.windowStartedAt
    const expired =
      typeof windowStartedAt?.toMillis === 'function' &&
      windowStartedAt.toMillis() <= Date.now() - RATE_WINDOW_MS
    const count = !previous || expired ? 1 : Number(previous.count) + 1
    // Signed-out visitors share one pool (rules have no IP to key by), so
    // point them at the way around it.
    if (count > RATE_LIMIT) throw new BugReportRateLimitError(!!input.uid)

    transaction.set(ref, {
      ...input,
      createdAt: serverTimestamp(),
      status: 'new',
    })
    transaction.set(rateRef, {
      userKey,
      windowStartedAt:
        !previous || expired ? serverTimestamp() : windowStartedAt,
      count,
      lastReportId: ref.id,
    })
  })
}

export function watchBugReports(
  receive: (reports: BugReport[]) => void,
  fail: () => void,
) {
  const { db } = getFirebaseServices()
  return onSnapshot(
    query(collection(db, 'bug_reports'), orderBy('createdAt', 'desc')),
    (snapshot) =>
      receive(
        snapshot.docs.map((entry) => {
          const data = entry.data()
          return {
            path: entry.ref.path,
            whatHappened: data.whatHappened,
            whatExpected: data.whatExpected,
            contactEmail: data.contactEmail,
            pagePath: data.pagePath,
            userAgent: data.userAgent,
            screenSize: data.screenSize,
            theme: data.theme,
            buildId: data.buildId,
            ...(typeof data.uid === 'string' ? { uid: data.uid } : {}),
            status: data.status,
            createdAt: dateString(data.createdAt),
            ...(data.updatedAt
              ? { updatedAt: dateString(data.updatedAt) }
              : {}),
          }
        }),
      ),
    fail,
  )
}

export function watchNewBugReportCount(
  receive: (count: number) => void,
  fail: () => void,
) {
  const { db } = getFirebaseServices()
  return onSnapshot(
    query(collection(db, 'bug_reports'), where('status', '==', 'new')),
    (snapshot) => receive(snapshot.size),
    fail,
  )
}

export async function updateBugReportStatus(
  path: string,
  status: BugReportStatus,
) {
  await updateDoc(doc(getFirebaseServices().db, path), {
    status,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteBugReport(path: string) {
  await deleteDoc(doc(getFirebaseServices().db, path))
}

function dateString(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof value.toDate === 'function'
  )
    return value.toDate().toISOString()
  return typeof value === 'string' ? value : ''
}

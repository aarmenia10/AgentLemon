export const AUTH_DEADLINE_MS = 12_000

export class AuthDeadlineError extends Error {}

export async function withAuthDeadline<T>(start: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new AuthDeadlineError()), AUTH_DEADLINE_MS)
  })
  try {
    return await Promise.race([start(), deadline])
  } finally {
    clearTimeout(timer)
  }
}

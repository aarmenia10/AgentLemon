/** SHA-256 of a stack name, as hex. Matches `contentHash` in scripts/aiReview.ts. */
export async function stackNameHash(name: string): Promise<string> {
  const bytes = new TextEncoder().encode(name)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

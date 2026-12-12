// Groq chat client for the safety review. Free tier only: a rate limit means
// "stop and try next run", never "pay". Only models that are large enough to
// judge a security review are listed; there is deliberately no small fallback.
export const MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-safeguard-20b',
] as const

export interface Limits {
  limitRequests?: string
  limitTokens?: string
  remainingRequests?: string
  remainingTokens?: string
  resetRequests?: string
  resetTokens?: string
}
export type AiResult =
  | { ok: true; content: string; model: string; limits: Limits }
  | { ok: false; reason: 'quota' | 'error'; detail: string }

export function readLimits(headers: {
  get(name: string): string | null
}): Limits {
  const h = (n: string) => headers.get(`x-ratelimit-${n}`) ?? undefined
  return {
    limitRequests: h('limit-requests'),
    limitTokens: h('limit-tokens'),
    remainingRequests: h('remaining-requests'),
    remainingTokens: h('remaining-tokens'),
    resetRequests: h('reset-requests'),
    resetTokens: h('reset-tokens'),
  }
}

export async function callGroq(
  apiKey: string,
  messages: { role: string; content: string }[],
  fetchImpl: typeof fetch = fetch,
  models: readonly string[] = MODELS,
): Promise<AiResult> {
  let quota = 0
  let detail = ''
  for (const model of models) {
    const response = await fetchImpl(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${apiKey}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0,
          max_completion_tokens: 1500,
          response_format: { type: 'json_object' },
          ...(model.startsWith('openai/gpt-oss')
            ? { reasoning_effort: 'low' }
            : {}),
        }),
      },
    ).catch((error: unknown) => error as Error)
    if (response instanceof Error)
      return { ok: false, reason: 'error', detail: response.message }
    if (response.status === 429) {
      quota += 1
      detail = `${model} rate limited (retry after ${response.headers.get('retry-after') ?? '?'}s)`
      continue
    }
    if (!response.ok) {
      // A retired or unavailable model: try the next one, say so in the log.
      detail = `${model} returned HTTP ${response.status}`
      continue
    }
    const body = (await response.json()) as {
      choices?: { message?: { content?: string } }[]
    }
    const content = body.choices?.[0]?.message?.content
    if (typeof content === 'string' && content)
      return { ok: true, content, model, limits: readLimits(response.headers) }
    detail = `${model} returned no content`
  }
  return {
    ok: false,
    reason: quota === models.length ? 'quota' : 'error',
    detail,
  }
}

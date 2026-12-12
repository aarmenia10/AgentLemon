// Prints the models the key can use and the free-tier limits Groq reports in
// its response headers. Run from the Safety review workflow with probe=true.
import { MODELS, readLimits } from './groqClient'

const key = process.env.GROQ_API_KEY
if (!key) throw new Error('GROQ_API_KEY is not set')
const headers = {
  authorization: `Bearer ${key}`,
  'content-type': 'application/json',
}

const list = await fetch('https://api.groq.com/openai/v1/models', { headers })
const ids = list.ok
  ? ((await list.json()) as { data: { id: string }[] }).data
      .map((m) => m.id)
      .sort()
  : []
console.log(`Models the key can use (${ids.length}):\n${ids.join('\n')}`)
for (const model of MODELS) {
  console.log(
    `\n${model}: ${ids.includes(model) ? 'available' : 'NOT in the list'}`,
  )
  const reply = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: 'Reply with the word ok.' }],
      max_completion_tokens: 20,
    }),
  })
  console.log(`  HTTP ${reply.status}`)
  console.log(`  limits: ${JSON.stringify(readLimits(reply.headers))}`)
}

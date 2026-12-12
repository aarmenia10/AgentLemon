import { test } from 'node:test'
import assert from 'node:assert/strict'
import { summarizeSkill } from '../scripts/skillExport'
import { skillVersionPath } from '../src/lib/skillSchema'
import { createSkillReader } from '../packages/mcp-server/src/skills'
import { SCRIPT_WARNING } from '../packages/mcp-server/src/shared'
import { skill } from './skillFixture'

// Owner decision, 2026-12-12: public skills may hold scripts, and the AI that
// pulls one must tell the user, show the scripts and ask first.
const scripted = skill()
scripted.files.push({
  path: 'scripts/fill.py',
  kind: 'script',
  content: 'print("hi")\n',
})
const plain = skill()

function reader(item = scripted) {
  return createSkillReader(async (path) => {
    if (path === 'skills.json')
      return { skill_schema_version: 1, skills: [summarizeSkill(item)] }
    if (path === skillVersionPath(item.id, item.version)) return item
    throw new Error('missing ' + path)
  })
}
const body = (result: unknown) =>
  JSON.parse(
    (result as { content: { text: string }[] }).content[0].text,
  ) as Record<string, unknown>

test('get_skill carries the script warning and lists the scripts', async () => {
  const call = reader()
  const loaded = body(await call('get_skill', { skill_id: scripted.id }))
  assert.equal(loaded.script_warning, SCRIPT_WARNING)
  assert.deepEqual(loaded.script_files, ['scripts/fill.py'])
  assert.match(SCRIPT_WARNING, /show them the script files/)
  assert.match(SCRIPT_WARNING, /ask for their go-ahead/)
})

test('get_skill_file warns on a script file only', async () => {
  const call = reader()
  const ref = `skill:${scripted.id}@${scripted.version}`
  const script = body(
    await call('get_skill_file', { ref, path: 'scripts/fill.py' }),
  )
  assert.equal(script.script_warning, SCRIPT_WARNING)
  const reference = body(
    await call('get_skill_file', { ref, path: 'references/fields.md' }),
  )
  assert.equal('script_warning' in reference, false)
})

test('a skill without scripts carries no script warning', async () => {
  const call = reader(plain)
  const loaded = body(await call('get_skill', { skill_id: plain.id }))
  assert.equal('script_warning' in loaded, false)
  assert.equal('script_files' in loaded, false)
})

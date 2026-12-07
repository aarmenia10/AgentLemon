import { readdir, readFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  validateSkillManifest,
  classifySkillFile,
  isBinarySkillFile,
  parseSkillFrontmatter,
} from '../src/lib/skillSchema'
import { validateCouncilManifest } from '../src/lib/councilSchema'
import { lintSkill } from '../src/lib/safetyLinter'
import { lintCouncil } from '../src/services/councilSafety'
import { checkSelfContained } from '../src/lib/selfContained'
import { detectAppTools, extractItemText } from '../src/lib/portability'
import type { SkillManifest, SkillFile } from '../src/types/skill'
import type { CouncilManifest } from '../src/types/council'
import type { AgentAuthor } from '../src/types/agent'

export const OFFICIAL_AUTHOR = {
  uid: 'agentforge',
  name: 'AgentLemon',
  handle: 'agentlemon',
  verified: true,
} as const
export function isOfficialAuthor(value: AgentAuthor) {
  return (
    value.uid === OFFICIAL_AUTHOR.uid &&
    value.name === OFFICIAL_AUTHOR.name &&
    value.handle === OFFICIAL_AUTHOR.handle &&
    value.verified
  )
}
const updatedAt = '2026-12-06T00:00:00.000Z'
const skillMetadata: Record<string, { version: string; tags: string[] }> = {
  'email-reply-drafter': { version: '1.0.1', tags: ['sample'] },
  'meeting-notes-cleanup': { version: '1.0.1', tags: ['sample'] },
  'morning-news-brief': { version: '1.0.1', tags: ['sample'] },
  'research-source-check': { version: '1.0.1', tags: ['sample'] },
  'weekly-plan': { version: '1.0.1', tags: ['sample'] },
  'weak-spot-finder': {
    version: '1.0.0',
    tags: ['study', 'exam-prep', 'diagnosis'],
  },
  'flashcard-maker': {
    version: '1.0.0',
    tags: ['study', 'retrieval-practice'],
  },
  'study-packet-builder': {
    version: '1.0.0',
    tags: ['study', 'learning-materials'],
  },
  'cheat-sheet-builder': {
    version: '1.0.0',
    tags: ['study', 'exam-prep', 'reference'],
  },
  'practice-quiz-maker': {
    version: '1.0.0',
    tags: ['study', 'retrieval-practice', 'adaptive-learning'],
  },
  'mistake-log-review': {
    version: '1.0.0',
    tags: ['study', 'reflection', 'exam-prep'],
  },
  'concept-explainer': {
    version: '1.0.0',
    tags: ['study', 'learning-materials', 'explanations'],
  },
  'lecture-notes-cleanup': {
    version: '1.0.0',
    tags: ['study', 'notes', 'organization'],
  },
  'practice-exam-simulator': {
    version: '1.0.0',
    tags: ['study', 'exam-prep', 'simulation'],
  },
  'spaced-review-planner': {
    version: '1.0.0',
    tags: ['study', 'planning', 'retention'],
  },
  'job-posting-analyzer': {
    version: '1.0.0',
    tags: ['career', 'job-search', 'analysis'],
  },
  'resume-bullet-rewriter': {
    version: '1.0.0',
    tags: ['career', 'resume', 'writing'],
  },
  'cover-letter-drafter': {
    version: '1.0.0',
    tags: ['career', 'cover-letter', 'writing'],
  },
  'interview-prep-questions': {
    version: '1.0.0',
    tags: ['career', 'interview', 'practice'],
  },
  'email-to-action-items': {
    version: '1.0.0',
    tags: ['productivity', 'email', 'planning'],
  },
  'three-statement-model': {
    version: '1.0.1',
    tags: ['finance', 'financial-modeling', 'education'],
  },
  'dcf-valuation-model': {
    version: '1.0.1',
    tags: ['finance', 'valuation', 'education'],
  },
  'sensitivity-and-scenario-tables': {
    version: '1.0.1',
    tags: ['finance', 'financial-modeling', 'sensitivity'],
  },
  'comparable-companies-analysis': {
    version: '1.0.1',
    tags: ['finance', 'valuation', 'comparables'],
  },
  'market-close-brief': {
    version: '1.0.1',
    tags: ['markets', 'briefing', 'education'],
  },
  'market-open-brief': {
    version: '1.0.1',
    tags: ['markets', 'briefing', 'education'],
  },
  'earnings-report-summary': {
    version: '1.0.1',
    tags: ['markets', 'earnings', 'education'],
  },
  'economic-calendar-brief': {
    version: '1.0.1',
    tags: ['markets', 'economics', 'briefing'],
  },
  'stock-snapshot': {
    version: '1.0.1',
    tags: ['markets', 'equities', 'education'],
  },
  'fed-decision-explainer': {
    version: '1.0.1',
    tags: ['markets', 'central-banks', 'education'],
  },
  'monte-carlo-simulation': {
    version: '1.0.1',
    tags: ['finance', 'financial-modeling', 'simulation'],
  },
  'lbo-model': {
    version: '1.0.1',
    tags: ['finance', 'financial-modeling', 'education'],
  },
  'wacc-calculator': {
    version: '1.0.1',
    tags: ['finance', 'valuation', 'financial-modeling'],
  },
  'capital-budgeting-npv-irr': {
    version: '1.0.1',
    tags: ['finance', 'capital-budgeting', 'education'],
  },
  'loan-amortization-schedule': {
    version: '1.0.1',
    tags: ['finance', 'loans', 'financial-modeling'],
  },
  'bond-pricing-duration-convexity': {
    version: '1.0.1',
    tags: ['finance', 'fixed-income', 'valuation'],
  },
  'black-scholes-option-pricing': {
    version: '1.0.1',
    tags: ['finance', 'options', 'education'],
  },
  'binomial-option-pricing': {
    version: '1.0.1',
    tags: ['finance', 'options', 'financial-modeling'],
  },
  'portfolio-optimization-efficient-frontier': {
    version: '1.0.1',
    tags: ['finance', 'portfolio', 'optimization'],
  },
  'value-at-risk': {
    version: '1.0.1',
    tags: ['finance', 'risk', 'financial-modeling'],
  },
  'capm-beta-regression': {
    version: '1.0.1',
    tags: ['finance', 'risk', 'regression'],
  },
  'break-even-analysis': {
    version: '1.0.1',
    tags: ['finance', 'planning', 'analysis'],
  },
}

export function assertPortable(item: SkillManifest | CouncilManifest) {
  const isSkill = 'files' in item
  const findings = isSkill
    ? lintSkill(item).findings
    : lintCouncil(item).findings
  const blocked = findings.filter((finding) => finding.severity === 'block')
  if (blocked.length)
    throw new Error(
      `Blocked seed: ${item.id} (${blocked.map(({ rule, path }) => `${rule} ${path}`).join(', ')})`,
    )
  const text = isSkill
    ? extractItemText(item)
    : [
        item.name,
        item.description,
        item.instructions,
        ...item.members.map(({ role }) => role),
      ].join('\n')
  const tools = detectAppTools(text)
  const warnings = checkSelfContained(item, isSkill ? 'skill' : 'council', {
    phase: 'save',
  })
  if (tools.length || warnings.length)
    throw new Error(
      `Non-portable seed: ${item.id} (${[
        ...tools,
        ...warnings.map(({ code, where }) => `${code} ${where}`),
      ].join(', ')})`,
    )
}

async function collectFiles(
  root: string,
  directory = root,
): Promise<SkillFile[]> {
  const files: SkillFile[] = []
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort(
    (a, b) => a.name.localeCompare(b.name, 'en'),
  )) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...(await collectFiles(root, path)))
    else if (entry.isFile()) {
      const relativePath = relative(root, path).split(sep).join('/')
      // Windows checkouts turn LF into CRLF; published text must not depend on
      // the machine that built it.
      const content = (await readFile(path, 'utf8')).replace(/\r\n/g, '\n')
      if (isBinarySkillFile(relativePath, content))
        throw new Error(`Seed skill contains a non-text file: ${relativePath}`)
      files.push({
        path: relativePath,
        content,
        kind: classifySkillFile(relativePath, content),
      })
    } else throw new Error(`Seed skill contains an unsupported entry: ${path}`)
  }
  return files
}

export async function loadSeedSkills(): Promise<SkillManifest[]> {
  const root = fileURLToPath(
    new URL('../src/data/seedSkills/', import.meta.url),
  )
  const directories = (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en'))
  for (const id of directories)
    if (!Object.hasOwn(skillMetadata, id))
      throw new Error(`Seed skill has no metadata: ${id}`)
  return Promise.all(
    directories.map(async (id) => {
      const files = await collectFiles(join(root, id))
      const instructions = files.find((file) => file.path === 'SKILL.md')
      if (!instructions)
        throw new Error(`Seed skill is missing SKILL.md: ${id}`)
      const frontmatter = parseSkillFrontmatter(instructions.content)
      if (!frontmatter.ok)
        throw new Error(`Seed skill has invalid frontmatter: ${id}`)
      const manifest: SkillManifest = {
        skill_schema_version: 1,
        visibility: 'public',
        id,
        version: skillMetadata[id].version,
        name: frontmatter.value.name,
        description: frontmatter.value.description,
        author: OFFICIAL_AUTHOR,
        tags: skillMetadata[id].tags,
        files,
        stats: { updated_at: updatedAt },
      }
      const validated = validateSkillManifest(manifest)
      if (!validated.ok)
        throw new Error(
          `Invalid seed skill ${id}: ${validated.issues.map(({ path, message }) => `${path}: ${message}`).join('; ')}`,
        )
      assertPortable(validated.value)
      return validated.value
    }),
  )
}

export async function loadSeedCouncils(): Promise<CouncilManifest[]> {
  const root = fileURLToPath(
    new URL('../src/data/seedCouncils/', import.meta.url),
  )
  const entries = (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
  return Promise.all(
    entries.map(async (entry) => {
      const manifest = JSON.parse(
        await readFile(join(root, entry.name), 'utf8'),
      ) as CouncilManifest
      if (entry.name !== `${manifest.id}.json`)
        throw new Error(
          `Seed council filename does not match id: ${entry.name}`,
        )
      const validated = validateCouncilManifest(manifest)
      if (!validated.ok)
        throw new Error(
          `Invalid seed council ${manifest.id}: ${validated.issues.map(({ path, message }) => `${path}: ${message}`).join('; ')}`,
        )
      if (!isOfficialAuthor(validated.value.author))
        throw new Error(
          `Seed council has a non-official author: ${manifest.id}`,
        )
      assertPortable(validated.value)
      return validated.value
    }),
  )
}

import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildVersionFiles, writeSkillFiles } from '../scripts/export-catalog'
import {
  applySeedCouncils,
  emptyCouncilExport,
  memberIsPublished,
} from '../scripts/councilExport'
import {
  applySeedSkills,
  emptySkillExport,
  summarizeSkill,
} from '../scripts/skillExport'
import {
  assertPortable,
  loadSeedCouncils,
  loadSeedSkills,
} from '../scripts/seedItems'
import { lintSkill } from '../src/lib/safetyLinter'
import {
  parsePublicSkillIndex,
  parsePublicSkillVersion,
  skillVersionPath,
  validateSkillManifest,
} from '../src/lib/skillSchema'
import { SEED_AGENTS } from '../src/data/seedAgents'
import type { SkillManifest } from '../src/types/skill'
import type { CouncilManifest } from '../src/types/council'
import { createSkillReader } from '../packages/mcp-server/src/skills'
import { createCouncilReader } from '../packages/mcp-server/src/councils'
import { createConnector } from '../packages/connector/src/connector'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const parse = (result: unknown) =>
  JSON.parse((result as { content: { text: string }[] }).content[0].text) as {
    candidates: { id: string }[]
  }

// The 2026-12-07 depth pass rewrote these official skills as new versions.
const DEPTH_PASS_SKILLS = [
  'binomial-option-pricing',
  'black-scholes-option-pricing',
  'bond-pricing-duration-convexity',
  'break-even-analysis',
  'capital-budgeting-npv-irr',
  'capm-beta-regression',
  'comparable-companies-analysis',
  'dcf-valuation-model',
  'earnings-report-summary',
  'economic-calendar-brief',
  'fed-decision-explainer',
  'lbo-model',
  'loan-amortization-schedule',
  'market-close-brief',
  'market-open-brief',
  'monte-carlo-simulation',
  'portfolio-optimization-efficient-frontier',
  'sensitivity-and-scenario-tables',
  'stock-snapshot',
  'three-statement-model',
  'value-at-risk',
  'wacc-calculator',
]

const EXPECTED_SEED_AGENT_IDS = [
  'campaign-brief-crew',
  'story-continuity-editor',
  'corpus-evidence-reviewer',
  'incident-hypothesis-review',
  'sec-10k-auditor',
  'react19-tailwind-modernizer',
  'solidity-reentrancy-guard',
  'postgres-index-tuner',
  'academic-paper-synthesizer',
  'fastapi-mcp-scaffolder',
  'k8s-manifest-hardening',
  'executive-strategy-memo',
  'python-regex-deobfuscator',
  'churn-risk-forecaster',
  'exam-prep-coach',
  'financial-model-reviewer',
  'valuation-analyst',
  'bug-reproduction-coach',
  'code-change-review-coach',
  'household-money-review-coach',
  'debt-payoff-strategy-coach',
  'thirteen-week-cash-flow-planner',
  'job-offer-compensation-coach',
  'research-scope-interviewer',
  'research-claim-auditor',
  'decision-evidence-mapper',
  'interview-theme-synthesizer',
  'release-readiness-coach',
  'vendor-quote-decision-coach',
  'customer-case-resolution-coach',
  'workflow-handoff-designer',
  'weekly-business-review-facilitator',
  'podcast-episode-producer',
  'presentation-coach',
  'freelance-scope-and-quote-planner',
  'course-project-planner',
  'assignment-rubric-reviewer',
  'career-transition-mapper',
  'scholarship-application-planner',
  'networking-outreach-coach',
  'money-goals-planner',
  'contract-plain-language-reviewer',
  'portfolio-rebalancing-coach',
  'spreadsheet-automation-builder',
]

test('official agent seed ids match the curated registry list', () => {
  assert.deepEqual(
    SEED_AGENTS.map(({ id }) => id),
    EXPECTED_SEED_AGENT_IDS,
  )
})

test('the second round of official agents has only task-specific final steps and checks', () => {
  const firstReviewed = EXPECTED_SEED_AGENT_IDS.indexOf(
    'bug-reproduction-coach',
  )
  for (const agent of SEED_AGENTS.slice(firstReviewed)) {
    const { instructions, verification_rules } = agent.prompt_blueprint
    assert.equal(agent.version, '1.0.0', agent.id)
    assert.deepEqual(agent.tools_required, [], agent.id)
    assert.ok(instructions.length > 0, agent.id)
    assert.ok(
      !instructions.includes(
        'Check the deliverable against every verification rule, the requested scope, and output schema before returning.',
      ),
      agent.id,
    )
    assert.ok(
      verification_rules.length >= 4 && verification_rules.length <= 6,
      agent.id,
    )
  }
})

test('official skills preserve sample text, validate, lint clean, and pass portability checks', async () => {
  const [skills, councils, fixtureText] = await Promise.all([
    loadSeedSkills(),
    loadSeedCouncils(),
    readFile('tests/fixtures/sample-skills.json', 'utf8'),
  ])
  const fixtures = JSON.parse(fixtureText) as SkillManifest[]
  assert.deepEqual(
    skills
      .filter(({ id }) => fixtures.some((fixture) => fixture.id === id))
      .map(({ id }) => id),
    [
      'email-reply-drafter',
      'meeting-notes-cleanup',
      'morning-news-brief',
      'research-source-check',
      'weekly-plan',
    ],
  )
  assert.deepEqual(
    councils.map(({ id }) => id),
    [
      'bug-fix-council',
      'career-pivot-council',
      'exam-prep-council',
      'financial-model-council',
      'household-money-review-council',
      'investment-memo-council',
      'job-application-council',
      'podcast-episode-council',
      'research-brief-council',
      'small-business-cash-review-council',
      'student-capstone-council',
    ],
  )
  for (const seed of skills) {
    const previous = fixtures.find(({ id }) => id === seed.id)
    if (previous) {
      assert.equal(seed.version, '1.0.1')
      assert.equal(
        seed.description,
        previous.description.replace('Sample: ', ''),
      )
      assert.equal(
        seed.files.find(({ path }) => path === 'SKILL.md')?.content,
        previous.files
          .find(({ path }) => path === 'SKILL.md')
          ?.content.replaceAll('Sample: ', ''),
      )
    } else
      assert.equal(
        seed.version,
        DEPTH_PASS_SKILLS.includes(seed.id) ? '1.0.1' : '1.0.0',
      )
    assert.deepEqual(seed.author, {
      uid: 'agentforge',
      name: 'AgentLemon',
      handle: 'agentlemon',
      verified: true,
    })
    assert.equal(validateSkillManifest(seed).ok, true)
    assert.deepEqual(lintSkill(seed).findings, [])
    assert.doesNotThrow(() => assertPortable(seed))
  }
})

test('seed skills replace id squatters and export searchable public files', async () => {
  const skills = await loadSeedSkills()
  const seed = skills.find(({ id }) => id === 'email-reply-drafter')!
  const squatter = {
    ...seed,
    author: {
      uid: 'personal-account',
      name: 'Personal Owner',
      handle: 'personal-owner',
      verified: false,
    },
    description: 'Personal copy',
  }
  const notices: { id: string; reason: string }[] = []
  const output = applySeedSkills(
    {
      skillIndex: {
        skill_schema_version: 1,
        skills: [summarizeSkill(squatter)],
      },
      skillFiles: new Map([[skillVersionPath(seed.id, '1.0.0'), squatter]]),
    },
    skills,
    (notice) => notices.push(notice),
  )
  const index = parsePublicSkillIndex(output.skillIndex)
  const entry = index.skills.find(({ id }) => id === seed.id)!
  assert.equal(entry.author.name, 'AgentLemon')
  assert.equal(entry.version, '1.0.1')
  assert.ok(
    notices.some(
      ({ id, reason }) => id === seed.id && reason === 'seed-id squatter',
    ),
  )
  assert.deepEqual(
    [...output.skillFiles.keys()].filter((path) =>
      path.startsWith(`skills/${seed.id}/`),
    ),
    [skillVersionPath(seed.id, seed.version)],
  )
  const version = parsePublicSkillVersion(
    output.skillFiles.get(skillVersionPath(seed.id, seed.version)),
    seed.id,
    seed.version,
  )
  assert.deepEqual(version.author, entry.author)

  const testRoot = join(process.cwd(), 'logs', 'seed-export-tests')
  await mkdir(testRoot, { recursive: true })
  const directory = await mkdtemp(join(testRoot, 'agentlemon-seed-skills-'))
  try {
    await writeSkillFiles(directory, output)
    const publicIndex = parsePublicSkillIndex(
      JSON.parse(await readFile(join(directory, 'skills.json'), 'utf8')),
    )
    assert.ok(publicIndex.skills.some(({ id }) => id === seed.id))
    const publicVersion = parsePublicSkillVersion(
      JSON.parse(
        await readFile(
          join(directory, 'skills', seed.id, `${seed.version}.json`),
          'utf8',
        ),
      ),
      seed.id,
      seed.version,
    )
    assert.equal(publicVersion.author.name, 'AgentLemon')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }

  const read = async (path: string) =>
    path === 'skills.json' ? output.skillIndex : output.skillFiles.get(path)
  const localReader = createSkillReader(read)
  const localSearch = parse(
    await localReader('search_skills', { query: 'email reply' }),
  )
  assert.ok(localSearch.candidates.some(({ id }) => id === seed.id))

  const connector = createConnector({
    fetchCatalog: async (url) => {
      const path = new URL(url).pathname.replace(/^\//, '')
      if (path === 'catalog.json') return Response.json(SEED_AGENTS)
      if (path === 'skills.json') return Response.json(output.skillIndex)
      const skill = output.skillFiles.get(path)
      return skill
        ? Response.json(skill)
        : new Response('Not found', { status: 404 })
    },
  })
  const client = new Client({ name: 'seed-export-test', version: '1.0.0' })
  await client.connect(
    new StreamableHTTPClientTransport(new URL('https://connector.test/mcp'), {
      fetch: (input, init) =>
        connector(new Request(input as string | URL, init)),
    }),
  )
  try {
    const remoteSearch = parse(
      await client.callTool({
        name: 'search_skills',
        arguments: { query: 'email reply' },
      }),
    )
    assert.ok(remoteSearch.candidates.some(({ id }) => id === seed.id))
  } finally {
    await client.close()
  }
})

test('seed councils require and resolve only published official seed members', async () => {
  const skills = await loadSeedSkills()
  const agent = SEED_AGENTS[0]
  const skill = skills[0]
  const inventory = {
    catalog: [...SEED_AGENTS],
    files: buildVersionFiles(SEED_AGENTS, [], SEED_AGENTS),
    ...applySeedSkills(emptySkillExport(), skills),
  }
  const council: CouncilManifest = {
    council_schema_version: 1,
    visibility: 'public',
    id: 'seed-council-test',
    version: '1.0.0',
    name: 'Seed Council Test',
    description: 'Tests official council member resolution.',
    author: {
      uid: 'agentforge',
      name: 'AgentLemon',
      handle: 'agentlemon',
      verified: true,
    },
    tags: ['research'],
    instructions:
      'Stage 1: The evidence reviewer examines the supplied sources and outputs a source list with supported findings. Stop and ask the user to approve or edit the list. Stage 2: The source checker checks claims against the approved sources and outputs findings with citations. Stop and ask the user to approve or edit the checked report.',
    members: [
      {
        ref: { kind: 'agent', id: agent.id, version: agent.version },
        role: 'Evidence reviewer',
        order: 1,
      },
      {
        ref: { kind: 'skill', id: skill.id, version: skill.version },
        role: 'Source checker',
        order: 2,
      },
    ],
    stats: { updated_at: '2026-12-06T00:00:00.000Z' },
  }
  assert.doesNotThrow(() => assertPortable(council))
  const inventoryForMembers = {
    catalog: inventory.catalog,
    files: inventory.files,
    skillIndex: inventory.skillIndex,
    skillFiles: inventory.skillFiles,
  }
  const seededCouncils = await loadSeedCouncils()
  const areSeedMembersPublished = memberIsPublished(inventoryForMembers)
  for (const seededCouncil of seededCouncils) {
    for (const member of seededCouncil.members)
      assert.equal(
        areSeedMembersPublished(member.ref),
        true,
        `${seededCouncil.id} member ${member.ref.kind}:${member.ref.id}@${member.ref.version}`,
      )
  }
  const exportedSeedCouncils = applySeedCouncils(
    emptyCouncilExport(),
    inventoryForMembers,
    seededCouncils,
  )
  assert.deepEqual(
    exportedSeedCouncils.councilIndex.councils.map(({ id }) => id),
    [
      'bug-fix-council',
      'career-pivot-council',
      'exam-prep-council',
      'financial-model-council',
      'household-money-review-council',
      'investment-memo-council',
      'job-application-council',
      'podcast-episode-council',
      'research-brief-council',
      'small-business-cash-review-council',
      'student-capstone-council',
    ],
  )
  const isPublished = memberIsPublished(inventoryForMembers)
  for (const member of council.members)
    assert.equal(isPublished(member.ref), true)
  const result = applySeedCouncils(emptyCouncilExport(), inventoryForMembers, [
    council,
  ])
  assert.equal(result.councilIndex.councils[0].author.name, 'AgentLemon')
  const councilPath = `councils/${council.id}/${council.version}.json`
  assert.ok(result.councilFiles.has(councilPath))
  const readCouncil = async (path: string) =>
    path === 'catalog.json'
      ? inventory.catalog
      : path === 'skills.json'
        ? inventory.skillIndex
        : path === 'councils.json'
          ? result.councilIndex
          : path.startsWith('agents/')
            ? inventory.files.get(path.slice('agents/'.length))
            : path.startsWith('skills/')
              ? inventory.skillFiles.get(path)
              : result.councilFiles.get(path)
  const localReader = createCouncilReader(readCouncil)
  const localSearch = JSON.parse(
    (await localReader('search_councils', { query: 'seed council test' }))!
      .content[0].text,
  ) as { candidates: { id: string }[] }
  assert.ok(localSearch.candidates.some(({ id }) => id === council.id))

  const connector = createConnector({
    fetchCatalog: async (url) => {
      const path = new URL(url).pathname.replace(/^\//, '')
      if (path === 'catalog.json') return Response.json(inventory.catalog)
      if (path === 'skills.json') return Response.json(inventory.skillIndex)
      if (path === 'councils.json') return Response.json(result.councilIndex)
      if (path.startsWith('agents/')) {
        const agentFile = inventory.files.get(path.slice('agents/'.length))
        if (agentFile) return Response.json(agentFile)
      }
      const councilFile = result.councilFiles.get(path)
      if (councilFile) return Response.json(councilFile)
      const skillFile = inventory.skillFiles.get(path)
      if (skillFile) return Response.json(skillFile)
      return new Response('Not found', { status: 404 })
    },
  })
  const client = new Client({ name: 'seed-council-test', version: '1.0.0' })
  await client.connect(
    new StreamableHTTPClientTransport(new URL('https://connector.test/mcp'), {
      fetch: (input, init) =>
        connector(new Request(input as string | URL, init)),
    }),
  )
  try {
    const remoteSearch = parse(
      await client.callTool({
        name: 'search_councils',
        arguments: { query: 'seed council test' },
      }),
    )
    assert.ok(remoteSearch.candidates.some(({ id }) => id === council.id))
  } finally {
    await client.close()
  }

  const nonSeedAgent = {
    ...agent,
    id: 'personal-member',
    author: {
      uid: 'personal-account',
      name: 'Personal Owner',
      handle: 'personal-owner',
      verified: false,
    },
  }
  const inventoryWithPersonal = {
    ...inventoryForMembers,
    catalog: [...inventoryForMembers.catalog, nonSeedAgent],
    files: new Map(inventoryForMembers.files).set(
      `${nonSeedAgent.id}/${nonSeedAgent.version}.json`,
      nonSeedAgent,
    ),
  }
  assert.throws(
    () =>
      applySeedCouncils(emptyCouncilExport(), inventoryWithPersonal, [
        {
          ...council,
          members: [
            {
              ...council.members[0],
              ref: {
                kind: 'agent',
                id: nonSeedAgent.id,
                version: nonSeedAgent.version,
              },
            },
            council.members[1],
          ],
        },
      ]),
    /Invalid seed council/,
  )
})

/** The dependency list lives in an item's text, never in record metadata. */
export interface NotPackagedEntry {
  file_or_context: string
  what_it_is: string
  why_not_packaged: string
  where_it_lives: string
  if_missing: string
}

const columns = [
  'File or context',
  'What it is',
  'Why it is not packaged',
  'Where it lives',
  'If it is missing',
]
const keys = [
  'file_or_context',
  'what_it_is',
  'why_not_packaged',
  'where_it_lives',
  'if_missing',
] as const
export const NOT_PACKAGED_FILE = 'NOT-PACKAGED.md'

const notPackagedHeading = /^ {0,3}##[ \t]+Not packaged[ \t]*\r?$/im
const heading = /^ {0,3}#{1,2}[ \t]/m
const setupHeading = /^ {0,3}##[ \t]+Setup[ \t]*\r?$/im

export const asRecord = (
  value: unknown,
): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined

function cells(line: string) {
  const row = line.trim().replace(/^\||(?<!\\)\|$/g, '')
  return row
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replaceAll('\\|', '|'))
}

function readTable(text: string) {
  const lines = text.trim().split(/\r?\n/)
  const entries: NotPackagedEntry[] = []
  const header = cells(lines[0])
  const separator = cells(lines[1] ?? '')
  const validHeader =
    header.length === columns.length &&
    columns.every((column, index) => header[index] === column) &&
    separator.length === columns.length &&
    separator.every((cell) => /^:?-{3,}:?$/.test(cell))
  if (!validHeader) return { entries, malformed: true }

  let malformed = false
  for (const line of lines.slice(2)) {
    if (!line.trim()) continue
    const row = cells(line)
    if (
      row.length !== columns.length ||
      row.some((cell, i) => !cell && i !== 3)
    ) {
      malformed = true
      continue
    }
    const [
      file_or_context,
      what_it_is,
      why_not_packaged,
      where_it_lives,
      if_missing,
    ] = row
    entries.push({
      file_or_context,
      what_it_is,
      why_not_packaged,
      where_it_lives,
      if_missing,
    })
  }
  return { entries, malformed }
}

/** Find an agent or council table, keeping surrounding text intact. */
export function instructionTable(text: string) {
  if (!text.includes('##')) return
  const match = notPackagedHeading.exec(text)
  if (!match) return
  const start = match.index + match[0].length
  const next = text.slice(start).search(heading)
  const end = next < 0 ? text.length : start + next
  return { start, end, text: text.slice(start, end) }
}

export function skillTable(text: string) {
  const setup = setupHeading.exec(text)
  return {
    text: text.slice(0, setup?.index ?? text.length),
    setup: setup ? text.slice(setup.index + setup[0].length).trim() : '',
  }
}

export function parseNotPackaged(item: unknown) {
  const entries: NotPackagedEntry[] = []
  const warnings: string[] = []
  const record = asRecord(item)
  if (!record) return { entries, warnings }

  const collect = (text: string, where: string) => {
    const table = readTable(text)
    entries.push(...table.entries)
    if (table.malformed)
      warnings.push(
        where +
          ' must contain a five-column Not packaged table with the documented headers.',
      )
  }

  if (Array.isArray(record.files)) {
    for (const value of record.files) {
      const file = asRecord(value)
      if (
        typeof file?.path !== 'string' ||
        file.path.toLowerCase() !== NOT_PACKAGED_FILE.toLowerCase()
      )
        continue
      if (file.kind === 'reference' && typeof file.content === 'string')
        collect(skillTable(file.content).text, NOT_PACKAGED_FILE)
      else warnings.push(NOT_PACKAGED_FILE + ' must be a root reference file.')
    }
  } else if (typeof record.instructions === 'string') {
    const table = instructionTable(record.instructions)
    if (table) collect(table.text, 'instructions')
  } else {
    const blueprint = asRecord(record.prompt_blueprint)
    const sources = [
      blueprint?.system_prompt,
      ...(Array.isArray(blueprint?.instructions) ? blueprint.instructions : []),
    ]
    for (const source of sources) {
      if (typeof source !== 'string') continue
      const table = instructionTable(source)
      if (table) collect(table.text, 'prompt_blueprint')
    }
  }
  return { entries, warnings }
}

export function formatNotPackaged(entries: readonly NotPackagedEntry[]) {
  const row = (values: readonly string[]) =>
    '| ' +
    values
      .map((value) => value.replaceAll('|', '\\|').replace(/\r?\n/g, ' '))
      .join(' | ') +
    ' |'
  return [
    row(columns),
    row(columns.map(() => '---')),
    ...entries.map((entry) => row(keys.map((key) => entry[key]))),
  ].join('\n')
}

export function generatedSetup(entries: readonly NotPackagedEntry[]) {
  return entries
    .map(
      ({ what_it_is, if_missing }) =>
        '- Have this ready: ' + what_it_is + '. ' + if_missing,
    )
    .join('\n')
}

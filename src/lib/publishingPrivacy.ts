import {
  asRecord,
  formatNotPackaged,
  generatedSetup,
  instructionTable,
  NOT_PACKAGED_FILE,
  parseNotPackaged,
  skillTable,
  type NotPackagedEntry,
} from './notPackaged'

// Only places that belong to one person count: home folders, a user's drive
// letter path, network shares, file URLs, and named personal folders or
// projects. System paths such as /etc, /tmp or C:\Program Files are ordinary
// instructions, not personal data.
const localPath =
  /(?:\bfile:\/\/\/?|\\\\(?=[\w.-]+[\\/][\w.-]+)|\b[A-Z]:[\\/](?!(?:Program Files(?: \(x86\))?|Windows|ProgramData)(?:[\\/]|\b))|(?<![\w:/.])\/(?:Users|home|mnt\/[a-z]\/Users)\/|~[\\/]|%USERPROFILE%[\\/]|\$(?:HOME|USERPROFILE)[\\/])[^\r\n\x60"'<>|()[\],;]*/gi
const privateLocation =
  /\bhttps?:\/\/(?:drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/|claude\.ai\/(?:project|projects)\/|chatgpt\.com\/g\/g-p-)[^\s<>\x60"')\]|]+|\b(?:Claude|ChatGPT) Projects?(?:[ \t]+(?:"[^"\r\n]+"|'[^'\r\n]+'|‘[^’\r\n]+’|“[^”\r\n]+”))?|\b(?:OneDrive(?:[ \t]+folder)?|Google Drive[ \t]+folder|my computer|(?:my|your|the)[ \t]+(?:Downloads|Desktop)(?:[ \t]+folder)?|Downloads|Desktop)\b/gi
// Product and UI words that make "Desktop" or "Downloads" not a folder:
// "Claude Desktop", "the desktop app", "the Downloads tab".
const brandBefore =
  /(?:Claude|ChatGPT|Codex|Copilot|Gemini|Cursor|GitHub|Docker|Slack|Zoom|Teams|Windows|Ubuntu|Remote)[ \t]+$/i
const notAFolderAfter =
  /^[ \t]+(?:apps?|tab|tabs|versions?|clients?|applications?|mode|notifications?|editions?|environments?|computers?|screens?|wallpapers?|icons?|shortcuts?|users?|browsers?|layout|view|page|button|menu|settings)\b/i
const unquotedProject =
  /^([ \t]+(?:[A-Z][\w-]*|\d+)(?:[ \t]+(?:[A-Z][\w-]*|\d+)){0,5})/

export interface PersonalLocation {
  match: string
  index: number
  kind: 'path' | 'location'
}

export function* personalLocations(text: string): Generator<PersonalLocation> {
  if (text.includes('/') || text.includes('\\')) {
    let coveredUntil = 0
    for (const found of text.matchAll(localPath)) {
      if (found.index < coveredUntil) continue
      const quote = text[found.index - 1]
      const end =
        quote === '\x60' || quote === '"' || quote === "'"
          ? text.indexOf(quote, found.index + found[0].length)
          : -1
      const quoted = end >= 0 && !/[\r\n]/.test(text.slice(found.index, end))
      const match = quoted
        ? text.slice(found.index, end)
        : found[0]
            .replace(
              /[ \t]+(?:\b(?:and|or|with|from|before|after|because|then|to|for|is|on|contains|using|when|first|next|last)\b|#).*$/i,
              '',
            )
            .trimEnd()
      coveredUntil = found.index + match.length
      yield { match, index: found.index, kind: 'path' }
    }
  }
  const lower = text.toLowerCase()
  if (
    lower.includes('drive') ||
    lower.includes('project') ||
    lower.includes('downloads') ||
    lower.includes('desktop') ||
    lower.includes('my computer') ||
    lower.includes('chatgpt.com/g/')
  ) {
    for (const found of text.matchAll(privateLocation)) {
      const end = found.index + found[0].length
      const bare = found[0].replace(/^(?:my|your|the)[ \t]+/i, '')
      if (/^(?:Downloads|Desktop)$/i.test(bare)) {
        // A folder name is capitalized; "on desktop and mobile" is not a place.
        if (bare[0] === bare[0].toLowerCase()) continue
        if (
          brandBefore.test(
            text.slice(Math.max(0, found.index - 20), found.index),
          )
        )
          continue
        if (notAFolderAfter.test(text.slice(end, end + 40))) continue
      }
      const suffix = /^(?:Claude|ChatGPT) Projects?$/i.test(found[0])
        ? (unquotedProject.exec(text.slice(end, end + 150))?.[0] ?? '')
        : ''
      yield { match: found[0] + suffix, index: found.index, kind: 'location' }
    }
  }
}

// The control characters are exactly what this check is intended to detect.
// eslint-disable-next-line no-control-regex
export const CONTROL_CHAR = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/u

/** Authored text, including schema descriptions, scripts, and nested fields. */
export function* itemTexts(
  value: unknown,
  where = '',
): Generator<{ where: string; text: string }> {
  if (typeof value === 'string') {
    yield { where, text: value }
  } else if (Array.isArray(value)) {
    for (const [index, child] of value.entries())
      yield* itemTexts(child, where + '[' + index + ']')
  } else {
    const record = asRecord(value)
    if (!record) return
    for (const key of Object.keys(record)) {
      if (
        !where &&
        ['author', 'id', 'owner_uid', 'shared_with', 'stats'].includes(key)
      )
        continue
      const path = where ? where + '.' + key : key
      yield* itemTexts(record[key], path)
    }
  }
}

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&')
const bounded = (value: string) =>
  '(?<![\\p{L}\\p{N}_-])' + escapeRegExp(value) + '(?![\\p{L}\\p{N}_-])'
const setupSection =
  /^ {0,3}##[ \t]+Setup[ \t]*\r?\n([\s\S]*?)(?=^ {0,3}#{1,2}[ \t]|$(?![\s\S]))/m

export function redactLocations<T>(item: T, setup?: string) {
  const parsed = parseNotPackaged(item)
  const removals = new Map<string, { original: string; replacement: string }>()
  const names = new Map<string, string>()
  const author = asRecord(asRecord(item)?.author)
  const addName = (name: string) =>
    names.set(name.trim().toLowerCase(), name.trim())
  if (typeof author?.name === 'string' && author.name.trim().length >= 3)
    addName(author.name)
  const mark = (original: string, replacement: string) => {
    const key = original.toLowerCase()
    if (
      original.trim() &&
      original.toLowerCase() !== replacement.toLowerCase() &&
      !removals.has(key)
    )
      removals.set(key, { original, replacement })
  }

  for (const entry of parsed.entries) {
    mark(entry.where_it_lives, 'a location you supply')
    const owner =
      /^([^:\r\n]{3,80})['’]s (?:Windows PC|computer|cloud drive|laptop|Mac|OneDrive|Google Drive)/i.exec(
        entry.where_it_lives,
      )
    if (owner) addName(owner[1])
  }
  const sources = [...itemTexts(item)]
  if (setup) sources.push({ where: 'Setup', text: setup })
  for (const { text } of sources) {
    for (const location of personalLocations(text)) {
      mark(
        location.match,
        location.kind === 'path'
          ? 'a file or folder you supply'
          : 'a location you supply',
      )
      if (location.kind === 'path') {
        const account = /(?:[\\/]Users|[\\/]home)[\\/]([^\\/\r\n]+)/i.exec(
          location.match,
        )?.[1]
        if (
          account &&
          /^[\p{L}][\p{L}\p{N}_. -]{2,59}$/u.test(account) &&
          !/^(?:public|shared|default)$/i.test(account)
        )
          addName(account)
      }
    }
  }
  for (const name of names.values()) {
    const pattern = new RegExp(bounded(name), 'iu')
    for (const { text } of sources) {
      const found = pattern.exec(text)
      if (found) mark(found[0], 'the user')
    }
  }

  const alternatives = [...removals.values()]
    .sort((a, b) => b.original.length - a.original.length)
    .map(({ original }) =>
      names.has(original.toLowerCase())
        ? bounded(original)
        : escapeRegExp(original),
    )
  const pattern = alternatives.length
    ? new RegExp(alternatives.join('|'), 'giu')
    : null
  const clean = (value: string) =>
    pattern
      ? value.replace(
          pattern,
          (match) => removals.get(match.toLowerCase())!.replacement,
        )
      : value

  const sanitize = (entry: NotPackagedEntry) => ({
    file_or_context: clean(entry.file_or_context),
    what_it_is: clean(entry.what_it_is),
    why_not_packaged: clean(entry.why_not_packaged),
    where_it_lives: '',
    if_missing: clean(entry.if_missing),
  })
  const sanitizedEntries = parsed.entries.map(sanitize)
  const tableWithSetup = (text: string, existingSetup: string) => {
    const entries = parseNotPackaged({
      files: [{ path: NOT_PACKAGED_FILE, kind: 'reference', content: text }],
    }).entries.map(sanitize)
    const table = formatNotPackaged(entries)
    const steps = clean(
      setup ?? (existingSetup || generatedSetup(entries)),
    ).trim()
    return steps ? table + '\n\n## Setup\n\n' + steps + '\n' : table + '\n'
  }
  const transform = (value: unknown, field = '', top = true): unknown => {
    if (typeof value === 'string') {
      const table =
        field === 'instructions' || field === 'system_prompt'
          ? instructionTable(value)
          : undefined
      if (!table) return clean(value)
      const tail = value.slice(table.end)
      const existing = setupSection.exec(tail)
      return (
        clean(value.slice(0, table.start)) +
        '\n\n' +
        tableWithSetup(table.text, existing?.[1]?.trim() ?? '') +
        '\n' +
        clean(existing?.index === 0 ? tail.slice(existing[0].length) : tail)
      )
    }
    if (Array.isArray(value))
      return value.map((child) => transform(child, field, false))
    const record = asRecord(value)
    if (!record) return value
    if (
      typeof record.path === 'string' &&
      record.path.toLowerCase() === NOT_PACKAGED_FILE.toLowerCase() &&
      record.kind === 'reference' &&
      typeof record.content === 'string'
    ) {
      const table = skillTable(record.content)
      return { ...record, content: tableWithSetup(table.text, table.setup) }
    }
    return Object.fromEntries(
      Object.entries(record).map(([key, child]) => [
        key,
        top &&
        ['author', 'owner_uid', 'shared_with', 'stats', 'id'].includes(key)
          ? child
          : transform(child, key, false),
      ]),
    )
  }

  return {
    removals: [...removals.values()],
    warnings: parsed.warnings,
    entries: sanitizedEntries,
    item: transform(item) as T,
  }
}

/** Shared writers refuse authored locations that bypass the owner preview. */
export function requireShareable(item: { visibility: string }) {
  if (item.visibility === 'private') return
  const preview = redactLocations(item)
  if (preview.removals.length || preview.warnings.length)
    throw new Error(
      'Review and remove personal information in the publishing step before sharing.',
    )
}

/** Apply an owner-reviewed edit only to the version they previewed. */
export function reviewedVisibility<
  T extends {
    id: string
    version: string
    visibility: string
    stats: { updated_at: string }
  },
>(current: T, visibility: T['visibility'], reviewed?: T): T {
  if (!reviewed || visibility === 'private') return { ...current, visibility }
  if (
    current.id !== reviewed.id ||
    current.version !== reviewed.version ||
    current.stats.updated_at !== reviewed.stats.updated_at
  )
    throw new Error('This item changed. Reload it before sharing.')
  return { ...reviewed, visibility }
}

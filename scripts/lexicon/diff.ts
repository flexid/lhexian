/**
 * Compares two states of the language files and says, in Markdown, which words and phrases were added,
 * changed or removed. The summary is posted on every pull request that touches `language/`.
 *
 * Everything that is compared comes from a pull request, so it is untrusted text: it is only ever shown
 * inside a code span, shortened, with the characters that could break out of one taken away.
 */
import type { LexiconEntry } from '../../shared/lexicon/types.ts'
import type { Sources } from './sources.ts'

/** A headword whose entry differs, with the entry before and after. */
export interface ChangedEntry {
  before: LexiconEntry
  after: LexiconEntry
  /** The fields that differ. */
  fields: (keyof LexiconEntry)[]
}

/** A phrase, an expression or an example sentence: the Lhexian and what it means. */
export interface PhraseLine {
  /** The file it is in. */
  file: 'phrasebook' | 'slang' | 'examples'
  lhx: string
  nl: string
}

export interface LexiconDiff {
  added: LexiconEntry[]
  changed: ChangedEntry[]
  removed: LexiconEntry[]
  phrasesAdded: PhraseLine[]
  phrasesRemoved: PhraseLine[]
}

/** The first line of every summary: the marker by which the comment is found again and updated. */
export const SUMMARY_MARKER = '<!-- lexicon-summary -->'

/** How many lines of a kind the summary lists before it only counts. */
const ROWS_SHOWN = 40
/** How much of a value is shown. */
const VALUE_LENGTH = 80

/** The fields of an entry that a contributor writes, and those that come from other projects. */
const FIELDS: (keyof LexiconEntry)[] = ['lhx', 'pos', 'note', 'group', 'audio', 'gloss', 'tr']

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Every phrase of the files that hold sentences, not words. */
export function phraseLines(sources: Sources): PhraseLine[] {
  return [
    ...sources.phrasebook.flatMap(group => group.phrases.map(phrase => ({ file: 'phrasebook' as const, lhx: phrase.lhx, nl: phrase.nl }))),
    ...Object.values(sources.expressions).flat().map(expression => ({ file: 'slang' as const, lhx: expression.lhx, nl: expression.nl })),
    ...sources.examples.flatMap(chapter => chapter.sentences.map(sentence => ({ file: 'examples' as const, lhx: sentence.lhx, nl: sentence.nl }))),
  ]
}

/** What differs between two merged lexicons and between the phrases that go with them. */
export function diffLexicons(
  before: { entries: LexiconEntry[], phrases: PhraseLine[] },
  after: { entries: LexiconEntry[], phrases: PhraseLine[] },
): LexiconDiff {
  const old = new Map(before.entries.map(entry => [entry.nl, entry]))
  const added: LexiconEntry[] = []
  const changed: ChangedEntry[] = []

  for (const entry of after.entries) {
    const previous = old.get(entry.nl)
    if (!previous) {
      added.push(entry)
      continue
    }
    old.delete(entry.nl)
    const fields = FIELDS.filter(field => !same(previous[field], entry[field]))
    if (fields.length > 0) changed.push({ before: previous, after: entry, fields })
  }

  const key = (phrase: PhraseLine) => `${phrase.file}\n${phrase.lhx}\n${phrase.nl}`
  const oldPhrases = new Set(before.phrases.map(key))
  const newPhrases = new Set(after.phrases.map(key))

  return {
    added,
    changed,
    removed: [...old.values()],
    phrasesAdded: after.phrases.filter(phrase => !oldPhrases.has(key(phrase))),
    phrasesRemoved: before.phrases.filter(phrase => !newPhrases.has(key(phrase))),
  }
}

/** A value from a pull request as a code span that nothing can break out of. */
export function shown(value: unknown): string {
  const text = (typeof value === 'string' ? value : JSON.stringify(value) ?? '')
    .replace(/[`|\r\n\t]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const short = text.length > VALUE_LENGTH ? `${text.slice(0, VALUE_LENGTH - 1)}…` : text
  return short === '' ? '' : `\`${short}\``
}

/** A table of at most `ROWS_SHOWN` rows, with a line that counts the rest. */
function table(header: string[], rows: string[][]): string[] {
  const lines = [
    `| ${header.join(' | ')} |`,
    `|${header.map(() => '---').join('|')}|`,
    ...rows.slice(0, ROWS_SHOWN).map(row => `| ${row.join(' | ')} |`),
  ]
  if (rows.length > ROWS_SHOWN) lines.push('', `… and ${rows.length - ROWS_SHOWN} more.`)
  return lines
}

const count = (number: number, one: string, many: string) => `${number.toLocaleString('en')} ${number === 1 ? one : many}`

/** The summary of a diff as the body of a comment. */
export function renderSummary(diff: LexiconDiff): string {
  const lines = [SUMMARY_MARKER, '### What this pull request does to the dictionary', '']
  const nothing = diff.added.length + diff.changed.length + diff.removed.length + diff.phrasesAdded.length + diff.phrasesRemoved.length === 0

  if (nothing) {
    lines.push('Nothing: no word and no phrase is added, changed or removed.')
  }
  if (diff.added.length > 0) {
    lines.push(`**${count(diff.added.length, 'word', 'words')} added**`, '')
    lines.push(...table(['Dutch', 'Lhexian', 'Word class', 'From'], diff.added.map(entry => [shown(entry.nl), shown(entry.lhx), entry.pos, entry.source])), '')
  }
  if (diff.changed.length > 0) {
    lines.push(`**${count(diff.changed.length, 'word', 'words')} changed**`, '')
    lines.push(...table(['Dutch', 'What', 'Was', 'Becomes'], diff.changed.flatMap(change =>
      change.fields.map(field => [shown(change.after.nl), field, shown(change.before[field]), shown(change.after[field])]))), '')
  }
  if (diff.removed.length > 0) {
    lines.push(`**${count(diff.removed.length, 'word', 'words')} removed**`, '')
    lines.push(...table(['Dutch', 'Lhexian', 'Word class'], diff.removed.map(entry => [shown(entry.nl), shown(entry.lhx), entry.pos])), '')
  }
  if (diff.phrasesAdded.length > 0) {
    lines.push(`**${count(diff.phrasesAdded.length, 'phrase', 'phrases')} added**`, '')
    lines.push(...table(['Lhexian', 'Dutch', 'File'], diff.phrasesAdded.map(phrase => [shown(phrase.lhx), shown(phrase.nl), phrase.file])), '')
  }
  if (diff.phrasesRemoved.length > 0) {
    lines.push(`**${count(diff.phrasesRemoved.length, 'phrase', 'phrases')} removed**`, '')
    lines.push(...table(['Lhexian', 'Dutch', 'File'], diff.phrasesRemoved.map(phrase => [shown(phrase.lhx), shown(phrase.nl), phrase.file])), '')
  }

  lines.push('', '<sub>Made automatically from the language files, and updated with every push. A phrase that changed shows as one removed and one added.</sub>')
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n')}\n`
}

/** The summary when the language files of the pull request cannot be read at all. */
export function renderFailure(): string {
  return [
    SUMMARY_MARKER,
    '### What this pull request does to the dictionary',
    '',
    'The language files of this pull request could not be read, so there is nothing to compare. The check "Validate the language files" says which line is wrong.',
    '',
  ].join('\n')
}

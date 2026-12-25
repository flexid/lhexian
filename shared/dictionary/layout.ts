/**
 * The layout of the printed dictionary, without the printing: which entries stand on their own, what an
 * entry says, and how its words fill a narrow column. The renderer only has to put the lines on paper.
 */
import { compareHeadwords } from '../lexicon/keys.ts'
import type { Corner, LexiconEntry, PartOfSpeech } from '../lexicon/types.ts'

/** How a piece of an entry is printed. */
export type Style = 'headword' | 'pos' | 'lhx' | 'text' | 'sub'

export interface Token {
  style: Style
  text: string
}

/** A piece of text on a line, with its distance from the start of the line. */
export interface Run extends Token {
  x: number
}

export type Line = Run[]

/** The abbreviations of the word classes, as a Dutch dictionary writes them. */
export const POS_LABELS: Record<PartOfSpeech, string> = {
  noun: 'zn.',
  verb: 'ww.',
  adj: 'bn.',
  adv: 'bw.',
  pronoun: 'vnw.',
  numeral: 'telw.',
  postposition: 'vz.',
  conjunction: 'vw.',
  interjection: 'tw.',
  article: 'lw.',
}

/** The letters of the three corners, as the Dutch manual writes them. */
export const CORNER_LETTERS: Record<Corner, string> = { north: 'N', south: 'Z', near: 'D' }

/** Stands between a headword and the compounds listed under it. */
const SQUARE = '▪'
/** Stands for the Lhexian word of the headword inside a compound. */
const TILDE = '~'

export interface Nesting {
  /** The entries that get a place of their own, sorted by headword. */
  mains: LexiconEntry[]
  /** The compounds listed under their first part, by the headword of that part, sorted. */
  nested: Map<string, LexiconEntry[]>
}

/**
 * A compound is listed under its first part when that part is a headword and the compound starts with it:
 * "fietspad" stands under "fiets" as "-pad". Postpositions never carry compounds.
 */
export function nestCompounds(entries: readonly LexiconEntry[]): Nesting {
  const byHeadword = new Map(entries.map(entry => [entry.nl, entry]))
  const mains: LexiconEntry[] = []
  const nested = new Map<string, LexiconEntry[]>()

  for (const entry of entries) {
    const first = entry.kind === 'compound' ? entry.parts?.[0] : undefined
    const base = first === undefined ? undefined : byHeadword.get(first)
    if (first !== undefined && base && first !== entry.nl && entry.nl.startsWith(first) && entry.nl.length > first.length + 1 && !base.lhx.startsWith('-')) {
      const list = nested.get(first) ?? []
      list.push(entry)
      nested.set(first, list)
    }
    else {
      mains.push(entry)
    }
  }

  mains.sort((a, b) => compareHeadwords(a.nl, b.nl))
  for (const list of nested.values()) list.sort((a, b) => compareHeadwords(a.nl, b.nl))
  return { mains, nested }
}

const words = (text: string, style: Style): Token[] => text.split(/\s+/).filter(Boolean).map(word => ({ style, text: word }))

/** How a word is built, for an entry without a gloss. */
function structure(entry: LexiconEntry): string | undefined {
  if (entry.kind === 'braid' && entry.corners) return `‹${entry.corners.map(corner => CORNER_LETTERS[corner]).join('×')}›`
  if (entry.kind === 'accent' && entry.accent) return `‹${CORNER_LETTERS[entry.accent]}›`
  if (entry.kind === 'derived' && entry.parts?.length) return `‹${entry.parts.join(' ')}›`
  if (entry.kind === 'compound' && entry.parts?.length) return `‹${entry.parts.join('+')}›`
  return undefined
}

/** Everything an entry says, word by word, with the compounds that stand under it. */
export function entryTokens(entry: LexiconEntry, nested: Nesting['nested']): Token[] {
  const tokens: Token[] = [
    { style: 'headword', text: entry.nl },
    { style: 'pos', text: POS_LABELS[entry.pos] },
    ...words(entry.lhx, 'lhx'),
  ]
  if (entry.gloss) {
    tokens.push(...words(entry.gloss, 'text'))
  }
  else {
    const built = structure(entry)
    // The structure counts as one word, so it is never broken over two lines.
    if (built) tokens.push({ style: 'text', text: built })
  }

  const compounds = nested.get(entry.nl)
  if (compounds?.length) {
    tokens.push({ style: 'pos', text: SQUARE })
    for (const compound of compounds) {
      tokens.push({ style: 'sub', text: `-${compound.nl.slice(entry.nl.length)}` })
      const shortened = compound.lhx.startsWith(entry.lhx) && compound.lhx.length > entry.lhx.length
      tokens.push(...words(shortened ? TILDE + compound.lhx.slice(entry.lhx.length) : compound.lhx, 'lhx'))
      if (compound.gloss) {
        const gloss = words(compound.gloss, 'text')
        gloss[0]!.text = `(${gloss[0]!.text}`
        gloss.at(-1)!.text += ')'
        tokens.push(...gloss)
      }
    }
  }
  return tokens
}

export interface Column {
  /** The width of a column. */
  width: number
  /** How far every line after the first is indented. */
  indent: number
}

/** A word may be cut when it is longer than this and does not fit a line. */
const SHORTEST_WORD_TO_CUT = 8
/** The shortest piece that is left on a line when a word is cut. */
const SHORTEST_PIECE = 4

/**
 * Breaks the tokens of an entry into lines. The first line has the full width of the column; the next
 * lines are indented, so they are narrower. Neighbours of the same style become one run.
 */
export function wrapTokens(tokens: readonly Token[], measure: (style: Style, text: string) => number, column: Column): Line[] {
  const space = measure('text', ' ')
  const lines: Line[] = []
  let current: Line = []
  let x = 0
  let limit = column.width

  const breakLine = () => {
    lines.push(current)
    current = []
    x = 0
    limit = column.width - column.indent
  }

  for (const token of tokens) {
    let word = token.text
    let wordWidth = measure(token.style, word)

    // A word that is longer than a whole line is cut into pieces.
    while (wordWidth > limit && word.length > SHORTEST_WORD_TO_CUT && (x === 0 || wordWidth > column.width - column.indent)) {
      if (x > 0) breakLine()
      let length = word.length
      while (length > SHORTEST_PIECE && measure(token.style, word.slice(0, length)) > limit) length--
      lines.push([{ style: token.style, text: word.slice(0, length), x: 0 }])
      word = word.slice(length)
      wordWidth = measure(token.style, word)
      limit = column.width - column.indent
    }

    if (x > 0 && x + space + wordWidth > limit) breakLine()

    const previous = current.at(-1)
    if (previous && previous.style === token.style) {
      previous.text += ` ${word}`
      x += space + wordWidth
    }
    else {
      if (x > 0) x += space
      current.push({ style: token.style, text: word, x })
      x += wordWidth
    }
  }
  if (current.length > 0) lines.push(current)
  return lines
}

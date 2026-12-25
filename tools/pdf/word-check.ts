/**
 * Checks that the Lhexian in the PDFs is Lhexian: every word that is printed as Lhexian must be a word of the
 * dictionary, a small word of the rules, or a form the grammar engine can take apart into one of those.
 * A page marks what is only a piece of a word (a letter, a beginning, an ending); pieces are not checked.
 */
import type { Grammar } from '../../packages/lhx/src/index.ts'
import { readWord } from '../../shared/lexicon/forms.ts'
import type { Lexicon } from '../../shared/lexicon/search.ts'

/**
 * A stretch of letters, with the hyphens and tildes that hold it together or mark it as a piece. A raised
 * dot between two letters shows where the parts of a word meet; with spaces around it, it separates words.
 */
const CHUNK = /[\p{L}~-]+(?:·[\p{L}-]+)*/gu
/** What may stand between the parts of one printed word. */
const SEAM = /[-·]/

/**
 * The words of a text that have to exist. A piece of a word is left out: an ending (`-ken`), a stem
 * (`drikk-`) or the rest of a compound in the dictionary (`~senoda`) is not a word on its own.
 */
export function wordsOf(text: string): string[] {
  return (text.match(CHUNK) ?? [])
    .filter(chunk => !/^[-~]|-$/.test(chunk))
    .filter(chunk => /\p{L}/u.test(chunk))
}

/**
 * The ways a printed word may be looked up. A hyphen or a raised dot inside a word either shows where its
 * parts meet (`drikk·o` is `drikko`) or joins words (`tiez-eno`), so both readings are tried.
 */
export function spellings(word: string): string[][] {
  if (!SEAM.test(word)) return [[word]]
  const parts = word.split(SEAM)
  return [[word], [parts.join('')], parts]
}

export interface WordCheck {
  /** How many different words were checked. */
  checked: number
  /** The words nothing is known about, sorted. */
  unknown: string[]
}

/**
 * Checks every word of the given Lhexian texts. A word that the language files themselves write (in the
 * phrasebook, the examples, the expressions: `written`) is known as it stands, which covers the names.
 */
export async function checkWords(texts: readonly string[], lexicon: Lexicon, grammar: Grammar, written: readonly string[] = []): Promise<WordCheck> {
  const literal = new Set(written.flatMap(wordsOf).flatMap(word => [word, ...word.split(SEAM)]).map(word => word.toLowerCase()))
  const words = new Set(texts.flatMap(wordsOf))
  const known = new Map<string, Promise<boolean>>()
  const isKnown = (word: string) => {
    if (!known.has(word)) {
      known.set(word, literal.has(word.toLowerCase()) ? Promise.resolve(true) : readWord(lexicon, grammar, word).then(readings => readings.length > 0))
    }
    return known.get(word)!
  }

  const unknown: string[] = []
  for (const word of words) {
    let found = false
    for (const spelling of spellings(word)) {
      if ((await Promise.all(spelling.map(isKnown))).every(Boolean)) {
        found = true
        break
      }
    }
    if (!found) unknown.push(word)
  }
  return { checked: words.size, unknown: unknown.sort((a, b) => a.localeCompare(b)) }
}

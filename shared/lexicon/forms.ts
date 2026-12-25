/**
 * Reads an inflected Lhexian word with the grammar engine and the dictionary together: the engine says how the
 * word may be taken apart, the dictionary says which of those readings leave a word that exists.
 */
import type { Analysis, Grammar, LemmaKind } from '../../packages/lhx/src/index.ts'
import type { Lexicon } from './search.ts'
import type { PartOfSpeech } from './types.ts'

export interface Headword {
  nl: string
  pos: PartOfSpeech
}

export interface Reading {
  /** The word as a dictionary shows it. */
  lemma: string
  /** How the word was taken apart; absent when the word itself is in the dictionary. */
  analysis?: Analysis
  /** The Dutch headwords of the lemma. Empty for a small word that the rules know and the dictionary does not. */
  headwords: Headword[]
}

/** Word classes a reading accepts for its lemma: an ending of a verb needs a verb underneath. */
const ACCEPTED: Record<LemmaKind, (pos: PartOfSpeech) => boolean> = {
  verb: pos => pos === 'verb',
  nominal: pos => pos !== 'verb' && pos !== 'postposition',
  any: () => true,
}

/** The most readings a word gets: the surest come first, the rest is noise. */
const MAX_READINGS = 6

/**
 * Every reading of a word that holds: the word itself when the dictionary has it, then the readings of the
 * engine whose lemma exists. An empty list means the word is unknown.
 */
export async function readWord(lexicon: Lexicon, grammar: Grammar, input: string): Promise<Reading[]> {
  const word = input.trim()
  if (!word) return []

  const lookups = new Map<string, Promise<Headword[]>>()
  const headwordsOf = (lhx: string) => {
    if (!lookups.has(lhx)) lookups.set(lhx, lexicon.headwordsOf(lhx))
    return lookups.get(lhx)!
  }

  const readings: Reading[] = []
  // The dictionary writes most words in small letters, and a sentence starts with a capital.
  for (const spelling of new Set([word, word.toLowerCase()])) {
    const headwords = await headwordsOf(spelling)
    if (headwords.length > 0) {
      readings.push({ lemma: spelling, headwords })
      break
    }
  }

  const seen = new Set<string>()
  for (const analysis of grammar.analyse(word)) {
    if (readings.length >= MAX_READINGS) break
    const id = `${analysis.lemma}\t${analysis.parts.map(part => part.text).join('+')}`
    if (seen.has(id)) continue
    seen.add(id)
    const headwords = (await headwordsOf(analysis.lemma)).filter(headword => ACCEPTED[analysis.lemmaKind](headword.pos))
    // The dictionary has the word as it stands: it is not also a feminine form of a shorter word.
    if (readings.some(reading => !reading.analysis) && analysis.parts.at(-1)?.role === 'feminine') continue
    // A reading of one part says nothing new when the dictionary already has the word.
    const plain = analysis.parts.length === 1 && analysis.lemma === word.toLowerCase() && readings.some(reading => !reading.analysis)
    if (plain && !analysis.category && analysis.value === undefined) continue
    if (analysis.certain || headwords.length > 0) readings.push({ lemma: analysis.lemma, analysis, headwords })
  }
  return readings
}

/** The readings that lead from an inflected form to another dictionary word: what a search shows as "form of". */
export async function formsOf(lexicon: Lexicon, grammar: Grammar, query: string): Promise<Reading[]> {
  const word = query.trim()
  if (!word || /\s/.test(word)) return []
  return (await readWord(lexicon, grammar, word)).filter(reading => reading.analysis && reading.analysis.parts.length > 1 && reading.headwords.length > 0)
}

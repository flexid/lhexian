/**
 * Lhexian → Dutch, word for word. The grammar engine takes every word apart and the dictionary says what the
 * base word means; nothing here orders the words into a Dutch sentence.
 */
import type { Analysis, AnalysisPart, Grammar } from '../../packages/lhx/src/index.ts'
import { readWord } from '../lexicon/forms.ts'
import type { Lexicon } from '../lexicon/search.ts'

export interface Gloss {
  /** The word as written. */
  text: string
  /** The word a dictionary lists; absent when the word is unknown. */
  lemma?: string
  /** What the word means in Dutch: the headwords of the dictionary, or the meaning the rules give. */
  nl: string[]
  /** The Dutch headword whose page shows the lemma, when the dictionary has one. */
  headword?: string
  /** What the word is glued from. */
  parts: AnalysisPart[]
  /** What kind of form the engine read. */
  form?: Analysis['form']
}

export interface GlossedText {
  words: Gloss[]
  /** The words nothing is known about. */
  unknown: string[]
  /** True when the text was longer than the limit and the rest was left out. */
  cut: boolean
}

/** The most meanings a word shows. */
const MAX_MEANINGS = 3

export async function glossText(lexicon: Lexicon, grammar: Grammar, text: string, limit = 40): Promise<GlossedText> {
  const tokens = grammar.tokenise(text).filter(token => token.word)
  const words: Gloss[] = []
  for (const token of tokens.slice(0, limit)) {
    const [reading] = await readWord(lexicon, grammar, token.text)
    if (!reading) {
      words.push({ text: token.text, nl: [], parts: [] })
      continue
    }
    const analysis = reading.analysis
    const meanings = reading.headwords.length > 0
      ? reading.headwords.slice(0, MAX_MEANINGS).map(headword => headword.nl)
      : analysis?.value !== undefined ? [String(analysis.value)] : analysis?.gloss ? [analysis.gloss] : []
    words.push({
      text: token.text,
      lemma: reading.lemma,
      nl: meanings,
      headword: reading.headwords[0]?.nl,
      parts: analysis && analysis.parts.length > 1 ? analysis.parts : [],
      form: analysis?.form,
    })
  }
  return { words, unknown: words.filter(word => word.nl.length === 0).map(word => word.text), cut: tokens.length > limit }
}

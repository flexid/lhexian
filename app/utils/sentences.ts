import { ARTICLES, PERSONS } from '#lhx'
import type { Article, Person, Phrase } from '#lhx'

/** What a visitor fills in for one part of a sentence: nothing, a pronoun, or a noun with what goes with it. */
export interface PhraseFields {
  /** Nothing, the person of a pronoun, or a noun. */
  kind: typeof NO_PHRASE | Person | typeof NOUN_PHRASE
  /** The noun, as the dictionary has it. */
  stem: string
  determiner: typeof NO_DETERMINER | 'indefinite' | Article
  plural: boolean
  /** A quality before the noun. */
  adjective: string
  /** A postposition without its hyphen, or nothing. */
  postposition: string
}

export const NO_PHRASE = 'none'
export const NOUN_PHRASE = 'noun'
export const NO_DETERMINER = 'none'
export const NO_POSTPOSITION = 'none'

/** The determiners in the order of the list: none, "a", and the three articles. */
export const DETERMINERS = [NO_DETERMINER, 'indefinite', ...ARTICLES] as const

export function phraseFields(fields: Partial<PhraseFields> = {}): PhraseFields {
  return { kind: NO_PHRASE, stem: '', determiner: NO_DETERMINER, plural: false, adjective: '', postposition: NO_POSTPOSITION, ...fields }
}

const isWord = (text: string) => /^\p{L}+$/u.test(text.trim())

/** True when the fields hold something the engine cannot build: a noun that is not one word of letters. */
export function phraseIsIncomplete(fields: PhraseFields): boolean {
  if (fields.kind !== NOUN_PHRASE) return false
  return !isWord(fields.stem) || (fields.adjective.trim() !== '' && !isWord(fields.adjective))
}

/** The fields as the engine wants them, or nothing when the part is left out. */
export function toPhrase(fields: PhraseFields): Phrase | undefined {
  if (fields.kind === NO_PHRASE) return undefined
  const postposition = fields.postposition === NO_POSTPOSITION ? undefined : fields.postposition
  if ((PERSONS as readonly string[]).includes(fields.kind)) return { kind: 'pronoun', person: fields.kind as Person, postposition }
  return {
    kind: 'noun',
    stem: fields.stem,
    plural: fields.plural,
    determiner: fields.determiner === NO_DETERMINER ? undefined : fields.determiner,
    adjective: fields.adjective.trim() || undefined,
    postposition,
  }
}

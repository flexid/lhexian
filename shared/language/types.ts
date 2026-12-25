/**
 * The small hand-written parts of the language that the lessons, the phrasebook and the exercises show:
 * phrases, example sentences, expressions and the regional words.
 */
import type { LookupLanguage, PartOfSpeech, RegionalGroup } from '../lexicon/types.ts'

/** A text in other languages than Dutch, by language code. Written by hand, in `language/meanings/`. */
export type Translations = Partial<Record<LookupLanguage, string>>

export interface Phrase {
  /** Dutch. */
  nl: string
  lhx: string
  /** Respelling in Dutch letters, written by hand. */
  pron: string
  /** Path of a recording below `public/audio/`, when one exists. */
  audio?: string
  tr?: Translations
}

export interface PhraseGroup {
  /** Name of the group, in Dutch. */
  group: string
  tr?: Translations
  phrases: Phrase[]
}

export interface Example {
  lhx: string
  /** Dutch. */
  nl: string
  /** Speaker, for a line of a dialogue. */
  who?: string
  tr?: Translations
}

export interface ExampleChapter {
  /** The title of the chapter in the manual, in Dutch. */
  chapter: string
  /** The slug of the lesson with that title. */
  slug: string
  sentences: Example[]
}

export interface Expression {
  lhx: string
  pron: string
  /** What a Dutch speaker would say. */
  nl: string
  /** What it says word for word, in Dutch. */
  literal?: string
  tr?: Translations
  /** What it says word for word, in other languages. */
  literalTr?: Translations
  /** 1 (polite) to 4 (unforgivable); 0 or absent when not rated. */
  strength?: number
  audio?: string
}

/** The sections of the expressions, in the order the manual shows them. */
export const EXPRESSION_SECTIONS = ['expletives', 'insults', 'curses', 'shrugs', 'fillers'] as const
export type ExpressionSection = typeof EXPRESSION_SECTIONS[number]

export interface Slang {
  expressions: Record<ExpressionSection, Expression[]>
  dialogue: (Example & { who: string })[]
}

export interface RegionalWord {
  lhx: string
  /** Every Dutch headword it translates. */
  nl: string[]
  /** What it means in other languages. */
  tr?: Partial<Record<LookupLanguage, string[]>>
  group: RegionalGroup
  pos: PartOfSpeech
}

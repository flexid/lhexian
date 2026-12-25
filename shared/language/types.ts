/**
 * The small hand-written parts of the language that the lessons, the phrasebook and the exercises show:
 * phrases, example sentences, expressions and the regional words.
 */
import type { PartOfSpeech, RegionalGroup } from '../lexicon/types.ts'

export interface Phrase {
  /** Dutch. */
  nl: string
  lhx: string
  /** Respelling in Dutch letters, written by hand. */
  pron: string
  /** Path of a recording below `public/audio/`, when one exists. */
  audio?: string
}

export interface PhraseGroup {
  /** Name of the group, in Dutch. */
  group: string
  phrases: Phrase[]
}

export interface Example {
  lhx: string
  /** Dutch. */
  nl: string
  /** Speaker, for a line of a dialogue. */
  who?: string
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
  /** 1 (polite) to 4 (unforgivable); 0 or absent when not rated. */
  strength?: number
  audio?: string
}

/** The sections of the expressions, in the order the manual shows them. */
export const EXPRESSION_SECTIONS = ['expletives', 'insults', 'curses', 'shrugs', 'fillers'] as const
export type ExpressionSection = typeof EXPRESSION_SECTIONS[number]

export interface Slang {
  expressions: Record<ExpressionSection, Expression[]>
  dialogue: Required<Example>[]
}

export interface RegionalWord {
  lhx: string
  /** Every Dutch headword it translates. */
  nl: string[]
  group: RegionalGroup
  pos: PartOfSpeech
}

/**
 * lhx: the grammar of Lhexian as plain functions.
 *
 * Pure TypeScript without a framework and without file access. Hand it the parsed `rules.yaml` and it
 * conjugates verbs, builds nouns, counts, reads the clock, takes words apart and says how they sound.
 */
import { analyse, tokenise } from './analyse.ts'
import { buildNoun, needsLink, nounForms } from './nouns.ts'
import type { NounOptions } from './nouns.ts'
import { clock, numberToWords, ordinal, ordinalToNumber, wordsToNumber } from './numbers.ts'
import { ipaPhrase, pronounce, respellPhrase } from './pronunciation.ts'
import type { Rules } from './rules.ts'
import { buildSentence } from './sentences.ts'
import type { SentenceOptions } from './sentences.ts'
import { conjugate, verbClass, verbStem } from './verbs.ts'

export { readRules, ARTICLES, COMPARISONS, PERSONS, TENSES, VERB_CLASSES } from './rules.ts'
export type { Article, Comparison, Grapheme, Person, Postposition, Pronoun, Rules, Tense, VerbClass } from './rules.ts'
export type { Conjugation } from './verbs.ts'
export type { BuiltNoun, NounForms, NounOptions, NounPart, NounPartRole } from './nouns.ts'
export type { Pronunciation } from './pronunciation.ts'
export type { Analysis, AnalysisPart, FunctionCategory, LemmaKind, PartRole, Token } from './analyse.ts'
export type { BuiltSentence, Phrase, SentenceOptions, SentencePart, SentenceRole, SentenceWord } from './sentences.ts'
export { LARGEST_REGULAR_NUMBER } from './numbers.ts'

/** Binds every function to one set of rules. */
export function createGrammar(rules: Rules) {
  return {
    rules,
    verbClass: (infinitive: string) => verbClass(rules, infinitive),
    verbStem: (infinitive: string) => verbStem(rules, infinitive),
    conjugate: (infinitive: string) => conjugate(rules, infinitive),
    needsLink,
    buildNoun: (options: NounOptions) => buildNoun(rules, options),
    nounForms: (stem: string) => nounForms(rules, stem),
    numberToWords: (value: number) => numberToWords(rules, value),
    wordsToNumber: (words: string) => wordsToNumber(rules, words),
    ordinal: (value: number) => ordinal(rules, value),
    ordinalToNumber: (word: string) => ordinalToNumber(rules, word),
    clock: (hour: number, minute: number) => clock(rules, hour, minute),
    pronounce: (word: string) => pronounce(rules, word),
    respell: (phrase: string) => respellPhrase(rules, phrase),
    ipa: (phrase: string) => ipaPhrase(rules, phrase),
    buildSentence: (options: SentenceOptions) => buildSentence(rules, options),
    analyse: (word: string) => analyse(rules, word),
    tokenise,
  }
}

export type Grammar = ReturnType<typeof createGrammar>

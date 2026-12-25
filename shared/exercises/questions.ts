/**
 * Exercises made from the data: the engine gives the right form of a verb, a noun or a number, the word
 * lists give the vocabulary and the example sentences give the translations. Nothing is written by hand,
 * so an exercise can never disagree with the rules.
 */
import type { Article, Grammar, Person, Postposition, Tense } from '../../packages/lhx/src/index.ts'
import { ARTICLES, LARGEST_REGULAR_NUMBER, PERSONS, TENSES } from '../../packages/lhx/src/index.ts'
import type { LexiconEntry } from '../lexicon/types.ts'

export const QUESTION_KINDS = ['present', 'tense', 'mood', 'article', 'chain', 'number', 'word', 'sentence'] as const
export type QuestionKind = typeof QUESTION_KINDS[number]

/** The moods that are one form for everyone. */
export const MOODS = ['imperative', 'prohibition', 'optative', 'hortative'] as const
export type Mood = typeof MOODS[number]

/** What is asked, as data. The page words it in the language of the visitor. */
export type Prompt
  = | { type: 'present', verb: string, meaning: string, person: Person }
    | { type: 'tense', verb: string, meaning: string, tense: Tense }
    | { type: 'mood', verb: string, meaning: string, mood: Mood }
    | { type: 'noun', stem: string, meaning: string, plural: boolean, article?: Article, postposition?: Postposition }
    /** From digits to Lhexian. */
    | { type: 'number', value: number }
    /** From Lhexian to digits. */
    | { type: 'digits', words: string }
    /** From Dutch to Lhexian. */
    | { type: 'word', nl: string }
    /** From Lhexian to Dutch. */
    | { type: 'meaning', lhx: string }
    | { type: 'sentence', nl: string }

export interface Question {
  kind: QuestionKind
  prompt: Prompt
  answer: string
  /** What the answer is written in. */
  answerLang: 'lhx' | 'nl' | 'digits'
  /** For a question with choices: the choices in the order to show them, the answer among them. */
  choices?: string[]
}

export interface Sentence {
  /** Dutch. */
  nl: string
  lhx: string
}

/** What the questions are drawn from. */
export interface Pools {
  /** Words for the vocabulary; the verbs and the nouns among them are also conjugated and built on. */
  words: readonly LexiconEntry[]
  sentences: readonly Sentence[]
}

export interface QuestionOptions {
  /** The kinds to ask, in turns. */
  kinds: readonly QuestionKind[]
  count: number
  pools: Pools
  grammar: Grammar
  /** A source of numbers from 0 up to 1, like Math.random. */
  random: () => number
}

const CHOICES = 4

/** The name of each tense as the engine calls it in a conjugation. */
const TENSE_FORM = {
  past: 'past',
  perfect: 'perfect',
  pluperfect: 'pluperfect',
  future: 'future',
  future_perfect: 'futurePerfect',
  conditional: 'conditional',
  conditional_perfect: 'conditionalPerfect',
} as const satisfies Record<Exclude<Tense, 'present'>, string>

const OTHER_TENSES = TENSES.filter((tense): tense is Exclude<Tense, 'present'> => tense !== 'present')

const isOneWord = (word: string) => /^\p{L}+$/u.test(word)

/** Brings an answer down to its letters and digits, so capitals, punctuation and spaces do not count. */
export function normaliseAnswer(answer: string): string {
  return answer.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

/** True when what was typed is the answer. */
export function isRight(given: string, answer: string): boolean {
  const typed = normaliseAnswer(given)
  return typed !== '' && typed === normaliseAnswer(answer)
}

/** A sentence in the data may carry a note behind a colon. The question is the sentence alone. */
function withoutNote(nl: string): string {
  return nl.split(': ')[0]!.trim()
}

/** Makes up to `count` questions that all ask something different. */
export function makeQuestions({ kinds, count, pools, grammar, random }: QuestionOptions): Question[] {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!
  const shuffle = <T>(items: readonly T[]): T[] => {
    const shuffled = [...items]
    for (let index = shuffled.length - 1; index > 0; index--) {
      const other = Math.floor(random() * (index + 1))
      ;[shuffled[index], shuffled[other]] = [shuffled[other]!, shuffled[index]!]
    }
    return shuffled
  }

  const verbs = pools.words.filter(word => word.pos === 'verb' && isOneWord(word.lhx) && grammar.conjugate(word.lhx))
  const nouns = pools.words.filter(word => word.pos === 'noun' && isOneWord(word.lhx))
  const vocabulary = pools.words.filter(word => !word.lhx.startsWith('-'))
  const postpositions = grammar.rules.postpositions.filter(postposition => postposition.main)

  /** One question of a kind, or nothing when the data has nothing to ask. */
  const make: Record<QuestionKind, () => Question | undefined> = {
    present: () => {
      if (verbs.length === 0) return undefined
      const verb = pick(verbs)
      const person = pick(PERSONS)
      return {
        kind: 'present',
        prompt: { type: 'present', verb: verb.lhx, meaning: verb.nl, person },
        answer: grammar.conjugate(verb.lhx)!.present[person],
        answerLang: 'lhx',
      }
    },
    tense: () => {
      if (verbs.length === 0) return undefined
      const verb = pick(verbs)
      const tense = pick(OTHER_TENSES)
      return {
        kind: 'tense',
        prompt: { type: 'tense', verb: verb.lhx, meaning: verb.nl, tense },
        answer: grammar.conjugate(verb.lhx)![TENSE_FORM[tense]],
        answerLang: 'lhx',
      }
    },
    mood: () => {
      if (verbs.length === 0) return undefined
      const verb = pick(verbs)
      const mood = pick(MOODS)
      return {
        kind: 'mood',
        prompt: { type: 'mood', verb: verb.lhx, meaning: verb.nl, mood },
        answer: grammar.conjugate(verb.lhx)![mood],
        answerLang: 'lhx',
      }
    },
    article: () => {
      if (nouns.length === 0) return undefined
      const noun = pick(nouns)
      // A bare stem asks nothing: without a plural there is always an article.
      const plural = random() < 0.5
      const article = plural && random() < 0.34 ? undefined : pick(ARTICLES)
      return {
        kind: 'article',
        prompt: { type: 'noun', stem: noun.lhx, meaning: noun.nl, plural, ...(article ? { article } : {}) },
        answer: grammar.buildNoun({ stem: noun.lhx, plural, article }).form,
        answerLang: 'lhx',
      }
    },
    chain: () => {
      if (nouns.length === 0 || postpositions.length === 0) return undefined
      const noun = pick(nouns)
      const plural = random() < 0.5
      const article = pick(ARTICLES)
      const postposition = pick(postpositions)
      return {
        kind: 'chain',
        prompt: { type: 'noun', stem: noun.lhx, meaning: noun.nl, plural, article, postposition },
        answer: grammar.buildNoun({ stem: noun.lhx, plural, article, postposition: postposition.lhx }).form,
        answerLang: 'lhx',
      }
    },
    number: () => {
      const value = Math.floor(random() * (LARGEST_REGULAR_NUMBER + 1))
      const words = grammar.numberToWords(value)
      if (words === undefined) return undefined
      return random() < 0.5
        ? { kind: 'number', prompt: { type: 'number', value }, answer: words, answerLang: 'lhx' }
        : { kind: 'number', prompt: { type: 'digits', words }, answer: String(value), answerLang: 'digits' }
    },
    word: () => {
      if (vocabulary.length < CHOICES) return undefined
      const word = pick(vocabulary)
      const toLhexian = random() < 0.5
      const side = (entry: LexiconEntry) => (toLhexian ? entry.lhx : entry.nl)
      // Words of the same kind make the best wrong answers; other words fill up what is missing.
      const others = [...shuffle(vocabulary.filter(other => other.pos === word.pos)), ...shuffle(vocabulary.filter(other => other.pos !== word.pos))]
      const choices = [side(word)]
      for (const other of others) {
        if (choices.length === CHOICES) break
        // A word that means the same, or reads the same, is not a wrong answer.
        if (other.nl !== word.nl && other.lhx !== word.lhx && !choices.includes(side(other))) choices.push(side(other))
      }
      if (choices.length < CHOICES) return undefined
      return {
        kind: 'word',
        prompt: toLhexian ? { type: 'word', nl: word.nl } : { type: 'meaning', lhx: word.lhx },
        answer: side(word),
        answerLang: toLhexian ? 'lhx' : 'nl',
        choices: shuffle(choices),
      }
    },
    sentence: () => {
      if (pools.sentences.length === 0) return undefined
      const sentence = pick(pools.sentences)
      return {
        kind: 'sentence',
        prompt: { type: 'sentence', nl: withoutNote(sentence.nl) },
        answer: sentence.lhx,
        answerLang: 'lhx',
      }
    },
  }

  const questions: Question[] = []
  const asked = new Set<string>()
  // A kind that keeps coming up with questions that were asked already has run dry.
  const MAX_TRIES = 20
  let open = [...kinds]

  while (questions.length < count && open.length > 0) {
    const dry: QuestionKind[] = []
    for (const kind of open) {
      if (questions.length === count) break
      let added = false
      for (let attempt = 0; attempt < MAX_TRIES && !added; attempt++) {
        const question = make[kind]()
        if (!question) break
        const key = JSON.stringify(question.prompt)
        if (asked.has(key)) continue
        asked.add(key)
        questions.push(question)
        added = true
      }
      if (!added) dry.push(kind)
    }
    open = open.filter(kind => !dry.includes(kind))
  }
  return questions
}

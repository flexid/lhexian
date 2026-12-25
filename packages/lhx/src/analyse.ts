/**
 * The analyser: takes a Lhexian word apart into a dictionary word and what was glued to it.
 *
 * The engine knows the rules, not the dictionary. So `analyse` returns every reading the rules allow, and the
 * caller keeps the readings whose `lemma` exists. Readings marked `certain` need no dictionary: they are small
 * words and numbers that the rules name themselves.
 */
import { LINK, endsInVowel, needsLink } from './nouns.ts'
import { ordinalToNumber, wordsToNumber } from './numbers.ts'
import { ARTICLES, PERSONS, VERB_CLASSES } from './rules.ts'
import type { Rules } from './rules.ts'
import { verbStem } from './verbs.ts'

export type PartRole
  = | 'stem'
    | 'feminine'
    | 'plural'
    | 'link'
    | 'article'
    | 'postposition'
    | 'person'
    | 'past'
    | 'participle'
    | 'progressive'
    | 'imperative'
    | 'optative'
    | 'infinitive'
    | 'hortative'
    | 'ordinal'
    | 'quality'
    | 'superlative'
    | 'independent'
    | 'word'

export interface AnalysisPart {
  role: PartRole
  text: string
  /** Which article, postposition or person. */
  value?: string
}

export type FunctionCategory
  = | 'pronoun'
    | 'possessive'
    | 'independent'
    | 'reflexive'
    | 'demonstrative'
    | 'question'
    | 'conjunction'
    | 'auxiliary'
    | 'existential'
    | 'article'
    | 'negation'
    | 'helper'
    | 'name'

/** What kind of dictionary word the lemma has to be for the reading to hold. */
export type LemmaKind = 'verb' | 'nominal' | 'any'

export interface Analysis {
  /** The word to look up in the dictionary. */
  lemma: string
  lemmaKind: LemmaKind
  form: 'noun' | 'verb' | 'adjective' | 'number' | 'function'
  parts: AnalysisPart[]
  /** True when the rules themselves name the word, so no dictionary is needed. */
  certain: boolean
  /** For a word the rules name: what it is. */
  category?: FunctionCategory
  /** For a small word: its meaning in Dutch, as the rules give it. */
  gloss?: string
  /** For a number: its value. */
  value?: number
}

export interface Token {
  text: string
  /** False for spaces and punctuation. */
  word: boolean
}

/** Splits a text into words and everything in between. A hyphen stays inside its word: tiez-eno. */
export function tokenise(text: string): Token[] {
  const tokens: Token[] = []
  for (const match of text.matchAll(/(\p{L}+(?:-\p{L}+)*)|([^\p{L}]+)/gu)) {
    tokens.push(match[1] ? { text: match[1], word: true } : { text: match[2]!, word: false })
  }
  return tokens
}

/** The small words the rules name, with what they are and what they mean. */
function functionWords(rules: Rules): Map<string, Analysis[]> {
  const words = new Map<string, Analysis[]>()
  const add = (word: string, category: FunctionCategory, gloss?: string, lemma = word, parts?: AnalysisPart[]) => {
    const analysis: Analysis = {
      lemma,
      lemmaKind: 'any',
      form: 'function',
      parts: parts ?? [{ role: 'word', text: word }],
      certain: true,
      category,
      ...(gloss ? { gloss } : {}),
    }
    words.set(word, [...(words.get(word) ?? []), analysis])
  }

  for (const pronoun of rules.pronouns) {
    add(pronoun.lhx, 'pronoun', pronoun.nl)
    add(pronoun.possessive, 'possessive', pronoun.nl)
    add(pronoun.independent, 'independent', pronoun.nl, pronoun.possessive, [
      { role: 'word', text: pronoun.possessive },
      { role: 'independent', text: pronoun.independent.slice(pronoun.possessive.length) },
    ])
  }
  add(rules.endonym.toLowerCase(), 'name')
  add(rules.reflexive, 'reflexive')
  add(rules.demonstratives.this, 'demonstrative')
  add(rules.demonstratives.that, 'demonstrative')
  add(rules.nouns.indefinite, 'article')
  add(rules.verbs.negation, 'negation')
  add(rules.existential.present, 'existential')
  add(rules.existential.past, 'existential')
  for (const [word, nl] of Object.entries(rules.questionWords)) add(word, 'question', nl)
  for (const [word, nl] of Object.entries(rules.verbs.auxiliaries)) add(word, 'auxiliary', nl)
  for (const [word, nl] of Object.entries(rules.conjunctions)) add(word, 'conjunction', nl)
  return words
}

const cache = new WeakMap<Rules, Map<string, Analysis[]>>()

function verbReadings(rules: Rules, word: string): Analysis[] {
  const { verbs } = rules
  const readings: Analysis[] = []
  const add = (lemma: string, parts: AnalysisPart[], certain = false, category?: FunctionCategory) => {
    readings.push({ lemma, lemmaKind: 'verb', form: 'verb', parts, certain, ...(category ? { category } : {}) })
  }

  // The helper of the progressive is named in the rules, so its forms need no dictionary: sto, stas, star.
  const helper = verbs.progressiveHelper
  const helperStem = verbStem(rules, helper)
  if (helperStem) {
    if (word === helper) add(helper, [{ role: 'infinitive', text: word }], true, 'helper')
    for (const person of PERSONS) {
      const suffix = verbs.presentEndings[person]
      if (word === helperStem + suffix) add(helper, [{ role: 'stem', text: helperStem }, { role: 'person', text: suffix, value: person }], true, 'helper')
    }
  }

  // The verbs that go their own way: their forms are in the rules.
  for (const [infinitive, own] of Object.entries(verbs.irregular)) {
    if (word === own.present) add(infinitive, [{ role: 'word', text: word }], true)
    if (word === own.past) add(infinitive, [{ role: 'past', text: word }], true)
    if (word === own.participle) add(infinitive, [{ role: 'participle', text: word }], true)
  }

  // A proposal: the whole infinitive with -pifp.
  if (word.endsWith(verbs.hortativeSuffix)) {
    const infinitive = word.slice(0, -verbs.hortativeSuffix.length)
    const isInfinitive = VERB_CLASSES.some(name => infinitive.length > 2 && infinitive.endsWith(verbs.classes[name].infinitiveEnding))
    if (isInfinitive) add(infinitive, [{ role: 'infinitive', text: infinitive }, { role: 'hortative', text: verbs.hortativeSuffix }])
  }

  /** Readings of `stem + ending`, for the classes the ending belongs to. */
  const ending = (suffix: string, part: Omit<AnalysisPart, 'text'>, classes: readonly (typeof VERB_CLASSES[number])[] = VERB_CLASSES) => {
    if (!word.endsWith(suffix) || word.length <= suffix.length) return
    const stem = word.slice(0, -suffix.length)
    for (const name of classes) {
      add(stem + verbs.classes[name].infinitiveEnding, [{ role: 'stem', text: stem }, { ...part, text: suffix }])
    }
  }

  for (const person of PERSONS) ending(verbs.presentEndings[person], { role: 'person', value: person })
  const past = verbs.tenses.past
  if (past.kind === 'suffix') ending(past.suffix, { role: 'past' })
  for (const name of VERB_CLASSES) {
    ending(verbs.classes[name].participle, { role: 'participle' }, [name])
    ending(verbs.classes[name].progressive, { role: 'progressive' }, [name])
  }
  ending(verbs.optativeSuffix, { role: 'optative' })

  // A command is the bare stem.
  for (const name of VERB_CLASSES) add(word + verbs.classes[name].infinitiveEnding, [{ role: 'imperative', text: word }])

  return readings
}

function nounReadings(rules: Rules, word: string): Analysis[] {
  const { nouns } = rules
  const readings: Analysis[] = []
  const postpositions = [undefined, ...rules.postpositions.map(postposition => postposition.lhx)]

  for (const postposition of postpositions) {
    if (postposition && (!word.endsWith(postposition) || word.length <= postposition.length)) continue
    const beforePostposition = postposition ? word.slice(0, -postposition.length) : word

    for (const article of [undefined, ...ARTICLES]) {
      // Every way to read the article: none, glued on directly, or with the l in between.
      const bases: { text: string, link: boolean }[] = []
      if (!article) {
        bases.push({ text: beforePostposition, link: false })
      }
      else {
        const suffix = nouns.definite[article]
        if (!beforePostposition.endsWith(suffix)) continue
        const base = beforePostposition.slice(0, -suffix.length)
        if (base && !needsLink(base)) bases.push({ text: base, link: false })
        if (base.endsWith(LINK) && needsLink(base.slice(0, -LINK.length))) bases.push({ text: base.slice(0, -LINK.length), link: true })
      }

      for (const base of bases) {
        // Every way to read the plural: none, -os after a consonant, -s after a vowel. "banyos" is banyo + s.
        for (const pluralSuffix of ['', nouns.plural.afterConsonant, nouns.plural.afterVowel]) {
          const plural = pluralSuffix !== ''
          let singular = base.text
          if (plural) {
            // The plural ends in s, so no l can follow it.
            if (base.link || !singular.endsWith(pluralSuffix)) continue
            singular = singular.slice(0, -pluralSuffix.length)
            if (endsInVowel(singular) !== (pluralSuffix === nouns.plural.afterVowel)) continue
          }

          for (const feminine of [false, true]) {
            if (feminine && !singular.endsWith(nouns.feminine)) continue
            const stem = feminine ? singular.slice(0, -nouns.feminine.length) : singular
            if (!stem || (!postposition && !article && !plural && !feminine)) continue
            readings.push({
              lemma: stem,
              lemmaKind: 'nominal',
              form: 'noun',
              certain: false,
              parts: [
                { role: 'stem', text: stem },
                ...(feminine ? [{ role: 'feminine', text: nouns.feminine } as const] : []),
                ...(plural ? [{ role: 'plural', text: pluralSuffix } as const] : []),
                ...(base.link ? [{ role: 'link', text: LINK } as const] : []),
                ...(article ? [{ role: 'article', text: nouns.definite[article], value: article } as const] : []),
                ...(postposition ? [{ role: 'postposition', text: postposition, value: postposition } as const] : []),
              ],
            })
          }
        }
      }
    }
  }
  return readings
}

function otherReadings(rules: Rules, word: string): Analysis[] {
  const readings: Analysis[] = []
  const { fromNoun, superlative } = rules.adjectives
  if (word.endsWith(fromNoun) && word.length > fromNoun.length) {
    const stem = word.slice(0, -fromNoun.length)
    readings.push({ lemma: stem, lemmaKind: 'nominal', form: 'adjective', certain: false, parts: [{ role: 'stem', text: stem }, { role: 'quality', text: fromNoun }] })
  }
  if (word.endsWith(superlative) && word.length > superlative.length) {
    const stem = word.slice(0, -superlative.length)
    readings.push({ lemma: stem, lemmaKind: 'any', form: 'adjective', certain: false, parts: [{ role: 'stem', text: stem }, { role: 'superlative', text: superlative }] })
  }
  return readings
}

function numberReadings(rules: Rules, word: string): Analysis[] {
  const value = wordsToNumber(rules, word)
  if (value !== undefined) {
    return [{ lemma: word, lemmaKind: 'any', form: 'number', certain: true, value, parts: [{ role: 'word', text: word }] }]
  }
  const position = ordinalToNumber(rules, word)
  if (position === undefined) return []
  if (word === rules.numbers.first) {
    return [{ lemma: word, lemmaKind: 'any', form: 'number', certain: true, value: position, parts: [{ role: 'ordinal', text: word }] }]
  }
  const suffix = rules.numbers.ordinalSuffix
  const cardinal = word.slice(0, -suffix.length)
  return [{
    lemma: cardinal,
    lemmaKind: 'any',
    form: 'number',
    certain: true,
    value: position,
    parts: [{ role: 'stem', text: cardinal }, { role: 'ordinal', text: suffix }],
  }]
}

/**
 * Every reading of a word that the rules allow, the surest first: the small words and numbers the rules name,
 * then the readings that strip the least.
 */
export function analyse(rules: Rules, input: string): Analysis[] {
  const word = input.trim().toLowerCase()
  if (!word) return []

  let small = cache.get(rules)
  if (!small) {
    small = functionWords(rules)
    cache.set(rules, small)
  }

  const verbs = verbReadings(rules, word)
  const open = [...verbs.filter(reading => !reading.certain), ...nounReadings(rules, word), ...otherReadings(rules, word)]
  // A stable sort: the reading that leaves the longest dictionary word comes first.
  open.sort((a, b) => b.lemma.length - a.lemma.length)

  return [
    ...verbs.filter(reading => reading.certain),
    ...(small.get(word) ?? []),
    ...numberReadings(rules, word),
    ...open,
  ]
}

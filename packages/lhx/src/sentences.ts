/**
 * Sentences: time, who, what and the verb in their fixed order, with the denial, the helper of the tense
 * and the marks of a question in the places the rules give them.
 */
import type { AnalysisPart } from './analyse.ts'
import { buildNoun } from './nouns.ts'
import type { Article, Person, Rules, Tense } from './rules.ts'
import { conjugate } from './verbs.ts'

/** Who or what: a pronoun, or a noun with what stands before it and what is glued behind it. */
export type Phrase
  = | {
    kind: 'pronoun'
    person: Person
    /** With or without its hyphen: `til` makes "to you" of "you". */
    postposition?: string
  }
  | {
    kind: 'noun'
    stem: string
    feminine?: boolean
    plural?: boolean
    /** "A" before the noun, or one of the articles that are glued behind it. Nothing for a bare noun. */
    determiner?: 'indefinite' | Article
    /** Whose it is. A noun with a possessive takes no article. */
    possessor?: Person
    /** A quality, before the noun. */
    adjective?: string
    postposition?: string
  }

export interface SentenceOptions {
  /** A word of time, which opens the sentence: `alyer`, `vandia`, `morganya`. */
  time?: string
  subject: Phrase
  /** Leaves the subject out. Only where the ending of the verb shows the person: a pronoun, in the present. */
  dropSubject?: boolean
  /** With whom, where to, for whom: in the order given, between the subject and the object. */
  complements?: Phrase[]
  object?: Phrase
  /** The infinitive. */
  verb: string
  tense: Tense
  negation?: boolean
  /** Closes a denial with "at all". */
  atAll?: boolean
  /** A question with yes or no for an answer, or a question word, which opens the sentence. */
  question?: 'yesNo' | string
}

/** What a part of the sentence does. */
export type SentenceRole = 'question' | 'time' | 'subject' | 'complement' | 'object' | 'negation' | 'verb' | 'emphasis' | 'tag'

export interface SentenceWord {
  text: string
  /** The word as the chain it is glued from. */
  parts: AnalysisPart[]
}

export interface SentencePart {
  role: SentenceRole
  words: SentenceWord[]
}

export interface BuiltSentence {
  /** The sentence as it is written: a capital, the marks of a question, a full stop. */
  text: string
  /** The parts in the order of the sentence. */
  parts: SentencePart[]
  /** The person the verb stands in. */
  person: Person
  /** True when the subject was left out. */
  subjectDropped: boolean
}

const QUESTION_MARK = '¿'

/** A word that is not glued from anything. */
function plain(text: string): SentenceWord {
  const word = text.trim().toLowerCase()
  return { text: word, parts: [{ role: 'word', text: word }] }
}

function postposition(rules: Rules, name: string): string {
  const wanted = name.replace(/^-/, '').toLowerCase()
  if (!rules.postpositions.some(candidate => candidate.lhx === wanted)) throw new Error(`Lhexian has no postposition -${wanted}`)
  return wanted
}

function pronoun(rules: Rules, person: Person) {
  return rules.pronouns.find(candidate => candidate.person === person)!
}

function phraseWords(rules: Rules, phrase: Phrase): SentenceWord[] {
  if (phrase.kind === 'pronoun') {
    const word = pronoun(rules, phrase.person).lhx
    if (!phrase.postposition) return [plain(word)]
    const glued = postposition(rules, phrase.postposition)
    return [{ text: word + glued, parts: [{ role: 'word', text: word }, { role: 'postposition', text: glued, value: glued }] }]
  }

  const words: SentenceWord[] = []
  // A noun with a possessive takes no article, and "a" does not go with more than one.
  const article = phrase.possessor || phrase.determiner === 'indefinite' ? undefined : phrase.determiner
  if (phrase.possessor) words.push(plain(pronoun(rules, phrase.possessor).possessive))
  else if (phrase.determiner === 'indefinite' && !phrase.plural) words.push(plain(rules.nouns.indefinite))
  if (phrase.adjective?.trim()) words.push(plain(phrase.adjective))
  const noun = buildNoun(rules, { stem: phrase.stem, feminine: phrase.feminine, plural: phrase.plural, article, postposition: phrase.postposition })
  words.push({ text: noun.form, parts: noun.parts })
  return words
}

/** The verb in its tense: the helpers as words of their own, the verb as stem and ending. */
function verbWords(rules: Rules, infinitive: string, tense: Tense, person: Person): SentenceWord[] {
  const forms = conjugate(rules, infinitive)
  if (!forms) throw new Error(`"${infinitive}" is not a verb: an infinitive ends in -${rules.verbs.classes.do.infinitiveEnding} or -${rules.verbs.classes.feel.infinitiveEnding}`)

  /** A form of the verb as its stem and what follows it; a form that goes its own way stays whole. */
  const form = (text: string, role: AnalysisPart['role'], value?: string): SentenceWord => {
    if (!text.startsWith(forms.stem) || text === forms.stem) return plain(text)
    return { text, parts: [{ role: 'stem', text: forms.stem }, { role, text: text.slice(forms.stem.length), ...(value ? { value } : {}) }] }
  }

  const recipe = rules.verbs.tenses[tense]
  if (recipe.kind === 'endings') return [form(forms.present[person], 'person', person)]
  if (recipe.kind === 'suffix') return [form(forms.past, 'past')]
  return [
    ...recipe.helpers.map(plain),
    recipe.form === 'participle' ? form(forms.participle, 'participle') : form(forms.infinitive, 'infinitive'),
  ]
}

export function buildSentence(rules: Rules, options: SentenceOptions): BuiltSentence {
  const { subject } = options
  if (subject.kind === 'pronoun' && subject.postposition) throw new Error('the subject of a sentence takes no postposition')

  // After a noun the verb stands in the third person: one, or more than one.
  const person: Person = subject.kind === 'pronoun' ? subject.person : subject.plural ? 'elyos' : 'hen'
  const personShows = rules.verbs.tenses[options.tense].kind === 'endings' && subject.kind === 'pronoun'
  const subjectDropped = Boolean(options.dropSubject) && personShows

  const question = options.question === 'yesNo' ? undefined : options.question?.trim().toLowerCase()
  if (question && !(question in rules.questionWords)) throw new Error(`"${question}" is not a question word`)

  const parts: SentencePart[] = []
  if (question) parts.push({ role: 'question', words: [plain(question)] })
  if (options.time?.trim()) parts.push({ role: 'time', words: [plain(options.time)] })
  if (!subjectDropped) parts.push({ role: 'subject', words: phraseWords(rules, subject) })
  for (const complement of options.complements ?? []) parts.push({ role: 'complement', words: phraseWords(rules, complement) })
  if (options.object) parts.push({ role: 'object', words: phraseWords(rules, options.object) })
  if (options.negation) parts.push({ role: 'negation', words: [plain(rules.verbs.negation)] })
  parts.push({ role: 'verb', words: verbWords(rules, options.verb, options.tense, person) })
  if (options.negation && options.atAll) parts.push({ role: 'emphasis', words: [plain(rules.syntax.atAll)] })

  const isQuestion = options.question !== undefined
  let text = parts.flatMap(part => part.words).map(word => word.text).join(' ')
  if (options.question === 'yesNo') {
    parts.push({ role: 'tag', words: [plain(rules.syntax.questionTag)] })
    text += `, ${rules.syntax.questionTag}`
  }
  text = `${isQuestion ? QUESTION_MARK : ''}${text[0]!.toUpperCase()}${text.slice(1)}.`

  return { text, parts, person, subjectDropped }
}

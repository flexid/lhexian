import { describe, expect, it } from 'vitest'
import type { SentenceOptions } from '../src/index.ts'
import { grammar } from './helpers.ts'

/** Builds a sentence and returns it as text. */
const say = (options: SentenceOptions) => grammar.buildSentence(options).text

/** The roles of a sentence with the words that fill them, so a test reads like the gloss of a lesson. */
const roles = (options: SentenceOptions) =>
  grammar.buildSentence(options).parts.map(part => `${part.role}: ${part.words.map(word => word.text).join(' ')}`)

/** A word as the chain it is glued from. */
const chain = (options: SentenceOptions, text: string) => {
  const word = grammar.buildSentence(options).parts.flatMap(part => part.words).find(candidate => candidate.text === text)
  return word?.parts.map(part => `${part.role}:${part.text}`)
}

// Every sentence below is in the manual, with the same words in the same order.
describe('buildSentence: the sentences of the manual', () => {
  it('puts the verb last: time, who, what, verb', () => {
    expect(say({
      time: 'vandia',
      subject: { kind: 'pronoun', person: 'nos' },
      object: { kind: 'noun', stem: 'pjør', adjective: 'frikil' },
      verb: 'drikken',
      tense: 'present',
    })).toBe('Vandia nos frikil pjør drikkamos.')
  })

  it('puts the denial directly before the verb', () => {
    const sentence: SentenceOptions = { subject: { kind: 'pronoun', person: 'jo' }, verb: 'traverken', tense: 'present', negation: true }
    expect(say(sentence)).toBe('Jo inta traverko.')
    expect(say({ ...sentence, atAll: true })).toBe('Jo inta traverko sprut.')
  })

  it('asks a yes-no question with the order of a statement and a tag', () => {
    expect(say({
      subject: { kind: 'pronoun', person: 'du' },
      object: { kind: 'noun', stem: 'kofe' },
      verb: 'kwilyon',
      tense: 'present',
      question: 'yesNo',
    })).toBe('¿Du kofe kwilyas, noy.')
  })

  it('puts a question word first', () => {
    expect(say({ subject: { kind: 'pronoun', person: 'du' }, dropSubject: true, verb: 'drikken', tense: 'present', question: 'kwa' })).toBe('¿Kwa drikkas.')
    expect(say({ subject: { kind: 'pronoun', person: 'du' }, dropSubject: true, verb: 'risaken', tense: 'present', question: 'porkwa' })).toBe('¿Porkwa risakas.')
    expect(say({ subject: { kind: 'pronoun', person: 'du' }, verb: 'hetten', tense: 'present', question: 'kwomo' })).toBe('¿Kwomo du hettas.')
  })

  it('names the subject in the other tenses and puts the helper before the verb', () => {
    expect(say({
      time: 'morganya',
      subject: { kind: 'pronoun', person: 'elyos' },
      complements: [{ kind: 'noun', stem: 'stadad', determiner: 'neutral', postposition: 'til' }],
      verb: 'vagen',
      tense: 'future',
    })).toBe('Morganya elyos stadadentil va vagen.')
  })

  it('glues the article and the postposition to the noun, with the l-rule', () => {
    expect(say({
      time: 'alyer',
      subject: { kind: 'pronoun', person: 'nos' },
      complements: [
        { kind: 'noun', stem: 'treyn', determiner: 'neutral', postposition: 'kon' },
        { kind: 'noun', stem: 'marzee', determiner: 'neutral', postposition: 'til' },
      ],
      verb: 'vagen',
      tense: 'past',
    })).toBe('Alyer nos treynenkon marzeelentil vagade.')
  })

  it('marks the receiver with a postposition on the pronoun, before what is given', () => {
    expect(say({
      subject: { kind: 'pronoun', person: 'jo' },
      complements: [{ kind: 'pronoun', person: 'du', postposition: 'til' }],
      object: { kind: 'noun', stem: 'libok', determiner: 'near' },
      verb: 'daren',
      tense: 'present',
    })).toBe('Jo dutil libokin daro.')
  })

  it('puts a possessive before the noun, without an article', () => {
    expect(say({
      subject: { kind: 'pronoun', person: 'du' },
      object: { kind: 'noun', stem: 'nambre', possessor: 'jo' },
      verb: 'vergidon',
      tense: 'perfect',
      question: 'yesNo',
    })).toBe('¿Du meyn nambre ha vergidido, noy.')
  })

  it('puts the denial before the helper of a tense', () => {
    expect(say({ time: 'morganya', subject: { kind: 'pronoun', person: 'jo' }, verb: 'traverken', tense: 'future', negation: true }))
      .toBe('Morganya jo inta va traverken.')
  })

  it('puts the indefinite article before the noun', () => {
    expect(say({ subject: { kind: 'pronoun', person: 'jo' }, object: { kind: 'noun', stem: 'husa', determiner: 'indefinite' }, verb: 'kompren', tense: 'conditional' }))
      .toBe('Jo un husa vade kompren.')
  })
})

describe('buildSentence: what follows from the rules', () => {
  it('gives the verb the ending of the third person after a noun, singular or plural', () => {
    const object = { kind: 'noun', stem: 'pjør' } as const
    expect(say({ subject: { kind: 'noun', stem: 'dir', determiner: 'neutral' }, object, verb: 'drikken', tense: 'present' })).toBe('Dirlen pjør drikkar.')
    expect(say({ subject: { kind: 'noun', stem: 'dir', determiner: 'neutral', plural: true }, object, verb: 'drikken', tense: 'present' })).toBe('Dirosen pjør drikkane.')
  })

  it('only leaves the subject out where the ending shows the person', () => {
    const subject = { kind: 'pronoun', person: 'nos' } as const
    expect(say({ subject, dropSubject: true, verb: 'drikken', tense: 'present' })).toBe('Drikkamos.')
    expect(say({ subject, dropSubject: true, verb: 'drikken', tense: 'past' })).toBe('Nos drikkade.')
    expect(grammar.buildSentence({ subject, dropSubject: true, verb: 'drikken', tense: 'past' }).subjectDropped).toBe(false)
    // After a noun the ending only says "he, she, it": the noun stays.
    expect(say({ subject: { kind: 'noun', stem: 'dir', determiner: 'neutral' }, dropSubject: true, verb: 'drikken', tense: 'present' })).toBe('Dirlen drikkar.')
  })

  it('uses the forms of a verb that goes its own way', () => {
    expect(say({ subject: { kind: 'pronoun', person: 'jo' }, verb: 'dasten', tense: 'past' })).toBe('Jo dade.')
    expect(say({ subject: { kind: 'pronoun', person: 'nos' }, verb: 'dasten', tense: 'present' })).toBe('Nos dast.')
  })

  it('does not combine a possessive or a plural with the indefinite article', () => {
    const subject = { kind: 'pronoun', person: 'jo' } as const
    expect(say({ subject, object: { kind: 'noun', stem: 'husa', determiner: 'indefinite', possessor: 'du' }, verb: 'kompren', tense: 'present' })).toBe('Jo deyn husa kompro.')
    expect(say({ subject, object: { kind: 'noun', stem: 'husa', determiner: 'indefinite', plural: true }, verb: 'kompren', tense: 'present' })).toBe('Jo husas kompro.')
  })

  it('refuses a word that is not a verb, and a postposition the language does not have', () => {
    const subject = { kind: 'pronoun', person: 'jo' } as const
    expect(() => say({ subject, verb: 'husa', tense: 'present' })).toThrow('husa')
    expect(() => say({ subject, complements: [{ kind: 'noun', stem: 'husa', postposition: 'zzz' }], verb: 'vagen', tense: 'present' })).toThrow('zzz')
  })
})

describe('buildSentence: the build-up word by word', () => {
  const sentence: SentenceOptions = {
    time: 'alyer',
    subject: { kind: 'pronoun', person: 'nos' },
    complements: [{ kind: 'noun', stem: 'marzee', determiner: 'neutral', postposition: 'til' }],
    object: { kind: 'noun', stem: 'pjør', adjective: 'frikil' },
    verb: 'drikken',
    tense: 'perfect',
    negation: true,
    question: 'yesNo',
  }

  it('names the role of every part, in the order of the sentence', () => {
    expect(say(sentence)).toBe('¿Alyer nos marzeelentil frikil pjør inta ha drikkado, noy.')
    expect(roles(sentence)).toEqual([
      'time: alyer',
      'subject: nos',
      'complement: marzeelentil',
      'object: frikil pjør',
      'negation: inta',
      'verb: ha drikkado',
      'tag: noy',
    ])
  })

  it('shows how each word is glued together', () => {
    expect(chain(sentence, 'marzeelentil')).toEqual(['stem:marzee', 'link:l', 'article:en', 'postposition:til'])
    expect(chain(sentence, 'drikkado')).toEqual(['stem:drikk', 'participle:ado'])
    expect(chain(sentence, 'ha')).toEqual(['word:ha'])
    expect(chain({ ...sentence, tense: 'present' }, 'drikkamos')).toEqual(['stem:drikk', 'person:amos'])
    expect(chain({ ...sentence, tense: 'past' }, 'drikkade')).toEqual(['stem:drikk', 'past:ade'])
    expect(chain({ ...sentence, tense: 'future' }, 'drikken')).toEqual(['stem:drikk', 'infinitive:en'])
  })

  it('says which person the verb stands in', () => {
    expect(grammar.buildSentence(sentence).person).toBe('nos')
    expect(grammar.buildSentence({ ...sentence, subject: { kind: 'noun', stem: 'dir', plural: true } }).person).toBe('elyos')
  })
})

describe('the small words of a sentence', () => {
  it('reads the words around a comparison from the rules file', () => {
    expect(grammar.rules.syntax.comparison).toEqual({ more: ['mas', 'ke'], less: ['menos', 'ke'], equal: ['tan', 'komo'] })
  })

  it('reads the postposition of the one who does it in a passive sentence', () => {
    expect(grammar.rules.verbs.passiveAgent).toBe('por')
    expect(grammar.rules.postpositions.map(postposition => postposition.lhx)).toContain(grammar.rules.verbs.passiveAgent)
  })
})

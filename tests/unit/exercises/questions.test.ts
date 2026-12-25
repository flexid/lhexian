import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { createGrammar, readRules } from '../../../packages/lhx/src/index.ts'
import { isRight, makeQuestions, normaliseAnswer } from '../../../shared/exercises/questions.ts'
import type { Pools, QuestionKind } from '../../../shared/exercises/questions.ts'
import type { LexiconEntry } from '../../../shared/lexicon/types.ts'

const root = join(import.meta.dirname, '../../..')
const grammar = createGrammar(readRules(parse(readFileSync(join(root, 'language/grammar/rules.yaml'), 'utf8'))))

const entry = (nl: string, lhx: string, pos: LexiconEntry['pos']): LexiconEntry => ({ nl, lhx, pos, kind: 'core', source: 'core' })

const POOLS: Pools = {
  words: [
    entry('drinken', 'drikken', 'verb'),
    entry('houden van', 'amon', 'verb'),
    entry('zingen', 'zanten', 'verb'),
    entry('gaan', 'vagen', 'verb'),
    entry('vriend', 'dir', 'noun'),
    entry('huis', 'husa', 'noun'),
    entry('nacht', 'nak', 'noun'),
    entry('glas', 'badjor', 'noun'),
    entry('koud', 'frikil', 'adj'),
    entry('in', '-ken', 'postposition'),
    entry('heerlijke puinhoop', 'pelikastrum', 'noun'),
    // Two words: fine as vocabulary, but nothing to build on.
    entry('ja en nee', 'sja i noy', 'noun'),
  ],
  sentences: [
    { nl: 'Het bier is koud.', lhx: 'Pjørlen frikil.' },
    { nl: 'Wil je koffie?', lhx: '¿Du kofe kwilyas, noy.' },
    { nl: 'mijn huis: na meyn , deyn enzovoort geen lidwoord', lhx: 'meyn husa' },
  ],
}

/** A random source that gives the same row of numbers every time. */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 2 ** 32
    return state / 2 ** 32
  }
}

const make = (kinds: QuestionKind[], count: number, seed = 1) => makeQuestions({ kinds, count, pools: POOLS, grammar, random: seeded(seed) })

describe('questions', () => {
  it('gives the same questions for the same row of random numbers', () => {
    expect(make(['present', 'article', 'word'], 6, 7)).toEqual(make(['present', 'article', 'word'], 6, 7))
  })

  it('takes turns between the kinds that were asked for', () => {
    expect(make(['present', 'number', 'article'], 6).map(question => question.kind)).toEqual(['present', 'number', 'article', 'present', 'number', 'article'])
  })

  it('does not ask the same thing twice', () => {
    const questions = make(['present', 'tense', 'article', 'chain', 'number', 'word', 'sentence'], 30, 3)
    const keys = questions.map(question => JSON.stringify(question.prompt))
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('stops when there is nothing left to ask', () => {
    expect(make(['sentence'], 10)).toHaveLength(POOLS.sentences.length)
    expect(makeQuestions({ kinds: ['present'], count: 5, pools: { words: [], sentences: [] }, grammar, random: seeded(1) })).toEqual([])
  })

  it('asks for a present form and answers as the engine conjugates', () => {
    for (const question of make(['present'], 12, 5)) {
      if (question.prompt.type !== 'present') throw new Error('not a present question')
      expect(question.answer).toBe(grammar.conjugate(question.prompt.verb)!.present[question.prompt.person])
      expect(question.answerLang).toBe('lhx')
    }
  })

  it('asks for the other tenses and for the moods', () => {
    for (const question of make(['tense', 'mood'], 16, 9)) {
      const conjugation = grammar.conjugate((question.prompt as { verb: string }).verb)!
      if (question.prompt.type === 'tense') {
        expect(question.prompt.tense).not.toBe('present')
        expect(Object.values(conjugation)).toContain(question.answer)
      }
      else if (question.prompt.type === 'mood') {
        expect(question.answer).toBe(conjugation[question.prompt.mood])
      }
      else {
        throw new Error('not a verb question')
      }
    }
  })

  it('only conjugates whole verbs of one word', () => {
    const verbs = new Set(make(['present', 'tense', 'mood'], 40, 2).map(question => (question.prompt as { verb: string }).verb))
    expect([...verbs].sort()).toEqual(['amon', 'drikken', 'vagen', 'zanten'])
  })

  it('asks for an article and a plural, and answers as the engine builds', () => {
    for (const question of make(['article'], 12, 4)) {
      if (question.prompt.type !== 'noun') throw new Error('not a noun question')
      const { stem, plural, article } = question.prompt
      expect(question.prompt.postposition).toBeUndefined()
      expect(plural || article !== undefined).toBe(true)
      expect(question.answer).toBe(grammar.buildNoun({ stem, plural, article }).form)
    }
  })

  it('asks for a whole chain with a postposition', () => {
    for (const question of make(['chain'], 12, 4)) {
      if (question.prompt.type !== 'noun') throw new Error('not a noun question')
      const { stem, plural, article, postposition } = question.prompt
      expect(postposition).toBeDefined()
      expect(article).toBeDefined()
      expect(question.answer).toBe(grammar.buildNoun({ stem, plural, article, postposition: postposition!.lhx }).form)
    }
  })

  it('never builds on a postposition or on two words', () => {
    const stems = new Set(make(['article', 'chain'], 40, 6).map(question => (question.prompt as { stem: string }).stem))
    expect([...stems].sort()).toEqual(['badjor', 'dir', 'husa', 'nak', 'pelikastrum'])
  })

  it('asks numbers both ways', () => {
    const questions = make(['number'], 20, 8)
    expect(new Set(questions.map(question => question.prompt.type))).toEqual(new Set(['number', 'digits']))
    for (const question of questions) {
      if (question.prompt.type === 'number') expect(question.answer).toBe(grammar.numberToWords(question.prompt.value))
      else if (question.prompt.type === 'digits') expect(grammar.wordsToNumber(question.prompt.words)).toBe(Number(question.answer))
    }
  })

  it('asks words both ways, with four choices and the answer among them', () => {
    const questions = make(['word'], 10, 11)
    expect(new Set(questions.map(question => question.prompt.type))).toEqual(new Set(['word', 'meaning']))
    for (const question of questions) {
      expect(question.choices).toHaveLength(4)
      expect(new Set(question.choices).size).toBe(4)
      expect(question.choices).toContain(question.answer)
      expect(question.answerLang).toBe(question.prompt.type === 'word' ? 'lhx' : 'nl')
    }
  })

  it('asks a sentence without the note behind it', () => {
    const prompts = make(['sentence'], 3).map(question => (question.prompt as { nl: string }).nl)
    expect(prompts.sort()).toEqual(['Het bier is koud.', 'Wil je koffie?', 'mijn huis'])
  })
})

describe('checking an answer', () => {
  it('forgives capitals, punctuation and spaces', () => {
    expect(normaliseAnswer('  ¿Du kofe  kwilyas, noy. ')).toBe('du kofe kwilyas noy')
    expect(isRight('du kofe kwilyas noy', '¿Du kofe kwilyas, noy.')).toBe(true)
    expect(isRight('Drikkamos', 'drikkamos')).toBe(true)
  })

  it('does not forgive another word or another letter', () => {
    expect(isRight('drikkamo', 'drikkamos')).toBe(false)
    expect(isRight('pjor', 'pjør')).toBe(false)
    expect(isRight('', 'dir')).toBe(false)
  })
})

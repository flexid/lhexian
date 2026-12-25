import { describe, expect, it } from 'vitest'
import { fixtures, grammar } from './helpers.ts'

const pairs = Object.entries(fixtures.numbers).map(([digits, words]) => ({ value: Number(digits), words }))

describe('numberToWords', () => {
  it.each(pairs)('writes $value as $words', ({ value, words }) => {
    expect(grammar.numberToWords(value)).toBe(words)
  })

  it('writes every number below a hundred', () => {
    for (let value = 0; value < 100; value++) expect(grammar.numberToWords(value)).toBeTypeOf('string')
  })

  it('knows the words for a hundred, a thousand and a million', () => {
    expect(grammar.numberToWords(100)).toBe('hondro')
    expect(grammar.numberToWords(1000)).toBe('dusil')
    expect(grammar.numberToWords(1_000_000)).toBe('milyon')
  })

  it('does not make up what the language has not settled', () => {
    expect(grammar.numberToWords(101)).toBeUndefined()
    expect(grammar.numberToWords(250)).toBeUndefined()
    expect(grammar.numberToWords(-1)).toBeUndefined()
    expect(grammar.numberToWords(1.5)).toBeUndefined()
  })
})

describe('wordsToNumber', () => {
  it.each(pairs)('reads $words as $value', ({ value, words }) => {
    expect(grammar.wordsToNumber(words)).toBe(value)
  })

  it('ignores capitals and spaces around the word', () => {
    expect(grammar.wordsToNumber(' Tvostiez-Eno ')).toBe(21)
  })

  it('reads the words for a hundred, a thousand and a million', () => {
    expect(grammar.wordsToNumber('hondro')).toBe(100)
    expect(grammar.wordsToNumber('dusil')).toBe(1000)
    expect(grammar.wordsToNumber('milyon')).toBe(1_000_000)
  })

  it('returns nothing for a word that is not a number', () => {
    expect(grammar.wordsToNumber('husa')).toBeUndefined()
    expect(grammar.wordsToNumber('tiez-tiez')).toBeUndefined()
    expect(grammar.wordsToNumber('nulotiez')).toBeUndefined()
    expect(grammar.wordsToNumber('enotiez')).toBeUndefined()
    expect(grammar.wordsToNumber('tvostiez-nulo')).toBeUndefined()
  })
})

describe('ordinal', () => {
  it('adds -to to the number', () => {
    expect(grammar.ordinal(3)).toBe('trieto')
    expect(grammar.ordinal(21)).toBe('tvostiez-enoto')
  })

  it('has its own word for first', () => {
    expect(grammar.ordinal(1)).toBe('primo')
  })

  it('reads an ordinal back', () => {
    expect(grammar.ordinalToNumber('trieto')).toBe(3)
    expect(grammar.ordinalToNumber('primo')).toBe(1)
    expect(grammar.ordinalToNumber('trie')).toBeUndefined()
  })
})

describe('clock', () => {
  it('tells the full hour', () => {
    expect(grammar.clock(3, 0)).toBe('Trie uras.')
  })

  it('counts a half hour on top of the hour', () => {
    expect(grammar.clock(3, 30)).toBe('Trie i halvo.')
  })

  it('uses the singular for one hour', () => {
    expect(grammar.clock(1, 0)).toBe('Eno ura.')
  })

  it('does not make up the minutes in between', () => {
    expect(grammar.clock(3, 15)).toBeUndefined()
    expect(grammar.clock(25, 0)).toBeUndefined()
  })
})

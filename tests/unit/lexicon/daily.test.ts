import { describe, expect, it } from 'vitest'
import { wordOfTheDay } from '../../../shared/lexicon/daily.ts'
import type { LexiconEntry } from '../../../shared/lexicon/types.ts'

const entry = (lhx: string, source: LexiconEntry['source'] = 'core'): LexiconEntry => ({ nl: `nl-${lhx}`, lhx, pos: 'noun', kind: 'core', source })

const WORDS = ['dir', 'husa', 'kwek', 'nako', 'renger', 'vinyo', 'kofe'].map(lhx => entry(lhx))

describe('word of the day', () => {
  it('gives the same word all day', () => {
    const morning = wordOfTheDay(WORDS, new Date(2026, 11, 25, 0, 5))
    const night = wordOfTheDay(WORDS, new Date(2026, 11, 25, 23, 55))
    expect(morning).toBeDefined()
    expect(night).toBe(morning)
  })

  it('moves on over the days and reaches every word', () => {
    const seen = new Set<string>()
    for (let day = 1; day <= 60; day++) seen.add(wordOfTheDay(WORDS, new Date(2027, 0, day))!.lhx)
    expect(seen.size).toBe(WORDS.length)
  })

  it('never picks a rude word or a loose ending', () => {
    const mixed = [entry('mjerda', 'slang'), entry('-ken'), entry('dir')]
    for (let day = 1; day <= 30; day++) {
      expect(wordOfTheDay(mixed, new Date(2027, 0, day))!.lhx).toBe('dir')
    }
  })

  it('has nothing to give when there are no words', () => {
    expect(wordOfTheDay([], new Date(2027, 0, 1))).toBeUndefined()
    expect(wordOfTheDay([entry('fanyo', 'slang')], new Date(2027, 0, 1))).toBeUndefined()
  })
})

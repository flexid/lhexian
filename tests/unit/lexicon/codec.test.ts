import { describe, expect, it } from 'vitest'
import { packEntry, unpackEntry } from '../../../shared/lexicon/codec.ts'
import type { LexiconEntry } from '../../../shared/lexicon/types.ts'

describe('packEntry and unpackEntry', () => {
  it('round-trips a minimal entry without an extras object', () => {
    const entry: LexiconEntry = { nl: 'aardappel', lhx: 'errepel', pos: 'noun', kind: 'core', source: 'core' }
    const packed = packEntry(entry)
    expect(packed).toHaveLength(5)
    expect(unpackEntry(packed)).toEqual(entry)
  })

  it('round-trips every optional field', () => {
    const entry: LexiconEntry = {
      nl: 'aaien',
      lhx: 'akarisien',
      pos: 'verb',
      kind: 'braid',
      source: 'generated',
      parts: ['aai', '-en'],
      corners: ['near', 'north'],
      accent: 'south',
      note: 'a note',
      group: 'doen',
      audio: 'words/akarisien.mp3',
      gloss: 'strelen',
      tr: { en: ['caress', 'pet'], fr: ['caresser'] },
    }
    expect(unpackEntry(packEntry(entry))).toEqual(entry)
  })

  it('refuses a tuple with an unknown code', () => {
    expect(() => unpackEntry(['x', 'y', 99, 0, 0])).toThrowError(/Corrupt/)
  })
})

import { describe, expect, it } from 'vitest'
import { compareHeadwords, lhxKeys, normalizeKey } from '../../../shared/lexicon/keys.ts'

describe('normalizeKey', () => {
  it('lower-cases and removes diacritics, hyphens and punctuation', () => {
    expect(normalizeKey('Café')).toBe('cafe')
    expect(normalizeKey('à-la-carterestaurant')).toBe('alacarterestaurant')
    expect(normalizeKey('ångström')).toBe('angstrom')
    expect(normalizeKey('-til')).toBe('til')
    expect(normalizeKey('¿Kwomo stas.')).toBe('kwomostas')
  })

  it('writes ø as eu', () => {
    expect(normalizeKey('pjør')).toBe('pjeur')
  })
})

describe('lhxKeys', () => {
  it('indexes a word with ø under eu and under a plain o', () => {
    expect(lhxKeys('pjørzif')).toEqual(['pjeurzif', 'pjorzif'])
  })

  it('gives a single key to every other word', () => {
    expect(lhxKeys('badjor')).toEqual(['badjor'])
  })
})

describe('compareHeadwords', () => {
  it('orders by key first, then by the word as written', () => {
    const words = ['daar', 'café', 'buiten', 'cafe', 'à-la-carte']
    expect([...words].sort(compareHeadwords)).toEqual(['à-la-carte', 'buiten', 'cafe', 'café', 'daar'])
  })
})

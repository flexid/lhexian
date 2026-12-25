import { describe, expect, it } from 'vitest'
import { spellings, wordsOf } from '../../../tools/pdf/word-check.ts'

describe('the words of a Lhexian text', () => {
  it('splits a sentence into its words', () => {
    expect(wordsOf('¡Hallo. ¿Kwomo stas.')).toEqual(['Hallo', 'Kwomo', 'stas'])
  })

  it('keeps a hyphen inside a word', () => {
    expect(wordsOf('tiez-eno dreb-o')).toEqual(['tiez-eno', 'dreb-o'])
  })

  it('leaves out the pieces of words', () => {
    expect(wordsOf('-ken ~padero dreb- fikleta')).toEqual(['fikleta'])
  })

  it('reads a raised dot between letters as a seam, and between spaces as a separator', () => {
    expect(wordsOf('tren·en·kon')).toEqual(['tren·en·kon'])
    expect(wordsOf('Joa · nay · miskis')).toEqual(['Joa', 'nay', 'miskis'])
  })

  it('leaves out what has no letters', () => {
    expect(wordsOf('~ · 12 —')).toEqual([])
  })
})

describe('the spellings of a printed word', () => {
  it('reads a plain word as it stands', () => {
    expect(spellings('fikleta')).toEqual([['fikleta']])
  })

  it('reads a hyphen as a seam or as a join', () => {
    expect(spellings('tiez-eno')).toEqual([['tiez-eno'], ['tiezeno'], ['tiez', 'eno']])
    expect(spellings('dreb·ade')).toEqual([['dreb·ade'], ['drebade'], ['dreb', 'ade']])
  })
})

import { describe, expect, it } from 'vitest'
import { checkPunctuation, checkWord } from '../../../shared/lexicon/spelling.ts'

const options = { notUsed: ['c', 'q', 'x'], wExceptions: new Set(['awel']) }

describe('checkWord', () => {
  it('accepts words from the manual', () => {
    for (const word of ['badjor', 'alyer', 'banyo', 'pyeur', 'deyne', 'hallo', 'jo', 'pokje', 'pjør', 'pjørzif', 'eirbizzem', 'kwomo', 'zhoom', '-til', 'tiez-okto', 'awel']) {
      expect(checkWord(word, options), word).toEqual([])
    }
  })

  it('rejects the letters the language does not use', () => {
    expect(checkWord('cafe', options)).toContain('letters-not-used')
    expect(checkWord('taxi', options)).toContain('letters-not-used')
  })

  it('allows w only after k, apart from the listed exceptions', () => {
    expect(checkWord('water', options)).toContain('w-only-after-k')
    expect(checkWord('kwando', options)).toEqual([])
  })

  it('allows ø only in pjør', () => {
    expect(checkWord('dør', options)).toContain('o-slash-only-in-pjor')
  })

  it('applies the j and y rule', () => {
    expect(checkWord('aljer', options)).toContain('j-not-after-l-n-p')
    expect(checkWord('yo', options)).toContain('y-only-in-diphthong-or-after-l-n-p')
    expect(checkWord('badyor', options)).toContain('y-only-in-diphthong-or-after-l-n-p')
  })

  it('wants ei, not ey, before r', () => {
    expect(checkWord('eyrbizzem', options)).toContain('ei-before-r')
  })

  it('rejects capitals, spaces and closing marks', () => {
    expect(checkWord('Badjor', options)).toContain('characters')
    expect(checkWord('un badjor', options)).toContain('characters')
    expect(checkWord('hallo!', options)).toEqual(expect.arrayContaining(['characters', 'no-closing-mark']))
  })
})

describe('checkPunctuation', () => {
  it('accepts one inverted mark in front and a full stop at the end', () => {
    expect(checkPunctuation('¿Kwomo stas.')).toEqual([])
    expect(checkPunctuation('¡Hallo. ¿Kwomo stas.')).toEqual([])
    expect(checkPunctuation('Jo pokje Lhexian sprablo.')).toEqual([])
    expect(checkPunctuation('diros')).toEqual([])
  })

  it('rejects a closing question or exclamation mark', () => {
    expect(checkPunctuation('¿Kwomo stas?')).toContain('no-closing-mark')
    expect(checkPunctuation('¡Hallo!')).toContain('no-closing-mark')
    expect(checkPunctuation('Hallo!')).toContain('no-closing-mark')
  })

  it('wants a full stop after an opening mark', () => {
    expect(checkPunctuation('¡Hallo')).toContain('opening-mark-needs-full-stop')
  })
})

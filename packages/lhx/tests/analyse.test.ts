import { describe, expect, it } from 'vitest'
import { grammar } from './helpers.ts'

/** The analyses of a word, written as `lemma: part+part` so a test reads like the manual. */
function read(word: string): string[] {
  return grammar.analyse(word).map(analysis => `${analysis.lemma}: ${analysis.parts.map(part => part.text).join('+')}`)
}

describe('analyse', () => {
  it('takes the chain of a noun apart', () => {
    const analysis = grammar.analyse('dirosenkon').find(candidate => candidate.lemma === 'dir')
    expect(analysis).toMatchObject({
      form: 'noun',
      lemmaKind: 'nominal',
      parts: [
        { role: 'stem', text: 'dir' },
        { role: 'plural', text: 'os' },
        { role: 'article', text: 'en', value: 'neutral' },
        { role: 'postposition', text: 'kon', value: 'kon' },
      ],
    })
  })

  it('sees the l that slid in', () => {
    expect(read('husalenken')).toContain('husa: husa+l+en+ken')
    expect(read('badjorlin')).toContain('badjor: badjor+l+in')
    expect(read('pjørlenkeers')).toContain('pjør: pjør+l+en+keers')
  })

  it('offers both readings when the stem itself may end in l', () => {
    expect(read('frikilen')).toEqual(expect.arrayContaining(['frikil: frikil+en', 'friki: friki+l+en']))
  })

  it('does not accept an article that breaks the l-rule', () => {
    expect(read('husaen')).not.toContain('husa: husa+en')
    expect(read('naklen')).not.toContain('nak: nak+l+en')
  })

  it('reads the plural after a vowel and after a consonant', () => {
    expect(read('husasin')).toContain('husa: husa+s+in')
    expect(read('diros')).toContain('dir: dir+os')
    expect(read('husaos')).not.toContain('husa: husa+os')
    // The stem may end in o itself: the -os of "banyos" is not the plural after a consonant.
    expect(read('banyos')).toContain('banyo: banyo+s')
    expect(read('kinyosen')).toContain('kinyo: kinyo+s+en')
  })

  it('reads a postposition on a bare word', () => {
    expect(read('nakton')).toContain('nak: nak+ton')
    expect(read('dupor')).toContain('du: du+por')
  })

  it('reads a feminine person', () => {
    expect(read('diralen')).toContain('dir: dir+a+l+en')
  })

  it('finds the infinitive behind a verb form', () => {
    const analysis = grammar.analyse('drikkamos').find(candidate => candidate.lemma === 'drikken')
    expect(analysis).toMatchObject({
      form: 'verb',
      lemmaKind: 'verb',
      parts: [{ role: 'stem', text: 'drikk' }, { role: 'person', text: 'amos', value: 'nos' }],
    })
    // The ending is the same for both classes, so the other infinitive is a candidate too.
    expect(read('drikkamos')).toContain('drikkon: drikk+amos')
  })

  it('reads the past, the participles and the progressive forms', () => {
    expect(read('traverkade')).toContain('traverken: traverk+ade')
    expect(read('kometado')).toEqual(expect.arrayContaining(['kometen: komet+ado']))
    expect(read('kometado')).not.toContain('kometon: komet+ado')
    expect(read('vergidido')).toContain('vergidon: vergid+ido')
    expect(read('dormapando')).toContain('dormapen: dormap+ando')
    expect(read('amiendo')).toContain('amon: am+iendo')
  })

  it('reads the command, the wish and the proposal', () => {
    expect(read('drikk')).toContain('drikken: drikk')
    expect(read('leva')).toContain('leven: lev+a')
    const proposal = grammar.analyse('vagenpifp').find(candidate => candidate.lemma === 'vagen')
    expect(proposal!.parts).toEqual([{ role: 'infinitive', text: 'vagen' }, { role: 'hortative', text: 'pifp' }])
  })

  it('knows the forms of dasten', () => {
    expect(grammar.analyse('dast')[0]).toMatchObject({ lemma: 'dasten', form: 'verb', certain: true })
    expect(grammar.analyse('dade')[0]).toMatchObject({ lemma: 'dasten', form: 'verb', certain: true })
  })

  it('knows the helper of the progressive and the name of the language', () => {
    expect(grammar.analyse('stas')[0]).toMatchObject({ lemma: 'sten', form: 'verb', certain: true, category: 'helper' })
    expect(grammar.analyse('Lhexian')[0]).toMatchObject({ form: 'function', category: 'name', certain: true })
  })

  it('knows the small words from the rules', () => {
    expect(grammar.analyse('jo')[0]).toMatchObject({ form: 'function', category: 'pronoun', certain: true })
    expect(grammar.analyse('meyne')[0]).toMatchObject({ form: 'function', category: 'independent', lemma: 'meyn' })
    expect(grammar.analyse('hade')[0]).toMatchObject({ form: 'function', category: 'auxiliary' })
    expect(grammar.analyse('porkwa')[0]).toMatchObject({ form: 'function', category: 'question' })
    expect(grammar.analyse('hay')[0]).toMatchObject({ form: 'function', category: 'existential' })
    expect(grammar.analyse('inta')[0]).toMatchObject({ form: 'function', category: 'negation' })
  })

  it('reads numbers and ordinals', () => {
    expect(grammar.analyse('tvostiez-eno')[0]).toMatchObject({ form: 'number', value: 21, certain: true })
    expect(grammar.analyse('trieto')[0]).toMatchObject({ form: 'number', value: 3, lemma: 'trie' })
  })

  it('reads an adjective made from a noun and the superlative', () => {
    expect(read('solzif')).toContain('sol: sol+zif')
    expect(read('grandotste')).toContain('grandot: grandot+ste')
  })

  it('ignores capitals', () => {
    expect(read('Husalen')).toContain('husa: husa+l+en')
  })

  it('returns nothing for an empty word', () => {
    expect(grammar.analyse('')).toEqual([])
  })
})

describe('tokenise', () => {
  it('keeps the words and the punctuation apart', () => {
    expect(grammar.tokenise('¿Du kofe kwilyas, noy.')).toEqual([
      { text: '¿', word: false },
      { text: 'Du', word: true },
      { text: ' ', word: false },
      { text: 'kofe', word: true },
      { text: ' ', word: false },
      { text: 'kwilyas', word: true },
      { text: ', ', word: false },
      { text: 'noy', word: true },
      { text: '.', word: false },
    ])
  })

  it('keeps a number with a hyphen in one piece', () => {
    expect(grammar.tokenise('tvostiez-eno uras').filter(token => token.word).map(token => token.text)).toEqual(['tvostiez-eno', 'uras'])
  })
})

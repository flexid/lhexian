import { describe, expect, it } from 'vitest'
import { adjectiveBases, comparativeBases, nounBases, splitDutch, verbReadings } from '../../../shared/translator/dutch.ts'

/** The verb readings of a word as `lemma tense shape`. */
const verbs = (word: string) => verbReadings(word).map(reading => `${reading.lemma} ${reading.tense} ${reading.shape}`)

describe('splitDutch', () => {
  it('splits a text into sentences and keeps how each one ends', () => {
    const sentences = splitDutch('Ja. Wil je koffie? Lekker!')
    expect(sentences.map(sentence => sentence.mark)).toEqual(['.', '?', '!'])
    expect(sentences.map(sentence => sentence.words.map(word => word.lower))).toEqual([['ja'], ['wil', 'je', 'koffie'], ['lekker']])
  })

  it('remembers a comma and a capital', () => {
    const [sentence] = splitDutch('Als ik geld had, zou ik een huis kopen.')
    expect(sentence!.capital).toBe(true)
    expect(sentence!.words.filter(word => word.commaBefore).map(word => word.lower)).toEqual(['zou'])
    expect(splitDutch('een groot huis')[0]).toMatchObject({ capital: false, mark: '' })
  })

  it('keeps a number and a word with an apostrophe whole', () => {
    expect(splitDutch('Ik heb 21 auto\'s.')[0]!.words.map(word => word.text)).toEqual(['Ik', 'heb', '21', 'auto\'s'])
  })
})

describe('verbReadings', () => {
  it('leads the forms of the present to the whole verb', () => {
    expect(verbs('werk')).toContain('werken present stem')
    expect(verbs('werkt')).toContain('werken present t')
    expect(verbs('werken')).toContain('werken present en')
    expect(verbs('loop')).toContain('lopen present stem')
    expect(verbs('zit')).toContain('zitten present stem')
    expect(verbs('geeft')).toContain('geven present t')
    expect(verbs('reist')).toContain('reizen present t')
    expect(verbs('ga')).toContain('gaan present stem')
    expect(verbs('doet')).toContain('doen present t')
  })

  it('leads a weak past and its participle to the whole verb', () => {
    expect(verbs('werkte')).toContain('werken past stem')
    expect(verbs('woonden')).toContain('wonen past en')
    expect(verbs('gewerkt')).toContain('werken participle stem')
    expect(verbs('gewoond')).toContain('wonen participle stem')
    expect(verbs('betaald')).toContain('betalen participle stem')
    expect(verbs('gelopen')).toContain('lopen participle stem')
  })

  it('knows the common verbs that go their own way', () => {
    expect(verbs('is')).toEqual(['zijn present t'])
    expect(verbs('ben')).toEqual(['zijn present stem'])
    expect(verbs('waren')).toContain('zijn past en')
    expect(verbs('heeft')).toEqual(['hebben present t'])
    expect(verbs('zou')).toEqual(['zullen past stem'])
    expect(verbs('dronk')).toEqual(['drinken past stem'])
    expect(verbs('kwamen')).toContain('komen past en')
    expect(verbs('gedronken')).toEqual(['drinken participle stem'])
    expect(verbs('vergeten')).toEqual(expect.arrayContaining(['vergeten present en', 'vergeten participle stem']))
  })
})

describe('the bases of nouns and qualities', () => {
  it('leads a plural to its singular', () => {
    expect(nounBases('vrienden')).toContain('vriend')
    expect(nounBases('katten')).toContain('kat')
    expect(nounBases('manen')).toContain('maan')
    expect(nounBases('huizen')).toContain('huis')
    expect(nounBases('brieven')).toContain('brief')
    expect(nounBases('kinderen')).toContain('kind')
    expect(nounBases('tafels')).toContain('tafel')
    expect(nounBases('auto\'s')).toContain('auto')
    expect(nounBases('boek')).toEqual([])
  })

  it('leads an inflected quality to its base', () => {
    expect(adjectiveBases('grote')).toContain('groot')
    expect(adjectiveBases('koude')).toContain('koud')
    expect(adjectiveBases('witte')).toContain('wit')
    expect(adjectiveBases('lieve')).toContain('lief')
    expect(adjectiveBases('boze')).toContain('boos')
  })

  it('leads a comparative to its base', () => {
    expect(comparativeBases('duurder')).toContain('duur')
    expect(comparativeBases('groter')).toContain('groot')
    expect(comparativeBases('kleiner')).toContain('klein')
  })
})

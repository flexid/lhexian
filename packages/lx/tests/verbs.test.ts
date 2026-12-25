import { describe, expect, it } from 'vitest'
import { fixtures, grammar } from './helpers.ts'

describe('conjugate', () => {
  it.each(fixtures.verbs)('conjugates $infinitive like the fixtures', (verb) => {
    const result = grammar.conjugate(verb.infinitive)
    expect(result).toBeDefined()
    expect({
      infinitive: result!.infinitive,
      class: result!.class,
      stem: result!.stem,
      present: result!.present,
      past: result!.past,
      participle: result!.participle,
      perfect: result!.perfect,
      pluperfect: result!.pluperfect,
      future: result!.future,
      future_perfect: result!.futurePerfect,
      conditional: result!.conditional,
      conditional_perfect: result!.conditionalPerfect,
      imperative: result!.imperative,
      prohibition: result!.prohibition,
      optative: result!.optative,
      hortative: result!.hortative,
      progressive_jo: result!.progressive.jo,
    }).toEqual(verb)
  })

  it('conjugates the helper of the progressive for every person', () => {
    expect(grammar.conjugate('dreben')!.progressive).toEqual({
      jo: 'sto drebando',
      tu: 'stas drebando',
      el: 'star drebando',
      nos: 'stamos drebando',
      jullos: 'stays drebando',
      elyos: 'stane drebando',
    })
  })

  it('builds the passive with se', () => {
    expect(grammar.conjugate('dreben')!.passive).toEqual({ present: 'se drebar', past: 'se drebade' })
  })

  it('gives the forms for use before a noun', () => {
    const verb = grammar.conjugate('dreben')!
    expect(verb.participle).toBe('drebado')
    expect(verb.progressiveForm).toBe('drebando')
  })

  it('knows that dasten goes its own way', () => {
    const verb = grammar.conjugate('dasten')!
    expect(verb.irregular).toBe(true)
    expect(Object.values(verb.present)).toEqual(Array(6).fill('dast'))
    expect(verb.past).toBe('dade')
    expect(verb.participle).toBe('dasto')
    expect(verb.perfect).toBe('ha dasto')
    expect(verb.pluperfect).toBe('hade dasto')
    expect(verb.future).toBe('va dasten')
    expect(verb.conditional).toBe('vade dasten')
  })

  it('marks every other verb as regular', () => {
    expect(grammar.conjugate('haven')!.irregular).toBe(false)
  })

  it('returns nothing for a word that is not an infinitive', () => {
    expect(grammar.conjugate('husa')).toBeUndefined()
    expect(grammar.conjugate('en')).toBeUndefined()
    expect(grammar.conjugate('')).toBeUndefined()
  })

  it('ignores capitals and spaces around the word', () => {
    expect(grammar.conjugate(' Dreben ')!.present.nos).toBe('drebamos')
  })
})

describe('verbClass', () => {
  it('tells the two classes apart by the ending', () => {
    expect(grammar.verbClass('zanten')).toBe('do')
    expect(grammar.verbClass('davelon')).toBe('feel')
    expect(grammar.verbClass('kalio')).toBeUndefined()
  })
})

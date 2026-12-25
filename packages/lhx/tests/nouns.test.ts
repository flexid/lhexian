import { describe, expect, it } from 'vitest'
import { fixtures, grammar } from './helpers.ts'

describe('buildNoun', () => {
  it.each(fixtures.nouns)('builds the forms of $stem like the fixtures', (noun) => {
    const form = (options: object) => grammar.buildNoun({ stem: noun.stem, ...options }).form
    expect({
      stem: noun.stem,
      definite: form({ article: 'neutral' }),
      near: form({ article: 'near' }),
      far: form({ article: 'far' }),
      plural: form({ plural: true }),
      plural_definite: form({ plural: true, article: 'neutral' }),
      with_kon: form({ article: 'neutral', postposition: 'kon' }),
    }).toEqual(noun)
  })

  it('glues the chain in a fixed order', () => {
    expect(grammar.buildNoun(fixtures.chain.input).form).toBe(fixtures.chain.output)
  })

  it('shows every link of the chain', () => {
    expect(grammar.buildNoun({ stem: 'dir', plural: true, article: 'neutral', postposition: 'kon' }).parts).toEqual([
      { role: 'stem', text: 'dir' },
      { role: 'plural', text: 'os' },
      { role: 'article', text: 'en', value: 'neutral' },
      { role: 'postposition', text: 'kon', value: 'kon' },
    ])
  })

  it('shows the l that slides in after a vowel or r', () => {
    expect(grammar.buildNoun({ stem: 'husa', article: 'near' }).parts).toEqual([
      { role: 'stem', text: 'husa' },
      { role: 'link', text: 'l' },
      { role: 'article', text: 'in', value: 'near' },
    ])
    expect(grammar.buildNoun({ stem: 'nak', article: 'neutral' }).parts.some(part => part.role === 'link')).toBe(false)
  })

  it('needs no l after the plural', () => {
    expect(grammar.buildNoun({ stem: 'husa', plural: true, article: 'near' }).form).toBe('husasin')
    expect(grammar.buildNoun({ stem: 'kinyo', plural: true, article: 'neutral' }).form).toBe('kinyosen')
  })

  it('makes a person feminine with -a, before everything else', () => {
    expect(grammar.buildNoun({ stem: 'dir', feminine: true }).form).toBe('dira')
    expect(grammar.buildNoun({ stem: 'dir', feminine: true, article: 'neutral' }).form).toBe('diralen')
  })

  it('glues a postposition to a bare word', () => {
    expect(grammar.buildNoun({ stem: 'nak', postposition: 'ton' }).form).toBe('nakton')
    expect(grammar.buildNoun({ stem: 'geldero', postposition: 'sin' }).form).toBe('gelderosin')
    expect(grammar.buildNoun({ stem: 'du', postposition: 'por' }).form).toBe('dupor')
  })

  it('builds the examples of the manual', () => {
    expect(grammar.buildNoun({ stem: 'stadad', article: 'neutral', postposition: 'til' }).form).toBe('stadadentil')
    expect(grammar.buildNoun({ stem: 'marzee', article: 'neutral', postposition: 'van' }).form).toBe('marzeelenvan')
    expect(grammar.buildNoun({ stem: 'pjør', article: 'neutral', postposition: 'keers' }).form).toBe('pjørlenkeers')
  })

  it('accepts a postposition with or without its hyphen', () => {
    expect(grammar.buildNoun({ stem: 'dir', postposition: '-kon' }).form).toBe('dirkon')
  })

  it('refuses a postposition the language does not have', () => {
    expect(() => grammar.buildNoun({ stem: 'dir', postposition: 'zzz' })).toThrow()
  })
})

describe('nounForms', () => {
  it('lists the forms a word page shows', () => {
    expect(grammar.nounForms('dir')).toEqual({
      indefinite: 'un dir',
      definite: { neutral: 'dirlen', near: 'dirlin', far: 'dirlan' },
      plural: 'diros',
      pluralDefinite: { neutral: 'dirosen', near: 'dirosin', far: 'dirosan' },
    })
  })
})

describe('needsLink', () => {
  it('follows the l-rule', () => {
    expect(grammar.needsLink('husa')).toBe(true)
    expect(grammar.needsLink('dir')).toBe(true)
    expect(grammar.needsLink('pjør')).toBe(true)
    expect(grammar.needsLink('nak')).toBe(false)
    expect(grammar.needsLink('diros')).toBe(false)
  })
})

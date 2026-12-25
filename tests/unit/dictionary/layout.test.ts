import { describe, expect, it } from 'vitest'
import type { LexiconEntry } from '../../../shared/lexicon/types.ts'
import { entryTokens, nestCompounds, wrapTokens } from '../../../shared/dictionary/layout.ts'
import type { Token } from '../../../shared/dictionary/layout.ts'

const entry = (nl: string, lhx: string, extra: Partial<LexiconEntry> = {}): LexiconEntry => ({ nl, lhx, pos: 'noun', kind: 'core', source: 'core', ...extra })

/** Real entries of the dictionary, as the merge gives them. */
const ENTRIES = [
  entry('fiets', 'fikleta', { gloss: 'tweewielig voertuig' }),
  entry('fietsband', 'fikletabanierta', { kind: 'compound', parts: ['fiets', 'band'], source: 'generated' }),
  entry('fietspad', 'fikletapadero', { kind: 'compound', parts: ['fiets', 'pad'], source: 'generated', gloss: 'pad voor fietsers' }),
  entry('fietsen', 'fietalen', { pos: 'verb', kind: 'braid', corners: ['south', 'north'], source: 'generated', gloss: 'op de fiets rijden' }),
  entry('band', 'banierta', { kind: 'braid', corners: ['north', 'south'], source: 'generated', gloss: 'om een wiel' }),
  entry('in', '-ken', { pos: 'postposition' }),
  entry('inademen', 'enresemen', { pos: 'verb', kind: 'compound', parts: ['in', 'ademen'], source: 'generated' }),
  entry('aai', 'suray', { kind: 'braid', corners: ['south', 'near'], source: 'generated' }),
  entry('aad', 'oado', { kind: 'accent', accent: 'south', source: 'generated' }),
  entry('aaibaar', 'akarisable', { pos: 'adj', kind: 'derived', parts: ['aaien', '-baar'], source: 'generated' }),
  entry('aartsabdij', 'arkiklosadia', { kind: 'compound', parts: ['aarts', 'abdij'], source: 'generated' }),
]

describe('nesting compounds', () => {
  const { mains, nested } = nestCompounds(ENTRIES)

  it('puts a compound under its first part when the headword starts with it', () => {
    expect(nested.get('fiets')!.map(sub => sub.nl)).toEqual(['fietsband', 'fietspad'])
    expect(mains.map(main => main.nl)).not.toContain('fietsband')
  })

  it('keeps a compound on its own when its first part is not a headword', () => {
    expect(mains.map(main => main.nl)).toContain('aartsabdij')
  })

  it('never nests under a postposition', () => {
    expect(nested.has('in')).toBe(false)
    expect(mains.map(main => main.nl)).toContain('inademen')
  })

  it('sorts the main entries by headword', () => {
    expect(mains.map(main => main.nl)).toEqual(['aad', 'aai', 'aaibaar', 'aartsabdij', 'band', 'fiets', 'fietsen', 'in', 'inademen'])
  })
})

describe('the tokens of an entry', () => {
  const { nested } = nestCompounds(ENTRIES)
  const text = (tokens: Token[]) => tokens.map(token => `${token.style}:${token.text}`).join(' ')
  const tokensOf = (nl: string) => entryTokens(ENTRIES.find(candidate => candidate.nl === nl)!, nested)

  it('gives headword, word class, Lhexian and gloss', () => {
    expect(text(tokensOf('fietsen'))).toBe('headword:fietsen pos:ww. lhx:fietalen text:op text:de text:fiets text:rijden')
  })

  it('lists the compounds behind a small square, shortened with a hyphen and a tilde', () => {
    expect(text(tokensOf('fiets'))).toBe(
      'headword:fiets pos:zn. lhx:fikleta text:tweewielig text:voertuig pos:▪ '
      + 'sub:-band lhx:~banierta sub:-pad lhx:~padero text:(pad text:voor text:fietsers)',
    )
  })

  it('shows how a word is built when it has no gloss', () => {
    expect(text(tokensOf('aai'))).toBe('headword:aai pos:zn. lhx:suray text:‹Z×D›')
    expect(text(tokensOf('aad'))).toBe('headword:aad pos:zn. lhx:oado text:‹Z›')
    expect(text(tokensOf('aaibaar'))).toBe('headword:aaibaar pos:bn. lhx:akarisable text:‹aaien -baar›')
    expect(text(tokensOf('aartsabdij'))).toBe('headword:aartsabdij pos:zn. lhx:arkiklosadia text:‹aarts+abdij›')
  })
})

describe('wrapping', () => {
  /** Every letter is one unit wide, and so is a space. */
  const measure = (_style: string, word: string) => word.length

  it('fills a line and indents what follows', () => {
    const tokens: Token[] = [{ style: 'headword', text: 'fiets' }, { style: 'pos', text: 'zn.' }, { style: 'lhx', text: 'fikleta' }, { style: 'text', text: 'voertuig' }]
    const lines = wrapTokens(tokens, measure, { width: 12, indent: 2 })
    expect(lines.map(line => line.map(run => `${run.x}:${run.text}`))).toEqual([
      ['0:fiets', '6:zn.'],
      ['0:fikleta'],
      ['0:voertuig'],
    ])
  })

  it('joins neighbours of the same style into one run', () => {
    const tokens: Token[] = [{ style: 'text', text: 'pad' }, { style: 'text', text: 'voor' }, { style: 'lhx', text: 'dir' }]
    expect(wrapTokens(tokens, measure, { width: 40, indent: 2 })).toEqual([[
      { style: 'text', text: 'pad voor', x: 0 },
      { style: 'lhx', text: 'dir', x: 9 },
    ]])
  })

  it('cuts a word that is longer than a line', () => {
    const lines = wrapTokens([{ style: 'headword', text: 'hottentottententententoonstelling' }], measure, { width: 12, indent: 2 })
    expect(lines.map(line => line[0]!.text).join('')).toBe('hottentottententententoonstelling')
    expect(lines[0]![0]!.text).toHaveLength(12)
    for (const line of lines.slice(1)) expect(line[0]!.text.length).toBeLessThanOrEqual(10)
  })
})

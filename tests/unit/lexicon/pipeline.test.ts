import { describe, expect, it } from 'vitest'
import { mergeLexicon } from '../../../scripts/lexicon/merge.ts'
import { buildShards, chunkLines, gzipSize } from '../../../scripts/lexicon/shards.ts'
import type { Sources } from '../../../scripts/lexicon/sources.ts'
import { sortEntryLines, validateSources } from '../../../scripts/lexicon/validate.ts'

const origin = { file: 'test.yaml', line: 1 }

/** A small set of sources; each test overrides what it needs. */
function sources(overrides: Partial<Sources> = {}): Sources {
  return {
    version: '1.0',
    lettersNotUsed: ['c', 'q', 'x'],
    core: [],
    regional: [],
    slangWords: [],
    expressions: {},
    dialogue: [],
    overrides: [],
    generated: [],
    phrasebook: [],
    examples: [],
    gloss: new Map(),
    lookup: new Map(),
    meanings: {},
    travel: [],
    ...overrides,
  }
}

describe('mergeLexicon', () => {
  it('lets core win over regional, overrides and generated words', () => {
    const { entries, issues } = mergeLexicon(sources({
      core: [{ nl: 'huis', lhx: 'husa', pos: 'noun', origin }],
      regional: [{ nl: ['huis', 'tuin'], lhx: 'hof', group: 'eten', pos: 'noun', origin }],
      overrides: [{ nl: 'tuin', lhx: 'tuno', pos: 'noun', origin }, { nl: 'boom', lhx: 'bomo', pos: 'noun', origin }],
      generated: [
        { nl: 'boom', lhx: 'bom', pos: 'noun', kind: 'braid', corners: ['north', 'south'], origin },
        { nl: 'huis', lhx: 'hus', pos: 'noun', kind: 'accent', accent: 'north', origin },
        { nl: 'zee', lhx: 'see', pos: 'noun', kind: 'accent', accent: 'north', origin },
      ],
    }))
    expect(issues).toEqual([])
    expect(entries.map(entry => [entry.nl, entry.lhx, entry.source])).toEqual([
      ['boom', 'bomo', 'override'],
      ['huis', 'husa', 'core'],
      ['tuin', 'hof', 'regional'],
      ['zee', 'see', 'generated'],
    ])
  })

  it('keeps the kind of the generated word an override corrects', () => {
    const { entries } = mergeLexicon(sources({
      overrides: [{ nl: 'boomhut', lhx: 'bomohut', pos: 'noun', origin }],
      generated: [{ nl: 'boomhut', lhx: 'bomhut', pos: 'noun', kind: 'compound', parts: ['boom', 'hut'], origin }],
    }))
    expect(entries[0]).toMatchObject({ kind: 'compound', parts: ['boom', 'hut'], source: 'override' })
  })

  it('joins definitions and lookup words on the headword', () => {
    const { entries } = mergeLexicon(sources({
      core: [{ nl: 'huis', lhx: 'husa', pos: 'noun', origin }],
      gloss: new Map([['huis', 'gebouw om in te wonen']]),
      lookup: new Map([['huis', { en: ['house'] }]]),
    }))
    expect(entries[0]).toMatchObject({ gloss: 'gebouw om in te wonen', tr: { en: ['house'] } })
  })

  it('lets a meaning written by hand take the place of what was matched automatically, per language', () => {
    const { entries } = mergeLexicon(sources({
      core: [{ nl: 'huis', lhx: 'husa', pos: 'noun', origin }],
      lookup: new Map([['huis', { en: ['domicile', 'house'], it: ['casa'] }]]),
      meanings: { en: { ...noMeanings, words: { huis: ['house', 'home'] } }, de: { ...noMeanings, file: 'de.yaml', words: { huis: ['Haus'] } } },
    }))
    expect(entries[0]!.tr).toEqual({ en: ['house', 'home'], it: ['casa'], de: ['Haus'] })
  })

  it('reports a headword that regional and slang both define', () => {
    const { issues } = mergeLexicon(sources({
      regional: [{ nl: ['kip'], lhx: 'kieke', group: 'eten', pos: 'noun', origin }],
      slangWords: [{ nl: ['kip'], lhx: 'kiko', pos: 'noun', origin }],
    }))
    expect(issues.map(issue => issue.rule)).toEqual(['duplicate-headword'])
  })
})

/** A file of meanings with nothing in it. */
const noMeanings = { file: 'en.yaml', words: {}, groups: {}, phrases: {} }

describe('validateSources', () => {
  const rulesOf = (input: Partial<Sources>, level = 'error') =>
    validateSources(sources(input)).issues.filter(issue => issue.level === level).map(issue => issue.rule)

  it('accepts correct entries', () => {
    expect(rulesOf({ core: [{ nl: 'glas', lhx: 'badjor', pos: 'noun', origin }, { nl: 'huis', lhx: 'husa', pos: 'noun', origin }] })).toEqual([])
  })

  it('reports spelling mistakes in hand-made words', () => {
    expect(rulesOf({ core: [{ nl: 'taxi', lhx: 'taxi', pos: 'noun', origin }] })).toEqual(['letters-not-used'])
  })

  it('downgrades a known issue to a note', () => {
    const result = validateSources(
      sources({ core: [{ nl: 'heer', lhx: 'sinjor', pos: 'noun', origin }] }),
      [{ file: 'test.yaml', rule: 'j-not-after-l-n-p', lhx: 'sinjor' }],
    )
    expect(result.issues.map(issue => issue.level)).toEqual(['note'])
  })

  it('reports a closing question mark in a phrase', () => {
    expect(rulesOf({ phrasebook: [{ group: 'x', phrases: [{ nl: 'Hoe gaat het?', lhx: '¿Kwomo stas?', pron_nl: 'x', origin }] }] })).toEqual(['no-closing-mark', 'opening-mark-needs-full-stop'])
  })

  it('reports duplicates, wrong order and overrides without a target', () => {
    expect(rulesOf({ core: [{ nl: 'huis', lhx: 'husa', pos: 'noun', origin }, { nl: 'huis', lhx: 'husa', pos: 'noun', origin }] })).toEqual(['duplicate-headword'])
    expect(rulesOf({ core: [{ nl: 'huis', lhx: 'husa', pos: 'noun', origin }, { nl: 'glas', lhx: 'badjor', pos: 'noun', origin }] })).toEqual(['order'])
    expect(rulesOf({ overrides: [{ nl: 'nieuw', lhx: 'nuvo', pos: 'adj', origin }] })).toEqual(['override-target'])
  })

  it('warns when a hand-made form already stands for another word', () => {
    expect(rulesOf({
      core: [{ nl: 'alleen', lhx: 'solo', pos: 'adv', origin }],
      generated: [{ nl: 'solo', lhx: 'solo', pos: 'noun', kind: 'accent', accent: 'south', origin }],
    }, 'warning')).toEqual(['shared-form'])
  })

  it('counts spelling mistakes in generated words without failing', () => {
    const result = validateSources(sources({ generated: [{ nl: 'eirond', lhx: 'eyrond', pos: 'adj', kind: 'accent', accent: 'near', origin }] }))
    expect(result.issues).toEqual([])
    expect(result.generatedSpelling).toEqual({ 'ei-before-r': 1 })
  })

  it('wants every file of meanings to cover the basics: the hand-made words, the words for on the way and the phrasebook', () => {
    const basics = {
      core: [{ nl: 'huis', lhx: 'husa', pos: 'noun' as const, origin }],
      regional: [{ nl: ['tuin', 'hof'], lhx: 'hof', group: 'eten' as const, pos: 'noun' as const, origin }],
      generated: [{ nl: 'station', lhx: 'estasion', pos: 'noun' as const, kind: 'braid' as const, origin }],
      travel: [{ theme: 'way' as const, words: ['station'], origin }],
      phrasebook: [{ group: 'Begroeten', phrases: [{ nl: 'Hallo!', lhx: '¡Hallo.', pron_nl: 'hoi', origin }] }],
    }
    const complete = { ...noMeanings, words: { huis: ['house'], tuin: ['garden'], hof: ['garden'], station: ['station'] }, groups: { Begroeten: 'Greetings' }, phrases: { '¡Hallo.': 'Hello!' } }
    expect(rulesOf({ ...basics, meanings: { en: complete } })).toEqual([])
    expect(rulesOf({ ...basics, meanings: { en: noMeanings } })).toEqual(Array.from({ length: 6 }, () => 'basics-not-covered'))
  })

  it('reports a meaning for something the language does not have', () => {
    expect(rulesOf({ meanings: { en: { ...noMeanings, words: { spook: ['ghost'] } } } })).toEqual(['unknown-headword'])
    expect(rulesOf({ meanings: { en: { ...noMeanings, groups: { Spoken: 'Ghosts' }, phrases: { '¡Bu.': 'Boo!' }, literal: { '¡Bu.': 'boo' } } } })).toEqual(['unknown-phrase', 'unknown-phrase', 'unknown-phrase'])
    expect(rulesOf({
      core: [{ nl: 'huis', lhx: 'husa', pos: 'noun', origin }],
      meanings: { en: { ...noMeanings, words: { huis: ['house', 'house'] } } },
    })).toEqual(['duplicate-meaning'])
  })

  it('wants the words for on the way to be headwords, each named once', () => {
    expect(rulesOf({
      core: [{ nl: 'trein', lhx: 'tren', pos: 'noun', origin }],
      travel: [{ theme: 'way', words: ['trein', 'zeppelin'], origin }, { theme: 'stay', words: ['trein'], origin }],
    })).toEqual(['unknown-headword', 'duplicate-headword'])
  })

  it('reports third-party material for unknown headwords', () => {
    expect(rulesOf({ gloss: new Map([['spook', 'geest']]) })).toEqual(['unknown-headword'])
  })
})

describe('sortEntryLines', () => {
  it('sorts the entries and keeps the comments on top', () => {
    const text = '# header\n- {nl: huis, lhx: husa, pos: noun}\n- {nl: \'café\', lhx: kafe, pos: noun}\n- {nl: cafe, lhx: kafe, pos: noun}\n'
    expect(sortEntryLines(text)).toBe('# header\n- {nl: cafe, lhx: kafe, pos: noun}\n- {nl: \'café\', lhx: kafe, pos: noun}\n- {nl: huis, lhx: husa, pos: noun}\n')
  })

  it('leaves a sorted file unchanged', () => {
    const text = '# header\n- {nl: aan, lhx: -til, pos: postposition}\n- {nl: acht, lhx: okto, pos: numeral}\n'
    expect(sortEntryLines(text)).toBe(text)
  })
})

describe('buildShards', () => {
  const items = Array.from({ length: 4000 }, (_, index) => ({ key: `key${String(index).padStart(5, '0')}`, value: [`word ${index}`, Math.random().toString(36).repeat(4)] }))

  it('keeps every shard below the limit and every item in order', () => {
    const shards = buildShards(items, 20_000)
    expect(shards.length).toBeGreaterThan(1)
    expect(shards.every(shard => shard.gzipBytes <= 20_000)).toBe(true)
    expect(shards.flatMap(shard => shard.values)).toEqual(items.map(item => item.value))
    expect(shards[0]!.first).toBe('key00000')
    expect(shards[shards.length - 1]!.last).toBe('key03999')
  })

  it('never splits one key over two shards', () => {
    const sameKey = Array.from({ length: 50 }, (_, index) => ({ key: 'same', value: Math.random().toString(36).repeat(30) + index }))
    expect(buildShards(sameKey, 500)).toHaveLength(1)
  })
})

describe('chunkLines', () => {
  it('cuts text into chunks below the limit without losing a line', () => {
    const lines = Array.from({ length: 5000 }, () => Math.random().toString(36))
    const chunks = chunkLines(lines, 10_000)
    expect(chunks.every(chunk => gzipSize(chunk) <= 10_000)).toBe(true)
    expect(chunks.join('\n').split('\n')).toEqual(lines)
  })
})

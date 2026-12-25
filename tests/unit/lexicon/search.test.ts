import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { wordOfTheDay } from '../../../shared/lexicon/daily.ts'
import { allowedMistakes, createLexicon, shardForKey, shardsForPrefix, withinDistance } from '../../../shared/lexicon/search.ts'
import type { Lexicon } from '../../../shared/lexicon/search.ts'
import { TRAVEL_THEMES } from '../../../shared/lexicon/types.ts'
import type { ShardInfo } from '../../../shared/lexicon/types.ts'

describe('withinDistance', () => {
  it('accepts one missing, extra or wrong letter', () => {
    expect(withinDistance('aardapel', 'aardappel', 1)).toBe(true)
    expect(withinDistance('aardappell', 'aardappel', 1)).toBe(true)
    expect(withinDistance('aardoppel', 'aardappel', 1)).toBe(true)
  })

  it('counts two swapped neighbours as one mistake', () => {
    expect(withinDistance('aadrappel', 'aardappel', 1)).toBe(true)
  })

  it('rejects words that are further apart', () => {
    expect(withinDistance('appel', 'aardappel', 2)).toBe(false)
    expect(withinDistance('aardbei', 'aardappel', 2)).toBe(false)
  })
})

describe('allowedMistakes', () => {
  it('allows no mistakes in short words and up to two in long ones', () => {
    expect(allowedMistakes(3)).toBe(0)
    expect(allowedMistakes(5)).toBe(1)
    expect(allowedMistakes(9)).toBe(2)
  })
})

describe('shard ranges', () => {
  const shards: ShardInfo[] = [
    { file: 'a', first: 'aa', last: 'bakker', count: 1 },
    { file: 'b', first: 'bal', last: 'bos', count: 1 },
    { file: 'c', first: 'bot', last: 'dak', count: 1 },
  ]

  it('finds the shard that holds a key', () => {
    expect(shardForKey(shards, 'bank')?.file).toBe('b')
    expect(shardForKey(shards, 'zee')).toBeUndefined()
  })

  it('finds every shard a prefix can reach', () => {
    expect(shardsForPrefix(shards, 'b').map(shard => shard.file)).toEqual(['a', 'b', 'c'])
    expect(shardsForPrefix(shards, 'bo').map(shard => shard.file)).toEqual(['b', 'c'])
    expect(shardsForPrefix(shards, 'c').map(shard => shard.file)).toEqual(['c'])
  })
})

// The remaining tests run against the real dictionary, built once into a temporary directory.
describe('the built lexicon', () => {
  let lexicon: Lexicon
  let directory: string

  beforeAll(() => {
    directory = mkdtempSync(join(tmpdir(), 'lexicon-'))
    execFileSync('node', ['scripts/build-lexicon.ts', '--force', '--out', directory], { stdio: 'ignore' })
    lexicon = createLexicon(async (file) => {
      const text = readFileSync(join(directory, file), 'utf8')
      return file.endsWith('.json') ? JSON.parse(text) : text
    })
  }, 120_000)

  it('counts a quarter of a million headwords', async () => {
    const index = await lexicon.index()
    // Hand-made words are added over time, so these are floors, not exact numbers.
    expect(index.stats.entries).toBeGreaterThanOrEqual(250_000)
    expect(index.stats.sources.core).toBeGreaterThanOrEqual(480)
    expect(Object.keys(index.stats.covered)).toEqual(['de', 'en', 'es', 'fr', 'it', 'pt', 'sv'])
  })

  it('finds every headword of every shard boundary by exact lookup', async () => {
    const index = await lexicon.index()
    for (const shard of index.shards.nl) {
      const values = JSON.parse(readFileSync(join(directory, shard.file), 'utf8')) as [string, string][]
      for (const [nl, lhx] of [values[0]!, values[values.length - 1]!]) {
        expect((await lexicon.entry(nl))?.lhx, nl).toBe(lhx)
      }
    }
  })

  it('returns a hand-made word with its details', async () => {
    expect(await lexicon.entry('aardappel')).toMatchObject({ lhx: 'errepel', pos: 'noun', kind: 'core', source: 'core' })
    expect(await lexicon.entry('aardbei')).toMatchObject({ lhx: 'eirbizzem', source: 'regional', group: 'eten' })
    expect(await lexicon.entry('this-is-no-word')).toBeUndefined()
  })

  it('keeps headwords apart that share a search key', async () => {
    expect((await lexicon.entriesByKey('cafe')).map(entry => entry.nl)).toEqual(['cafe', 'café'])
  })

  it('puts the exact match first when searching in Dutch', async () => {
    const { hits } = await lexicon.search('aardappel', { language: 'nl' })
    expect(hits[0]).toMatchObject({ nl: 'aardappel', lhx: 'errepel', match: 'exact', via: 'nl' })
    expect(hits.slice(1).every(hit => hit.match === 'prefix')).toBe(true)
  })

  it('searches Lhexian at the same time', async () => {
    const { hits } = await lexicon.search('errepel', { language: 'nl' })
    expect(hits[0]).toMatchObject({ nl: 'aardappel', lhx: 'errepel', match: 'exact', via: 'lhx' })
  })

  it('finds pjør when the visitor types a plain o or eu', async () => {
    for (const query of ['pjor', 'pjeur', 'pjør']) {
      const { hits } = await lexicon.search(query, { language: 'nl' })
      expect(hits[0], query).toMatchObject({ lhx: 'pjør', match: 'exact' })
    }
  })

  it('ignores accents and capitals in the query', async () => {
    const { hits } = await lexicon.search('CAFÉ', { language: 'nl' })
    expect(hits.filter(hit => hit.match === 'exact').map(hit => hit.nl).sort()).toEqual(['cafe', 'café'])
  })

  it('searches a lookup language', async () => {
    const { hits } = await lexicon.search('caress', { language: 'en' })
    expect(hits.some(hit => hit.nl === 'aaien' && hit.via === 'en' && hit.match === 'exact')).toBe(true)
  })

  it('offers a deep search only when the quick one found too little', async () => {
    expect((await lexicon.search('huis', { language: 'nl' })).canGoDeeper).toBe(false)
    expect((await lexicon.search('aardapel', { language: 'nl' })).canGoDeeper).toBe(true)
  })

  it('forgives a typing mistake in a deep search', async () => {
    const { hits } = await lexicon.search('aardapel', { language: 'nl', deep: true })
    expect(hits.some(hit => hit.nl === 'aardappel' && hit.match === 'approximate')).toBe(true)
  })

  it('finds words that contain the query in a deep search', async () => {
    const { hits } = await lexicon.search('errepe', { language: 'nl', deep: true, limit: 50 })
    expect(hits.some(hit => hit.match === 'contains' || hit.match === 'prefix')).toBe(true)
    const kinds = hits.map(hit => hit.match)
    expect(kinds).toEqual([...kinds].sort((a, b) => ['exact', 'prefix', 'contains', 'approximate'].indexOf(a) - ['exact', 'prefix', 'contains', 'approximate'].indexOf(b)))
  })

  it('lists the words built with a word', async () => {
    const uses = await lexicon.uses('aardappel')
    expect(uses.total).toBeGreaterThan(10)
    expect(uses.words.length).toBeGreaterThan(10)
    expect(uses.words.every(word => word.nl.includes('aardappel'))).toBe(true)
  })

  it('offers the hand-made words, without slang', async () => {
    const featured = await lexicon.featured()
    const { core } = (await lexicon.index()).stats.sources
    expect(featured.length).toBe(core + 118)
    expect(featured.some(entry => entry.source === 'slang')).toBe(false)
  })

  it('gives the word of the day from a small list of its own', async () => {
    const date = new Date(2027, 0, 12)
    const word = await lexicon.daily(date)
    const expected = wordOfTheDay(await lexicon.featured(), date)!
    expect(word).toMatchObject({ nl: expected.nl, lhx: expected.lhx, pos: expected.pos })
    // The card says what the word means without loading the dictionary: its usual meaning travels with it.
    expect(word!.tr.en).toBe(expected.tr!.en![0])
    expect(Object.keys(word!.tr)).toEqual(['de', 'en', 'es', 'fr'])
    const file = (await lexicon.index()).daily
    expect(file).toMatch(/^daily\.[0-9a-f]+\.json$/)
  })

  it('finds the basics in every language that has their meanings, the most basic words included', async () => {
    for (const [language, query, headword] of [['en', 'yes', 'ja'], ['de', 'wo', 'waar'], ['es', 'hola', 'hallo'], ['fr', 'merci', 'bedankt']] as const) {
      const { hits } = await lexicon.search(query, { language })
      expect(hits.some(hit => hit.nl === headword && hit.via === language && hit.match === 'exact'), `${language}: ${query}`).toBe(true)
    }
  })

  it('gives the words for on the way theme by theme, each with a meaning in every one of those languages', async () => {
    const themes = await lexicon.travel()
    expect(themes.map(theme => theme.theme)).toEqual([...TRAVEL_THEMES])
    for (const word of themes.flatMap(theme => theme.words)) {
      for (const language of ['de', 'en', 'es', 'fr'] as const) expect(word.tr?.[language]?.length, `${word.nl} in ${language}`).toBeGreaterThan(0)
    }
    expect(themes.find(theme => theme.theme === 'way')!.words.map(word => word.nl)).toContain('station')
  })

  it('answers a search quickly once the shards are loaded', async () => {
    await lexicon.search('water', { language: 'nl' })
    const started = performance.now()
    await lexicon.search('water', { language: 'nl' })
    expect(performance.now() - started).toBeLessThan(1000)
  })
})

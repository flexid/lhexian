/**
 * Lookup and search over the lexicon shards. This module is pure: it gets a function that loads a file from
 * `/_lexicon/` and knows nothing about the browser or the server, so the same code runs on the site,
 * during static generation and in the tests.
 */
import { unpackEntry } from './codec.ts'
import { dailyIndex } from './daily.ts'
import { lhxKeys, normalizeKey } from './keys.ts'
import { PARTS_OF_SPEECH } from './types.ts'
import type {
  Direction,
  LexiconEntry,
  LexiconIndex,
  LookupLanguage,
  PackedDaily,
  PackedEntry,
  PackedLookup,
  PackedReverse,
  PackedTravel,
  PackedUses,
  PartOfSpeech,
  SearchLanguage,
  ShardInfo,
  TravelTheme,
} from './types.ts'

/** Loads a file from the lexicon directory: parsed JSON for `.json`, text for `.txt`. */
export type FileLoader = (file: string) => Promise<unknown>

/** How a hit matched the query, best first. */
export const MATCH_KINDS = ['exact', 'prefix', 'contains', 'approximate'] as const
export type MatchKind = typeof MATCH_KINDS[number]

export interface SearchHit {
  /** Dutch headword: the identity of the entry and the address of its page. */
  nl: string
  lhx: string
  /** Word class, when the shard that produced the hit knows it. */
  pos?: PartOfSpeech
  match: MatchKind
  /** The language in which the query matched: Lhexian or the visitor's language. */
  via: 'lhx' | SearchLanguage
  /** The word that matched; for a lookup language this is the foreign word. */
  matched: string
}

export interface SearchOptions {
  /** The visitor's language. Lhexian is always searched as well. */
  language: SearchLanguage
  /** Maximum number of hits. */
  limit?: number
  /**
   * Also look for words that contain the query or nearly match it. This loads more data,
   * so the interface asks for it only when the quick search found too little.
   */
  deep?: boolean
}

export interface SearchResult {
  hits: SearchHit[]
  /** True when a deep search could still add hits. */
  canGoDeeper: boolean
}

/** The word of the day, with what its card shows. */
export interface DailyWord {
  nl: string
  lhx: string
  pos: PartOfSpeech
  /** Its usual meaning in the languages that have one. */
  tr: Partial<Record<LookupLanguage, string>>
}

/** Words built with a part, as stored in the lexicon. */
export interface Uses {
  /** Total number of words built with the part. */
  total: number
  /** The first of them (the build stores a limited number). */
  words: { nl: string, lhx: string }[]
}

/** Queries shorter than this are not searched deeply: they would match half the dictionary. */
const MIN_DEEP_LENGTH = 3

/**
 * True when the edit distance between `a` and `b` is at most `max`. Swapping two neighbouring letters
 * counts as one edit, since that is the commonest typing mistake.
 */
export function withinDistance(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false
  if (a === b) return true
  let twoBack: number[] = []
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    let rowMinimum = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let value = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, twoBack[j - 2]! + 1)
      current.push(value)
      if (value < rowMinimum) rowMinimum = value
    }
    if (rowMinimum > max) return false
    twoBack = previous
    previous = current
  }
  return previous[b.length]! <= max
}

/** How many typing mistakes a query of this length may contain. */
export function allowedMistakes(length: number): number {
  if (length < 4) return 0
  return length < 8 ? 1 : 2
}

/** The shards whose key range can hold keys that start with `prefix`. */
export function shardsForPrefix(shards: readonly ShardInfo[], prefix: string): ShardInfo[] {
  // A shard is relevant unless it ends before the prefix or starts after everything the prefix can produce.
  return shards.filter(shard => !(shard.last < prefix && !shard.last.startsWith(prefix)) && !(shard.first > prefix && !shard.first.startsWith(prefix)))
}

/** The shard that holds `key`, if any. */
export function shardForKey(shards: readonly ShardInfo[], key: string): ShardInfo | undefined {
  return shards.find(shard => shard.first <= key && key <= shard.last)
}

/** The pairs file as searchable text: one normalised line per headword, addressable by line number. */
interface PairChunk {
  /** Original lines: `headword<TAB>Lhexian word<TAB>pos index`. */
  lines: string[]
  /** Search keys of the headwords, in the same order. */
  nlKeys: string[]
  /** Search keys of the Lhexian words, in the same order. */
  lhxKeys: string[]
}

/** Lookup tables per shard, built the first time a shard is asked for an exact word. */
const tables = new WeakMap<object, Map<string, unknown>>()

/** Finds the value whose first element is exactly `word`, through a table that is built once per shard. */
function findByWord<T extends [string, ...unknown[]]>(values: T[], word: string): T | undefined {
  let table = tables.get(values) as Map<string, T> | undefined
  if (!table) {
    table = new Map(values.map(value => [value[0], value]))
    tables.set(values, table)
  }
  return table.get(word)
}

export function createLexicon(load: FileLoader) {
  let indexPromise: Promise<LexiconIndex> | undefined
  let pairsPromise: Promise<PairChunk[]> | undefined

  /** The index: version, shard ranges and statistics. */
  function index(): Promise<LexiconIndex> {
    indexPromise ??= load('index.json') as Promise<LexiconIndex>
    return indexPromise
  }

  async function shardValues<T>(shard: ShardInfo): Promise<T[]> {
    return await load(shard.file) as T[]
  }

  /** The entry of a Dutch headword, written exactly as given. */
  async function entry(nl: string): Promise<LexiconEntry | undefined> {
    const shard = shardForKey((await index()).shards.nl, normalizeKey(nl))
    if (!shard) return undefined
    const packed = findByWord(await shardValues<PackedEntry>(shard), nl)
    return packed ? unpackEntry(packed) : undefined
  }

  /** All entries whose headword has the same search key (`cafe` and `café`). */
  async function entriesByKey(text: string): Promise<LexiconEntry[]> {
    const key = normalizeKey(text)
    const shard = shardForKey((await index()).shards.nl, key)
    if (!shard) return []
    return (await shardValues<PackedEntry>(shard)).filter(candidate => normalizeKey(candidate[0]) === key).map(unpackEntry)
  }

  /** The Dutch headwords a Lhexian word translates. */
  async function headwordsOf(lhx: string): Promise<{ nl: string, pos: PartOfSpeech }[]> {
    const shard = shardForKey((await index()).shards.lhx, normalizeKey(lhx))
    if (!shard) return []
    const found = findByWord(await shardValues<PackedReverse>(shard), lhx)
    return (found?.[1] ?? []).map(([nl, posIndex]) => ({ nl, pos: PARTS_OF_SPEECH[posIndex]! }))
  }

  /** The words built with a headword or suffix. */
  async function uses(part: string): Promise<Uses> {
    const shard = shardForKey((await index()).shards.uses, normalizeKey(part))
    if (!shard) return { total: 0, words: [] }
    const found = findByWord(await shardValues<PackedUses>(shard), part)
    return found ? { total: found[1], words: found[2].map(([nl, lhx]) => ({ nl, lhx })) } : { total: 0, words: [] }
  }

  /** The hand-made core and regional words. */
  async function featured(): Promise<LexiconEntry[]> {
    return (await load((await index()).featured) as PackedEntry[]).map(unpackEntry)
  }

  /** The words for on the way, theme by theme. One small file. */
  async function travel(): Promise<{ theme: TravelTheme, words: LexiconEntry[] }[]> {
    return (await load((await index()).travel) as PackedTravel[]).map(([theme, words]) => ({ theme, words: words.map(unpackEntry) }))
  }

  /** The word of the day where the visitor is. It costs one small file, not the dictionary. */
  async function daily(date: Date): Promise<DailyWord | undefined> {
    const words = await load((await index()).daily) as PackedDaily[]
    if (words.length === 0) return undefined
    const [nl, lhx, posIndex, tr] = words[dailyIndex(words.length, date)]!
    return { nl, lhx, pos: PARTS_OF_SPEECH[posIndex]!, tr }
  }

  /** Hits of one direction among the values of the given shards, for keys that satisfy `test`. */
  async function scan(direction: Direction, shards: ShardInfo[], test: (key: string) => MatchKind | undefined): Promise<SearchHit[]> {
    const hits: SearchHit[] = []
    for (const shard of shards) {
      if (direction === 'nl') {
        for (const [nl, lhx, posIndex] of await shardValues<PackedEntry>(shard)) {
          const match = test(normalizeKey(nl))
          if (match) hits.push({ nl, lhx, pos: PARTS_OF_SPEECH[posIndex], match, via: 'nl', matched: nl })
        }
      }
      else if (direction === 'lhx') {
        for (const [lhx, headwords] of await shardValues<PackedReverse>(shard)) {
          const match = lhxKeys(lhx).map(test).find(Boolean)
          if (match) for (const [nl, posIndex] of headwords) hits.push({ nl, lhx, pos: PARTS_OF_SPEECH[posIndex], match, via: 'lhx', matched: lhx })
        }
      }
      else if (direction !== 'uses') {
        for (const [word, pairs] of await shardValues<PackedLookup>(shard)) {
          const match = test(normalizeKey(word))
          if (match) for (const [nl, lhx] of pairs) hits.push({ nl, lhx, match, via: direction, matched: word })
        }
      }
    }
    return hits
  }

  /** Loads every headword with its Lhexian word; used for "contains" and approximate search only. */
  function pairs(): Promise<PairChunk[]> {
    pairsPromise ??= index().then(lexiconIndex => Promise.all(lexiconIndex.pairs.map(async (file) => {
      const lines = (await load(file) as string).split('\n')
      const nlKeys: string[] = []
      const lhxKeyList: string[] = []
      for (const line of lines) {
        const [nl = '', lhx = ''] = line.split('\t')
        nlKeys.push(normalizeKey(nl))
        lhxKeyList.push(normalizeKey(lhx))
      }
      return { lines, nlKeys, lhxKeys: lhxKeyList }
    })))
    return pairsPromise
  }

  /**
   * Searches Lhexian and the visitor's language at the same time.
   * Order of the hits: exact, starts with, contains, approximate; within a class the shortest match first.
   */
  async function search(query: string, options: SearchOptions): Promise<SearchResult> {
    const key = normalizeKey(query)
    const limit = options.limit ?? 20
    if (key === '') return { hits: [], canGoDeeper: false }

    const lexiconIndex = await index()
    const directions: Direction[] = ['lhx', options.language]
    const quick = (candidate: string): MatchKind | undefined => (candidate === key ? 'exact' : candidate.startsWith(key) ? 'prefix' : undefined)

    let hits: SearchHit[] = []
    for (const direction of directions) {
      const shards = lexiconIndex.shards[direction]
      // The exact match and the first shard of the prefix range are enough to fill a result list.
      const exactShard = shardForKey(shards, key)
      const prefixShards = shardsForPrefix(shards, key).slice(0, 2)
      const wanted = [...new Set([...(exactShard ? [exactShard] : []), ...prefixShards])]
      hits.push(...await scan(direction, wanted, quick))
    }
    // A word with ø is also indexed under a plain o; that alias may live in another shard than the query's range.
    hits = rank(dedupe(hits), limit)

    const deepIsUseful = key.length >= MIN_DEEP_LENGTH && hits.length < limit
    if (!options.deep || !deepIsUseful) return { hits, canGoDeeper: deepIsUseful }

    const mistakes = allowedMistakes(key.length)
    const deepTest = (candidate: string): MatchKind | undefined => {
      if (candidate === key) return 'exact'
      if (candidate.startsWith(key)) return 'prefix'
      if (candidate.includes(key)) return 'contains'
      if (mistakes > 0 && withinDistance(candidate, key, mistakes)) return 'approximate'
      return undefined
    }

    const deepHits: SearchHit[] = [...hits]
    // Dutch and Lhexian come from the pairs list, which holds both in one place.
    for (const chunk of await pairs()) {
      for (let line = 0; line < chunk.lines.length; line++) {
        const nlMatch = options.language === 'nl' ? deepTest(chunk.nlKeys[line]!) : undefined
        const lhxMatch = deepTest(chunk.lhxKeys[line]!)
        if (!nlMatch && !lhxMatch) continue
        const [nl = '', lhx = '', posIndex = ''] = chunk.lines[line]!.split('\t')
        const pos = PARTS_OF_SPEECH[Number(posIndex)]
        if (nlMatch) deepHits.push({ nl, lhx, pos, match: nlMatch, via: 'nl', matched: nl })
        if (lhxMatch) deepHits.push({ nl, lhx, pos, match: lhxMatch, via: 'lhx', matched: lhx })
      }
    }
    // Another lookup language has no pairs list: scan its shards, which are few.
    if (options.language !== 'nl') deepHits.push(...await scan(options.language, lexiconIndex.shards[options.language], deepTest))

    return { hits: rank(dedupe(deepHits), limit), canGoDeeper: false }
  }

  return { index, entry, entriesByKey, headwordsOf, uses, featured, travel, daily, search }
}

export type Lexicon = ReturnType<typeof createLexicon>

/** Keeps the best hit per entry and direction. */
function dedupe(hits: SearchHit[]): SearchHit[] {
  const best = new Map<string, SearchHit>()
  for (const hit of hits) {
    const id = `${hit.nl}\t${hit.lhx}`
    const existing = best.get(id)
    if (!existing || MATCH_KINDS.indexOf(hit.match) < MATCH_KINDS.indexOf(existing.match)) best.set(id, hit)
  }
  return [...best.values()]
}

/** Sorts hits by match class, then by the length of the matched word, then alphabetically. */
function rank(hits: SearchHit[], limit: number): SearchHit[] {
  return hits
    .sort((a, b) =>
      MATCH_KINDS.indexOf(a.match) - MATCH_KINDS.indexOf(b.match)
      || a.matched.length - b.matched.length
      || (a.matched < b.matched ? -1 : a.matched > b.matched ? 1 : 0)
      || (a.nl < b.nl ? -1 : a.nl > b.nl ? 1 : 0))
    .slice(0, limit)
}

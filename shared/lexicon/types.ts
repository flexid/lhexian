/**
 * The data model of the lexicon: the entries as contributors write them, the merged entry the site shows,
 * and the files the build writes to `public/_lexicon/`.
 */

/** Word classes. The order is part of the shard format: entries store the index. */
export const PARTS_OF_SPEECH = [
  'noun',
  'verb',
  'adj',
  'adv',
  'pronoun',
  'numeral',
  'postposition',
  'conjunction',
  'interjection',
  'article',
] as const
export type PartOfSpeech = typeof PARTS_OF_SPEECH[number]

/** How a word is built. The order is part of the shard format. */
export const KINDS = ['core', 'braid', 'accent', 'suffix', 'derived', 'compound'] as const
export type Kind = typeof KINDS[number]

/** The three corners a word can draw on. In the interface they show as the badges N, Z and D. */
export const CORNERS = ['north', 'south', 'near'] as const
export type Corner = typeof CORNERS[number]

/** Which file an entry comes from. The order is part of the shard format. */
export const SOURCES = ['core', 'regional', 'slang', 'override', 'generated'] as const
export type Source = typeof SOURCES[number]

/** Groups of the regional words. */
export const REGIONAL_GROUPS = ['eten', 'mensen', 'dingen', 'doen', 'hoe', 'klein'] as const
export type RegionalGroup = typeof REGIONAL_GROUPS[number]

/** The themes of the words for on the way, in the order the phrasebook shows them. */
export const TRAVEL_THEMES = ['talk', 'questions', 'doing', 'way', 'stay', 'table', 'money', 'help', 'time', 'numbers', 'how'] as const
export type TravelTheme = typeof TRAVEL_THEMES[number]

/** Languages with lookup words, next to Dutch. Sorted alphabetically by code. */
export const LOOKUP_LANGUAGES = ['de', 'en', 'es', 'fr', 'it', 'pt', 'sv'] as const
export type LookupLanguage = typeof LOOKUP_LANGUAGES[number]

/** Every language a visitor can search in: Dutch covers all headwords, the others a part. */
export const SEARCH_LANGUAGES = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pt', 'sv'] as const
export type SearchLanguage = typeof SEARCH_LANGUAGES[number]

/** A merged dictionary entry: one Dutch headword and everything known about its Lhexian word. */
export interface LexiconEntry {
  /** Dutch headword. */
  nl: string
  /** Lhexian word. A leading hyphen marks a postposition that is glued behind the noun. */
  lhx: string
  pos: PartOfSpeech
  kind: Kind
  source: Source
  /** The headwords (or suffixes, written with a leading hyphen) this word is built from. */
  parts?: string[]
  /** For a braided word: the corner of its beginning and the corner of its end. */
  corners?: [Corner, Corner]
  /** For a word with a single source form: the corner whose sound it took. */
  accent?: Corner
  /** Note in Dutch, written by hand. */
  note?: string
  /** Group of a regional word. */
  group?: RegionalGroup
  /** Path of a recording below `public/audio/`, when one exists. */
  audio?: string
  /** Short Dutch definition. Third-party material (CC BY-SA 4.0). */
  gloss?: string
  /**
   * Lookup words per language. Written by hand for the basics (`language/meanings/`); for every other word
   * third-party material that was matched automatically.
   */
  tr?: Partial<Record<LookupLanguage, string[]>>
}

/**
 * An entry as stored in a shard: a compact tuple.
 * [nl, lhx, pos index, kind index, source index, extras]
 */
export type PackedEntry = [string, string, number, number, number, PackedExtras?]

/** Optional fields of a packed entry, under one-letter names. */
export interface PackedExtras {
  /** parts */
  p?: string[]
  /** corners, as two letters out of N, S, D (north, south, near) */
  c?: string
  /** accent, as one letter out of N, S, D */
  a?: string
  /** note */
  n?: string
  /** regional group */
  r?: RegionalGroup
  /** audio */
  u?: string
  /** gloss */
  g?: string
  /** lookup words */
  t?: Partial<Record<LookupLanguage, string[]>>
}

/** A word of the day as stored in its file: headword, Lhexian word, pos index, its usual meaning per language. */
export type PackedDaily = [string, string, number, Partial<Record<LookupLanguage, string>>]

/** The words for on the way as stored in their file: a theme and its words. */
export type PackedTravel = [TravelTheme, PackedEntry[]]

/** Shard of the reverse direction: Lhexian word → the headwords it translates, each with its word class index. */
export type PackedReverse = [string, [string, number][]]

/** Shard of a lookup language: foreign word → [headword, Lhexian word] pairs. */
export type PackedLookup = [string, [string, string][]]

/** Shard of the word-building direction: part → total number of words built with it, and the first of them. */
export type PackedUses = [string, number, [string, string][]]

/** The directions a shard set can have. */
export type Direction = 'nl' | 'lhx' | 'uses' | LookupLanguage

/** One shard: a contiguous range of keys. */
export interface ShardInfo {
  /** File name inside `/_lexicon/`. Contains a content hash, so it can be cached forever. */
  file: string
  /** First and last key in the shard. */
  first: string
  last: string
  /** Number of keys in the shard. */
  count: number
}

/** `/_lexicon/index.json`: the only file that is not content-addressed. */
export interface LexiconIndex {
  /** Version of the language, from `language/VERSION`. */
  version: string
  /** Hash of all inputs; changes whenever any source file changes. */
  hash: string
  /** Shards per direction, sorted by key. */
  shards: Record<Direction, ShardInfo[]>
  /**
   * Plain-text lists of `headword<TAB>Lhexian word<TAB>pos index`, sorted by headword key.
   * Used for "contains" and approximate search, which cannot be answered from a key range.
   */
  pairs: string[]
  /** File with the hand-made core and regional words, as packed entries. */
  featured: string
  /** File with the words one of which is the word of the day, as `PackedDaily`. */
  daily: string
  /** File with the words for on the way, theme by theme, as packed entries. */
  travel: string
  /** Counts shown in the interface. */
  stats: LexiconStats
}

export interface LexiconStats {
  /** Number of headwords. */
  entries: number
  /** Number of distinct Lhexian words. */
  lhxWords: number
  /** Headwords per source file. */
  sources: Record<Source, number>
  /** Headwords per kind. */
  kinds: Record<Kind, number>
  /** Headwords that have a Dutch definition. */
  withGloss: number
  /** Headwords that have at least one lookup word, per language. */
  covered: Record<LookupLanguage, number>
}

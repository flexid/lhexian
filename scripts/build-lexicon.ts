/**
 * `pnpm lexicon:build`: merges the language files and writes the search shards to `public/_lexicon/`.
 *
 * Usage: node scripts/build-lexicon.ts [--force] [--out <dir>]
 *
 * Output (all files but index.json carry a content hash in their name):
 *   index.json       version, shard ranges per direction, statistics
 *   nl-*.json        Dutch headword → the full entry
 *   lhx-*.json       Lhexian word → the headwords it translates
 *   <lang>-*.json    lookup word in another language → headwords
 *   uses-*.json      a word or suffix → the words built with it
 *   pairs-*.txt      every headword with its Lhexian word, for "contains" and approximate search
 *   featured.*.json  the hand-made core and regional words, for the flashcards and the exercises
 *   daily.*.json     the words one of which is the word of the day: headword, Lhexian word, word class, meanings
 *   travel.*.json    the words for on the way, theme by theme, as full entries
 *   prerender.json   the headwords whose pages are generated ahead of time: the basics and the rest
 *
 * The build is skipped when no input changed since the last run (pass --force to build anyway).
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { packEntry } from '../shared/lexicon/codec.ts'
import { isDailyWord } from '../shared/lexicon/daily.ts'
import { compareHeadwords, lhxKeys, normalizeKey } from '../shared/lexicon/keys.ts'
import { KINDS, LOOKUP_LANGUAGES, PARTS_OF_SPEECH, SOURCES } from '../shared/lexicon/types.ts'
import type { Direction, LexiconEntry, LexiconIndex, LexiconStats, PackedDaily, PackedEntry, PackedLookup, PackedReverse, PackedTravel, PackedUses, ShardInfo } from '../shared/lexicon/types.ts'
import { mergeLexicon } from './lexicon/merge.ts'
import { buildShards, chunkLines, contentHash, shardInfo } from './lexicon/shards.ts'
import type { Keyed, Shard } from './lexicon/shards.ts'
import { loadSources } from './lexicon/sources.ts'

/** Bump when the format of the output changes, so that an unchanged input still triggers a rebuild. */
const FORMAT_VERSION = 4
/** How many of the words built with a part are stored with it; the total is stored next to them. */
const MAX_USES = 200
/** How many of the most productive base words get a page that is generated ahead of time. */
const PRERENDER_BASE_WORDS = 3000

const root = resolve('.')
const args = process.argv.slice(2)
const force = args.includes('--force')
const outIndex = args.indexOf('--out')
const outDir = resolve(outIndex === -1 ? 'public/_lexicon' : (args[outIndex + 1] ?? 'public/_lexicon'))

/** Lists every file below a directory, sorted, relative to the repository root. */
function listFiles(directory: string): string[] {
  return readdirSync(join(root, directory), { withFileTypes: true })
    .flatMap(entry => (entry.isDirectory() ? listFiles(`${directory}/${entry.name}`) : [`${directory}/${entry.name}`]))
    .sort()
}

/** Hash of everything the output depends on. */
function inputHash(): string {
  const hash = createHash('sha256').update(`format ${FORMAT_VERSION}\n`)
  const inputs = [...listFiles('language'), ...listFiles('scripts/lexicon'), ...listFiles('shared/lexicon'), 'scripts/build-lexicon.ts']
  for (const file of inputs) {
    if (!statSync(join(root, file)).isFile()) continue
    hash.update(`${file}\n`).update(readFileSync(join(root, file)))
  }
  return hash.digest('hex').slice(0, 16)
}

const hash = inputHash()
const indexPath = join(outDir, 'index.json')
if (!force && existsSync(indexPath)) {
  const previous = JSON.parse(readFileSync(indexPath, 'utf8')) as Partial<LexiconIndex>
  if (previous.hash === hash) {
    console.log(`Lexicon is up to date (${hash}).`)
    process.exit(0)
  }
}

const started = Date.now()
const { sources, issues: loadIssues } = loadSources(root)
const { entries, issues: mergeIssues } = mergeLexicon(sources)
const fatal = [...loadIssues, ...mergeIssues].filter(issue => issue.level === 'error')
if (fatal.length > 0) {
  for (const issue of fatal.slice(0, 20)) console.error(`  ${issue.file}${issue.line ? `:${issue.line}` : ''}  ${issue.message}`)
  console.error(`Cannot build the lexicon: ${fatal.length} error(s) in the language files. Run "pnpm lexicon:check".`)
  process.exit(1)
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

const byKey = <T>(a: Keyed<T>, b: Keyed<T>) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
const report: string[] = []

/** Writes the shards of one direction and returns their index entries. */
function writeShards<T>(direction: Direction, items: Keyed<T>[]): ShardInfo[] {
  const shards: Shard<T>[] = buildShards(items)
  const infos = shards.map((shard, index) => {
    const file = `${direction}-${String(index).padStart(3, '0')}.${contentHash(shard.json)}.json`
    writeFileSync(join(outDir, file), shard.json)
    return shardInfo(shard, file)
  })
  const total = shards.reduce((sum, shard) => sum + shard.gzipBytes, 0)
  const largest = shards.reduce((max, shard) => Math.max(max, shard.gzipBytes), 0)
  report.push(`  ${direction.padEnd(5)} ${String(shards.length).padStart(3)} shards, ${(total / 1e6).toFixed(2)} MB gzip, largest ${(largest / 1e3).toFixed(0)} kB`)
  return infos
}

// Dutch headword → full entry. `entries` is already sorted by headword.
const nlItems: Keyed<PackedEntry>[] = entries.map(entry => ({ key: normalizeKey(entry.nl), value: packEntry(entry) }))

// Lhexian word → headwords.
const reverse = new Map<string, [string, number][]>()
for (const entry of entries) {
  const list = reverse.get(entry.lhx) ?? []
  list.push([entry.nl, PARTS_OF_SPEECH.indexOf(entry.pos)])
  reverse.set(entry.lhx, list)
}
const lhxItems: Keyed<PackedReverse>[] = [...reverse]
  .flatMap(([lhx, headwords]) => lhxKeys(lhx).map(key => ({ key, value: [lhx, headwords] as PackedReverse })))
  .sort(byKey)

// Lookup word in another language → [headword, Lhexian word] pairs.
const lookupItems = Object.fromEntries(LOOKUP_LANGUAGES.map(language => [language, new Map<string, [string, string][]>()]))
for (const entry of entries) {
  for (const language of LOOKUP_LANGUAGES) {
    for (const word of entry.tr?.[language] ?? []) {
      const map = lookupItems[language]!
      const list = map.get(word) ?? []
      list.push([entry.nl, entry.lhx])
      map.set(word, list)
    }
  }
}

// A word or suffix → the words built with it.
const uses = new Map<string, LexiconEntry[]>()
for (const entry of entries) {
  for (const part of new Set(entry.parts ?? [])) {
    const list = uses.get(part) ?? []
    list.push(entry)
    uses.set(part, list)
  }
}
const usesItems: Keyed<PackedUses>[] = [...uses]
  .map(([part, built]) => ({
    key: normalizeKey(part),
    value: [part, built.length, built.slice(0, MAX_USES).map(entry => [entry.nl, entry.lhx] as [string, string])] as PackedUses,
  }))
  .sort(byKey)

const shards = {
  nl: writeShards('nl', nlItems),
  lhx: writeShards('lhx', lhxItems),
  uses: writeShards('uses', usesItems),
  ...Object.fromEntries(LOOKUP_LANGUAGES.map((language) => {
    const items: Keyed<PackedLookup>[] = [...lookupItems[language]!]
      .map(([word, pairs]) => ({ key: normalizeKey(word), value: [word, pairs] as PackedLookup }))
      .filter(item => item.key !== '')
      .sort(byKey)
    return [language, writeShards(language, items)]
  })),
} as Record<Direction, ShardInfo[]>

// Every headword with its Lhexian word, as plain text.
const pairChunks = chunkLines(entries.map(entry => `${entry.nl}\t${entry.lhx}\t${PARTS_OF_SPEECH.indexOf(entry.pos)}`))
const pairs = pairChunks.map((text, index) => {
  const file = `pairs-${String(index).padStart(3, '0')}.${contentHash(text)}.txt`
  writeFileSync(join(outDir, file), text)
  return file
})
report.push(`  pairs ${String(pairs.length).padStart(3)} chunks`)

// The hand-made core and regional words. Slang is left out on purpose: it never becomes the word of the day.
const featuredJson = JSON.stringify(entries.filter(entry => entry.source === 'core' || entry.source === 'regional').map(packEntry))
const featured = `featured.${contentHash(featuredJson)}.json`
writeFileSync(join(outDir, featured), featuredJson)

// The words one of which is the word of the day, with only what that card shows: the word, its word class
// and its usual meaning in the languages that have one. A page that shows the card fetches this small list
// and not the dictionary.
const dailyJson = JSON.stringify(entries
  .filter(entry => (entry.source === 'core' || entry.source === 'regional') && isDailyWord(entry))
  .map((entry): PackedDaily => [
    entry.nl,
    entry.lhx,
    PARTS_OF_SPEECH.indexOf(entry.pos),
    Object.fromEntries(Object.entries(sources.meanings).flatMap(([language, meanings]) => {
      const first = meanings.words[entry.nl]?.[0]
      return first === undefined ? [] : [[language, first]]
    })),
  ]))
const daily = `daily.${contentHash(dailyJson)}.json`
writeFileSync(join(outDir, daily), dailyJson)

// The words for on the way, whatever file they come from, in the order of their themes.
const byHeadword = new Map(entries.map(entry => [entry.nl, entry]))
const travelJson = JSON.stringify(sources.travel.map((theme): PackedTravel => [
  theme.theme,
  theme.words.flatMap(nl => byHeadword.get(nl) ?? []).map(packEntry),
]))
const travel = `travel.${contentHash(travelJson)}.json`
writeFileSync(join(outDir, travel), travelJson)

// Pages generated ahead of time: the hand-made words, the words for on the way, and the base words that
// build the most other words.
const handMade = [
  ...entries.filter(entry => entry.source === 'core' || entry.source === 'regional').map(entry => entry.nl),
  ...sources.travel.flatMap(theme => theme.words).filter(nl => byHeadword.has(nl)),
]
const productive = entries
  .filter(entry => entry.source === 'generated' && (entry.kind === 'braid' || entry.kind === 'accent') && uses.has(entry.nl))
  .sort((a, b) => uses.get(b.nl)!.length - uses.get(a.nl)!.length || compareHeadwords(a.nl, b.nl))
  .slice(0, PRERENDER_BASE_WORDS)
  .map(entry => entry.nl)
// Two lists, so that the build can give a language every page or the hand-made words only.
const handMadeSet = new Set(handMade)
writeFileSync(join(outDir, 'prerender.json'), JSON.stringify({
  handMade: [...handMadeSet].sort(compareHeadwords),
  productive: [...new Set(productive)].filter(headword => !handMadeSet.has(headword)).sort(compareHeadwords),
}))

const count = <K extends string>(keys: readonly K[], of: (entry: LexiconEntry) => K) => {
  const counts = Object.fromEntries(keys.map(key => [key, 0])) as Record<K, number>
  for (const entry of entries) counts[of(entry)]++
  return counts
}
const stats: LexiconStats = {
  entries: entries.length,
  lhxWords: reverse.size,
  sources: count(SOURCES, entry => entry.source),
  kinds: count(KINDS, entry => entry.kind),
  withGloss: entries.filter(entry => entry.gloss).length,
  covered: Object.fromEntries(LOOKUP_LANGUAGES.map(language => [language, entries.filter(entry => entry.tr?.[language]?.length).length])) as LexiconStats['covered'],
}

const index: LexiconIndex = { version: sources.version, hash, shards, pairs, featured, daily, travel, stats }
writeFileSync(indexPath, JSON.stringify(index))

console.log(`Built the lexicon (${entries.length.toLocaleString('en')} headwords, version ${sources.version}) in ${((Date.now() - started) / 1000).toFixed(1)} s`)
console.log(report.join('\n'))

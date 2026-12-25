import { CORNERS, KINDS, PARTS_OF_SPEECH, SOURCES } from './types.ts'
import type { Corner, LexiconEntry, PackedEntry, PackedExtras } from './types.ts'

/** One letter per corner, as stored in shards. The interface shows its own, translated letters. */
const CORNER_LETTERS: Record<Corner, string> = { north: 'N', south: 'S', near: 'D' }

function cornerToLetter(corner: Corner): string {
  return CORNER_LETTERS[corner]
}

function letterToCorner(letter: string): Corner {
  const corner = CORNERS.find(candidate => CORNER_LETTERS[candidate] === letter)
  if (!corner) throw new Error(`Unknown corner letter: ${letter}`)
  return corner
}

/** Packs an entry into the compact tuple that is stored in a shard. */
export function packEntry(entry: LexiconEntry): PackedEntry {
  const extras: PackedExtras = {}
  if (entry.parts?.length) extras.p = entry.parts
  if (entry.corners) extras.c = entry.corners.map(cornerToLetter).join('')
  if (entry.accent) extras.a = cornerToLetter(entry.accent)
  if (entry.note) extras.n = entry.note
  if (entry.group) extras.r = entry.group
  if (entry.audio) extras.u = entry.audio
  if (entry.gloss) extras.g = entry.gloss
  if (entry.tr && Object.keys(entry.tr).length > 0) extras.t = entry.tr

  const packed: PackedEntry = [
    entry.nl,
    entry.lhx,
    PARTS_OF_SPEECH.indexOf(entry.pos),
    KINDS.indexOf(entry.kind),
    SOURCES.indexOf(entry.source),
  ]
  if (Object.keys(extras).length > 0) packed.push(extras)
  return packed
}

/** Restores an entry from its packed tuple. */
export function unpackEntry(packed: PackedEntry): LexiconEntry {
  const [nl, lhx, posIndex, kindIndex, sourceIndex, extras] = packed
  const pos = PARTS_OF_SPEECH[posIndex]
  const kind = KINDS[kindIndex]
  const source = SOURCES[sourceIndex]
  if (!pos || !kind || !source) throw new Error(`Corrupt lexicon entry for "${nl}"`)

  const entry: LexiconEntry = { nl, lhx, pos, kind, source }
  if (!extras) return entry
  if (extras.p) entry.parts = extras.p
  if (extras.c) entry.corners = [letterToCorner(extras.c.charAt(0)), letterToCorner(extras.c.charAt(1))]
  if (extras.a) entry.accent = letterToCorner(extras.a)
  if (extras.n) entry.note = extras.n
  if (extras.r) entry.group = extras.r
  if (extras.u) entry.audio = extras.u
  if (extras.g) entry.gloss = extras.g
  if (extras.t) entry.tr = extras.t
  return entry
}

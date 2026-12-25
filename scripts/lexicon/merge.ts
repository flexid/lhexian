/**
 * Merges the lexicon files into one list of entries, one per Dutch headword.
 *
 * When several files define the same headword, the order of precedence is
 *   core  >  regional and slang  >  overrides  >  generated.
 */
import { compareHeadwords } from '../../shared/lexicon/keys.ts'
import type { LexiconEntry, LookupLanguage } from '../../shared/lexicon/types.ts'
import type { Issue, Sources } from './sources.ts'

/** Rank per source file; the lowest rank wins. */
const PRECEDENCE: Record<LexiconEntry['source'], number> = { core: 0, regional: 1, slang: 1, override: 2, generated: 3 }

export interface MergeResult {
  /** One entry per headword, sorted by headword. */
  entries: LexiconEntry[]
  issues: Issue[]
}

export function mergeLexicon(sources: Sources): MergeResult {
  const issues: Issue[] = []
  const byHeadword = new Map<string, LexiconEntry>()
  const generatedByHeadword = new Map(sources.generated.map(record => [record.nl, record]))

  /** Adds an entry unless a file with higher precedence already defined the headword. */
  const add = (entry: LexiconEntry, origin: { file: string, line: number }) => {
    const existing = byHeadword.get(entry.nl)
    if (!existing) {
      byHeadword.set(entry.nl, entry)
      return
    }
    const rank = PRECEDENCE[entry.source]
    const existingRank = PRECEDENCE[existing.source]
    if (rank === existingRank) {
      issues.push({
        level: 'error',
        ...origin,
        rule: 'duplicate-headword',
        message: `"${entry.nl}" is defined twice with the same precedence (${existing.source} and ${entry.source})`,
      })
      return
    }
    if (rank < existingRank) byHeadword.set(entry.nl, entry)
  }

  for (const record of sources.core) {
    add({
      nl: record.nl,
      lhx: record.lhx,
      pos: record.pos,
      kind: 'core',
      source: 'core',
      ...(record.note_nl ? { note: record.note_nl } : {}),
      ...(record.audio ? { audio: record.audio } : {}),
    }, record.origin)
  }

  for (const record of sources.regional) {
    for (const nl of record.nl) {
      add({
        nl,
        lhx: record.lhx,
        pos: record.pos,
        kind: 'core',
        source: 'regional',
        group: record.group,
        ...(record.note_nl ? { note: record.note_nl } : {}),
        ...(record.audio ? { audio: record.audio } : {}),
      }, record.origin)
    }
  }

  for (const record of sources.slangWords) {
    for (const nl of record.nl) {
      add({
        nl,
        lhx: record.lhx,
        pos: record.pos,
        kind: 'core',
        source: 'slang',
        ...(record.note_nl ? { note: record.note_nl } : {}),
        ...(record.audio ? { audio: record.audio } : {}),
      }, record.origin)
    }
  }

  for (const record of sources.overrides) {
    // An override corrects a generated word and keeps what is known about how that word is built.
    const generated = generatedByHeadword.get(record.nl)
    add({
      nl: record.nl,
      lhx: record.lhx,
      pos: record.pos,
      kind: generated?.kind ?? 'core',
      source: 'override',
      ...(generated?.parts ? { parts: generated.parts } : {}),
      ...(record.note_nl ? { note: record.note_nl } : {}),
      ...(record.audio ? { audio: record.audio } : {}),
    }, record.origin)
  }

  for (const record of sources.generated) {
    add({
      nl: record.nl,
      lhx: record.lhx,
      pos: record.pos,
      kind: record.kind,
      source: 'generated',
      ...(record.parts ? { parts: record.parts } : {}),
      ...(record.corners ? { corners: record.corners } : {}),
      ...(record.accent ? { accent: record.accent } : {}),
    }, record.origin)
  }

  // Join the third-party material on the headword.
  for (const entry of byHeadword.values()) {
    const gloss = sources.gloss.get(entry.nl)
    if (gloss) entry.gloss = gloss
    const tr = sources.lookup.get(entry.nl)
    if (tr) entry.tr = { ...tr }
  }

  // A meaning written by hand takes the place of whatever was matched automatically for that language.
  for (const [language, meanings] of Object.entries(sources.meanings) as [LookupLanguage, { words: Record<string, string[]> }][]) {
    for (const [nl, words] of Object.entries(meanings.words)) {
      const entry = byHeadword.get(nl)
      if (entry) entry.tr = { ...entry.tr, [language]: words }
    }
  }

  const entries = [...byHeadword.values()].sort((a, b) => compareHeadwords(a.nl, b.nl))
  return { entries, issues }
}

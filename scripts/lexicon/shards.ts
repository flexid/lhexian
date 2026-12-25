/**
 * Cuts a sorted list of keyed values into shards: contiguous key ranges that each stay below a size limit
 * after gzip. A key is never split over two shards, so one fetch answers an exact lookup.
 */
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import type { ShardInfo } from '../../shared/lexicon/types.ts'

/** Guideline from the project brief: at most 150 kB per shard after gzip. */
export const GZIP_LIMIT = 150_000

export interface Keyed<T> {
  key: string
  value: T
}

export interface Shard<T> {
  first: string
  last: string
  /** Number of distinct keys. */
  count: number
  values: T[]
  /** The file content. */
  json: string
  gzipBytes: number
}

/** Size of a text after gzip, in bytes. */
export function gzipSize(text: string): number {
  return gzipSync(text, { level: 9 }).byteLength
}

/** Short content hash for a file name, so the file can be cached forever. */
export function contentHash(text: string): string {
  return createHash('sha256').update(text).digest('hex').slice(0, 10)
}

/**
 * Builds shards from items that are already sorted by key.
 * `limit` is the maximum size after gzip; a single key that is larger on its own still gets its own shard.
 */
export function buildShards<T>(items: Keyed<T>[], limit: number = GZIP_LIMIT): Shard<T>[] {
  // Group items that share a key: a group is the unit that may not be split.
  const groups: Keyed<T>[][] = []
  for (const item of items) {
    const last = groups[groups.length - 1]
    if (last && last[0]!.key === item.key) last.push(item)
    else groups.push([item])
  }

  const shards: Shard<T>[] = []
  /** Emits the groups as one shard when they fit, or halves them and tries again. */
  const emit = (range: Keyed<T>[][]) => {
    if (range.length === 0) return
    const values = range.flat().map(item => item.value)
    const json = JSON.stringify(values)
    const gzipBytes = gzipSize(json)
    if (gzipBytes <= limit || range.length === 1) {
      shards.push({ first: range[0]![0]!.key, last: range[range.length - 1]![0]!.key, count: range.length, values, json, gzipBytes })
      return
    }
    const middle = Math.ceil(range.length / 2)
    emit(range.slice(0, middle))
    emit(range.slice(middle))
  }

  // Start from ranges that are certainly too small to need many halvings: gzip rarely beats 6:1 on this data.
  const roughRawLimit = limit * 4
  let current: Keyed<T>[][] = []
  let currentBytes = 0
  for (const group of groups) {
    const bytes = group.reduce((sum, item) => sum + JSON.stringify(item.value).length + 1, 0)
    if (current.length > 0 && currentBytes + bytes > roughRawLimit) {
      emit(current)
      current = []
      currentBytes = 0
    }
    current.push(group)
    currentBytes += bytes
  }
  emit(current)
  return shards
}

/** Describes a shard for the index, given the file name it was written to. */
export function shardInfo<T>(shard: Shard<T>, file: string): ShardInfo {
  return { file, first: shard.first, last: shard.last, count: shard.count }
}

/** Cuts lines of text into chunks that each stay below the limit after gzip. */
export function chunkLines(lines: string[], limit: number = GZIP_LIMIT): string[] {
  const chunks: string[] = []
  const emit = (range: string[]) => {
    if (range.length === 0) return
    const text = range.join('\n')
    if (gzipSize(text) <= limit || range.length === 1) {
      chunks.push(text)
      return
    }
    const middle = Math.ceil(range.length / 2)
    emit(range.slice(0, middle))
    emit(range.slice(middle))
  }
  const roughLineLimit = 40_000
  for (let start = 0; start < lines.length; start += roughLineLimit) emit(lines.slice(start, start + roughLineLimit))
  return chunks
}

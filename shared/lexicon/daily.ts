import type { LexiconEntry } from './types.ts'

const MS_PER_DAY = 86_400_000

/** Spreads consecutive days over the whole list, so the words do not come in alphabetical order. */
const SPREAD = 2_654_435_761

/** A word that can be the word of the day: no rude word and no loose ending. */
export function isDailyWord(entry: Pick<LexiconEntry, 'lhx' | 'source'>): boolean {
  return entry.source !== 'slang' && !entry.lhx.startsWith('-')
}

/** Which word of a list of `count` words belongs to the calendar day where the visitor is. */
export function dailyIndex(count: number, date: Date): number {
  // The calendar day, counted from a fixed day.
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY)
  return (day * SPREAD) % 2 ** 32 % count
}

/**
 * The word of the day: the same word for everyone on the same calendar day, taken from the words written
 * by hand. Rude words and loose endings are never chosen.
 */
export function wordOfTheDay<Entry extends Pick<LexiconEntry, 'lhx' | 'source'>>(entries: readonly Entry[], date: Date): Entry | undefined {
  const words = entries.filter(isDailyWord)
  return words.length === 0 ? undefined : words[dailyIndex(words.length, date)]
}

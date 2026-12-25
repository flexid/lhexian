import type { LexiconEntry } from './types.ts'

const MS_PER_DAY = 86_400_000

/** Spreads consecutive days over the whole list, so the words do not come in alphabetical order. */
const SPREAD = 2_654_435_761

/**
 * The word of the day: the same word for everyone on the same calendar day, taken from the words written
 * by hand. Rude words and loose endings are never chosen.
 */
export function wordOfTheDay(entries: readonly LexiconEntry[], date: Date): LexiconEntry | undefined {
  const words = entries.filter(entry => entry.source !== 'slang' && !entry.lhx.startsWith('-'))
  if (words.length === 0) return undefined
  // The calendar day where the visitor is, counted from a fixed day.
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY)
  return words[(day * SPREAD) % 2 ** 32 % words.length]
}

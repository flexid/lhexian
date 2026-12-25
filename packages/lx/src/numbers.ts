/**
 * Numbers, ordinals and the clock.
 *
 * The language has settled the numbers up to 99 and the words for a hundred, a thousand and a million. How the
 * larger numbers combine is not written down yet, so the functions return nothing there instead of guessing.
 */
import { pluralSuffix } from './nouns.ts'
import type { Rules } from './rules.ts'

/** The largest number whose form follows from the rules. */
export const LARGEST_REGULAR_NUMBER = 99

export function numberToWords(rules: Rules, value: number): string | undefined {
  const { units, ten, hundred, thousand, million } = rules.numbers
  if (!Number.isInteger(value) || value < 0) return undefined
  if (value === 100) return hundred
  if (value === 1000) return thousand
  if (value === 1_000_000) return million
  if (value > LARGEST_REGULAR_NUMBER) return undefined
  if (value < 10) return units[value]
  const tens = Math.floor(value / 10)
  const rest = value % 10
  const head = tens === 1 ? ten : units[tens] + ten
  return rest ? `${head}-${units[rest]}` : head
}

export function wordsToNumber(rules: Rules, words: string): number | undefined {
  const { units, ten, hundred, thousand, million } = rules.numbers
  const word = words.trim().toLowerCase()
  if (word === hundred) return 100
  if (word === thousand) return 1000
  if (word === million) return 1_000_000

  const [head, tail, ...more] = word.split('-')
  if (!head || more.length) return undefined
  const unit = (text: string) => {
    const index = units.indexOf(text)
    return index === -1 ? undefined : index
  }

  let tens = 0
  if (head === ten) tens = 1
  else if (head.endsWith(ten)) tens = unit(head.slice(0, -ten.length)) ?? 0
  if (!tens) return tail === undefined ? unit(head) : undefined
  // Twenty is "two tens": zero or one in front of the ten is not a number.
  if (head !== ten && tens < 2) return undefined
  if (tail === undefined) return tens * 10
  const rest = unit(tail)
  return rest ? tens * 10 + rest : undefined
}

export function ordinal(rules: Rules, value: number): string | undefined {
  if (value === 1) return rules.numbers.first
  const words = numberToWords(rules, value)
  return words === undefined ? undefined : words + rules.numbers.ordinalSuffix
}

export function ordinalToNumber(rules: Rules, word: string): number | undefined {
  const text = word.trim().toLowerCase()
  if (text === rules.numbers.first) return 1
  if (!text.endsWith(rules.numbers.ordinalSuffix)) return undefined
  return wordsToNumber(rules, text.slice(0, -rules.numbers.ordinalSuffix.length))
}

/**
 * The time as a sentence, for a full hour or a half hour. A half hour counts on top of the hour: half past three
 * is "three and a half". The minutes in between are not settled yet.
 */
export function clock(rules: Rules, hour: number, minute: number): string | undefined {
  const { hour: hourWord, and, half } = rules.numbers.clock
  if (!Number.isInteger(hour) || hour < 1 || hour > 23) return undefined
  const words = numberToWords(rules, hour)
  if (!words) return undefined
  const capital = words[0]!.toUpperCase() + words.slice(1)
  if (minute === 0) return `${capital} ${hour === 1 ? hourWord : hourWord + pluralSuffix(rules, hourWord)}.`
  if (minute === 30) return `${capital} ${and} ${half}.`
  return undefined
}

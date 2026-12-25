/**
 * Simple spaced repetition, after Leitner: cards sit in boxes. A card that was known moves one box up and
 * waits longer before it comes back; a card that was not known goes back to the first box.
 */

/** How many boxes there are. A card in the last box counts as known. */
export const BOXES = 5

/** How many days a card waits in each box before it is due again. The first box is due at once. */
export const INTERVALS = [0, 1, 3, 7, 21] as const

/** Where a card is: its box (1 to BOXES) and the day it is due. */
export type CardState = [box: number, due: number]

/** The cards of a deck that have been seen, by their id. A card that is not listed is new. */
export type DeckState = Record<string, CardState>

const MS_PER_DAY = 86_400_000

/** The calendar day where the visitor is, as a number that grows by one each day. */
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY)
}

/** The state of the deck after one card was shown. The old state is left as it was. */
export function review(state: DeckState, id: string, known: boolean, today: number): DeckState {
  const box = known ? Math.min((state[id]?.[0] ?? 1) + 1, BOXES) : 1
  return { ...state, [id]: [box, today + INTERVALS[box - 1]!] }
}

export interface SessionOptions {
  /** How many cards that were never seen may join. */
  newCards: number
  /** The most cards in one session. */
  size: number
}

/**
 * The cards to show now: first what is due, the weakest box in front, then new cards in the order of the
 * deck.
 */
export function planSession(ids: readonly string[], state: DeckState, today: number, options: SessionOptions): string[] {
  const due = ids
    .filter(id => state[id] !== undefined && state[id][1] <= today)
    .sort((a, b) => state[a]![0] - state[b]![0] || state[a]![1] - state[b]![1])
  const fresh = ids.filter(id => state[id] === undefined).slice(0, options.newCards)
  return [...due, ...fresh].slice(0, options.size)
}

export interface DeckSummary {
  total: number
  /** Never seen. */
  fresh: number
  /** Seen, and due today or earlier. */
  due: number
  /** Seen, and due on a later day. */
  waiting: number
  /** In the last box. */
  known: number
}

/** Where the cards of a deck stand. */
export function deckSummary(ids: readonly string[], state: DeckState, today: number): DeckSummary {
  const summary: DeckSummary = { total: ids.length, fresh: 0, due: 0, waiting: 0, known: 0 }
  for (const id of ids) {
    const card = state[id]
    if (card === undefined) {
      summary.fresh++
      continue
    }
    if (card[1] <= today) summary.due++
    else summary.waiting++
    if (card[0] === BOXES) summary.known++
  }
  return summary
}

/** A number that depends on the text alone (FNV-1a). */
function hash(text: string): number {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 0x01000193) >>> 0
  }
  return value
}

/**
 * The ids in an order that looks mixed but is the same every time, so a deck does not start with every
 * word that begins with an a, and still starts the same way on every visit.
 */
export function steadyOrder(ids: readonly string[]): string[] {
  return [...ids].sort((a, b) => hash(a) - hash(b) || (a < b ? -1 : a > b ? 1 : 0))
}

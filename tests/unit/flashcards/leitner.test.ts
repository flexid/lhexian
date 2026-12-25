import { describe, expect, it } from 'vitest'
import { BOXES, INTERVALS, dayNumber, deckSummary, planSession, review, steadyOrder } from '../../../shared/flashcards/leitner.ts'
import type { DeckState } from '../../../shared/flashcards/leitner.ts'

const TODAY = 20_000
const IDS = ['a', 'b', 'c', 'd', 'e', 'f']

describe('day number', () => {
  it('is the same all day and one more the next day', () => {
    const morning = dayNumber(new Date(2026, 11, 25, 0, 1))
    expect(dayNumber(new Date(2026, 11, 25, 23, 59))).toBe(morning)
    expect(dayNumber(new Date(2026, 11, 26, 0, 1))).toBe(morning + 1)
  })
})

describe('review', () => {
  it('moves a card that was known one box up and makes it wait longer each time', () => {
    let state: DeckState = {}
    const waits: number[] = []
    for (let round = 0; round < BOXES + 1; round++) {
      state = review(state, 'a', true, TODAY)
      waits.push(state.a![1] - TODAY)
    }
    expect(state.a![0]).toBe(BOXES)
    expect(waits).toEqual([INTERVALS[1], INTERVALS[2], INTERVALS[3], INTERVALS[4], INTERVALS[4], INTERVALS[4]])
    expect([...waits].sort((a, b) => a - b)).toEqual(waits)
  })

  it('sends a card that was not known back to the first box, due today', () => {
    let state: DeckState = { a: [4, TODAY] }
    state = review(state, 'a', false, TODAY)
    expect(state.a).toEqual([1, TODAY])
  })

  it('puts a new card that was not known in the first box', () => {
    expect(review({}, 'a', false, TODAY).a).toEqual([1, TODAY])
  })

  it('leaves the other cards and the old state alone', () => {
    const before: DeckState = { a: [2, TODAY], b: [3, TODAY + 2] }
    const after = review(before, 'a', true, TODAY)
    expect(after.b).toEqual([3, TODAY + 2])
    expect(before.a).toEqual([2, TODAY])
  })
})

describe('session', () => {
  it('starts with new cards when nothing has been seen', () => {
    expect(planSession(IDS, {}, TODAY, { newCards: 4, size: 10 })).toEqual(['a', 'b', 'c', 'd'])
  })

  it('puts the cards that are due first, the weakest in front, then adds new ones', () => {
    const state: DeckState = { a: [3, TODAY - 1], b: [1, TODAY], c: [2, TODAY + 5] }
    expect(planSession(IDS, state, TODAY, { newCards: 2, size: 10 })).toEqual(['b', 'a', 'd', 'e'])
  })

  it('never grows beyond its size, and cards that are due go before new ones', () => {
    const state: DeckState = { a: [1, TODAY], b: [1, TODAY], c: [1, TODAY] }
    expect(planSession(IDS, state, TODAY, { newCards: 5, size: 4 })).toEqual(['a', 'b', 'c', 'd'])
  })

  it('is empty when everything waits for another day', () => {
    const state: DeckState = Object.fromEntries(IDS.map(id => [id, [2, TODAY + 1]]))
    expect(planSession(IDS, state, TODAY, { newCards: 5, size: 10 })).toEqual([])
  })

  it('ignores cards that are no longer in the deck', () => {
    expect(planSession(['a'], { gone: [1, TODAY] }, TODAY, { newCards: 5, size: 10 })).toEqual(['a'])
  })
})

describe('summary', () => {
  it('counts what is new, what is due, what waits and what is known', () => {
    const state: DeckState = { a: [1, TODAY], b: [3, TODAY + 2], c: [BOXES, TODAY + 9], d: [BOXES, TODAY], gone: [2, TODAY] }
    expect(deckSummary(IDS, state, TODAY)).toEqual({ total: 6, fresh: 2, due: 2, waiting: 2, known: 2 })
  })
})

describe('steady order', () => {
  it('mixes the cards the same way every time', () => {
    const words = ['aan', 'aardappel', 'bier', 'dag', 'eend', 'fiets', 'glas', 'huis']
    const mixed = steadyOrder(words)
    expect(mixed).toEqual(steadyOrder([...words].reverse()))
    expect([...mixed].sort()).toEqual(words)
    expect(mixed).not.toEqual(words)
  })
})

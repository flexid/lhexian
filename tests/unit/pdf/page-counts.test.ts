import { describe, expect, it } from 'vitest'
import { tolerance, unexplained } from '../../../tools/pdf/page-counts.ts'

describe('the page count guard', () => {
  it('allows one page, or one in a hundred', () => {
    expect(tolerance(40)).toBe(1)
    expect(tolerance(330)).toBe(3)
  })

  it('passes a small difference and a new file', () => {
    expect(unexplained({ 'a.pdf': 40, 'b.pdf': 330 }, { 'a.pdf': 41, 'b.pdf': 327, 'c.pdf': 9 })).toEqual([])
  })

  it('reports a difference that is too large', () => {
    expect(unexplained({ 'a.pdf': 40 }, { 'a.pdf': 44 })).toEqual([{ file: 'a.pdf', expected: 40, pages: 44 }])
  })
})

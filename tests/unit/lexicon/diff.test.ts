import { describe, expect, it } from 'vitest'
import { diffLexicons, renderFailure, renderSummary, shown, SUMMARY_MARKER } from '../../../scripts/lexicon/diff.ts'
import type { PhraseLine } from '../../../scripts/lexicon/diff.ts'
import type { LexiconEntry } from '../../../shared/lexicon/types.ts'

const word = (nl: string, lhx: string, extra: Partial<LexiconEntry> = {}): LexiconEntry => ({ nl, lhx, pos: 'noun', kind: 'core', source: 'core', ...extra })
const state = (entries: LexiconEntry[], phrases: PhraseLine[] = []) => ({ entries, phrases })

describe('the difference between two states of the language', () => {
  it('finds what was added, changed and removed', () => {
    const diff = diffLexicons(
      state([word('bier', 'pjør'), word('glas', 'badjor'), word('vriend', 'dir')]),
      state([word('glas', 'badjoro'), word('vriend', 'dir'), word('huis', 'husa')]),
    )
    expect(diff.added.map(entry => entry.nl)).toEqual(['huis'])
    expect(diff.removed.map(entry => entry.nl)).toEqual(['bier'])
    expect(diff.changed).toEqual([{ before: word('glas', 'badjor'), after: word('glas', 'badjoro'), fields: ['lhx'] }])
  })

  it('names every field that differs, lookup words included', () => {
    const diff = diffLexicons(
      state([word('glas', 'badjor', { tr: { en: ['glass'] } })]),
      state([word('glas', 'badjor', { pos: 'verb', note: 'om uit te drinken', tr: { en: ['glass', 'tumbler'] } })]),
    )
    expect(diff.changed[0]!.fields).toEqual(['pos', 'note', 'tr'])
  })

  it('does not report a word that only moved to another file', () => {
    const diff = diffLexicons(state([word('glas', 'badjor', { source: 'generated', kind: 'braid' })]), state([word('glas', 'badjor', { source: 'override' })]))
    expect(diff.changed).toEqual([])
  })

  it('compares the phrases too', () => {
    const hello: PhraseLine = { file: 'phrasebook', lhx: '¡Hallo.', nl: 'Hallo!' }
    const diff = diffLexicons(state([], [hello]), state([], [{ ...hello, nl: 'Hoi!' }]))
    expect(diff.phrasesAdded).toEqual([{ ...hello, nl: 'Hoi!' }])
    expect(diff.phrasesRemoved).toEqual([hello])
  })
})

describe('a value from a pull request', () => {
  it('is shown as code', () => {
    expect(shown('errepel')).toBe('`errepel`')
    expect(shown({ en: ['glass'] })).toBe('`{"en":["glass"]}`')
  })

  it('cannot break out of its code span or its table cell', () => {
    expect(shown('a`b|c\nd')).toBe('`a b c d`')
  })

  it('is cut short', () => {
    expect(shown('a'.repeat(200))).toHaveLength(82)
  })

  it('is empty when there is nothing', () => {
    expect(shown(undefined)).toBe('')
    expect(shown('  ')).toBe('')
  })
})

describe('the summary of a pull request', () => {
  it('starts with the marker by which it is found again', () => {
    expect(renderSummary(diffLexicons(state([]), state([]))).startsWith(`${SUMMARY_MARKER}\n`)).toBe(true)
    expect(renderFailure().startsWith(`${SUMMARY_MARKER}\n`)).toBe(true)
  })

  it('says so when nothing changed', () => {
    expect(renderSummary(diffLexicons(state([word('glas', 'badjor')]), state([word('glas', 'badjor')])))).toContain('Nothing: no word and no phrase')
  })

  it('lists the words in tables', () => {
    const summary = renderSummary(diffLexicons(
      state([word('bier', 'pjør'), word('glas', 'badjor')]),
      state([word('glas', 'badjoro'), word('huis', 'husa'), word('vriend', 'dir')]),
    ))
    expect(summary).toContain('**2 words added**')
    expect(summary).toContain('| `huis` | `husa` | noun | core |')
    expect(summary).toContain('**1 word changed**')
    expect(summary).toContain('| `glas` | lhx | `badjor` | `badjoro` |')
    expect(summary).toContain('**1 word removed**')
    expect(summary).toContain('| `bier` | `pjør` | noun |')
  })

  it('counts what does not fit', () => {
    const many = Array.from({ length: 45 }, (_, index) => word(`woord${index}`, `vord${index}`))
    const summary = renderSummary(diffLexicons(state([]), state(many)))
    expect(summary).toContain('**45 words added**')
    expect(summary).toContain('… and 5 more.')
    expect(summary).not.toContain('woord44')
  })

  it('never mentions somebody by accident', () => {
    const summary = renderSummary(diffLexicons(state([]), state([word('@someone', '<img src=x>`')])))
    expect(summary).toContain('| `@someone` | `<img src=x>` |')
  })
})

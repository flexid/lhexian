import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findMatchingLines, isExempt, main, parsePatterns, scanFiles, stripDiacritics } from '../../scripts/check-secrecy'

// The real patterns are a CI secret. These tests use made-up ones.
const patterns = parsePatterns('# a comment\n\nforbidden\\s+fruit\ncafe')

/** Creates a throw-away directory with the given files. */
function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'secrecy-'))
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(root, path, '..'), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  return root
}

describe('parsePatterns', () => {
  it('skips comments and empty lines', () => {
    expect(patterns).toHaveLength(2)
  })

  it('matches case-sensitively when a line starts with cs:', () => {
    const [pattern] = parsePatterns('cs:\\bXY\\b')
    expect(findMatchingLines('an XY here\nan xy here', [pattern!])).toEqual([1])
  })

  it('reports an invalid pattern by position, without echoing it', () => {
    expect(() => parsePatterns('fine\n(unclosed')).toThrowError(/pattern 2/)
    expect(() => parsePatterns('fine\n(unclosed')).not.toThrowError(/unclosed/)
  })
})

describe('findMatchingLines', () => {
  it('matches case-insensitively and returns line numbers starting at 1', () => {
    expect(findMatchingLines('clean\nA Forbidden  Fruit\nclean', patterns)).toEqual([2])
  })

  it('matches a word written with diacritics', () => {
    expect(stripDiacritics('café')).toBe('cafe')
    expect(findMatchingLines('un café', patterns)).toEqual([1])
  })

  it('returns nothing for clean text', () => {
    expect(findMatchingLines('nothing to see here', patterns)).toEqual([])
  })
})

describe('isExempt', () => {
  it('exempts generated and third-party data and the source credits', () => {
    expect(isExempt('language/lexicon/generated/a.jsonl')).toBe(true)
    expect(isExempt('language/third-party/lookup/a.jsonl')).toBe(true)
    expect(isExempt('SOURCES.md')).toBe(true)
  })

  it('scans everything else', () => {
    expect(isExempt('language/lexicon/core.yaml')).toBe(false)
    expect(isExempt('content/nl/handleiding/01-welkom-in-het-lhexiaans.md')).toBe(false)
    expect(isExempt('docs/SOURCES.md')).toBe(false)
  })
})

describe('scanFiles', () => {
  it('reports path and line, and skips exempt paths', () => {
    const root = fixture({
      'content/page.md': 'fine\nforbidden fruit here\n',
      'language/third-party/data.jsonl': 'forbidden fruit\n',
      'README.md': 'all good\n',
    })
    expect(scanFiles(root, patterns)).toEqual([{ where: 'content/page.md', line: 2 }])
  })

  it('reports a match in a file name as line 0', () => {
    const root = fixture({ 'docs/cafe.md': 'fine\n' })
    expect(scanFiles(root, patterns)).toEqual([{ where: 'docs/cafe.md', line: 0 }])
  })
})

describe('main', () => {
  it('passes without patterns unless the check is required', () => {
    expect(main(['--root', fixture({ 'a.md': 'x' })], {})).toBe(0)
    expect(main(['--root', fixture({ 'a.md': 'x' }), '--require'], {})).toBe(2)
  })

  it('fails on a finding and passes on a clean tree', () => {
    const env = { SECRECY_PATTERNS: 'forbidden' }
    expect(main(['--root', fixture({ 'a.md': 'forbidden' })], env)).toBe(1)
    expect(main(['--root', fixture({ 'a.md': 'allowed' })], env)).toBe(0)
  })
})

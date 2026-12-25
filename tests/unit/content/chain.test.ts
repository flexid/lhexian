import { describe, expect, it } from 'vitest'
import { languageChain } from '../../../shared/content/chain.ts'

describe('the languages a text is looked for in', () => {
  it('start with the language of the visitor', () => {
    expect(languageChain('nl', 'en', 'nl', ['en', 'nl'])).toEqual(['nl', 'en'])
    expect(languageChain('en', 'en', 'nl', ['en', 'nl'])).toEqual(['en', 'nl'])
  })

  it('fall back to English and then to the language the text was written in', () => {
    expect(languageChain('xx', 'en', 'nl', ['en', 'nl'])).toEqual(['en', 'nl'])
    expect(languageChain('xx', 'en', 'nl', ['nl'])).toEqual(['nl'])
  })

  it('keep a language only when it has the text', () => {
    expect(languageChain('xx', 'en', 'nl', ['xx', 'nl'])).toEqual(['xx', 'nl'])
    expect(languageChain('en', 'en', 'nl', [])).toEqual([])
  })
})

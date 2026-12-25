import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parse } from 'yaml'
import { beforeAll, describe, expect, it } from 'vitest'
import { LHEXIAN_CODE } from '../../../i18n/locales.ts'
import { createGrammar, readRules } from '../../../packages/lhx/src/index.ts'
import type { Grammar } from '../../../packages/lhx/src/index.ts'
import { createLexicon } from '../../../shared/lexicon/search.ts'
import type { Lexicon } from '../../../shared/lexicon/search.ts'
import { checkWords } from '../../../tools/pdf/word-check.ts'

/** Names and technical terms that the interface in Lhexian leaves as they are. */
const LITERAL = ['Lhexian', 'Lhexia', 'GitHub', 'PDF', 'IPA', 'CC BY-SA', 'Open Dutch WordNet', 'pull request', 'A4']

/** Every message of the interface in Lhexian, by its path of keys. */
function messages(): Map<string, string> {
  const found = new Map<string, string>()
  const walk = (value: unknown, path: string) => {
    if (typeof value === 'string') found.set(path, value)
    else for (const [key, child] of Object.entries(value as object)) walk(child, path ? `${path}.${key}` : key)
  }
  walk(JSON.parse(readFileSync(new URL(`../../../i18n/locales/${LHEXIAN_CODE}.json`, import.meta.url), 'utf8')), '')
  return found
}

/** A message as the words it is made of: without its placeholders and without the signs around the words. */
const wordsIn = (message: string) => message.replace(/\{[^}]*\}/g, ' ').replace(/[‘’“”"«»()[\]→·|]/g, ' ')

// The interface in Lhexian is held to the rule for all Lhexian on the site: no word that the language does
// not have. The dictionary is built once into a temporary directory.
describe('the interface in Lhexian', () => {
  let lexicon: Lexicon
  let grammar: Grammar

  beforeAll(() => {
    const directory = mkdtempSync(join(tmpdir(), 'lexicon-'))
    execFileSync('node', ['scripts/build-lexicon.ts', '--force', '--out', directory], { stdio: 'ignore' })
    lexicon = createLexicon(async (file) => {
      const text = readFileSync(join(directory, file), 'utf8')
      return file.endsWith('.json') ? JSON.parse(text) : text
    })
    grammar = createGrammar(readRules(parse(readFileSync('language/grammar/rules.yaml', 'utf8'))))
  }, 120_000)

  it('uses only words of the dictionary and forms the grammar can take apart', async () => {
    const unknown: string[] = []
    for (const [key, message] of messages()) {
      const check = await checkWords([wordsIn(message)], lexicon, grammar, LITERAL)
      // A single letter is a letter that is being talked about, not a word.
      const words = check.unknown.filter(word => word.length > 1)
      if (words.length > 0) unknown.push(`${key}: ${words.join(', ')}`)
    }
    expect(unknown).toEqual([])
  }, 120_000)

  it('closes a question or an exclamation with a full stop, as Lhexian does', () => {
    const closed = [...messages()].filter(([, message]) => /[?!]/.test(message)).map(([key]) => key)
    expect(closed).toEqual([])
  })
})

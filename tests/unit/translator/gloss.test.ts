import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { createGrammar, readRules } from '../../../packages/lhx/src/index.ts'
import { createLexicon } from '../../../shared/lexicon/search.ts'
import type { Lexicon } from '../../../shared/lexicon/search.ts'
import { glossText } from '../../../shared/translator/gloss.ts'

const root = join(import.meta.dirname, '../../..')
const grammar = createGrammar(readRules(parse(readFileSync(join(root, 'language/grammar/rules.yaml'), 'utf8'))))

let lexicon: Lexicon

beforeAll(() => {
  execFileSync('node', ['scripts/build-lexicon.ts'], { cwd: root, stdio: 'ignore' })
  const directory = join(root, 'public/_lexicon')
  lexicon = createLexicon(async (file) => {
    const content = readFileSync(join(directory, file), 'utf8')
    return file.endsWith('.json') ? JSON.parse(content) : content
  })
}, 120_000)

describe('glossText', () => {
  it('says what every word of a sentence means', async () => {
    const { words, unknown, cut } = await glossText(lexicon, grammar, 'Vandia nos frikil pjør drikkamos.')
    expect(words.map(word => `${word.text} = ${word.nl[0]}`)).toEqual([
      'Vandia = vandaag',
      'nos = we',
      'frikil = koud',
      'pjør = bier',
      'drikkamos = drinken',
    ])
    expect(unknown).toEqual([])
    expect(cut).toBe(false)
  })

  it('shows what was glued to a word', async () => {
    const { words } = await glossText(lexicon, grammar, 'Morganya elyos stadadentil va vagen.')
    const city = words.find(word => word.text === 'stadadentil')!
    expect(city.lemma).toBe('stadad')
    expect(city.headword).toBe('stad')
    expect(city.parts.map(part => `${part.role}:${part.text}`)).toEqual(['stem:stadad', 'article:en', 'postposition:til'])
    expect(words.find(word => word.text === 'va')!.nl).toEqual(['zullen'])
  })

  it('reads a number', async () => {
    const { words } = await glossText(lexicon, grammar, 'tvostiez-eno')
    expect(words[0]!.nl).toEqual(['21'])
  })

  it('lists the words it does not know and stops at the limit', async () => {
    const { words, unknown, cut } = await glossText(lexicon, grammar, 'Jo blorptsap drikko sprut.', 3)
    expect(unknown).toEqual(['blorptsap'])
    expect(words).toHaveLength(3)
    expect(cut).toBe(true)
  })
})

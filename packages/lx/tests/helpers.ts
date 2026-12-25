import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { createGrammar, readRules } from '../src/index.ts'

/** The repository root, so the tests read the real language files. */
const root = new URL('../../../', import.meta.url)

export function readText(path: string): string {
  return readFileSync(new URL(path, root), 'utf8')
}

export function readYamlFile<T>(path: string): T {
  return parse(readText(path)) as T
}

export const rules = readRules(readYamlFile('language/grammar/rules.yaml'))
export const grammar = createGrammar(rules)

interface VerbFixture {
  infinitive: string
  class: 'do' | 'feel'
  stem: string
  present: Record<string, string>
  past: string
  participle: string
  perfect: string
  pluperfect: string
  future: string
  future_perfect: string
  conditional: string
  conditional_perfect: string
  imperative: string
  prohibition: string
  optative: string
  hortative: string
  progressive_jo: string
}

interface NounFixture {
  stem: string
  definite: string
  near: string
  far: string
  plural: string
  plural_definite: string
  with_kon: string
}

interface Fixtures {
  verbs: VerbFixture[]
  nouns: NounFixture[]
  numbers: Record<string, string>
  chain: {
    input: { stem: string, plural: boolean, article: 'neutral' | 'near' | 'far', postposition: string }
    output: string
  }
}

export const fixtures = JSON.parse(readText('tests/fixtures/grammar.json')) as Fixtures

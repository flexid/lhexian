import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { createGrammar, readRules } from '../../../packages/lhx/src/index.ts'
import { formsOf, readWord } from '../../../shared/lexicon/forms.ts'
import { createLexicon } from '../../../shared/lexicon/search.ts'
import type { Lexicon } from '../../../shared/lexicon/search.ts'
import { checkWords } from '../../../tools/pdf/word-check.ts'

const root = join(import.meta.dirname, '../../..')
const readYaml = (path: string) => parse(readFileSync(join(root, path), 'utf8')) as unknown
const grammar = createGrammar(readRules(readYaml('language/grammar/rules.yaml')))

let lexicon: Lexicon

beforeAll(() => {
  // The real dictionary: the build is skipped when the language files did not change.
  execFileSync('node', ['scripts/build-lexicon.ts'], { cwd: root, stdio: 'ignore' })
  const directory = join(root, 'public/_lexicon')
  lexicon = createLexicon(async (file) => {
    const content = readFileSync(join(directory, file), 'utf8')
    return file.endsWith('.json') ? JSON.parse(content) : content
  })
}, 120_000)

/** The readings of a word as `lemma: part+part → headword`. */
async function read(word: string): Promise<string[]> {
  return (await readWord(lexicon, grammar, word)).map((reading) => {
    const parts = reading.analysis?.parts.map(part => part.text).join('+') ?? reading.lemma
    return `${reading.lemma}: ${parts} → ${reading.headwords.map(headword => headword.nl).join(', ')}`
  })
}

describe('readWord', () => {
  it('leads a noun with its whole chain to the base word', async () => {
    expect((await read('dirosenkon'))[0]).toBe('dir: dir+os+en+kon → vriend')
  })

  it('leads a verb form to its infinitive', async () => {
    expect((await read('drikkamos'))[0]).toBe('drikken: drikk+amos → drinken')
  })

  it('puts the word itself first when the dictionary has it', async () => {
    const readings = await readWord(lexicon, grammar, 'husa')
    expect(readings[0]!.lemma).toBe('husa')
    expect(readings[0]!.analysis).toBeUndefined()
  })

  it('reads a word at the start of a sentence', async () => {
    expect((await read('Pjørlenkeers'))[0]).toBe('pjør: pjør+l+en+keers → bier')
  })

  it('knows a small word from the rules', async () => {
    const readings = await readWord(lexicon, grammar, 'hade')
    expect(readings.some(reading => reading.analysis?.category === 'auxiliary')).toBe(true)
  })

  it('returns nothing for a word nobody knows', async () => {
    expect(await readWord(lexicon, grammar, 'zzzkwzzz')).toEqual([])
  })
})

describe('formsOf', () => {
  it('offers the base word of an inflected form', async () => {
    const forms = await formsOf(lexicon, grammar, 'drikkamos')
    expect(forms[0]).toMatchObject({ lemma: 'drikken', headwords: [{ nl: 'drinken', pos: 'verb' }] })
  })

  it('has nothing to add for a plain dictionary word or for more than one word', async () => {
    expect(await formsOf(lexicon, grammar, 'vagva')).toEqual([])
    expect(await formsOf(lexicon, grammar, 'kofe drikko')).toEqual([])
  })
})

interface Sentence { lhx: string }

/** Every Lhexian sentence in the examples and the phrasebook. */
function sentences(): string[] {
  const found: string[] = []
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) return value.forEach(walk)
    if (value && typeof value === 'object') {
      if (typeof (value as Sentence).lhx === 'string') found.push((value as Sentence).lhx)
      Object.values(value).forEach(walk)
    }
  }
  walk(readYaml('language/phrases/examples.yaml'))
  walk(readYaml('language/phrases/phrasebook.yaml'))
  return found
}

describe('the analyser', () => {
  it('reads every word of the examples and the phrasebook, apart from the ones we know about', async () => {
    const words = new Set<string>()
    for (const sentence of sentences()) {
      for (const token of grammar.tokenise(sentence)) if (token.word) words.add(token.text)
    }
    expect(words.size).toBeGreaterThan(150)

    const unread: string[] = []
    for (const word of words) {
      if ((await readWord(lexicon, grammar, word)).length === 0) unread.push(word)
    }
    const known = JSON.parse(readFileSync(join(root, 'tests/fixtures/analyser-unread-words.json'), 'utf8')) as string[]
    expect(unread.sort((a, b) => a.localeCompare(b))).toEqual(known)
    // A few hundred words against the whole dictionary: seconds on a fast machine, more on a busy one.
  }, 60_000)
})

describe('the page about contributing', () => {
  /** The Lhexian of a text, as the lessons mark it. A piece of a word, code and examples of files are left out. */
  function lhxOf(text: string): string[] {
    const prose = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '')
    return [...prose.matchAll(/:lhx\[([^\]]*)\](?!\{piece\})/g)].map(match => match[1]!)
  }

  it('shows no Lhexian that the language does not have', async () => {
    const texts = readdirSync(join(root, 'content'))
      .map(language => join(root, 'content', language, 'contribute'))
      .filter(folder => existsSync(folder))
      .flatMap(folder => readdirSync(folder).map(file => readFileSync(join(folder, file), 'utf8')))
    const lhx = texts.flatMap(lhxOf)
    expect(lhx.length).toBeGreaterThan(40)

    const { unknown } = await checkWords(lhx, lexicon, grammar, sentences())
    expect(unknown).toEqual([])
  })
})

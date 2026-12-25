import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { interfaceLocales, LHEXIAN_CODE } from '../../../i18n/locales.ts'
import { meaningsSchema, PATHS } from '../../../scripts/lexicon/sources.ts'
import { LOOKUP_LANGUAGES, SEARCH_LANGUAGES } from '../../../shared/lexicon/types.ts'

const root = join(import.meta.dirname, '../../..')

/** The language the dictionary is kept in: it needs no file of meanings. */
const DATA_LANGUAGE = 'nl'

/**
 * The languages a visitor reads meanings in: every interface language but the one the data is kept in and
 * Lhexian itself, whose site shows the meanings of the fallback language.
 */
const languages = interfaceLocales.map(locale => locale.code).filter(code => code !== DATA_LANGUAGE && code !== LHEXIAN_CODE)

const read = (code: string) => meaningsSchema.parse(parse(readFileSync(join(root, PATHS.meanings, `${code}.yaml`), 'utf8')))

describe('the basics in every interface language', () => {
  // That a file covers every basic word and phrase is checked by `pnpm lexicon:check`, which the tests of the
  // lexicon pipeline cover; here it is about which files must exist.
  it.each(languages)('%s has a file of meanings, and the dictionary can be searched in it', (code) => {
    expect(existsSync(join(root, PATHS.meanings, `${code}.yaml`)), `${PATHS.meanings}/${code}.yaml`).toBe(true)
    expect(LOOKUP_LANGUAGES as readonly string[]).toContain(code)
    expect(SEARCH_LANGUAGES as readonly string[]).toContain(code)
  })

  it('English, the fallback language, also says what the examples and the expressions of the lessons mean', () => {
    const english = read('en')
    const examples = parse(readFileSync(join(root, PATHS.examples), 'utf8')) as { sentences: { lhx: string }[] }[]
    const slang = parse(readFileSync(join(root, PATHS.slang), 'utf8')) as {
      expressions: Record<string, { lhx: string, literal_nl?: string }[]>
      dialogue: { lhx: string }[]
    }
    const expressions = Object.values(slang.expressions).flat()
    const sentences = [...examples.flatMap(chapter => chapter.sentences), ...expressions, ...slang.dialogue]
    expect(sentences.filter(sentence => !english.phrases[sentence.lhx]).map(sentence => sentence.lhx)).toEqual([])
    expect(expressions.filter(expression => expression.literal_nl && !english.literal?.[expression.lhx]).map(expression => expression.lhx)).toEqual([])
  })

  it.each(languages)('%s keeps the marks of a phrase that leaves something open or offers a choice', (code) => {
    const { phrases } = read(code)
    for (const [lhx, text] of Object.entries(phrases)) {
      for (const mark of ['…', ' / ', ' · ']) {
        if (lhx.includes(mark)) expect(text, `${code}: ${lhx}`).toContain(mark.trim())
      }
    }
  })
})

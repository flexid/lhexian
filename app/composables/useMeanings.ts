import { fallbackLocale } from '~~/i18n/locales'
import type { LookupLanguage } from '#shared/lexicon/types'

/** The language the language data is kept in: every word and phrase has its meaning in it. */
const DATA_LANGUAGE = 'nl'

/** A text with the language it is in, when that is not the language of the page. */
export interface Meaning<T = string> {
  value: T
  /** For the `lang` attribute: set when the text is not in the language of the page. */
  lang: string | undefined
}

type Translated<T> = Partial<Record<LookupLanguage, T>> | undefined

/**
 * What a word or a phrase means, in the language of the visitor. The language data is kept in Dutch; what the
 * basics mean in other languages is written by hand in `language/meanings/` and travels with them. A text
 * that the language of the visitor does not have yet is shown in the fallback language, or else in Dutch,
 * and is marked as such so that a screen reader reads it right.
 */
export function useMeanings() {
  const { locale } = useI18n()

  /** The languages to look in, in order. Dutch always has an answer. */
  const chain = computed(() => [...new Set([locale.value, fallbackLocale, DATA_LANGUAGE])])
  const mark = (code: string) => (code === locale.value ? undefined : code)

  /** The text in the first language of the chain that has it. */
  function pick<T>(dutch: T, translated: Translated<T>): Meaning<T> {
    for (const code of chain.value) {
      if (code === DATA_LANGUAGE) break
      const value = (translated as Record<string, T> | undefined)?.[code]
      if (value !== undefined) return { value, lang: mark(code) }
    }
    return { value: dutch, lang: mark(DATA_LANGUAGE) }
  }

  /** What a phrase, a sentence or a heading says. */
  const phrase = (dutch: string, translated: Translated<string>) => pick(dutch, translated)

  /** What a word of the dictionary means: every meaning in one language, the first being the usual one. */
  const word = (entry: { nl: string, tr?: Translated<string[]> }) => pick([entry.nl], entry.tr)

  /**
   * One language for a whole list, so that a round of questions is not asked in two languages: the first
   * language of the chain in which every item has a text.
   */
  function common(items: readonly { tr?: Translated<unknown> }[]): { code: string, lang: string | undefined } {
    const code = chain.value.find(candidate => candidate === DATA_LANGUAGE
      || items.every(item => (item.tr as Record<string, unknown> | undefined)?.[candidate] !== undefined)) ?? DATA_LANGUAGE
    return { code, lang: mark(code) }
  }

  return { pick, phrase, word, common }
}

/**
 * Interface languages of the site, sorted alphabetically by code.
 *
 * Adding an interface language takes two steps:
 *   1. add one line below;
 *   2. add the folder `content/<code>/` and the file `i18n/locales/<code>.json`.
 *
 * Lessons and pages that are not translated yet fall back to English, with a note that says so.
 */
import type { LocaleObject } from '@nuxtjs/i18n'

/** The code of Lhexian: two letters, like the other codes. No registry lists it. */
export const LHEXIAN_CODE = 'lx'

/**
 * The name of a language in that language, with a capital: what a language chooser shows. It comes from the
 * language data of the platform, so no list of names has to be kept here.
 */
function endonym(code: string): string {
  const name = new Intl.DisplayNames([code], { type: 'language' }).of(code) ?? code
  return name.charAt(0).toLocaleUpperCase(code) + name.slice(1)
}

/** An interface language whose code is also its BCP 47 tag and the name of its message file. */
function language(code: string): LocaleObject {
  // The module derives the type of a code from this very list, so the list cannot be typed with it.
  return { code, language: code, name: endonym(code), file: `${code}.json` } as LocaleObject
}

/**
 * Per language:
 *   code      short code, used as the URL prefix;
 *   language  BCP 47 language tag, used for `lang` and `hreflang`;
 *   name      name of the language in the language itself;
 *   file      message file inside `i18n/locales/`.
 */
export const interfaceLocales: LocaleObject[] = [
  ...['de', 'en', 'es', 'fr'].map(language),
  // Lhexian itself. No platform knows its name, so it is written here, as the language writes it.
  { ...language(LHEXIAN_CODE), name: 'Lhexian' },
  language('nl'),
]

/**
 * The language whose conventions format numbers, dates and the names of languages for an interface language.
 * Lhexian has none that a platform knows, so its site borrows those of the fallback language.
 */
export function formatLocale(code: string): string {
  return code === LHEXIAN_CODE ? fallbackLocale : code
}

/** Locale used when the visitor's language is not available, and as fallback for missing messages. */
export const fallbackLocale = 'en'

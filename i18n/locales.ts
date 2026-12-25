/**
 * Interface languages of the site, sorted alphabetically by code.
 *
 * Adding an interface language takes two steps:
 *   1. add one line below;
 *   2. add the folder `content/<code>/` and the file `i18n/locales/<code>.json`.
 *
 * Lessons that are not translated yet fall back to English.
 */
import type { LocaleObject } from '@nuxtjs/i18n'

/**
 * Per language:
 *   code      short code, used as the URL prefix;
 *   language  BCP 47 language tag, used for `lang` and `hreflang`;
 *   name      name of the language in the language itself;
 *   file      message file inside `i18n/locales/`.
 */
export const interfaceLocales: LocaleObject[] = [
  { code: 'en', language: 'en', name: 'English', file: 'en.json' },
  { code: 'nl', language: 'nl', name: 'Nederlands', file: 'nl.json' },
]

/** Locale used when the visitor's language is not available, and as fallback for missing messages. */
export const fallbackLocale = 'en'

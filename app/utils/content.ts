import { fallbackLocale } from '~~/i18n/locales'

/** The language all content is first written in: the last resort when a text has no translation. */
export const CONTENT_SOURCE_LOCALE = 'nl'

/**
 * The languages to look in for a piece of content, in order: the language of the visitor, then the fallback
 * language, then the language the content was written in. Only languages that have the content are kept.
 */
export function contentChain(locale: string, available: string[]): string[] {
  return [...new Set([locale, fallbackLocale, CONTENT_SOURCE_LOCALE])].filter(code => available.includes(code))
}

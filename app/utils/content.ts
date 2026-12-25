import { fallbackLocale } from '~~/i18n/locales'
import { languageChain } from '#shared/content/chain'

/** The language all content is first written in: the last resort when a text has no translation. */
export const CONTENT_SOURCE_LOCALE = 'nl'

/** The languages to look in for a piece of content, in order. Only languages that have the content are kept. */
export function contentChain(locale: string, available: string[]): string[] {
  return languageChain(locale, fallbackLocale, CONTENT_SOURCE_LOCALE, available)
}

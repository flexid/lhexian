/**
 * The languages to look in for a piece of content, in order: the language of the visitor, then the fallback
 * language, then the language the content was written in. Only languages that have the content are kept.
 */
export function languageChain(locale: string, fallback: string, source: string, available: readonly string[]): string[] {
  return [...new Set([locale, fallback, source])].filter(code => available.includes(code))
}

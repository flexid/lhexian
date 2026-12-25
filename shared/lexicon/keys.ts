/**
 * Search keys. The lexicon build and the client must agree on how a word is turned into a key,
 * so both import this file.
 */

/** Letters that do not decompose under NFD, mapped to their plain spelling. */
const PLAIN_SPELLING: Record<string, string> = {
  ø: 'eu', // the Lhexian ø sounds like, and is elsewhere written as, eu
  æ: 'ae',
  œ: 'oe',
  ß: 'ss',
  ł: 'l',
  đ: 'd',
}

/**
 * Turns a word into its search key: lower case, no diacritics, no hyphens, spaces or punctuation.
 * `café` and `cafe` share the key `cafe`; the postposition `-til` has the key `til`.
 */
export function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[øæœßłđ]/g, letter => PLAIN_SPELLING[letter] ?? letter)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
}

/**
 * All keys under which a Lhexian word is indexed. A word with ø is also found when the visitor
 * types a plain o (`pjor`), next to the regular key with eu (`pjeur`).
 */
export function lhxKeys(word: string): string[] {
  const key = normalizeKey(word)
  if (!/ø/i.test(word)) return [key]
  const withPlainO = normalizeKey(word.replace(/ø/gi, 'o'))
  return withPlainO === key ? [key] : [key, withPlainO]
}

/**
 * Order of headwords in the hand-made YAML files and in the shards:
 * by search key first, then by the word as written, so the order never depends on a locale.
 */
export function compareHeadwords(a: string, b: string): number {
  const keyA = normalizeKey(a)
  const keyB = normalizeKey(b)
  if (keyA !== keyB) return keyA < keyB ? -1 : 1
  if (a === b) return 0
  return a < b ? -1 : 1
}

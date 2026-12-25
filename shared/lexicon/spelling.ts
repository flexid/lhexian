/**
 * The spelling and punctuation rules of Lhexian, as stated under `orthography.rules` in
 * `language/grammar/rules.yaml`. Used by the lexicon validation and by the interface.
 */

export type SpellingRule
  = | 'letters-not-used'
    | 'w-only-after-k'
    | 'o-slash-only-in-pjor'
    | 'y-only-in-diphthong-or-after-l-n-p'
    | 'j-not-after-l-n-p'
    | 'ei-before-r'
    | 'no-closing-mark'
    | 'opening-mark-needs-full-stop'
    | 'characters'

export interface SpellingOptions {
  /** Letters the language does not use (`orthography.not_used` in rules.yaml). */
  notUsed: readonly string[]
  /** Words that may carry a w that does not follow a k (regional words). */
  wExceptions?: ReadonlySet<string>
}

/** The only word that keeps its ø, and with it the j after p. */
const O_SLASH_WORD = 'pjør'

/**
 * Checks one Lhexian word (a dictionary form, not a sentence).
 * Returns the rules it breaks; an empty list means the word is spelled correctly.
 */
export function checkWord(word: string, options: SpellingOptions): SpellingRule[] {
  const broken = new Set<SpellingRule>()
  // A leading hyphen marks a postposition; it is not part of the spelling.
  const letters = word.replace(/^-/, '')

  // Lower-case letters and ø, with single hyphens inside (tiez-okto).
  if (!/^[a-zø]+(-[a-zø]+)*$/.test(letters)) broken.add('characters')
  if (/[?!]/.test(word)) broken.add('no-closing-mark')

  if (options.notUsed.some(letter => letters.includes(letter))) broken.add('letters-not-used')

  // w only after k, and in a handful of regional words.
  if (/(^|[^k])w/.test(letters) && !options.wExceptions?.has(letters)) broken.add('w-only-after-k')

  // ø only in pjør; everything below is judged with that word taken out.
  const withoutPjor = letters.split(O_SLASH_WORD).join('')
  if (withoutPjor.includes('ø')) broken.add('o-slash-only-in-pjor')

  // y in a diphthong (ey, uy, oy, ay) and after l, n, p; j everywhere else.
  if (/(^|[^aeoulnp])y/.test(withoutPjor)) broken.add('y-only-in-diphthong-or-after-l-n-p')
  if (/[lnp]j/.test(withoutPjor)) broken.add('j-not-after-l-n-p')

  // Before r write ei, not ey.
  if (withoutPjor.includes('eyr')) broken.add('ei-before-r')

  return [...broken]
}

/**
 * Checks the punctuation of a Lhexian phrase or sentence: a question or exclamation carries one mark only,
 * inverted and in front, and closes with a plain full stop. A closing ? or ! does not exist.
 */
export function checkPunctuation(sentence: string): SpellingRule[] {
  const broken = new Set<SpellingRule>()
  if (/[?!]/.test(sentence)) broken.add('no-closing-mark')

  // Every part that opens with ¿ or ¡ must run up to a full stop.
  for (const part of sentence.split(/(?=[¿¡])/)) {
    if (/^[¿¡]/.test(part) && !/\.\s*(\S.*)?$/.test(part)) broken.add('opening-mark-needs-full-stop')
  }
  return [...broken]
}

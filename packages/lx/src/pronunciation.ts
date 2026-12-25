/**
 * Pronunciation: syllables, stress, a respelling in Dutch letters and an approximate IPA.
 *
 * The sounds come from `orthography.graphemes` in the rules. The stress follows the three steps of the manual:
 * -pifp takes it, otherwise a doubled vowel, otherwise the syllable before the last.
 */
import type { Rules } from './rules.ts'

export interface Pronunciation {
  /** The syllables in Lhexian spelling. */
  syllables: string[]
  /** Index of the stressed syllable. */
  stress: number
  /** Dutch-style respelling with the stressed syllable in capitals: "ba-DJOR-len". */
  respelling: string
  /** Approximate IPA with a stress mark: "baː.ˈdʒɔr.lɛn". */
  ipa: string
}

interface Unit {
  /** The letters as written. */
  text: string
  vowel: boolean
}

interface Syllable {
  onset: Unit[]
  nucleus?: Unit
  coda: Unit[]
}

const VOWELS = 'aeiouø'
const isVowel = (letter: string | undefined) => letter !== undefined && VOWELS.includes(letter)

/** Two letters that are one consonant. */
const CONSONANT_PAIRS = ['zh', 'dj', 'sj', 'tj', 'kw']
/** Two letters that are one vowel sound, apart from the pairs with y and the doubled vowels. */
const VOWEL_PAIRS = ['ie', 'eu', 'au', 'oa', 'ei']
/** The doubled vowels that pull the stress towards them. */
const STRESS_PULLERS = ['aa', 'ee', 'oo', 'ie']
/** The suffix that always takes the stress. */
const STRESS_TAKER = 'pifp'
/** Consonants that can stand before l or r at the start of a syllable: mo-dre, spra-blo. */
const CLUSTER_STARTS = 'bdfgkptv'

/** Cuts a word into its sounds: "badjor" → b, a, dj, o, r. */
function toUnits(word: string): Unit[] {
  const units: Unit[] = []
  let index = 0
  while (index < word.length) {
    const letter = word[index]!
    const next = word[index + 1]
    const pair = word.slice(index, index + 2)

    if (isVowel(letter)) {
      const afterPair = word[index + 2]
      const long
        = (next === letter)
          || VOWEL_PAIRS.includes(pair)
          // A vowel and y are one sound, unless the y starts the next syllable: de-yne is "dey-ne", ma-yo is not "may-o".
          || (next === 'y' && letter !== 'i' && letter !== 'ø' && !isVowel(afterPair))
      units.push({ text: long ? pair : letter, vowel: true })
      index += long ? 2 : 1
    }
    else if (CONSONANT_PAIRS.includes(pair) || (pair === 'lh' && index === 0)) {
      units.push({ text: pair, vowel: false })
      index += 2
    }
    else if (letter === 'x') {
      // Only the name of the language has an x.
      units.push({ text: 'k', vowel: false }, { text: 's', vowel: false })
      index += 1
    }
    else {
      units.push({ text: letter, vowel: false })
      index += 1
    }
  }
  return units
}

/** Groups the sounds into syllables. One consonant goes to the next syllable, and so does a pair like dr or bl. */
function toSyllables(units: Unit[]): Syllable[] {
  const syllables: Syllable[] = []
  let pending: Unit[] = []
  for (const unit of units) {
    if (!unit.vowel) {
      pending.push(unit)
      continue
    }
    const previous = syllables.at(-1)
    if (!previous) {
      syllables.push({ onset: pending, nucleus: unit, coda: [] })
    }
    else {
      const last = pending.at(-1)
      const beforeLast = pending.at(-2)
      const cluster = beforeLast && last && beforeLast.text.length === 1 && CLUSTER_STARTS.includes(beforeLast.text) && (last.text === 'l' || last.text === 'r')
      const onsetLength = Math.min(pending.length, cluster ? 2 : 1)
      previous.coda = pending.slice(0, pending.length - onsetLength)
      syllables.push({ onset: pending.slice(pending.length - onsetLength), nucleus: unit, coda: [] })
    }
    pending = []
  }
  const last = syllables.at(-1)
  if (last) last.coda = pending
  else if (pending.length) syllables.push({ onset: pending, coda: [] })
  return syllables
}

function stressedSyllable(word: string, syllables: Syllable[]): number {
  if (word.endsWith(STRESS_TAKER)) return syllables.length - 1
  for (let index = syllables.length - 1; index >= 0; index--) {
    if (STRESS_PULLERS.includes(syllables[index]!.nucleus?.text ?? '')) return index
  }
  return Math.max(0, syllables.length - 2)
}

const text = (syllable: Syllable) => [...syllable.onset, ...(syllable.nucleus ? [syllable.nucleus] : []), ...syllable.coda].map(unit => unit.text).join('')

/** Vowels a Dutch reader would read differently, in Dutch letters. */
const DUTCH_VOWELS: Record<string, string> = { u: 'oe', uu: 'oe', ø: 'eu', ey: 'ei', uy: 'oej', oy: 'oi', ay: 'ai', ii: 'ie' }

/** "ei" before r is the long è of eirbizzem; anywhere else it sounds like ey. */
function beforeR(syllable: Syllable, next: Syllable | undefined): boolean {
  return (syllable.coda[0] ?? next?.onset[0])?.text === 'r'
}
const DUTCH_CONSONANTS: Record<string, string> = { zh: 'zj', y: 'j' }

function respell(syllables: Syllable[], stress: number): string {
  return syllables.map((syllable, index) => {
    const open = syllable.coda.length === 0
    const next = syllables[index + 1]
    const stressed = index === stress && syllables.length > 1
    let vowel = syllable.nucleus?.text ?? ''
    // An i at the end of a syllable is long, and Dutch writes that as "ie". Before another vowel it stays as it is.
    if (vowel === 'i' && open && (!next || next.onset.length > 0)) vowel = 'ie'
    // A stressed e that is a syllable by itself would be read as a mute e.
    else if (vowel === 'e' && open && stressed && syllable.onset.length === 0) vowel = 'ee'
    else if (vowel === 'ei' && beforeR(syllable, next)) vowel = 'è'
    else vowel = DUTCH_VOWELS[vowel] ?? vowel
    const consonants = (units: Unit[]) => units.map(unit => DUTCH_CONSONANTS[unit.text] ?? unit.text).join('')
    const spelled = consonants(syllable.onset) + vowel + consonants(syllable.coda)
    return stressed ? spelled.toUpperCase() : spelled
  }).join('-')
}

/** Vowels by themselves: short in a closed syllable, long in an open one. */
const SHORT_VOWELS: Record<string, string> = { a: 'ɑ', e: 'ɛ', i: 'ɪ', o: 'ɔ' }
const LONG_VOWELS: Record<string, string> = { a: 'aː', e: 'eː', i: 'i', o: 'oː', aa: 'aː', ee: 'eː', oo: 'oː', ie: 'iː', ii: 'iː', uu: 'uː' }

function toIpa(rules: Rules, syllables: Syllable[], stress: number): string {
  const sound = (key: string) => rules.graphemes[key]?.ipa
  return syllables.map((syllable, index) => {
    const previous = syllables[index - 1]
    const next = syllables[index + 1]
    const last = index === syllables.length - 1
    const open = syllable.coda.length === 0
    const written = syllable.nucleus?.text ?? ''

    let vowel: string
    if (written === 'e' && open && last && (syllables.length > 1 || syllable.onset.length > 0)) vowel = sound('final_e') ?? 'ə'
    else if (written === 'ei') vowel = beforeR(syllable, next) ? 'ɛː' : (sound('ey') ?? 'ɛi')
    else if (written in SHORT_VOWELS) vowel = (open ? LONG_VOWELS : SHORT_VOWELS)[written]!
    else vowel = LONG_VOWELS[written] ?? sound(written) ?? written

    const consonants = (units: Unit[], place: 'onset' | 'coda') => {
      let result = ''
      for (let position = 0; position < units.length; position++) {
        const unit = units[position]!.text
        const before = units[position - 1]?.text ?? (place === 'onset' ? previous?.coda.at(-1)?.text : undefined)
        const after = units[position + 1]?.text ?? (place === 'coda' ? next?.onset[0]?.text : undefined)
        // n and y are one sound, written where the y stands.
        if (unit === 'n' && after === 'y') continue
        if (unit === 'y') result += before === 'n' ? (sound('ny') ?? 'ɲ') : 'j'
        // ng at the end of a syllable is one sound, as in Dutch.
        else if (place === 'coda' && unit === 'n' && units[position + 1]?.text === 'g') {
          result += 'ŋ'
          position++
        }
        else result += sound(unit) ?? unit
      }
      return result
    }

    const mark = index === stress && syllables.length > 1 ? 'ˈ' : ''
    return mark + consonants(syllable.onset, 'onset') + vowel + consonants(syllable.coda, 'coda')
  }).join('.')
}

/** The pronunciation of one word. */
export function pronounce(rules: Rules, word: string): Pronunciation {
  const clean = word.trim().toLowerCase().replace(/[^\p{L}]/gu, '')
  const syllables = toSyllables(toUnits(clean))
  const stress = stressedSyllable(clean, syllables)
  return {
    syllables: syllables.map(text),
    stress,
    respelling: respell(syllables, stress),
    ipa: toIpa(rules, syllables, stress),
  }
}

/** The words of a text, without punctuation. A hyphen separates words: "tiez-eno" is said as two. */
function spokenWords(phrase: string): string[] {
  return phrase.split(/[^\p{L}]+/u).filter(Boolean)
}

/** The respelling of a whole phrase, word by word. */
export function respellPhrase(rules: Rules, phrase: string): string {
  return spokenWords(phrase).map(word => pronounce(rules, word).respelling).join(' ')
}

/** The approximate IPA of a whole phrase, word by word. */
export function ipaPhrase(rules: Rules, phrase: string): string {
  return spokenWords(phrase).map(word => pronounce(rules, word).ipa).join(' ')
}

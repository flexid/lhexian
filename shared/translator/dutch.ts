/**
 * What the rough translator knows about Dutch: how a text splits into sentences and words, which small words
 * carry grammar, and how an inflected form leads back to the word a dictionary lists.
 *
 * The reductions are simple on purpose. They propose candidates; the caller keeps the ones the dictionary has.
 */
import type { Person } from '../../packages/lhx/src/index.ts'

export interface DutchWord {
  /** The word as typed. */
  text: string
  lower: string
  /** A comma, a semicolon or a colon stood before the word. */
  commaBefore: boolean
}

export interface DutchSentence {
  /** The sentence as typed, with its closing mark. */
  source: string
  words: DutchWord[]
  /** How the sentence ends; empty for a loose phrase without a closing mark. */
  mark: '.' | '?' | '!' | ''
  /** True when the sentence starts with a capital. */
  capital: boolean
}

const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu

/** Splits a text into sentences, and every sentence into words. */
export function splitDutch(text: string): DutchSentence[] {
  const sentences: DutchSentence[] = []
  for (const [chunk] of text.matchAll(/[^.!?…\n]+[.!?…]*/gu)) {
    const source = chunk.trim()
    const words: DutchWord[] = []
    let end = 0
    for (const found of source.matchAll(WORD)) {
      const between = source.slice(end, found.index)
      words.push({ text: found[0], lower: found[0].toLowerCase().replace('’', '\''), commaBefore: words.length > 0 && /[,;:]/.test(between) })
      end = found.index + found[0].length
    }
    if (words.length === 0) continue
    const closing = /[.!?…]+$/.exec(source)?.[0] ?? ''
    const mark = closing.includes('?') ? '?' : closing.includes('!') ? '!' : closing ? '.' : ''
    sentences.push({ source, words, mark, capital: /^\p{Lu}/u.test(words[0]!.text) })
  }
  return sentences
}

/** The pronouns, with the person they stand for and whether they can be the one who does it. */
export const PRONOUNS: Record<string, { person: Person, subject: boolean }> = {
  ik: { person: 'jo', subject: true },
  mij: { person: 'jo', subject: false },
  me: { person: 'jo', subject: false },
  jij: { person: 'du', subject: true },
  je: { person: 'du', subject: true },
  u: { person: 'du', subject: true },
  jou: { person: 'du', subject: false },
  hij: { person: 'hen', subject: true },
  zij: { person: 'hen', subject: true },
  ze: { person: 'hen', subject: true },
  het: { person: 'hen', subject: true },
  hem: { person: 'hen', subject: false },
  haar: { person: 'hen', subject: false },
  wij: { person: 'nos', subject: true },
  we: { person: 'nos', subject: true },
  ons: { person: 'nos', subject: false },
  jullie: { person: 'jullos', subject: true },
  hen: { person: 'elyos', subject: false },
  hun: { person: 'elyos', subject: false },
}

/** Pronouns that mean one person or several; the verb decides. */
export const ONE_OR_MANY = new Set(['zij', 'ze'])

/** The words that say whose something is. */
export const POSSESSIVES: Record<string, Person> = {
  'mijn': 'jo',
  'm\'n': 'jo',
  'jouw': 'du',
  'je': 'du',
  'uw': 'du',
  'zijn': 'hen',
  'haar': 'hen',
  'ons': 'nos',
  'onze': 'nos',
  'jullie': 'jullos',
  'hun': 'elyos',
}

/** The articles and the pointing words, with what they become behind the noun. */
export const DETERMINERS: Record<string, 'neutral' | 'near' | 'far' | 'indefinite'> = {
  de: 'neutral',
  het: 'neutral',
  een: 'indefinite',
  deze: 'near',
  dit: 'near',
  die: 'far',
  dat: 'far',
}

/** Words before which a noun follows for certain. */
export const SURE_DETERMINERS = new Set(['de', 'een', 'mijn', 'm\'n', 'jouw', 'uw', 'onze', 'hun', 'geen'])

/** Words that say when; they open the sentence. */
export const TIME_WORDS = new Set([
  'vandaag', 'morgen', 'gisteren', 'nu', 'straks', 'vanavond', 'vanmorgen', 'vanmiddag', 'vannacht', 'overmorgen', 'eergisteren', 'later',
  'vroeger', 'binnenkort',
])

/** Words that join two sentences of equal weight. */
export const COORDINATORS = new Set(['en', 'of', 'maar', 'want', 'dus'])

/** A preposition before a whole clause reads as the conjunction next to it. */
export const PREPOSITION_AS_CONJUNCTION: Record<string, string> = { tot: 'totdat', voor: 'voordat', na: 'nadat' }

/** A verb with a fixed small word is listed under another word: "houden van" under "beminnen". */
export const PHRASAL_VERBS: Record<string, { with: string, headword: string }> = {
  houden: { with: 'van', headword: 'beminnen' },
  hebben: { with: 'nodig', headword: 'hoeven' },
}

const VOWELS = 'aeiouy'
const isVowel = (letter?: string) => letter !== undefined && VOWELS.includes(letter)
const unique = (values: string[]) => [...new Set(values.filter(value => value.length > 1))]

/**
 * The spellings of the word a base was cut from: "katt" (from katten) is kat, "man" (from manen) is maan,
 * "huiz" (from huizen) is huis.
 */
function baseVariants(base: string): string[] {
  const last = base.at(-1)
  const before = base.at(-2)
  const third = base.at(-3)
  if (last === before && !isVowel(last)) return unique([base.slice(0, -1)])
  const hard = last === 'z' ? 's' : last === 'v' ? 'f' : last
  const variants: string[] = []
  // A single vowel in an open syllable was long: it doubles when the syllable closes.
  if (!isVowel(last) && before !== undefined && 'aeou'.includes(before) && !isVowel(third)) variants.push(base.slice(0, -1) + before + hard)
  variants.push(base.slice(0, -1) + hard)
  return unique(variants)
}

/** The singulars a plural can come from. Empty when the word does not look like a plural. */
export function nounBases(word: string): string[] {
  const bases: string[] = []
  if (word.endsWith('eren')) bases.push(word.slice(0, -4))
  if (word.endsWith('ën')) bases.push(word.slice(0, -2))
  else if (word.endsWith('en')) bases.push(...baseVariants(word.slice(0, -2)))
  if (word.endsWith('\'s')) bases.push(word.slice(0, -2))
  else if (word.endsWith('s') && word.length > 3) bases.push(word.slice(0, -1))
  return unique(bases)
}

/** The bases of a quality with the ending -e: grote → groot. */
export function adjectiveBases(word: string): string[] {
  return word.endsWith('e') && word.length > 3 ? baseVariants(word.slice(0, -1)) : []
}

/** The bases of a comparative: duurder → duur, groter → groot. */
export function comparativeBases(word: string): string[] {
  if (!word.endsWith('er') || word.length < 5) return []
  const base = word.slice(0, -2)
  return unique([...(base.endsWith('rd') ? [base.slice(0, -1)] : []), ...baseVariants(base)])
}

export interface VerbReading {
  /** The whole verb. */
  lemma: string
  tense: 'present' | 'past' | 'participle'
  /** The form: the bare stem (ik werk), with -t (hij werkt), or with -en (wij werken, and the whole verb). */
  shape: 'stem' | 't' | 'en'
  /** True for a form from the list of verbs that go their own way. */
  listed: boolean
}

/** The whole verbs a stem can belong to: werk → werken, loop → lopen, zit → zitten, geef → geven, ga → gaan. */
function infinitivesOf(stem: string): string[] {
  if (stem.length < 2) return []
  const last = stem.at(-1)!
  const before = stem.at(-2)
  const third = stem.at(-3)
  const found = [`${stem}en`]
  if (isVowel(last)) {
    if (stem.endsWith('oe') || stem.endsWith('ie')) found.push(`${stem}n`)
    if (last === 'a' && !isVowel(before)) found.push(`${stem}an`)
    return found
  }
  const soft = last === 'f' ? 'v' : last === 's' ? 'z' : last
  if (isVowel(before) && !isVowel(third)) found.push(`${stem}${last}en`)
  if (isVowel(before) && before === third) found.push(`${stem.slice(0, -2)}${soft}en`, `${stem.slice(0, -2)}${last}en`)
  if (soft !== last) found.push(`${stem.slice(0, -1)}${soft}en`)
  return unique(found)
}

/**
 * Common verbs that go their own way: the forms of the present that no rule gives, the past of one and of
 * several, and the participle.
 */
const IRREGULAR: Record<string, string> = {
  zijn: 'ben:stem bent:t is:t | was waren | geweest',
  hebben: 'heb:stem hebt:t heeft:t | had hadden | gehad',
  zullen: 'zal:stem zult:t | zou zouden |',
  kunnen: 'kan:stem kunt:t | kon konden | gekund',
  moeten: 'moet:stem | moest moesten | gemoeten',
  willen: 'wil:stem wilt:t | wilde wilden | gewild',
  mogen: 'mag:stem | mocht mochten | gemogen',
  worden: 'word:stem wordt:t | werd werden | geworden',
  weten: 'weet:stem | wist wisten | geweten',
  houden: 'hou:stem houd:stem houdt:t | hield hielden | gehouden',
  gaan: 'ga:stem gaat:t | ging gingen | gegaan',
  staan: 'sta:stem staat:t | stond stonden | gestaan',
  slaan: 'sla:stem slaat:t | sloeg sloegen | geslagen',
  doen: 'doe:stem doet:t | deed deden | gedaan',
  zien: 'zie:stem ziet:t | zag zagen | gezien',
  komen: 'kom:stem komt:t | kwam kwamen | gekomen',
  geven: '| gaf gaven | gegeven',
  nemen: '| nam namen | genomen',
  eten: '| at aten | gegeten',
  drinken: '| dronk dronken | gedronken',
  zeggen: '| zei zeiden | gezegd',
  kopen: '| kocht kochten | gekocht',
  denken: '| dacht dachten | gedacht',
  brengen: '| bracht brachten | gebracht',
  zoeken: '| zocht zochten | gezocht',
  vinden: '| vond vonden | gevonden',
  lopen: '| liep liepen | gelopen',
  slapen: '| sliep sliepen | geslapen',
  lezen: '| las lazen | gelezen',
  schrijven: '| schreef schreven | geschreven',
  spreken: '| sprak spraken | gesproken',
  krijgen: '| kreeg kregen | gekregen',
  blijven: '| bleef bleven | gebleven',
  kijken: '| keek keken | gekeken',
  laten: '| liet lieten | gelaten',
  zitten: '| zat zaten | gezeten',
  liggen: '| lag lagen | gelegen',
  vragen: '| vroeg vroegen | gevraagd',
  helpen: '| hielp hielpen | geholpen',
  beginnen: '| begon begonnen | begonnen',
  vergeten: '| vergat vergaten | vergeten',
  begrijpen: '| begreep begrepen | begrepen',
  rijden: '| reed reden | gereden',
  vallen: '| viel vielen | gevallen',
  roepen: '| riep riepen | geroepen',
  zingen: '| zong zongen | gezongen',
  zwemmen: '| zwom zwommen | gezwommen',
  sterven: '| stierf stierven | gestorven',
  dragen: '| droeg droegen | gedragen',
  breken: '| brak braken | gebroken',
  sluiten: '| sloot sloten | gesloten',
  vliegen: '| vloog vlogen | gevlogen',
  winnen: '| won wonnen | gewonnen',
  verliezen: '| verloor verloren | verloren',
  kiezen: '| koos kozen | gekozen',
  trekken: '| trok trokken | getrokken',
  vechten: '| vocht vochten | gevochten',
  hangen: '| hing hingen | gehangen',
  vangen: '| ving vingen | gevangen',
  bieden: '| bood boden | geboden',
  schieten: '| schoot schoten | geschoten',
  stelen: '| stal stalen | gestolen',
  heten: '| heette heetten | geheten',
}

const LISTED = new Map<string, VerbReading[]>()

function list(form: string, reading: Omit<VerbReading, 'listed'>) {
  if (!form) return
  LISTED.set(form, [...(LISTED.get(form) ?? []), { ...reading, listed: true }])
}

for (const [lemma, forms] of Object.entries(IRREGULAR)) {
  const [present, past, participle] = forms.split('|').map(part => part.trim())
  for (const item of present!.split(' ').filter(Boolean)) {
    const [form, shape] = item.split(':')
    list(form!, { lemma, tense: 'present', shape: shape as 'stem' | 't' })
  }
  const [one, several] = past!.split(' ')
  list(one ?? '', { lemma, tense: 'past', shape: 'stem' })
  list(several ?? '', { lemma, tense: 'past', shape: 'en' })
  list(participle!, { lemma, tense: 'participle', shape: 'stem' })
  list(lemma, { lemma, tense: 'present', shape: 'en' })
}

/** The Dutch verbs the translator treats in a way of their own. */
export const LISTED_VERBS = new Set(Object.keys(IRREGULAR))

/**
 * Every way a word can be a form of a verb. A form from the list stands first; a form that ends in -en can
 * also be an ordinary whole verb, so it keeps its other readings.
 */
export function verbReadings(word: string): VerbReading[] {
  const listed = LISTED.get(word) ?? []
  if (listed.length > 0 && !listed.some(reading => reading.shape === 'en')) return listed
  const readings = [...listed]
  const add = (lemmas: string[], tense: VerbReading['tense'], shape: VerbReading['shape']) => {
    for (const lemma of lemmas) {
      if (!readings.some(reading => reading.lemma === lemma && reading.tense === tense && reading.shape === shape)) {
        readings.push({ lemma, tense, shape, listed: false })
      }
    }
  }
  if (word.endsWith('en')) add([word], 'present', 'en')
  if (/[dt]e$/.test(word)) add(infinitivesOf(word.slice(0, -2)), 'past', 'stem')
  if (/[dt]en$/.test(word)) add(infinitivesOf(word.slice(0, -3)), 'past', 'en')
  const weak = /^ge(.+)[dt]$/.exec(word)
  if (weak) add(infinitivesOf(weak[1]!), 'participle', 'stem')
  const strong = /^ge(.+en)$/.exec(word)
  if (strong) add([strong[1]!], 'participle', 'stem')
  if (/^(be|ver|ont|her).+[dt]$/.test(word)) add(infinitivesOf(word.slice(0, -1)), 'participle', 'stem')
  if (!word.endsWith('en')) {
    add(infinitivesOf(word), 'present', 'stem')
    if (word.endsWith('aat')) add(infinitivesOf(word.slice(0, -2)), 'present', 't')
    else if (word.endsWith('t')) add(infinitivesOf(word.slice(0, -1)), 'present', 't')
  }
  return readings
}

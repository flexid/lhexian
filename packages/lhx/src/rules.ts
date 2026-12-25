/**
 * The part of `language/grammar/rules.yaml` the engine works with, in a typed form.
 *
 * `readRules` takes the parsed YAML and picks out what the engine needs. Endings, suffixes, small words and
 * numbers follow the file by themselves. The recipes that the file gives as a sentence ("stem + ade") are read
 * here as well, so a changed recipe either works or fails loudly: it is never ignored in silence.
 */

export const PERSONS = ['jo', 'du', 'hen', 'nos', 'jullos', 'elyos'] as const
export type Person = typeof PERSONS[number]

export const ARTICLES = ['neutral', 'near', 'far'] as const
export type Article = typeof ARTICLES[number]

export const VERB_CLASSES = ['do', 'feel'] as const
export type VerbClass = typeof VERB_CLASSES[number]

export const TENSES = [
  'present',
  'past',
  'perfect',
  'pluperfect',
  'future',
  'future_perfect',
  'conditional',
  'conditional_perfect',
] as const
export type Tense = typeof TENSES[number]

/** How a tense is made: with the personal endings, with one suffix, or with helper words before a fixed form. */
export type TenseRecipe
  = | { kind: 'endings' }
    | { kind: 'suffix', suffix: string }
    | { kind: 'helpers', helpers: string[], form: 'participle' | 'infinitive' }

export const COMPARISONS = ['more', 'less', 'equal'] as const
export type Comparison = typeof COMPARISONS[number]

export interface Grapheme {
  /** Approximate IPA. */
  ipa: string
  /** A hint in Dutch: the sound in a Dutch word. */
  nl: string
}

export interface Postposition {
  /** The postposition without its hyphen. */
  lhx: string
  /** Meaning in Dutch. */
  nl: string
  /** One of the eight a learner meets first. */
  main: boolean
}

export interface Pronoun {
  person: Person
  nl: string
  lhx: string
  possessive: string
  independent: string
}

export interface VerbClassRules {
  infinitiveEnding: string
  participle: string
  progressive: string
}

export interface IrregularVerb {
  /** One form for all persons. */
  present: string
  past: string
  participle: string
}

export interface Rules {
  /** The name of the language in the language itself. */
  endonym: string
  graphemes: Record<string, Grapheme>
  nouns: {
    indefinite: string
    definite: Record<Article, string>
    plural: { afterConsonant: string, afterVowel: string }
    feminine: string
  }
  postpositions: Postposition[]
  pronouns: Pronoun[]
  reflexive: string
  demonstratives: { this: string, that: string }
  /** Lhexian question word → Dutch. */
  questionWords: Record<string, string>
  /** Lhexian conjunction → Dutch. */
  conjunctions: Record<string, string>
  verbs: {
    classes: Record<VerbClass, VerbClassRules>
    presentEndings: Record<Person, string>
    tenses: Record<Tense, TenseRecipe>
    /** Lhexian helper word → Dutch. */
    auxiliaries: Record<string, string>
    /** The word that forbids: before the stem in a prohibition, before the verb in a denial. */
    negation: string
    optativeSuffix: string
    hortativeSuffix: string
    /** The verb that carries the person in the progressive. */
    progressiveHelper: string
    /** The word that makes a verb passive or reflexive. */
    passive: string
    /** The postposition of the one who does it in a passive sentence, without its hyphen. */
    passiveAgent: string
    irregular: Record<string, IrregularVerb>
    modals: string[]
  }
  existential: { present: string, past: string }
  syntax: {
    /** The word that closes a question with yes or no for an answer. */
    questionTag: string
    /** The word that closes a denial with "at all". */
    atAll: string
    /** The two words around a quality in a comparison: "mas … ke", "menos … ke", "tan … komo". */
    comparison: Record<Comparison, [string, string]>
  }
  adjectives: { fromNoun: string, superlative: string }
  numbers: {
    units: string[]
    ten: string
    hundred: string
    thousand: string
    million: string
    ordinalSuffix: string
    first: string
    /** The words of the clock: "Trie uras." and "Trie i halvo." */
    clock: { hour: string, and: string, half: string }
  }
}

class RulesError extends Error {
  constructor(path: string, problem: string) {
    super(`rules.yaml: ${path} ${problem}`)
    this.name = 'RulesError'
  }
}

type Tree = Record<string, unknown>

function at(raw: unknown, path: string): unknown {
  let value = raw
  for (const key of path.split('.')) {
    if (!value || typeof value !== 'object' || !(key in value)) throw new RulesError(path, 'is missing')
    value = (value as Tree)[key]
  }
  return value
}

function text(raw: unknown, path: string): string {
  const value = at(raw, path)
  if (typeof value !== 'string' || !value) throw new RulesError(path, 'must be a text')
  return value
}

function record(raw: unknown, path: string): Tree {
  const value = at(raw, path)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new RulesError(path, 'must be a set of named values')
  return value as Tree
}

function list(raw: unknown, path: string): unknown[] {
  const value = at(raw, path)
  if (!Array.isArray(value)) throw new RulesError(path, 'must be a list')
  return value
}

function texts(raw: unknown, path: string): string[] {
  return list(raw, path).map((value, index) => {
    if (typeof value !== 'string' || !value) throw new RulesError(`${path}.${index}`, 'must be a text')
    return value
  })
}

/** Reads a set of named texts and checks that every expected name is there. */
function named<Key extends string>(raw: unknown, path: string, keys: readonly Key[]): Record<Key, string> {
  return Object.fromEntries(keys.map(key => [key, text(raw, `${path}.${key}`)])) as Record<Key, string>
}

/** Turns `{dutch: lhexian}` into `{lhexian: dutch}`. */
function invert(source: Tree, path: string): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [nl, lhx] of Object.entries(source)) {
    if (typeof lhx !== 'string' || !lhx) throw new RulesError(`${path}.${nl}`, 'must be a text')
    result[lhx] = nl
  }
  return result
}

/** The recipe before the first colon, split on the plus signs: "inta + stem: ¡Inta drikk." → ["inta", "stem"]. */
function recipe(raw: unknown, path: string): string[] {
  return text(raw, path).split(/[:;]/)[0]!.split('+').map(part => part.trim())
}

function tenseRecipe(raw: unknown, tense: Tense): TenseRecipe {
  const path = `verbs.tenses.${tense}`
  const [left, right, ...rest] = recipe(raw, path)
  if (!left || !right || rest.length) throw new RulesError(path, 'must read "stem + ending" or "helper + participle"')
  if (left === 'stem') return right === 'ending' ? { kind: 'endings' } : { kind: 'suffix', suffix: right }
  if (right === 'participle' || right === 'infinitive') return { kind: 'helpers', helpers: left.split(/\s+/), form: right }
  throw new RulesError(path, 'must end in "participle" or "infinitive"')
}

/** Reads a recipe of two parts and returns the part that is not the given keyword. */
function besides(raw: unknown, path: string, keyword: string): string {
  const parts = recipe(raw, path)
  const other = parts.filter(part => part !== keyword)
  if (parts.length !== 2 || other.length !== 1 || !/^\p{L}+$/u.test(other[0]!)) {
    throw new RulesError(path, `must read "<word> + ${keyword}" or "${keyword} + <word>"`)
  }
  return other[0]!
}

function match(raw: unknown, path: string, pattern: RegExp, shape: string): string[] {
  const found = pattern.exec(text(raw, path))
  if (!found) throw new RulesError(path, `must read like "${shape}"`)
  return found.slice(1)
}

export function readRules(raw: unknown): Rules {
  const graphemes: Record<string, Grapheme> = {}
  for (const key of Object.keys(record(raw, 'orthography.graphemes'))) {
    graphemes[key] = named(raw, `orthography.graphemes.${key}`, ['ipa', 'nl'])
  }

  const postpositions: Postposition[] = (['main', 'more'] as const).flatMap(group =>
    list(raw, `postpositions.${group}`).map((_, index) => {
      const entry = named(raw, `postpositions.${group}.${index}`, ['lhx', 'nl'])
      return { lhx: entry.lhx.replace(/^-/, ''), nl: entry.nl, main: group === 'main' }
    }),
  )

  const pronouns: Pronoun[] = list(raw, 'pronouns').map((_, index) => {
    const person = PERSONS[index]
    if (!person) throw new RulesError(`pronouns.${index}`, 'is one pronoun too many')
    return { person, ...named(raw, `pronouns.${index}`, ['nl', 'lhx', 'possessive', 'independent']) }
  })
  if (pronouns.length !== PERSONS.length) throw new RulesError('pronouns', `must list ${PERSONS.length} persons`)

  const classes = Object.fromEntries(VERB_CLASSES.map((name) => {
    const entry = named(raw, `verbs.classes.${name}`, ['infinitive_ending', 'participle', 'progressive'])
    return [name, { infinitiveEnding: entry.infinitive_ending, participle: entry.participle, progressive: entry.progressive }]
  })) as Record<VerbClass, VerbClassRules>

  const irregular: Record<string, IrregularVerb> = {}
  for (const verb of Object.keys(record(raw, 'verbs.irregular'))) {
    irregular[verb] = named(raw, `verbs.irregular.${verb}`, ['present', 'past', 'participle'])
  }

  const units = texts(raw, 'numbers.units')
  if (units.length !== 10) throw new RulesError('numbers.units', 'must list the ten words for 0 to 9')

  const [ordinalSuffix, first] = match(raw, 'numbers.ordinal', /^number \+ (\p{L}+).*first = (\p{L}+)/u, 'number + to (trieto); first = primo')
  const clock = texts(raw, 'numbers.clock')
  if (clock.length < 3) throw new RulesError('numbers.clock', 'must give the question, a full hour and a half hour')
  const plural = named(raw, 'nouns.plural', ['after_consonant', 'after_vowel'])
  const [hours] = match(raw, 'numbers.clock.1', /^\p{L}+ (\p{L}+)\./u, 'Trie uras. (drie uur)')
  if (!hours!.endsWith(plural.after_vowel)) throw new RulesError('numbers.clock.1', 'must name the hours in the plural')
  const [and, half] = match(raw, 'numbers.clock.2', /^\p{L}+ (\p{L}+) (\p{L}+)\./u, 'Trie i halvo. (half vier)')

  return {
    endonym: text(raw, 'meta.endonym'),
    graphemes,
    nouns: {
      indefinite: text(raw, 'nouns.indefinite.word'),
      definite: named(raw, 'nouns.definite.suffixes', ARTICLES),
      plural: { afterConsonant: plural.after_consonant, afterVowel: plural.after_vowel },
      feminine: text(raw, 'nouns.feminine_person.suffix'),
    },
    postpositions,
    pronouns,
    reflexive: text(raw, 'reflexive'),
    demonstratives: named(raw, 'demonstratives', ['this', 'that']),
    questionWords: invert(record(raw, 'question_words'), 'question_words'),
    conjunctions: invert(record(raw, 'syntax.conjunctions'), 'syntax.conjunctions'),
    verbs: {
      classes,
      presentEndings: named(raw, 'verbs.present_endings', PERSONS),
      tenses: Object.fromEntries(TENSES.map(tense => [tense, tenseRecipe(raw, tense)])) as Record<Tense, TenseRecipe>,
      auxiliaries: Object.fromEntries(Object.keys(record(raw, 'verbs.auxiliaries')).map(word => [word, text(raw, `verbs.auxiliaries.${word}`)])),
      negation: besides(raw, 'verbs.moods.prohibition', 'stem'),
      optativeSuffix: besides(raw, 'verbs.moods.optative', 'stem'),
      hortativeSuffix: besides(raw, 'verbs.moods.hortative', 'infinitive'),
      progressiveHelper: match(raw, 'verbs.moods.progressive', /^(\p{L}+)\b/u, 'sten (conjugated: …) + stem + ando/iendo')[0]!,
      passive: besides(raw, 'verbs.moods.passive', 'verb'),
      passiveAgent: match(raw, 'verbs.moods.passive', /the agent takes -(\p{L}+)/u, 'se + verb; the agent takes -por')[0]!,
      irregular,
      modals: texts(raw, 'verbs.modals'),
    },
    existential: named(raw, 'syntax.existential', ['present', 'past']),
    syntax: {
      questionTag: match(raw, 'syntax.yes_no_question', /', (\p{L}+)'/u, 'statement order + \', noy\'')[0]!,
      atAll: match(raw, 'syntax.negation', /; (\p{L}+) at the very end/u, 'inta directly before the verb; sprut at the very end')[0]!,
      comparison: Object.fromEntries(COMPARISONS.map(kind => [
        kind,
        match(raw, `syntax.comparison.${kind}`, /^(\p{L}+) \.\.\. (\p{L}+)$/u, 'mas ... ke'),
      ])) as Record<Comparison, [string, string]>,
    },
    adjectives: {
      fromNoun: text(raw, 'adjectives.from_noun.suffix'),
      superlative: text(raw, 'syntax.comparison.superlative_suffix'),
    },
    numbers: {
      units,
      ten: text(raw, 'numbers.ten'),
      hundred: text(raw, 'numbers.hundred'),
      thousand: text(raw, 'numbers.thousand'),
      million: text(raw, 'numbers.million'),
      ordinalSuffix: ordinalSuffix!,
      first: first!,
      clock: { hour: hours!.slice(0, -plural.after_vowel.length), and: and!, half: half! },
    },
  }
}

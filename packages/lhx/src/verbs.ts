/** Verbs: the class, the stem and every tense and mood. */
import { PERSONS } from './rules.ts'
import type { Person, Rules, Tense, VerbClass } from './rules.ts'

export interface Conjugation {
  infinitive: string
  class: VerbClass
  stem: string
  /** True for a verb that goes its own way in some forms. */
  irregular: boolean
  /** The only tense with an ending per person. */
  present: Record<Person, string>
  past: string
  perfect: string
  pluperfect: string
  future: string
  futurePerfect: string
  conditional: string
  conditionalPerfect: string
  /** Never changes; also stands before a noun as a quality. */
  participle: string
  /** The form the progressive is built with; also stands before a noun as a quality. */
  progressiveForm: string
  imperative: string
  prohibition: string
  optative: string
  hortative: string
  /** "To be busy doing": the helper carries the person. */
  progressive: Record<Person, string>
  /** The passive of the third person, now and in the past. */
  passive: { present: string, past: string }
}

function clean(word: string): string {
  return word.trim().toLowerCase()
}

/** The class of an infinitive, or nothing when the word does not end like an infinitive. */
export function verbClass(rules: Rules, infinitive: string): VerbClass | undefined {
  const word = clean(infinitive)
  for (const [name, { infinitiveEnding }] of Object.entries(rules.verbs.classes)) {
    if (word.length > infinitiveEnding.length && word.endsWith(infinitiveEnding)) return name as VerbClass
  }
  return undefined
}

/** The infinitive without its ending. */
export function verbStem(rules: Rules, infinitive: string): string | undefined {
  const name = verbClass(rules, infinitive)
  return name ? clean(infinitive).slice(0, -rules.verbs.classes[name].infinitiveEnding.length) : undefined
}

function everyPerson(form: (person: Person) => string): Record<Person, string> {
  return Object.fromEntries(PERSONS.map(person => [person, form(person)])) as Record<Person, string>
}

export function conjugate(rules: Rules, infinitive: string): Conjugation | undefined {
  const word = clean(infinitive)
  const name = verbClass(rules, word)
  const stem = verbStem(rules, word)
  if (!name || !stem) return undefined

  const { verbs } = rules
  const own = verbs.irregular[word]
  const present = everyPerson(person => own?.present ?? stem + verbs.presentEndings[person])
  const participle = own?.participle ?? stem + verbs.classes[name].participle
  const progressiveForm = stem + verbs.classes[name].progressive

  /** A tense with one form for all persons. */
  const tense = (which: Exclude<Tense, 'present'>): string => {
    if (which === 'past' && own) return own.past
    const recipe = verbs.tenses[which]
    if (recipe.kind === 'suffix') return stem + recipe.suffix
    if (recipe.kind === 'helpers') return [...recipe.helpers, recipe.form === 'participle' ? participle : word].join(' ')
    throw new Error(`rules.yaml: verbs.tenses.${which} must have one form for all persons`)
  }

  // The helper of the progressive is an ordinary verb: only its present is needed here.
  const helperStem = verbStem(rules, verbs.progressiveHelper)
  if (!helperStem) throw new Error(`rules.yaml: ${verbs.progressiveHelper} is not an infinitive`)

  return {
    infinitive: word,
    class: name,
    stem,
    irregular: Boolean(own),
    present,
    past: tense('past'),
    perfect: tense('perfect'),
    pluperfect: tense('pluperfect'),
    future: tense('future'),
    futurePerfect: tense('future_perfect'),
    conditional: tense('conditional'),
    conditionalPerfect: tense('conditional_perfect'),
    participle,
    progressiveForm,
    imperative: stem,
    prohibition: `${verbs.negation} ${stem}`,
    optative: stem + verbs.optativeSuffix,
    hortative: word + verbs.hortativeSuffix,
    progressive: everyPerson(person => `${helperStem}${verbs.presentEndings[person]} ${progressiveForm}`),
    passive: { present: `${verbs.passive} ${present.hen}`, past: `${verbs.passive} ${tense('past')}` },
  }
}

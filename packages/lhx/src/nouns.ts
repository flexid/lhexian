/** Nouns: the chain of stem, plural, article and postposition, with the l-rule. */
import { ARTICLES } from './rules.ts'
import type { Article, Rules } from './rules.ts'

export type NounPartRole = 'stem' | 'feminine' | 'plural' | 'link' | 'article' | 'postposition'

export interface NounPart {
  role: NounPartRole
  text: string
  /** Which article, or which postposition. */
  value?: string
}

export interface NounOptions {
  stem: string
  /** Makes a person feminine. Optional in the language, and only meant for persons. */
  feminine?: boolean
  plural?: boolean
  article?: Article
  /** With or without its hyphen. */
  postposition?: string
}

export interface BuiltNoun {
  form: string
  parts: NounPart[]
}

export interface NounForms {
  indefinite: string
  definite: Record<Article, string>
  plural: string
  pluralDefinite: Record<Article, string>
}

/** The l that slides in between a word and its article. */
export const LINK = 'l'

const VOWELS = 'aeiouø'

export function endsInVowel(word: string): boolean {
  return word !== '' && VOWELS.includes(word.at(-1)!)
}

/** The l-rule: an l slides in when the word ends in a vowel or in r. */
export function needsLink(word: string): boolean {
  return endsInVowel(word) || word.endsWith('r')
}

export function pluralSuffix(rules: Rules, word: string): string {
  return endsInVowel(word) ? rules.nouns.plural.afterVowel : rules.nouns.plural.afterConsonant
}

export function buildNoun(rules: Rules, options: NounOptions): BuiltNoun {
  const parts: NounPart[] = [{ role: 'stem', text: options.stem.trim().toLowerCase() }]
  const soFar = () => parts.map(part => part.text).join('')

  if (options.feminine) parts.push({ role: 'feminine', text: rules.nouns.feminine })
  if (options.plural) parts.push({ role: 'plural', text: pluralSuffix(rules, soFar()) })
  if (options.article) {
    if (needsLink(soFar())) parts.push({ role: 'link', text: LINK })
    parts.push({ role: 'article', text: rules.nouns.definite[options.article], value: options.article })
  }
  if (options.postposition) {
    const wanted = options.postposition.replace(/^-/, '').toLowerCase()
    const postposition = rules.postpositions.find(candidate => candidate.lhx === wanted)
    if (!postposition) throw new Error(`Lhexian has no postposition -${wanted}`)
    parts.push({ role: 'postposition', text: postposition.lhx, value: postposition.lhx })
  }
  return { form: soFar(), parts }
}

/** The forms a word page lists for a noun. */
export function nounForms(rules: Rules, stem: string): NounForms {
  const every = (plural: boolean) =>
    Object.fromEntries(ARTICLES.map(article => [article, buildNoun(rules, { stem, plural, article }).form])) as Record<Article, string>
  return {
    indefinite: `${rules.nouns.indefinite} ${stem.trim().toLowerCase()}`,
    definite: every(false),
    plural: buildNoun(rules, { stem, plural: true }).form,
    pluralDefinite: every(true),
  }
}

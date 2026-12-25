import rules from '#build/lhx-rules.mjs'
import { createGrammar } from '#lhx'
import type { Grammar } from '#lhx'

let grammar: Grammar | undefined

/** The grammar engine with the rules of the language: one instance for the whole site. */
export function useGrammar(): Grammar {
  grammar ??= createGrammar(rules)
  return grammar
}

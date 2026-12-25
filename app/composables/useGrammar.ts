import rules from '#build/lx-rules.mjs'
import { createGrammar } from '#lx'
import type { Grammar } from '#lx'

let grammar: Grammar | undefined

/** The grammar engine with the rules of the language: one instance for the whole site. */
export function useGrammar(): Grammar {
  grammar ??= createGrammar(rules)
  return grammar
}

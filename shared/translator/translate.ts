/**
 * The rough translator, Dutch → Lhexian, without a server.
 *
 * It looks every word up in the dictionary (after leading an inflected form back to its base), puts the verb
 * last, glues articles and prepositions behind the noun, and builds every Lhexian form with the grammar
 * engine. It does not understand the sentence: the result is a rough translation, and the caller shows it as
 * one, with the other readings of every word and the words that were not found.
 *
 * This module is pure: it gets the dictionary and the grammar, and runs the same on the site and in the tests.
 */
import type { Article, Conjugation, Grammar, Person } from '../../packages/lhx/src/index.ts'
import { normalizeKey } from '../lexicon/keys.ts'
import type { Lexicon } from '../lexicon/search.ts'
import type { LexiconEntry } from '../lexicon/types.ts'
import {
  COORDINATORS,
  DETERMINERS,
  ONE_OR_MANY,
  PHRASAL_VERBS,
  POSSESSIVES,
  PREPOSITION_AS_CONJUNCTION,
  PRONOUNS,
  SURE_DETERMINERS,
  TIME_WORDS,
  adjectiveBases,
  comparativeBases,
  nounBases,
  splitDutch,
  verbReadings,
} from './dutch.ts'
import type { DutchSentence, DutchWord, VerbReading } from './dutch.ts'

/** A phrase that is translated as a whole, as the phrasebook has it. */
export interface KnownPhrase {
  nl: string
  lhx: string
}

export interface TranslateOptions {
  /** Leave the subject out where the ending of the verb says who does it. */
  dropSubject?: boolean
}

/** Another Lhexian word a Dutch word could have become. */
export interface Alternative {
  lhx: string
  /** The Dutch headword or meaning the other word belongs to. */
  nl: string
}

/** What a piece is: a word of the dictionary, a small word the rules give, a name, or a word that was not found. */
export type PieceKind = 'word' | 'rule' | 'name' | 'missing'

export interface Piece {
  /** The Lhexian, in small letters; for a word that was not found, the Dutch word as typed. */
  text: string
  /** The Dutch words the piece stands for, as typed. */
  source: string[]
  kind: PieceKind
  /** The Dutch headword of the dictionary entry behind the piece. */
  headword?: string
  alternatives: Alternative[]
  /** A comma stands before the piece. */
  commaBefore?: boolean
}

/** The rules a translation applied; the page explains each of them. */
export const TRANSLATION_NOTES = [
  'phrase',
  'verbLast',
  'copula',
  'article',
  'postposition',
  'helper',
  'negation',
  'question',
  'existential',
  'possession',
  'passive',
  'command',
  'subjectDropped',
] as const
export type TranslationNote = typeof TRANSLATION_NOTES[number]

export interface TranslatedSentence {
  /** The Dutch sentence as typed. */
  source: string
  text: string
  pieces: Piece[]
  /** The Dutch words that were not found. */
  missing: string[]
  /** The Dutch words that have no word of their own in the translation. */
  leftOut: string[]
  notes: TranslationNote[]
  /** True when the sentence was taken from the phrasebook as a whole. */
  phrase: boolean
}

export interface Translation {
  text: string
  sentences: TranslatedSentence[]
  missing: string[]
}

type VerbRead = VerbReading & { entry: LexiconEntry }

/** A Dutch word with everything the dictionary knows about it. */
interface Tok {
  word: DutchWord
  index: number
  /** The word itself, when the dictionary has it. */
  exact?: LexiconEntry
  noun?: { entry: LexiconEntry, plural: boolean }
  adjective?: { entry: LexiconEntry, comparative: boolean }
  /** The quality the word is the comparative of, when it can be one: "ouder" is also "more old". */
  comparative?: LexiconEntry
  verbs: VerbRead[]
  /** The word belongs to a noun phrase that a determiner opened. */
  inNounPhrase: boolean
  /** "dat" or "die" that opens a clause. */
  opensClause: boolean
}

interface NounPhrase {
  determiner: number
  adjectives: number[]
  /** The noun; absent when the determiner is followed by a word that was not found. */
  head: number
}

/** The Dutch verbs that help another verb, and what they do to it. */
const HELPERS = new Set(['zijn', 'hebben', 'zullen', 'worden'])

/** Pronouns that point back at the one who does it. */
const REFLEXIVES = new Set(['me', 'mij', 'je', 'ons', 'zich'])

const capitalise = (text: string) => text.replace(/\p{L}/u, letter => letter.toUpperCase())
const phraseKey = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function createTranslator(lexicon: Lexicon, grammar: Grammar, phrases: KnownPhrase[] = []) {
  const rules = grammar.rules
  const known = new Map(phrases.map(phrase => [phraseKey(phrase.nl), phrase.lhx]))

  /** Dutch conjunction → the Lhexian words for it; a word of its own in the rules comes before a shared one. */
  const conjunctions = new Map<string, string[]>()
  for (const [lhx, nl] of Object.entries(rules.conjunctions)) {
    const names = nl.split('/').map(name => name.trim())
    for (const name of names) {
      const found = conjunctions.get(name) ?? []
      conjunctions.set(name, names.length === 1 ? [lhx, ...found] : [...found, lhx])
    }
  }
  const questionWords = new Map(Object.entries(rules.questionWords).map(([lhx, nl]) => [nl, lhx]))
  const pronoun = (person: Person) => rules.pronouns.find(candidate => candidate.person === person)!
  const [more, than] = rules.syntax.comparison.more
  const [equal, as] = rules.syntax.comparison.equal

  /** The postpositions the rules give for a Dutch preposition, without the one already chosen. */
  function otherPostpositions(word: string, chosen: string): Alternative[] {
    const key = normalizeKey(word)
    return rules.postpositions
      .filter(item => item.lhx !== chosen && item.nl.split(/[^\p{L}]+/u).some(name => normalizeKey(name) === key))
      .map(item => ({ lhx: `-${item.lhx}`, nl: item.nl }))
  }

  async function translate(text: string, options: TranslateOptions = {}): Promise<Translation> {
    const entries = new Map<string, Promise<LexiconEntry | undefined>>()
    const entry = (headword: string) => {
      if (!entries.has(headword)) entries.set(headword, lexicon.entry(headword))
      return entries.get(headword)!
    }

    // The verbs that are listed under another word, looked up once.
    const phrasalEntries = new Map<string, LexiconEntry>()
    for (const [lemma, phrasal] of Object.entries(PHRASAL_VERBS)) {
      const found = await entry(phrasal.headword)
      if (found) phrasalEntries.set(lemma, found)
    }

    /** Looks a word up as it stands and as every form it can be. */
    async function read(word: DutchWord, index: number): Promise<Tok> {
      const lower = word.lower
      const exact = (await entry(word.text)) ?? (word.text === lower ? undefined : await entry(lower))
      const verbs: VerbRead[] = []
      for (const reading of verbReadings(lower)) {
        const found = await entry(reading.lemma)
        if (found?.pos === 'verb') verbs.push({ ...reading, entry: found })
      }
      const tok: Tok = { word, index, exact, verbs, inNounPhrase: false, opensClause: false }
      if (exact?.pos === 'noun') tok.noun = { entry: exact, plural: false }
      if (exact?.pos === 'adj') tok.adjective = { entry: exact, comparative: false }
      // A reduction only counts when the word itself is not a word someone wrote down by hand.
      if (!exact || exact.source === 'generated') {
        for (const base of nounBases(lower)) {
          const found = await entry(base)
          if (found?.pos === 'noun' && (!tok.noun || found.source !== 'generated')) {
            tok.noun = { entry: found, plural: true }
            break
          }
        }
        for (const base of adjectiveBases(lower)) {
          const found = await entry(base)
          if (found?.pos === 'adj') {
            tok.adjective = { entry: found, comparative: false }
            break
          }
        }
      }
      // "grotere" is the comparative with the ending of a quality before a noun.
      for (const base of comparativeBases(lower.endsWith('ere') ? lower.slice(0, -1) : lower)) {
        const found = await entry(base)
        if (found && (found.pos === 'adj' || (found.pos === 'noun' && found.source !== 'generated'))) {
          tok.comparative = found
          break
        }
      }
      if (tok.comparative && !tok.adjective && !exact) tok.adjective = { entry: tok.comparative, comparative: true }
      return tok
    }

    async function translateSentence(sentence: DutchSentence): Promise<TranslatedSentence> {
      const phrase = known.get(phraseKey(sentence.source))
      if (phrase) {
        const piece: Piece = { text: phrase, source: sentence.words.map(word => word.text), kind: 'word', alternatives: [] }
        return { source: sentence.source, text: phrase, pieces: [piece], missing: [], leftOut: [], notes: ['phrase'], phrase: true }
      }

      const toks = await Promise.all(sentence.words.map(read))
      const count = toks.length
      const lower = (index: number) => toks[index]?.word.lower ?? ''
      const notes = new Set<TranslationNote>()
      const leftOut: string[] = []

      // ── Which words can be the verb of a clause ──────────────────────────────────────────────────────────
      const isSmallWord = (index: number) => {
        const word = lower(index)
        return word in PRONOUNS || word in DETERMINERS || word in POSSESSIVES || TIME_WORDS.has(word)
          || conjunctions.has(word) || questionWords.has(word) || ['niet', 'geen', 'er', 'helemaal'].includes(word)
      }
      const finiteReadings = (tok: Tok) => tok.verbs.filter(verb => verb.tense !== 'participle')
      /** A word that can only be a verb here: a listed form, a word the dictionary lacks, or a whole verb. */
      const isSureVerb = (tok: Tok) => {
        const finite = finiteReadings(tok)
        if (finite.length === 0) return false
        if (finite.some(verb => verb.listed)) return true
        if (isSmallWord(tok.index)) return false
        // "huizen" is the plural of a word someone wrote down before it is a verb nobody did.
        if (tok.noun && tok.noun.entry.source !== 'generated' && tok.exact?.source === 'generated') return false
        return !tok.exact || tok.exact.pos === 'verb'
      }
      const mayBeVerb = (tok: Tok) => {
        if (isSureVerb(tok)) return true
        if (finiteReadings(tok).length === 0 || isSmallWord(tok.index) || !tok.exact) return false
        return tok.exact.source === 'generated' || tok.exact.pos === 'noun' || tok.exact.pos === 'adj'
      }
      const subjectPronouns = ['ik', 'jij', 'je', 'hij', 'zij', 'ze', 'we', 'wij', 'jullie', 'u']
      /** Words that hold a clause of their own: a sure verb, or someone who does it and a word that can be a verb. */
      const holdsClause = (words: Tok[]) => {
        const outside = words.filter(tok => !tok.inNounPhrase)
        return outside.some(isSureVerb) || (outside.some(tok => subjectPronouns.includes(tok.word.lower)) && outside.some(mayBeVerb))
      }
      const isNounish = (tok?: Tok) => tok !== undefined && tok.noun !== undefined && !isSmallWord(tok.index)
      const isUnknown = (tok?: Tok) => tok !== undefined && !tok.exact && !tok.noun && !tok.adjective && tok.verbs.length === 0
        && !isSmallWord(tok.index) && !/^\d+$/.test(tok.word.text)

      // "dat" and "die" open a clause when a verb follows; otherwise they point at a noun.
      for (const tok of toks) {
        const previous = toks[tok.index - 1]
        tok.opensClause = ['dat', 'die'].includes(tok.word.lower) && tok.index > 0 && !previous!.opensClause
          && holdsClause(toks.slice(tok.index + 1))
      }

      // ── Noun phrases: a determiner, qualities, a noun ────────────────────────────────────────────────────
      /**
       * "je" and "jullie" before a noun: the one who does it ("Wil je koffie?") unless someone else already
       * does ("Ik drink je koffie") or the sentence starts with it and a verb follows ("Je hond drinkt").
       */
      const isPronounHere = (index: number) => {
        if (!['je', 'jullie'].includes(lower(index))) return false
        for (let before = index - 1; before >= 0 && !toks[before + 1]!.word.commaBefore; before--) {
          if (subjectPronouns.includes(lower(before))) return false
          if (conjunctions.has(lower(before)) && !COORDINATORS.has(lower(before))) return true
        }
        return index > 0 || !toks.slice(index + 2).some(mayBeVerb)
      }
      const nounPhrases = new Map<number, NounPhrase>()
      for (let index = 0; index < count; index++) {
        const word = lower(index)
        const tok = toks[index]!
        if (tok.inNounPhrase || tok.opensClause) continue
        if (!(word in DETERMINERS) && !(word in POSSESSIVES) && word !== 'geen') continue
        let head = index + 1
        const adjectives: number[] = []
        while (head < count - 1 && toks[head]!.adjective && (toks[head + 1]!.adjective || isNounish(toks[head + 1]) || isUnknown(toks[head + 1]))) {
          adjectives.push(head)
          head++
        }
        const sure = SURE_DETERMINERS.has(word)
        const headTok = toks[head]
        // "Het regent": the only word that can be the verb is the verb, not a noun with an article.
        const onlyVerb = headTok !== undefined && adjectives.length === 0
          && finiteReadings(headTok).some(verb => verb.shape === 't' || verb.tense === 'past')
          && !toks.some(other => other !== headTok && mayBeVerb(other))
        const fits = sure || (headTok !== undefined && !isSureVerb(headTok) && !onlyVerb)
        if ((isNounish(headTok) && fits && !isPronounHere(index)) || (sure && isUnknown(headTok))) {
          nounPhrases.set(index, { determiner: index, adjectives, head })
          for (let inside = index + 1; inside <= head; inside++) toks[inside]!.inNounPhrase = true
        }
      }
      const canBeFinite = (tok: Tok) => !tok.inNounPhrase && mayBeVerb(tok)
      const hasVerb = (from: number, to: number) => holdsClause(toks.slice(from, to))

      // ── Clauses ──────────────────────────────────────────────────────────────────────────────────────────
      const isSubordinator = (index: number) => conjunctions.has(lower(index)) && !COORDINATORS.has(lower(index))
        && !['dat', 'die', 'dan'].includes(lower(index))
      const isClauseStart = (index: number, start: number) => {
        const tok = toks[index]!
        if (tok.inNounPhrase) return false
        if (tok.opensClause) return true
        if (isSubordinator(index)) return hasVerb(index + 1, count)
        if (lower(index) in PREPOSITION_AS_CONJUNCTION) return subjectPronouns.includes(lower(index + 1)) && hasVerb(index + 2, count)
        const joins = COORDINATORS.has(lower(index)) || questionWords.has(lower(index))
        if (joins && hasVerb(start, index) && hasVerb(index + 1, count)) return true
        if (COORDINATORS.has(lower(index))) return false
        if (!tok.word.commaBefore) return false
        // A greeting before a comma stands on its own: "Hallo, hoe gaat het?"
        if (toks.slice(start, index).every(before => before.exact?.pos === 'interjection')) return true
        return hasVerb(start, index) && hasVerb(index, count)
      }
      const starts = [0]
      for (let index = 1; index < count; index++) {
        if (isClauseStart(index, starts.at(-1)!)) starts.push(index)
      }

      const pieces: Piece[] = []
      let wordQuestion = false
      let command = false
      /** True once a clause with a verb or a left-out link verb has passed. */
      let hadClause = false

      starts.forEach((start, clauseIndex) => {
        const end = starts[clauseIndex + 1] ?? count
        const clause = toks.slice(start, end)
        const used = new Set<number>()
        const use = (...indexes: number[]) => indexes.forEach(index => used.add(index))
        const leading: Piece[] = []
        const body: Piece[] = []

        const word = (text: string, sources: Tok[], from?: LexiconEntry, alternatives: Alternative[] = []): Piece =>
          ({ text, source: sources.map(tok => tok.word.text), kind: from ? 'word' : 'rule', headword: from?.nl, alternatives })

        // ── The opener of the clause ───────────────────────────────────────────────────────────────────────
        let first = start
        let whether = false
        const opener = toks[start]!
        const openerWord = lower(start)
        if (clauseIndex > 0 || (isSubordinator(start) && hasVerb(start + 1, end))) {
          const asConjunction = PREPOSITION_AS_CONJUNCTION[openerWord]
          const choices = opener.opensClause ? conjunctions.get('dat')! : conjunctions.get(asConjunction ?? openerWord)
          if (choices && !(questionWords.has(openerWord) && !isSubordinator(start))) {
            // "of" before a clause with its verb last asks whether; between equals it says or.
            const verbLast = clause.length > 2 && canBeFinite(clause.at(-1)!)
            whether = openerWord === 'of' && verbLast && choices.length > 1
            const chosen = whether ? choices[1]! : choices[0]!
            const others = choices.filter(choice => choice !== chosen).map(lhx => ({ lhx, nl: rules.conjunctions[lhx]! }))
            leading.push(word(chosen, [opener], undefined, others))
            use(start)
            first = start + 1
          }
        }
        if (first < end && questionWords.has(lower(first)) && !used.has(first)) {
          leading.push(word(questionWords.get(lower(first))!, [toks[first]!]))
          use(first)
          if (!hadClause) wordQuestion = true
        }

        // ── The verb ───────────────────────────────────────────────────────────────────────────────────────
        const free = (tok: Tok) => !used.has(tok.index) && !tok.inNounPhrase
        let candidates = clause.filter(tok => free(tok) && mayBeVerb(tok))
        const outsidePhrase = candidates.filter(tok => !nounPhrases.has(tok.index))
        if (outsidePhrase.length > 0) candidates = outsidePhrase
        const helping = candidates.find(tok => finiteReadings(tok).some(verb => verb.listed && verb.shape !== 'en' && HELPERS.has(verb.lemma)))
        let verbPiece: Piece | undefined
        // "Laten we gaan": the wish of a group is one word.
        const wish = clauseIndex === 0 && lower(start) === 'laten' && ['we', 'wij'].includes(lower(start + 1))
          ? clause.findLast(tok => tok.index > start + 1 && free(tok) && tok.exact?.pos === 'verb' && grammar.conjugate(tok.exact.lhx))
          : undefined
        if (wish) {
          use(start, start + 1, wish.index)
          verbPiece = word(grammar.conjugate(wish.exact!.lhx)!.hortative, [toks[start]!, toks[start + 1]!, wish], wish.exact)
        }
        // A word that is a noun as well is the verb only with someone who does it, or as a command.
        const doer = clause.some(tok => free(tok) && subjectPronouns.includes(tok.word.lower) && !nounPhrases.has(tok.index))
        const unsure = candidates.find(tok => doer || !tok.noun || tok.index > first
          || (clauseIndex === 0 && finiteReadings(tok).some(verb => verb.shape === 'stem')))
        const finite = wish ? undefined : helping ?? candidates.find(isSureVerb) ?? unsure
        let person: Person = 'hen'
        let personal = false
        let existential = false
        let commanding = false
        let subject: Tok | undefined
        /** "van" before a pronoun after the link verb: "is van mij" is one word. */
        let mine: Tok | undefined

        if (finite) {
          // A verb that was taken for a possessive ("zijn") gives its noun phrase back.
          const dissolved = nounPhrases.get(finite.index)
          if (dissolved) {
            for (let inside = dissolved.determiner + 1; inside <= dissolved.head; inside++) toks[inside]!.inNounPhrase = false
            nounPhrases.delete(finite.index)
          }
          use(finite.index)
          const readings = finiteReadings(finite)
          const reading = readings.find(verb => verb.listed) ?? readings[0]!
          const past = reading.tense === 'past'

          // Who does it: the first pronoun that can, or else the third person.
          subject = clause.find((tok) => {
            if (!free(tok) || !PRONOUNS[tok.word.lower]?.subject || nounPhrases.has(tok.index)) return false
            return toks[tok.index - 1]?.exact?.pos !== 'postposition' || used.has(tok.index - 1)
          })
          if (subject) person = ONE_OR_MANY.has(subject.word.lower) && reading.shape === 'en' ? 'elyos' : PRONOUNS[subject.word.lower]!.person
          else person = reading.shape === 'en' ? 'elyos' : 'hen'

          const others = clause.filter(tok => free(tok) && tok.index !== finite.index && !nounPhrases.has(tok.index))
          const participle = others.findLast(tok => tok.verbs.some(verb => verb.tense === 'participle'))
          const participleRead = participle?.verbs.find(verb => verb.tense === 'participle')
          const infinitives = others.filter(tok => tok !== participle && tok.verbs.some(verb => verb.tense === 'present' && verb.shape === 'en')
            && (tok.exact?.pos === 'verb' || tok.verbs.some(verb => verb.listed)))
          const infinitive = infinitives.at(-1)
          const infinitiveRead = infinitive?.verbs.find(verb => verb.tense === 'present' && verb.shape === 'en')
          const conjugate = (from: LexiconEntry): Conjugation | undefined => grammar.conjugate(from.lhx) ?? undefined
          const form = (conjugation: Conjugation) => past ? conjugation.past : conjugation.present[person]
          const verb = (text: string, sources: Tok[], from: LexiconEntry) => {
            sources.forEach(tok => use(tok.index))
            verbPiece = word(text, [...sources].sort((a, b) => a.index - b.index), from)
          }
          const there = others.find(tok => tok.word.lower === 'er')
          const ofWhom = others.find(tok => tok.word.lower === 'van' && toks[tok.index + 1] && lower(tok.index + 1) in PRONOUNS
            && tok.index + 1 < end)

          if (reading.lemma === 'zijn' && there && !subject) {
            existential = true
            notes.add('existential')
            verb(past ? rules.existential.past : rules.existential.present, [finite, there], reading.entry)
            verbPiece!.kind = 'rule'
            verbPiece!.headword = undefined
          }
          else if ((reading.lemma === 'zijn' || reading.lemma === 'hebben') && participle && conjugate(participleRead!.entry)) {
            const conjugation = conjugate(participleRead!.entry)!
            notes.add('helper')
            verb(past ? conjugation.pluperfect : conjugation.perfect, [finite, participle], participleRead!.entry)
          }
          else if (reading.lemma === 'zullen' && infinitive && conjugate(infinitiveRead!.entry)) {
            const perfect = participle && ['hebben', 'zijn'].includes(infinitiveRead!.lemma) ? conjugate(participleRead!.entry) : undefined
            const conjugation = conjugate(infinitiveRead!.entry)!
            notes.add('helper')
            if (perfect) verb(past ? perfect.conditionalPerfect : perfect.futurePerfect, [finite, participle!, infinitive], participleRead!.entry)
            else verb(past ? conjugation.conditional : conjugation.future, [finite, infinitive], infinitiveRead!.entry)
          }
          else if (reading.lemma === 'worden' && participle && conjugate(participleRead!.entry)) {
            notes.add('passive')
            verb(conjugate(participleRead!.entry)!.passive[past ? 'past' : 'present'], [finite, participle], participleRead!.entry)
          }
          else if (reading.lemma === 'zijn') {
            // The link verb: left out in the present, a word of its own in the past.
            if (ofWhom) {
              mine = ofWhom
              notes.add('possession')
            }
            const conjugation = conjugate(reading.entry)
            if (past && conjugation) {
              verb(conjugation.past, [finite], reading.entry)
            }
            else {
              leftOut.push(finite.word.text)
              notes.add('copula')
            }
          }
          else {
            // An ordinary verb, with the verb it helps before it as a whole verb.
            let main = reading.entry
            const sources = [finite]
            const phrasal = PHRASAL_VERBS[reading.lemma]
            const partner = phrasal && others.find(tok => tok.word.lower === phrasal.with)
            const replaced = partner ? phrasalEntries.get(reading.lemma) : undefined
            if (partner && replaced) {
              main = replaced
              sources.push(partner)
            }
            const conjugation = conjugate(main)
            const isCommand = finite.index === start && clauseIndex === 0 && !subject && reading.tense === 'present' && reading.shape === 'stem'
              && sentence.mark !== '?' && !HELPERS.has(reading.lemma)
            if (!conjugation) {
              verb(main.lhx, sources, main)
            }
            else if (isCommand) {
              command = true
              commanding = true
              notes.add('command')
              const denied = clause.some(tok => free(tok) && ['niet', 'geen'].includes(tok.word.lower))
              clause.filter(tok => tok.word.lower === 'niet').forEach(tok => use(tok.index))
              verb(denied ? conjugation.prohibition : conjugation.imperative, sources, main)
            }
            else if (infinitive && infinitiveRead && infinitive !== partner) {
              personal = !past
              verb(`${infinitiveRead.entry.lhx} ${form(conjugation)}`, [...sources, infinitive], infinitiveRead.entry)
            }
            else {
              personal = !past
              verb(form(conjugation), sources, main)
            }
          }
        }

        // ── Everything else, in the order of the Dutch ─────────────────────────────────────────────────────
        let denial: { at: number, source: Tok[] } | undefined
        let atAll: Tok | undefined
        let pending: { tok: Tok, lhx: string, alternatives: Alternative[] } | undefined
        let comparing = false
        let subjectPiece: Piece | undefined
        const passive = notes.has('passive') && verbPiece !== undefined

        /** Glues the waiting postposition behind a word, or says the preposition was left hanging. */
        const glue = (text: string, sources: Tok[]): { text: string, sources: Tok[], alternatives: Alternative[] } => {
          if (!pending) return { text, sources, alternatives: [] }
          const glued = { text: `${text}${pending.lhx}`, sources: [pending.tok, ...sources], alternatives: pending.alternatives }
          pending = undefined
          notes.add('postposition')
          return glued
        }
        const flushPending = () => {
          if (!pending) return
          body.push({ text: pending.tok.word.text, source: [pending.tok.word.text], kind: 'missing', alternatives: pending.alternatives })
          pending = undefined
        }
        const alternativesOf = (tok: Tok, chosen?: LexiconEntry): Alternative[] => {
          const seen = new Set([chosen?.lhx])
          const others: Alternative[] = []
          for (const candidate of [tok.exact, tok.noun?.entry, tok.adjective?.entry, ...tok.verbs.map(verb => verb.entry)]) {
            if (!candidate || seen.has(candidate.lhx)) continue
            seen.add(candidate.lhx)
            others.push({ lhx: candidate.lhx, nl: candidate.nl })
          }
          return others
        }
        const nounForm = (stem: string, options: { plural?: boolean, article?: Article, postposition?: string }) => {
          try {
            return grammar.buildNoun({ stem, ...options }).form
          }
          catch {
            return `${stem}${options.postposition ?? ''}`
          }
        }
        const plainNoun = (tok: Tok, article?: Article): Piece => {
          const postposition = pending?.lhx
          const sources = pending ? [pending.tok, tok] : [tok]
          const alternatives = [...(pending?.alternatives ?? []), ...alternativesOf(tok, tok.noun!.entry)]
          if (pending) notes.add('postposition')
          pending = undefined
          return word(nounForm(tok.noun!.entry.lhx, { plural: tok.noun!.plural, article, postposition }), sources, tok.noun!.entry, alternatives)
        }
        const quality = (tok: Tok): Piece => {
          const text = tok.adjective!.comparative ? `${more} ${tok.adjective!.entry.lhx}` : tok.adjective!.entry.lhx
          if (tok.adjective!.comparative) comparing = true
          return word(text, [tok], tok.adjective!.entry, alternativesOf(tok, tok.adjective!.entry))
        }

        for (let index = first; index < end; index++) {
          const tok = toks[index]!
          if (used.has(index)) continue
          const text = tok.word.lower
          const next = toks[index + 1]
          const nextInClause = index + 1 < end && !used.has(index + 1)

          // A noun phrase: determiner, qualities, noun, with the article and the postposition glued on.
          const phrase = nounPhrases.get(index)
          if (phrase) {
            const head = toks[phrase.head]!
            const kind = text in POSSESSIVES && !(text in DETERMINERS && !nounPhrases.has(index)) ? undefined : DETERMINERS[text]
            const owner = text in POSSESSIVES && (!(text in DETERMINERS)) ? POSSESSIVES[text] : undefined
            const none = text === 'geen'
            if (none) denial = { at: body.length, source: [tok] }
            if (owner) body.push(word(pronoun(owner).possessive, [tok]))
            if (!owner && kind === 'indefinite' && !(head.noun?.plural)) body.push(word(rules.nouns.indefinite, [tok]))
            for (const adjective of phrase.adjectives) body.push(quality(toks[adjective]!))
            const article = !owner && kind && kind !== 'indefinite' ? kind : undefined
            if (!head.noun) {
              flushPending()
              body.push({ text: head.word.text, source: [head.word.text], kind: 'missing', alternatives: [] })
            }
            else {
              const piece = plainNoun(head, article)
              if (article) {
                piece.source = [...piece.source.slice(0, -1), tok.word.text, piece.source.at(-1)!]
                notes.add('article')
              }
              body.push(piece)
              // "het glas van de vriend": the owner follows without a word between them.
              const owned = nounPhrases.get(phrase.head + 2)
              if (article && lower(phrase.head + 1) === 'van' && owned && phrase.head + 2 < end && (lower(phrase.head + 2) in DETERMINERS) && DETERMINERS[lower(phrase.head + 2)] !== 'indefinite') {
                leftOut.push(toks[phrase.head + 1]!.word.text)
                use(phrase.head + 1)
                notes.add('possession')
              }
            }
            for (let inside = index + 1; inside <= phrase.head; inside++) use(inside)
            continue
          }

          if (tok === mine) {
            const owner = toks[index + 1]!
            body.push(word(pronoun(PRONOUNS[owner.word.lower]!.person).independent, [tok, owner]))
            use(index + 1)
            continue
          }
          if (text === 'niet' || text === 'geen') {
            denial = { at: body.length, source: [...(denial?.source ?? []), tok] }
            continue
          }
          if (text === 'helemaal' && nextInClause && ['niet', 'geen'].includes(lower(index + 1))) {
            atAll = tok
            continue
          }
          if (text === 'er') {
            leftOut.push(tok.word.text)
            continue
          }
          if (TIME_WORDS.has(text) && tok.exact && !pending) {
            leading.push(word(tok.exact.lhx, [tok], tok.exact, alternativesOf(tok, tok.exact)))
            continue
          }
          // A preposition waits for the word it is glued behind.
          if (tok.exact?.pos === 'postposition') {
            flushPending()
            const agent = passive && text === 'door' ? rules.verbs.passiveAgent : undefined
            const lhx = agent ?? tok.exact.lhx.replace(/^-/, '')
            pending = { tok, lhx, alternatives: otherPostpositions(text, lhx) }
            if (!nextInClause) flushPending()
            continue
          }
          // The words of a comparison.
          if (text === 'even' && next?.adjective && nextInClause) {
            comparing = true
            body.push(word(equal, [tok]))
            continue
          }
          if ((text === 'dan' || text === 'als') && comparing) {
            body.push(word(text === 'dan' ? than : as, [tok]))
            continue
          }
          if (subject && tok !== subject && REFLEXIVES.has(text) && (text === 'zich' || PRONOUNS[text]?.person === PRONOUNS[subject.word.lower]!.person)) {
            body.push(word(rules.reflexive, [tok]))
            continue
          }
          if (text in PRONOUNS && !(text in DETERMINERS && text !== 'het')) {
            const glued = glue(pronoun(tok === subject ? person : PRONOUNS[text]!.person).lhx, [tok])
            const piece = { ...word(glued.text, glued.sources), alternatives: glued.alternatives }
            if (tok === subject && glued.sources.length === 1) subjectPiece = piece
            body.push(piece)
            continue
          }
          if (text in PRONOUNS) {
            // "het" without a noun behind it.
            const glued = glue(pronoun(tok === subject ? person : 'hen').lhx, [tok])
            const piece = { ...word(glued.text, glued.sources), alternatives: glued.alternatives }
            if (tok === subject && glued.sources.length === 1) subjectPiece = piece
            body.push(piece)
            continue
          }
          if (text in DETERMINERS && text !== 'een' && text !== 'de') {
            // A pointing word on its own.
            const glued = glue(DETERMINERS[text] === 'near' ? rules.demonstratives.this : rules.demonstratives.that, [tok])
            body.push({ ...word(glued.text, glued.sources), alternatives: glued.alternatives })
            continue
          }
          if (text === 'een' && nextInClause && !toks[index + 1]!.verbs.length) {
            // "een beetje": no noun follows, so there is nothing to put the article before.
            leftOut.push(tok.word.text)
            continue
          }
          if (text === 'een' || text === 'één') {
            body.push(word(rules.numbers.units[1]!, [tok]))
            continue
          }
          if (text === 'lhexiaans' || text === 'lhexiaanse') {
            const glued = glue(rules.endonym, [tok])
            body.push({ ...word(glued.text, glued.sources), alternatives: glued.alternatives })
            continue
          }
          if (/^\d+$/.test(text)) {
            const words = grammar.numberToWords(Number(text))
            if (words) body.push(word(words, [tok]))
            else body.push({ text: tok.word.text, source: [tok.word.text], kind: 'missing', alternatives: [] })
            continue
          }

          // "ouder dan": before "dan" a word that can be a comparative is one.
          if (tok.comparative && nextInClause && lower(index + 1) === 'dan') {
            flushPending()
            body.push(quality({ ...tok, adjective: { entry: tok.comparative, comparative: true } }))
            continue
          }
          // An ordinary word: as it stands when someone wrote it down, otherwise as the form it can be.
          const handMade = tok.exact && tok.exact.source !== 'generated'
          if (tok.noun && (tok.noun.entry === tok.exact ? handMade : tok.noun.entry.source !== 'generated' || !tok.exact)) {
            body.push(plainNoun(tok))
            continue
          }
          if (tok.adjective && (handMade || tok.adjective.entry !== tok.exact)) {
            flushPending()
            body.push(quality(tok))
            continue
          }
          if (text === 'minder' || text === 'meer') comparing = true
          const chosen = tok.exact ?? tok.noun?.entry ?? tok.verbs[0]?.entry
          if (tok.noun && chosen === tok.noun.entry) {
            body.push(plainNoun(tok))
            continue
          }
          if (chosen) {
            const glued = glue(chosen.lhx, [tok])
            body.push(word(glued.text, glued.sources, chosen, [...glued.alternatives, ...alternativesOf(tok, chosen)]))
            continue
          }
          if (/^\p{Lu}/u.test(tok.word.text) && index > 0) {
            const glued = glue(tok.word.text, [tok])
            body.push({ text: glued.text, source: glued.sources.map(source => source.word.text), kind: 'name', alternatives: [] })
            continue
          }
          flushPending()
          body.push({ text: tok.word.text, source: [tok.word.text], kind: 'missing', alternatives: [] })
        }
        flushPending()

        // ── The order of the language ──────────────────────────────────────────────────────────────────────
        if (options.dropSubject && subjectPiece && personal && ['jo', 'du', 'nos', 'jullos'].includes(person)) {
          body.splice(body.indexOf(subjectPiece), 1)
          leftOut.push(...subjectPiece.source)
          notes.add('subjectDropped')
        }
        const denialPiece = denial ? word(rules.verbs.negation, denial.source) : undefined
        if (denialPiece && !commanding) notes.add('negation')
        const ordered: Piece[] = []
        if (commanding && verbPiece) {
          ordered.push(...leading, verbPiece, ...body)
        }
        else if (existential && verbPiece) {
          ordered.push(...leading, ...(denialPiece ? [denialPiece] : []), verbPiece, ...body)
        }
        else if (verbPiece) {
          if (body.length > 0) notes.add('verbLast')
          ordered.push(...leading, ...body, ...(denialPiece ? [denialPiece] : []), verbPiece)
        }
        else {
          // No verb: the denial stays where the Dutch has it, before what it denies.
          const before = denial ? Math.min(denial.at, body.length) : 0
          ordered.push(...leading, ...body.slice(0, before), ...(denialPiece ? [denialPiece] : []), ...body.slice(before))
        }
        if (atAll && denialPiece) ordered.push(word(rules.syntax.atAll, [atAll]))
        else if (atAll) ordered.push({ text: atAll.word.text, source: [atAll.word.text], kind: 'missing', alternatives: [] })

        if (ordered.length > 0 && pieces.length > 0) {
          const subordinate = whether || isSubordinator(start) || opener.opensClause || openerWord in PREPOSITION_AS_CONJUNCTION || questionWords.has(openerWord)
          ordered[0]!.commaBefore = opener.word.commaBefore || subordinate
        }
        pieces.push(...ordered)
        if (finite || wish) hadClause = true
      })

      // ── The sentence as text ───────────────────────────────────────────────────────────────────────────────
      const shown = (piece: Piece) => piece.kind === 'missing' ? `[${piece.text}]` : piece.text
      let text = pieces.map((piece, index) => `${index === 0 ? '' : piece.commaBefore ? ', ' : ' '}${shown(piece)}`).join('')
      if (sentence.capital) text = capitalise(text)
      const question = sentence.mark === '?'
      if (question) notes.add('question')
      if (question && !wordQuestion) text = `${text}, ${rules.syntax.questionTag}`
      const exclaims = sentence.mark === '!' || command
      if (text && (sentence.mark || command)) text = `${question ? '¿' : exclaims ? '¡' : ''}${text}.`

      return {
        source: sentence.source,
        text,
        pieces,
        missing: pieces.filter(piece => piece.kind === 'missing').flatMap(piece => piece.source),
        leftOut,
        notes: TRANSLATION_NOTES.filter(note => notes.has(note)),
        phrase: false,
      }
    }

    const sentences: TranslatedSentence[] = []
    for (const sentence of splitDutch(text)) sentences.push(await translateSentence(sentence))
    return {
      text: sentences.map(sentence => sentence.text).join(' '),
      sentences,
      missing: [...new Set(sentences.flatMap(sentence => sentence.missing))],
    }
  }

  return { translate }
}

export type Translator = ReturnType<typeof createTranslator>

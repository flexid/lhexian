/**
 * The checks behind `pnpm lexicon:check`: everything that must hold for the language files
 * beyond their shape (which `sources.ts` checks while loading).
 */
import { compareHeadwords } from '../../shared/lexicon/keys.ts'
import { checkPunctuation, checkWord } from '../../shared/lexicon/spelling.ts'
import type { SpellingOptions, SpellingRule } from '../../shared/lexicon/spelling.ts'
import { PATHS } from './sources.ts'
import type { Issue, Origin, Sources } from './sources.ts'

/** What each spelling rule says, for the message of an issue. */
const RULE_TEXT: Record<SpellingRule, string> = {
  'letters-not-used': 'uses a letter the language does not have',
  'w-only-after-k': 'has a w that does not follow a k',
  'o-slash-only-in-pjor': 'has an ø outside pjør; write eu',
  'y-only-in-diphthong-or-after-l-n-p': 'has a y outside a diphthong and not after l, n or p; write j',
  'j-not-after-l-n-p': 'has a j after l, n or p; write y',
  'ei-before-r': 'has ey before r; write ei',
  'no-closing-mark': 'has a closing ? or !, which Lhexian does not use',
  'opening-mark-needs-full-stop': 'opens with ¿ or ¡ but does not close with a full stop',
  'characters': 'may only contain lower-case letters, with a hyphen in front or inside',
}

/** Words that the spelling rule on w names as exceptions (`orthography.rules` in rules.yaml). */
const W_EXCEPTIONS_NAMED_IN_THE_RULE = ['awel']

/** An issue that is known and accepted for now: reported to the maintainers, not a reason to fail. */
export interface KnownIssue {
  file: string
  rule: string
  lhx: string
}

export interface ValidationResult {
  issues: Issue[]
  /** How many generated words break each spelling rule. Nobody edits those by hand, so they never fail the check. */
  generatedSpelling: Partial<Record<SpellingRule, number>>
}

/** Spelling options derived from the sources: the unused letters and the regional words that may keep a w. */
export function spellingOptions(sources: Sources): SpellingOptions {
  return {
    notUsed: sources.lettersNotUsed,
    // "w only after k (kw) and in a handful of regional words (awel)": the regional file is that handful,
    // together with the one word the rule names itself.
    wExceptions: new Set([...sources.regional.map(record => record.lhx), ...W_EXCEPTIONS_NAMED_IN_THE_RULE]),
  }
}

export function validateSources(sources: Sources, knownIssues: readonly KnownIssue[] = []): ValidationResult {
  const issues: Issue[] = []
  const options = spellingOptions(sources)
  const known = new Set(knownIssues.map(issue => `${issue.file}|${issue.rule}|${issue.lhx}`))

  /** Reports a broken spelling rule: as a note when it is a known issue, as an error otherwise. */
  const reportSpelling = (rule: SpellingRule, lhx: string, origin: Origin) => {
    const isKnown = known.has(`${origin.file}|${rule}|${lhx}`)
    issues.push({
      level: isKnown ? 'note' : 'error',
      ...origin,
      rule,
      message: `"${lhx}" ${RULE_TEXT[rule]}${isKnown ? ' (known issue)' : ''}`,
    })
  }

  // 1. Spelling of every hand-made word.
  const handMade: { lhx: string, origin: Origin }[] = [
    ...sources.core,
    ...sources.regional,
    ...sources.slangWords,
    ...sources.overrides,
  ]
  for (const record of handMade) {
    for (const rule of checkWord(record.lhx, options)) reportSpelling(rule, record.lhx, record.origin)
  }

  // 2. Punctuation of every phrase and sentence.
  const sentences: { lhx: string, origin: Origin }[] = [
    ...sources.phrasebook.flatMap(group => group.phrases),
    ...sources.examples.flatMap(chapter => chapter.sentences),
    ...Object.values(sources.expressions).flat(),
    ...sources.dialogue,
  ]
  for (const sentence of sentences) {
    for (const rule of checkPunctuation(sentence.lhx)) reportSpelling(rule, sentence.lhx, sentence.origin)
  }

  // 3. No headword twice within a file.
  const duplicates = (file: string, records: { nl: string | string[], origin: Origin }[]) => {
    const seen = new Map<string, number>()
    for (const record of records) {
      for (const nl of [record.nl].flat()) {
        const firstLine = seen.get(nl)
        if (firstLine !== undefined) {
          issues.push({ level: 'error', ...record.origin, rule: 'duplicate-headword', message: `"${nl}" is already defined on line ${firstLine} of ${file}` })
        }
        else {
          seen.set(nl, record.origin.line)
        }
      }
    }
  }
  duplicates(PATHS.core, sources.core)
  duplicates(PATHS.regional, sources.regional)
  duplicates(PATHS.slang, sources.slangWords)
  duplicates(PATHS.overrides, sources.overrides)
  duplicates(PATHS.generated, sources.generated)

  // 4. Alphabetical order of the files that are keyed by headword.
  for (const [file, records] of [[PATHS.core, sources.core], [PATHS.overrides, sources.overrides]] as const) {
    for (let index = 1; index < records.length; index++) {
      const previous = records[index - 1]!
      const current = records[index]!
      if (compareHeadwords(previous.nl, current.nl) > 0) {
        issues.push({
          level: 'error',
          ...current.origin,
          rule: 'order',
          message: `"${current.nl}" comes after "${previous.nl}" but sorts before it; run "pnpm lexicon:check --fix" to sort ${file}`,
        })
      }
    }
  }

  // 5. An override corrects a generated word; a new word belongs in core.yaml.
  const generatedHeadwords = new Set(sources.generated.map(record => record.nl))
  for (const record of sources.overrides) {
    if (!generatedHeadwords.has(record.nl)) {
      issues.push({ level: 'error', ...record.origin, rule: 'override-target', message: `"${record.nl}" is not a generated word; add a new word to ${PATHS.core} instead` })
    }
  }

  // 6. A hand-made word whose Lhexian form already means something else: worth a second look, not an error.
  const meanings = new Map<string, Set<string>>()
  const remember = (lhx: string, nl: string | string[]) => {
    const set = meanings.get(lhx) ?? new Set<string>()
    for (const headword of [nl].flat()) set.add(headword)
    meanings.set(lhx, set)
  }
  for (const record of sources.generated) remember(record.lhx, record.nl)
  for (const record of [...sources.core, ...sources.regional, ...sources.slangWords, ...sources.overrides]) remember(record.lhx, record.nl)
  for (const record of [...sources.core, ...sources.regional, ...sources.slangWords, ...sources.overrides]) {
    const own = new Set([record.nl].flat())
    const others = [...(meanings.get(record.lhx) ?? [])].filter(nl => !own.has(nl))
    if (others.length > 0) {
      issues.push({
        level: 'warning',
        ...record.origin,
        rule: 'shared-form',
        message: `"${record.lhx}" also stands for ${others.slice(0, 5).map(nl => `"${nl}"`).join(', ')}${others.length > 5 ? ` and ${others.length - 5} more` : ''}`,
      })
    }
  }

  // 7. Third-party material must point at existing headwords.
  const headwords = new Set<string>(generatedHeadwords)
  for (const record of sources.core) headwords.add(record.nl)
  for (const record of [...sources.regional, ...sources.slangWords]) record.nl.forEach(nl => headwords.add(nl))
  for (const [name, keys] of [[PATHS.gloss, sources.gloss.keys()], [PATHS.lookup, sources.lookup.keys()]] as const) {
    for (const nl of keys) {
      if (!headwords.has(nl)) issues.push({ level: 'error', file: name, rule: 'unknown-headword', message: `"${nl}" is not a headword of the lexicon` })
    }
  }

  // 8. The words for on the way are headwords of the dictionary, each named once.
  const travelSeen = new Set<string>()
  for (const theme of sources.travel) {
    for (const nl of theme.words) {
      if (!headwords.has(nl)) issues.push({ level: 'error', ...theme.origin, rule: 'unknown-headword', message: `"${nl}" (theme ${theme.theme}) is not a headword of the lexicon` })
      if (travelSeen.has(nl)) issues.push({ level: 'error', ...theme.origin, rule: 'duplicate-headword', message: `"${nl}" is listed twice among the words for on the way` })
      travelSeen.add(nl)
    }
  }

  // 9. The meanings: every file says what all the basics mean, and nothing points at what does not exist.
  const basics = basicsOf(sources)
  const everySentence = new Set(sentences.map(sentence => sentence.lhx))
  const withLiteral = new Set(Object.values(sources.expressions).flat().filter(expression => expression.literal_nl).map(expression => expression.lhx))
  for (const meanings of Object.values(sources.meanings)) {
    const file = meanings.file
    const report = (rule: string, message: string) => issues.push({ level: 'error', file, rule, message })
    for (const nl of basics.words) if (!meanings.words[nl]) report('basics-not-covered', `the word "${nl}" has no meaning`)
    for (const group of basics.groups) if (!meanings.groups[group]) report('basics-not-covered', `the heading "${group}" of the phrasebook has no translation`)
    for (const lhx of basics.phrases) if (!meanings.phrases[lhx]) report('basics-not-covered', `the phrase "${lhx}" has no translation`)
    for (const nl of Object.keys(meanings.words)) if (!headwords.has(nl)) report('unknown-headword', `"${nl}" is not a headword of the lexicon`)
    for (const group of Object.keys(meanings.groups)) if (!basics.groups.has(group)) report('unknown-phrase', `"${group}" is not a heading of the phrasebook`)
    for (const lhx of Object.keys(meanings.phrases)) if (!everySentence.has(lhx)) report('unknown-phrase', `"${lhx}" is not a phrase, an example or an expression of the language`)
    for (const lhx of Object.keys(meanings.literal ?? {})) if (!withLiteral.has(lhx)) report('unknown-phrase', `"${lhx}" is not an expression with a literal meaning`)
    for (const [nl, words] of Object.entries(meanings.words)) {
      if (new Set(words).size !== words.length) report('duplicate-meaning', `"${nl}" has the same meaning twice`)
      if (words.some(meaning => meaning.trim() !== meaning)) report('schema', `a meaning of "${nl}" starts or ends with a space`)
    }
  }

  // 10. Spelling of the generated words: counted, never fatal.
  const generatedSpelling: Partial<Record<SpellingRule, number>> = {}
  for (const record of sources.generated) {
    for (const rule of checkWord(record.lhx, options)) generatedSpelling[rule] = (generatedSpelling[rule] ?? 0) + 1
  }

  return { issues, generatedSpelling }
}

/**
 * The basics: what every language of the meanings must cover. The hand-made words, the words for on the way
 * and the phrasebook with its headings.
 */
export function basicsOf(sources: Sources): { words: Set<string>, groups: Set<string>, phrases: Set<string> } {
  return {
    words: new Set([
      ...sources.core.map(record => record.nl),
      ...sources.regional.flatMap(record => record.nl),
      ...sources.travel.flatMap(theme => theme.words),
    ]),
    groups: new Set(sources.phrasebook.map(group => group.group)),
    phrases: new Set(sources.phrasebook.flatMap(group => group.phrases.map(phrase => phrase.lhx))),
  }
}

/**
 * Sorts the one-line entries of a YAML file that is keyed by headword. Comment lines and anything else that is
 * not an entry stay where they are, above the entries. Returns the new text.
 */
export function sortEntryLines(text: string): string {
  const lines = text.split('\n')
  const isEntry = (line: string) => /^- \{/.test(line)
  const headword = (line: string) => /^- \{\s*nl:\s*(?:'([^']*)'|"([^"]*)"|([^,}]+))/.exec(line)?.slice(1).find(value => value !== undefined)?.trim() ?? ''

  const entries = lines.filter(isEntry).sort((a, b) => compareHeadwords(headword(a), headword(b)))
  const rest = lines.filter(line => !isEntry(line))
  // Keep one trailing newline.
  while (rest.length > 0 && rest[rest.length - 1] === '') rest.pop()
  return [...rest, ...entries, ''].join('\n')
}

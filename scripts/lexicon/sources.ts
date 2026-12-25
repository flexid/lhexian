/**
 * Reads the language files below `language/` and checks their shape.
 * Everything else in the lexicon tooling (validation, the shard build) starts from `loadSources`.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isMap, isSeq, LineCounter, parseDocument } from 'yaml'
import type { Node } from 'yaml'
import { z } from 'zod'
import { CORNERS, KINDS, LOOKUP_LANGUAGES, PARTS_OF_SPEECH, REGIONAL_GROUPS, TRAVEL_THEMES } from '../../shared/lexicon/types.ts'
import type { LookupLanguage } from '../../shared/lexicon/types.ts'

/** A problem found in a language file. */
export interface Issue {
  /** Errors fail the check; warnings and notes are reported only. */
  level: 'error' | 'warning' | 'note'
  /** Path relative to the repository root. */
  file: string
  /** Line number, starting at 1, when known. */
  line?: number
  /** Short identifier of the rule, e.g. `schema` or `j-not-after-l-n-p`. */
  rule: string
  message: string
}

/** Where a record was read from; used in messages. */
export interface Origin {
  file: string
  line: number
}

const pos = z.enum(PARTS_OF_SPEECH)
const word = z.string().min(1)
/** Optional recording, as a path below `public/audio/`. */
const audio = z.string().regex(/^[a-z0-9/_-]+\.(mp3|ogg|opus|m4a)$/).optional()

export const coreSchema = z.strictObject({
  nl: word,
  lhx: word,
  pos,
  note_nl: z.string().optional(),
  audio,
})

export const regionalSchema = z.strictObject({
  lhx: word,
  nl: z.array(word).min(1),
  group: z.enum(REGIONAL_GROUPS),
  pos,
  note_nl: z.string().optional(),
  audio,
})

export const slangWordSchema = z.strictObject({
  lhx: word,
  nl: z.array(word).min(1),
  pos,
  note_nl: z.string().optional(),
  audio,
})

export const expressionSchema = z.strictObject({
  lhx: word,
  pron_nl: z.string().min(1),
  nl: z.string().min(1),
  literal_nl: z.string().optional(),
  strength: z.number().int().min(0).max(4).optional(),
  audio,
})

export const dialogueLineSchema = z.strictObject({
  who: z.string().min(1),
  lhx: word,
  nl: z.string().min(1),
})

export const overrideSchema = z.strictObject({
  nl: word,
  lhx: word,
  pos,
  reason: z.string().optional(),
  note_nl: z.string().optional(),
  audio,
})

export const generatedSchema = z.strictObject({
  nl: word,
  lhx: word,
  pos,
  kind: z.enum(KINDS),
  parts: z.array(word).min(1).optional(),
  corners: z.tuple([z.enum(CORNERS), z.enum(CORNERS)]).optional(),
  accent: z.enum(CORNERS).optional(),
})

export const phraseSchema = z.strictObject({
  nl: z.string().min(1),
  lhx: word,
  pron_nl: z.string().min(1),
  audio,
})

export const phraseGroupSchema = z.strictObject({
  group_nl: z.string().min(1),
  phrases: z.array(phraseSchema).min(1),
})

export const exampleSchema = z.strictObject({
  lhx: word,
  nl: z.string().min(1),
  /** Speaker, for the lines of a dialogue. */
  who: z.string().min(1).optional(),
})

export const exampleChapterSchema = z.strictObject({
  chapter_nl: z.string().min(1),
  sentences: z.array(exampleSchema).min(1),
})

export const glossSchema = z.strictObject({ nl: word, gloss_nl: z.string().min(1) })

export const lookupSchema = z.strictObject({
  nl: word,
  tr: z.partialRecord(z.enum(LOOKUP_LANGUAGES), z.array(z.string().min(1)).min(1)),
})

/** How many meanings a word may have in one language. The first is the one a card shows. */
export const MAX_MEANINGS = 4

/** One file of `language/meanings/`: what the basics mean in one language, written by hand. */
export const meaningsSchema = z.strictObject({
  /** By Dutch headword. */
  words: z.record(word, z.array(z.string().min(1)).min(1).max(MAX_MEANINGS)),
  /** The headings of the phrasebook, by their Dutch name. */
  groups: z.record(z.string().min(1), z.string().min(1)),
  /** Phrases, example sentences, expressions and lines of dialogue, by their Lhexian text. */
  phrases: z.record(z.string().min(1), z.string().min(1)),
  /** What an expression says word for word, by its Lhexian text. */
  literal: z.record(z.string().min(1), z.string().min(1)).optional(),
})

export const travelThemeSchema = z.strictObject({
  theme: z.enum(TRAVEL_THEMES),
  /** Dutch headwords of the dictionary. */
  words: z.array(word).min(1),
})

export type Meanings = z.infer<typeof meaningsSchema> & { file: string }
export type TravelThemeRecord = z.infer<typeof travelThemeSchema> & { origin: Origin }
export type CoreRecord = z.infer<typeof coreSchema> & { origin: Origin }
export type RegionalRecord = z.infer<typeof regionalSchema> & { origin: Origin }
export type SlangWordRecord = z.infer<typeof slangWordSchema> & { origin: Origin }
export type ExpressionRecord = z.infer<typeof expressionSchema> & { origin: Origin }
export type DialogueLine = z.infer<typeof dialogueLineSchema> & { origin: Origin }
export type OverrideRecord = z.infer<typeof overrideSchema> & { origin: Origin }
export type GeneratedRecord = z.infer<typeof generatedSchema> & { origin: Origin }
export type PhraseRecord = z.infer<typeof phraseSchema> & { origin: Origin }
export type ExampleRecord = z.infer<typeof exampleSchema> & { origin: Origin }
export type LookupWords = z.infer<typeof lookupSchema>['tr']

export interface Sources {
  /** `language/VERSION` */
  version: string
  /** `orthography.not_used` from the grammar rules. */
  lettersNotUsed: string[]
  core: CoreRecord[]
  regional: RegionalRecord[]
  slangWords: SlangWordRecord[]
  /** Slang expressions per group (expletives, insults, …). */
  expressions: Record<string, ExpressionRecord[]>
  dialogue: DialogueLine[]
  overrides: OverrideRecord[]
  generated: GeneratedRecord[]
  phrasebook: { group: string, phrases: PhraseRecord[] }[]
  examples: { chapter: string, sentences: ExampleRecord[] }[]
  /** Short Dutch definitions by headword. Third-party material. */
  gloss: Map<string, string>
  /** Lookup words by headword. Third-party material. */
  lookup: Map<string, LookupWords>
  /** What the basics mean, per language. Written by hand. */
  meanings: Partial<Record<LookupLanguage, Meanings>>
  /** The words for on the way: headwords of the dictionary, theme by theme. */
  travel: TravelThemeRecord[]
}

export const PATHS = {
  version: 'language/VERSION',
  rules: 'language/grammar/rules.yaml',
  core: 'language/lexicon/core.yaml',
  regional: 'language/lexicon/regional.yaml',
  slang: 'language/lexicon/slang.yaml',
  overrides: 'language/lexicon/overrides.yaml',
  generated: 'language/lexicon/generated',
  phrasebook: 'language/phrases/phrasebook.yaml',
  examples: 'language/phrases/examples.yaml',
  travel: 'language/phrases/travel.yaml',
  meanings: 'language/meanings',
  gloss: 'language/third-party/gloss-nl',
  lookup: 'language/third-party/lookup',
} as const

/** Turns the problems zod found into issues. */
function schemaIssues(error: z.ZodError, origin: Origin): Issue[] {
  return error.issues.map(issue => ({
    level: 'error' as const,
    file: origin.file,
    line: origin.line,
    rule: 'schema',
    message: `${issue.path.length > 0 ? `${issue.path.join('.')}: ` : ''}${issue.message}`,
  }))
}

/** A YAML file as a document, with a way to find the line of each node. */
function readYaml(root: string, file: string) {
  const lineCounter = new LineCounter()
  const document = parseDocument(readFileSync(join(root, file), 'utf8'), { lineCounter })
  const lineOf = (node: Node | null | undefined): number => (node?.range ? lineCounter.linePos(node.range[0]).line : 1)
  return { document, lineOf }
}

/** Parses each item of a YAML sequence with a schema, collecting issues for the items that do not fit. */
function parseItems<T>(
  items: readonly unknown[],
  schema: z.ZodType<T>,
  file: string,
  lineOf: (node: Node | null | undefined) => number,
  issues: Issue[],
): (T & { origin: Origin })[] {
  const records: (T & { origin: Origin })[] = []
  for (const item of items) {
    const node = item as Node
    const origin = { file, line: lineOf(node) }
    const result = schema.safeParse(node.toJSON())
    if (result.success) records.push({ ...result.data, origin })
    else issues.push(...schemaIssues(result.error, origin))
  }
  return records
}

/** Reads every `.jsonl` file in a directory and parses each line with a schema. */
function readJsonLines<T>(root: string, directory: string, schema: z.ZodType<T>, issues: Issue[], onRecord: (record: T, origin: Origin) => void): void {
  for (const name of readdirSync(join(root, directory)).filter(file => file.endsWith('.jsonl')).sort()) {
    const file = `${directory}/${name}`
    const lines = readFileSync(join(root, file), 'utf8').split('\n')
    lines.forEach((line, index) => {
      if (line.trim() === '') return
      const origin = { file, line: index + 1 }
      let value: unknown
      try {
        value = JSON.parse(line)
      }
      catch {
        issues.push({ level: 'error', ...origin, rule: 'schema', message: 'not valid JSON' })
        return
      }
      const result = schema.safeParse(value)
      if (result.success) onRecord(result.data, origin)
      else issues.push(...schemaIssues(result.error, origin))
    })
  }
}

/**
 * Loads all language files below `root`. Records that do not fit their schema are left out
 * and reported in `issues`; the caller decides whether that is fatal.
 */
export function loadSources(root: string): { sources: Sources, issues: Issue[] } {
  const issues: Issue[] = []

  /** Top-level sequence of a YAML file, or an empty list (with an issue) when the file holds something else. */
  const sequence = (file: string) => {
    const { document, lineOf } = readYaml(root, file)
    for (const error of document.errors) {
      issues.push({ level: 'error', file, line: error.linePos?.[0].line, rule: 'yaml', message: error.message })
    }
    const contents = document.contents
    if (contents === null) return { items: [] as unknown[], lineOf }
    if (!isSeq(contents)) {
      issues.push({ level: 'error', file, line: 1, rule: 'schema', message: 'expected a list of entries' })
      return { items: [] as unknown[], lineOf }
    }
    return { items: contents.items as unknown[], lineOf }
  }

  const coreFile = sequence(PATHS.core)
  const core = parseItems(coreFile.items, coreSchema, PATHS.core, coreFile.lineOf, issues)

  const regionalFile = sequence(PATHS.regional)
  const regional = parseItems(regionalFile.items, regionalSchema, PATHS.regional, regionalFile.lineOf, issues)

  const overridesFile = sequence(PATHS.overrides)
  const overrides = parseItems(overridesFile.items, overrideSchema, PATHS.overrides, overridesFile.lineOf, issues)

  // slang.yaml is a map: words, expressions (a map of groups) and dialogue.
  const slang = readYaml(root, PATHS.slang)
  let slangWords: SlangWordRecord[] = []
  const expressions: Record<string, ExpressionRecord[]> = {}
  let dialogue: DialogueLine[] = []
  if (isMap(slang.document.contents)) {
    const wordsNode = slang.document.get('words', true)
    if (isSeq(wordsNode)) slangWords = parseItems(wordsNode.items, slangWordSchema, PATHS.slang, slang.lineOf, issues)
    const expressionsNode = slang.document.get('expressions', true)
    if (isMap(expressionsNode)) {
      for (const pair of expressionsNode.items) {
        const group = String((pair.key as { value?: unknown }).value)
        if (isSeq(pair.value)) expressions[group] = parseItems(pair.value.items, expressionSchema, PATHS.slang, slang.lineOf, issues)
      }
    }
    const dialogueNode = slang.document.get('dialogue', true)
    if (isSeq(dialogueNode)) dialogue = parseItems(dialogueNode.items, dialogueLineSchema, PATHS.slang, slang.lineOf, issues)
  }
  else {
    issues.push({ level: 'error', file: PATHS.slang, line: 1, rule: 'schema', message: 'expected the keys words, expressions and dialogue' })
  }

  // Phrasebook and examples: groups of one-line records.
  const phrasebook: Sources['phrasebook'] = []
  const phrasebookFile = sequence(PATHS.phrasebook)
  for (const item of phrasebookFile.items) {
    const node = item as Node
    const result = phraseGroupSchema.safeParse(node.toJSON())
    if (!result.success) {
      issues.push(...schemaIssues(result.error, { file: PATHS.phrasebook, line: phrasebookFile.lineOf(node) }))
      continue
    }
    const phrasesNode = isMap(node) ? node.get('phrases', true) : undefined
    const phraseNodes = isSeq(phrasesNode) ? phrasesNode.items : []
    phrasebook.push({
      group: result.data.group_nl,
      phrases: result.data.phrases.map((phrase, index) => ({
        ...phrase,
        origin: { file: PATHS.phrasebook, line: phrasebookFile.lineOf(phraseNodes[index] as Node) },
      })),
    })
  }

  const examples: Sources['examples'] = []
  const examplesFile = sequence(PATHS.examples)
  for (const item of examplesFile.items) {
    const node = item as Node
    const result = exampleChapterSchema.safeParse(node.toJSON())
    if (!result.success) {
      issues.push(...schemaIssues(result.error, { file: PATHS.examples, line: examplesFile.lineOf(node) }))
      continue
    }
    const sentencesNode = isMap(node) ? node.get('sentences', true) : undefined
    const sentenceNodes = isSeq(sentencesNode) ? sentencesNode.items : []
    examples.push({
      chapter: result.data.chapter_nl,
      sentences: result.data.sentences.map((sentence, index) => ({
        ...sentence,
        origin: { file: PATHS.examples, line: examplesFile.lineOf(sentenceNodes[index] as Node) },
      })),
    })
  }

  const generated: GeneratedRecord[] = []
  readJsonLines(root, PATHS.generated, generatedSchema, issues, (record, origin) => generated.push({ ...record, origin }))

  const gloss = new Map<string, string>()
  if (existsSync(join(root, PATHS.gloss))) {
    readJsonLines(root, PATHS.gloss, glossSchema, issues, record => gloss.set(record.nl, record.gloss_nl))
  }
  const lookup = new Map<string, LookupWords>()
  if (existsSync(join(root, PATHS.lookup))) {
    readJsonLines(root, PATHS.lookup, lookupSchema, issues, record => lookup.set(record.nl, record.tr))
  }

  const travel: TravelThemeRecord[] = []
  if (existsSync(join(root, PATHS.travel))) {
    const travelFile = sequence(PATHS.travel)
    travel.push(...parseItems(travelFile.items, travelThemeSchema, PATHS.travel, travelFile.lineOf, issues))
  }

  // One file of meanings per language, named after the code of the language.
  const meanings: Sources['meanings'] = {}
  if (existsSync(join(root, PATHS.meanings))) {
    for (const name of readdirSync(join(root, PATHS.meanings)).filter(file => file.endsWith('.yaml')).sort()) {
      const file = `${PATHS.meanings}/${name}`
      const code = name.replace(/\.yaml$/, '')
      if (!(LOOKUP_LANGUAGES as readonly string[]).includes(code)) {
        issues.push({ level: 'error', file, line: 1, rule: 'schema', message: `"${code}" is not a language the dictionary can be searched in (${LOOKUP_LANGUAGES.join(', ')})` })
        continue
      }
      const { document } = readYaml(root, file)
      for (const error of document.errors) {
        issues.push({ level: 'error', file, line: error.linePos?.[0].line, rule: 'yaml', message: error.message })
      }
      const result = meaningsSchema.safeParse(document.toJSON())
      if (result.success) meanings[code as LookupLanguage] = { ...result.data, file }
      else issues.push(...schemaIssues(result.error, { file, line: 1 }))
    }
  }

  const rules = readYaml(root, PATHS.rules).document.toJSON() as { orthography?: { not_used?: unknown } }
  const notUsed = rules.orthography?.not_used
  const lettersNotUsed = Array.isArray(notUsed) ? notUsed.map(String) : []
  if (lettersNotUsed.length === 0) {
    issues.push({ level: 'error', file: PATHS.rules, rule: 'schema', message: 'orthography.not_used is missing or empty' })
  }

  const sources: Sources = {
    version: readFileSync(join(root, PATHS.version), 'utf8').trim(),
    lettersNotUsed,
    core,
    regional,
    slangWords,
    expressions,
    dialogue,
    overrides,
    generated,
    phrasebook,
    examples,
    gloss,
    lookup,
    meanings,
    travel,
  }
  return { sources, issues }
}

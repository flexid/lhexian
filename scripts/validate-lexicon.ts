/**
 * `pnpm lexicon:check`: validates the language files.
 *
 * Usage: node scripts/validate-lexicon.ts [--fix] [--verbose]
 *
 *   --fix      sort the YAML files that are keyed by headword, then check
 *   --verbose  also list warnings and known issues one by one
 *
 * Exits with 1 when there is at least one error. On GitHub Actions, errors and warnings
 * show up as annotations on the changed lines.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { mergeLexicon } from './lexicon/merge.ts'
import { loadSources, PATHS } from './lexicon/sources.ts'
import type { Issue } from './lexicon/sources.ts'
import { sortEntryLines, validateSources } from './lexicon/validate.ts'
import type { KnownIssue } from './lexicon/validate.ts'

const root = resolve('.')
const fix = process.argv.includes('--fix')
const verbose = process.argv.includes('--verbose')

/** Issues in the delivered data that are reported to the maintainers and accepted until they decide. */
const KNOWN_ISSUES_FILE = 'tests/fixtures/lexicon-known-issues.json'

if (fix) {
  for (const file of [PATHS.core, PATHS.overrides]) {
    const path = join(root, file)
    const before = readFileSync(path, 'utf8')
    const after = sortEntryLines(before)
    if (after !== before) {
      writeFileSync(path, after)
      console.log(`Sorted ${file}`)
    }
  }
}

const knownIssues: KnownIssue[] = existsSync(join(root, KNOWN_ISSUES_FILE))
  ? JSON.parse(readFileSync(join(root, KNOWN_ISSUES_FILE), 'utf8'))
  : []

const { sources, issues: loadIssues } = loadSources(root)
const { entries, issues: mergeIssues } = mergeLexicon(sources)
const { issues: validationIssues, generatedSpelling } = validateSources(sources, knownIssues)
const issues: Issue[] = [...loadIssues, ...mergeIssues, ...validationIssues]

const errors = issues.filter(issue => issue.level === 'error')
const warnings = issues.filter(issue => issue.level === 'warning')
const notes = issues.filter(issue => issue.level === 'note')

const where = (issue: Issue) => (issue.line ? `${issue.file}:${issue.line}` : issue.file)
const onGitHub = process.env.GITHUB_ACTIONS === 'true'

/** Prints an issue; on GitHub Actions also as an annotation. */
function print(issue: Issue) {
  console.log(`  ${issue.level.padEnd(7)} ${where(issue)}  ${issue.message}  [${issue.rule}]`)
  if (onGitHub && issue.level !== 'note') {
    const position = issue.line ? `file=${issue.file},line=${issue.line}` : `file=${issue.file}`
    console.log(`::${issue.level} ${position},title=${issue.rule}::${issue.message}`)
  }
}

console.log(`Lexicon check, language version ${sources.version}`)
console.log(`  ${entries.length.toLocaleString('en')} headwords: ${sources.core.length} core, ${sources.regional.length} regional, ${sources.slangWords.length} slang, ${sources.overrides.length} overrides, ${sources.generated.length.toLocaleString('en')} generated`)

errors.forEach(print)
if (verbose) {
  warnings.forEach(print)
  notes.forEach(print)
}
else {
  if (warnings.length > 0) console.log(`  ${warnings.length} warning(s); run with --verbose to list them`)
  if (notes.length > 0) console.log(`  ${notes.length} known issue(s); run with --verbose to list them`)
}

const generatedTotal = Object.values(generatedSpelling).reduce((sum, count) => sum + (count ?? 0), 0)
if (generatedTotal > 0) {
  const detail = Object.entries(generatedSpelling).map(([rule, count]) => `${rule}: ${count}`).join(', ')
  console.log(`  generated words that break a spelling rule (not fatal; correct them in ${PATHS.overrides}): ${detail}`)
}

if (errors.length > 0) {
  console.error(`Lexicon check failed: ${errors.length} error(s).`)
  process.exitCode = 1
}
else {
  console.log('Lexicon check passed.')
}

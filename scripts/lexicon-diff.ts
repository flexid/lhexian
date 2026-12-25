/**
 * Says which words and phrases differ between two checkouts of the repository.
 *
 * Usage: node scripts/lexicon-diff.ts --base <folder> --head <folder> [--out <file>]
 *
 * Prints Markdown, or writes it to `--out`. The folders are read as data only: nothing in them is run.
 */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { diffLexicons, phraseLines, renderFailure, renderSummary } from './lexicon/diff.ts'
import { mergeLexicon } from './lexicon/merge.ts'
import { loadSources } from './lexicon/sources.ts'

const { values } = parseArgs({ options: { base: { type: 'string' }, head: { type: 'string' }, out: { type: 'string' } } })
if (!values.base || !values.head) {
  console.error('Usage: node scripts/lexicon-diff.ts --base <folder> --head <folder> [--out <file>]')
  process.exit(2)
}

/** The merged lexicon and the phrases of one checkout. */
function read(root: string) {
  const { sources } = loadSources(resolve(root))
  return { entries: mergeLexicon(sources).entries, phrases: phraseLines(sources) }
}

let summary: string
try {
  summary = renderSummary(diffLexicons(read(values.base), read(values.head)))
}
catch (error) {
  console.error(error)
  summary = renderFailure()
}

if (values.out) writeFileSync(values.out, summary)
else process.stdout.write(summary)

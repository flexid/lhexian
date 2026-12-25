/**
 * Writes the texts of the site that CONTRIBUTING.md and CODE_OF_CONDUCT.md include into those documents.
 *
 *   pnpm docs:sync    writes them
 *   pnpm docs:check   fails when a document is out of step, and changes nothing
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { staleDocuments } from './docs/includes.ts'

const root = join(import.meta.dirname, '..')
const check = process.argv.includes('--check')
const stale = staleDocuments(root)

if (stale.length === 0) {
  console.log('The documents are in step with the texts of the site.')
}
else if (check) {
  for (const { file } of stale) console.error(`${file} is out of step with the text it includes. Run: pnpm docs:sync`)
  process.exitCode = 1
}
else {
  for (const { file, expected } of stale) {
    writeFileSync(join(root, file), expected)
    console.log(`Wrote ${file}`)
  }
}

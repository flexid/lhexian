/**
 * A fingerprint of everything the PDFs are made from. When it is the same as that of the last build, the
 * PDFs are still right and the build can be skipped.
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/** Every file below a path, sorted, so the fingerprint does not depend on the order of the file system. */
function filesBelow(path: string): string[] {
  if (!existsSync(path)) return []
  if (statSync(path).isFile()) return [path]
  return readdirSync(path)
    .filter(name => !name.startsWith('.'))
    .sort()
    .flatMap(name => filesBelow(join(path, name)))
}

export interface InputOptions {
  /** Values that are part of the fingerprint without being files: a format version, a language. */
  extra?: readonly string[]
  /** Files that the build writes itself, relative to `root`; they are not inputs. */
  ignore?: readonly string[]
}

/** The hash of the names and the contents of the given files and folders, relative to `root`. */
export function hashInputs(root: string, paths: readonly string[], options: InputOptions = {}): string {
  const ignored = new Set((options.ignore ?? []).map(path => join(root, path)))
  const hash = createHash('sha256')
  for (const value of options.extra ?? []) hash.update(`${value}\0`)
  for (const path of paths) {
    for (const file of filesBelow(join(root, path))) {
      if (ignored.has(file)) continue
      hash.update(`${file.slice(root.length)}\0`)
      hash.update(readFileSync(file))
      hash.update('\0')
    }
  }
  return hash.digest('hex').slice(0, 16)
}

/** Bump when the build itself changes what it writes, so that unchanged inputs still trigger a rebuild. */
const FORMAT_VERSION = 2
/** Everything the PDFs are made from: the language, the lessons, and the code that sets the pages. */
const INPUTS = ['language', 'content', 'tools/pdf', 'shared', 'packages/lhx/src', 'app', 'i18n', 'modules', 'nuxt.config.ts', 'content.config.ts', 'pnpm-lock.yaml']
/** The page counts the build records: an output, not an input. */
export const PAGE_COUNTS = 'tools/pdf/page-counts.json'

/** The fingerprint of the inputs of the PDFs in one language. The site uses it to tell whether the PDFs are current. */
export function pdfFingerprint(root: string, locale: string): string {
  return hashInputs(root, INPUTS, { extra: [String(FORMAT_VERSION), locale], ignore: [PAGE_COUNTS] })
}

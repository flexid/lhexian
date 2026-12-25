/**
 * Secrecy check.
 *
 * Searches the public files of the repository (and, optionally, commit messages) for statements that must not
 * be published. What counts as such a statement is NOT stored in the repository: the patterns come from the
 * environment variable SECRECY_PATTERNS, which CI fills from a repository secret.
 *
 * Usage:
 *   node scripts/check-secrecy.ts [--root <dir>] [--commits <git range>] [--require]
 *
 *   --root <dir>      directory to scan (default: the current directory)
 *   --commits <range> also scan the commit messages in this git range, e.g. origin/main..HEAD
 *   --require         fail when SECRECY_PATTERNS is not set (used on the main repository in CI)
 *
 * SECRECY_PATTERNS holds one pattern per line. Each pattern is a case-insensitive regular expression;
 * start a line with `cs:` to make that pattern case-sensitive. Empty lines and lines that start with `#`
 * are ignored. Every line of every file is tested twice: as written, and with diacritics removed.
 *
 * A finding is reported as `path:line` only. The matching text and the pattern are never printed,
 * so the log of a public CI run does not give the list away.
 *
 * This file uses erasable TypeScript syntax only, so plain `node` can run it without a build step.
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

/** Paths (relative to the root, with forward slashes) that are not scanned. A trailing slash marks a directory. */
export const EXEMPT_PATHS = [
  // Bulk data and third-party material: scanned by nobody, edited by nobody.
  'language/lexicon/generated/',
  'language/third-party/',
  // Credits for the data sets behind the lookup words; it has to name each data set.
  'SOURCES.md',
  // Lock files and build output.
  'pnpm-lock.yaml',
  'node_modules/',
  '.git/',
  '.nuxt/',
  '.output/',
  '.vercel/',
  'public/_lexicon/',
  'public/downloads/',
]

/** File extensions that are never text. */
const BINARY_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'ico', 'pdf', 'woff', 'woff2', 'ttf', 'otf', 'mp3', 'ogg', 'wav', 'zip', 'gz',
])

/** A pattern line that starts with this prefix is matched case-sensitively. */
const CASE_SENSITIVE_PREFIX = 'cs:'

export interface Finding {
  /** File path relative to the root, or `commit <hash>` for a commit message. */
  where: string
  /** Line number, starting at 1. */
  line: number
}

/** Turns the content of SECRECY_PATTERNS into regular expressions. Throws on an invalid pattern. */
export function parsePatterns(source: string): RegExp[] {
  return source
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line !== '' && !line.startsWith('#'))
    .map((line, index) => {
      try {
        return line.startsWith(CASE_SENSITIVE_PREFIX)
          ? new RegExp(line.slice(CASE_SENSITIVE_PREFIX.length), 'u')
          : new RegExp(line, 'iu')
      }
      catch {
        // Do not echo the pattern itself: it is secret.
        throw new Error(`SECRECY_PATTERNS: pattern ${index + 1} is not a valid regular expression`)
      }
    })
}

/** Removes diacritics, so that one pattern catches both spellings of an accented word. */
export function stripDiacritics(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '')
}

/** Returns the numbers (starting at 1) of the lines in `text` that match any pattern. */
export function findMatchingLines(text: string, patterns: RegExp[]): number[] {
  const hits: number[] = []
  const lines = text.split(/\r?\n/)
  lines.forEach((line, index) => {
    const variants = [line.normalize('NFC'), stripDiacritics(line)]
    if (patterns.some(pattern => variants.some(variant => pattern.test(variant)))) {
      hits.push(index + 1)
    }
  })
  return hits
}

/** True when the path (forward slashes, relative to the root) is exempt from scanning. */
export function isExempt(path: string): boolean {
  return EXEMPT_PATHS.some(exempt => (exempt.endsWith('/') ? path.startsWith(exempt) || path.includes(`/${exempt}`) : path === exempt))
}

/** Lists the files to scan: the files git tracks or would track, or every file when the root is not a git repository. */
export function listFiles(root: string): string[] {
  let files: string[]
  try {
    const output = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 256 * 1024 * 1024,
    })
    files = output.split('\0').filter(Boolean)
  }
  catch {
    files = walk(root).map(file => relative(root, file).split(sep).join('/'))
  }
  return files
    .filter(file => !isExempt(file))
    .filter(file => !BINARY_EXTENSIONS.has(file.split('.').pop()?.toLowerCase() ?? ''))
    .sort()
}

/** Recursively lists every file below `dir`. */
function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    return entry.isDirectory() ? walk(path) : [path]
  })
}

/** Scans file names and file contents below `root`. */
export function scanFiles(root: string, patterns: RegExp[]): Finding[] {
  const findings: Finding[] = []
  for (const file of listFiles(root)) {
    const absolute = join(root, file)
    let isFile = false
    try {
      isFile = statSync(absolute).isFile()
    }
    catch {
      // Listed by git but missing on disk (deleted, not yet committed): nothing to scan.
    }
    if (!isFile) continue

    // The path itself must be clean too; a hit on the name is reported as line 0.
    if (findMatchingLines(file, patterns).length > 0) findings.push({ where: file, line: 0 })

    const text = readFileSync(absolute, 'utf8')
    for (const line of findMatchingLines(text, patterns)) findings.push({ where: file, line })
  }
  return findings
}

/** Scans the commit messages in a git range. */
export function scanCommits(root: string, range: string, patterns: RegExp[]): Finding[] {
  const output = execFileSync('git', ['log', '--format=%H%x00%B%x01', range], { cwd: root, encoding: 'utf8' })
  const findings: Finding[] = []
  for (const record of output.split('\x01')) {
    const [hash, message] = record.trim().split('\0')
    if (!hash || message === undefined) continue
    for (const line of findMatchingLines(message, patterns)) {
      findings.push({ where: `commit ${hash.slice(0, 10)}`, line })
    }
  }
  return findings
}

/** Reads the value that follows a command line flag. */
function option(args: string[], name: string): string | undefined {
  const index = args.indexOf(name)
  return index === -1 ? undefined : args[index + 1]
}

/** Command line entry point. Returns the process exit code. */
export function main(args: string[], env: NodeJS.ProcessEnv): number {
  const root = resolve(option(args, '--root') ?? '.')
  const range = option(args, '--commits')
  const required = args.includes('--require')

  const source = env.SECRECY_PATTERNS ?? ''
  if (source.trim() === '') {
    if (required) {
      console.error('Secrecy check: SECRECY_PATTERNS is not set, and the check is required here.')
      return 2
    }
    console.log('Secrecy check: SECRECY_PATTERNS is not set, nothing to check. CI runs this check with the real list.')
    return 0
  }

  const patterns = parsePatterns(source)
  const findings = [...scanFiles(root, patterns), ...(range ? scanCommits(root, range, patterns) : [])]

  if (findings.length === 0) {
    console.log(`Secrecy check: passed (${patterns.length} patterns).`)
    return 0
  }

  console.error(`Secrecy check: ${findings.length} line(s) say something that must not be published.`)
  for (const finding of findings) {
    console.error(finding.line === 0 ? `  ${finding.where} (file name)` : `  ${finding.where}:${finding.line}`)
  }
  console.error('See "Where Lhexian comes from" in CONTRIBUTING.md. Reword the lines above and push again.')
  return 1
}

// Run only when this file is the entry point, not when a test imports it.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2), process.env)
}

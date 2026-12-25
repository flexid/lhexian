/**
 * `pnpm build:pdf`: builds the PDFs from the same sources as the site and writes them to `public/downloads/`.
 *
 *   - the manual: the lessons, printed from the print pages of the site with a headless browser;
 *   - the dictionary: a few pages printed the same way, followed by every entry, drawn directly;
 *   - the two in one, with page numbers that run on;
 *   - a manifest per language: version, date, pages and size of each file, for the downloads page.
 *
 * Usage: node tools/pdf/build.ts [--force] [--accept-pages] [--locale en]   (without --locale: every language)
 *
 * The build is skipped when nothing it reads has changed since the last run (--force builds anyway).
 * It fails, and leaves the previous files alone, when a page overflows, when a Lhexian word in the pages
 * is unknown, or when the number of pages differs from `page-counts.json` (--accept-pages records the
 * new numbers; commit that file with the change that explains them).
 */
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import type { Browser } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import { parse } from 'yaml'
import { z } from 'zod'
import { fallbackLocale } from '../../i18n/locales.ts'
import { createGrammar, readRules } from '../../packages/lhx/src/index.ts'
import { mergeLexicon } from '../../scripts/lexicon/merge.ts'
import { loadSources } from '../../scripts/lexicon/sources.ts'
import { manifestFile } from '../../shared/downloads/types.ts'
import type { DownloadKind, DownloadsManifest } from '../../shared/downloads/types.ts'
import { createLexicon } from '../../shared/lexicon/search.ts'
import { writeDictionary } from './dictionary-pdf.ts'
import { PAGE_COUNTS, pdfFingerprint } from './inputs.ts'
import { unexplained } from './page-counts.ts'
import { checkWords } from './word-check.ts'

/** A4 at the resolution a browser lays out for: the sheets are 210 mm wide. */
const VIEWPORT = { width: 794, height: 1123 }

const editionSchema = z.strictObject({ file: z.string().regex(/^[\w-]+\.pdf$/), title: z.string() })
const editionsSchema = z.strictObject({
  manual: editionSchema,
  dictionary: editionSchema.extend({ running_head: z.string(), credit: z.string() }),
  combined: editionSchema,
  /** Names in the lessons: words the dictionary does not have and does not need. */
  names: z.array(z.string()).default([]),
})

const root = resolve('.')
const args = process.argv.slice(2)
const option = (name: string, fallback: string) => (args.includes(name) ? args[args.indexOf(name) + 1] ?? fallback : fallback)
const force = args.includes('--force')
const acceptPages = args.includes('--accept-pages')
/** The languages that have pages for the PDFs: every folder `content/<code>/print/` with a list of editions. */
const printLocales = readdirSync(join(root, 'content'))
  .filter(code => existsSync(join(root, 'content', code, 'print/editions.yaml')))
  .sort()

// Without a language the build makes every edition, one after the other, each as a run of its own.
if (!args.includes('--locale')) {
  for (const code of printLocales) {
    const run = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...args, '--locale', code], { cwd: root, stdio: 'inherit' })
    if (run.status !== 0) process.exit(run.status ?? 1)
  }
  // What no edition names any more (a file under an older name) would otherwise be published for ever.
  const folder = join(root, 'public/downloads')
  const current = new Set(printLocales.flatMap((code) => {
    const manifest = JSON.parse(readFileSync(join(folder, manifestFile(code)), 'utf8')) as DownloadsManifest
    return [manifestFile(code), ...manifest.files.map(file => file.file)]
  }))
  for (const name of readdirSync(folder)) {
    if (!current.has(name)) {
      rmSync(join(folder, name), { recursive: true })
      console.log(`[pdf] removed ${name}: no edition lists it`)
    }
  }
  process.exit(0)
}
const locale = option('--locale', fallbackLocale)

const downloads = join(root, 'public/downloads')
const work = join(root, '.output-print/pdf')
const baselinePath = join(root, PAGE_COUNTS)
const manifestPath = join(downloads, manifestFile(locale))

const version = readFileSync(join(root, 'language/VERSION'), 'utf8').trim()
const editions = editionsSchema.parse(parse(readFileSync(join(root, `content/${locale}/print/editions.yaml`), 'utf8')))
const files: { kind: DownloadKind, file: string, title: string }[] = [
  { kind: 'manual', ...editions.manual },
  { kind: 'dictionary', file: editions.dictionary.file, title: editions.dictionary.title },
  { kind: 'combined', ...editions.combined },
]

const log = (message: string) => console.log(`[pdf] ${message}`)

/** True when the files of the last build are still there and were built from the same inputs. */
function upToDate(hash: string): boolean {
  if (!existsSync(manifestPath)) return false
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Partial<DownloadsManifest>
  if (manifest.hash !== hash || manifest.version !== version) return false
  return files.every((edition) => {
    const known = manifest.files?.find(file => file.file === edition.file)
    const path = join(downloads, edition.file)
    return known !== undefined && existsSync(path) && statSync(path).size === known.bytes
  })
}

/** A port nobody listens on. */
function freePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      server.close(() => (typeof address === 'object' && address ? resolvePort(address.port) : reject(new Error('no free port'))))
    })
  })
}

/** Serves the print pages. Returns the address and a way to stop. */
async function serve(directory: string): Promise<{ origin: string, stop: () => void }> {
  const port = await freePort()
  const server = spawn(process.execPath, ['scripts/serve-static.ts', '--port', String(port), '--dir', directory], { cwd: root, stdio: 'ignore' })
  const origin = `http://127.0.0.1:${port}`
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      await fetch(origin)
      return { origin, stop: () => server.kill() }
    }
    catch {
      await new Promise(wait => setTimeout(wait, 100))
    }
  }
  server.kill()
  throw new Error('the print pages could not be served')
}

interface Printed {
  pages: number
  /** The numbers of the sheets whose content does not fit. */
  overflowing: string
  /** Every piece of text that is printed as Lhexian. */
  lhx: string[]
}

/** Opens a print page, waits until it has laid itself out on sheets, and prints the sheets to a PDF. */
async function print(browser: Browser, url: string, path: string): Promise<Printed> {
  const page = await browser.newPage({ viewport: VIEWPORT, colorScheme: 'light' })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.emulateMedia({ media: 'print', colorScheme: 'light' })
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => document.documentElement.dataset.paginated === 'true', undefined, { timeout: 120_000 })
  const state = await page.evaluate(() => ({
    sheets: Number(document.documentElement.dataset.sheets),
    overflowing: document.documentElement.dataset.overflowing ?? '',
    // A piece of a word (a letter, an ending) is marked as such and is not a word to check.
    lhx: [...document.querySelectorAll('.sheet [lang="lx"]:not([data-piece])')].map(element => element.textContent ?? ''),
  }))
  await page.pdf({ path, preferCSSPageSize: true, printBackground: true })
  await page.close()

  if (errors.length > 0) throw new Error(`${url} reported errors:\n  ${errors.join('\n  ')}`)
  const pages = (await PDFDocument.load(readFileSync(path))).getPageCount()
  if (pages !== state.sheets) throw new Error(`${url} has ${state.sheets} sheets but printed ${pages} pages: a sheet broke over two pages`)
  return { pages, overflowing: state.overflowing, lhx: state.lhx }
}

/** Joins PDFs into one and says how many pages it has. */
async function joinPdfs(parts: readonly string[], path: string, title: string, date: Date): Promise<number> {
  const target = await PDFDocument.create()
  for (const part of parts) {
    const source = await PDFDocument.load(readFileSync(part))
    for (const page of await target.copyPages(source, source.getPageIndices())) target.addPage(page)
  }
  target.setTitle(title)
  target.setAuthor('Lhexian')
  target.setSubject(`Lhexian ${version}`)
  target.setLanguage(locale)
  target.setCreator('pnpm build:pdf')
  target.setProducer('Lhexian')
  target.setCreationDate(date)
  target.setModificationDate(date)
  writeFileSync(path, await target.save())
  return target.getPageCount()
}

async function build(hash: string): Promise<void> {
  const started = Date.now()
  const date = new Date()
  const day = date.toISOString().slice(0, 10)
  rmSync(work, { recursive: true, force: true })
  mkdirSync(work, { recursive: true })
  const temporary = (name: string) => join(work, name)

  // The dictionary the site searches in is also what the word check reads from.
  execFileSync(process.execPath, ['scripts/build-lexicon.ts'], { cwd: root, stdio: 'inherit' })

  log('rendering the print pages')
  execFileSync(process.execPath, [join(root, 'node_modules/nuxt/bin/nuxt.mjs'), 'generate'], {
    cwd: root,
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, LHX_PRINT_ONLY: '1', LHX_BUILD_DATE: day },
  })
  // The step above cleans its output folder.
  mkdirSync(work, { recursive: true })

  const server = await serve(join(root, '.output-print/public'))
  const browser = await chromium.launch()
  let manual: Printed, front: Printed, frontCombined: Printed
  try {
    log('printing the manual')
    manual = await print(browser, `${server.origin}/${locale}/print/manual`, temporary('manual.pdf'))
    log('printing the front of the dictionary')
    front = await print(browser, `${server.origin}/${locale}/print/dictionary`, temporary('front.pdf'))
    // In the edition that holds both, the dictionary counts on where the manual stopped.
    frontCombined = await print(browser, `${server.origin}/${locale}/print/dictionary?first=${manual.pages + 1}`, temporary('front-combined.pdf'))
  }
  finally {
    await browser.close()
    server.stop()
  }

  const problems: string[] = []
  for (const [name, printed] of Object.entries({ manual, 'dictionary front': front })) {
    if (printed.overflowing) problems.push(`the ${name} has content that does not fit on sheet ${printed.overflowing}`)
  }

  log('checking the Lhexian words')
  const { sources } = loadSources(root)
  const grammar = createGrammar(readRules(parse(readFileSync(join(root, 'language/grammar/rules.yaml'), 'utf8'))))
  const lexicon = createLexicon(async (file) => {
    const content = readFileSync(join(root, 'public/_lexicon', file), 'utf8')
    return file.endsWith('.json') ? JSON.parse(content) : content
  })
  // What the language files write themselves is Lhexian by definition.
  const written = [
    ...sources.phrasebook.flatMap(group => group.phrases),
    ...sources.examples.flatMap(chapter => chapter.sentences),
    ...Object.values(sources.expressions).flat(),
    ...sources.dialogue,
  ].map(record => record.lhx).concat(editions.names)
  const words = await checkWords([...manual.lhx, ...front.lhx], lexicon, grammar, written)
  log(`${words.checked} different words, ${words.unknown.length} unknown`)
  if (words.unknown.length > 0) problems.push(`these words are printed as Lhexian but are not in the language: ${words.unknown.join(', ')}`)
  // No need to set a dictionary that will not be published.
  if (problems.length > 0) throw new Error(`the PDFs were not published:\n  - ${problems.join('\n  - ')}`)

  log('setting the dictionary')
  const { entries } = mergeLexicon(sources)
  const dictionary = {
    entries,
    runningHead: `${editions.dictionary.running_head} · v${version}`.toUpperCase(),
    credit: editions.dictionary.credit,
    title: editions.dictionary.title,
  }
  const body = await writeDictionary({ ...dictionary, path: temporary('body.pdf'), firstPage: front.pages + 1 })
  await writeDictionary({ ...dictionary, path: temporary('body-combined.pdf'), firstPage: manual.pages + frontCombined.pages + 1 })
  log(`${body.mains} entries of their own, ${body.nested} compounds under their first part, ${body.pages} pages`)

  log('joining the files')
  const counts: Record<string, number> = {
    [editions.manual.file]: await joinPdfs([temporary('manual.pdf')], temporary(editions.manual.file), editions.manual.title, date),
    [editions.dictionary.file]: await joinPdfs([temporary('front.pdf'), temporary('body.pdf')], temporary(editions.dictionary.file), editions.dictionary.title, date),
    [editions.combined.file]: await joinPdfs([temporary('manual.pdf'), temporary('front-combined.pdf'), temporary('body-combined.pdf')], temporary(editions.combined.file), editions.combined.title, date),
  }

  const allBaselines = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, 'utf8')) as Record<string, Record<string, number>> : {}
  const differences = unexplained(allBaselines[locale] ?? {}, counts)
  if (differences.length > 0 && !acceptPages) {
    const lines = differences.map(({ file, expected, pages }) => `${file} has ${pages} pages, it had ${expected}`)
    lines.push('if the difference is meant, run `pnpm build:pdf --force --accept-pages` and commit tools/pdf/page-counts.json')
    throw new Error(`the PDFs were not published:\n  - ${lines.join('\n  - ')}`)
  }

  if (acceptPages || allBaselines[locale] === undefined) {
    writeFileSync(baselinePath, `${JSON.stringify({ ...allBaselines, [locale]: counts }, null, 2)}\n`)
    log('recorded the page counts in tools/pdf/page-counts.json')
  }

  mkdirSync(downloads, { recursive: true })
  const manifest: DownloadsManifest = {
    version,
    date: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date),
    built: day,
    language: locale,
    hash,
    files: files.map((edition) => {
      copyFileSync(temporary(edition.file), join(downloads, edition.file))
      return { ...edition, pages: counts[edition.file]!, bytes: statSync(join(downloads, edition.file)).size }
    }),
  }
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 1)}\n`)
  for (const file of manifest.files) log(`${file.file}: ${file.pages} pages, ${(file.bytes / 1e6).toFixed(1)} MB`)
  log(`done in ${((Date.now() - started) / 1000).toFixed(0)} s`)
}

const hash = pdfFingerprint(root, locale)
if (!force && upToDate(hash)) {
  log('nothing changed since the last build: the PDFs are up to date')
}
else {
  try {
    await build(hash)
  }
  catch (error) {
    console.error(`[pdf] ${error instanceof Error ? error.message : String(error)}`)
    process.exit(1)
  }
}

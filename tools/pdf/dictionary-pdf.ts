/**
 * Typesets the body of the dictionary: A4, five columns of very small print, a running head with the
 * first and the last headword of the page, and compounds listed under their first part.
 *
 * The dictionary is far too large to print from a browser, so the pages are drawn directly.
 */
import { createWriteStream } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { finished } from 'node:stream/promises'
import PDFDocument from 'pdfkit'
import { normalizeKey } from '../../shared/lexicon/keys.ts'
import type { LexiconEntry } from '../../shared/lexicon/types.ts'
import { entryTokens, nestCompounds, wrapTokens } from '../../shared/dictionary/layout.ts'
import type { Line, Style } from '../../shared/dictionary/layout.ts'

/** A4 in points. */
const PAGE = { width: 595.28, height: 841.89 }
const MARGIN = { left: 25.5, right: 25.5, top: 36, bottom: 25 }
const COLUMNS = 5
const GAP = 7
const FONT_SIZE = 5.2
const LEADING = 5.95
const INDENT = 3.2
const COLUMN_WIDTH = (PAGE.width - MARGIN.left - MARGIN.right - GAP * (COLUMNS - 1)) / COLUMNS
const LINES_PER_COLUMN = Math.floor((PAGE.height - MARGIN.top - MARGIN.bottom) / LEADING)

/** The colours of the manual. */
const INK = '#17243A'
const LHX = '#B5371B'
const GREY = '#6B7280'
const TEXT = '#2B3442'
const GOLD = '#D9981A'
const RULE = '#D8D2C4'

type Face = 'regular' | 'bold' | 'oblique'

const FACES: Record<Style, { face: Face, colour: string }> = {
  headword: { face: 'bold', colour: INK },
  pos: { face: 'oblique', colour: GREY },
  lhx: { face: 'bold', colour: LHX },
  text: { face: 'regular', colour: TEXT },
  sub: { face: 'regular', colour: INK },
}

/** No kerning and no ligatures: a line is as wide as its letters, which is how the lines were measured. */
const PLAIN = { lineBreak: false, features: { kern: false, liga: false, clig: false } as unknown as PDFKit.Mixins.OpenTypeFeatures[] }

/** The files of the typeface: a condensed sans that stays readable at this size. */
function fontFiles(): Record<Face, string> {
  const directory = join(dirname(createRequire(import.meta.url).resolve('dejavu-fonts-ttf/package.json')), 'ttf')
  return {
    regular: join(directory, 'DejaVuSansCondensed.ttf'),
    bold: join(directory, 'DejaVuSansCondensed-Bold.ttf'),
    oblique: join(directory, 'DejaVuSansCondensed-Oblique.ttf'),
  }
}

export interface DictionaryOptions {
  /** The merged dictionary. */
  entries: readonly LexiconEntry[]
  /** Where to write the PDF. */
  path: string
  /** The number of the first page: the body follows the front matter, or the manual. */
  firstPage: number
  /** The line in the middle of the running head. */
  runningHead: string
  /** The line at the foot of every page: whose the words are and where the definitions come from. */
  credit: string
  title: string
}

export interface DictionaryResult {
  pages: number
  /** Entries with a place of their own. */
  mains: number
  /** Compounds listed under their first part. */
  nested: number
}

/** Writes the body of the dictionary and says how many pages it took. */
export async function writeDictionary(options: DictionaryOptions): Promise<DictionaryResult> {
  const doc = new PDFDocument({
    size: [PAGE.width, PAGE.height],
    margin: 0,
    autoFirstPage: false,
    compress: true,
    info: { Title: options.title, Author: 'Lhexian', Subject: 'Nederlands–Lhexiaans' },
  })
  const stream = createWriteStream(options.path)
  doc.pipe(stream)
  for (const [face, file] of Object.entries(fontFiles())) doc.registerFont(face, file)

  // The width of every letter, measured once per typeface.
  const widths: Record<Face, Map<string, number>> = { regular: new Map(), bold: new Map(), oblique: new Map() }
  const measure = (style: Style, text: string): number => {
    const { face } = FACES[style]
    const known = widths[face]
    let total = 0
    for (const letter of text) {
      let width = known.get(letter)
      if (width === undefined) {
        width = doc.font(face).fontSize(FONT_SIZE).widthOfString(letter, PLAIN)
        known.set(letter, width)
      }
      total += width
    }
    return total
  }

  const { mains, nested } = nestCompounds(options.entries)
  const column = { width: COLUMN_WIDTH, indent: INDENT }

  let pages = 0
  let columnIndex = 0
  let line = 0
  let first: string | undefined
  let last: string | undefined

  /** Text with its baseline at `y`, measured from the top of the page. */
  const draw = (text: string, x: number, y: number, face: Face, size: number, colour: string, align?: 'center' | 'right') => {
    doc.font(face).fontSize(size).fillColor(colour)
    const width = align ? doc.widthOfString(text, PLAIN) : 0
    doc.text(text, align === 'center' ? x - width / 2 : align === 'right' ? x - width : x, y, { ...PLAIN, baseline: 'alphabetic' })
  }

  const startPage = () => {
    doc.addPage()
    pages++
    columnIndex = 0
    line = 0
    first = undefined
    last = undefined
  }

  /** The running head and the rules between the columns, drawn when the page is full. */
  const finishPage = () => {
    if (first !== undefined && last !== undefined) draw(`${first} – ${last}`, MARGIN.left, 22, 'bold', 7.2, INK)
    draw(options.runningHead, PAGE.width / 2, 22, 'regular', 6, GREY, 'center')
    draw(String(options.firstPage + pages - 1), PAGE.width - MARGIN.right, 22, 'bold', 7.2, INK, 'right')
    doc.moveTo(MARGIN.left, 27).lineTo(PAGE.width - MARGIN.right, 27).lineWidth(0.5).strokeColor(INK).stroke()
    draw(options.credit, PAGE.width / 2, PAGE.height - 11, 'regular', 5, GREY, 'center')
    for (let index = 1; index < COLUMNS; index++) {
      const x = MARGIN.left + index * (COLUMN_WIDTH + GAP) - GAP / 2
      doc.moveTo(x, MARGIN.top - 3).lineTo(x, PAGE.height - MARGIN.bottom).lineWidth(0.25).strokeColor(RULE).stroke()
    }
  }

  const nextColumn = () => {
    line = 0
    columnIndex++
    if (columnIndex >= COLUMNS) {
      finishPage()
      startPage()
    }
  }

  const put = (runs: Line, continued: boolean) => {
    if (line >= LINES_PER_COLUMN) nextColumn()
    const x0 = MARGIN.left + columnIndex * (COLUMN_WIDTH + GAP) + (continued ? INDENT : 0)
    const y = MARGIN.top + (line + 1) * LEADING - 1.2
    for (const run of runs) {
      const { face, colour } = FACES[run.style]
      draw(run.text, x0 + run.x, y, face, FONT_SIZE, colour)
    }
    line++
  }

  startPage()
  let letter: string | undefined
  for (const entry of mains) {
    // A large letter opens each letter of the alphabet.
    const initial = normalizeKey(entry.nl).slice(0, 1).toUpperCase()
    if (initial !== letter && /\p{L}/u.test(initial)) {
      letter = initial
      if (line > LINES_PER_COLUMN - 6) nextColumn()
      if (line > 0) line++
      draw(letter, MARGIN.left + columnIndex * (COLUMN_WIDTH + GAP), MARGIN.top + (line + 2) * LEADING, 'bold', 13, GOLD)
      line += 3
    }

    const lines = wrapTokens(entryTokens(entry, nested), measure, column)
    if (line >= LINES_PER_COLUMN) nextColumn()
    first ??= entry.nl
    last = entry.nl
    lines.forEach((runs, index) => put(runs, index > 0))
  }
  finishPage()

  doc.end()
  await finished(stream)
  return { pages, mains: mains.length, nested: [...nested.values()].reduce((count, list) => count + list.length, 0) }
}

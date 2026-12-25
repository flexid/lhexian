/**
 * Lays content out on sheets of a fixed size, for the PDFs. A browser can break pages by itself, but it
 * cannot number them in Lhexian or say on which sheet a chapter starts; a sheet that is built here can.
 *
 * The source is a row of sections. Each is copied block by block onto the current sheet; a block that does
 * not fit moves to a new sheet, and a block that is larger than what is left (a table, a list, a grid) is
 * split over sheets, row by row.
 */

/** How a section of the source meets the sheets. */
export type SheetStart = 'cover' | 'start' | 'continue'

export interface Sheet {
  /** The whole sheet. */
  root: HTMLElement
  /** The part that holds the content, with a fixed height. */
  inner: HTMLElement
}

export interface PaginateOptions {
  /** The number of the first sheet. */
  firstPage: number
  /** Makes an empty sheet. A cover has no number and no footer. */
  makeSheet: (pageNumber: number, cover: boolean) => Sheet
}

export interface PaginateResult {
  /** How many sheets were made. */
  sheets: number
  /** The numbers of the sheets whose content does not fit. */
  overflowing: number[]
  /** The sheet each section starts on, by the name of the section. */
  starts: Record<string, number>
}

/** Containers that may be split over sheets, child by child. */
const SPLITTABLE = new Set(['DIV', 'SECTION', 'ARTICLE', 'UL', 'OL', 'TABLE', 'TBODY', 'DL'])
/** Blocks that stay whole, even inside a container that is split. */
const KEEP_WHOLE = '.lesson-card, .phrase, figure, details, [data-keep]'
const HEADINGS = new Set(['H1', 'H2', 'H3', 'H4'])
/** Layout is measured in whole pixels; a rounding difference is not an overflow. */
const TOLERANCE = 1

interface OpenContainer {
  original: Element
  /** The empty copy of the container on the current sheet. */
  shell: Element
  /** How many children have been placed, over all sheets. */
  placed: number
}

/**
 * True when the last block of a sheet ends below the sheet. The margin under that block does not count:
 * it only keeps the next block away, and there is none.
 */
function tooTall(inner: HTMLElement): boolean {
  const last = inner.lastElementChild
  if (!last) return false
  return last.getBoundingClientRect().bottom > inner.getBoundingClientRect().bottom + TOLERANCE
}

const isBlank = (node: Node) => node.nodeType === Node.COMMENT_NODE || (node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() === '')
const isHeading = (element: Element | null | undefined): element is Element => !!element && (HEADINGS.has(element.tagName) || element.matches('[data-heading]'))

export function paginate(source: HTMLElement, target: HTMLElement, options: PaginateOptions): PaginateResult {
  const starts: Record<string, number> = {}
  const sheets: Sheet[] = []
  const open: OpenContainer[] = []
  let pageNumber = options.firstPage - 1
  let inner: HTMLElement | undefined
  /** True while nothing has been placed on the current sheet. */
  let fresh = true

  const overflows = () => inner !== undefined && tooTall(inner)
  const parentAt = (depth: number): Element => (depth > 0 ? open[depth - 1]!.shell : inner!)
  const parent = () => parentAt(open.length)

  /** An empty copy of a container. A table brings its header along, a numbered list keeps counting. */
  const shellOf = (container: OpenContainer): Element => {
    const shell = container.original.cloneNode(false) as Element
    shell.setAttribute('data-shell', '')
    if (shell.tagName === 'TABLE') {
      const head = container.original.querySelector(':scope > thead')
      if (head) shell.append(head.cloneNode(true))
    }
    if (shell.tagName === 'OL') shell.setAttribute('start', String(Number(container.original.getAttribute('start') ?? 1) + container.placed))
    return shell
  }

  const newSheet = (cover = false) => {
    pageNumber++
    const sheet = options.makeSheet(pageNumber, cover)
    sheets.push(sheet)
    target.append(sheet.root)
    inner = sheet.inner
    fresh = true
    // Every container that is being split continues on the new sheet.
    open.forEach((container, depth) => {
      container.shell = shellOf(container)
      parentAt(depth).append(container.shell)
    })
  }

  /**
   * The heading that would be left alone at the foot of the sheet when the next block moves on: the last
   * thing that was placed, seen from where the next block would go. A container that has nothing yet does
   * not count, and neither does the header a table repeats on every sheet.
   */
  const strandedHeading = (): { heading: Element, depth: number } | undefined => {
    for (let depth = open.length; depth >= 0; depth--) {
      let above = depth === open.length ? parentAt(depth).lastElementChild : open[depth]!.shell.previousElementSibling
      if (above?.tagName === 'THEAD') above = above.previousElementSibling
      if (above) return isHeading(above) ? { heading: above, depth } : undefined
    }
    return undefined
  }

  const place = (node: Node) => {
    parent().append(node)
    if (!overflows()) {
      fresh = false
      return
    }
    const element = node.nodeType === Node.ELEMENT_NODE ? node as Element : undefined

    // A container that may be split takes what room is left and goes on overleaf.
    if (element && SPLITTABLE.has(element.tagName) && element.children.length > 0 && !element.matches(KEEP_WHOLE)) {
      element.remove()
      const container: OpenContainer = { original: element, shell: element, placed: 0 }
      container.shell = shellOf(container)
      parent().append(container.shell)
      open.push(container)
      for (const child of [...element.childNodes]) {
        if (isBlank(child)) continue
        // The header of a table is part of its shell.
        if (child.nodeType === Node.ELEMENT_NODE && (child as Element).tagName === 'THEAD') continue
        place(child)
        container.placed++
      }
      open.pop()
      return
    }

    // Anything else moves to a new sheet as a whole, and takes a heading right above it along.
    if (fresh) return
    ;(node as ChildNode).remove()
    const stranded = strandedHeading()
    stranded?.heading.remove()
    newSheet()
    if (stranded) {
      const container = parentAt(stranded.depth)
      // Before the shell of the container that continues below it.
      container.insertBefore(stranded.heading, stranded.depth < open.length ? open[stranded.depth]!.shell : null)
    }
    parent().append(node)
    fresh = false
  }

  for (const section of [...source.children] as HTMLElement[]) {
    const start = (section.dataset.sheet ?? 'start') as SheetStart
    const copy = section.cloneNode(true) as HTMLElement

    if (start === 'cover') {
      newSheet(true)
      inner!.append(copy)
      fresh = false
      if (section.dataset.name) starts[section.dataset.name] = pageNumber
      inner = undefined
      continue
    }
    if (start === 'start' || inner === undefined) newSheet()

    // The blocks of a section; a wrapper marked with data-flatten gives its children instead of itself.
    const blocks = [...copy.childNodes].flatMap(child =>
      child.nodeType === Node.ELEMENT_NODE && (child as Element).hasAttribute('data-flatten') ? [...child.childNodes] : [child])
    let named = false
    for (const block of blocks) {
      if (isBlank(block)) continue
      place(block)
      if (!named && section.dataset.name) {
        // The sheet the first block landed on.
        starts[section.dataset.name] = pageNumber
        named = true
      }
    }
  }

  // A container whose first child already moved overleaf leaves an empty copy behind.
  for (const shell of [...target.querySelectorAll('[data-shell]')].reverse()) {
    const onlyHeader = shell.tagName === 'TABLE' && shell.children.length === 1 && shell.firstElementChild?.tagName === 'THEAD'
    if (shell.childNodes.length === 0 || onlyHeader) shell.remove()
  }

  // Fill in the sheet numbers that the content refers to.
  for (const reference of target.querySelectorAll<HTMLElement>('[data-page-of]')) {
    const page = starts[reference.dataset.pageOf ?? '']
    reference.textContent = page === undefined ? '' : String(page)
  }

  const overflowing = sheets
    .map((sheet, index) => ({ sheet, number: options.firstPage + index }))
    .filter(({ sheet }) => tooTall(sheet.inner) || sheet.inner.scrollWidth > sheet.inner.clientWidth + TOLERANCE)
    .map(({ number }) => number)

  return { sheets: sheets.length, overflowing, starts }
}

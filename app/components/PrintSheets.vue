<script setup lang="ts">
/**
 * Lays its content out on A4 sheets, each with a footer and a page number in Lhexian.
 *
 * The content is given as sections (see `paginate`). It is rendered once, as a web page would render it, and
 * is then copied onto the sheets in the browser, where the real sizes are known. The PDF build waits for the
 * mark on the document that says the sheets are ready, and reads from it whether anything did not fit.
 */
const props = withDefaults(defineProps<{
  /** The title of the document, for the footer. */
  title: string
  /** The licence, for the footer. */
  licence?: string
  /** The number of the first sheet: a dictionary that follows the manual counts on. */
  firstPage?: number
}>(), {
  licence: undefined,
  firstPage: 1,
})

const { siteUrl, languageVersion } = useRuntimeConfig().public
const grammar = useGrammar()

const source = useTemplateRef('source')
const target = useTemplateRef('target')
const laidOut = ref(false)

/** The typefaces of the sheets. They must be there before anything is measured. */
const FACES = ['400 12px "DM Sans Variable"', 'italic 400 12px "DM Sans Variable"', '700 12px "DM Sans Variable"', '600 12px "Fraunces Variable"', 'italic 600 12px "Fraunces Variable"', '900 12px "Fraunces Variable"']

function element(tag: string, className: string, text?: string): HTMLElement {
  const made = document.createElement(tag)
  made.className = className
  if (text !== undefined) made.textContent = text
  return made
}

function makeSheet(pageNumber: number, cover: boolean) {
  const root = element('section', 'sheet')
  const inner = element('div', cover ? 'sheet-bleed' : 'sheet-inner lesson')
  root.append(inner)
  if (cover) return { root, inner }

  const foot = element('footer', 'sheet-foot')
  const line = element('span', '')
  line.append(element('b', '', ENDONYM), ` · ${[props.title, `v${languageVersion}`, props.licence].filter(Boolean).join(' · ')}`)
  const number = element('span', '')
  // The language counts to ninety-nine; a higher number is written in digits only.
  const words = grammar.numberToWords(pageNumber)
  if (words) {
    const lhx = element('span', '', words)
    lhx.lang = LHX_LANG
    number.append(lhx, ' · ')
  }
  number.append(element('b', '', String(pageNumber)))
  foot.append(line, number)
  root.append(foot)
  return { root, inner }
}

onMounted(async () => {
  await nextTick()
  await Promise.all(FACES.map(face => document.fonts.load(face)))
  await document.fonts.ready
  if (!source.value || !target.value) return

  const result = paginate(source.value, target.value, { firstPage: props.firstPage, makeSheet })

  // A link inside the site would point at the machine that built the PDF: make it point at the site.
  for (const link of target.value.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    const href = link.getAttribute('href') ?? ''
    if (href.startsWith('/')) link.setAttribute('href', siteUrl + href)
    // A link to a heading of the page leads nowhere once the sheets are separate pages of a PDF.
    else if (href.startsWith('#')) link.removeAttribute('href')
  }

  laidOut.value = true
  const mark = document.documentElement.dataset
  mark.sheets = String(result.sheets)
  mark.overflowing = result.overflowing.join(',')
  mark.paginated = 'true'
})
</script>

<template>
  <div>
    <div
      v-show="!laidOut"
      ref="source"
      class="sheet-source lesson"
    >
      <slot />
    </div>
    <div ref="target" />
  </div>
</template>

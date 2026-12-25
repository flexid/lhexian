import type { Collections } from '@nuxt/content'
import { fallbackLocale } from '~~/i18n/locales'

/** The language the manual was first written in: the last resort when a lesson has no translation. */
const MANUAL_SOURCE_LOCALE = 'nl'

/** The collections that hold a manual, one per language. */
type ManualCollection = Extract<keyof Collections, `manual_${string}`>
/** The collections that hold the pages of the PDFs that are not lessons. */
type PrintCollection = Extract<keyof Collections, `print_${string}`>

/** A page that only exists in the PDFs: a cover, the word list, the colophon. */
export type PrintPage = Collections[PrintCollection]

/**
 * The languages to look in for a piece of content, in order: the language of the visitor, then the fallback
 * language, then the language the manual was written in. Only languages that have the content are kept.
 */
function contentChain(locale: string, available: string[]): string[] {
  return [...new Set([locale, fallbackLocale, MANUAL_SOURCE_LOCALE])].filter(code => available.includes(code))
}

/** What the overviews and the links between lessons need to know of a lesson. */
export interface LessonSummary {
  slug: string
  title: string
  description: string
  order: number
  /** The language the lesson is written in, which is not always the language of the page. */
  lang: string
  chapter?: number
  warning?: boolean
}

const SUMMARY_FIELDS = ['slug', 'title', 'description', 'order', 'lang', 'chapter', 'warning'] as const

/** The manuals to look in, in order. */
function useManualChain(): ComputedRef<ManualCollection[]> {
  const { locale } = useI18n()
  const { manualLocales } = useRuntimeConfig().public
  return computed(() => contentChain(locale.value, manualLocales).map(code => `manual_${code}` as ManualCollection))
}

/**
 * Every lesson of the manual, in order. A lesson that is not translated into the language of the visitor
 * comes from the next manual in the chain, so the course is always complete.
 */
export function useLessons() {
  const { locale } = useI18n()
  const chain = useManualChain()

  return useAsyncData(() => `lessons-${locale.value}`, async (): Promise<LessonSummary[]> => {
    const bySlug = new Map<string, LessonSummary>()
    for (const collection of chain.value) {
      const lessons = await queryCollection(collection).select(...SUMMARY_FIELDS).all()
      for (const lesson of lessons) {
        if (!bySlug.has(lesson.slug)) bySlug.set(lesson.slug, lesson)
      }
    }
    return [...bySlug.values()].sort((a, b) => a.order - b.order)
  }, { default: () => [] })
}

/** One lesson, from the first manual in the chain that has it. */
export function useLesson(slug: MaybeRefOrGetter<string>) {
  const { locale } = useI18n()
  const chain = useManualChain()

  return useAsyncData(() => `lesson-${locale.value}-${toValue(slug)}`, async () => {
    for (const collection of chain.value) {
      const lesson = await queryCollection(collection).where('slug', '=', toValue(slug)).first()
      if (lesson) return lesson
    }
    return null
  })
}

/** Every lesson in full, in order: the whole manual at once, for the PDF. */
export function useManual() {
  const { locale } = useI18n()
  const chain = useManualChain()

  return useAsyncData(() => `manual-${locale.value}`, async () => {
    const bySlug = new Map<string, Collections[ManualCollection]>()
    for (const collection of chain.value) {
      for (const lesson of await queryCollection(collection).all()) {
        if (!bySlug.has(lesson.slug)) bySlug.set(lesson.slug, lesson)
      }
    }
    return [...bySlug.values()].sort((a, b) => a.order - b.order)
  }, { default: () => [] })
}

/** The pages of the PDFs that are not lessons, by slug. */
export function usePrintPages() {
  const { locale } = useI18n()
  const { printLocales } = useRuntimeConfig().public

  return useAsyncData(() => `print-pages-${locale.value}`, async () => {
    const bySlug: Record<string, PrintPage> = {}
    for (const code of contentChain(locale.value, printLocales)) {
      for (const page of await queryCollection(`print_${code}` as PrintCollection).all()) bySlug[page.slug] ??= page
    }
    return bySlug
  }, { default: () => ({} as Record<string, PrintPage>) })
}

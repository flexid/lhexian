import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineCollection, defineContentConfig } from '@nuxt/content'
import { z } from 'zod'
import { interfaceLocales } from './i18n/locales'

/** The front matter of a lesson, next to the title and the description every page has. */
const lessonSchema = z.object({
  /** The address of the lesson, the same in every language: /learn/<slug>. */
  slug: z.string(),
  /** Position in the manual. */
  order: z.number(),
  /** The language the lesson is written in. */
  lang: z.string(),
  /** Number of the chapter, for the thirteen chapters of the course. */
  chapter: z.number().optional(),
  /** True for a lesson that is shown behind a warning the visitor dismisses once. */
  warning: z.boolean().optional(),
})

/** The front matter of a page that only exists in the PDFs: a cover, a word list, the colophon. */
const printSchema = z.object({
  slug: z.string(),
  lang: z.string(),
  /** The small line above the title. */
  kicker: z.string().optional(),
  /** A Lhexian greeting at the foot of a cover. */
  greeting: z.string().optional(),
  /** The licence of the book, for the footer of every page. Set on a cover. */
  licence: z.string().optional(),
})

/** The front matter of a part of the page about contributing: the introduction, the file map, the guidelines. */
const contributeSchema = z.object({
  slug: z.string(),
  lang: z.string(),
})

/** The front matter of a page about the site itself: licences, privacy, contact. */
const aboutSchema = z.object({
  /** The address of the page, the same in every language: /about/<slug>. */
  slug: z.string(),
  lang: z.string(),
})

/** The folders of a kind (`manual`, `print`, `contribute`, `about`) that exist, one per interface language. */
const localesWith = (folder: string) => interfaceLocales
  .filter(locale => existsSync(fileURLToPath(new URL(`./content/${locale.code}/${folder}`, import.meta.url))))

/**
 * One collection per interface language that has a manual: `content/<code>/manual/`.
 * A language without a manual falls back to another one (see `useManual`).
 */
const collections = Object.fromEntries([
  ...localesWith('manual').map(locale => [`manual_${locale.code}`, defineCollection({ type: 'page', source: `${locale.code}/manual/*.md`, schema: lessonSchema })]),
  // The pages of the PDFs that are not lessons: `content/<code>/print/`.
  ...localesWith('print').map(locale => [`print_${locale.code}`, defineCollection({ type: 'page', source: `${locale.code}/print/*.md`, schema: printSchema })]),
  // The page about contributing: `content/<code>/contribute/`. Two of its parts are also in CONTRIBUTING.md.
  ...localesWith('contribute').map(locale => [`contribute_${locale.code}`, defineCollection({ type: 'page', source: `${locale.code}/contribute/*.md`, schema: contributeSchema })]),
  // The pages about the site itself: `content/<code>/about/`.
  ...localesWith('about').map(locale => [`about_${locale.code}`, defineCollection({ type: 'page', source: `${locale.code}/about/*.md`, schema: aboutSchema })]),
])

export default defineContentConfig({ collections })

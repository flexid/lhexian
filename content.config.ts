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

/**
 * One collection per interface language that has a manual: `content/<code>/manual/`.
 * A language without a manual falls back to another one (see `useManual`).
 */
const collections = Object.fromEntries(
  interfaceLocales
    .filter(locale => existsSync(fileURLToPath(new URL(`./content/${locale.code}/manual`, import.meta.url))))
    .map(locale => [`manual_${locale.code}`, defineCollection({ type: 'page', source: `${locale.code}/manual/*.md`, schema: lessonSchema })]),
)

export default defineContentConfig({ collections })

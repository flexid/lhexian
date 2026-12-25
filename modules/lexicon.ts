import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineNuxtModule } from '@nuxt/kit'
import { fallbackLocale, interfaceLocales } from '../i18n/locales'

/** The language the headwords of the dictionary are written in. */
const HEADWORD_LOCALE = 'nl'
/** The languages that get a page for every listed word. */
const FULL_LOCALES = new Set([fallbackLocale, HEADWORD_LOCALE])

/**
 * Keeps the search shards in `public/_lexicon/` in step with the language files, and tells the static build
 * which word pages to generate ahead of time.
 *
 * The dictionary is far too large to turn every headword into a page. Only the hand-made words and the most
 * productive base words are generated; every other word page is rendered in the browser from the shards.
 * See `FULL_LOCALES` for which languages get which of the two.
 */
export default defineNuxtModule({
  meta: { name: 'lexicon' },
  setup(_options, nuxt) {
    // `nuxt prepare` only generates types; it needs no dictionary.
    if (nuxt.options._prepare) return

    const rootDir = nuxt.options.rootDir
    // The build script skips itself when no language file changed.
    execFileSync(process.execPath, ['scripts/build-lexicon.ts'], { cwd: rootDir, stdio: 'inherit' })

    if (nuxt.options.dev) return
    // The PDF build renders the print pages and no word pages.
    if (process.env.LHX_PRINT_ONLY === '1') return

    const listPath = join(rootDir, 'public/_lexicon/prerender.json')
    if (!existsSync(listPath)) return
    const list = JSON.parse(readFileSync(listPath, 'utf8')) as { handMade: string[], productive: string[] }
    // Set LEXICON_PRERENDER_LIMIT to generate fewer word pages, for a quick local build.
    const limit = Number(process.env.LEXICON_PRERENDER_LIMIT ?? Number.POSITIVE_INFINITY)
    const every = [...list.handMade, ...list.productive].sort((a, b) => a.localeCompare(b, HEADWORD_LOCALE))

    // The fallback language and the language of the headwords get every listed page. The other languages
    // get the hand-made words: with every page for every language the site would be several times its size.
    const wordRoutes = new Set<string>()
    for (const locale of interfaceLocales) {
      const headwords = FULL_LOCALES.has(locale.code) ? every : list.handMade
      for (const headword of headwords.slice(0, limit)) wordRoutes.add(`/${locale.code}/word/${encodeURIComponent(headword)}`)
    }

    nuxt.options.nitro.prerender ??= {}
    nuxt.options.nitro.prerender.routes ??= []
    nuxt.options.nitro.prerender.routes.push(...wordRoutes)

    // Word pages link to other word pages. Without a limit the crawler would follow those links
    // through the whole dictionary, so every word route that is not on the list is ignored.
    const isWordRoute = new RegExp(`^/(${interfaceLocales.map(locale => locale.code).join('|')})/word/`)
    nuxt.options.nitro.prerender.ignore ??= []
    nuxt.options.nitro.prerender.ignore.push((route: string) => isWordRoute.test(route) && !wordRoutes.has(route.split('?')[0]!))
  },
})

import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { fallbackLocale, interfaceLocales } from './i18n/locales'

// A variable that is set but empty (a CI setting nobody filled in) counts as not set. Left in place, it
// would empty the value in the runtime config while the pages are rendered, whatever the default below says.
for (const name of ['NUXT_PUBLIC_SITE_URL', 'NUXT_PUBLIC_REPO_URL']) {
  if (process.env[name]?.trim() === '') Reflect.deleteProperty(process.env, name)
}

// The public URL of the site. Never hard-code the domain anywhere else: read it from runtime config.
const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || 'https://lhexian.org').replace(/\/+$/, '')
// The repository that receives contributions ("improve this word" links, issue forms).
const repoUrl = (process.env.NUXT_PUBLIC_REPO_URL || 'https://github.com/flexid/lhexian').replace(/\/+$/, '')

// The version of the language (not of the site), shown in the footer and in the PDFs.
const languageVersion = readFileSync(new URL('./language/VERSION', import.meta.url), 'utf8').trim()

/** The interface languages that have a folder of their own in `content/<code>/`. */
const localesWith = (folder: string) => interfaceLocales
  .map(locale => locale.code)
  .filter(code => existsSync(new URL(`./content/${code}/${folder}`, import.meta.url)))

// The languages with a manual of their own, and those with the extra pages of the PDFs.
const manualLocales = localesWith('manual')
const printLocales = localesWith('print')
// The languages the page about contributing is written in.
const contributeLocales = localesWith('contribute')
// The languages the pages about the site itself are written in.
const aboutLocales = localesWith('about')

// The pages the PDFs are printed from. `pnpm build:pdf` builds only these, into a folder of its own.
const printRoutes = printLocales.flatMap(code => [`/${code}/print/manual`, `/${code}/print/dictionary`])
const isPrintRoute = /^\/[^/]+\/print(\/|$)/
const printOnly = process.env.LHX_PRINT_ONLY === '1'

export default defineNuxtConfig({
  modules: ['@nuxt/eslint', '@nuxt/ui', '@nuxtjs/i18n', '@nuxt/content'],

  devtools: { enabled: true },

  css: ['~/assets/css/main.css'],

  content: {
    build: {
      markdown: {
        // An example line of a language file is shown in plain ink: the colours of a syntax theme do not
        // have enough contrast on paper-coloured pages.
        highlight: false,
      },
    },
    experimental: {
      // Node's own SQLite: nothing to compile on install.
      sqliteConnector: 'native',
    },
  },

  ui: {
    // Fonts are shipped with the site (see app/assets/css/main.css), not resolved by a font service.
    fonts: false,
  },

  runtimeConfig: {
    public: {
      siteUrl,
      repoUrl,
      languageVersion,
      manualLocales,
      printLocales,
      contributeLocales,
      aboutLocales,
      // The day of the build, shown in the colophon of the PDFs.
      buildDate: process.env.LHX_BUILD_DATE || new Date().toISOString().slice(0, 10),
    },
  },

  alias: {
    // The grammar engine: pure TypeScript that the site shares with the scripts and the tests.
    '#lhx': fileURLToPath(new URL('./packages/lhx/src/index.ts', import.meta.url)),
  },

  compatibilityDate: '2026-12-01',

  nitro: {
    // Static first: every page is rendered at build time, except the print pages: those are rendered by
    // the PDF build, which renders nothing else.
    prerender: printOnly
      ? { crawlLinks: false, routes: printRoutes, ignore: [(route: string) => !isPrintRoute.test(route) && !route.startsWith('/_') && !route.startsWith('/__')] }
      : { crawlLinks: true, routes: ['/'], ignore: [isPrintRoute] },
    ...(printOnly ? { output: { dir: '.output-print' } } : {}),
  },

  typescript: {
    strict: true,
  },

  eslint: {
    config: {
      stylistic: true,
    },
  },

  i18n: {
    baseUrl: siteUrl,
    locales: interfaceLocales,
    defaultLocale: fallbackLocale,
    // Every language lives under its own prefix, the fallback language included.
    strategy: 'prefix',
    // No cookies: the language is only detected on the bare root URL.
    detectBrowserLanguage: {
      useCookie: false,
      redirectOn: 'root',
      fallbackLocale,
    },
    experimental: {
      // Serve the message files as static assets, so the site needs no server.
      prerenderMessages: true,
    },
  },

  icon: {
    // Icons come from the locally installed collection only; nothing is fetched from an icon service.
    provider: 'none',
    fallbackToApi: false,
    serverBundle: 'local',
    clientBundle: {
      // Icon names are also listed in TypeScript (app/utils/tools.ts), which the scanner skips by default.
      scan: {
        globInclude: ['**/*.vue', '**/utils/*.ts'],
        globExclude: ['node_modules', 'dist', 'tests', 'scripts', 'packages', '.*'],
      },
    },
  },
})

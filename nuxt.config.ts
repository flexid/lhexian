import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { fallbackLocale, interfaceLocales } from './i18n/locales'

// The public URL of the site. Never hard-code the domain anywhere else: read it from runtime config.
const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || 'https://lhexian.org').replace(/\/+$/, '')
// The repository that receives contributions ("improve this word" links, issue forms).
const repoUrl = (process.env.NUXT_PUBLIC_REPO_URL || 'https://github.com/flexid/lhexian').replace(/\/+$/, '')

// The version of the language (not of the site), shown in the footer and in the PDFs.
const languageVersion = readFileSync(new URL('./language/VERSION', import.meta.url), 'utf8').trim()

// The interface languages that have a manual of their own, in `content/<code>/manual/`.
const manualLocales = interfaceLocales
  .map(locale => locale.code)
  .filter(code => existsSync(new URL(`./content/${code}/manual`, import.meta.url)))

export default defineNuxtConfig({
  modules: ['@nuxt/eslint', '@nuxt/ui', '@nuxtjs/i18n', '@nuxt/content'],

  devtools: { enabled: true },

  css: ['~/assets/css/main.css'],

  content: {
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
    },
  },

  alias: {
    // The grammar engine: pure TypeScript that the site shares with the scripts and the tests.
    '#lhx': fileURLToPath(new URL('./packages/lhx/src/index.ts', import.meta.url)),
  },

  compatibilityDate: '2026-12-01',

  nitro: {
    prerender: {
      // Static first: every page is rendered at build time.
      crawlLinks: true,
      routes: ['/'],
    },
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

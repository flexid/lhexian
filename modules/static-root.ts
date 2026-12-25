import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineNuxtModule } from '@nuxt/kit'
import { fallbackLocale, interfaceLocales } from '../i18n/locales'

/**
 * Writes `/index.html` for the statically generated site.
 *
 * Every language lives under its own URL prefix, so the bare root has no page of its own. A static host
 * cannot redirect by `Accept-Language`, therefore the root is a tiny standalone document that
 *   - sends the visitor to the best matching interface language with a few lines of inline script, and
 *   - lists every language as a plain link, so it also works without JavaScript and for crawlers.
 * No cookie is set and nothing is stored.
 */
export default defineNuxtModule({
  meta: { name: 'static-root' },
  setup(_options, nuxt) {
    // Only needed for the static build; in development the i18n module redirects the root itself.
    if (nuxt.options.dev) return

    nuxt.hook('nitro:init', (nitro) => {
      nitro.hooks.hook('prerender:done', async () => {
        const siteUrl = String(nuxt.options.runtimeConfig.public.siteUrl)
        const publicDir = nitro.options.output.publicDir
        await mkdir(publicDir, { recursive: true })
        await writeFile(join(publicDir, 'index.html'), renderRootDocument(siteUrl), 'utf8')
      })
    })
  },
})

/** Escapes text for use inside HTML. */
function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Builds the standalone root document. Exported for tests. */
export function renderRootDocument(siteUrl: string): string {
  const codes = interfaceLocales.map(locale => locale.code)
  const alternates = interfaceLocales
    .map(locale => `<link rel="alternate" hreflang="${escapeHtml(String(locale.language))}" href="${escapeHtml(siteUrl)}/${locale.code}">`)
    .join('\n    ')
  const links = interfaceLocales
    .map(locale => `<li><a href="/${locale.code}" lang="${escapeHtml(String(locale.language))}" hreflang="${escapeHtml(String(locale.language))}">${escapeHtml(String(locale.name))}</a></li>`)
    .join('\n        ')

  // Picks the first browser language that is an interface language; falls back to the fallback locale.
  const script = `(function(){var a=${JSON.stringify(codes)},f=${JSON.stringify(fallbackLocale)},l=navigator.languages||[navigator.language||f];`
    + `for(var i=0;i<l.length;i++){var c=String(l[i]).toLowerCase().split('-')[0];if(a.indexOf(c)>-1){f=c;break}}`
    + `location.replace('/'+f+location.search+location.hash)})()`

  return `<!DOCTYPE html>
<html lang="${fallbackLocale}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Lhexian</title>
    <link rel="canonical" href="${escapeHtml(siteUrl)}/${fallbackLocale}">
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(siteUrl)}/${fallbackLocale}">
    ${alternates}
    <script>${script}</script>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #faf3e3; color: #17243a; font-family: system-ui, sans-serif; }
      main { text-align: center; }
      h1 { font-family: Georgia, serif; font-size: 3rem; margin: 0 0 1rem; }
      ul { list-style: none; padding: 0; margin: 0; display: flex; gap: 1.5rem; justify-content: center; }
      a { color: #255a99; font-size: 1.125rem; }
      @media (prefers-color-scheme: dark) { body { background: #0f1828; color: #ede5d2; } a { color: #88afdd; } }
    </style>
  </head>
  <body>
    <main>
      <h1>Lhexian</h1>
      <ul>
        ${links}
      </ul>
    </main>
  </body>
</html>
`
}

import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineNuxtModule } from '@nuxt/kit'

/**
 * Writes `/sitemap.xml` and `/robots.txt` for the statically generated site.
 *
 * The sitemap lists every page that was generated, with the address of the site from the environment. The
 * pages the PDFs are printed from are left out: they exist for the build, not for readers.
 */
export default defineNuxtModule({
  meta: { name: 'sitemap' },
  setup(_options, nuxt) {
    if (nuxt.options.dev) return

    nuxt.hook('nitro:init', (nitro) => {
      nitro.hooks.hook('prerender:done', async ({ prerenderedRoutes }: { prerenderedRoutes: GeneratedRoute[] }) => {
        const siteUrl = String(nuxt.options.runtimeConfig.public.siteUrl)
        const pages = prerenderedRoutes
          .filter(page => page.fileName?.endsWith('.html') && !page.error)
          .map(page => page.route)
        const publicDir = nitro.options.output.publicDir
        await mkdir(publicDir, { recursive: true })
        await writeFile(join(publicDir, 'sitemap.xml'), renderSitemap(siteUrl, pages), 'utf8')
        await writeFile(join(publicDir, 'robots.txt'), renderRobots(siteUrl), 'utf8')
      })
    })
  },
})

/** What the build says about a route it generated. */
interface GeneratedRoute {
  route: string
  fileName?: string
  error?: unknown
}

/** True for a route that belongs in the sitemap: a page of a language, not a helper page of the build. */
export function isListed(route: string): boolean {
  if (!/^\/[a-z]{2}(\/|$)/.test(route)) return false
  return !/^\/[a-z]{2}\/print(\/|$)/.test(route)
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Builds the sitemap. Exported for tests. */
export function renderSitemap(siteUrl: string, routes: string[]): string {
  const listed = [...new Set(routes.filter(isListed))].sort()
  const urls = listed.map(route => `  <url><loc>${escapeXml(siteUrl + encodeURI(decodeURI(route)))}</loc></url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

/** Builds robots.txt: everything may be read, and the sitemap says where. Exported for tests. */
export function renderRobots(siteUrl: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
}

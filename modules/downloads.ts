import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { addTemplate, defineNuxtModule } from '@nuxt/kit'
import type { DownloadsManifest } from '../shared/downloads/types'
import { pdfFingerprint } from '../tools/pdf/inputs'

/**
 * Hands the list of PDFs to the downloads page, as the module `#build/downloads.mjs`, and guards that the
 * site is never published with PDFs of another state of the language.
 *
 * `pnpm build:pdf` writes the PDFs and their manifest to `public/downloads/` before the site is generated.
 * Without a manifest the page says that there is nothing to download yet. With LHX_REQUIRE_PDFS=1, as in
 * the deploy, the build fails when the PDFs are missing or were built from other sources than the site.
 */
export default defineNuxtModule({
  meta: { name: 'downloads' },
  setup(_options, nuxt) {
    const rootDir = nuxt.options.rootDir
    const manifestPath = join(rootDir, 'public/downloads/manifest.json')
    // The build of the print pages comes before the PDFs, so it cannot ask for them.
    const required = process.env.LHX_REQUIRE_PDFS === '1' && process.env.LHX_PRINT_ONLY !== '1'

    const load = (): DownloadsManifest | null => {
      if (!existsSync(manifestPath)) {
        if (required) throw new Error('public/downloads/manifest.json is missing: run `pnpm build:pdf` before the site is built')
        return null
      }
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as DownloadsManifest
      const current = manifest.hash === pdfFingerprint(rootDir, manifest.language)
      if (!current && required) {
        throw new Error('the PDFs in public/downloads/ were built from other sources than this site: run `pnpm build:pdf`')
      }
      // PDFs of an older state are better left out than offered as if they were current.
      return current && manifest.files.every(file => existsSync(join(rootDir, 'public/downloads', file.file))) ? manifest : null
    }

    addTemplate({
      filename: 'downloads.mjs',
      getContents: () => `export default ${JSON.stringify(nuxt.options._prepare ? null : load())}\n`,
    })
    // The declaration sits next to the module it describes, which is where the type checker looks for it.
    addTemplate({
      filename: 'downloads.d.mts',
      write: true,
      getContents: () => [
        `import type { DownloadsManifest } from '${join(rootDir, 'shared/downloads/types')}'`,
        `declare const manifest: DownloadsManifest | null`,
        `export default manifest`,
        '',
      ].join('\n'),
    })
  },
})

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { addTemplate, defineNuxtModule } from '@nuxt/kit'
import { parse } from 'yaml'
import { readRules } from '../packages/lx/src/rules'

/**
 * Hands the grammar rules to the site. `language/grammar/rules.yaml` is read and checked at build time and
 * becomes the module `#build/lx-rules.mjs`, so the browser needs no YAML parser and a broken rules file
 * stops the build instead of the site.
 */
export default defineNuxtModule({
  meta: { name: 'grammar' },
  setup(_options, nuxt) {
    const rulesPath = join(nuxt.options.rootDir, 'language/grammar/rules.yaml')
    const engine = join(nuxt.options.rootDir, 'packages/lx/src/index')

    addTemplate({
      filename: 'lx-rules.mjs',
      getContents: () => `export default ${JSON.stringify(readRules(parse(readFileSync(rulesPath, 'utf8'))))}\n`,
    })
    // The declaration sits next to the module it describes, which is where the type checker looks for it.
    addTemplate({
      filename: 'lx-rules.d.mts',
      write: true,
      getContents: () => [
        `import type { Rules } from '${engine}'`,
        `declare const rules: Rules`,
        `export default rules`,
        '',
      ].join('\n'),
    })

    // A change in the rules restarts the development server.
    nuxt.options.watch.push(rulesPath)
  },
})

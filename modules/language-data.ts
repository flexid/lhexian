import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { addTemplate, defineNuxtModule } from '@nuxt/kit'
import { parse } from 'yaml'
import { z } from 'zod'
import { dialogueLineSchema, exampleChapterSchema, expressionSchema, PATHS, phraseGroupSchema, regionalSchema } from '../scripts/lexicon/sources'
import { EXPRESSION_SECTIONS } from '../shared/language/types'
import type { ExampleChapter, PhraseGroup, RegionalWord, Slang } from '../shared/language/types'

/**
 * Hands the small hand-written language files to the site: the phrasebook, the example sentences, the
 * expressions and the regional words. Each file is read and checked at build time and becomes a module of
 * its own, so a page only carries the data it shows and a broken file stops the build.
 */
export default defineNuxtModule({
  meta: { name: 'language-data' },
  setup(_options, nuxt) {
    const read = (path: string): unknown => parse(readFileSync(join(nuxt.options.rootDir, path), 'utf8'))
    const check = <T>(schema: z.ZodType<T>, path: string): T => {
      const result = schema.safeParse(read(path))
      if (!result.success) throw new Error(`${path}: ${z.prettifyError(result.error)}`)
      return result.data
    }

    /** The folder of the manual the example sentences were taken from. */
    const manual = 'content/nl/manual'

    /** The slug of every lesson of that manual, by its title. */
    const lessonSlugs = (): Map<string, string> => new Map(readdirSync(join(nuxt.options.rootDir, manual))
      .filter(file => file.endsWith('.md'))
      .map((file) => {
        const frontMatter = readFileSync(join(nuxt.options.rootDir, manual, file), 'utf8').split(/^---$/m)[1] ?? ''
        const { title, slug } = z.object({ title: z.string(), slug: z.string() }).parse(parse(frontMatter))
        return [title, slug]
      }))

    const sources: Record<string, { path: string, type: string, load: () => unknown }> = {
      phrasebook: {
        path: PATHS.phrasebook,
        type: 'PhraseGroup[]',
        load: (): PhraseGroup[] => check(z.array(phraseGroupSchema), PATHS.phrasebook).map(group => ({
          group: group.group_nl,
          phrases: group.phrases.map(phrase => ({ nl: phrase.nl, lhx: phrase.lhx, pron: phrase.pron_nl, ...(phrase.audio ? { audio: phrase.audio } : {}) })),
        })),
      },
      examples: {
        path: PATHS.examples,
        type: 'ExampleChapter[]',
        load: (): ExampleChapter[] => {
          const slugs = lessonSlugs()
          return check(z.array(exampleChapterSchema), PATHS.examples).map((chapter) => {
            const slug = slugs.get(chapter.chapter_nl)
            if (!slug) throw new Error(`${PATHS.examples}: no lesson in ${manual} is called "${chapter.chapter_nl}"`)
            return { chapter: chapter.chapter_nl, slug, sentences: chapter.sentences }
          })
        },
      },
      slang: {
        path: PATHS.slang,
        type: 'Slang',
        load: (): Slang => {
          const schema = z.object({
            expressions: z.record(z.enum(EXPRESSION_SECTIONS), z.array(expressionSchema)),
            dialogue: z.array(dialogueLineSchema),
          })
          const slang = check(schema, PATHS.slang)
          return {
            expressions: Object.fromEntries(EXPRESSION_SECTIONS.map(section => [section, slang.expressions[section].map(expression => ({
              lhx: expression.lhx,
              pron: expression.pron_nl,
              nl: expression.nl,
              ...(expression.literal_nl ? { literal: expression.literal_nl } : {}),
              ...(expression.strength ? { strength: expression.strength } : {}),
              ...(expression.audio ? { audio: expression.audio } : {}),
            }))])) as Slang['expressions'],
            dialogue: slang.dialogue,
          }
        },
      },
      regional: {
        path: PATHS.regional,
        type: 'RegionalWord[]',
        load: (): RegionalWord[] => check(z.array(regionalSchema), PATHS.regional).map(word => ({ lhx: word.lhx, nl: word.nl, group: word.group, pos: word.pos })),
      },
    }

    for (const [name, source] of Object.entries(sources)) {
      addTemplate({ filename: `language/${name}.mjs`, getContents: () => `export default ${JSON.stringify(source.load())}\n` })
      // A change in a language file restarts the development server.
      nuxt.options.watch.push(join(nuxt.options.rootDir, source.path))
    }

    // The declaration sits next to the module it describes, which is where the type checker looks for it.
    const types = join(nuxt.options.rootDir, 'shared/language/types')
    for (const [name, source] of Object.entries(sources)) {
      addTemplate({
        filename: `language/${name}.d.mts`,
        write: true,
        getContents: () => [
          `import type { ${source.type.replace('[]', '')} } from '${types}'`,
          `declare const data: ${source.type}`,
          `export default data`,
          '',
        ].join('\n'),
      })
    }
  },
})

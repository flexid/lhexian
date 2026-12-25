/**
 * Keeps the documents of the repository in step with the texts of the site.
 *
 * The guidelines for contributions are written once, in `content/<language>/contribute/`. The site shows
 * them on its page about contributing; CONTRIBUTING.md and CODE_OF_CONDUCT.md show the same text between
 * two markers:
 *
 *     <!-- include: content/en/contribute/guidelines.md -->
 *     …
 *     <!-- /include -->
 *
 * `#a-heading` behind the path takes one section only, without its heading. What is between the markers
 * is written by `pnpm docs:sync` and never by hand.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** The documents that include a text of the site. They live in the root of the repository. */
export const DOCUMENTS = ['CONTRIBUTING.md', 'CODE_OF_CONDUCT.md'] as const

/** Where the lessons are, and the language they are first written in. */
const MANUAL = (language: string) => `content/${language}/manual`
const SOURCE_LANGUAGE = 'nl'
/** The lesson that has a page of its own on the site, outside the course. */
const STORY = { path: '/story', slug: 'welcome' }

const INCLUDE = /<!-- include: (\S+?)(?:#(\S+))? -->\n[\s\S]*?<!-- \/include -->/g
const FENCE = /^(```|~~~)/

/** Finds the file of a lesson by its slug: in the language asked for when it is translated, else in the source language. */
export type LessonFinder = (slug: string, language: string) => string | undefined

/** A lesson finder that reads the front matter of the lessons below `root`. */
export function lessonFinder(root: string): LessonFinder {
  const cache = new Map<string, Map<string, string>>()
  const lessons = (language: string) => {
    if (!cache.has(language)) {
      const bySlug = new Map<string, string>()
      let files: string[] = []
      try {
        files = readdirSync(join(root, MANUAL(language))).filter(file => file.endsWith('.md'))
      }
      catch {
        // A language without lessons of its own.
      }
      for (const file of files) {
        const slug = /^slug:\s*(\S+)\s*$/m.exec(frontMatter(readFileSync(join(root, MANUAL(language), file), 'utf8')))?.[1]
        if (slug) bySlug.set(slug, `${MANUAL(language)}/${file}`)
      }
      cache.set(language, bySlug)
    }
    return cache.get(language)!
  }
  return (slug, language) => lessons(language).get(slug) ?? lessons(SOURCE_LANGUAGE).get(slug)
}

/** The front matter of a text, without the lines of dashes. Empty when there is none. */
function frontMatter(text: string): string {
  return /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? ''
}

/** A heading as an anchor: lower case, a leading number dropped, everything that is not a letter or a digit a hyphen. */
export function anchorOf(heading: string): string {
  return heading
    .replace(/^\d+\.\s*/, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
}

/** The lines below one heading, up to the next heading of the same level or higher. */
export function sectionOf(markdown: string, anchor: string): string {
  const lines = markdown.split('\n')
  let start = -1
  let level = 0
  let fenced = false
  for (const [index, line] of lines.entries()) {
    if (FENCE.test(line)) fenced = !fenced
    const heading = fenced ? null : /^(#+)\s+(.*)$/.exec(line)
    if (!heading) continue
    if (start >= 0 && heading[1]!.length <= level) return lines.slice(start, index).join('\n').trim()
    if (start < 0 && anchorOf(heading[2]!) === anchor) {
      start = index + 1
      level = heading[1]!.length
    }
  }
  if (start < 0) throw new Error(`no heading "${anchor}"`)
  return lines.slice(start).join('\n').trim()
}

/**
 * Turns a text of the site into Markdown as GitHub reads it: no front matter, Lhexian as code,
 * a respelling in italics, and links that work from the root of the repository.
 */
export function toGitHubMarkdown(text: string, language: string, findLesson: LessonFinder): string {
  const body = text.replace(/^---\n[\s\S]*?\n---\n/, '').trim()
  let fenced = false
  return body.split('\n').map((line) => {
    if (FENCE.test(line)) {
      fenced = !fenced
      return line
    }
    if (fenced) return line

    const converted = outsideCode(line, text => text
      .replace(/:lhx\[([^\]]*)\](?:\{piece\})?/g, (_, lhx: string) => `\`${lhx}\``)
      .replace(/:pron\[([^\]]*)\]/g, (_, respelling: string) => `*${respelling}*`)
      .replace(/:repo-link\[([^\]]*)\]\{path="([^"]+)"\}/g, (_, label: string, path: string) => `[${label}](${path})`)
      // From a file in the root, as GitHub shows it, the pages of the repository are two levels up.
      .replace(/:repo-link\[([^\]]*)\]\{page="([^"]+)"\}/g, (_, label: string, page: string) => `[${label}](../../${page})`)
      .replace(/\]\((\/[^)\s]*)\)/g, (_, path: string) => {
        const slug = path === STORY.path ? STORY.slug : /^\/learn\/([^/#]+)$/.exec(path)?.[1]
        const file = slug ? findLesson(slug, language) : undefined
        if (!file) throw new Error(`"${path}" is a page of the site that has no file to link to`)
        return `](${file})`
      }))

    // Anything the site would render with a component of its own has no meaning on GitHub.
    outsideCode(converted, (text) => {
      const left = /(^::\S*)|(?<!\w):[a-z][a-z-]*\[/.exec(text)
      if (left) throw new Error(`"${left[0]}" cannot be shown outside the site: ${line.trim()}`)
      return text
    })
    return converted
  }).join('\n')
}

/** Changes a line everywhere but inside its code spans: what is written there is meant literally. */
function outsideCode(line: string, change: (text: string) => string): string {
  return line.split(/(`[^`]*`)/).map((piece, index) => (index % 2 === 1 ? piece : change(piece))).join('')
}

/** A document with every included text written out again. */
export function fillIncludes(document: string, root: string): string {
  const findLesson = lessonFinder(root)
  return document.replace(INCLUDE, (_, path: string, anchor: string | undefined) => {
    const language = /^content\/([^/]+)\//.exec(path)?.[1]
    if (!language) throw new Error(`"${path}" is not a text of the site`)
    const markdown = toGitHubMarkdown(readFileSync(join(root, path), 'utf8'), language, findLesson)
    const part = anchor ? sectionOf(markdown, anchor) : markdown
    return `<!-- include: ${path}${anchor ? `#${anchor}` : ''} -->\n${part}\n<!-- /include -->`
  })
}

/** The documents that differ from what their includes say, with the text they should have. */
export function staleDocuments(root: string): { file: string, expected: string }[] {
  return DOCUMENTS
    .map((file) => {
      const current = readFileSync(join(root, file), 'utf8')
      return { file, current, expected: fillIncludes(current, root) }
    })
    .filter(document => document.current !== document.expected)
    .map(({ file, expected }) => ({ file, expected }))
}

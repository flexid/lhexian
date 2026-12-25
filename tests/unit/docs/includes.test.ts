import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { anchorOf, sectionOf, staleDocuments, toGitHubMarkdown } from '../../../scripts/docs/includes.ts'
import type { LessonFinder } from '../../../scripts/docs/includes.ts'

const root = join(import.meta.dirname, '../../..')

/** A manual with two lessons, one of them translated. */
const findLesson: LessonFinder = (slug, language) => ({
  verbs: language === 'en' ? 'content/en/manual/07-verbs.md' : 'content/nl/manual/07-werkwoorden.md',
  welcome: 'content/nl/manual/01-welkom.md',
} as Record<string, string>)[slug]

const convert = (text: string, language = 'en') => toGitHubMarkdown(text, language, findLesson)

describe('a text of the site as GitHub reads it', () => {
  it('drops the front matter', () => {
    expect(convert('---\ntitle: The guidelines\nslug: guidelines\n---\n\n## The guidelines\n')).toBe('## The guidelines')
  })

  it('shows Lhexian as code, a piece of a word too', () => {
    expect(convert('The :lhx[ø]{piece} only lives in :lhx[pjør].')).toBe('The `ø` only lives in `pjør`.')
    expect(convert(':lhx[¿Kwomo stas.] :lhx[¡Hoy.]')).toBe('`¿Kwomo stas.` `¡Hoy.`')
  })

  it('shows a respelling in italics', () => {
    expect(convert(':lhx[badjor] is :pron[BA-djor]')).toBe('`badjor` is *BA-djor*')
  })

  it('links to a file and to a page of the repository', () => {
    expect(convert(':repo-link[the licences]{path="LICENSING.md"}')).toBe('[the licences](LICENSING.md)')
    expect(convert(':repo-link[Discussions]{page="discussions"}')).toBe('[Discussions](../../discussions)')
  })

  it('links a lesson to its file: the translation when there is one, else the source', () => {
    expect(convert('See [Verbs](/learn/verbs).', 'en')).toBe('See [Verbs](content/en/manual/07-verbs.md).')
    expect(convert('Zie [Werkwoorden](/learn/verbs).', 'nl')).toBe('Zie [Werkwoorden](content/nl/manual/07-werkwoorden.md).')
    expect(convert('So says [the story](/story).')).toBe('So says [the story](content/nl/manual/01-welkom.md).')
  })

  it('refuses a link to a page that has no file', () => {
    expect(() => convert('See [the dictionary](/dictionary).')).toThrow('/dictionary')
    expect(() => convert('See [a lesson](/learn/unknown).')).toThrow('/learn/unknown')
  })

  it('refuses what only the site can show', () => {
    expect(() => convert('::issue-forms\n::')).toThrow('::issue-forms')
    expect(() => convert('Go to :site-url[here].')).toThrow(':site-url[')
  })

  it('leaves a block of code alone', () => {
    const block = '```md\nSindsdien heet de ochtend :lhx[kwek].\n```'
    expect(convert(block)).toBe(block)
  })

  it('leaves a span of code alone', () => {
    expect(convert('Lhexian stays between `:lhx[` and `]`.')).toBe('Lhexian stays between `:lhx[` and `]`.')
  })
})

describe('a section of a text', () => {
  const text = ['## One', 'first', '### 6. What is welcome', 'welcome', '```', '## not a heading', '```', '### 7. Next', 'next', '## Two', 'second'].join('\n')

  it('names a heading without its number', () => {
    expect(anchorOf('6. What is welcome and what is not')).toBe('what-is-welcome-and-what-is-not')
    expect(anchorOf('Wat welkom is, en wat niet!')).toBe('wat-welkom-is-en-wat-niet')
  })

  it('takes the lines up to the next heading of the same level', () => {
    expect(sectionOf(text, 'what-is-welcome')).toBe('welcome\n```\n## not a heading\n```')
    expect(sectionOf(text, 'one')).toBe('first\n### 6. What is welcome\nwelcome\n```\n## not a heading\n```\n### 7. Next\nnext')
    expect(sectionOf(text, 'two')).toBe('second')
  })

  it('fails when the heading is not there', () => {
    expect(() => sectionOf(text, 'three')).toThrow('three')
  })
})

describe('the documents of the repository', () => {
  it('are in step with the texts of the site they include', () => {
    // When this fails: run `pnpm docs:sync` and commit the result.
    expect(staleDocuments(root).map(document => document.file)).toEqual([])
  })

  it('include the file map and the guidelines in full', () => {
    const contributing = readFileSync(join(root, 'CONTRIBUTING.md'), 'utf8')
    expect(contributing).toContain('<!-- include: content/en/contribute/files.md -->')
    expect(contributing).toContain('<!-- include: content/en/contribute/guidelines.md -->')
    expect(readFileSync(join(root, 'CODE_OF_CONDUCT.md'), 'utf8')).toContain('<!-- include: content/en/contribute/guidelines.md#what-is-welcome-and-what-is-not -->')
  })
})

describe('the translations of the page about contributing', () => {
  const SOURCE = 'nl'
  const folder = (language: string) => join(root, 'content', language, 'contribute')
  const languages = readdirSync(join(root, 'content')).filter(language => language !== SOURCE && existsSync(folder(language)))
  const files = readdirSync(folder(SOURCE))

  /** What a translation may not change: the headings and the lists as a shape, the Lhexian, and the examples. */
  function skeleton(text: string) {
    const body = text.replace(/^---\n[\s\S]*?\n---\n/, '')
    const prose = body.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '`…`')
    return {
      shape: prose.split('\n').map(line => /^(#+|\d+\.|-)\s/.exec(line)?.[1]?.replace(/\d+/, '1')).filter(Boolean),
      lhx: [...prose.matchAll(/:(?:lhx|pron)\[[^\]]*\](?:\{piece\})?/g)].map(match => match[0]),
      links: [...prose.matchAll(/\]\((\/[^)]*)\)|\{(?:path|page)="[^"]+"\}/g)].map(match => match[0]),
      blocks: (body.match(/```[\s\S]*?```/g) ?? []).length,
    }
  }

  it('exist in English, the language of the documents of the repository', () => {
    expect(languages).toContain('en')
  })

  it.each(languages.flatMap(language => files.map(file => [language, file] as const)))('%s/%s keeps the structure and the Lhexian of the source', (language, file) => {
    const source = skeleton(readFileSync(join(folder(SOURCE), file), 'utf8'))
    const translation = skeleton(readFileSync(join(folder(language), file), 'utf8'))
    expect(translation).toEqual(source)
  })
})

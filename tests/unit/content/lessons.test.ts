import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const root = join(import.meta.dirname, '../../..')

/** The language the lessons are written in first. Every translation is held against it. */
const SOURCE = 'en'

/** The one respelling that is a word of the explanation and not of the language: "like this", per language. */
const TRANSLATED_RESPELLINGS: Record<string, Record<string, string>> = {
  de: { 'like this': 'so' },
  es: { 'like this': 'así' },
  fr: { 'like this': 'comme ceci' },
  nl: { 'like this': 'zo' },
}

interface Lesson {
  file: string
  meta: Record<string, unknown>
  body: string
}

function manualsOnDisk(): string[] {
  return readdirSync(join(root, 'content'), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .filter(code => readdirSync(join(root, 'content', code)).includes('manual'))
}

function readLessons(code: string): Map<string, Lesson> {
  const folder = join(root, 'content', code, 'manual')
  const lessons = new Map<string, Lesson>()
  for (const file of readdirSync(folder).filter(name => name.endsWith('.md')).sort()) {
    const text = readFileSync(join(folder, file), 'utf8')
    const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text)
    if (!match) throw new Error(`${code}/${file} has no front matter`)
    const meta = parse(match[1]!) as Record<string, unknown>
    lessons.set(String(meta.slug), { file, meta, body: match[2]! })
  }
  return lessons
}

/** Every piece of Lhexian a lesson shows, in the order it shows it. */
function lhexianOf(body: string): string[] {
  const pattern = /:lhx\[([^\]]*)\](\{piece\})?|lhx="([^"]*)"|^\s*- \["([^"]*)",|^result: (.+)$/gmu
  return [...body.matchAll(pattern)].map(match => match[1] !== undefined
    ? `${match[1]}${match[2] ?? ''}`
    : (match[3] ?? match[4] ?? match[5])!)
}

function respellingsOf(body: string): string[] {
  return [...body.matchAll(/:pron\[([^\]]*)\]/gu)].map(match => match[1]!)
}

/** The components of a lesson with their settings, without the texts a reader sees. */
function componentsOf(body: string): string[] {
  return [...body.matchAll(/^(:{2,4})([a-z-]+)(\{[^}]*\})?/gmu)]
    .map(match => `${match[1]}${match[2]}${(match[3] ?? '').replace(/title="[^"]*"/u, 'title')}`)
}

/** The shape of the tables: how many columns each row has. */
function tablesOf(body: string): number[] {
  return body.split('\n').filter(line => line.startsWith('|')).map(line => line.split('|').length)
}

const source = readLessons(SOURCE)
const translations = manualsOnDisk().filter(code => code !== SOURCE)

describe('the lessons', () => {
  it('have a unique slug and a running order', () => {
    const orders = [...source.values()].map(lesson => lesson.meta.order)
    expect(orders).toEqual(orders.map((_, index) => index + 1))
  })

  it('are translated into Dutch, the language of the headwords', () => {
    expect(translations).toContain('nl')
  })
})

describe.each(translations)('the lessons in %s', (code) => {
  const lessons = readLessons(code)

  it('are the same lessons', () => {
    expect([...lessons.keys()]).toEqual([...source.keys()])
  })

  it.each([...lessons.keys()])('%s keeps its place in the course', (slug) => {
    const { meta } = lessons.get(slug)!
    const original = source.get(slug)!.meta
    expect(meta.lang).toBe(code)
    expect({ order: meta.order, chapter: meta.chapter, warning: meta.warning })
      .toEqual({ order: original.order, chapter: original.chapter, warning: original.warning })
    expect(String(meta.title ?? '')).not.toBe('')
    expect(String(meta.description ?? '')).not.toBe('')
  })

  it.each([...lessons.keys()])('%s shows the same Lhexian in the same order', (slug) => {
    expect(lhexianOf(lessons.get(slug)!.body)).toEqual(lhexianOf(source.get(slug)!.body))
  })

  it.each([...lessons.keys()])('%s gives the same respellings', (slug) => {
    const expected = respellingsOf(source.get(slug)!.body).map(text => TRANSLATED_RESPELLINGS[code]?.[text] ?? text)
    expect(respellingsOf(lessons.get(slug)!.body)).toEqual(expected)
  })

  it.each([...lessons.keys()])('%s is built from the same parts', (slug) => {
    const lesson = lessons.get(slug)!.body
    const original = source.get(slug)!.body
    expect(componentsOf(lesson)).toEqual(componentsOf(original))
    expect(tablesOf(lesson)).toEqual(tablesOf(original))
    expect(lesson.match(/^#{2,3} /gmu)?.length ?? 0).toBe(original.match(/^#{2,3} /gmu)?.length ?? 0)
  })

  it.each([...lessons.keys()])('%s has no space that breaks a mark of the language', (slug) => {
    expect(lessons.get(slug)!.body).not.toMatch(/\u00A0:(lhx|pron)\[/u)
  })
})

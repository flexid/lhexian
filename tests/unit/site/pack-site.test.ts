import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { FINGERPRINTED_LEXICON_FILE, NEWEST_BUILD_FILE, outputConfig, packSite } from '../../../scripts/pack-site.ts'

/** What the routing file makes of a path: the headers of a file that exists, or the answer to one that does not. */
function answerFor(path: string, exists = true) {
  const headers: Record<string, string> = {}
  let phase = 'headers'
  for (const route of outputConfig().routes) {
    if (route.handle) {
      // The host looks for the file here; when it is there, the rules that follow are not read.
      if (route.handle === 'filesystem' && exists) return { headers }
      phase = route.handle
      continue
    }
    if (!new RegExp(route.src!).test(path)) continue
    if (phase === 'headers') Object.assign(headers, route.headers)
    else return { headers: { ...headers, ...route.headers }, status: route.status, page: route.dest }
  }
  return { headers }
}

describe('the routing file for the host', () => {
  it('lets a browser keep a file with a fingerprint in its name', () => {
    expect(answerFor('/_nuxt/BV4siojf.js').headers['cache-control']).toContain('immutable')
    expect(answerFor('/_lexicon/nl-000.dff7d9e7e2.json').headers['cache-control']).toContain('immutable')
    expect(answerFor('/_lexicon/pairs-003.3923cc2de1.txt').headers['cache-control']).toContain('immutable')
    expect(answerFor('/_lexicon/daily.456d704e64.json').headers['cache-control']).toContain('immutable')
  })

  it('does not let a browser keep a file that changes under the same name', () => {
    expect(new RegExp(FINGERPRINTED_LEXICON_FILE).test('/_lexicon/index.json')).toBe(false)
    expect(new RegExp(NEWEST_BUILD_FILE).test('/_nuxt/builds/latest.json')).toBe(true)
    expect(answerFor('/_nuxt/builds/latest.json').headers['cache-control']).toBe('public, max-age=0, must-revalidate')
    expect(answerFor('/en/dictionary').headers['cache-control']).toBeUndefined()
    expect(answerFor('/downloads/manifest.json').headers['cache-control']).toBeUndefined()
  })

  it('answers an address that does not exist with the 404 page of the site', () => {
    expect(answerFor('/en/no-such-page', false)).toMatchObject({ status: 404, page: '/404.html' })
    expect(answerFor('/_lexicon/nl-999.0000000000.json', false)).toMatchObject({ status: 404, page: '/404.html' })
  })

  it('answers a script that is gone with a bare 404 that nobody remembers', () => {
    const answer = answerFor('/_nuxt/gone.js', false)
    expect(answer.status).toBe(404)
    expect(answer.page).toBeUndefined()
    expect(answer.headers['cache-control']).toBe('no-store')
  })

  it('sets headers before the files are looked up and handles what is missing last', () => {
    const phases = outputConfig().routes.map(route => route.handle).filter(Boolean)
    expect(phases).toEqual(['filesystem', 'error'])
    expect(outputConfig().version).toBe(3)
  })
})

describe('packing the site', () => {
  const folders: string[] = []
  const folder = () => {
    const made = mkdtempSync(join(tmpdir(), 'pack-site-'))
    folders.push(made)
    return made
  }
  afterEach(() => {
    for (const made of folders.splice(0)) rmSync(made, { recursive: true, force: true })
  })

  it('copies every file unchanged and writes the routing file next to it', () => {
    const from = folder()
    const to = join(folder(), 'output')
    mkdirSync(join(from, 'en/learn'), { recursive: true })
    writeFileSync(join(from, '404.html'), '<p>not here</p>')
    writeFileSync(join(from, 'en/learn/index.html'), '<h1>Learn</h1>')

    expect(packSite(from, to)).toBe(2)
    expect(readFileSync(join(to, 'static/en/learn/index.html'), 'utf8')).toBe('<h1>Learn</h1>')
    expect(readFileSync(join(to, 'static/404.html'), 'utf8')).toBe('<p>not here</p>')
    expect(JSON.parse(readFileSync(join(to, 'config.json'), 'utf8'))).toEqual(outputConfig())
  })

  it('leaves nothing of an older pack behind', () => {
    const from = folder()
    const to = join(folder(), 'output')
    writeFileSync(join(from, '404.html'), 'new')
    mkdirSync(join(to, 'static'), { recursive: true })
    writeFileSync(join(to, 'static/old.html'), 'old')

    packSite(from, to)
    expect(() => readFileSync(join(to, 'static/old.html'))).toThrow()
  })

  it('refuses a folder without a generated site', () => {
    expect(() => packSite(folder(), join(folder(), 'output'))).toThrow(/pnpm generate/)
  })
})

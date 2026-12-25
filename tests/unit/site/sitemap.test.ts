import { describe, expect, it } from 'vitest'
import { isListed, renderRobots, renderSitemap } from '../../../modules/sitemap.ts'

describe('the sitemap', () => {
  it('lists the pages of every language under the address of the site', () => {
    const sitemap = renderSitemap('https://example.org', ['/nl', '/en/learn', '/nl/learn/sentences'])
    expect(sitemap).toContain('<loc>https://example.org/en/learn</loc>')
    expect(sitemap).toContain('<loc>https://example.org/nl</loc>')
    expect(sitemap.match(/<url>/g)).toHaveLength(3)
  })

  it('leaves out the pages of the build and lists a page once', () => {
    expect(isListed('/nl/print/manual')).toBe(false)
    expect(isListed('/200.html')).toBe(false)
    expect(isListed('/')).toBe(false)
    expect(isListed('/nl/word/bier')).toBe(true)
    expect(renderSitemap('https://example.org', ['/nl', '/nl']).match(/<url>/g)).toHaveLength(1)
  })

  it('writes a headword with a special letter as an address', () => {
    expect(renderSitemap('https://example.org', ['/nl/word/café'])).toContain('<loc>https://example.org/nl/word/caf%C3%A9</loc>')
    expect(renderSitemap('https://example.org', ['/nl/word/caf%C3%A9'])).toContain('<loc>https://example.org/nl/word/caf%C3%A9</loc>')
    expect(renderSitemap('https://example.org', ['/nl/word/a&b'])).toContain('a&amp;b')
  })

  it('points robots at the sitemap', () => {
    expect(renderRobots('https://example.org')).toBe('User-agent: *\nAllow: /\n\nSitemap: https://example.org/sitemap.xml\n')
  })
})

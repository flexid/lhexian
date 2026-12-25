import { expect, expectAccessible, test } from './helpers'

test.describe('pages about the site', () => {
  test('are linked from the footer of every page', async ({ page }) => {
    await page.goto('/nl')
    const footer = page.getByRole('contentinfo')
    await expect(footer.getByRole('link', { name: 'Privacy' })).toBeVisible()
    await expect(footer.getByRole('link', { name: 'Contact' })).toBeVisible()
    await footer.getByRole('link', { name: 'Bronnen en licenties' }).click()
    await expect(page).toHaveURL(/\/nl\/about\/licences$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Van iedereen')
  })

  test('the licences page names the licences and credits the sources', async ({ page }) => {
    await page.goto('/en/about/licences')
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Everyone\'s')
    await expect(main).toContainText('CC0 1.0')
    await expect(main).toContainText('0BSD')
    await expect(main).toContainText('Open Dutch WordNet')
    await expect(main).toContainText('CC BY-SA 4.0')
    await expect(main.getByRole('link', { name: 'CC0 1.0' })).toHaveAttribute('href', /\/blob\/main\/LICENSE-LANGUAGE$/)
    await expect(main.getByRole('link', { name: 'SOURCES.md' }).first()).toHaveAttribute('href', /\/blob\/main\/SOURCES\.md$/)
  })

  test('the privacy page says what stays in the browser', async ({ page }) => {
    await page.goto('/nl/about/privacy')
    const main = page.getByRole('main')
    await expect(main).toContainText('Er zijn geen cookies.')
    await expect(main.getByRole('listitem')).toHaveCount(4)
  })

  test('the site sets no cookie and fetches nothing from elsewhere', async ({ page, context }) => {
    const elsewhere: string[] = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.hostname !== 'localhost' && url.protocol !== 'data:') elsewhere.push(request.url())
    })
    for (const path of ['/nl', '/nl/learn', '/nl/dictionary?q=bier', '/nl/tools/translator', '/nl/about/privacy']) {
      await page.goto(path, { waitUntil: 'networkidle' })
    }
    expect(await context.cookies()).toEqual([])
    expect(elsewhere).toEqual([])
  })

  test('the contact page points at the forms and the code of conduct', async ({ page }) => {
    await page.goto('/nl/about/contact')
    const main = page.getByRole('main')
    await expect(main.getByRole('link', { name: 'Meewerken' })).toHaveAttribute('href', '/nl/contribute')
    await expect(main.getByRole('link', { name: 'gedragscode' })).toHaveAttribute('href', /CODE_OF_CONDUCT\.md$/)
  })

  test('a page that does not exist is not found', async ({ request }) => {
    expect((await request.get('/nl/about/nothing')).status()).toBe(404)
  })

  test('are accessible', async ({ page }) => {
    for (const slug of ['licences', 'privacy', 'contact']) {
      await page.goto(`/nl/about/${slug}`)
      await expectAccessible(page)
    }
  })
})

test.describe('findability', () => {
  test('every page says where it lives and what a shared link shows', async ({ request }) => {
    const html = await (await request.get('/nl/tools/translator')).text()
    expect(html).toMatch(/<link[^>]*rel="canonical"[^>]*href="https?:\/\/[^"]+\/nl\/tools\/translator"/)
    expect(html).toMatch(/<meta property="og:image" content="https?:\/\/[^"]+\/og-image\.png"/)
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg">')
    expect(html).toMatch(/hreflang="en"/)
  })

  test('a shared link carries the title and the description of the page, in its language', async ({ request }) => {
    const pages = {
      '/en/learn/nouns': ['The noun', /^Lhexian nouns have no gender\./],
      '/nl/learn/nouns': ['Het zelfstandig naamwoord', /^Lhexiaanse naamwoorden kennen geen de of het\./],
      '/en/tools/translator': ['Translator', /^From Dutch to Lhexian and back/],
      '/en/dictionary': ['Dictionary', /headwords/],
      '/en': ['Lhexian · No one\'s mother tongue. Yet.', /^No one's mother tongue\. Yet\./],
    } as const
    const unescape = (text: string) => text.replaceAll('&#x27;', '\'').replaceAll('&quot;', '"').replaceAll('&amp;', '&')
    for (const [path, [title, description]] of Object.entries(pages)) {
      const html = await (await request.get(path)).text()
      const content = (property: string) => unescape(new RegExp(`<meta property="${property}" content="([^"]*)"`).exec(html)?.[1] ?? '')
      expect(content('og:title'), path).toBe(title)
      expect(content('og:description'), path).toMatch(description)
      // The description a search engine shows is the same text.
      expect(unescape(/<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? ''), path).toBe(content('og:description'))
    }
  })

  test('the sitemap lists the pages and robots points at it', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).toMatch(/<loc>https?:\/\/[^<]+\/nl\/learn\/sentences<\/loc>/)
    expect(sitemap).toMatch(/<loc>https?:\/\/[^<]+\/en\/about\/licences<\/loc>/)
    expect(sitemap).not.toContain('/print/')
    expect(await (await request.get('/robots.txt')).text()).toMatch(/Sitemap: https?:\/\/\S+\/sitemap\.xml/)
  })

  test('the icons and the share picture are there', async ({ request }) => {
    for (const file of ['/favicon.svg', '/apple-touch-icon.png', '/og-image.png']) {
      expect((await request.get(file)).status(), file).toBe(200)
    }
  })
})

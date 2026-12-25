import { expect, expectAccessible, test } from './helpers'

/**
 * The downloads page lists the PDFs that `pnpm build:pdf` built. The tests run against a site that was
 * generated after that build; without PDFs the page says so and the tests about the files are skipped.
 */
test.describe('downloads', () => {
  test('lists the PDFs in the language of the visitor first, then the other editions', async ({ page }) => {
    await page.goto('/en/downloads')
    await expect(page.getByRole('heading', { level: 1, name: 'Downloads' })).toBeVisible()

    const files = page.getByRole('link', { name: /^Download .+ \(PDF, [\d.,]+ MB\)$/ })
    test.skip(await files.count() === 0, 'the PDFs were not built before this site was generated')

    await expect(files).toHaveCount(6)
    await expect(page.getByText(/Version \d+\.\d+, \w+ \d{4}/)).toBeVisible()
    const titles = await page.getByRole('heading', { level: 2 }).allTextContents()
    expect(titles.slice(0, 3).map(title => title.trim())).toEqual(['Lhexian manual', 'Dictionary Dutch–Lhexian', 'Manual and dictionary'])
    const english = page.getByRole('listitem').filter({ hasText: 'Manual and dictionary' })
    await expect(english).toContainText(/PDF · \d+ pages · [\d.]+ MB · English/)
    const dutch = page.getByRole('listitem').filter({ hasText: 'Handleiding en woordenboek' })
    await expect(dutch).toContainText('Dutch')
    await expect(dutch.getByRole('heading')).toHaveAttribute('lang', 'nl')
  })

  test('gives a language without an edition of its own the English one first', async ({ page }) => {
    await page.goto('/fr/downloads')
    const titles = page.getByRole('heading', { level: 2 })
    test.skip(await page.getByRole('link', { name: /\(PDF, / }).count() === 0, 'the PDFs were not built before this site was generated')
    await expect(titles.first()).toHaveText('Lhexian manual')
    await expect(titles.first()).toHaveAttribute('lang', 'en')
  })

  test('names the files in English, whatever their language', async ({ page }) => {
    await page.goto('/nl/downloads')
    const links = page.getByRole('link', { name: /^Download .+ \(PDF, / })
    test.skip(await links.count() === 0, 'the PDFs were not built before this site was generated')
    const names = await links.evaluateAll(all => all.map(link => link.getAttribute('href')))
    expect(names.slice(0, 3)).toEqual(['/downloads/lhexian-manual-nl.pdf', '/downloads/lhexian-dictionary-nl.pdf', '/downloads/lhexian-manual-and-dictionary-nl.pdf'])
    expect(names.slice(3)).toEqual(['/downloads/lhexian-manual-en.pdf', '/downloads/lhexian-dictionary-en.pdf', '/downloads/lhexian-manual-and-dictionary-en.pdf'])
  })

  test('every file it offers exists and is a PDF', async ({ page, request }) => {
    await page.goto('/nl/downloads')
    const links = page.getByRole('link', { name: /^Download .+ \(PDF, / })
    test.skip(await links.count() === 0, 'the PDFs were not built before this site was generated')

    for (const link of await links.all()) {
      const href = await link.getAttribute('href')
      expect(href).toMatch(/^\/downloads\/[\w-]+\.pdf$/)
      const response = await request.head(href!)
      expect(response.status()).toBe(200)
      expect(response.headers()['content-type']).toBe('application/pdf')
    }
  })

  test('is reachable from the footer and from the course', async ({ page }) => {
    await page.goto('/nl')
    await page.getByRole('contentinfo').getByRole('link', { name: 'Downloads' }).click()
    await expect(page).toHaveURL(/\/nl\/downloads$/)

    await page.goto('/nl/learn')
    await expect(page.getByRole('main').getByRole('link', { name: /^Downloads/ })).toBeVisible()
  })

  test('has no accessibility violations', async ({ page }) => {
    await page.goto('/nl/downloads')
    await expectAccessible(page)
  })

  test('the print pages are not part of the site', async ({ request }) => {
    // A static host answers an unknown address with the fallback page, never with the printed manual.
    const response = await request.get('/nl/print/manual')
    expect(await response.text()).not.toContain('sheet-source')
  })
})

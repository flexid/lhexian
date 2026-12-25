import { expect, expectAccessible, test, trackExternalRequests } from './helpers'

const BRAND_LINE = 'No one\'s mother tongue. Yet.'

test.describe('home page', () => {
  test('shows the name and the brand line in English', async ({ page }) => {
    const external = trackExternalRequests(page)
    await page.goto('/en')

    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('heading', { level: 1, name: 'Lhexian' })).toBeVisible()
    await expect(page.getByText(BRAND_LINE, { exact: true })).toBeVisible()
    await expect(page).toHaveTitle(/Lhexian/)
    expect(external).toEqual([])
  })

  test('says the brand line in Dutch on the Dutch page, and only in Dutch', async ({ page }) => {
    await page.goto('/nl')

    await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
    await expect(page.getByText('Niemands moedertaal. Nog niet.', { exact: true })).toBeVisible()
    await expect(page.getByText(BRAND_LINE, { exact: true })).toHaveCount(0)
    await expect(page).toHaveTitle('Lhexian · Niemands moedertaal. Nog niet.')
  })

  test('offers three ways in: learn, look up, contribute', async ({ page }) => {
    await page.goto('/nl')
    const entries = page.getByRole('navigation', { name: 'Waar je begint' })
    await expect(entries.getByRole('link', { name: /Leren/ })).toHaveAttribute('href', '/nl/learn')
    await expect(entries.getByRole('link', { name: /Opzoeken/ })).toHaveAttribute('href', '/nl/dictionary')
    await expect(entries.getByRole('link', { name: /Meewerken/ })).toHaveAttribute('href', '/nl/contribute')
    await expectAccessible(page)
  })

  test('has alternate links for every interface language and a canonical URL', async ({ page }) => {
    await page.goto('/nl')

    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/en$/)
    await expect(page.locator('link[rel="alternate"][hreflang="nl"]')).toHaveAttribute('href', /\/nl$/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/nl$/)
  })

  test('lists every interface language in the chooser, under its own name', async ({ page }) => {
    await page.goto('/en')
    await page.getByRole('button', { name: /Choose a language/ }).click()
    const names = await page.getByRole('menuitem').allTextContents()
    expect(names.map(name => name.trim())).toEqual(expect.arrayContaining(['Deutsch', 'English', 'Français', 'Lhexian', 'Nederlands']))
    expect(names.length).toBeGreaterThanOrEqual(6)
  })

  for (const [code, start, lesson, brandLine] of [
    ['de', 'Wo du anfängst', 'Das Nomen', 'Niemandes Muttersprache. Noch nicht.'],
    ['es', 'Por dónde empezar', 'El sustantivo', 'La lengua materna de nadie. Todavía no.'],
    ['fr', 'Par où commencer', 'Le nom', 'La langue maternelle de personne. Pas encore.'],
    ['lx', 'Kwar tu empesaras', undefined, 'Modretalengva nadivan. Aunog inta.'],
  ] as const) {
    test(`speaks ${code}: the interface and the brand line in that language`, async ({ page }) => {
      await page.goto(`/${code}`)

      await expect(page.locator('html')).toHaveAttribute('lang', code)
      await expect(page.getByText(brandLine, { exact: true })).toBeVisible()
      await expect(page.getByRole('navigation', { name: start })).toBeVisible()
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`/${code}$`))
      await expect(page.locator(`link[rel="alternate"][hreflang="${code}"]`)).toHaveAttribute('href', new RegExp(`/${code}$`))
      await expectAccessible(page)
    })

    test(`speaks ${code}: a lesson is shown in that language, or in English with a note when it is not translated`, async ({ page }) => {
      await page.goto(`/${code}/learn/nouns`)

      if (lesson) {
        await expect(page.getByRole('heading', { level: 1, name: lesson })).toBeVisible()
        // A lesson in the language of the page needs no language mark of its own.
        await expect(page.locator('.lesson')).not.toHaveAttribute('lang')
      }
      else {
        await expect(page.getByRole('heading', { level: 1, name: 'The noun' })).toBeVisible()
        await expect(page.locator('.lesson')).toHaveAttribute('lang', 'en')
        await expect(page.getByText(/Lesionosen aunog inta/)).toBeVisible()
      }
      await expectAccessible(page)
    })
  }

  test('the site in Lhexian looks like the others: only marked words look like vocabulary', async ({ page }) => {
    const look = async (path: string) => {
      await page.goto(path)
      return await page.getByRole('navigation').first().evaluate(element => [getComputedStyle(element).fontFamily, getComputedStyle(element).fontWeight])
    }
    expect(await look('/lx')).toEqual(await look('/en'))
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })

  test('switches language and stays on the same page', async ({ page }) => {
    await page.goto('/en')
    await page.getByRole('button', { name: /Choose a language/ }).click()
    await page.getByRole('menuitem', { name: 'Nederlands' }).click()

    await expect(page).toHaveURL(/\/nl$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
  })

  test('is accessible in light and dark mode', async ({ page }) => {
    await page.goto('/en')
    await expectAccessible(page)

    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/nl')
    await expectAccessible(page)

    // Guards against a blend mode leaking from the mark onto the page, which would blank the dark theme.
    const pageBlendMode = await page.evaluate(() => getComputedStyle(document.documentElement).mixBlendMode)
    expect(pageBlendMode).toBe('normal')
  })
})

test.describe('root', () => {
  test('sends a Dutch browser to the Dutch site', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'nl-BE' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page).toHaveURL(/\/nl$/)
    await context.close()
  })

  test('falls back to English for a language that is not available', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'ja-JP' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page).toHaveURL(/\/en$/)
    await context.close()
  })

  test('lists every language as a plain link when scripts are off', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/en')
    await expect(page.getByRole('link', { name: 'Nederlands' })).toHaveAttribute('href', '/nl')
    await context.close()
  })
})

test('an unknown URL shows the not-found page', async ({ page }) => {
  const response = await page.goto('/en/this-page-does-not-exist')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

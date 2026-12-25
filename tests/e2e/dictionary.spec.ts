import { expect, expectAccessible, test, trackExternalRequests } from './helpers'

test.describe('dictionary', () => {
  test('loads no dictionary data before the visitor searches', async ({ page }) => {
    const lexiconRequests: string[] = []
    page.on('request', (request) => {
      // The index is small and only holds counts; shards and pair lists are the actual dictionary.
      if (request.url().includes('/_lexicon/') && !request.url().endsWith('index.json')) lexiconRequests.push(request.url())
    })
    await page.goto('/nl')
    await page.waitForLoadState('networkidle')
    expect(lexiconRequests).toEqual([])
  })

  test('finds a Dutch word and shows the exact match first', async ({ page }) => {
    const external = trackExternalRequests(page)
    await page.goto('/nl/dictionary')
    await page.getByRole('searchbox').fill('aardappel')

    const results = page.getByRole('region', { name: 'Resultaten' }).getByRole('link')
    await expect(results.first()).toContainText('errepel')
    await expect(results.first()).toContainText('aardappel')
    await expect(results.first().locator('[lang="lx"]')).toHaveText('errepel')
    expect(external).toEqual([])
  })

  test('finds a Lhexian word from the same field', async ({ page }) => {
    await page.goto('/nl/dictionary')
    await page.getByRole('searchbox').fill('badjor')
    await expect(page.getByRole('region', { name: 'Resultaten' }).getByRole('link').first()).toContainText('glas')
  })

  test('finds pjør when typed without the ø', async ({ page }) => {
    await page.goto('/nl/dictionary?q=pjor')
    await expect(page.getByRole('region', { name: 'Resultaten' }).getByRole('link').first()).toContainText('pjør')
  })

  test('forgives a typing mistake', async ({ page }) => {
    await page.goto('/nl/dictionary?q=aardapel')
    await expect(page.getByRole('region', { name: 'Resultaten' }).getByRole('link', { name: /aardappel/ }).first()).toBeVisible()
  })

  test('searches in English on the English site and says the match is automatic', async ({ page }) => {
    await page.goto('/en/dictionary')
    await page.getByRole('searchbox').fill('caress')
    const first = page.getByRole('region', { name: 'Results' }).getByRole('link').first()
    await expect(first).toContainText('caress')
    await expect(first).toContainText('matched automatically')
  })

  test('leads an inflected form to its base word', async ({ page }) => {
    await page.goto('/nl/dictionary')
    await page.getByRole('searchbox').fill('drikkamos')
    const results = page.getByRole('region', { name: 'Resultaten' })
    await expect(results.getByText('is een vorm van')).toBeVisible()
    await expect(results.getByRole('list', { name: 'Hoe het woord aan elkaar is geplakt' })).toContainText('amos')
    await results.getByRole('link', { name: /drikken\s*drinken/ }).first().click()
    await expect(page).toHaveURL(/\/nl\/word\/drinken$/)
  })

  test('says honestly how much each language covers', async ({ page }) => {
    await page.goto('/en/dictionary')
    await expect(page.getByText(/English covers [\d,]+ of 25\d,\d{3} headwords/)).toBeVisible()
    // One row per language you can search in, none left out.
    await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(8)
  })

  test('finds the most basic words in a language that only has the basics', async ({ page }) => {
    // German has no lookup words from elsewhere: what it finds, it finds in the meanings written by hand.
    await page.goto('/de/dictionary?q=danke')
    const results = page.getByRole('region', { name: 'Ergebnisse' })
    await expect(results.locator('[lang="lx"]')).toContainText(['dankas'])
    await page.goto('/en/dictionary?q=yes')
    await expect(page.getByRole('region', { name: 'Results' }).locator('[lang="lx"]')).toContainText(['sja'])
  })

  test('keeps the query in the URL', async ({ page }) => {
    await page.goto('/nl/dictionary')
    await page.getByRole('searchbox').fill('huis')
    await expect(page).toHaveURL(/q=huis/)
  })

  test('invites the visitor to add a word that is missing', async ({ page }) => {
    await page.goto('/nl/dictionary?q=zzzqqqxxx')
    await expect(page.getByText('Niets gevonden')).toBeVisible()
    await expect(page.getByText(/dan mag je het toevoegen/)).toBeVisible()

    // The form opens with the word that was not found as its headword.
    const form = new URL((await page.getByRole('link', { name: 'Stel dit woord voor' }).getAttribute('href'))!)
    expect(Object.fromEntries(form.searchParams)).toEqual({ template: 'new-word.yml', title: 'New word: zzzqqqxxx', headword: 'zzzqqqxxx' })
  })

  test('is accessible with results on screen', async ({ page }) => {
    await page.goto('/nl/dictionary?q=water')
    await expect(page.getByRole('region', { name: 'Resultaten' }).getByRole('link').first()).toBeVisible()
    await expectAccessible(page)
  })
})

test.describe('search palette', () => {
  test('opens from the header and leads to a word page', async ({ page }) => {
    await page.goto('/nl')
    await page.getByRole('button', { name: 'Zoeken', exact: true }).click()
    await page.getByRole('dialog').getByRole('textbox').fill('errepel')
    await page.getByRole('option', { name: /errepel.*aardappel/ }).first().click()

    await expect(page).toHaveURL(/\/nl\/word\/aardappel$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('errepel')
  })

  test('opens with the slash key', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard shortcuts are for devices with a keyboard')
    await page.goto('/en')
    await page.locator('body').press('/')
    await expect(page.getByRole('dialog')).toBeVisible()
  })
})

test.describe('home page search', () => {
  test('takes the query to the dictionary', async ({ page }) => {
    await page.goto('/nl')
    await page.getByRole('searchbox').fill('glas')
    await page.getByRole('button', { name: 'Opzoeken' }).click()
    await expect(page).toHaveURL(/\/nl\/dictionary\?q=glas/)
    await expect(page.getByRole('region', { name: 'Resultaten' }).getByRole('link').first()).toContainText('badjor')
  })
})

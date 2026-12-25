import { expect, expectAccessible, test } from './helpers'

test.describe('word page', () => {
  test('is generated ahead of time for a core word', async ({ request }) => {
    // The HTML itself must contain the word: no script is needed to read it.
    const html = await (await request.get('/nl/word/aardappel')).text()
    expect(html).toContain('errepel')
    expect(html).toContain('lang="x-lhx"')
  })

  test('shows the word, its meaning and where the definition comes from', async ({ page }) => {
    await page.goto('/nl/word/aardappel')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('errepel')
    await expect(page.getByRole('heading', { level: 1 }).locator('[lang="x-lhx"]')).toBeVisible()
    await expect(page.getByText('zelfstandig naamwoord')).toBeVisible()
    await expect(page.getByText('Open Dutch WordNet, CC BY-SA 4.0')).toBeVisible()
    await expect(page).toHaveTitle(/errepel · aardappel/)
  })

  test('says how the word sounds and lists the forms of a noun', async ({ page }) => {
    await page.goto('/nl/word/aardappel')
    await expect(page.getByText('er-RE-pel', { exact: true })).toBeVisible()
    const forms = page.locator('section[aria-labelledby="forms-title"]')
    await expect(forms.getByRole('table')).toContainText('un errepel')
    await expect(forms.getByRole('table')).toContainText('errepelen')
    await expect(forms.getByRole('table')).toContainText('errepelosin')
    await forms.getByRole('link', { name: 'Plak er een nastuk achter' }).click()
    await expect(page).toHaveURL(/\/nl\/tools\/noun-builder\?word=errepel/)
    await expect(page.getByTestId('built-noun')).toHaveText('errepelosenkon')
  })

  test('lists the present of a verb and leads to the conjugator', async ({ page }) => {
    await page.goto('/en/word/drinken')
    const forms = page.locator('section[aria-labelledby="forms-title"]')
    await expect(forms.getByRole('table')).toContainText('drikkamos')
    await expect(forms.getByRole('table')).toContainText('ha drikkado')
    await forms.getByRole('link', { name: 'All tenses and moods' }).click()
    await expect(page).toHaveURL(/\/en\/tools\/conjugator/)
    await expect(page.getByRole('main').getByText('vade ha drikkado', { exact: true })).toBeVisible()
  })

  test('lists lookup words as automatically matched', async ({ page }) => {
    await page.goto('/en/word/aardappel')
    await expect(page.getByRole('heading', { name: 'In other languages' })).toBeVisible()
    await expect(page.getByText('potato').first()).toBeVisible()
    await expect(page.getByText(/matched automatically and may be wrong/)).toBeVisible()
  })

  test('lists the words built with the word and links to them', async ({ page }) => {
    await page.goto('/nl/word/aardappel')
    await expect(page.getByRole('heading', { name: /woorden met dit woord/ })).toBeVisible()
    const first = page.locator('section[aria-labelledby="uses-title"] a').first()
    await expect(first).toBeVisible()
    await first.click()
    await expect(page).toHaveURL(/\/nl\/word\/.+/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('renders a word that was not generated ahead of time from the shards', async ({ page }) => {
    // A long compound is certainly not among the generated pages; a static host answers with its fallback page.
    await page.goto('/nl/word/aaibaarheidsfactor')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('oiborheydsfaktor')
    await expect(page.getByText('Een woord met één bekende vorm')).toBeVisible()
  })

  test('shows the corners of a braided word as badges', async ({ page }) => {
    await page.goto('/nl/word/aaien')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('ayeken')
    await expect(page.getByText('Een vlechtwoord.')).toBeVisible()
    await expect(page.locator('.corner-badge')).toHaveCount(2)
  })

  test('offers a way to improve the word', async ({ page }) => {
    await page.goto('/nl/word/aardappel')
    await expect(page.getByRole('link', { name: 'Bewerk het bestand' })).toHaveAttribute('href', /\/edit\/main\/language\/lexicon\/core\.yaml$/)

    // The form opens with the word filled in.
    const form = new URL((await page.getByRole('link', { name: 'Stel een verbetering voor' }).getAttribute('href'))!)
    expect(form.pathname).toMatch(/\/issues\/new$/)
    expect(Object.fromEntries(form.searchParams)).toEqual({
      template: 'improvement.yml',
      title: 'Improve: aardappel (errepel)',
      headword: 'aardappel',
      lhx: 'errepel',
    })

    await page.getByRole('link', { name: 'Lees eerst de richtlijnen.' }).click()
    await expect(page).toHaveURL(/\/nl\/contribute#guidelines$/)
    await expect(page.getByRole('heading', { level: 2, name: 'De richtlijnen' })).toBeInViewport()
  })

  test('says so when a word does not exist and offers a search', async ({ page }) => {
    await page.goto('/nl/word/ditwoordbestaatniet')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('staat niet in het woordenboek')
    await expect(page.getByRole('link', { name: /Zoek naar/ })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Stel dit woord voor' })).toHaveAttribute('href', /template=new-word\.yml.*headword=ditwoordbestaatniet/)
  })

  test('is accessible', async ({ page }) => {
    await page.goto('/nl/word/aardappel')
    await expectAccessible(page)
    await page.goto('/en/word/aaien')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('ayeken')
    await expectAccessible(page)
  })
})

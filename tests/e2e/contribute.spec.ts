import { expect, expectAccessible, mainMenu, test, trackExternalRequests } from './helpers'

/**
 * The page about contributing: what you can contribute, the forms, which file is for what, and the
 * guidelines. The guidelines are the same text as in CONTRIBUTING.md; a unit test keeps those two in step.
 */
test.describe('contribute', () => {
  test('is reachable from the main menu and from the footer', async ({ page }) => {
    await page.goto('/nl')
    await (await mainMenu(page)).getByRole('link', { name: 'Meewerken' }).click()
    await expect(page).toHaveURL(/\/nl\/contribute$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Meewerken' })).toBeVisible()

    await page.goto('/nl/learn')
    await page.getByRole('contentinfo').getByRole('link', { name: 'Meewerken' }).click()
    await expect(page).toHaveURL(/\/nl\/contribute$/)
  })

  test('says what you can contribute and offers the three forms', async ({ page }) => {
    await page.goto('/nl/contribute')
    const main = page.getByRole('main')
    await expect(main.getByText('Versie 1.0 is een begin.')).toBeVisible()
    await expect(main.getByRole('heading', { level: 2, name: 'Wat je kunt bijdragen' })).toBeVisible()

    const forms = main.getByRole('list', { name: 'De formulieren' }).getByRole('link')
    await expect(forms).toHaveCount(3)
    await expect(forms.nth(0)).toHaveText('Stel een woord voor')
    await expect(forms.nth(0)).toHaveAttribute('href', /\/issues\/new\?template=new-word\.yml$/)
    await expect(forms.nth(1)).toHaveAttribute('href', /\/issues\/new\?template=improvement\.yml$/)
    await expect(forms.nth(2)).toHaveAttribute('href', /\/issues\/new\?template=site-bug\.yml$/)
  })

  test('says which file is for what, with an example line', async ({ page }) => {
    await page.goto('/nl/contribute')
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 3, name: 'Een nieuw woord' })).toBeVisible()
    await expect(main.getByText('- {nl: aardappel, lhx: errepel, pos: noun}')).toBeVisible()
    await expect(main.getByRole('heading', { level: 3, name: 'Een opname van de uitspraak' })).toBeVisible()
    // Markup of the lessons that is shown as an example is not taken for Lhexian.
    await expect(main.getByText('Sindsdien heet de ochtend in het Lhexiaans :lhx[kwek].')).toBeVisible()
  })

  test('shows the guidelines in full, with what is welcome and what is not', async ({ page }) => {
    await page.goto('/nl/contribute')
    const main = page.getByRole('main')
    await expect(main.locator('#guidelines').getByRole('heading', { level: 2 }).first()).toHaveText('De richtlijnen')
    await expect(main.getByRole('heading', { level: 3 }).filter({ hasText: /^\d\. / })).toHaveCount(8)
    await expect(main.getByRole('heading', { level: 3, name: '6. Wat welkom is en wat niet' })).toBeVisible()
    await expect(main.getByText('Vloeken, scheldwoorden en platte woorden zijn gewone bijdragen')).toBeVisible()
    await expect(main.getByText('woorden of voorbeeldzinnen die een echte persoon aanvallen.')).toBeVisible()
    await expect(main.getByText('Smaak is geen reden om te weigeren.')).toBeVisible()
    // Lhexian is marked as such, here as everywhere.
    await expect(main.locator('[lang="x-lhx"]', { hasText: 'pjørbadjor' })).toBeVisible()
  })

  test('links to the lessons in the language of the page, and to the sections of the page', async ({ page }) => {
    await page.goto('/nl/contribute')
    const main = page.getByRole('main')
    await expect(main.getByRole('link', { name: 'Woordvorming' })).toHaveAttribute('href', '/nl/learn/word-formation')
    await expect(main.getByRole('link', { name: 'het verhaal' })).toHaveAttribute('href', '/nl/story')

    await main.getByRole('navigation', { name: 'Op deze pagina' }).getByRole('link', { name: 'Hoe het verder gaat' }).click()
    await expect(main.getByRole('heading', { level: 2, name: 'Hoe het verder gaat' })).toBeInViewport()
  })

  test('links to the repository for the licences, the technical version and the code of conduct', async ({ page }) => {
    await page.goto('/nl/contribute')
    const main = page.getByRole('main')
    await expect(main.getByRole('link', { name: 'de licenties' })).toHaveAttribute('href', /\/blob\/main\/LICENSING\.md$/)
    await expect(main.getByRole('link', { name: 'CONTRIBUTING.md' })).toHaveAttribute('href', /\/blob\/main\/CONTRIBUTING\.md$/)
    await expect(main.getByRole('link', { name: 'gedragscode' })).toHaveAttribute('href', /\/blob\/main\/CODE_OF_CONDUCT\.md$/)
    await expect(main.getByRole('link', { name: 'Discussions' }).first()).toHaveAttribute('href', /\/discussions$/)
  })

  test('exists in English', async ({ page }) => {
    await page.goto('/en/contribute')
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1, name: 'Contribute' })).toBeVisible()
    await expect(main.locator('#guidelines').getByRole('heading', { level: 2 }).first()).toHaveText('The guidelines')
    await expect(main.getByRole('link', { name: 'Propose a word' })).toBeVisible()
    await expect(main.getByText('Taste is no reason to refuse.')).toBeVisible()
    await expect(main.getByRole('link', { name: 'Word formation' })).toHaveAttribute('href', '/en/learn/word-formation')
    // Nothing of the page falls back to another language.
    await expect(main.getByText(/not been fully translated/)).toHaveCount(0)
  })

  test('is accessible and contacts no other host', async ({ page }) => {
    const external = trackExternalRequests(page)
    await page.goto('/nl/contribute')
    await expectAccessible(page)
    await page.goto('/en/contribute')
    await expectAccessible(page)
    expect(external).toEqual([])
  })
})

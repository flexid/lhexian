import type { Locator, Page } from '@playwright/test'
import { expect, expectAccessible, test } from './helpers'

/** Picks one choice of a list of choices by the label of the list. */
async function choose(scope: Locator | Page, label: string, option: string | RegExp) {
  await scope.getByRole('combobox', { name: label, exact: true }).click()
  const page = 'page' in scope ? scope.page() : scope
  await page.getByRole('option', { name: option, exact: typeof option === 'string' }).click()
}

test.describe('sentence builder', () => {
  test('is listed with the other tools', async ({ page }) => {
    await page.goto('/nl/tools')
    await page.getByRole('main').getByRole('link', { name: /Zinsbouwer/ }).click()
    await expect(page).toHaveURL(/\/nl\/tools\/sentence-builder$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Zinsbouwer')
  })

  test('is generated ahead of time with an example', async ({ request }) => {
    const html = await (await request.get('/en/tools/sentence-builder')).text()
    expect(html).toContain('Vandia nos frikil pjør drikkamos.')
  })

  test('shows the sentence, how to say it and what every word means', async ({ page }) => {
    await page.goto('/nl/tools/sentence-builder')
    await expect(page.getByTestId('built-sentence')).toHaveText('Vandia nos frikil pjør drikkamos.')
    await expect(page.getByRole('main')).toContainText('drik-KA-mos')
    const parts = page.getByTestId('sentence-part')
    await expect(parts).toHaveCount(4)
    await expect(parts.nth(0)).toContainText(/Wanneer\s*vandia\s*vandaag/)
    await expect(parts.nth(2)).toContainText(/Wat\s*frikil\s*koud\s*pjør\s*bier/)
    await expect(parts.nth(3)).toContainText('drinken')
    await expect(page.getByText(/Het werkwoord staat achteraan/)).toBeVisible()
  })

  test('puts the denial before the verb and closes with not at all', async ({ page }) => {
    await page.goto('/nl/tools/sentence-builder')
    await page.getByRole('checkbox', { name: 'Ontkenning (inta)' }).check()
    await expect(page.getByTestId('built-sentence')).toHaveText('Vandia nos frikil pjør inta drikkamos.')
    await page.getByRole('checkbox', { name: 'Helemaal niet (sprut)' }).check()
    await expect(page.getByTestId('built-sentence')).toHaveText('Vandia nos frikil pjør inta drikkamos sprut.')
    await expect(page.getByText(/inta staat direct vóór het werkwoord/)).toBeVisible()
  })

  test('leaves the subject out where the ending says who', async ({ page }) => {
    await page.goto('/nl/tools/sentence-builder')
    await page.getByRole('checkbox', { name: 'Laat het onderwerp weg' }).check()
    await expect(page.getByTestId('built-sentence')).toHaveText('Vandia frikil pjør drikkamos.')
    await choose(page, 'Tijd', 'Toekomend')
    await expect(page.getByTestId('built-sentence')).toHaveText('Vandia nos frikil pjør va drikken.')
    await expect(page.getByRole('checkbox', { name: 'Laat het onderwerp weg' })).toBeDisabled()
    await expect(page.getByText(/Het hulpwoordje van de tijd staat vlak vóór het werkwoord/)).toBeVisible()
  })

  test('asks a question with one mark in front and a full stop behind', async ({ page }) => {
    await page.goto('/nl/tools/sentence-builder')
    await choose(page, 'Vraag', /^ja of nee/)
    await expect(page.getByTestId('built-sentence')).toHaveText('¿Vandia nos frikil pjør drikkamos, noy.')
    await choose(page, 'Vraag', /^kwa ·/)
    await expect(page.getByTestId('built-sentence')).toHaveText(/^¿Kwa .*drikkamos\.$/)
    await expect(page.getByText(/Een vraagwoord staat vooraan/)).toBeVisible()
  })

  test('builds a sentence of the manual from the fields', async ({ page }) => {
    await page.goto('/nl/tools/sentence-builder?verb=vagen')
    await choose(page, 'Tijd', 'Toekomend')
    await choose(page.getByRole('group', { name: 'Wie', exact: true }), 'Voornaamwoord of naamwoord', /^elyos/)
    await choose(page.getByRole('group', { name: 'Wat', exact: true }), 'Voornaamwoord of naamwoord', 'geen')
    const where = page.getByRole('group', { name: 'Met wie, waarheen' })
    await choose(where, 'Voornaamwoord of naamwoord', 'een naamwoord')
    await where.getByRole('textbox', { name: /^Naamwoord/ }).fill('stadad')
    await choose(where, 'lidwoord', /^-en ·/)
    await choose(where, 'nastuk', /^-til ·/)
    await page.getByRole('button', { name: 'morganya' }).click()
    await expect(page.getByTestId('built-sentence')).toHaveText('Morganya elyos stadadentil va vagen.')
    const chain = page.getByTestId('sentence-part').filter({ hasText: 'Met wie, waarheen' })
    await expect(chain).toContainText(/stadad\s*stam/)
    await expect(chain).toContainText(/til\s*nastuk/)
  })

  test('says so when the word is not a verb', async ({ page }) => {
    await page.goto('/en/tools/sentence-builder')
    await page.getByRole('textbox', { name: 'Verb' }).fill('husa')
    await expect(page.getByRole('main').getByRole('status')).toContainText('not a whole verb')
    await expect(page.getByTestId('built-sentence')).toHaveCount(0)
  })

  test('hands the sentence to the analyser', async ({ page }) => {
    await page.goto('/nl/tools/sentence-builder')
    await page.getByRole('link', { name: 'Ontleed deze zin' }).click()
    await expect(page).toHaveURL(/\/nl\/tools\/analyser\?/)
    await expect(page.getByRole('main')).toContainText('drikkamos')
  })

  test('is accessible', async ({ page }) => {
    await page.goto('/nl/tools/sentence-builder')
    await expect(page.getByTestId('sentence-part').nth(3)).toContainText('drinken')
    await expectAccessible(page)
  })
})

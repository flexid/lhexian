import { expect, expectAccessible, test } from './helpers'

test.describe('translator', () => {
  test('is listed with the other tools', async ({ page }) => {
    await page.goto('/nl/tools')
    await page.getByRole('main').getByRole('link', { name: /Vertaler/ }).click()
    await expect(page).toHaveURL(/\/nl\/tools\/translator$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vertaler')
  })

  test('is generated ahead of time with an example and its label', async ({ request }) => {
    const html = await (await request.get('/nl/tools/translator')).text()
    expect(html).toContain('Vandia nos frikil pjør drikkamos.')
    expect(html).toContain('ruwe vertaling')
  })

  test('always shows that the translation is rough', async ({ page }) => {
    await page.goto('/nl/tools/translator')
    await expect(page.getByTestId('translation')).toHaveText('Vandia nos frikil pjør drikkamos.')
    await expect(page.getByTestId('rough-label')).toHaveText('ruwe vertaling')
    await page.goto('/en/tools/translator?to=nl')
    await expect(page.getByTestId('rough-label')).toHaveText('rough translation')
  })

  test('translates what the visitor types and keeps it in the address', async ({ page }) => {
    await page.goto('/nl/tools/translator')
    await page.getByRole('textbox', { name: 'Je tekst' }).fill('Morgen zullen zij naar de stad gaan.')
    await page.getByRole('button', { name: 'Vertaal' }).click()
    await expect(page.getByTestId('translation')).toHaveText('Morganya elyos stadadentil va vagen.')
    await expect(page).toHaveURL(/text=Morgen/)
    const pieces = page.getByTestId('translated-piece')
    await expect(pieces).toHaveText([/Morgen\s*morganya/, /zij\s*elyos/, /naar de stad\s*stadadentil/, /zullen gaan\s*va vagen/])
    await expect(page.getByText(/Het voorzetsel is een nastuk geworden/)).toBeVisible()
    await pieces.nth(2).getByRole('link', { name: 'stadadentil' }).click()
    await expect(page).toHaveURL(/\/nl\/word\/stad$/)
  })

  test('shows the other readings of a word and what it did not find', async ({ page }) => {
    await page.goto('/nl/tools/translator?text=' + encodeURIComponent('Ik drink blorptsap voor de vriend.'))
    await expect(page.getByTestId('translation')).toHaveText('Jo [blorptsap] dirlenpor drikko.')
    await expect(page.getByTestId('translated-piece').filter({ hasText: 'voor de vriend' })).toContainText(/Of:\s*-ante\s*\(vóór\)/)
    const missing = page.getByTestId('missing-words')
    await expect(missing).toContainText('Niet gevonden')
    const propose = missing.getByRole('link', { name: /Stel\s*blorptsap\s*voor/ })
    await expect(propose).toHaveAttribute('href', /issues\/new\?template=new-word\.yml.*headword=blorptsap/)
  })

  test('leaves the subject out on request', async ({ page }) => {
    await page.goto('/nl/tools/translator?text=' + encodeURIComponent('Ik drink koffie.'))
    await expect(page.getByTestId('translation')).toHaveText('Jo kofe drikko.')
    await page.getByRole('checkbox', { name: /Laat het onderwerp weg/ }).check()
    await expect(page.getByTestId('translation')).toHaveText('Kofe drikko.')
    await expect(page.getByText(/Het onderwerp is weggelaten/)).toBeVisible()
  })

  test('takes a phrase of the phrasebook as it stands', async ({ page }) => {
    await page.goto('/nl/tools/translator?text=' + encodeURIComponent('Hoe gaat het?'))
    await expect(page.getByTestId('translation')).toHaveText('¿Kwomo stas.')
    await expect(page.getByTestId('translated-piece')).toContainText('uit de taalgids')
  })

  test('turns around and reads the translation back word for word', async ({ page }) => {
    await page.goto('/nl/tools/translator')
    await expect(page.getByTestId('translation')).toHaveText('Vandia nos frikil pjør drikkamos.')
    await page.getByRole('button', { name: 'Draai om' }).click()
    await expect(page.getByTestId('direction')).toHaveText('Lhexiaans → Nederlands')
    await expect(page).toHaveURL(/to=nl/)
    const words = page.getByTestId('glossed-word')
    await expect(words).toHaveText([/Vandia\s*vandaag/, /nos\s*we/, /frikil\s*koud/, /pjør\s*bier/, /drikkamos\s*drinken\s*drikk \+ amos/])
    await page.getByRole('link', { name: 'Bekijk elke lezing in de ontleder' }).click()
    await expect(page).toHaveURL(/\/nl\/tools\/analyser\?text=/)
  })

  test('says in another language that it works in Dutch', async ({ page }) => {
    await page.goto('/en/tools/translator')
    await expect(page.getByText(/reads and writes Dutch for now/)).toBeVisible()
    await page.goto('/nl/tools/translator')
    await expect(page.getByText(/leest en schrijft Nederlands/)).toHaveCount(0)
  })

  test('is accessible in both directions', async ({ page }) => {
    await page.goto('/nl/tools/translator?text=' + encodeURIComponent('Ik drink blorptsap voor de vriend.'))
    await expect(page.getByTestId('missing-words')).toBeVisible()
    await expectAccessible(page)
    await page.goto('/nl/tools/translator?to=nl')
    await expect(page.getByTestId('glossed-word')).toHaveCount(5)
    await expectAccessible(page)
  })
})

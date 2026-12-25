import { expect, test } from './helpers'

test.describe('speed', () => {
  // The dictionary is large: a page that only shows text must not fetch any of it. The index (counts and file
  // names) and the short list behind the word of the day are not the dictionary.
  const isSmall = (url: string) => /\/_lexicon\/(index|daily\.[0-9a-f]+)\.json$/.test(url)
  for (const path of ['/nl', '/nl/learn', '/nl/learn/sentences', '/nl/phrasebook', '/nl/contribute', '/nl/about/privacy']) {
    test(`the first view of ${path} loads no dictionary data`, async ({ page }) => {
      const shards: string[] = []
      page.on('request', (request) => {
        if (request.url().includes('/_lexicon/') && !isSmall(request.url())) shards.push(request.url())
      })
      await page.goto(path, { waitUntil: 'networkidle' })
      expect(shards).toEqual([])
    })
  }
})

test.describe('keyboard', () => {
  test.skip(({ isMobile }) => isMobile, 'a phone has no Tab key')

  test('the first Tab reaches a link that skips to the content', async ({ page }) => {
    await page.goto('/nl/learn')
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Naar de inhoud' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#main$/)
  })

  test('the translator works without a mouse', async ({ page }) => {
    await page.goto('/nl/tools/translator')
    const field = page.getByRole('textbox', { name: 'Je tekst' })
    await field.focus()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('Ik wil koffie drinken.')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('translation')).toHaveText('Jo kofe drikken kwilyo.')
    // From the field, Tab walks the examples and the checkbox to the button that translates.
    for (let step = 0; step < 4; step++) await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    await expect(page.getByTestId('translation')).toHaveText('Kofe drikken kwilyo.')
  })

  test('the sentence builder works without a mouse', async ({ page }) => {
    await page.goto('/nl/tools/sentence-builder')
    await page.getByRole('checkbox', { name: 'Ontkenning (inta)' }).focus()
    await page.keyboard.press('Space')
    await expect(page.getByTestId('built-sentence')).toHaveText('Vandia nos frikil pjør inta drikkamos.')
    await page.getByRole('combobox', { name: 'Vraag', exact: true }).focus()
    await page.keyboard.press('Enter')
    // The list takes the focus once it is open; the arrow moves on from there.
    await expect(page.getByRole('option', { name: 'geen vraag' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('option', { name: /^ja of nee/ })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('built-sentence')).toHaveText('¿Vandia nos frikil pjør inta drikkamos, noy.')
  })

  test('what has the focus can be seen', async ({ page }) => {
    await page.goto('/nl')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    const outline = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement!)
      return style.outlineStyle !== 'none' || style.boxShadow !== 'none'
    })
    expect(outline).toBe(true)
  })
})

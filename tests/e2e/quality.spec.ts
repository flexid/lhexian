import { expect, expectAccessible, test } from './helpers'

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

test.describe('speed', () => {
  test('the search palette is fetched when it is asked for, and then it works', async ({ page }) => {
    const scripts: string[] = []
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.push(request.url())
    })
    await page.goto('/en/about/privacy', { waitUntil: 'networkidle' })
    const before = scripts.length
    await page.getByRole('banner').getByRole('button', { name: 'Search' }).click()
    const palette = page.getByRole('dialog')
    await expect(palette.getByRole('textbox')).toBeFocused()
    expect(scripts.length).toBeGreaterThan(before)

    await page.keyboard.press('Escape')
    await expect(palette).toHaveCount(0)
    // The shortcut opens it again, without fetching anything new.
    const loaded = scripts.length
    await page.keyboard.press('/')
    await expect(palette.getByRole('textbox')).toBeFocused()
    expect(scripts.length).toBe(loaded)
  })
})

test.describe('dark mode', () => {
  const pages = [
    '/en/learn', '/en/learn/sound-and-spelling', '/en/learn/word-by-word', '/en/learn/cheat-sheet', '/en/story',
    '/en/dictionary?q=beer', '/en/word/bier', '/en/phrasebook', '/en/flashcards', '/en/tools',
    '/en/tools/conjugator', '/en/tools/sentence-builder', '/en/tools/translator', '/en/contribute',
    '/en/downloads', '/en/about/licences',
  ]
  for (const path of pages) {
    test(`${path} keeps its contrast`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark' })
      await page.goto(path, { waitUntil: 'networkidle' })
      await expect(page.locator('html')).toHaveClass(/dark/)
      await expectAccessible(page)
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

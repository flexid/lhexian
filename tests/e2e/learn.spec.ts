import { expect, expectAccessible, mainMenu, test } from './helpers'

test.describe('course overview', () => {
  test('is in the main menu and lists the whole manual', async ({ page }) => {
    await page.goto('/nl')
    const menu = await mainMenu(page)
    await menu.getByRole('link', { name: 'Leren', exact: true }).click()
    await expect(page).toHaveURL(/\/nl\/learn$/)

    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Lhexiaans leren')
    await expect(main.getByRole('region', { name: 'De hoofdstukken' }).getByRole('listitem')).toHaveCount(13)
    for (const name of ['Van dichtbij', 'Vloeken en schelden', 'Losse praat', 'Spiekbrief', 'Taalgids']) {
      await expect(main.getByRole('region', { name: 'Buiten de cursus' }).getByRole('link', { name: new RegExp(name) })).toBeVisible()
    }
    await expectAccessible(page)
  })

  test('shows a word of the day that leads to the dictionary', async ({ page }) => {
    await page.goto('/en/learn')
    const word = page.getByTestId('word-of-the-day')
    await expect(word).toBeVisible()
    await word.getByRole('link').click()
    await expect(page).toHaveURL(/\/en\/word\//)
  })
})

test.describe('lesson', () => {
  test('is generated ahead of time, with its cards, tables and chains', async ({ request }) => {
    const html = await (await request.get('/nl/learn/nouns')).text()
    expect(html).toContain('Het zelfstandig naamwoord')
    expect(html).toContain('dirosenkon')
    expect(html).toContain('Ezelsbruggetje')
  })

  test('leads to the lessons before and after it', async ({ page }) => {
    await page.goto('/nl/learn/nouns')
    const others = page.getByRole('navigation', { name: 'Andere lessen' })
    await expect(others.getByRole('link', { name: /Eerste hulp/ })).toBeVisible()
    await others.getByRole('link', { name: /Nastukken en bezit/ }).click()
    await expect(page).toHaveURL(/\/nl\/learn\/postpositions-and-possession$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nastukken en bezit')
    await expectAccessible(page)
  })

  test('remembers in the browser which lessons are done', async ({ page }) => {
    await page.goto('/nl/learn/sound-and-spelling')
    await page.getByRole('button', { name: 'Markeer als gedaan' }).click()
    await expect(page.getByRole('button', { name: 'Gedaan' })).toHaveAttribute('aria-pressed', 'true')

    await page.goto('/nl/learn')
    await expect(page.getByTestId('course-progress')).toHaveText('1 van 13 gedaan')

    await page.goto('/nl/learn/sound-and-spelling')
    await page.getByRole('button', { name: 'Gedaan' }).click()
    await expect(page.getByRole('button', { name: 'Markeer als gedaan' })).toBeVisible()
  })

  test('is shown in the language of the visitor when it is translated', async ({ page }) => {
    await page.goto('/en/learn/nouns')
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('The noun')
    // The page is English already, so the lesson needs no language of its own.
    await expect(main.locator('.lesson')).not.toHaveAttribute('lang')
    await expect(main.getByText('Chapter 3')).toBeVisible()
    await expect(main.getByText('with the friends')).toBeVisible()
    await expect(main.getByText(/have not been translated/)).toHaveCount(0)
    await expectAccessible(page)
  })

  test('keeps the same Lhexian in every language', async ({ request }) => {
    const lhexianOf = (html: string) => [...html.matchAll(/<span[^>]*lang="lx"[^>]*>([^<]*)</g)].map(match => match[1])
    const dutch = lhexianOf(await (await request.get('/nl/learn/tenses')).text())
    const english = lhexianOf(await (await request.get('/en/learn/tenses')).text())
    expect(english.length).toBeGreaterThan(40)
    expect(english).toEqual(dutch)
  })

  test('does not exist under an unknown address', async ({ page }) => {
    await page.goto('/en/learn/no-such-lesson')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is not on the map')
  })
})

test.describe('story', () => {
  test('tells the story under the drawing of the sandbank', async ({ page }) => {
    await page.goto('/nl/story')
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Welkom in het Lhexiaans')
    await expect(main.getByRole('figure')).toContainText('De zandbank bij eb')
    await expect(main.getByText('¡Bienkom.')).toBeVisible()
    await expect(main.getByRole('link', { name: /Over deze gids/ })).toBeVisible()
    await expectAccessible(page)
  })

  test('is where the first lesson of the manual lives', async ({ page }) => {
    await page.goto('/nl/learn/welcome')
    await expect(page).toHaveURL(/\/nl\/story$/)
  })
})

test.describe('rude pages', () => {
  test('stay behind a warning that is dismissed once', async ({ page }) => {
    await page.goto('/nl/learn/swearing')
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { name: 'Voor je verder leest' })).toBeVisible()
    await expect(main.getByRole('heading', { name: 'Schelden', exact: true })).toHaveCount(0)
    await expectAccessible(page)

    await main.getByRole('button', { name: 'Laat maar zien' }).click()
    await expect(main.getByRole('heading', { name: 'Schelden', exact: true })).toBeVisible()
    await expectAccessible(page)

    // The other rude page no longer asks.
    await page.goto('/nl/learn/loose-talk')
    await expect(main.getByRole('heading', { name: 'Schouderophalen' })).toBeVisible()
    await expect(main.getByRole('heading', { name: 'Voor je verder leest' })).toHaveCount(0)
  })

  test('are not in the generated page', async ({ request }) => {
    const html = await (await request.get('/nl/learn/swearing')).text()
    expect(html).toContain('Voor je verder leest')
    expect(html).not.toContain('Krachttermen')
  })
})

test.describe('phrasebook', () => {
  test('lists the phrases with how they sound', async ({ page }) => {
    await page.goto('/nl/phrasebook')
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Taalgids')
    await expect(main.getByRole('heading', { name: 'Begroeten' })).toBeVisible()
    await expect(main.getByText('¿Kwomo stas.', { exact: true })).toBeVisible()
    await expect(main.getByText('KWO-mo stas')).toBeVisible()
    await expectAccessible(page)
  })

  test('copies a phrase', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/en/phrasebook')
    await page.getByRole('button', { name: 'Copy ¡Brueno kwek.' }).click()
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('¡Brueno kwek.')
  })

  for (const [code, heading, greeting, travel, station] of [
    ['en', 'Greetings', 'Good morning!', 'Words for the road', 'station'],
    ['de', 'Begrüßen', 'Guten Morgen!', 'Wörter für unterwegs', 'Bahnhof'],
    ['es', 'Saludos', '¡Buenos días!', 'Palabras para el camino', 'estación'],
    ['fr', 'Saluer', 'Bonjour\u00A0!', 'Les mots du voyage', 'gare'],
  ] as const) {
    test(`says in ${code} what the phrases and the words for on the way mean`, async ({ page }) => {
      await page.goto(`/${code}/phrasebook`)
      const main = page.getByRole('main')
      await expect(main.getByRole('heading', { level: 2, name: heading, exact: true })).toBeVisible()
      await expect(main.getByText(greeting, { exact: true }).first()).toBeVisible()
      // Nothing of the phrasebook is left in Dutch.
      await expect(main.locator('.phrasebook [lang="nl"]')).toHaveCount(0)

      await expect(main.getByRole('heading', { level: 2, name: travel })).toBeVisible()
      const way = main.locator('[data-theme="way"]')
      await expect(way.locator('[lang="lx"]').first()).toHaveText('estasion')
      await expect(way.getByRole('listitem').first()).toContainText(station)
      await expect(main.locator('.travel-words [lang]:not([lang="lx"])')).toHaveCount(0)
      // The word has a page of its own in this language too.
      await way.getByRole('link', { name: 'estasion' }).click()
      await expect(page).toHaveURL(new RegExp(`/${code}/word/station$`))
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    })
  }

  test('shows the meanings in English on the site in Lhexian, marked as English', async ({ page }) => {
    await page.goto('/lx/phrasebook')
    await expect(page.getByRole('main').locator('.phrasebook [lang="en"]').first()).toHaveText('Greetings')
    await expectAccessible(page)
  })

  test('says in another language how the pronunciation is spelled', async ({ page }) => {
    await page.goto('/en/phrasebook')
    await expect(page.getByRole('main').getByText(/spelled the Dutch way/)).toBeVisible()
    await expectAccessible(page)
  })
})

test.describe('cheat sheet', () => {
  test('prints without the furniture of the site', async ({ page }) => {
    await page.goto('/nl/learn/cheat-sheet')
    await expect(page.getByRole('button', { name: 'Druk de spiekbrief af' })).toBeVisible()
    await expect(page.getByRole('banner')).toBeVisible()

    await page.emulateMedia({ media: 'print' })
    await expect(page.getByRole('banner')).toBeHidden()
    await expect(page.getByRole('button', { name: 'Druk de spiekbrief af' })).toBeHidden()
    await expect(page.getByText('Naamwoord', { exact: true })).toBeVisible()
  })
})

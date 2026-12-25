import { expect, expectAccessible, test } from './helpers'

test.describe('tools overview', () => {
  test('is in the main menu and lists the five tools', async ({ page }) => {
    await page.goto('/nl')
    // On a phone the menu is folded away behind a button.
    const menu = page.getByRole('button', { name: 'Menu openen' })
    if (await menu.isVisible()) await menu.click()
    await page.getByRole('link', { name: 'Hulpmiddelen' }).filter({ visible: true }).first().click()
    await expect(page).toHaveURL(/\/nl\/tools$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hulpmiddelen')
    for (const name of ['Vervoeger', 'Naamwoordbouwer', 'Getallen', 'Ontleder', 'Uitspraak']) {
      await expect(page.getByRole('main').getByRole('link', { name: new RegExp(name) })).toBeVisible()
    }
    await expectAccessible(page)
  })
})

test.describe('conjugator', () => {
  test('is generated ahead of time with an example', async ({ request }) => {
    const html = await (await request.get('/en/tools/conjugator')).text()
    expect(html).toContain('drikkamos')
  })

  test('conjugates the verb from the address', async ({ page }) => {
    await page.goto('/nl/tools/conjugator?verb=amon')
    const main = page.getByRole('main')
    await expect(main.getByText('amamos', { exact: true })).toBeVisible()
    await expect(main.getByText('sto amiendo', { exact: true })).toBeVisible()
    await expect(main.getByText('vade ha amido', { exact: true })).toBeVisible()
    await expect(main.getByText('¡Amonpifp.', { exact: true })).toBeVisible()
    await expect(main.getByText(/Voel-werkwoord op -on/)).toBeVisible()
  })

  test('conjugates what the visitor types and keeps it in the address', async ({ page }) => {
    await page.goto('/en/tools/conjugator')
    await page.getByRole('textbox').fill('traverken')
    await expect(page.getByRole('main').getByText('traverkamos', { exact: true })).toBeVisible()
    await expect(page).toHaveURL(/verb=traverken/)
  })

  test('says so when the word is not a verb', async ({ page }) => {
    await page.goto('/en/tools/conjugator')
    await page.getByRole('textbox').fill('husa')
    await expect(page.getByRole('main').getByRole('status')).toContainText('not a whole verb')
  })

  test('knows the one verb that goes its own way', async ({ page }) => {
    await page.goto('/en/tools/conjugator')
    await page.getByRole('button', { name: 'dasten' }).click()
    await expect(page.getByText(/goes its own way/)).toBeVisible()
    await expect(page.getByRole('main').getByText('ha dasto', { exact: true })).toBeVisible()
  })

  test('says what the verb means once the dictionary has answered', async ({ page }) => {
    await page.goto('/nl/tools/conjugator')
    await expect(page.getByRole('main').getByRole('link', { name: 'drinken' })).toBeVisible()
  })

  test('is accessible', async ({ page }) => {
    await page.goto('/nl/tools/conjugator')
    await expect(page.getByRole('main').getByRole('link', { name: 'drinken' })).toBeVisible()
    await expectAccessible(page)
  })
})

test.describe('noun builder', () => {
  test('glues the chain and shows its links', async ({ page }) => {
    await page.goto('/nl/tools/noun-builder')
    await expect(page.getByTestId('built-noun')).toHaveText('dirosenkon')
    const chain = page.getByRole('list', { name: 'Hoe het woord aan elkaar is geplakt' })
    await expect(chain.getByRole('listitem')).toHaveText([/dir\s*stam/, /os\s*meervoud/, /en\s*de, het/, /kon\s*nastuk/])
  })

  test('shows the l-rule where it strikes', async ({ page }) => {
    await page.goto('/nl/tools/noun-builder?word=husa')
    await expect(page.getByTestId('built-noun')).toHaveText('husasenkon')
    await page.getByRole('checkbox', { name: 'meervoud' }).uncheck()
    await expect(page.getByTestId('built-noun')).toHaveText('husalenkon')
    await expect(page.getByText(/Na een klinker of r schuift er een l tussen/)).toBeVisible()
  })

  test('lists every article in the singular and the plural', async ({ page }) => {
    await page.goto('/en/tools/noun-builder')
    const table = page.getByRole('table')
    await expect(table).toContainText('un dir')
    await expect(table).toContainText('dirlin')
    await expect(table).toContainText('dirosan')
  })

  test('is accessible', async ({ page }) => {
    await page.goto('/nl/tools/noun-builder')
    await expect(page.getByRole('main').getByRole('link', { name: 'vriend' })).toBeVisible()
    await expectAccessible(page)
  })
})

test.describe('numbers', () => {
  test('writes a number and its ordinal', async ({ page }) => {
    await page.goto('/nl/tools/numbers')
    await expect(page.getByTestId('number-words')).toHaveText('tvostiez-eno')
    await expect(page.getByRole('main')).toContainText('tvostiez-enoto')
    await page.getByRole('textbox', { name: 'Een getal', exact: true }).fill('3')
    await expect(page.getByTestId('number-words')).toHaveText('trie')
    await expect(page.getByRole('main')).toContainText('trieto')
  })

  test('is honest about what the language has not settled', async ({ page }) => {
    await page.goto('/en/tools/numbers?n=250')
    await expect(page.getByText(/has not been settled yet/)).toBeVisible()
  })

  test('reads a Lhexian number back', async ({ page }) => {
    await page.goto('/en/tools/numbers')
    await expect(page.getByTestId('number-digits')).toHaveText('31')
    await page.getByRole('textbox', { name: /in Lhexian/ }).fill('nyegentiez-nyegen')
    await expect(page.getByTestId('number-digits')).toHaveText('99')
  })

  test('tells the time on the hour and on the half hour', async ({ page }) => {
    await page.goto('/nl/tools/numbers')
    await expect(page.getByTestId('clock-time')).toHaveText('Trie i halvo.')
    await page.getByRole('checkbox', { name: 'en een half' }).uncheck()
    await expect(page.getByTestId('clock-time')).toHaveText('Trie uras.')
  })

  test('is accessible', async ({ page }) => {
    await page.goto('/nl/tools/numbers')
    await expectAccessible(page)
  })
})

test.describe('analyser', () => {
  test('takes the example apart, ahead of time', async ({ request }) => {
    const html = await (await request.get('/nl/tools/analyser')).text()
    expect(html).toContain('nessesiton')
  })

  test('leads every word to its base word', async ({ page }) => {
    await page.goto('/nl/tools/analyser')
    const words = page.getByTestId('analysed-word')
    await expect(words).toHaveCount(2)
    await expect(words.nth(0).getByRole('link', { name: /bier/ })).toBeVisible()
    await expect(words.nth(0)).toContainText('de l-regel')
    await expect(words.nth(1)).toContainText('nessesiton')
    await expect(words.nth(1).getByRole('link', { name: /hoeven/ })).toBeVisible()
  })

  test('takes apart what the visitor types', async ({ page }) => {
    await page.goto('/nl/tools/analyser')
    await page.getByRole('textbox').fill('Dirosenkon drikkamos zzzkwzzz.')
    await page.getByRole('button', { name: 'Ontleed' }).click()
    const words = page.getByTestId('analysed-word')
    await expect(words).toHaveCount(3)
    await expect(words.nth(0).getByRole('link', { name: /vriend/ })).toBeVisible()
    await expect(words.nth(1).getByRole('link', { name: /drinken/ })).toBeVisible()
    await expect(words.nth(2)).toContainText('Niet herkend')
    await expect(page).toHaveURL(/text=/)
  })

  test('is accessible', async ({ page }) => {
    await page.goto('/nl/tools/analyser')
    await expect(page.getByTestId('analysed-word')).toHaveCount(2)
    await expectAccessible(page)
  })
})

test.describe('pronunciation', () => {
  test('marks the stress and respells the word', async ({ page }) => {
    await page.goto('/nl/tools/pronunciation')
    await expect(page.getByTestId('respelling')).toHaveText('ba-DJOR-len')
    await page.getByRole('button', { name: 'konavenpifp' }).click()
    await expect(page.getByTestId('respelling')).toHaveText('ko-na-ven-PIFP')
  })

  test('reads a sentence from the address word by word', async ({ page }) => {
    await page.goto('/en/tools/pronunciation?text=Dankas%20muko.')
    await expect(page.getByTestId('respelling')).toHaveText(['DAN-kas', 'MOE-ko'])
  })

  test('lists the letters that sound different', async ({ page }) => {
    await page.goto('/en/tools/pronunciation')
    await expect(page.getByRole('table')).toContainText('zh')
    await expect(page.getByRole('table')).toContainText('/ʒ/')
  })

  test('is accessible', async ({ page }) => {
    await page.goto('/nl/tools/pronunciation')
    await expectAccessible(page)
  })
})

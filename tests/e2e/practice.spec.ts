import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { createGrammar, readRules } from '../../packages/lhx/src/index.ts'
import { expect, expectAccessible, test } from './helpers'

/** The engine itself, so a test can give the right answer to a question that is different every time. */
const grammar = createGrammar(readRules(parse(readFileSync(join(import.meta.dirname, '../../language/grammar/rules.yaml'), 'utf8'))))

test.describe('exercises', () => {
  test('ask a round of questions and keep the score', async ({ page }) => {
    await page.goto('/nl/learn/verbs')
    const exercises = page.getByRole('region', { name: 'Oefeningen' })
    await exercises.getByRole('button', { name: 'Begin' }).click()

    for (let number = 1; number <= 6; number++) {
      await expect(exercises.getByText(`Vraag ${number} van 6`)).toBeVisible()
      await exercises.getByRole('textbox', { name: 'Jouw antwoord' }).fill('pelikastrum')
      await exercises.getByRole('button', { name: 'Controleer' }).click()
      // The first question of this lesson is a present tense; a noun is never the answer to it.
      if (number === 1) {
        await expect(exercises.getByText(/Tegenwoordige tijd, voor:/)).toBeVisible()
        await expect(exercises.getByRole('status')).toContainText('Niet helemaal. Het is:')
        await expectAccessible(page)
      }
      await exercises.getByRole('button', { name: number < 6 ? 'Volgende' : 'Bekijk de score' }).click()
    }

    await expect(exercises.getByRole('status')).toHaveText('0 van 6 goed.')
    await exercises.getByRole('button', { name: 'Nog een ronde' }).click()
    await expect(exercises.getByText('Vraag 1 van 6')).toBeVisible()
  })

  test('accept the answer the rules give', async ({ page }) => {
    await page.goto('/en/learn/qualities-colours-numbers')
    const exercises = page.getByRole('region', { name: 'Exercises' })
    await exercises.getByRole('button', { name: 'Start' }).click()

    // The first question of this lesson is a number, one way or the other.
    const question = exercises.getByTestId('question')
    await expect(question.getByText('Question 1 of 6')).toBeVisible()
    const toWords = await question.getByText('Write this number in Lhexian').isVisible()
    const asked = (await question.locator('p.text-2xl').innerText()).trim()
    const answer = toWords ? grammar.numberToWords(Number(asked)) : String(grammar.wordsToNumber(asked))

    await exercises.getByRole('textbox', { name: 'Your answer' }).fill(answer!)
    await exercises.getByRole('textbox', { name: 'Your answer' }).press('Enter')
    await expect(exercises.getByRole('status')).toHaveText('Right.')
    await expect(exercises.getByRole('button', { name: 'Next' })).toBeFocused()
    await expectAccessible(page)
  })

  test('offer choices for a word and show which one was right', async ({ page }) => {
    await page.goto('/nl/learn/word-formation')
    const exercises = page.getByRole('region', { name: 'Oefeningen' })
    await exercises.getByRole('button', { name: 'Begin' }).click()

    const choices = exercises.getByTestId('question').getByRole('listitem').getByRole('button')
    await expect(choices).toHaveCount(4)
    await choices.first().click()
    await expect(exercises.getByRole('status')).toContainText(/Goed\.|Niet helemaal\. Het is:/)
    await expect(choices.first()).toBeDisabled()
    await expectAccessible(page)
  })

  test('are not part of a page that only tells or lists', async ({ page }) => {
    for (const path of ['/nl/story', '/nl/learn/cheat-sheet']) {
      await page.goto(path)
      await expect(page.getByRole('region', { name: 'Oefeningen' })).toHaveCount(0)
    }
  })
})

test.describe('flashcards', () => {
  test('show a card, turn it and remember in the browser what was known', async ({ page }) => {
    await page.goto('/nl/flashcards')
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Flitskaarten')

    const summary = main.getByTestId('summary-core')
    await expect(summary).toHaveText(/^0 aan de beurt · \d+ nieuw · 0 gekend$/)
    const fresh = Number((await summary.innerText()).match(/(\d+) nieuw/)![1])
    await expectAccessible(page)

    await main.getByRole('button', { name: 'Begin met 10 kaarten' }).click()
    const card = main.getByTestId('card')
    await expect(card.getByText('nog 10')).toBeVisible()
    await expect(card.getByTestId('meaning')).toHaveCount(0)

    await card.getByRole('button', { name: 'Draai de kaart om' }).click()
    await expect(card.getByTestId('meaning')).toBeVisible()
    await expectAccessible(page)
    await card.getByRole('button', { name: 'Wist ik' }).click()
    await expect(card.getByText('nog 9')).toBeVisible()

    // A card that was not known comes back in the same session.
    await card.getByRole('button', { name: 'Draai de kaart om' }).click()
    await card.getByRole('button', { name: 'Nog niet' }).click()
    await expect(card.getByText('nog 9')).toBeVisible()

    await page.reload()
    await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true')
    await expect(summary).toHaveText(`1 aan de beurt · ${fresh - 2} nieuw · 0 gekend`)
  })

  test('start the phrasebook with a greeting, and can show the meaning first', async ({ page }) => {
    await page.goto('/nl/flashcards?deck=phrasebook')
    const main = page.getByRole('main')
    await main.getByRole('checkbox', { name: 'Toon eerst de betekenis' }).check()
    await main.getByRole('button', { name: /Begin met \d+ kaarten/ }).click()

    const card = main.getByTestId('card')
    await expect(card.getByTestId('meaning')).toHaveText('Hallo!')
    await expect(card.getByText('¡Hallo.')).toHaveCount(0)
    await card.getByRole('button', { name: 'Draai de kaart om' }).click()
    await expect(card.getByText('¡Hallo.')).toBeVisible()
  })

  test('show the meaning in the language of the visitor', async ({ page }) => {
    await page.goto('/fr/flashcards?deck=phrasebook')
    await page.getByRole('button', { name: /cartes/ }).click()
    const card = page.getByTestId('card')
    await expect(card.locator('[lang="lx"]')).toHaveText('¡Hallo.')
    await card.getByRole('button').first().click()
    await expect(card.getByTestId('meaning')).toHaveText('Salut\u00A0!')
    await expect(card.getByTestId('meaning')).not.toHaveAttribute('lang')
  })

  test('forget a deck when asked, and only then', async ({ page }) => {
    await page.goto('/en/flashcards?deck=regional')
    const main = page.getByRole('main')
    const summary = main.getByTestId('summary-regional')
    const before = await summary.innerText()

    await main.getByRole('button', { name: /Start with \d+ cards/ }).click()
    await main.getByRole('button', { name: 'Turn the card' }).click()
    await main.getByRole('button', { name: 'Knew it' }).click()
    await expect(summary).not.toHaveText(before)

    page.once('dialog', dialog => dialog.dismiss())
    await main.getByRole('button', { name: 'Forget this deck' }).click()
    await expect(summary).not.toHaveText(before)

    page.once('dialog', dialog => dialog.accept())
    await main.getByRole('button', { name: 'Forget this deck' }).click()
    await expect(summary).toHaveText(before)
  })
})

import { expect, test } from '@playwright/test'
import { expectAccessible, trackExternalRequests } from './helpers'

const BRAND_LINE = 'No one\'s mother tongue. Yet.'

test.describe('home page', () => {
  test('shows the name and the brand line in English', async ({ page }) => {
    const external = trackExternalRequests(page)
    await page.goto('/en')

    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('heading', { level: 1, name: 'Lhexian' })).toBeVisible()
    await expect(page.getByText(BRAND_LINE, { exact: true })).toBeVisible()
    await expect(page).toHaveTitle(/Lhexian/)
    expect(external).toEqual([])
  })

  test('keeps the brand line in English on the Dutch page and adds the translation', async ({ page }) => {
    await page.goto('/nl')

    await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
    await expect(page.getByText(BRAND_LINE, { exact: true })).toBeVisible()
    await expect(page.getByText('Niemands moedertaal. Nog niet.', { exact: true })).toBeVisible()
  })

  test('has alternate links for every interface language and a canonical URL', async ({ page }) => {
    await page.goto('/nl')

    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/en$/)
    await expect(page.locator('link[rel="alternate"][hreflang="nl"]')).toHaveAttribute('href', /\/nl$/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/nl$/)
  })

  test('switches language and stays on the same page', async ({ page }) => {
    await page.goto('/en')
    await page.getByRole('button', { name: /Choose a language/ }).click()
    await page.getByRole('menuitem', { name: 'Nederlands' }).click()

    await expect(page).toHaveURL(/\/nl$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
  })

  test('is accessible in light and dark mode', async ({ page }) => {
    await page.goto('/en')
    await expectAccessible(page)

    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/nl')
    await expectAccessible(page)

    // Guards against a blend mode leaking from the mark onto the page, which would blank the dark theme.
    const pageBlendMode = await page.evaluate(() => getComputedStyle(document.documentElement).mixBlendMode)
    expect(pageBlendMode).toBe('normal')
  })
})

test.describe('root', () => {
  test('sends a Dutch browser to the Dutch site', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'nl-BE' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page).toHaveURL(/\/nl$/)
    await context.close()
  })

  test('falls back to English for a language that is not available', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'ja-JP' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page).toHaveURL(/\/en$/)
    await context.close()
  })

  test('lists every language as a plain link when scripts are off', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/en')
    await expect(page.getByRole('link', { name: 'Nederlands' })).toHaveAttribute('href', '/nl')
    await context.close()
  })
})

test('an unknown URL shows the not-found page', async ({ page }) => {
  const response = await page.goto('/en/this-page-does-not-exist')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

import AxeBuilder from '@axe-core/playwright'
import { test as base, expect, type Locator, type Page } from '@playwright/test'

/**
 * `test` with a page whose `goto` waits until the site is interactive. Without that wait a test could type
 * into a field before the application has taken control of it, and the input would be lost.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page)
    page.goto = async (url, options) => {
      const response = await goto(url, options)
      await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true')
      return response
    }
    await use(page)
  },
})

export { expect }

/**
 * The main menu of the Dutch site: in the header on a wide screen, behind a button on a phone. Links are
 * looked for inside what this returns, so a link with the same name elsewhere on the page is never taken.
 */
export async function mainMenu(page: Page): Promise<Locator> {
  const button = page.getByRole('button', { name: 'Menu openen' })
  if (!(await button.isVisible())) return page.getByRole('banner')
  await button.click()
  return page.getByRole('dialog')
}

/** The language tag of Lhexian text. */
const LHX_LANG = 'lx'

/** Fails when the page has accessibility violations against WCAG 2.2 AA. */
export async function expectAccessible(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const summary = results.violations
    .map((violation) => {
      // Lhexian has no registered language code; its text and its own site carry the code `lx`.
      // That tag is well-formed, but the checker only knows registered languages; those findings are not defects.
      const aboutLanguage = violation.id === 'valid-lang' || violation.id === 'html-lang-valid'
      const nodes = aboutLanguage ? violation.nodes.filter(node => !node.html.includes(`lang="${LHX_LANG}"`)) : violation.nodes
      return { id: violation.id, nodes }
    })
    .filter(violation => violation.nodes.length > 0)
    .map(violation => `${violation.id}: ${violation.nodes.map(node => node.target.join(' ')).join(', ')}`)
  expect(summary).toEqual([])
}

/**
 * Records every request that leaves the site. The site ships its own fonts and icons and uses no tracking,
 * so a page load must never contact another host.
 */
export function trackExternalRequests(page: Page): string[] {
  const external: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol.startsWith('http') && url.hostname !== 'localhost') external.push(request.url())
  })
  return external
}

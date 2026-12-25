/**
 * Draws the images that carry the mark outside the site: the icon for a home screen and the image a link
 * shows when it is shared. Run it with `pnpm brand:images` after the mark, the colours or the brand line
 * change; the results are committed, so a normal build does not need a browser.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

const root = join(import.meta.dirname, '..')
const mark = readFileSync(join(root, 'public/favicon.svg'), 'utf8')
const font = (path: string) => `data:font/woff2;base64,${readFileSync(join(root, 'node_modules', path)).toString('base64')}`

// The colours of the theme (app/assets/css/main.css): paper, ink and the red of the mark.
const PAPER = '#faf3e3'
const INK = '#17243a'
const EMBER = '#b5371b'
// The brand line is English in every language.
const BRAND_LINE = 'No one\'s mother tongue. Yet.'

const fonts = `
  @font-face { font-family: Fraunces; font-weight: 100 900; src: url(${font('@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2')}) format('woff2'); }
  @font-face { font-family: 'DM Sans'; font-weight: 100 1000; src: url(${font('@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2')}) format('woff2'); }
`

const shareImage = `<!DOCTYPE html><html><head><style>${fonts}
  body { margin: 0; width: 1200px; height: 630px; background: ${PAPER}; color: ${INK}; display: flex; align-items: center; gap: 72px; padding: 0 96px; box-sizing: border-box; border-top: 16px solid ${INK}; }
  svg { width: 300px; height: 300px; flex: none; }
  h1 { font: 800 132px/1 Fraunces, serif; margin: 0; letter-spacing: -0.02em; }
  p { font: 500 44px/1.2 'DM Sans', sans-serif; margin: 28px 0 0; color: ${EMBER}; }
</style></head><body>${mark}<div><h1>Lhexian</h1><p>${BRAND_LINE}</p></div></body></html>`

const icon = `<!DOCTYPE html><html><head><style>
  body { margin: 0; width: 180px; height: 180px; background: ${PAPER}; display: grid; place-items: center; }
  svg { width: 136px; height: 136px; }
</style></head><body>${mark}</body></html>`

const browser = await chromium.launch()
try {
  for (const [file, html, width, height] of [['og-image.png', shareImage, 1200, 630], ['apple-touch-icon.png', icon, 180, 180]] as const) {
    const page = await browser.newPage({ viewport: { width, height } })
    await page.setContent(html)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: join(root, 'public', file) })
    await page.close()
    console.log(`[brand] public/${file}`)
  }
}
finally {
  await browser.close()
}

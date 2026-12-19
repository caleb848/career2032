// Opens every occupation page, rotating through seven countries, at a narrow
// width and lists any page that scrolls sideways (WCAG 1.4.10 Reflow).
//
//   npm run build && npx vite preview --port 4174 --host 127.0.0.1
//   node scripts/qa/reflow-sweep.mjs [base URL] [width]
//
// The base URL defaults to the local preview; the width to 320. Set
// PW_CHROMIUM_PATH to use a specific Chromium build.
import { readdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const base = (process.argv[2] ?? 'http://127.0.0.1:4174').replace(/\/$/, '')
const width = Number(process.argv[3] ?? 320)
const slugs = readdirSync(new URL('../../dist/o/', import.meta.url)).sort()
const countries = ['us', 'ca', 'gb', 'in', 'au', 'de', 'br']
const paths = slugs.map((s, i) => `/o/${s}/${countries[i % countries.length]}`)

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined })
const context = await browser.newContext({ viewport: { width, height: 720 }, reducedMotion: 'reduce' })
const overflowing = []
const errors = []

async function worker(list) {
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(String(e)))
  for (const path of list) {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('#skills-h', { timeout: 15_000 }).catch(() => errors.push(`no skills section: ${path}`))
    const { scrollW, clientW } = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    }))
    if (scrollW > clientW) overflowing.push(`${path} (${scrollW}px)`)
  }
}

const lanes = 4
await Promise.all(Array.from({ length: lanes }, (_, k) => worker(paths.filter((_, i) => i % lanes === k))))
await browser.close()

console.log(`${paths.length} occupation pages at ${width}px: ${overflowing.length} scroll sideways, ${errors.length} errors`)
for (const line of [...overflowing, ...new Set(errors)]) console.log(`  ${line}`)
process.exit(overflowing.length || errors.length ? 1 : 0)

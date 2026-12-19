// A short smoke test for browsers the main suite does not cover. Loads the home
// page, a long-title result, a global-outlook result and the method page at
// 320px and 390px, reports sideways scrolling, the heading size and page
// errors, then runs the search flow once.
//
//   npx playwright install firefox
//   ENGINE=firefox node scripts/qa/smoke.mjs [base URL]
//
// ENGINE is firefox or chromium. For WebKit on macOS, use webkit-check.swift.
import * as playwright from '@playwright/test'

const base = (process.argv[2] ?? 'https://career2032.netlify.app').replace(/\/$/, '')
const engine = process.env.ENGINE ?? 'firefox'
const pages = [
  '/',
  '/o/telecommunications-equipment-installers-and-repairers-except-line-installers/us',
  '/o/registered-nurses/au',
  '/methodology/',
]

const browser = await playwright[engine].launch()
console.log(engine, browser.version())
let failures = 0
for (const width of [320, 390]) {
  const context = await browser.newContext({ viewport: { width, height: 800 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  for (const path of pages) {
    await page.goto(base + path, { waitUntil: 'load', timeout: 30_000 })
    await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 20_000 })
    if (path.startsWith('/o/')) await page.locator('#evidence').waitFor({ timeout: 20_000 })
    const r = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      heading: getComputedStyle(document.querySelector('h1')).fontSize,
      sections: document.querySelectorAll('main section[id]').length,
    }))
    const ok = r.scrollW <= r.clientW
    if (!ok) failures++
    console.log(`  ${width}px ${path.slice(0, 44).padEnd(44)} ${ok ? 'fits' : 'SCROLLS SIDEWAYS'} | h1 ${r.heading} | sections ${r.sections}`)
  }
  if (width === 390) {
    await page.goto(base + '/', { waitUntil: 'load' })
    await page.getByRole('combobox', { name: 'Job title' }).fill('Registered Nurse')
    await page.getByRole('listbox', { name: 'Matching job titles' }).waitFor()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    const country = page.getByRole('combobox', { name: 'Country where you work' })
    await country.pressSequentially('Australia', { delay: 15 })
    await country.press('ArrowDown')
    await country.press('Enter')
    await page.getByRole('button', { name: 'See the outlook' }).click()
    const reached = await page.waitForURL(/\/o\/registered-nurses\/au$/, { timeout: 15_000 }).then(() => true, () => false)
    if (!reached) failures++
    console.log(`  search flow: ${reached ? 'reached /o/registered-nurses/au' : `ended at ${page.url()}`}`)
  }
  if (errors.length) failures++
  console.log(`  ${width}px page errors: ${errors.length ? errors.join(' | ') : 'none'}`)
  await context.close()
}
await browser.close()
process.exit(failures ? 1 : 0)

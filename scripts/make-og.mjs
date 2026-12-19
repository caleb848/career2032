// Renders scripts/og/og.html to public/og.png (1200x630), the image link
// previews show. Run after changing the template: node scripts/make-og.mjs
// Set PW_CHROMIUM_PATH to use a specific Chromium build.
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {})
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.goto(pathToFileURL(resolve(root, 'scripts/og/og.html')).href)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: resolve(root, 'public/og.png'), type: 'png' })
await browser.close()
console.log('public/og.png written')

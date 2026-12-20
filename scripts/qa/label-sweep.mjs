// Opens every occupation page in the three countries with national projection
// charts (Canada, the United States, the United Kingdom) and checks each outlook
// chart: no value label may touch the dashed all-occupations line or run outside
// the plot. It also counts the labels the line has to break around.
//
//   npm run build && npx vite preview --port 4174 --host 127.0.0.1
//   node scripts/qa/label-sweep.mjs [base URL] [width]
//
// The base URL defaults to the local preview; the width to 390 (a phone). Set
// PW_CHROMIUM_PATH to use a specific Chromium build.
import { readdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const base = (process.argv[2] ?? 'http://127.0.0.1:4174').replace(/\/$/, '')
const width = Number(process.argv[3] ?? 390)
const slugs = readdirSync(new URL('../../dist/o/', import.meta.url)).sort()
const paths = ['ca', 'us', 'gb'].flatMap((cc) => slugs.map((s) => `/o/${s}/${cc}`))

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined })
const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
const problems = []
const errors = []
let charts = 0
let labels = 0
let breaks = 0

async function worker(list) {
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(String(e)))
  for (const path of list) {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('#skills-h', { timeout: 15_000 }).catch(() => errors.push(`no skills section: ${path}`))
    const found = await page.evaluate(() => {
      const out = { charts: 0, labels: 0, breaks: 0, problems: [] }
      for (const figure of document.querySelectorAll('figure[role="group"]')) {
        out.charts++
        for (const row of figure.querySelectorAll('[data-plot-row]')) {
          const label = row.querySelector('[data-value-label]')
          if (!label) continue
          out.labels++
          if (row.querySelectorAll('[data-reference-line]').length > 1) out.breaks++
          const plot = row.getBoundingClientRect()
          const box = label.getBoundingClientRect()
          if (box.left < plot.left - 0.5 || box.right > plot.right + 0.5) out.problems.push(`${label.textContent} runs outside the plot`)
          // The line is 1.5px wide and breaks into two segments behind a label that has to sit on it;
          // keep at least 2px between every segment and the label.
          for (const line of row.querySelectorAll('[data-reference-line]')) {
            const edge = line.getBoundingClientRect()
            const across = box.left < edge.right + 2 && box.right > edge.left - 2
            const along = box.top < edge.bottom + 2 && box.bottom > edge.top - 2
            if (across && along) out.problems.push(`${label.textContent} touches the dashed line`)
          }
        }
      }
      return out
    })
    charts += found.charts
    labels += found.labels
    breaks += found.breaks
    for (const p of found.problems) problems.push(`${path}: ${p}`)
  }
}

const lanes = 4
await Promise.all(Array.from({ length: lanes }, (_, k) => worker(paths.filter((_, i) => i % lanes === k))))
await browser.close()

console.log(
  `${paths.length} pages at ${width}px: ${charts} outlook charts, ${labels} value labels (${breaks} with the line broken behind them), ${problems.length} problems, ${errors.length} errors`,
)
for (const line of [...problems, ...new Set(errors)]) console.log(`  ${line}`)
process.exit(problems.length || errors.length ? 1 : 0)

// Sharing and saving: copy link, LinkedIn, the PNG share card and the printable plan.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { openResult, pngSize } from './helpers.ts'

const PATH = '/o/registered-nurses/ca'
const SHARE_URL = 'https://career2032.netlify.app/o/registered-nurses/ca'

test('the share link carries only the occupation and the country', async ({ page }) => {
  await openResult(page, PATH)
  const linkedIn = page.getByRole('link', { name: /Share on LinkedIn/ }).filter({ visible: true }).first()
  await expect(linkedIn).toHaveAttribute('href', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SHARE_URL)}`)
  await expect(linkedIn).toHaveAttribute('target', '_blank')
  await expect(linkedIn).toHaveAttribute('rel', /noopener/)
})

test('copy link puts the clean URL on the clipboard', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only in Playwright')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await openResult(page, PATH)
  await page.getByRole('button', { name: 'Copy link' }).filter({ visible: true }).first().click()
  await expect(page.getByRole('status').filter({ hasText: 'Link copied.' }).first()).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(SHARE_URL)
})

for (const [slug, cc] of [
  ['registered-nurses', 'ca'],
  ['graphic-designers', 'gb'],
  ['software-developers', 'us'],
  ['civil-engineers', 'in'],
  ['legislators', 'ca'],
  ['farmworkers-and-laborers-crop-nursery-and-greenhouse', 'br'],
]) {
  test(`share image downloads as a 1200×1500 PNG: ${slug}/${cc}`, async ({ page }, info) => {
    await openResult(page, `/o/${slug}/${cc}`)
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download image' }).filter({ visible: true }).first().click(),
    ])
    expect(download.suggestedFilename()).toBe(`career2032-${slug}-${cc}.png`)
    const file = info.outputPath(`share-${slug}-${cc}.png`)
    await download.saveAs(file)
    expect(pngSize(readFileSync(file))).toEqual({ width: 1200, height: 1500 })
    await expect(page.getByRole('status').filter({ hasText: 'Image downloaded.' }).first()).toBeVisible()
  })
}

test('print the plan: only the plan is printed, with its source line', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __printed: string[] }).__printed = []
    window.print = () => (window as unknown as { __printed: string[] }).__printed.push(document.body.className)
  })
  await openResult(page, PATH)
  await page.getByRole('button', { name: 'Print or save the plan as PDF' }).click()
  const printed = await page.evaluate(() => (window as unknown as { __printed: string[] }).__printed)
  expect(printed).toHaveLength(1)
  expect(printed[0]).toContain('print-plan')

  // With the class applied, the print stylesheet keeps the plan and drops the rest.
  await page.evaluate(() => document.body.classList.add('print-plan'))
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('#plan')).toBeVisible()
  await expect(page.locator('#skills')).toBeHidden()
  await expect(page.locator('#outlook')).toBeHidden()
  await expect(page.locator('.print-only').first()).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await expect(page.locator('body')).not.toHaveClass(/print-plan/)
})

test('printing the whole page keeps every section and drops the controls', async ({ page }) => {
  await openResult(page, PATH)
  await page.emulateMedia({ media: 'print' })
  for (const id of ['outlook', 'tasks', 'skills', 'career', 'plan', 'evidence']) await expect(page.locator(`#${id}`)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download image' }).first()).toBeHidden()
})

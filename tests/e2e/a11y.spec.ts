// Automated accessibility checks (axe, WCAG 2.2 A and AA) on every page type,
// with collapsed content opened, plus keyboard essentials.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { openResult } from './helpers.ts'

async function axe(page: Page) {
  // Open every disclosure so hidden content is checked too, and let entrance
  // animations finish so colours are measured at full opacity.
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(' | ')}`)
  expect(summary, summary.join('\n')).toEqual([])
}

const RESULT_PAGES = [
  '/o/registered-nurses/ca',
  '/o/graphic-designers/gb',
  '/o/software-developers/us',
  '/o/civil-engineers/in',
  '/o/legislators/ca',
  '/o/project-management-specialists/ca',
]

for (const path of RESULT_PAGES) {
  test(`axe: result ${path}`, async ({ page }) => {
    await openResult(page, path)
    await axe(page)
  })
}

for (const path of ['/', '/methodology', '/sources', '/this/does/not/exist', '/o/registered-nurses/zz', '/o/not-a-real-job/ca']) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await axe(page)
  })
}

test('axe: compare', async ({ page }) => {
  await page.goto('/compare?a=registered-nurses.ca&b=marketing-managers.gb')
  await expect(page.getByRole('region', { name: 'Comparison' })).toBeVisible()
  await axe(page)
})

test('axe: home with the occupation picker and an open suggestion list', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Job title' }).fill('Senior Project Manager')
  const country = page.getByRole('combobox', { name: 'Country where you work' })
  await country.pressSequentially('Canada', { delay: 10 })
  await country.press('ArrowDown')
  await country.press('Enter')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await expect(page.locator('#picker-heading')).toBeVisible()
  await axe(page)
  await page.getByRole('combobox', { name: 'Job title' }).fill('Graphic')
  await expect(page.getByRole('listbox', { name: 'Matching job titles' })).toBeVisible()
  await axe(page)
})

test('axe: home with form errors showing', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await expect(page.getByText('Enter a job title.')).toBeVisible()
  await axe(page)
})

test('the skip link is the first stop and moves focus to the content', async ({ page }) => {
  await page.goto('/methodology')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  const box = await skip.boundingBox()
  expect(box && box.y >= 0 && box.height > 10, 'skip link visible when focused').toBeTruthy()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#main$/)
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => !!document.activeElement?.closest('main')), 'next Tab lands inside the main content').toBe(true)
})

test('a result page puts focus on its heading, inside the content', async ({ page }) => {
  await page.goto('/o/registered-nurses/ca')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('focus is always visible on interactive elements', async ({ page }) => {
  await openResult(page, '/o/registered-nurses/ca')
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  const misses: string[] = []
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab')
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      const s = getComputedStyle(el)
      const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'
      return { ring, label: `${el.tagName.toLowerCase()} “${(el.textContent ?? '').trim().slice(0, 40)}”` }
    })
    if (info && !info.ring) misses.push(info.label)
  }
  expect(misses, `no visible focus on: ${misses.join(', ')}`).toEqual([])
})

test('section navigation links move to their sections', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'the chip row is checked on desktop widths too')
  await openResult(page, '/o/registered-nurses/ca')
  const nav = page.getByRole('navigation', { name: 'Sections' }).filter({ visible: true })
  await nav.getByRole('link', { name: /Skills/ }).click()
  await expect(page).toHaveURL(/#skills$/)
  await expect(page.locator('#skills-h')).toBeInViewport()
})

// WCAG 1.4.10 Reflow: at 320 CSS pixels wide nothing needs sideways scrolling.
// Measured in a plain desktop window, where a narrow page cannot be rescued by
// mobile zoom-to-fit; 360px is the most common Android width.
for (const width of [320, 360]) {
  test(`reflow: no sideways scrolling at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'measured once, in a desktop window')
    await page.setViewportSize({ width, height: 720 })
    for (const path of [
      '/',
      '/o/registered-nurses/au',
      '/o/project-management-specialists/ca',
      // the longest unbreakable words among the 923 titles
      '/o/telecommunications-equipment-installers-and-repairers-except-line-installers/us',
      '/o/computer-systems-engineers-architects/de',
      '/o/communications-teachers-postsecondary/gb',
      '/o/telecommunications-equipment-installers-and-repairers-except-line-installers/zz',
      '/compare?a=registered-nurses.ca&b=marketing-managers.gb',
      '/methodology',
      '/sources',
      '/this/does/not/exist',
    ]) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const { scrollW, vw } = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        vw: document.documentElement.clientWidth,
      }))
      expect(scrollW, `${path} is ${scrollW}px wide in a ${vw}px window`).toBeLessThanOrEqual(vw)
    }
    // Only titles with a long word shrink: an ordinary one keeps its full size.
    await page.goto('/o/registered-nurses/au')
    await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-size', '40px')
  })
}

test('reduced motion: nothing is left invisible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openResult(page, '/o/registered-nurses/ca')
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll('.reveal')].filter((el) => parseFloat(getComputedStyle(el).opacity) < 1).length,
  )
  expect(hidden).toBe(0)
})

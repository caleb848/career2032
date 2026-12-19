// Invalid and partial URLs, the 404 page, compare mode and the document pages.
import { expect, test } from '@playwright/test'
import { expectNoBrokenText, expectNoHorizontalOverflow, openResult } from './helpers.ts'

test('an unknown occupation slug says so and offers a way back', async ({ page }) => {
  await page.goto('/o/not-a-real-job/ca')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/We couldn.t find that occupation/)
  await expect(page.getByRole('link', { name: 'Back to the start' })).toBeVisible()
})

test('an unknown country code asks for the country instead of guessing', async ({ page }) => {
  await page.goto('/o/registered-nurses/zz')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Registered Nurses')
  await expect(page.getByText('“ZZ” is not a country code Career2032 recognises.', { exact: false })).toBeVisible()
  const country = page.getByRole('combobox', { name: 'Country where you work' })
  await country.pressSequentially('Kenya', { delay: 15 })
  await country.press('ArrowDown')
  await country.press('Enter')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await expect(page).toHaveURL(/\/o\/registered-nurses\/ke$/)
  await expect(page.locator('#evidence')).toBeVisible()
})

test('a result URL without a country asks for one', async ({ page }) => {
  await page.goto('/o/registered-nurses/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Registered Nurses')
  await expect(page.getByText('Choose the country where you work to see this occupation’s outlook.')).toBeVisible()
})

test('an upper-case country code still works', async ({ page }) => {
  await openResult(page, '/o/registered-nurses/CA')
  await expect(page.locator('header').getByText('Canada', { exact: true })).toBeVisible()
})

test('an unknown path shows the 404 page', async ({ page }) => {
  await page.goto('/this/does/not/exist')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/This page doesn.t exist/)
})

test('query strings beyond the compare pair are ignored', async ({ page }) => {
  await openResult(page, '/o/registered-nurses/ca?utm_source=x&email=someone')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Registered Nurses')
})

test('compare: two outlooks side by side', async ({ page }) => {
  await page.goto('/compare?a=registered-nurses.ca&b=registered-nurses.au')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Compare')
  const table = page.getByRole('region', { name: 'Comparison' })
  await expect(table).toBeVisible()
  await expect(table).toContainText('Canada')
  await expect(table).toContainText('Australia')
  await expect(page.getByRole('button', { name: 'Change Registered Nurses in Canada' })).toBeVisible()
  await expectNoBrokenText(page)
  await expectNoHorizontalOverflow(page)
})

test('compare: a malformed side is treated as empty, an unknown one is flagged', async ({ page }) => {
  await page.goto('/compare?a=registered-nurses.ca&b=garbage')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Compare')
  await expect(page.getByRole('heading', { name: 'Second occupation' })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.goto('/compare?a=registered-nurses.ca&b=not-a-real-job.ca')
  await expect(page.getByRole('alert')).toContainText('not a recognised occupation and country')
})

for (const [path, heading] of [
  ['/methodology', 'How Career2032 works'],
  ['/sources', 'Data sources and licences'],
] as const) {
  test(`${path} renders the document`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(heading)
    expect(await page.locator('main h2').count()).toBeGreaterThan(4)
    expect(await page.locator('main table').count()).toBeGreaterThan(0)
    // Markdown must be rendered, not shown raw.
    const text = await page.locator('main').innerText()
    expect(text).not.toMatch(/^#{1,4} /m)
    expect(text).not.toContain('](http')
    expect(text).not.toContain('**')
    // An asterisk inside a word (O*NET) is text, not emphasis.
    expect(text).toContain('O*NET')
    expect(await page.locator('main em').filter({ hasText: /NET/ }).count()).toBe(0)
    await expectNoBrokenText(page)
    await expectNoHorizontalOverflow(page)
  })
}

test('the sitemap lists addresses that are served directly, without a redirect', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'checked once')
  const xml = await (await page.request.get('/sitemap.xml')).text()
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
  expect(paths.length).toBeGreaterThan(900)
  for (const path of [...paths.slice(0, 6), paths[Math.floor(paths.length / 2)], paths[paths.length - 1]]) {
    const res = await page.request.get(path, { maxRedirects: 0 })
    expect(res.status(), path).toBe(200)
  }
})

// Privacy: no third-party requests, no cookies, nothing typed is stored or put
// in a URL. On a deployed site, the security headers are checked too.
import { expect, test } from '@playwright/test'
import { openResult, watchThirdParty } from './helpers.ts'

test('a full visit makes no third-party requests and sets no cookies', async ({ page, context, baseURL }) => {
  const outside = watchThirdParty(page, baseURL!)
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Job title' }).fill('Media Buyer')
  const country = page.getByRole('combobox', { name: 'Country where you work' })
  await country.pressSequentially('Germany', { delay: 10 })
  await country.press('ArrowDown')
  await country.press('Enter')
  await page.getByRole('button', { name: 'See the outlook' }).click()
  await page.locator('#picker-heading').waitFor()
  await page.getByRole('group').getByRole('button').first().click()
  await expect(page.locator('#evidence')).toBeVisible()

  // The URL carries only the occupation and the country.
  const url = new URL(page.url())
  expect(url.pathname).toMatch(/^\/o\/[a-z0-9-]+\/de$/)
  expect(url.search).toBe('')
  expect(url.hash).toBe('')

  await page.goto('/compare?a=registered-nurses.ca&b=registered-nurses.au')
  await expect(page.getByRole('region', { name: 'Comparison' })).toBeVisible()
  await page.goto('/methodology')
  await page.goto('/sources')

  expect(outside.map((r) => r.url())).toEqual([])
  expect(await context.cookies()).toEqual([])
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))
  expect(stored).not.toContain('Media Buyer')
})

test('the result page works with JavaScript-fetched data only from its own origin', async ({ page, baseURL }) => {
  const outside = watchThirdParty(page, baseURL!)
  await openResult(page, '/o/graphic-designers/gb')
  await page.getByRole('button', { name: 'Download image' }).filter({ visible: true }).first().click()
  await expect(page.getByRole('status').filter({ hasText: 'Image downloaded.' }).first()).toBeVisible()
  expect(outside.map((r) => r.url())).toEqual([])
})

test('deployed site sends security headers', async ({ request }) => {
  test.skip(!process.env.E2E_BASE_URL, 'headers come from netlify.toml and exist only on the deployed site')
  for (const path of ['/', '/o/registered-nurses/ca', '/data/meta.json']) {
    const res = await request.get(path)
    expect(res.status(), path).toBe(200)
    const h = res.headers()
    expect(h['content-security-policy'], path).toContain("default-src 'self'")
    expect(h['x-content-type-options']).toBe('nosniff')
    expect(h['referrer-policy']).toBeTruthy()
  }
  const missing = await request.get('/this/does/not/exist')
  expect(missing.status()).toBe(404)
})

test('prerendered occupation pages carry their own title and description', async ({ request }) => {
  const res = await request.get('/o/registered-nurses/')
  expect(res.status()).toBe(200)
  const html = await res.text()
  expect(html).toContain('<title>Registered Nurses: how the work may change by 2032 · Career2032</title>')
  expect(html).toMatch(/<meta name="description" content="Registered Nurses: how the work may change/)
  const country = await request.get('/o/registered-nurses/ca')
  expect(country.status()).toBe(200)
  if (process.env.E2E_BASE_URL) expect(await country.text()).toContain('<title>Registered Nurses: how the work may change by 2032')
})

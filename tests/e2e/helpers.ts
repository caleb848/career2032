import { expect, type Page, type Request } from '@playwright/test'

export const FOOTER_LINE = 'An independent open-source career intelligence project built by Caleb.'
export const SECTION_IDS = ['outlook', 'tasks', 'skills', 'career', 'plan', 'evidence'] as const

/** Waits until a result page has rendered its report. */
export async function openResult(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator('#evidence')).toBeVisible()
}

/** No element may push the page wider than the viewport. */
export async function expectNoHorizontalOverflow(page: Page) {
  const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }))
  expect(scroll, 'page is wider than the viewport').toBeLessThanOrEqual(inner + 1)
}

/** Text that should never reach a reader. */
export async function expectNoBrokenText(page: Page) {
  const text = await page.locator('body').innerText()
  for (const bad of ['undefined', 'NaN', '[object Object]', 'null%', 'Infinity']) {
    expect(text, `page text contains “${bad}”`).not.toContain(bad)
  }
  expect(text).not.toMatch(/\{\{|\}\}/)
}

/** Records every request that leaves the site's own origin. */
export function watchThirdParty(page: Page, baseURL: string): Request[] {
  const own = new URL(baseURL).origin
  const seen: Request[] = []
  page.on('request', (req) => {
    const url = req.url()
    if (url.startsWith('data:') || url.startsWith('blob:')) return
    if (new URL(url).origin !== own) seen.push(req)
  })
  return seen
}

/** Reads width and height from a PNG file's IHDR chunk. */
export function pngSize(buf: Buffer): { width: number; height: number } {
  const sig = buf.subarray(0, 8).toString('hex')
  if (sig !== '89504e470d0a1a0a') throw new Error('not a PNG file')
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

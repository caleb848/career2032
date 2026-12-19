// 38 occupations across sectors and 16 countries, including the six cases named
// in the brief. Every page must render all six sections, 5–8 skills, a
// three-phase plan, the right evidence tier and no broken text.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { expectNoBrokenText, expectNoHorizontalOverflow, FOOTER_LINE, openResult, SECTION_IDS } from './helpers.ts'

const occupations: { s: string; t: string }[] = JSON.parse(readFileSync('public/data/occupations.json', 'utf8')).occupations
const titleOf = (slug: string) => {
  const o = occupations.find((x) => x.s === slug)
  if (!o) throw new Error(`no occupation with slug ${slug}`)
  return o.t
}

type Basis = 'national' | 'global'
const CASES: [slug: string, cc: string, basis: Basis][] = [
  // The six cases named in the brief.
  ['project-management-specialists', 'ca', 'national'],
  ['marketing-managers', 'ca', 'national'],
  ['software-developers', 'us', 'national'],
  ['graphic-designers', 'gb', 'national'],
  ['civil-engineers', 'in', 'global'],
  ['registered-nurses', 'au', 'global'],
  // A spread of sectors and countries.
  ['art-directors', 'ca', 'national'],
  ['search-marketing-strategists', 'us', 'national'],
  ['lawyers', 'gb', 'national'],
  ['paralegals-and-legal-assistants', 'us', 'national'],
  ['physical-therapists', 'ca', 'national'],
  ['heavy-and-tractor-trailer-truck-drivers', 'us', 'national'],
  ['cooks-restaurant', 'gb', 'national'],
  ['retail-salespersons', 'de', 'global'],
  ['customer-service-representatives', 'ph', 'global'],
  ['data-scientists', 'sg', 'global'],
  ['pharmacists', 'ca', 'national'],
  ['plumbers-pipefitters-and-steamfitters', 'gb', 'national'],
  ['farmworkers-and-laborers-crop-nursery-and-greenhouse', 'br', 'global'],
  ['web-developers', 'in', 'global'],
  ['medical-records-specialists', 'us', 'national'],
  ['legislators', 'ca', 'global'],
  ['financial-managers', 'jp', 'global'],
  ['human-resources-managers', 'za', 'global'],
  ['police-and-sheriff-s-patrol-officers', 'us', 'national'],
  ['childcare-workers', 'ca', 'national'],
  ['mechanical-engineers', 'de', 'global'],
  ['bus-drivers-transit-and-intercity', 'fr', 'global'],
  ['elementary-school-teachers-except-special-education', 'ng', 'global'],
  ['construction-managers', 'ca', 'national'],
  ['accountants-and-auditors', 'gb', 'national'],
  ['electricians', 'au', 'global'],
  ['advertising-sales-agents', 'us', 'national'],
  ['chief-executives', 'mx', 'global'],
  ['janitors-and-cleaners-except-maids-and-housekeeping-cleaners', 'gb', 'national'],
  ['hairdressers-hairstylists-and-cosmetologists', 'ke', 'global'],
  ['purchasing-agents-except-wholesale-retail-and-farm-products', 'ca', 'national'],
  ['secondary-school-teachers-except-special-and-career-technical-education', 'nz', 'global'],
]

for (const [slug, cc, basis] of CASES) {
  test(`${slug} in ${cc.toUpperCase()}`, async ({ page }) => {
    await openResult(page, `/o/${slug}/${cc}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(titleOf(slug))
    await expect(page).toHaveTitle(new RegExp(`^${titleOf(slug).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))

    for (const id of SECTION_IDS) await expect(page.locator(`section#${id}`), `section ${id}`).toHaveCount(1)

    const skills = await page.locator('#skills ol > li').count()
    expect(skills).toBeGreaterThanOrEqual(5)
    expect(skills).toBeLessThanOrEqual(8)

    const phases = page.locator('#plan ol > li')
    await expect(phases).toHaveCount(3)
    await expect(phases.nth(0)).toContainText('Days 1–30')
    await expect(phases.nth(1)).toContainText('Days 31–60')
    await expect(phases.nth(2)).toContainText('Days 61–90')
    for (let i = 0; i < 3; i++) expect(await phases.nth(i).locator('ul > li').count()).toBeGreaterThanOrEqual(2)

    const tier =
      basis === 'global' ? 'Global occupational outlook' : cc === 'gb' ? 'National projection for its occupational group' : 'National occupation projection'
    await expect(page.locator('header').getByText(tier, { exact: true })).toBeVisible()
    if (cc === 'gb') await expect(page.locator('#outlook')).toContainText(/occupational group|Mixed evidence/)
    if (cc === 'us') await expect(page.locator('#outlook')).toContainText('Bureau of Labor Statistics')

    // No job-loss probability anywhere: no "% chance", no "risk of losing".
    const text = await page.locator('main').innerText()
    expect(text).not.toMatch(/\d+\s?% (chance|probability|likely to (lose|be replaced))/i)
    expect(text).not.toMatch(/probability (of|that) (you|your)/i)

    await expect(page.locator('footer')).toContainText(FOOTER_LINE)
    await expectNoBrokenText(page)
    await expectNoHorizontalOverflow(page)
  })
}

test('countries differ only where national evidence exists', async ({ page }) => {
  // India and Australia have no national occupation data in Career2032, so the
  // outlook, tasks and skills must match, apart from the country's name.
  const read = async (cc: string, name: string) => {
    await openResult(page, `/o/graphic-designers/${cc}`)
    const head = page.locator('#outlook .measure').first().locator('> p')
    return {
      label: await head.nth(0).innerText(),
      note: (await head.nth(1).innerText()).replaceAll(name, 'COUNTRY'),
      tasks: await page.locator('#tasks').innerText(),
      skills: await page.locator('#skills ol > li h3').allInnerTexts(),
    }
  }
  const india = await read('in', 'India')
  const australia = await read('au', 'Australia')
  expect(india).toEqual(australia)

  const us = await read('us', 'United States')
  expect(us.note).toContain('Bureau of Labor Statistics')
  expect(india.note).not.toContain('Bureau of Labor Statistics')
  expect(us.tasks).toBe(india.tasks)
})

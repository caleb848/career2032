// Dataset coverage summary: what the engine actually produces for every
// occupation in a sample of countries. `npm run coverage` writes it to
// data/provenance/coverage.json; `npm test` checks the committed file still
// matches the data, so the figures quoted in METHODOLOGY.md cannot drift.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { meta, occ, report, summaries } from './data'

type Tally = Record<string, number>
const tally = (o: Tally, k: string) => {
  o[k] = (o[k] ?? 0) + 1
}
const sorted = (o: Tally): Tally => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)))

function summarise() {
  const countries: Record<string, unknown> = {}
  for (const cc of ['US', 'CA', 'GB', 'IN', 'AU', 'DE', 'BR']) {
    const direction: Tally = {}
    const basis: Tally = {}
    const confidence: Tally = {}
    let skillsMin = Infinity
    let skillsMax = 0
    for (const s of summaries) {
      const r = report(s.c, cc)
      tally(direction, r.headline.direction)
      tally(basis, r.headline.basis)
      if (r.national && 'confidence' in r.national) tally(confidence, String(r.national.confidence))
      skillsMin = Math.min(skillsMin, r.skills.picks.length)
      skillsMax = Math.max(skillsMax, r.skills.picks.length)
    }
    countries[cc] = { direction: sorted(direction), basis: sorted(basis), confidence: sorted(confidence), skillsMin, skillsMax }
  }
  const exposure: Tally = {}
  const exposureLink: Tally = {}
  const caMethod: Tally = {}
  const gbMethod: Tally = {}
  const transformation: Tally = {}
  let tasks = 0
  let related = 0
  let plausible = 0
  let wefLinked = 0
  for (const s of summaries) {
    const o = occ(s.c)
    tally(exposure, o.exposure ? o.exposure.gradient : 'not linked')
    tally(exposureLink, o.exposure ? o.exposure.via : 'not linked')
    tally(caMethod, o.national.CA?.method ?? 'not linked')
    tally(gbMethod, o.national.GB?.method ?? 'not linked')
    const r = report(s.c, 'US')
    tally(transformation, r.transformation.kind)
    tasks += r.tasks.total
    related += r.related.length
    plausible += r.related.filter((v) => v.plausible).length
    if (r.global.roles.length) wefLinked++
  }
  return {
    dataset: meta.version,
    occupations: summaries.length,
    countries,
    links: { exposure: sorted(exposureLink), canada: sorted(caMethod), unitedKingdom: sorted(gbMethod) },
    exposure: sorted(exposure),
    transformation: sorted(transformation),
    taskStatements: tasks,
    relatedShown: { total: related, plausiblePathways: plausible },
    wefLinkedOccupations: wefLinked,
  }
}

it('the committed coverage summary matches the dataset', () => {
  const file = resolve(import.meta.dirname, '../../data/provenance/coverage.json')
  const now = summarise()
  if (process.env.WRITE_COVERAGE === '1' || !existsSync(file)) {
    writeFileSync(file, JSON.stringify(now, null, 2) + '\n')
  }
  expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(now)
})

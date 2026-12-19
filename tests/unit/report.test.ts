import { describe, expect, it } from 'vitest'
import { COUNTRIES, countryByCode } from '../../src/engine/countries'
import { bandFromPct, concordanceScope, consensus } from '../../src/engine/outlook'
import type { Report } from '../../src/engine/report'
import { inScope } from '../../src/engine/skills'
import { CURATED } from '../../src/lib/curated'
import { nationalLine, wefLine } from '../../src/lib/shareCard'
import { meta, occ, report, summaries } from './data'

/** Every user-visible string in a report, excluding the raw occupation record. */
function strings(r: Report): string[] {
  const out: string[] = []
  const walk = (v: unknown) => {
    if (typeof v === 'string') out.push(v)
    else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  const { occ: _occ, ...rest } = r
  walk(rest)
  return out
}

const BAD = /\bundefined\b|\bNaN\b|\[object Object\]|\{(skill|tech|autoTask|augTask|humanTask|related|service|occupation)\d?\}/

function checkReport(r: Report) {
  const text = strings(r)
  const bad = text.filter((s) => BAD.test(s))
  expect(bad, `${r.occ.code} ${r.country.code}`).toEqual([])
  // Section B: every O*NET task is grouped exactly once.
  const grouped = r.tasks.groups.automation.length + r.tasks.groups.augmentation.length + r.tasks.groups.human.length
  expect(grouped).toBe(r.occ.tasks.length)
  // Section C: five to eight prioritised skills.
  expect(r.skills.picks.length).toBeGreaterThanOrEqual(5)
  expect(r.skills.picks.length).toBeLessThanOrEqual(8)
  for (const p of r.skills.picks) expect(p.resources.length, `${r.occ.code} ${p.def.id}`).toBeGreaterThan(0)
  // Section E: three phases, each with at least three actions.
  expect(r.plan.phases.map((p) => p.id)).toEqual(['learn', 'practise', 'demonstrate'])
  for (const p of r.plan.phases) expect(p.actions.length, `${r.occ.code} ${p.id}`).toBeGreaterThanOrEqual(3)
  // Section F: unique evidence items; anything that is not Career2032's own
  // analysis names its source.
  const ids = r.evidence.map((e) => e.id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const e of r.evidence) if (e.kind !== 'analysis') expect(e.source, e.id).not.toBeNull()
  // The coverage table always states the national projection status.
  expect(r.coverage[0].dimension).toBe('National employment projection')
}

describe('reports for every occupation', () => {
  it.each(['US', 'CA', 'GB', 'IN', 'AU'])('build cleanly for all 923 occupations in %s', (cc) => {
    for (const s of summaries) checkReport(report(s.c, cc))
  })
})

describe('the six cases named in the brief', () => {
  it('Senior Project Manager (Project Management Specialists) in Canada', () => {
    const r = report('13-1082.00', 'CA')
    expect(r.national?.country).toBe('CA')
    if (r.national?.country !== 'CA') return
    // One alternate title ('technical project manager') matches a NOC example
    // title. That is below the title-evidence floor of 3, so the official
    // concordance sets the link and it is flagged as low confidence.
    expect(occ('13-1082.00').national.CA?.titleWeight).toBeLessThan(3)
    expect(r.national.method).toBe('concordance')
    expect(r.national.confidence).toBe('low')
    expect(r.coverage[0].status).toBe('partial')
    expect(r.headline.basis).toBe('national')
    // All four linked unit groups grow, so the reading they all support is modest
    // growth. The headline, the evidence and the share card give the same range.
    expect(r.headline.label).toBe('Modest growth projected')
    expect(r.headline.note).toContain('between +3% and +20.1% over ten years')
    const ev = r.evidence.find((e) => e.id === 'ca-projection')!
    for (const noc of ['20012', '70010', '51120', '52121']) expect(ev.claim).toContain(`NOC ${noc}`)
    expect(nationalLine(r, meta)).toBe('Canada, COPS 2026–2035: linked unit groups range from +3% to +20.1% by 2035 (linked with low confidence)')
  })

  it('a low-confidence UK reading gives the share card the same range as the headline', () => {
    // Marketing Managers' titles spread over three UK sub-major groups.
    const r = report('11-2021.00', 'GB')
    if (r.national?.country !== 'GB') throw new Error('no GB outlook')
    expect(r.national.confidence).toBe('low')
    expect(r.headline.note).toContain('between +4.6% and +12.2% over ten years')
    expect(nationalLine(r, meta)).toBe('UK Skills Imperative 2035: linked occupational groups range from +4.6% to +12.2%, 2025 to 2035 (linked with low confidence)')
    // A medium-confidence reading still names its group.
    expect(nationalLine(report('27-1024.00', 'GB'), meta)).toContain('occupational group 21')
  })

  it('Marketing Manager in Canada links to NOC 10022', () => {
    const r = report('11-2021.00', 'CA')
    if (r.national?.country !== 'CA') throw new Error('no CA outlook')
    expect(r.national.primary?.noc).toBe('10022')
    expect(r.national.primary?.growthPct).toBe(6)
    expect(r.national.direction).toBe(bandFromPct(6))
    // Growth that is slower than the all-occupations average says so.
    expect(r.headline.note).toContain('+6% over ten years, is below the +8.3% projected for all occupations')
  })

  it('a Canadian unit group without a COPS projection never reads as a national projection', () => {
    // Legislators link to NOC 00010, for which COPS publishes no employment projection.
    const r = report('11-1031.00', 'CA')
    if (r.national?.country !== 'CA') throw new Error('no CA outlook')
    expect(r.national.primary?.noc).toBe('00010')
    expect(r.national.primary?.growthPct).toBeNull()
    expect(r.headline.basis).not.toBe('national')
    expect(r.headline.note).toContain('publishes no employment projection for that unit group')
    for (const e of r.evidence) expect(e.claim).not.toMatch(/COPS projects employment (growth|change) of/)
  })

  it('Software Engineer (Software Developers) in the US uses the BLS category', () => {
    const r = report('15-1252.00', 'US')
    if (r.national?.country !== 'US') throw new Error('no US outlook')
    expect(r.national.growth).toBe('much_faster')
    expect(r.headline.direction).toBe('growth')
    expect(r.forecastPeriods).toContain('US projections 2025–2035')
  })

  it('Graphic Designer in the UK uses the SOC 2020 sub-major group and the WEF decline signal', () => {
    const r = report('27-1024.00', 'GB')
    if (r.national?.country !== 'GB') throw new Error('no GB outlook')
    expect(r.national.group.code).toBe('21')
    expect(r.headline.note).toContain("The occupational group's projected change")
    // UK projections are for sub-major groups, so the headline names the group…
    expect(r.headline.label).toBe('Growth projected for its occupational group')
    expect(r.headline.note).toContain('sub-major group 21')
    // …and the WEF's opposite signal for the role itself is not hidden.
    expect(r.headline.note).toContain(
      'points the other way for “Graphic designers”, which it lists among the 15 job roles with the largest expected net job decline in absolute numbers (Figure 2.3, p.26)',
    )
    expect(r.global.roles[0]).toMatchObject({ role: 'Graphic designers', match: 'direct' })
    expect(r.global.direction).toBe('decline')
    expect(r.evidence.some((e) => e.id === 'wef-largest_decline-Graphic designers')).toBe(true)
  })

  it('Structural Engineer (Civil Engineers) in India is a global outlook with a WEF economy profile link', () => {
    const r = report('17-2051.00', 'IN')
    expect(r.national).toBeNull()
    expect(r.tier).toBe('global')
    expect(r.headline.basis).toBe('none')
    expect(r.coverage[0].status).toBe('unavailable')
    expect(r.evidence.some((e) => e.id === 'wef-economy-profile')).toBe(true)
  })

  it('Registered Nurse in Australia is a global outlook from the WEF survey, with the JSA note', () => {
    const r = report('29-1141.00', 'AU')
    expect(r.national).toBeNull()
    expect(r.headline.basis).toBe('global-survey')
    expect(r.headline.direction).toBe('growth')
    expect(r.headline.note).toContain('not a forecast for Australia')
    expect(r.coverage[0].detail).toMatch(/Jobs and Skills Australia/)
  })
})

describe('country results differ only where evidence differs', () => {
  const plain = COUNTRIES.filter((c) => !c.national && !c.wefProfile && !c.note && !c.services)
  const profiled = COUNTRIES.filter((c) => !c.national && c.wefProfile && !c.note && !c.services)

  const neutral = (r: Report) =>
    JSON.stringify({ ...r, occ: null, country: null }).replaceAll(r.country.name, '<country>')

  it('is identical for two countries with no national data and no WEF profile', () => {
    expect(plain.length).toBeGreaterThan(100)
    const [a, b] = [plain[0], plain[plain.length - 1]]
    for (const code of ['29-1141.00', '15-1252.00', '47-2111.00', '41-2011.00']) {
      expect(neutral(report(code, a.code))).toBe(neutral(report(code, b.code)))
    }
  })

  it('differs only in the economy-profile link between two WEF-profile countries', () => {
    expect(profiled.length).toBeGreaterThan(20)
    const [a, b] = [profiled[0], profiled[1]]
    const strip = (r: Report) => ({
      ...r,
      evidence: r.evidence.filter((e) => e.id !== 'wef-economy-profile'),
      coverage: r.coverage.filter((c) => c.dimension !== 'Economy-wide context (WEF profile)'),
    })
    expect(neutral(strip(report('29-1141.00', a.code)))).toBe(neutral(strip(report('29-1141.00', b.code))))
  })

  it('never shows a national projection for a country without national data', () => {
    for (const c of [...plain.slice(0, 20), ...profiled]) {
      expect(report('13-2011.00', c.code).national).toBeNull()
    }
  })
})

describe('outlook rules', () => {
  it('bands a ten-year change on the shared scale', () => {
    expect(bandFromPct(5)).toBe('growth')
    expect(bandFromPct(4.9)).toBe('modest')
    expect(bandFromPct(1)).toBe('modest')
    expect(bandFromPct(0.9)).toBe('flat')
    expect(bandFromPct(-0.9)).toBe('flat')
    expect(bandFromPct(-1)).toBe('decline')
  })

  it('lets partial WEF overlaps inform but not set the direction', () => {
    const web = report('15-1254.00', 'IN')
    expect(web.global.roles.map((r) => [r.role, r.match])).toEqual(
      expect.arrayContaining([
        ['Web developers', 'direct'],
        ['Full stack engineers', 'partial'],
      ]),
    )
    expect(web.global.direction).toBe('decline')
    const sw = report('15-1252.00', 'IN')
    expect(sw.global.roles.every((r) => r.match === 'partial')).toBe(true)
    expect(sw.global.direction).toBe('unknown')
    expect(sw.headline.note).toContain('overlap partly')
  })

  it('handles the occupations with no ILO exposure link', () => {
    for (const code of ['53-7011.00', '35-9011.00', '41-2021.00']) {
      const r = report(code, 'GB')
      expect(r.exposure).toBeNull()
      expect(r.coverage.find((c) => c.dimension.startsWith('Generative-AI'))?.status).toBe('unavailable')
    }
  })

  it('links each occupation to the ISCO-08 unit group the crosswalk names for it', () => {
    // The ESCO–O*NET crosswalk maps these occupations to a unit group directly;
    // a count of ESCO occupation rows would pick 2352 and 1212 instead.
    expect(occ('25-2021.00').exposure).toMatchObject({ isco: '2341', via: 'group' })
    expect(occ('41-9041.00').exposure).toMatchObject({ isco: '5244', via: 'group' })
    const vias = summaries.map((s) => occ(s.c).exposure?.via).filter(Boolean)
    expect(vias.filter((v) => v === 'group').length).toBeGreaterThan(0.9 * vias.length)
  })

  it('matches bracketed O*NET titles by their parts', () => {
    // 'Pharmacy Technician (Pharm Tech)' meets the NOC and ONS title 'pharmacy technician'.
    const ca = occ('29-2052.00').national.CA
    expect(ca?.method).toBe('title')
    expect(ca?.candidates[0].noc).toBe('32124')
    expect(ca?.candidates[0].matchedTitles).toContain('pharmacy technician')
    expect(occ('29-2052.00').national.GB?.group).toBe('32')
  })

  it('lets thin UK title evidence give way to the ISCO route', () => {
    // Midwives match one alternate title in the ONS index (coded to 61, caring
    // services); below the floor, the ISCO route links them to health professionals.
    const gb = occ('29-9099.01').national.GB
    expect(gb?.titleWeight).toBeLessThan(3)
    expect(gb?.method).toBe('isco')
    expect(gb?.group).toBe('22')
    const r = report('29-9099.01', 'GB')
    expect(r.evidence.find((e) => e.id === 'gb-mapping')?.claim).toContain('Too few')
  })

  it('puts the WEF signal on the share card only for direct or member matches, without figures', () => {
    let lines = 0
    for (const s of summaries) {
      const r = report(s.c, 'GB')
      const line = wefLine(r)
      const firm = r.global.roles.some((x) => x.match !== 'partial' && x.lists.length > 0)
      expect(line !== null, s.c).toBe(firm)
      if (!line) continue
      lines++
      expect(line).toMatch(/^“.+”: (among the roles employers expect to (grow|decline) most|on both the expected-growth and expected-decline lists), 2027–2032 \(WEF report, pp?\. \d+(, \d+)*\)$/)
      expect(line).not.toMatch(/%/)
    }
    expect(lines).toBeGreaterThan(50)
  })

  it('reads growth as modest growth when every linked group grows, and as mixed only when they differ in direction', () => {
    expect(consensus(['growth', 'modest', 'growth'])).toBe('modest')
    expect(consensus(['growth', 'growth'])).toBe('growth')
    expect(consensus(['growth', 'decline'])).toBe('mixed')
    expect(consensus(['modest', 'flat'])).toBe('mixed')
    expect(consensus(['decline', 'flat'])).toBe('mixed')
    expect(consensus([null, 'decline'])).toBe('decline')
    expect(consensus([null])).toBe('unknown')
  })

  it('states the range of the linked groups when the link is uncertain', () => {
    // Canadian electricians: three title-linked unit groups, all growing.
    const el = report('47-2111.00', 'CA')
    if (el.national?.country !== 'CA') throw new Error('no CA outlook')
    expect(el.national.confidence).toBe('low')
    expect(el.headline.label).toBe('Modest growth projected')
    expect(el.headline.note).toContain('All the linked unit groups are projected to grow, by between +3.3% and +24.9% over ten years.')
    // Canadian cashiers: linked groups decline and change little, so the evidence stays mixed.
    const ca = report('41-2011.00', 'CA')
    expect(ca.headline.label).toBe('Mixed evidence')
    expect(ca.headline.note).toContain('The linked unit groups differ, from −5.4% to −0.6% over ten years.')
    // A UK low-confidence link names occupational groups.
    const mm = report('11-2021.00', 'GB')
    expect(mm.headline.note).toContain('All the linked occupational groups are projected to grow')
    // A close link has no range sentence.
    expect(report('29-1141.00', 'CA').headline.note).not.toContain('linked unit groups')
  })

  it('shows which part of an occupation a concordance link covers', () => {
    expect(concordanceScope(['Only project management specialists in interior design'])).toBe(
      'for project management specialists in interior design only',
    )
    expect(concordanceScope(['Excluding conductors of railways, railway yards, freight and passengers'])).toBe(
      'excluding conductors of railways, railway yards, freight and passengers',
    )
    expect(concordanceScope(['Only police officers not accounted for in other relationships between this NOC code and SOC'])).toBeNull()
    expect(concordanceScope([])).toBeNull()
  })

  it('reads national averages from the dataset', () => {
    expect(meta.nationalAverages.GB.changePct).toBeCloseTo(4.3, 1)
    expect(meta.nationalAverages.CA?.growthPct).toBeCloseTo(8.3, 1)
    expect(countryByCode('ca')?.code).toBe('CA')
    expect(occ('29-1141.00').title).toBe('Registered Nurses')
  })
})

describe('skill rules', () => {
  const has = (code: string, id: string) => report(code, 'US').skills.picks.some((p) => p.def.id === id)

  it('suggests energy and utilities management only for energy, utility and plant work', () => {
    // O*NET's equipment-operation ratings are high for dishwashers and drivers
    // too, so the skill is limited to the occupations its scope lists.
    for (const code of ['35-9021.00', '53-3032.00', '29-2032.00', '37-3011.00'])
      expect(has(code, 'energy-utilities-management'), code).toBe(false)
    for (const code of ['51-8013.00', '51-8031.00', '51-8011.00'])
      expect(has(code, 'energy-utilities-management'), code).toBe(true)
  })

  it('applies a skill scope by O*NET-SOC code prefix', () => {
    const def = CURATED.skills.find((s) => s.id === 'energy-utilities-management')
    if (!def) throw new Error('missing skill')
    expect(inScope(def, '51-8013.00')).toBe(true)
    expect(inScope(def, '35-9021.00')).toBe(false)
    expect(inScope({ ...def, scope: undefined }, '35-9021.00')).toBe(true)
  })
})

// Assembles the full result for one occupation in one country. Pure and
// deterministic: the same inputs always give the same report.
import { serviceLabel, tierOf, type EvidenceTier } from './countries'
import { fmtPct, lowerFirst, sentenceCase } from './format'
import {
  DIRECTION_LABEL,
  GROUP_DIRECTION_LABEL,
  exposureView,
  globalOutlook,
  nationalOutlook,
  type Direction,
  type ExposureView,
  type GlobalOutlook,
  type NationalOutlook,
} from './outlook'
import { buildPlan, type Plan } from './plan'
import { relatedOccupations, type RelatedView } from './related'
import { prioritiseSkills, type SkillsResult } from './skills'
import { groupTasks, transformation, type TaskGroups, type Transformation } from './tasks'
import type { Country, Meta, OccDetail, OccSummary, PlanTemplates, SkillDef, SourceRecord, TaskRules } from './types'

export type EvidenceKind = 'measured' | 'projection' | 'analysis'

export const EVIDENCE_KIND_LABEL: Record<EvidenceKind, string> = {
  measured: 'Measured data',
  projection: 'Published projection',
  analysis: 'Career2032 analysis',
}

export interface EvidenceItem {
  id: string
  section: 'A' | 'B' | 'C' | 'D' | 'E'
  claim: string
  kind: EvidenceKind
  source: SourceRecord | null
  /** Where in the source, e.g. 'Figure 2.1, p.23'. */
  locator?: string
  url?: string
  period: string
  geography: string
}

export interface Headline {
  direction: Direction | 'growth' | 'decline' | 'mixed' | 'unknown'
  label: string
  basis: 'national' | 'global-survey' | 'none'
  note: string
}

export interface CoverageRow {
  dimension: string
  status: 'available' | 'partial' | 'unavailable'
  detail: string
}

export interface Report {
  occ: OccDetail
  country: Country
  tier: EvidenceTier
  headline: Headline
  national: NationalOutlook | null
  global: GlobalOutlook
  exposure: ExposureView | null
  tasks: TaskGroups
  transformation: Transformation
  skills: SkillsResult
  related: RelatedView[]
  plan: Plan
  evidence: EvidenceItem[]
  coverage: CoverageRow[]
  forecastPeriods: string[]
}

export interface Curated {
  taskRules: TaskRules
  skills: SkillDef[]
  plans: PlanTemplates
}

/** Measured comparison with the published all-occupations figure, when one projection drives the headline. */
function relativeToAverage(national: NationalOutlook): string {
  if (national.country === 'US' || national.confidence === 'low') return ''
  const pct = national.country === 'CA' ? national.primary?.growthPct : national.group.changePct
  const avg = national.average
  if (pct == null || avg == null) return ''
  const diff = pct - avg
  const rel = Math.abs(diff) < 1 ? 'close to' : diff > 0 ? 'above' : 'below'
  const subject = national.country === 'GB' ? "The occupational group's projected change" : 'The projected change'
  return ` ${subject}, ${fmtPct(pct)} over ten years, is ${rel} the ${fmtPct(avg)} projected for all occupations.`
}

/** For a low-confidence link, what the linked groups have in common, with their range. */
function linkedRange(national: NationalOutlook): string {
  if (national.country === 'US' || national.confidence !== 'low' || !national.range) return ''
  const { min, max } = national.range
  const groups = national.country === 'CA' ? 'unit groups' : 'occupational groups'
  const span = `between ${fmtPct(min)} and ${fmtPct(max)} over ten years`
  switch (national.direction) {
    case 'growth':
    case 'modest':
      return ` All the linked ${groups} are projected to grow, by ${span}.`
    case 'flat':
      return ` All the linked ${groups} are projected to change little, by ${span}.`
    case 'decline':
      return ` All the linked ${groups} are projected to decline, by ${span}.`
    case 'mixed':
      return ` The linked ${groups} differ, from ${fmtPct(min)} to ${fmtPct(max)} over ten years.`
    default:
      return ''
  }
}

/** When the WEF survey names this occupation's own role with the opposite trend, the headline says so. */
function globalConflict(national: NationalOutlook, global: GlobalOutlook): string {
  const d = national.direction
  const trend = d === 'growth' || d === 'modest' ? 'growth' : d === 'decline' ? 'decline' : null
  if (!trend) return ''
  for (const role of global.roles) {
    if (role.match === 'partial') continue
    const l = role.lists.find((x) => x.trend !== trend)
    if (!l) continue
    const cite = `${l.figure}, p.${l.page}`
    const list = lowerFirst(l.label)
    const where = list.endsWith(')') ? `${list.slice(0, -1)}; ${cite})` : `${list} (${cite})`
    const who = role.match === 'member' ? `the broader role “${role.role}”` : `“${role.role}”`
    return ` The WEF's global survey of large employers points the other way for ${who}, which it lists ${where}; both are shown below.`
  }
  return ''
}

/** The evidence-panel sentence for one COPS unit group, saying plainly what COPS does not publish. */
function copsClaim(c: { noc: string; title: string; growthPct: number | null; flmc: string | null }, meta: Meta): string {
  const who = `NOC ${c.noc} “${c.title}”`
  const flmc = c.flmc ? sentenceCase(meta.flmcLabels[c.flmc as keyof Meta['flmcLabels']]) : null
  if (c.growthPct == null)
    return flmc
      ? `COPS publishes no employment projection for ${who}; it assesses future labour market conditions there as “${flmc}”.`
      : `COPS publishes no employment projection or labour market assessment for ${who}.`
  const change = `employment ${c.growthPct >= 0 ? 'growth' : 'change'} of ${fmtPct(c.growthPct)}`
  return flmc
    ? `COPS projects ${change} for ${who} (2025 base to 2035) and assesses future labour market conditions as “${flmc}”.`
    : `COPS projects ${change} for ${who} (2025 base to 2035); it publishes no labour market assessment for this unit group.`
}

function copsGroupsClaim(groups: { noc: string; title: string; growthPct: number | null }[], more: boolean): string {
  const parts = groups.map((c) => `NOC ${c.noc} “${c.title}” ${fmtPct(c.growthPct!)}`)
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0]
  return `COPS projects employment change from the 2025 base to 2035 for the unit groups linked to this occupation${more ? ', among them' : ''}: ${list}.`
}

/** Why no national figure sets the direction, as the opening of a headline note. */
function missingNational(national: NationalOutlook | null, country: Country): string {
  if (national?.country === 'CA' && national.primary && national.primary.growthPct == null)
    return `Canadian job titles for this occupation fall in NOC ${national.primary.noc} “${national.primary.title}”, but the Canadian Occupational Projection System publishes no employment projection for that unit group.`
  if (national) return `The national projections linked to this occupation do not establish a direction for it.`
  return `No occupation-level projection for ${country.name} is in Career2032's dataset.`
}

function headlineFor(national: NationalOutlook | null, global: GlobalOutlook, country: Country): Headline {
  if (national && national.direction !== 'unknown') {
    const conf = national.country === 'US' ? 'high' : national.confidence
    const basedOn =
      national.country === 'US'
        ? 'Based on U.S. Bureau of Labor Statistics employment projections for 2025–2035.'
        : national.country === 'CA'
          ? 'Based on the Canadian Occupational Projection System (COPS) for 2026–2035.'
          : national.confidence === 'low'
            ? 'Based on UK Skills Imperative 2035 projections for 2025–2035 across several SOC 2020 sub-major groups. UK projections are published for occupational groups, not single occupations.'
            : `Based on UK Skills Imperative 2035 projections for 2025–2035 for SOC 2020 sub-major group ${national.group.code} “${national.group.title}”. UK projections are published for occupational groups, not single occupations.`
    const confText =
      conf === 'high' ? '' : conf === 'medium' ? ' The link to national data is a close but not exact match.' : ' The link to national data is uncertain, so read this alongside the alternatives shown.'
    return {
      direction: national.direction,
      label: (national.country === 'GB' ? GROUP_DIRECTION_LABEL : DIRECTION_LABEL)[national.direction],
      basis: 'national',
      note: `${basedOn}${relativeToAverage(national)}${confText}${linkedRange(national)}${globalConflict(national, global)}`,
    }
  }
  if (global.direction === 'growth' || global.direction === 'decline' || global.direction === 'mixed') {
    const label =
      global.direction === 'growth'
        ? 'Employers expect growth (global survey)'
        : global.direction === 'decline'
          ? 'Employers expect decline (global survey)'
          : 'Mixed employer expectations (global survey)'
    return {
      direction: global.direction,
      label,
      basis: 'global-survey',
      note: `${missingNational(national, country)} This is a global occupational outlook from the WEF Future of Jobs Survey of large employers; it is not a forecast for ${country.name}.`,
    }
  }
  const partialNote = global.roles.length
    ? ` The WEF roles that overlap partly with it are shown below as context, but they do not describe this occupation as a whole.`
    : ''
  return {
    direction: 'unknown',
    label: 'Direction not established',
    basis: 'none',
    note: `${missingNational(national, country)} The WEF report does not single out this occupation among its fastest or largest growing or declining roles.${partialNote} The evidence here does not establish a direction for this occupation in ${country.name}; tasks, skills and AI exposure below still apply.`,
  }
}

export function buildReport(
  occ: OccDetail,
  country: Country,
  meta: Meta,
  summaries: Map<string, OccSummary>,
  curated: Curated,
): Report {
  const national = nationalOutlook(occ, country, meta)
  const global = globalOutlook(occ, meta)
  const exposure = exposureView(occ, meta)
  const tasks = groupTasks(occ, curated.taskRules, meta.gwas)
  const trans = transformation(tasks, exposure)
  const skills = prioritiseSkills(occ, curated.skills, meta, exposure, country)
  const related = relatedOccupations(occ, summaries, country, meta)
  const plan = buildPlan(occ, curated.plans, skills, tasks, related, serviceLabel(country))
  const headline = headlineFor(national, global, country)
  const evidence = buildEvidence(occ, country, meta, national, global, exposure, skills, summaries)
  const coverage = buildCoverage(occ, country, national, global, exposure)
  const forecastPeriods = [
    national?.country === 'US' ? 'US projections 2025–2035' : null,
    national?.country === 'CA' ? 'Canadian projections 2026–2035' : null,
    national?.country === 'GB' ? 'UK projections 2025–2035' : null,
    'WEF employer expectations 2027–2032',
  ].filter((x): x is string => !!x)
  return {
    occ,
    country,
    tier: tierOf(country),
    headline,
    national,
    global,
    exposure,
    tasks,
    transformation: trans,
    skills,
    related,
    plan,
    evidence,
    coverage,
    forecastPeriods,
  }
}

const src = (meta: Meta, id: string) => meta.sources.find((s) => s.id === id) ?? null

export function wefPdfPage(meta: Meta, page: number): string {
  return `${meta.wef.source.pdfUrl}#page=${page}`
}

function buildEvidence(
  occ: OccDetail,
  country: Country,
  meta: Meta,
  national: NationalOutlook | null,
  global: GlobalOutlook,
  exposure: ExposureView | null,
  skills: SkillsResult,
  summaries: Map<string, OccSummary>,
): EvidenceItem[] {
  const items: EvidenceItem[] = []
  const onet = src(meta, 'onet')
  const wef = src(meta, 'wef_fjr_2027')
  if (national?.country === 'US') {
    items.push({
      id: 'us-projection',
      section: 'A',
      claim: `US employment for ${national.socLevel ? `the broader occupation “${national.socTitle}”` : 'this occupation'} is projected to change “${national.growthLabel}” between 2025 and 2035; ${national.employment ? `employment was about ${national.employment.toLocaleString('en')} in ${national.employmentYear}` : 'no employment figure is published'}.`,
      kind: 'projection',
      source: src(meta, 'bls_ep'),
      locator: `O*NET OnLine summary report for ${occ.code}`,
      url: `https://www.onetonline.org/link/summary/${occ.code}`,
      period: '2025–2035',
      geography: 'United States',
    })
  }
  if (national?.country === 'CA') {
    const main = national.primary ?? national.linked[0]
    // With no main unit group, cite every group the chart shows, not just the first.
    const withFigures = national.primary ? [] : national.linked.filter((c) => c.growthPct != null)
    const shown = withFigures.slice(0, 4)
    items.push({
      id: 'ca-projection',
      section: 'A',
      claim: shown.length > 1 ? copsGroupsClaim(shown, withFigures.length > shown.length) : main ? copsClaim(main, meta) : 'COPS projections are linked to this occupation.',
      kind: 'projection',
      source: src(meta, 'cops'),
      period: '2026–2035 (base year 2025)',
      geography: 'Canada',
    })
    items.push({
      id: 'ca-mapping',
      section: 'A',
      claim:
        national.method === 'title'
          ? 'The link from this O*NET occupation to Canadian NOC 2021 unit groups was made by matching job titles against Statistics Canada’s NOC 2021 example titles, checked against the official NOC–SOC concordance.'
          : 'No job-title match was strong enough, so this occupation is linked to NOC 2021 unit groups through Statistics Canada’s NOC 2016–SOC 2018 and NOC 2016–NOC 2021 concordance tables.',
      kind: 'analysis',
      source: src(meta, national.method === 'title' ? 'statcan_noc_2021_elements' : 'statcan_noc_soc'),
      period: 'Classification',
      geography: 'Canada / United States',
    })
  }
  if (national?.country === 'GB') {
    items.push({
      id: 'gb-projection',
      section: 'A',
      claim: `Skills Imperative 2035 projects a change of ${national.group.changePct > 0 ? '+' : ''}${national.group.changePct}% in jobs for SOC 2020 sub-major group ${national.group.code} “${national.group.title}” between 2025 and 2035. The projections are made for sub-major groups; unit-group figures in the dataset are derived from the sub-major group's projection.`,
      kind: 'projection',
      source: src(meta, 'uk_si2035'),
      period: '2025–2035',
      geography: 'United Kingdom',
    })
    items.push({
      id: 'gb-mapping',
      section: 'A',
      claim:
        national.method === 'title'
          ? `The link to SOC 2020 was made by matching this occupation's job titles against the ONS SOC 2020 coding index; ${Math.round(national.group.share * 100)}% of matched title evidence points to group ${national.group.code}.`
          : 'Too few of this occupation’s job titles match the ONS SOC 2020 coding index, so the link uses the ISCO-08 groups the ESCO–O*NET crosswalk links it to, and the ISCO-08 codes ONS gives each coding-index title.',
      kind: 'analysis',
      source: src(meta, 'ons_soc2020_index'),
      period: 'Classification',
      geography: 'United Kingdom',
    })
  }
  for (const r of global.roles) {
    for (const l of r.lists) {
      items.push({
        id: `wef-${l.list}-${r.role}`,
        section: 'A',
        claim: `The WEF report lists “${r.role}” ${l.label.charAt(0).toLowerCase() + l.label.slice(1)}. ${r.match === 'direct' ? 'This occupation corresponds directly to that role.' : r.match === 'member' ? 'Career2032 treats this occupation as part of that broader role.' : 'This occupation overlaps only partly with that role.'}`,
        kind: 'projection',
        source: wef,
        locator: `${l.figure}, p.${l.page}`,
        url: wefPdfPage(meta, l.page),
        period: '2027–2032',
        geography: 'Global (survey of large employers)',
      })
    }
  }
  if (country.wefProfile) {
    items.push({
      id: 'wef-economy-profile',
      section: 'A',
      claim: `The WEF publishes an economy profile for ${country.wefProfile.name} summarising surveyed employers' economy-wide expectations. It does not give occupation-level forecasts, so Career2032 links to it rather than applying it to this occupation.`,
      kind: 'projection',
      source: wef,
      locator: `Economy profile, pp.${country.wefProfile.pages[0]}–${country.wefProfile.pages[1]}`,
      url: wefPdfPage(meta, country.wefProfile.pages[0]),
      period: '2027–2032',
      geography: country.wefProfile.name,
    })
  }
  if (exposure) {
    items.push({
      id: 'ilo-exposure',
      section: 'A',
      claim: `The ILO classes ISCO-08 unit group ${exposure.isco} “${exposure.iscoTitle}” as “${exposure.iloLabel}”${exposure.iloDescription.toLowerCase() === exposure.iloLabel.toLowerCase() ? '' : ` (${exposure.iloDescription.toLowerCase()})`}, with a mean task exposure score of ${exposure.mean.toFixed(2)} (standard deviation ${exposure.sd.toFixed(2)}). This occupation is linked to that group through the ESCO–O*NET crosswalk.`,
      kind: 'measured',
      source: src(meta, 'ilo_wp140'),
      locator: `Annex Table A1; gradient rules in Table 5, p.${meta.ilo.rulesTable.printedPage}`,
      period: 'Assessed 2025',
      geography: 'Global',
    })
  }
  items.push({
    id: 'onet-tasks',
    section: 'B',
    claim: `${occ.tasks.length} task statements, their importance ratings and their links to work activities come from O*NET. Career2032 groups them using published rules; the groups are qualitative and are not shares of working time.`,
    kind: 'measured',
    source: onet,
    locator: `O*NET-SOC ${occ.code}`,
    url: `https://www.onetonline.org/link/summary/${occ.code}`,
    period: 'Current descriptors',
    geography: 'United States (used as a general description of the occupation)',
  })
  items.push({
    id: 'task-groups',
    section: 'B',
    claim: 'Task groups (more susceptible to automation, likely enhanced by AI, more dependent on human expertise) are assigned by Career2032 rules from each task’s O*NET work activities.',
    kind: 'analysis',
    source: null,
    period: '—',
    geography: '—',
  })
  items.push({
    id: 'skills',
    section: 'C',
    claim: `Skills are prioritised by combining this occupation's O*NET importance ratings with the WEF ranking of 34 skills by expected net increase in use.`,
    kind: 'analysis',
    source: wef,
    locator: `Figure 3.6, p.${meta.wef.skillTrends.page}`,
    url: wefPdfPage(meta, meta.wef.skillTrends.page),
    period: '2027–2032',
    geography: 'Global',
  })
  if (occ.ratingsFrom) {
    const names = occ.ratingsFrom.codes.map((c) => summaries.get(c)?.t ?? c)
    items.push({
      id: 'borrowed-ratings',
      section: 'C',
      claim: `O*NET has not yet published skill, knowledge and work-activity ratings for this occupation. To prioritise skills, Career2032 uses the average ratings of ${names.length} closely related occupation${names.length === 1 ? '' : 's'} (${names.join('; ')}).`,
      kind: 'analysis',
      source: onet,
      locator: 'Related Occupations (similarity ranks 1–10)',
      period: 'Current',
      geography: 'United States',
    })
  }
  if (skills.picks.some((p) => p.def.id === 'programming')) {
    items.push({
      id: 'programming-note',
      section: 'C',
      claim: meta.wef.skillTrends.programmingNote.text,
      kind: 'projection',
      source: wef,
      locator: `p.${meta.wef.skillTrends.programmingNote.page}`,
      url: wefPdfPage(meta, meta.wef.skillTrends.programmingNote.page),
      period: '2027–2032',
      geography: 'Global',
    })
  }
  items.push({
    id: 'related',
    section: 'D',
    claim: 'Related occupations and their similarity ranks are published by O*NET. Closeness bands follow the convention the WEF uses in its transition analysis (ranks 1–5 very close, 6–10 close, 11 and above distant).',
    kind: 'measured',
    source: onet,
    locator: 'Related Occupations; WEF Table 4.1, p.69',
    url: `https://www.onetonline.org/link/summary/${occ.code}`,
    period: 'Current',
    geography: 'United States',
  })
  if (global.pathway) {
    items.push({
      id: 'wef-pathway',
      section: 'D',
      claim: `The WEF groups “${global.pathway.role}” under “${global.pathway.label}”: ${global.pathway.definition}`,
      kind: 'projection',
      source: wef,
      locator: `Table 4.2, p.${global.pathway.definitionsPage}; Figure 4.7, p.${global.pathway.figurePage}`,
      url: wefPdfPage(meta, global.pathway.figurePage),
      period: '2027–2032',
      geography: 'Global',
    })
  }
  items.push({
    id: 'pathways-analysis',
    section: 'D',
    claim: 'Transferable strengths, gaps and “plausible move” flags are Career2032 analysis of shared O*NET skills and knowledge rated very important (3.5 or more of 5).',
    kind: 'analysis',
    source: null,
    period: '—',
    geography: '—',
  })
  items.push({
    id: 'plan',
    section: 'E',
    claim: 'The 90-day plan is generated from Career2032 templates for this occupational family, filled with this occupation’s tasks, skills and technologies.',
    kind: 'analysis',
    source: null,
    period: '—',
    geography: '—',
  })
  return items
}

function buildCoverage(
  occ: OccDetail,
  country: Country,
  national: NationalOutlook | null,
  global: GlobalOutlook,
  exposure: ExposureView | null,
): CoverageRow[] {
  const rows: CoverageRow[] = []
  if (national?.country === 'US') {
    rows.push({
      dimension: 'National employment projection',
      status: national.socLevel ? 'partial' : 'available',
      detail: national.socLevel
        ? `Published for the broader occupation ${national.socTitle} (SOC ${national.soc}).`
        : 'Published for this occupation (BLS, 2025–2035).',
    })
  } else if (national?.country === 'CA') {
    rows.push({
      dimension: 'National employment projection',
      status: national.primary && national.primary.growthPct == null ? 'unavailable' : national.confidence === 'high' ? 'available' : 'partial',
      detail:
        national.primary && national.primary.growthPct == null
          ? `COPS (2026–2035) publishes no employment projection for NOC ${national.primary.noc}, the unit group this occupation links to.`
          : `Published for Canadian NOC 2021 unit groups (COPS, 2026–2035). Link to this occupation: ${national.confidence} confidence.`,
    })
  } else if (national?.country === 'GB') {
    rows.push({
      dimension: 'National employment projection',
      status: 'partial',
      detail: `Published only for broad SOC 2020 sub-major groups (Skills Imperative 2035). Link to this occupation: ${national.confidence} confidence.`,
    })
  } else {
    rows.push({
      dimension: 'National employment projection',
      status: 'unavailable',
      detail: country.note ?? `No occupation-level projection for ${country.name} is in Career2032's dataset yet.`,
    })
  }
  rows.push({
    dimension: 'Global employer expectations (WEF)',
    status: global.roles.length ? (global.roles.every((r) => r.match === 'partial') ? 'partial' : 'available') : 'unavailable',
    detail: global.roles.length
      ? `Linked to WEF role${global.roles.length > 1 ? 's' : ''}: ${global.roles.map((r) => r.role).join('; ')}.`
      : 'Not among the roles the WEF report singles out; absence does not imply stability.',
  })
  rows.push({
    dimension: 'Generative-AI exposure (ILO)',
    status: exposure ? 'available' : 'unavailable',
    detail: exposure
      ? exposure.via === 'group'
        ? `Global index for ISCO-08 ${exposure.isco}, the unit group the ESCO–O*NET crosswalk maps this occupation to.`
        : `Global index for ISCO-08 ${exposure.isco}, the group most of this occupation's ESCO matches point to.`
      : 'No ISCO-08 link was found for this occupation.',
  })
  rows.push({
    dimension: 'Tasks, skills and technologies (O*NET)',
    status: occ.ratingsFrom ? 'partial' : 'available',
    detail: `US occupational data (${occ.tasks.length} tasks), used as a general description of the work; tasks can differ by country.${occ.ratingsFrom ? ' Skill ratings are not yet published for this occupation; averages from related occupations are used.' : ''}`,
  })
  rows.push({
    dimension: 'Economy-wide context (WEF profile)',
    status: country.wefProfile ? 'available' : 'unavailable',
    detail: country.wefProfile
      ? `Economy profile pp.${country.wefProfile.pages[0]}–${country.wefProfile.pages[1]}: economy-wide, not occupation-level.`
      : `${country.name} is not one of the 55 economies with a WEF profile.`,
  })
  return rows
}

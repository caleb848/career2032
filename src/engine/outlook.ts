// Section A: outlook. Employment outlook, global employer expectations and
// AI exposure are kept as separate dimensions; none is folded into a score.
import { sentenceCase } from './format'
import type {
  CaCandidate,
  Country,
  Exposure,
  Flmc,
  Gradient,
  Meta,
  OccDetail,
  Pathway,
  UsGrowth,
  WefList,
} from './types'

export type Direction = 'growth' | 'modest' | 'flat' | 'decline' | 'mixed' | 'unknown'
export type Confidence = 'high' | 'medium' | 'low'

export const DIRECTION_LABEL: Record<Direction, string> = {
  growth: 'Growth projected',
  modest: 'Modest growth projected',
  flat: 'Little change projected',
  decline: 'Decline projected',
  mixed: 'Mixed evidence',
  unknown: 'No occupation-level projection',
}

/** UK projections exist only for SOC 2020 sub-major groups, so UK headlines name the group. */
export const GROUP_DIRECTION_LABEL: Record<Direction, string> = {
  growth: 'Growth projected for its occupational group',
  modest: 'Modest growth projected for its occupational group',
  flat: 'Little change projected for its occupational group',
  decline: 'Decline projected for its occupational group',
  mixed: 'Mixed evidence',
  unknown: 'No occupation-level projection',
}

/**
 * Career2032's bands for a projected ten-year employment change. They mirror
 * the BLS categories (5%+ = faster than average or more; 1-4% = slower than
 * average or average; between -1% and +1% = little or no change; -1% or
 * lower = decline) so the three national sources read on one scale.
 */
export function bandFromPct(p: number): Direction {
  if (p >= 5) return 'growth'
  if (p >= 1) return 'modest'
  if (p > -1) return 'flat'
  return 'decline'
}

export function bandFromUs(g: UsGrowth): Direction {
  switch (g) {
    case 'much_faster':
    case 'faster':
      return 'growth'
    case 'average':
    case 'slower':
      return 'modest'
    case 'little_change':
      return 'flat'
    case 'decline':
      return 'decline'
  }
}

export const FLMC_TONE: Record<Flmc, 'shortage' | 'balance' | 'surplus'> = {
  strong_shortage: 'shortage',
  moderate_shortage: 'shortage',
  balance: 'balance',
  moderate_surplus: 'surplus',
  strong_surplus: 'surplus',
}

export interface UsOutlook {
  country: 'US'
  direction: Direction
  growth: UsGrowth
  growthLabel: string
  employment: number | null
  employmentYear: number | null
  period: string
  soc: string
  socTitle: string
  socLevel: boolean
}

export interface CaLinked extends CaCandidate {
  direction: Direction | null
  role: 'primary' | 'linked' | 'concordance'
}

/** Projected ten-year change, lowest and highest, across the groups a low-confidence reading rests on. */
export interface ChangeRange {
  min: number
  max: number
}

export interface CaOutlook {
  country: 'CA'
  method: 'title' | 'concordance'
  direction: Direction
  confidence: Confidence
  primary: CaLinked | null
  linked: CaLinked[]
  /** Set only for low confidence, from the unit groups the reading rests on. */
  range: ChangeRange | null
  average: number | null
  period: string
}

export interface GbOutlook {
  country: 'GB'
  direction: Direction
  confidence: Confidence
  method: 'title' | 'isco'
  group: { code: string; title: string; changePct: number; jobs2025: number; jobs2035: number; share: number }
  /** Set only for low confidence, from the main group and its alternatives. */
  range: ChangeRange | null
  alternatives: { code: string; title: string; changePct: number; share: number; direction: Direction }[]
  unitGroups: { code: string; title: string }[]
  average: number
  period: string
}

export type NationalOutlook = UsOutlook | CaOutlook | GbOutlook

export interface WefListSignal {
  list: WefList
  label: string
  figure: string
  page: number
  trend: 'growth' | 'decline'
}

export interface GlobalOutlook {
  roles: { role: string; match: 'direct' | 'member' | 'partial'; lists: WefListSignal[] }[]
  direction: 'growth' | 'decline' | 'mixed' | 'unknown'
  pathway: { cls: Pathway; label: string; definition: string; definitionsPage: number; figurePage: number; role: string } | null
  pathwayStatements: { text: string; page: number }[]
  deployment: { family: string; text: string; page: number } | null
  deploymentRoleExamples: { model: string; modelLabel: string; role: string; page: number }[]
}

export interface ExposureView {
  gradient: Gradient
  iloLabel: string
  iloDescription: string
  plain: string
  level: number
  isco: string
  iscoTitle: string
  mean: number
  sd: number
  via: Exposure['via']
  links: number
  others: Exposure['others']
}

const LIST_TREND: Record<WefList, 'growth' | 'decline'> = {
  fastest_growing: 'growth',
  largest_growth: 'growth',
  fastest_declining: 'decline',
  largest_decline: 'decline',
}

export function usOutlook(occ: OccDetail): UsOutlook | null {
  const r = occ.national.US
  if (!r || !r.growth) return null
  return {
    country: 'US',
    direction: bandFromUs(r.growth),
    growth: r.growth,
    growthLabel: r.growthLabel ?? '',
    employment: r.employment,
    employmentYear: r.employmentYear,
    period: r.period ?? '2025-2035',
    soc: r.soc,
    socTitle: r.socTitle,
    socLevel: r.socLevel,
  }
}

/**
 * The reading every linked group supports. Groups that all grow, some by 5% or
 * more and some by less, support modest growth; any other disagreement is
 * mixed evidence.
 */
export function consensus(dirs: (Direction | null)[]): Direction {
  const known = dirs.filter((d): d is Direction => d !== null)
  if (!known.length) return 'unknown'
  if (known.every((d) => d === known[0])) return known[0]
  if (known.every((d) => d === 'growth' || d === 'modest')) return 'modest'
  return 'mixed'
}

/**
 * Statistics Canada's concordance note on which part of an occupation a link
 * covers ("Only project management specialists in interior design"), as a
 * phrase for the chart. Notes that only say a link covers whatever other links
 * do not are left out: they tell the reader nothing.
 */
export function concordanceScope(notes: string[]): string | null {
  const note = notes.find((n) => /^(Only|Excluding) /.test(n) && !/not accounted for/i.test(n))
  if (!note) return null
  return note.startsWith('Only ') ? `for ${note.slice(5)} only` : `${note[0].toLowerCase()}${note.slice(1)}`
}

/** COPS rounds employment and growth to the nearest 100 jobs; below this many workers that moves a percentage by more than half a point. */
export const COPS_SMALL_GROUP = 10_000

/** Lowest and highest projected change among the groups a low-confidence reading rests on. */
function rangeOf(values: (number | null | undefined)[]): ChangeRange | null {
  const v = values.filter((x): x is number => x != null)
  return v.length > 1 ? { min: Math.min(...v), max: Math.max(...v) } : null
}

export function caOutlook(occ: OccDetail, meta: Meta): CaOutlook | null {
  const r = occ.national.CA
  if (!r || !r.candidates.length) return null
  const withDir = (c: CaCandidate, role: CaLinked['role']): CaLinked => ({
    ...c,
    direction: c.growthPct == null ? null : bandFromPct(c.growthPct),
    role,
  })
  const sorted = [...r.candidates]
  let primary: CaLinked | null = null
  let linked: CaLinked[]
  let direction: Direction
  let confidence: Confidence
  let range: ChangeRange | null = null
  const top = sorted[0]
  if (r.method === 'title' && top.titleShare >= 0.5) {
    primary = withDir(top, 'primary')
    linked = sorted.slice(1).map((c) => withDir(c, c.titleShare > 0 ? 'linked' : 'concordance'))
    direction = primary.direction ?? 'unknown'
    confidence = top.titleShare >= 0.75 ? 'high' : 'medium'
  } else {
    linked = sorted.map((c) => withDir(c, c.titleShare > 0 ? 'linked' : 'concordance'))
    const considered = r.method === 'title' ? linked.filter((c) => c.titleShare > 0) : linked
    direction = consensus(considered.map((c) => c.direction))
    range = rangeOf(considered.map((c) => c.growthPct))
    confidence = 'low'
  }
  return {
    country: 'CA',
    method: r.method,
    direction,
    confidence,
    primary,
    linked,
    range,
    average: meta.nationalAverages.CA?.growthPct ?? null,
    period: '2026-2035',
  }
}

export function gbOutlook(occ: OccDetail, meta: Meta): GbOutlook | null {
  const r = occ.national.GB
  if (!r) return null
  const g = meta.ukGroups[r.group]
  if (!g) return null
  const alternatives = r.alternatives
    .map((a) => ({ a, grp: meta.ukGroups[a.group] }))
    .filter((x) => x.grp)
    .map(({ a, grp }) => ({
      code: a.group,
      title: grp.title,
      changePct: grp.changePct,
      share: a.share,
      direction: bandFromPct(grp.changePct),
    }))
  const groupDir = bandFromPct(g.changePct)
  let direction: Direction
  let confidence: Confidence
  let range: ChangeRange | null = null
  if (r.share >= 0.5) {
    direction = groupDir
    confidence = r.share >= 0.75 ? 'high' : 'medium'
  } else {
    direction = consensus([groupDir, ...alternatives.map((a) => a.direction)])
    range = rangeOf([g.changePct, ...alternatives.map((a) => a.changePct)])
    confidence = 'low'
  }
  return {
    country: 'GB',
    direction,
    confidence,
    method: r.method,
    group: { code: r.group, title: g.title, changePct: g.changePct, jobs2025: g.jobs2025, jobs2035: g.jobs2035, share: r.share },
    range,
    alternatives,
    unitGroups: r.unitGroups,
    average: meta.nationalAverages.GB.changePct,
    period: '2025-2035',
  }
}

export function nationalOutlook(occ: OccDetail, country: Country, meta: Meta): NationalOutlook | null {
  switch (country.code) {
    case 'US':
      return usOutlook(occ)
    case 'CA':
      return caOutlook(occ, meta)
    case 'GB':
      return gbOutlook(occ, meta)
    default:
      return null
  }
}

export function globalOutlook(occ: OccDetail, meta: Meta): GlobalOutlook {
  const wef = meta.wef
  const roles = occ.wef.map((w) => ({
    role: w.role,
    match: w.match,
    lists: w.lists.map((l) => ({
      list: l,
      label: wef.roleLists[l].label,
      figure: wef.roleLists[l].figure,
      page: wef.roleLists[l].page,
      trend: LIST_TREND[l],
    })),
  }))
  // Only direct and member matches set the direction; a partial overlap is
  // shown as context because it does not describe the whole occupation.
  const trends = new Set(roles.filter((r) => r.match !== 'partial').flatMap((r) => r.lists.map((l) => l.trend)))
  const direction = trends.size === 0 ? 'unknown' : trends.size === 2 ? 'mixed' : trends.has('growth') ? 'growth' : 'decline'
  const pw = occ.wef.find((w) => w.pathway)
  const pathway = pw?.pathway
    ? {
        cls: pw.pathway,
        label: wef.pathways.classes[pw.pathway].label,
        definition: wef.pathways.classes[pw.pathway].definition,
        definitionsPage: wef.pathways.definitionsPage,
        figurePage: wef.pathways.figurePage,
        role: pw.role,
      }
    : null
  const roleNames = new Set(occ.wef.map((w) => w.role))
  const pathwayStatements = wef.pathways.statements
    .filter((s) => (s.roles ?? []).some((r) => roleNames.has(r)))
    .map((s) => ({ text: s.text, page: s.page }))
  const fam = wef.aiDeployment.familyStatements.find((f) => f.socMajor.includes(occ.family))
  const deploymentRoleExamples = wef.aiDeployment.roleExamples.flatMap((ex) =>
    ex.roles
      .filter((r) => roleNames.has(r))
      .map((r) => ({ model: ex.model, modelLabel: wef.aiDeployment.models[ex.model], role: r, page: ex.page })),
  )
  return {
    roles,
    direction,
    pathway,
    pathwayStatements,
    deployment: fam ? { family: fam.family, text: fam.text, page: fam.page } : null,
    deploymentRoleExamples,
  }
}

const ILO_DESCRIPTION: Record<Gradient, string> = {
  g4: 'Highest exposure, low task variability',
  g3: 'Significant exposure, high task variability',
  g2: 'Moderate exposure, high task variability',
  g1: 'Low exposure, high task variability',
  min: 'Low exposure, moderate task variability',
  none: 'Not exposed',
}

const ILO_PLAIN: Record<Gradient, string> = {
  g4: 'Most of the tasks in this occupational group score high for exposure to generative AI, and they vary little from one another.',
  g3: 'Tasks in this group are, on average, quite exposed to generative AI, but they vary a lot: some are highly exposed and others much less so.',
  g2: 'Tasks in this group are moderately exposed to generative AI on average, and they vary a lot: some are highly exposed and others much less so.',
  g1: 'Tasks in this group have low average exposure to generative AI, but at least some of them score high.',
  min: 'Tasks in this group show minimal exposure to generative AI.',
  none: 'Tasks in this group score low for exposure to generative AI.',
}

export const GRADIENT_LEVEL: Record<Gradient, number> = { none: 0, min: 1, g1: 2, g2: 3, g3: 4, g4: 5 }
export const GRADIENT_ORDER: Gradient[] = ['none', 'min', 'g1', 'g2', 'g3', 'g4']

export function exposureView(occ: OccDetail, meta: Meta): ExposureView | null {
  const e = occ.exposure
  if (!e) return null
  return {
    gradient: e.gradient,
    iloLabel: sentenceCase(meta.ilo.labels[e.gradient]),
    iloDescription: ILO_DESCRIPTION[e.gradient],
    plain: ILO_PLAIN[e.gradient],
    level: GRADIENT_LEVEL[e.gradient],
    isco: e.isco,
    iscoTitle: e.iscoTitle,
    mean: e.mean,
    sd: e.sd,
    via: e.via,
    links: e.links,
    others: e.others,
  }
}

export function iloGradientDescription(g: Gradient): string {
  return ILO_DESCRIPTION[g]
}

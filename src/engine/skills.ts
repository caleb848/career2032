// Section C: prioritised skills. Relevance comes from the occupation's O*NET
// importance ratings for the elements each WEF skill is linked to; the WEF
// trend band weights it. The weights are an editorial heuristic, published in
// METHODOLOGY.md; the UI shows the evidence behind each pick, not the score.
import { GRADIENT_LEVEL, type ExposureView } from './outlook'
import { importanceLabel } from './format'
import type { Country, Meta, OccDetail, SkillDef, SkillResource, Technology } from './types'

export type Band = 'top10' | 'rising' | 'mixed'

export const BAND_WEIGHT: Record<Band, number> = { top10: 1, rising: 0.85, mixed: 0.7 }

/** AI literacy floor by ILO gradient (see METHODOLOGY.md). */
export const AI_LITERACY_FLOOR: Record<keyof typeof GRADIENT_LEVEL, number> = {
  g4: 0.9,
  g3: 0.85,
  g2: 0.8,
  g1: 0.7,
  min: 0.55,
  none: 0.4,
}

export interface ElementEvidence {
  id: string
  name: string
  im: number
  label: string
}

export interface SkillPick {
  def: SkillDef
  band: Band
  rank: number
  relevance: number
  priority: number
  evidence: ElementEvidence[]
  exposureNote: string | null
  tools: Technology[]
  resources: SkillResource[]
}

export interface SkillsResult {
  picks: SkillPick[]
  foundations: { def: SkillDef; band: Band }[]
}

/** Band and rank (1-34) of a WEF skill; Figure 3.6 lists skills in rank order. */
export function bandOf(name: string, meta: Meta): { band: Band; rank: number } | null {
  const t = meta.wef.skillTrends
  let i = t.top10.indexOf(name)
  if (i >= 0) return { band: 'top10', rank: i + 1 }
  i = t.rising.indexOf(name)
  if (i >= 0) return { band: 'rising', rank: t.top10.length + i + 1 }
  i = t.mixed.indexOf(name)
  if (i >= 0) return { band: 'mixed', rank: t.top10.length + t.rising.length + i + 1 }
  return null
}

function rating(occ: OccDetail, id: string): number | null {
  const r = occ.skills[id] ?? occ.knowledge[id] ?? occ.workActivities[id]
  return r ? r[0] : null
}

const norm = (im: number) => Math.max(0, Math.min(1, (im - 1) / 4))

export function elementEvidence(occ: OccDetail, def: SkillDef, meta: Meta): ElementEvidence[] {
  return def.elements
    .map((id) => ({ id, im: rating(occ, id) }))
    .filter((e): e is { id: string; im: number } => e.im != null)
    .map((e) => ({ id: e.id, name: meta.elements[e.id] ?? meta.gwas[e.id] ?? e.id, im: e.im, label: importanceLabel(e.im) }))
    .sort((a, b) => b.im - a.im)
}

/** 0.6 x strongest linked element + 0.4 x mean of linked elements, on a 0-1 scale. */
export function relevanceFrom(evidence: ElementEvidence[]): number {
  if (!evidence.length) return 0
  const vals = evidence.map((e) => norm(e.im))
  const max = Math.max(...vals)
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length
  return 0.6 * max + 0.4 * mean
}

export function matchTools(occ: OccDetail, def: SkillDef, limit = 4): Technology[] {
  if (!def.techPattern) return []
  const re = new RegExp(def.techPattern, 'i')
  return occ.technology
    .filter((t) => re.test(t.name) || re.test(t.category))
    .sort((a, b) => Number(b.inDemand) + Number(b.hot) - (Number(a.inDemand) + Number(a.hot)))
    .slice(0, limit)
}

export function resourcesFor(def: SkillDef, country: Country | undefined): SkillResource[] {
  const general = def.resources.filter((r) => !r.jurisdiction)
  const local = def.resources.filter((r) => r.jurisdiction && country && r.jurisdiction.includes(country.code))
  const out = [...local, ...general]
  if (!out.length) {
    // Only jurisdiction-specific resources exist and none match: show them all, labelled.
    return def.resources
  }
  return out
}

/** A skill with a scope applies only to occupations whose O*NET-SOC code starts with one of its prefixes. */
export function inScope(def: SkillDef, code: string): boolean {
  return !def.scope || def.scope.some((p) => code.startsWith(p))
}

export function prioritiseSkills(
  occ: OccDetail,
  library: SkillDef[],
  meta: Meta,
  exposure: ExposureView | null,
  country: Country | undefined,
): SkillsResult {
  const scored: SkillPick[] = []
  const foundations: SkillsResult['foundations'] = []
  for (const def of library) {
    const b = bandOf(def.name, meta)
    if (!b) continue
    if (def.mode === 'foundation') {
      foundations.push({ def, band: b.band })
      continue
    }
    if (!inScope(def, occ.code)) continue
    const evidence = elementEvidence(occ, def, meta)
    let relevance = relevanceFrom(evidence)
    let exposureNote: string | null = null
    if (def.mode === 'exposure' && exposure) {
      const floor = AI_LITERACY_FLOOR[exposure.gradient]
      if (floor > relevance) {
        relevance = floor
      }
      exposureNote =
        exposure.level >= 2
          ? `The ILO classes this occupation's group as “${exposure.iloLabel}” for exposure to generative AI, so using and checking AI tools is likely to become part of the work.`
          : `The ILO classes this occupation's group as ${exposure.gradient === 'none' ? 'not exposed' : 'having minimal exposure'} to generative AI, so this skill matters less for the core work here than in more exposed occupations.`
    }
    if (relevance <= 0) continue
    const priority = relevance * BAND_WEIGHT[b.band]
    scored.push({
      def,
      band: b.band,
      rank: b.rank,
      relevance,
      priority,
      evidence: evidence.slice(0, 3),
      exposureNote,
      tools: matchTools(occ, def),
      resources: resourcesFor(def, country),
    })
  }
  scored.sort((a, b) => b.priority - a.priority || a.def.name.localeCompare(b.def.name))
  // Six skills, extended to at most eight when the next ones are within 0.03.
  const picks = scored.slice(0, 6)
  for (const s of scored.slice(6, 8)) {
    if (picks.length && picks[picks.length - 1].priority - s.priority <= 0.03) picks.push(s)
  }
  return { picks, foundations }
}

export function bandText(band: Band, rank: number, page: number): string {
  const where = `WEF Future of Jobs Report 2027, Figure 3.6, p.${page}`
  const r = `${rank}${ordinal(rank)} of 34 skills`
  switch (band) {
    case 'top10':
      return `Ranked ${r} by the net share of employers expecting its use to grow by 2032: one of the ten fastest-growing skills (${where}).`
    case 'rising':
      return `Ranked ${r} by the net share of employers expecting its use to grow by 2032 (${where}).`
    case 'mixed':
      return `Ranked ${r} by the net share of employers expecting its use to grow by 2032; employer views on this skill are more divided (${where}).`
  }
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return s[(v - 20) % 10] || s[v] || s[0]
}

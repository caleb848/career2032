// Section D: career evolution. Published evidence: O*NET's Related
// Occupations (similarity ranks 1-20) and, where the occupation maps to a WEF
// role, the WEF's transition-pathway class. Career2032 analysis: transferable
// strengths (shared O*NET skills and knowledge rated 3.5+ in importance),
// gaps, and a 'plausible move' flag. The two are labelled separately in the UI.
import { sentenceCase } from './format'
import type { Country, Meta, OccDetail, OccSummary } from './types'
import { bandFromPct, bandFromUs, type Direction } from './outlook'

export type Closeness = 'very close' | 'close' | 'distant'

/** WEF Table 4.1 (p.69) convention: O*NET similarity rank 1-5 very close, 6-10 close, 11+ distant. */
export function closenessFromIndex(index: number): Closeness {
  if (index <= 5) return 'very close'
  if (index <= 10) return 'close'
  return 'distant'
}

export interface RelatedView {
  occ: OccSummary
  index: number
  tier: string
  closeness: Closeness
  shared: string[]
  gaps: string[]
  sharedShare: number
  jobZoneStep: number | null
  outlook: { direction: Direction | null; label: string } | null
  plausible: boolean
}

export function relatedOutlook(o: OccSummary, country: Country | undefined, meta: Meta): RelatedView['outlook'] {
  if (!country) return null
  if (country.code === 'US' && o.us) {
    return { direction: bandFromUs(o.us), label: meta.growthLabels[o.us] }
  }
  if (country.code === 'GB' && o.gb && meta.ukGroups[o.gb]) {
    const g = meta.ukGroups[o.gb]
    return { direction: bandFromPct(g.changePct), label: `${g.title} (group-level)` }
  }
  if (country.code === 'CA' && o.ca?.length) {
    const labels = o.ca.filter((f) => meta.flmcLabels[f]).map((f) => sentenceCase(meta.flmcLabels[f]))
    return labels.length ? { direction: null, label: labels.join(' / ') } : null
  }
  return null
}

export function relatedOccupations(
  occ: OccDetail,
  byCode: Map<string, OccSummary>,
  country: Country | undefined,
  meta: Meta,
  limit = 8,
): RelatedView[] {
  const self = byCode.get(occ.code)
  const mine = new Set(self?.k ?? [])
  const out: RelatedView[] = []
  for (const r of [...occ.related].sort((a, b) => a.index - b.index)) {
    const o = byCode.get(r.code)
    if (!o) continue
    const theirs = o.k
    const shared = theirs.filter((e) => mine.has(e))
    const gaps = theirs.filter((e) => !mine.has(e))
    const sharedShare = theirs.length ? shared.length / theirs.length : 0
    const jobZoneStep = occ.jobZone != null && o.z != null ? o.z - occ.jobZone : null
    const closeness = closenessFromIndex(r.index)
    // Career2032 heuristic: a plausible move is very close or close in O*NET's
    // ranking, needs at most one more Job Zone of preparation, and shares at
    // least half of the destination's key skills and knowledge.
    const plausible = closeness !== 'distant' && (jobZoneStep == null || jobZoneStep <= 1) && sharedShare >= 0.5
    out.push({
      occ: o,
      index: r.index,
      tier: r.tier,
      closeness,
      shared,
      gaps,
      sharedShare,
      jobZoneStep,
      outlook: relatedOutlook(o, country, meta),
      plausible,
    })
    if (out.length >= limit) break
  }
  return out
}

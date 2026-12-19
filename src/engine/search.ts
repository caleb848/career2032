// Client-side job-title search. The index rows come from search-core.json
// (O*NET occupation titles, reported titles and curated synonyms) and,
// loaded on demand, search-full.json (O*NET alternate titles and ESCO labels).
// Each row is [display, key, occupationIndexes, flags, strong], where the
// occupation indexes are already ordered by how strongly the title points at
// each one and 'strong' counts the leading occupations linked by their own
// O*NET title or by a curated synonym.
import { matchKey } from './normalize'

export type IndexRow = [display: string, key: string, occ: number[], flags: number, strong: number]

export const FLAGS = { occupation: 1, reported: 2, alternate: 4, esco: 8, curated: 16 } as const

/** Abbreviations expanded before matching. Kept short and unambiguous. */
export const ABBREVIATIONS: Record<string, string> = {
  sr: 'senior',
  snr: 'senior',
  jr: 'junior',
  mgr: 'manager',
  mngr: 'manager',
  asst: 'assistant',
  assoc: 'associate',
  eng: 'engineer',
  engr: 'engineer',
  dev: 'developer',
  coord: 'coordinator',
  rep: 'representative',
  pm: 'project manager',
  swe: 'software engineer',
  sde: 'software developer',
  sre: 'site reliability engineer',
  rn: 'registered nurse',
  lpn: 'licensed practical nurse',
  np: 'nurse practitioner',
  gp: 'general practitioner',
  emt: 'emergency medical technician',
  cpa: 'certified public accountant',
  hr: 'human resources',
  hrbp: 'hr business partner',
  pr: 'public relations',
  it: 'information technology',
  qa: 'quality assurance',
  ba: 'business analyst',
  ea: 'executive assistant',
  csr: 'customer service representative',
  sdr: 'sales development representative',
  bdr: 'business development representative',
  ae: 'account executive',
  csm: 'customer success manager',
  dba: 'database administrator',
  ml: 'machine learning',
  ai: 'artificial intelligence',
  ceo: 'chief executive officer',
  cfo: 'chief financial officer',
  cto: 'chief technology officer',
  coo: 'chief operating officer',
  cmo: 'chief marketing officer',
  cio: 'chief information officer',
  chro: 'chief human resources officer',
  vp: 'vice president',
  hgv: 'heavy goods vehicle',
  hvac: 'heating ventilation and air conditioning',
}

/**
 * Seniority and level words. They describe a position within an occupation,
 * not a different occupation, so they are removed when a title without them
 * matches better. Words such as 'chief', 'head' or 'principal' are not
 * included because they often change the occupation itself.
 */
export const SENIORITY = new Set([
  'senior',
  'junior',
  'lead',
  'staff',
  'trainee',
  'graduate',
  'apprentice',
  'entry',
  'level',
  'experienced',
  'intern',
  'i',
  'ii',
  'iii',
  'iv',
  'v',
  '1',
  '2',
  '3',
  '4',
  '5',
])

export interface Variant {
  key: string
  kind: 'exact' | 'expanded' | 'stripped'
}

/**
 * 'Head of Marketing', 'Director of Sales' and 'VP of Finance' are written the
 * other way round in the sources ('Marketing Manager', 'Sales Director',
 * 'Finance Director'). The sources treat a field's head, director and manager
 * as one occupation, so each form is tried. Keys are already normalised and
 * singular.
 */
export function roleOfForms(key: string): string[] {
  const k = key.replace(/^(?:associate|assistant|deputy|executive) (?=(?:director|manager|head|vice president) )/, '')
  const head = /^head of (?:the )?(.+)$/.exec(k)
  if (head) return [`${head[1]} manager`, `${head[1]} director`]
  const vp = /^vice president (?:of (?:the )?)?(.+)$/.exec(k)
  if (vp) return [`${vp[1]} vice president`, `${vp[1]} director`, `${vp[1]} manager`]
  const director = /^director of (?:the )?(.+)$/.exec(k)
  if (director) return [`${director[1]} director`, `${director[1]} manager`]
  const manager = /^manager of (?:the )?(.+)$/.exec(k)
  if (manager) return [`${manager[1]} manager`]
  return []
}

export function queryVariants(query: string): Variant[] {
  const base = matchKey(query)
  if (!base) return []
  const out: Variant[] = [{ key: base, kind: 'exact' }]
  const tokens = base.split(' ')
  const expanded = tokens.flatMap((t) => (ABBREVIATIONS[t] ? matchKey(ABBREVIATIONS[t]).split(' ') : [t])).join(' ')
  if (expanded !== base) out.push({ key: expanded, kind: 'expanded' })
  for (const v of [...out]) {
    const parts = v.key.split(' ')
    const stripped = parts.filter((t) => !SENIORITY.has(t)).join(' ')
    if (stripped && stripped !== v.key) out.push({ key: stripped, kind: 'stripped' })
  }
  for (const v of [...out]) {
    for (const key of roleOfForms(v.key)) out.push({ key, kind: v.kind === 'stripped' ? 'stripped' : 'expanded' })
  }
  // Deduplicate, keeping the first (most faithful) kind for each key.
  const seen = new Set<string>()
  return out.filter((v) => (seen.has(v.key) ? false : (seen.add(v.key), true)))
}

/**
 * Words that name a level, a role found in almost every field, or a stage of
 * working life rather than an occupation. Typed on their own (seniority words
 * aside), they are not resolved to an occupation: the app asks for the field
 * and shows an example title that does resolve. Keys are normalised and
 * singular, as matchKey gives them.
 */
export const GENERAL_TITLES: Record<string, { kind: 'role' | 'stage'; example: string }> = {
  manager: { kind: 'role', example: 'Marketing Manager' },
  director: { kind: 'role', example: 'Marketing Director' },
  'vice president': { kind: 'role', example: 'Vice President of Sales' },
  'associate director': { kind: 'role', example: 'Associate Director of Marketing' },
  'deputy director': { kind: 'role', example: 'Deputy Director of Finance' },
  head: { kind: 'role', example: 'Head of Marketing' },
  executive: { kind: 'role', example: 'Account Executive' },
  officer: { kind: 'role', example: 'Loan Officer' },
  assistant: { kind: 'role', example: 'Administrative Assistant' },
  associate: { kind: 'role', example: 'Sales Associate' },
  partner: { kind: 'role', example: 'HR Business Partner' },
  representative: { kind: 'role', example: 'Sales Representative' },
  specialist: { kind: 'role', example: 'Marketing Specialist' },
  supervisor: { kind: 'role', example: 'Site Supervisor' },
  technician: { kind: 'role', example: 'Pharmacy Technician' },
  agent: { kind: 'role', example: 'Real Estate Agent' },
  consultant: { kind: 'role', example: 'Management Consultant' },
  coordinator: { kind: 'role', example: 'Project Coordinator' },
  administrator: { kind: 'role', example: 'Systems Administrator' },
  advisor: { kind: 'role', example: 'Financial Advisor' },
  analyst: { kind: 'role', example: 'Data Analyst' },
  lead: { kind: 'role', example: 'Sales Team Leader' },
  'team lead': { kind: 'role', example: 'Sales Team Leader' },
  'team leader': { kind: 'role', example: 'Sales Team Leader' },
  intern: { kind: 'stage', example: 'Graphic Designer' },
  student: { kind: 'stage', example: 'Graphic Designer' },
  graduate: { kind: 'stage', example: 'Graphic Designer' },
  trainee: { kind: 'stage', example: 'Graphic Designer' },
  apprentice: { kind: 'stage', example: 'Electrician' },
  volunteer: { kind: 'stage', example: 'Graphic Designer' },
  employee: { kind: 'stage', example: 'Graphic Designer' },
  worker: { kind: 'stage', example: 'Graphic Designer' },
  staff: { kind: 'stage', example: 'Graphic Designer' },
  freelancer: { kind: 'stage', example: 'Graphic Designer' },
  'self employed': { kind: 'stage', example: 'Graphic Designer' },
}

/** The general word a typed title comes down to, if it names no occupation by itself. */
export function generalTitle(query: string): { word: string; kind: 'role' | 'stage'; example: string } | null {
  for (const v of queryVariants(query)) {
    const g = GENERAL_TITLES[v.key]
    if (g) return { word: v.key, ...g }
  }
  return null
}

const FLAG_BONUS = (flags: number) =>
  flags & FLAGS.occupation
    ? 40
    : flags & FLAGS.curated
      ? 35
      : flags & FLAGS.reported
        ? 25
        : flags & FLAGS.alternate
          ? 10
          : 0

const KIND_PENALTY: Record<Variant['kind'], number> = { exact: 0, expanded: 5, stripped: 25 }

/** Scores one index key against one query variant; 0 means no match. */
export function scoreKey(key: string, q: string): number {
  if (key === q) return 1000
  const kt = key.split(' ')
  const qt = q.split(' ')
  if (key.startsWith(q + ' ') || (qt.length === 1 && key.startsWith(q))) {
    return 700 - 8 * (kt.length - qt.length)
  }
  // Every query token must match a distinct key token: whole tokens anywhere,
  // the last query token may be a prefix (the user may still be typing).
  const used = new Array(kt.length).fill(false)
  let inOrder = true
  let lastPos = -1
  for (let i = 0; i < qt.length; i++) {
    const tok = qt[i]
    const last = i === qt.length - 1
    let pos = -1
    for (let j = 0; j < kt.length; j++) {
      if (used[j]) continue
      if (kt[j] === tok || (last && tok.length >= 2 && kt[j].startsWith(tok))) {
        pos = j
        break
      }
    }
    if (pos < 0) return 0
    used[pos] = true
    if (pos < lastPos) inOrder = false
    lastPos = pos
  }
  return 450 + (inOrder ? 40 : 0) - 8 * (kt.length - qt.length)
}

/**
 * Words found in titles across every field. A near match on these alone
 * ('Head of Growth' and 'Head of workshop' share only 'head' and 'of') says
 * nothing about the work, so it does not count.
 */
const WEAK_TOKENS = new Set([
  'of', 'the', 'and', 'for', 'in', 'at', 'to', 'head', 'chief', 'vice', 'president', 'director', 'manager',
  'officer', 'senior', 'junior', 'lead', 'leader', 'team', 'assistant', 'associate', 'specialist',
  'coordinator', 'executive', 'staff', 'general',
])

/** Partial overlap used only when nothing matches every query token. */
function overlapScore(key: string, q: string): number {
  const qt = q.split(' ').filter((t) => t.length > 1)
  if (qt.length < 2) return 0
  const kt = new Set(key.split(' '))
  const hit = qt.filter((t) => kt.has(t)).length
  if (hit === 0 || hit < qt.length / 2) return 0
  const telling = qt.filter((t) => !WEAK_TOKENS.has(t))
  if (telling.length && !telling.some((t) => kt.has(t))) return 0
  return Math.round(200 * (hit / qt.length)) - 4 * Math.max(0, kt.size - hit)
}

export interface Suggestion {
  display: string
  key: string
  occ: number[]
  flags: number
  strong: number
  score: number
  variant: Variant['kind']
}

export interface SearchResult {
  suggestions: Suggestion[]
  /** True when only partial-overlap matches were found. */
  partial: boolean
  /** True when the best match needed seniority words removed. */
  strippedSeniority: boolean
}

export function searchRows(rows: IndexRow[], query: string, limit = 8): SearchResult {
  const variants = queryVariants(query)
  if (!variants.length) return { suggestions: [], partial: false, strippedSeniority: false }
  const best = new Map<string, Suggestion>()
  for (const row of rows) {
    const [display, key, occ, flags, strong] = row
    let top = 0
    let kind: Variant['kind'] = 'exact'
    for (const v of variants) {
      const s = scoreKey(key, v.key)
      if (!s) continue
      const total = s + FLAG_BONUS(flags) - KIND_PENALTY[v.kind]
      if (total > top) {
        top = total
        kind = v.kind
      }
    }
    if (top > 0) best.set(key, { display, key, occ, flags, strong, score: top, variant: kind })
  }
  let partial = false
  if (best.size === 0) {
    partial = true
    for (const row of rows) {
      const [display, key, occ, flags, strong] = row
      let top = 0
      let kind: Variant['kind'] = 'exact'
      for (const v of variants) {
        const s = overlapScore(key, v.key)
        if (!s) continue
        const total = s + Math.round(FLAG_BONUS(flags) / 2) - KIND_PENALTY[v.kind]
        if (total > top) {
          top = total
          kind = v.kind
        }
      }
      if (top > 0) best.set(key, { display, key, occ, flags, strong, score: top, variant: kind })
    }
  }
  const suggestions = [...best.values()]
    .sort((a, b) => b.score - a.score || a.display.length - b.display.length || a.display.localeCompare(b.display))
    .slice(0, limit)
  return { suggestions, partial, strippedSeniority: suggestions[0]?.variant === 'stripped' }
}

export interface Candidate {
  occ: number
  score: number
  via: string
}

/**
 * Ranks occupations for the 'closest occupation' picker. An occupation's
 * score is its best title's score, less a small penalty for its position
 * among that title's occupations (the build orders them by link strength).
 */
export function rankOccupations(suggestions: Suggestion[], limit = 8): Candidate[] {
  const out = new Map<number, Candidate>()
  for (const s of suggestions) {
    s.occ.forEach((o, i) => {
      const score = s.score - 15 * i
      const prev = out.get(o)
      if (!prev || score > prev.score) out.set(o, { occ: o, score, via: s.display })
    })
  }
  return [...out.values()].sort((a, b) => b.score - a.score || a.occ - b.occ).slice(0, limit)
}

export type Resolution =
  | { kind: 'direct'; occ: number; alternatives: number[]; title: string }
  | {
      kind: 'pick'
      candidates: Candidate[]
      title: string
      /** True when the title itself is used by several occupations; false when candidates were pooled from near matches. */
      exact: boolean
    }
  | { kind: 'none' }

/**
 * Decides what a chosen title leads to. A title linked strongly (by an
 * occupation's own O*NET title or a curated synonym) to exactly one
 * occupation goes straight to it, listing the other occupations that use the
 * title as alternatives. A title linked to several occupations, with no single
 * strong link, asks the user to choose the closest one.
 */
export function resolveSuggestion(s: Suggestion): Resolution {
  if (s.occ.length === 1) return { kind: 'direct', occ: s.occ[0], alternatives: [], title: s.display }
  if (s.strong === 1 && s.variant !== 'stripped') {
    return { kind: 'direct', occ: s.occ[0], alternatives: s.occ.slice(1, 7), title: s.display }
  }
  return { kind: 'pick', candidates: rankOccupations([s], 12), title: s.display, exact: true }
}

/** What free text (submitted without choosing a suggestion) leads to. */
export function resolveQuery(result: SearchResult): Resolution {
  const top = result.suggestions[0]
  if (!top) return { kind: 'none' }
  // An exact title match (even one found only after setting seniority words
  // aside) decides on its own occupations; looser matches pool candidates.
  if (top.score >= 1000 - KIND_PENALTY.stripped) return resolveSuggestion(top)
  return { kind: 'pick', candidates: rankOccupations(result.suggestions, 8), title: top.display, exact: false }
}

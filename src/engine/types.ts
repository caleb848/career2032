// Shapes of the versioned JSON files in public/data (built by
// scripts/data/build_dataset.py) and of the curated files in data/curated.

export type Gradient = 'g4' | 'g3' | 'g2' | 'g1' | 'min' | 'none'
export type UsGrowth = 'much_faster' | 'faster' | 'average' | 'slower' | 'little_change' | 'decline'
export type Flmc = 'strong_shortage' | 'moderate_shortage' | 'balance' | 'moderate_surplus' | 'strong_surplus'
export type WefList = 'fastest_growing' | 'fastest_declining' | 'largest_growth' | 'largest_decline'
export type Pathway = 'clear' | 'stretch' | 'limited'
export type TaskGroup = 'automation' | 'augmentation' | 'human'

/** [importance, level] on O*NET's scales; either may be null (suppressed). */
export type Rating = [number | null, number | null]

export interface Task {
  id: number
  text: string
  type: string
  im: number | null
  gwa: string[]
}

export interface EmergingTask {
  text: string
  category: string
  date: string
  source: string
}

export interface Technology {
  name: string
  category: string
  hot: boolean
  inDemand: boolean
}

export interface RelatedRef {
  code: string
  tier: string
  index: number
}

export interface Exposure {
  isco: string
  iscoTitle: string
  gradient: Gradient
  mean: number
  sd: number
  /** 'group': the ESCO–O*NET crosswalk maps the occupation to this unit group directly; 'majority': most of its ESCO occupation rows point here. */
  via: 'group' | 'majority'
  /** Crosswalk rows linking the occupation to this group (the same count as in `others`). */
  links: number
  others: { isco: string; iscoTitle: string; gradient: Gradient; links: number }[]
}

export interface UsRecord {
  growth: UsGrowth | null
  growthLabel: string | null
  employment: number | null
  employmentYear: number | null
  period: string | null
  soc: string
  socTitle: string
  socLevel: boolean
}

export interface CaCandidate {
  noc: string
  title: string
  flmc: Flmc | null
  employment2025: number | null
  growthPct: number | null
  titleShare: number
  matchedTitles: string[]
  concordance: boolean
  concordanceNotes: string[]
  viaNoc2016: string[]
  nocSplit: boolean
}

export interface CaRecord {
  soc: string
  method: 'title' | 'concordance'
  /** Combined weight of the O*NET titles that matched NOC example titles (own title 3, reported 2, alternate 1). */
  titleWeight: number
  candidates: CaCandidate[]
  more: number
}

export interface GbRecord {
  group: string
  share: number
  method: 'title' | 'isco'
  matchedTitles: number
  /** Combined weight of the O*NET titles that matched the ONS coding index; below 3 the ISCO route decides. */
  titleWeight: number
  alternatives: { group: string; share: number }[]
  unitGroups: { code: string; title: string }[]
}

export interface WefSignal {
  role: string
  match: 'direct' | 'member' | 'partial'
  lists: WefList[]
  pathway: Pathway | null
  deployment: string | null
  statements: string[]
}

export interface OccDetail {
  code: string
  slug: string
  title: string
  description: string
  soc: string
  socTitle: string
  family: string
  jobZone: number | null
  tasks: Task[]
  emergingTasks: EmergingTask[]
  skills: Record<string, Rating>
  knowledge: Record<string, Rating>
  workActivities: Record<string, Rating>
  workStyles: Record<string, Rating>
  technology: Technology[]
  technologyCount: number
  related: RelatedRef[]
  exposure: Exposure | null
  national: { US?: UsRecord; CA?: CaRecord; GB?: GbRecord }
  wef: WefSignal[]
  /** Present when O*NET has not yet rated this occupation: ratings averaged from related occupations. */
  ratingsFrom?: { codes: string[]; parts: string[] }
}

/** Compact per-occupation summary from occupations.json. */
export interface OccSummary {
  c: string
  t: string
  s: string
  z: number | null
  x: Gradient | null
  us: UsGrowth | null
  ca: Flmc[]
  gb: string | null
  w: WefList[]
  p: Pathway | null
  k: string[]
}

export interface SourceRecord {
  id: string
  name: string
  publisher: string
  published: string | null
  publishedLabel?: string
  geography: string
  period: string | null
  landing: string
  licence: string
  licenceUrl: string | null
  attribution: string
  usedFor: string
  redistributed: boolean
}

export interface UkGroup {
  group: string
  title: string
  jobs2025: number
  jobs2035: number
  changePct: number
}

export interface WefStatement {
  id: string
  text: string
  page: number
  roles?: string[]
}

export interface WefCurated {
  source: {
    id: string
    title: string
    publisher: string
    published: string
    publishedLabel: string
    url: string
    pdfUrl: string
    forecastPeriod: string
    geography: string
    method: string
    licence: string
  }
  roleLists: Record<WefList, { label: string; figure: string; page: number; roles: string[] }>
  pathways: {
    definitionsPage: number
    figurePage: number
    classes: Record<Pathway, { label: string; definition: string; roles: string[] }>
    statements: WefStatement[]
  }
  aiDeployment: {
    models: Record<string, string>
    roleExamples: { model: string; roles: string[]; page: number }[]
    familyStatements: { socMajor: string[]; family: string; text: string; page: number }[]
  }
  skillTrends: {
    page: number
    top10: string[]
    rising: string[]
    mixed: string[]
    programmingNote: { text: string; page: number }
  }
  economyProfiles: { profiles: Record<string, [number, number]>; names: Record<string, string> }
}

export interface Meta {
  version: string
  builtFrom: string
  counts: Record<string, number>
  sources: SourceRecord[]
  elements: Record<string, string>
  gwas: Record<string, string>
  jobZones: Record<string, string>
  socMajor: Record<string, string>
  ukGroups: Record<string, UkGroup>
  nationalAverages: {
    CA: { label: string; employment2025: number; growth: number; growthPct: number } | null
    GB: { label: string; jobs2025: number; jobs2035: number; changePct: number }
  }
  growthLabels: Record<UsGrowth, string>
  flmcLabels: Record<Flmc, string>
  ilo: {
    labels: Record<Gradient, string>
    tablePages: number[]
    printedPageOffset: number
    rulesTable: { table: string; printedPage: number }
  }
  wef: WefCurated
  unmappedWefRoles: string[]
}

export interface Country {
  code: string
  name: string
  aliases?: string[]
  national?: { source: string; grain: 'occupation' | 'unit-group' | 'sub-major-group' }
  wefProfile?: { pages: [number, number]; name: string }
  services?: { name: string; url: string }[]
  note?: string
}

export interface TaskRules {
  groups: Record<TaskGroup, { label: string; short: string; description: string }>
  gwa: Record<string, [TaskGroup, string]>
  verbs: Record<TaskGroup, string[]>
  tieOrder: TaskGroup[]
}

export interface SkillResource {
  title: string
  provider: string
  url: string
  cost: string
  jurisdiction?: string[]
}

export interface SkillDef {
  id: string
  name: string
  mode: 'onet' | 'exposure' | 'foundation'
  elements: string[]
  /** O*NET-SOC code prefixes the skill is limited to, when the linked elements cannot tell its work apart from unrelated work. */
  scope?: string[]
  approx?: boolean
  techPattern?: string
  why: string
  develop: string[]
  resources: SkillResource[]
}

export interface PlanAction {
  text: string
  alt?: string
}

export interface PlanFamily {
  id: string
  label: string
  socMajor: string[]
  learn: PlanAction[]
  practise: PlanAction[]
  demonstrate: PlanAction[]
}

export interface PlanTemplates {
  phases: { id: 'learn' | 'practise' | 'demonstrate'; days: string; title: string; intent: string }[]
  families: PlanFamily[]
}

// Section E: 90-day plan from the family template in data/curated/plan_templates.json.
import { lowerFirst, truncateWords } from './format'
import type { SkillsResult } from './skills'
import type { TaskGroups } from './tasks'
import type { RelatedView } from './related'
import type { OccDetail, PlanFamily, PlanTemplates } from './types'

export interface PlanPhase {
  id: 'learn' | 'practise' | 'demonstrate'
  days: string
  title: string
  intent: string
  actions: string[]
}

export interface Plan {
  family: { id: string; label: string }
  phases: PlanPhase[]
}

export function familyFor(occ: OccDetail, templates: PlanTemplates): PlanFamily {
  return (
    templates.families.find((f) => f.socMajor.includes(occ.family)) ??
    templates.families.find((f) => f.id === 'general')!
  )
}

export function fillSlots(text: string, slots: Record<string, string | undefined>): string | null {
  let missing = false
  const out = text.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = slots[k]
    if (!v) missing = true
    return v ?? ''
  })
  return missing ? null : out
}

export function buildPlan(
  occ: OccDetail,
  templates: PlanTemplates,
  skills: SkillsResult,
  tasks: TaskGroups,
  related: RelatedView[],
  service: string,
): Plan {
  const fam = familyFor(occ, templates)
  const lower = (s: string | undefined) => (s ? lowerFirst(s) : s)
  const top = (g: keyof TaskGroups['groups']) => {
    const t = tasks.groups[g][0]
    return t ? truncateWords(t.text.replace(/\.$/, ''), 90) : undefined
  }
  const tech = occ.technology.filter((t) => t.hot || t.inDemand)
  const slots: Record<string, string | undefined> = {
    occupation: occ.title,
    skill1: lower(skills.picks[0]?.def.name),
    skill2: lower(skills.picks[1]?.def.name),
    skill3: lower(skills.picks[2]?.def.name),
    tech1: tech[0]?.name,
    tech2: tech[1]?.name,
    autoTask: top('automation'),
    augTask: top('augmentation'),
    humanTask: top('human'),
    related1: related[0]?.occ.t,
    service,
  }
  const phases: PlanPhase[] = templates.phases.map((p) => {
    const actions = fam[p.id]
      .map((a) => fillSlots(a.text, slots) ?? (a.alt ? fillSlots(a.alt, slots) : null))
      .filter((a): a is string => !!a)
    return { ...p, actions }
  })
  return { family: { id: fam.id, label: fam.label }, phases }
}

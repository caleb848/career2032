// Section B: task groups. Each O*NET task is grouped by the generalized work
// activities (GWAs) its detailed work activities belong to, using the
// transparent rules in data/curated/task_rules.json. Groups are qualitative:
// the UI shows task lists and counts, never shares of working time.
import type { ExposureView } from './outlook'
import type { OccDetail, Task, TaskGroup, TaskRules } from './types'

export interface ClassifiedTask extends Task {
  group: TaskGroup
  /** GWAs behind the decision, with the group each points to. */
  basis: { gwa: string; name: string; group: TaskGroup }[]
  decidedBy: 'activities' | 'verb' | 'tie-order'
}

export interface TaskGroups {
  groups: Record<TaskGroup, ClassifiedTask[]>
  total: number
  order: TaskGroup[]
}

export function firstVerb(text: string): string {
  const m = text.toLowerCase().match(/[a-z]+/)
  return m ? m[0] : ''
}

export function classifyTask(task: Task, rules: TaskRules, gwaNames: Record<string, string>): ClassifiedTask {
  const basis = task.gwa
    .filter((g) => rules.gwa[g])
    .map((g) => ({ gwa: g, name: gwaNames[g] ?? g, group: rules.gwa[g][0] }))
  const votes: Record<TaskGroup, number> = { automation: 0, augmentation: 0, human: 0 }
  for (const b of basis) votes[b.group]++
  const max = Math.max(votes.automation, votes.augmentation, votes.human)
  let leaders = (Object.keys(votes) as TaskGroup[]).filter((g) => votes[g] === max && max > 0)
  let decidedBy: ClassifiedTask['decidedBy'] = 'activities'
  if (leaders.length !== 1) {
    const verb = firstVerb(task.text)
    const pool = leaders.length ? leaders : rules.tieOrder
    const byVerb = pool.filter((g) => rules.verbs[g].includes(verb))
    if (byVerb.length === 1) {
      leaders = byVerb
      decidedBy = 'verb'
    } else {
      leaders = [rules.tieOrder.find((g) => pool.includes(g))!]
      decidedBy = 'tie-order'
    }
  }
  return { ...task, group: leaders[0], basis, decidedBy }
}

export function groupTasks(occ: OccDetail, rules: TaskRules, gwaNames: Record<string, string>): TaskGroups {
  const groups: Record<TaskGroup, ClassifiedTask[]> = { automation: [], augmentation: [], human: [] }
  const classified = occ.tasks.map((t) => classifyTask(t, rules, gwaNames))
  for (const t of classified) groups[t.group].push(t)
  for (const g of Object.keys(groups) as TaskGroup[]) {
    groups[g].sort((a, b) => (b.im ?? 0) - (a.im ?? 0) || a.id - b.id)
  }
  return { groups, total: classified.length, order: ['automation', 'augmentation', 'human'] }
}

export type TransformationKind = 'human-centred' | 'human-centred-ai-assisted' | 'augmentation' | 'routine-exposed' | 'routine-physical'

export interface Transformation {
  kind: TransformationKind
  label: string
  summary: string
  largest: TaskGroup
  counts: Record<TaskGroup, number>
}

const TRANSFORMATION_LABEL: Record<TransformationKind, string> = {
  'human-centred': 'Human-centred work, light AI change',
  'human-centred-ai-assisted': 'Human-centred work with AI-assisted parts',
  augmentation: 'Augmentation: AI assists much of the work',
  'routine-exposed': 'Routine parts open to automation',
  'routine-physical': 'Routine tasks, mainly process or physical automation',
}

/**
 * Career2032's descriptive reading of how the occupation's work may change.
 * Rule: find the largest task group (ties resolved human > augmentation >
 * automation), then qualify it by the ILO exposure gradient (Gradient 1 or
 * above counts as exposed). Documented in METHODOLOGY.md.
 */
export function transformation(tg: TaskGroups, exposure: ExposureView | null): Transformation {
  const counts = {
    automation: tg.groups.automation.length,
    augmentation: tg.groups.augmentation.length,
    human: tg.groups.human.length,
  }
  const order: TaskGroup[] = ['human', 'augmentation', 'automation']
  const largest = order.reduce((a, b) => (counts[b] > counts[a] ? b : a))
  const exposed = exposure ? exposure.level >= 2 : false
  let kind: TransformationKind
  if (largest === 'human') kind = exposed ? 'human-centred-ai-assisted' : 'human-centred'
  else if (largest === 'augmentation') kind = 'augmentation'
  else kind = exposed ? 'routine-exposed' : 'routine-physical'
  const expText = exposure
    ? `the ILO classes its occupational group as “${exposure.iloLabel}”${exposure.iloDescription.toLowerCase() === exposure.iloLabel.toLowerCase() ? '' : ` (${exposure.iloDescription.toLowerCase()})`}`
    : 'no ILO exposure classification is linked to it'
  const groupText: Record<TaskGroup, string> = {
    human: 'more dependent on human expertise',
    augmentation: 'likely to be enhanced by AI',
    automation: 'more susceptible to automation',
  }
  const tied = order.filter((g) => g !== largest && counts[g] === counts[largest])
  const lead = tied.length
    ? `This occupation's O*NET tasks are as often “${groupText[largest]}” as “${groupText[tied[0]]}”`
    : `More of this occupation's O*NET tasks are “${groupText[largest]}” than fall in either other group`
  const summary = `${lead}, and ${expText}.`
  return { kind, label: TRANSFORMATION_LABEL[kind], summary, largest, counts }
}

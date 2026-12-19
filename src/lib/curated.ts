// Curated rule files that ship inside the results chunk. They are small,
// versioned with the code, and documented in METHODOLOGY.md.
import plansFile from '../../data/curated/plan_templates.json'
import skillsFile from '../../data/curated/skills_library.json'
import taskRulesFile from '../../data/curated/task_rules.json'
import type { Curated } from '../engine/report'
import type { PlanTemplates, SkillDef, TaskRules } from '../engine/types'

export const CURATED: Curated = {
  taskRules: taskRulesFile as unknown as TaskRules,
  skills: (skillsFile as unknown as { skills: SkillDef[] }).skills,
  plans: plansFile as unknown as PlanTemplates,
}

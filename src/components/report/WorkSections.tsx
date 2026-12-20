// Sections B to E: tasks, skills, career moves and the 90-day plan.
import { elementInText, importanceLabel, listJoin } from '../../engine/format'
import { wefPdfPage, type Report } from '../../engine/report'
import { bandText } from '../../engine/skills'
import type { ClassifiedTask } from '../../engine/tasks'
import type { Meta, TaskGroup, TaskRules } from '../../engine/types'
import { Link } from '../../lib/router'
import { resultPath } from '../../lib/urls'
import { GroupKey, TaskUnits } from '../charts/Charts'
import { Disclosure } from '../Disclosure'
import { EvidenceGlyph } from '../EvidenceGlyph'
import { Icon } from '../Icon'
import { Section, SubHeading } from './SectionShell'

const GROUPS: TaskGroup[] = ['automation', 'augmentation', 'human']

/* ---------- B. Tasks ---------- */

function TaskItem({ t }: { t: ClassifiedTask }) {
  const basis = [...new Set(t.basis.filter((b) => b.group === t.group).map((b) => b.name))].slice(0, 2)
  return (
    <li className="py-2.5">
      <p className="text-ink">{t.text}</p>
      <p className="mt-0.5 text-[0.8125rem] text-ink-3">
        Rated {importanceLabel(t.im)}
        {basis.length > 0 && ` · work activity: ${listJoin(basis)}`}
        {t.decidedBy === 'verb' && ' · grouped by its main verb'}
      </p>
    </li>
  )
}

function TaskGroupBlock({ group, tasks, rules }: { group: TaskGroup; tasks: ClassifiedTask[]; rules: TaskRules }) {
  const g = rules.groups[group]
  const first = tasks.slice(0, 4)
  const rest = tasks.slice(4)
  return (
    <div className="border-t border-rule pt-5">
      <h3 className="flex items-baseline gap-2.5 text-[1.1875rem] leading-snug font-semibold text-ink">
        <span>
          <GroupKey group={group} size={12} />
        </span>
        <span>
          {g.label}{' '}
          <span className="ml-1 font-sans text-[0.9375rem] font-normal whitespace-nowrap text-ink-3 tabular-nums">
            {tasks.length} task{tasks.length === 1 ? '' : 's'}
          </span>
        </span>
      </h3>
      <p className="measure mt-1 text-[0.9375rem] text-ink-2">{g.description}</p>
      {tasks.length === 0 ? (
        <p className="mt-3 text-[0.9375rem] text-ink-3">None of this occupation's O*NET tasks fall in this group.</p>
      ) : (
        <>
          <ul className="measure mt-2 divide-y divide-rule/70">
            {first.map((t) => (
              <TaskItem key={t.id} t={t} />
            ))}
          </ul>
          {rest.length > 0 && (
            <Disclosure summary={`Show ${rest.length} more`} className="mt-1">
              <ul className="measure divide-y divide-rule/70">
                {rest.map((t) => (
                  <TaskItem key={t.id} t={t} />
                ))}
              </ul>
            </Disclosure>
          )}
        </>
      )}
    </div>
  )
}

export function TasksSection({ r, rules }: { r: Report; rules: TaskRules }) {
  const notes = r.evidence.filter((e) => e.section === 'B')
  const labels = { automation: rules.groups.automation.short, augmentation: rules.groups.augmentation.short, human: rules.groups.human.short }
  return (
    <Section
      id="tasks"
      title="Tasks"
      notes={notes}
      intro={
        <p>
          O*NET describes this occupation with {r.tasks.total} task statements. Career2032 sorts each one by the kind of work activity it
          involves, using published rules. These are qualitative groups: they show where AI is likely to change the work, not what share of
          anyone's time it takes.
        </p>
      }
    >
      <TaskUnits
        total={r.tasks.total}
        labels={labels}
        groups={GROUPS.map((g) => ({ group: g, tasks: r.tasks.groups[g] }))}
      />
      <div className="space-y-8">
        {[...GROUPS].reverse().map((g) => (
          <TaskGroupBlock key={g} group={g} tasks={r.tasks.groups[g]} rules={rules} />
        ))}
      </div>
      {r.occ.emergingTasks.length > 0 && (
        <>
          <SubHeading>New tasks O*NET has recorded</SubHeading>
          <ul className="measure list-disc space-y-1.5 pl-5 text-ink-2">
            {r.occ.emergingTasks.slice(0, 6).map((t) => (
              <li key={t.text}>
                {t.text} <span className="text-[0.8125rem] text-ink-3">({t.category.toLowerCase()} task, {t.date})</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  )
}

/* ---------- C. Skills ---------- */

export function SkillsSection({ r, meta }: { r: Report; meta: Meta }) {
  const notes = r.evidence.filter((e) => e.section === 'C')
  const page = meta.wef.skillTrends.page
  return (
    <Section
      id="skills"
      title="Skills to build"
      notes={notes}
      intro={
        <p>
          {r.skills.picks.length} skills to prioritise, in order. Each combines how important the skill is in this occupation (O*NET) with
          how fast surveyed employers expect its use to grow by 2032 (WEF).
        </p>
      }
    >
      <ol className="border-b border-rule">
        {r.skills.picks.map((p, i) => (
          <li key={p.def.id} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 border-t border-rule py-6 sm:grid-cols-[2.5rem_minmax(0,1fr)]">
            <span className="pt-0.5 font-serif text-[1.375rem] leading-none text-ink-3 tabular-nums" aria-hidden="true">
              {i + 1}
            </span>
            <div className="measure min-w-0">
              <h3 className="text-[1.3125rem] leading-snug font-semibold text-ink">
                <span className="sr-only">Priority {i + 1}: </span>
                {p.def.name}
              </h3>
              <p className="mt-1 text-[0.875rem] text-ink-3">{bandText(p.band, p.rank, page)}</p>
              <p className="mt-3 text-ink">{p.def.why}</p>
              {p.evidence.length > 0 && (
                <p className="mt-2 text-[0.9375rem] text-ink-2">
                  In this occupation O*NET rates{' '}
                  {listJoin(p.evidence.map((e) => `${elementInText(e.name)} as ${e.label}`))}
                  {r.occ.ratingsFrom ? ' (averaged from related occupations)' : ''}.
                </p>
              )}
              {p.exposureNote && <p className="mt-2 text-[0.9375rem] text-ink-2">{p.exposureNote}</p>}
              <Disclosure summary="How to build it" className="mt-3">
                <div className="space-y-4 pt-3">
                  <ul className="list-disc space-y-1.5 pl-5 text-[0.9375rem] text-ink-2">
                    {p.def.develop.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                  {p.tools.length > 0 && (
                    <p className="text-[0.9375rem] text-ink-2">
                      <span className="font-semibold text-ink">Tools used in this occupation: </span>
                      {listJoin(p.tools.map((t) => (t.hot ? `${t.name} (hot technology)` : t.name)))}.
                    </p>
                  )}
                  <div>
                    <p className="text-[0.9375rem] font-semibold text-ink">Learning resources</p>
                    <ul className="mt-1 space-y-1.5 text-[0.9375rem]">
                      {p.resources.map((res) => (
                        <li key={res.url}>
                          <a href={res.url} target="_blank" rel="noopener">
                            {res.title}
                          </a>{' '}
                          <span className="text-ink-3">
                            · {res.provider} · {res.cost}
                            {res.jurisdiction ? ` · ${res.jurisdiction.join(', ')}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Disclosure>
            </div>
          </li>
        ))}
      </ol>
      {r.skills.foundations.length > 0 && (
        <p className="measure mt-6 text-[0.9375rem] text-ink-2">
          <span className="font-semibold text-ink">Valued in every occupation: </span>
          {listJoin(r.skills.foundations.map((f) => f.def.name.toLowerCase()))}. Employers rank these among the skills they expect to grow
          most, but they are personal qualities rather than skills to schedule, so they sit outside the list above.
        </p>
      )}
      <p className="measure mt-3 text-[0.8125rem] text-ink-3">
        Links go to free or low-cost courses and guides checked on 19 December 2026. Career2032 has no relationship with any provider.
      </p>
    </Section>
  )
}

/* ---------- D. Career moves ---------- */

const CLOSENESS_LABEL = { 'very close': 'Very close match', close: 'Close match', distant: 'Related' } as const

export function CareerSection({ r, meta }: { r: Report; meta: Meta }) {
  const notes = r.evidence.filter((e) => e.section === 'D')
  const pw = r.global.pathway
  const name = (id: string) => elementInText(meta.elements[id] ?? id)
  const unrated = !!r.occ.ratingsFrom
  return (
    <Section
      id="career"
      title="Career moves"
      notes={notes}
      intro={
        <p>
          Where your experience could take you. Published transition evidence comes first; the related occupations below are O*NET's
          similarity rankings with Career2032's reading of the skills they share.
        </p>
      }
    >
      <SubHeading>Published transition evidence</SubHeading>
      <div className="measure space-y-3 text-ink-2">
        {pw ? (
          <>
            <p>
              The WEF classes “{pw.role}” as having <span className="font-semibold text-ink">{pw.label.toLowerCase()}</span>: {pw.definition}{' '}
              (
              <a href={wefPdfPage(meta, pw.definitionsPage)} target="_blank" rel="noopener">
                Table 4.2, p.{pw.definitionsPage}
              </a>
              ;{' '}
              <a href={wefPdfPage(meta, pw.figurePage)} target="_blank" rel="noopener">
                Figure 4.7, p.{pw.figurePage}
              </a>
              )
            </p>
            {r.global.pathwayStatements.map((s) => (
              <p key={s.text}>
                {s.text}{' '}
                <a href={wefPdfPage(meta, s.page)} target="_blank" rel="noopener">
                  (p.{s.page})
                </a>
              </p>
            ))}
          </>
        ) : (
          <p>
            The WEF's transition analysis covers a set of declining roles; it does not classify pathways for this occupation. The related
            occupations below are not published transition evidence.
          </p>
        )}
      </div>

      <SubHeading>Related occupations</SubHeading>
      {unrated && (
        <p className="measure mb-3 text-[0.9375rem] text-ink-2">
          O*NET has not yet rated this occupation's skills, so shared strengths cannot be compared; the similarity ranking still applies.
        </p>
      )}
      {r.related.length === 0 ? (
        <p className="measure text-ink-2">O*NET lists no related occupations for this one.</p>
      ) : (
        <ul className="measure divide-y divide-rule border-y border-rule">
          {r.related.map((rel) => (
            <li key={rel.occ.c} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <Link href={resultPath(rel.occ.s, r.country.code)} className="text-[1.0625rem] font-semibold">
                  {rel.occ.t}
                </Link>
                <span className="text-[0.875rem] text-ink-3">
                  {CLOSENESS_LABEL[rel.closeness]} · O*NET rank {rel.index}
                </span>
              </div>
              {rel.plausible && (
                <p className="mt-1.5 flex items-center gap-1.5 text-[0.875rem] font-semibold text-ink-2">
                  <EvidenceGlyph kind="analysis" /> Plausible move
                </p>
              )}
              {rel.outlook && (
                <p className="mt-1.5 text-[0.9375rem] text-ink-2">
                  Outlook in {r.country.name}: {rel.outlook.label}
                </p>
              )}
              {!unrated && rel.shared.length > 0 && (
                <p className="mt-1 text-[0.9375rem] text-ink-2">
                  Shared strengths: {listJoin(rel.shared.slice(0, 3).map(name))}.
                </p>
              )}
              {!unrated && rel.gaps.length > 0 && (
                <p className="mt-1 text-[0.9375rem] text-ink-2">To build: {listJoin(rel.gaps.slice(0, 3).map(name))}.</p>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="measure mt-3 text-[0.8125rem] text-ink-3">
        “Plausible move” is Career2032 analysis: the occupation is a very close or close match, needs no more than one extra level of
        preparation (O*NET Job Zone), and shares at least half of its key skills and knowledge areas with this one. It is not a
        published transition rate.
      </p>
    </Section>
  )
}

/* ---------- E. 90-day plan ---------- */

export function PlanSection({ r, onPrint }: { r: Report; onPrint: () => void }) {
  const notes = r.evidence.filter((e) => e.section === 'E')
  return (
    <Section
      id="plan"
      title="Your 90-day plan"
      notes={notes}
      intro={
        <p>
          A starting plan for {r.plan.family.label.toLowerCase()}, filled in with this occupation's tasks, skills and tools. Adapt the steps
          to your situation.
        </p>
      }
    >
      <ol className="border-b border-rule">
        {r.plan.phases.map((p) => (
          <li key={p.id} className="grid gap-x-6 gap-y-2 border-t border-rule py-6 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
            <p className="font-sans text-[0.9375rem] font-semibold text-accent-strong tabular-nums">{p.days}</p>
            <div className="measure">
              <h3 className="text-[1.3125rem] leading-snug font-semibold text-ink">{p.title}</h3>
              <p className="mt-1 text-ink-2">{p.intent}</p>
              <ul className="mt-3 space-y-2">
                {p.actions.map((a) => (
                  <li key={a} className="grid grid-cols-[1rem_minmax(0,1fr)] gap-2 text-ink">
                    <span aria-hidden="true" className="mt-[0.6rem] block h-1.5 w-1.5 rounded-full bg-accent" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      <div className="no-print mt-5 flex flex-wrap gap-3">
        <button type="button" className="btn btn-quiet" onClick={onPrint}>
          <Icon name="print" size={18} /> Print or save the plan as PDF
        </button>
      </div>
    </Section>
  )
}

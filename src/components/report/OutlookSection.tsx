// Section A: outlook. Employment outlook, employer expectations and AI exposure
// stay separate; nothing is folded into a score.
import { fmtInt, lowerFirst, sentenceCase } from '../../engine/format'
import { COPS_SMALL_GROUP, concordanceScope, GRADIENT_ORDER, type CaOutlook, type GbOutlook, type UsOutlook } from '../../engine/outlook'
import { wefPdfPage, type Report } from '../../engine/report'
import type { Flmc, Meta, UsGrowth } from '../../engine/types'
import { DirectionMark, DotPlot, StepScale, type DotRow } from '../charts/Charts'
import { Icon } from '../Icon'
import { Section, SubHeading } from './SectionShell'

const sentence = sentenceCase
const BLS_ORDER: UsGrowth[] = ['decline', 'little_change', 'slower', 'average', 'faster', 'much_faster']
const FLMC_ORDER: Flmc[] = ['strong_surplus', 'moderate_surplus', 'balance', 'moderate_shortage', 'strong_shortage']
const shortBls = (l: string) => l.replace(/\s*\(.*\)$/, '')

function UsDetail({ n, meta }: { n: UsOutlook; meta: Meta }) {
  return (
    <>
      <StepScale
        label={`U.S. Bureau of Labor Statistics projection, 2025 to 2035: ${n.growthLabel}.`}
        steps={BLS_ORDER.map((g) => ({ id: g, label: shortBls(meta.growthLabels[g]) }))}
        selected={n.growth}
        startLabel="Decline"
        endLabel="Much faster than average"
      />
      <p className="measure text-ink-2">
        The BLS projects employment {n.socLevel ? `in the broader occupation “${n.socTitle}” ` : ''}to change “{n.growthLabel}” between 2025
        and 2035{n.employment ? `, from about ${fmtInt(n.employment)} jobs in ${n.employmentYear}` : ''}.
        {n.socLevel && ' BLS publishes projections for that broader group, which includes this occupation.'}
      </p>
    </>
  )
}

function CaDetail({ n, meta }: { n: CaOutlook; meta: Meta }) {
  const linked = [...(n.primary ? [n.primary] : []), ...n.linked].filter((c) => c.growthPct != null).slice(0, 4)
  const rows: DotRow[] = linked.map((c) => {
    // A concordance link says which part of the occupation it covers, so that
    // "Interior designers" next to project managers reads as intended.
    const scope = c.role === 'concordance' ? concordanceScope(c.concordanceNotes) : null
    return {
      key: c.noc,
      label: c.title,
      sub: `NOC ${c.noc}${c.flmc ? ` · ${sentence(meta.flmcLabels[c.flmc])}` : ''}${c.role === 'concordance' ? ` · linked through the concordance${scope ? `, ${scope}` : ''}` : ''}`,
      value: c.growthPct!,
      emphasis: n.primary ? c.role === 'primary' : true,
    }
  })
  const main = n.primary
  const noFigure = !!main && main.growthPct == null
  if (noFigure) for (const r of rows) r.emphasis = false
  return (
    <>
      {/* The headline note already says that the main unit group has no projection. */}
      {noFigure && rows.length > 0 && (
        <p className="measure mt-4 text-ink-2">
          Other unit groups linked to this occupation are shown for context; they do not describe it directly.
        </p>
      )}
      {rows.length > 0 && (
        <DotPlot
          rows={rows}
          reference={n.average != null ? { label: 'All occupations', value: n.average } : null}
          label={`COPS projected employment change 2025 to 2035: ${rows.map((r) => `${r.label} ${r.value}%`).join('; ')}${n.average != null ? `; all occupations ${n.average}%` : ''}.`}
        />
      )}
      {main?.flmc && (
        <>
          <p className="mt-6 font-semibold text-ink">Expected labour market conditions, 2026–2035</p>
          <StepScale
            label={`COPS assessment for NOC ${main.noc}: ${meta.flmcLabels[main.flmc]}.`}
            steps={FLMC_ORDER.map((f) => ({ id: f, label: sentence(meta.flmcLabels[f]) }))}
            selected={main.flmc}
            startLabel="Surplus: more job seekers than openings"
            endLabel="Shortage: more openings than job seekers"
          />
        </>
      )}
      {!noFigure && (
        <p className="measure text-ink-2">
          {n.confidence === 'high' &&
            `Canadian job titles for NOC ${main?.noc} match this occupation closely, so the projection applies with high confidence.`}
          {n.confidence === 'medium' &&
            `Most matching Canadian job titles fall in NOC ${main?.noc}; others fall in the unit groups also shown. Treat the figure as a close but not exact match.`}
          {main && main.employment2025 != null && main.employment2025 < COPS_SMALL_GROUP &&
            ` NOC ${main.noc} is a small unit group, about ${fmtInt(main.employment2025)} workers in 2025, and COPS rounds its figures to the nearest 100 jobs, so treat the percentage as approximate.`}
          {n.confidence === 'low' &&
            (n.method === 'concordance'
              ? 'No Canadian example job title matches this occupation closely, so these are the NOC unit groups linked to it through Statistics Canada’s official concordance. Read them as a range rather than one answer.'
              : 'Matching Canadian job titles are spread across several unit groups, so read these projections as a range rather than one answer.')}
        </p>
      )}
    </>
  )
}

function GbDetail({ n }: { n: GbOutlook }) {
  const alts = n.confidence === 'high' ? [] : n.alternatives.slice(0, 2)
  const byTitle = n.method === 'title'
  const shareOf = byTitle ? 'of matched titles' : 'of the linked evidence'
  const rows: DotRow[] = [
    {
      key: n.group.code,
      label: n.group.title,
      sub: `SOC 2020 group ${n.group.code} · ${Math.round(n.group.share * 100)}% ${shareOf}`,
      value: n.group.changePct,
      emphasis: true,
    },
    ...alts.map((a) => ({
      key: a.code,
      label: a.title,
      sub: `SOC 2020 group ${a.code} · ${Math.round(a.share * 100)}% ${shareOf}`,
      value: a.changePct,
      emphasis: false,
    })),
  ]
  return (
    <>
      <DotPlot
        rows={rows}
        reference={{ label: 'All occupations', value: n.average }}
        label={`Skills Imperative 2035 projected change in jobs 2025 to 2035: ${rows.map((r) => `${r.label} ${r.value}%`).join('; ')}; all occupations ${n.average}%.`}
      />
      <p className="measure text-ink-2">
        UK projections are published for broad occupational groups, not single occupations, so this is the outlook for the whole of
        group {n.group.code}.
        {n.unitGroups.length > 0 &&
          ` Within it, this occupation's ${byTitle ? 'titles fall' : 'linked evidence falls'} mostly in ${n.unitGroups.map((u) => `${u.title} (${u.code})`).join(', ')}.`}
        {!byTitle && ' Too few of its job titles match the ONS coding index, so the link comes from its international ISCO-08 groups.'}
        {n.confidence !== 'high' &&
          (n.confidence === 'medium'
            ? byTitle
              ? ' Some matching UK titles fall in other groups, also shown.'
              : ' Some of the evidence points to other groups, also shown.'
            : byTitle
              ? ' Matching UK titles are spread across groups, so read these as a range.'
              : ' The evidence is spread across groups, so read these as a range.')}
      </p>
    </>
  )
}

export function OutlookSection({ r, meta }: { r: Report; meta: Meta }) {
  const notes = r.evidence.filter((e) => e.section === 'A')
  const g = r.global
  const x = r.exposure
  const wef = meta.wef
  return (
    <Section id="outlook" title="Outlook" notes={notes}>
      <div className="measure">
        <p className="flex items-center gap-3.5 text-[1.75rem] leading-tight font-semibold tracking-[-0.01em] text-ink sm:text-[2rem]">
          <DirectionMark direction={r.headline.direction} />
          {r.headline.label}
        </p>
        <p className="mt-3 text-ink-2">{r.headline.note}</p>
      </div>

      {r.national?.country === 'US' && <UsDetail n={r.national} meta={meta} />}
      {r.national?.country === 'CA' && <CaDetail n={r.national} meta={meta} />}
      {r.national?.country === 'GB' && <GbDetail n={r.national} />}

      <SubHeading>What large employers expect worldwide</SubHeading>
      <div className="measure space-y-3 text-ink-2">
        {g.roles.length > 0 ? (
          <ul className="space-y-3">
            {g.roles.map((role) => (
              <li key={role.role}>
                <span className="font-semibold text-ink">“{role.role}”</span>
                {role.lists.length > 0 ? (
                  <>
                    {' '}
                    is{' '}
                    {role.lists.map((l, i) => (
                      <span key={l.list}>
                        {i > 0 && ', and '}
                        {l.label.charAt(0).toLowerCase() + l.label.slice(1)} (
                        <a href={wefPdfPage(meta, l.page)} target="_blank" rel="noopener">
                          {l.figure}, p.{l.page}
                        </a>
                        )
                      </span>
                    ))}
                    , for 2027–2032.
                  </>
                ) : (
                  ' appears in the report’s transition analysis.'
                )}{' '}
                {role.match === 'direct'
                  ? 'This occupation corresponds directly to that role.'
                  : role.match === 'member'
                    ? 'Career2032 treats this occupation as part of that broader role.'
                    : 'This occupation overlaps only partly with that role, so it is shown as context and does not set the outlook.'}
              </li>
            ))}
          </ul>
        ) : (
          <p>
            The WEF Future of Jobs Report 2027 does not single out this occupation among the fastest or largest growing or declining
            roles. That is not evidence of stability; the survey simply does not speak to it directly.
          </p>
        )}
        {g.deployment && (
          <p>
            The report also compares how far AI has been put to work across job families: {lowerFirst(g.deployment.text)}{' '}
            <a href={wefPdfPage(meta, g.deployment.page)} target="_blank" rel="noopener">
              (p.{g.deployment.page})
            </a>
          </p>
        )}
        {r.country.wefProfile && (
          <p>
            For economy-wide context, the report includes a{' '}
            <a href={wefPdfPage(meta, r.country.wefProfile.pages[0])} target="_blank" rel="noopener">
              profile of {r.country.wefProfile.name} (pp.{r.country.wefProfile.pages[0]}–{r.country.wefProfile.pages[1]})
            </a>
            . It describes employers' expectations across the whole economy, not for this occupation.
          </p>
        )}
        <p className="text-[0.875rem] text-ink-3">
          Source: {wef.source.title}, {wef.source.publisher}, {wef.source.publishedLabel}. Survey of large employers (500 or more
          employees), fielded May to September 2026.
        </p>
      </div>

      <SubHeading>Exposure to generative AI</SubHeading>
      {x ? (
        <>
          <StepScale
            label={`ILO generative AI exposure for ISCO-08 group ${x.isco}: ${x.iloLabel}.`}
            steps={GRADIENT_ORDER.map((gr) => ({ id: gr, label: sentence(meta.ilo.labels[gr]) }))}
            selected={x.gradient}
            startLabel="Not exposed"
            endLabel="Highest exposure"
          />
          <div className="measure space-y-3 text-ink-2">
            <p>
              {x.plain} The ILO places this occupation's international group, {x.iscoTitle} (ISCO-08 {x.isco}), at “{x.iloLabel}”,
              with an average task score of {x.mean.toFixed(2)} on a 0–1 scale.
            </p>
            <p>
              Exposure measures how much of the work generative AI could technically perform or assist with. It is not a forecast of job
              loss: the ILO concludes that “as most occupations consist of tasks that require human input, transformation of jobs is the
              most likely impact of GenAI” (
              <a href="https://doi.org/10.54394/HETP0387" target="_blank" rel="noopener">
                ILO Working Paper 140, abstract
              </a>
              ).
            </p>
            {x.others.length > 0 && (
              <p className="text-[0.875rem] text-ink-3">
                This occupation also links to{' '}
                {x.others
                  .slice(0, 3)
                  .map((o) => `${o.iscoTitle} (${sentence(meta.ilo.labels[o.gradient])})`)
                  .join('; ')}
                {x.via === 'group'
                  ? '; the group shown is the one the ESCO–O*NET crosswalk maps it to directly.'
                  : '; the group shown is the one most of its ESCO matches point to.'}
              </p>
            )}
          </div>
        </>
      ) : (
        <p className="measure text-ink-2">
          No ILO exposure classification could be linked to this occupation, so this dimension is left blank rather than estimated.
        </p>
      )}

      <SubHeading>How the work may change</SubHeading>
      <div className="measure text-ink-2">
        <p className="font-semibold text-ink">{r.transformation.label}</p>
        <p className="mt-1">{r.transformation.summary}</p>
        <p className="mt-2">
          <a href="#tasks" className="inline-flex items-center gap-1">
            See the tasks behind this <Icon name="arrow" size={16} />
          </a>
        </p>
      </div>

      <SubHeading>What this outlook rests on</SubHeading>
      <ul className="measure divide-y divide-rule border-y border-rule">
        {r.coverage.map((c) => (
          <li key={c.dimension} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-2 py-3">
            <CoverageMark status={c.status} />
            <div>
              <p className="font-semibold text-ink">{c.dimension}</p>
              <p className="text-[0.9375rem] text-ink-2">
                <span className="font-semibold text-ink">{COVERAGE_STATUS[c.status]}</span> {c.detail}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}

const COVERAGE_STATUS = { available: 'Available.', partial: 'Partly available.', unavailable: 'Not available.' } as const

// A two-step bar in the ordinal-scale style: both steps filled = available, one = partly, none = not
// available. Not a circle, so it cannot be read as an evidence glyph (dot = measured, ring = projection).
function CoverageMark({ status }: { status: 'available' | 'partial' | 'unavailable' }) {
  const filled = status === 'available' ? 2 : status === 'partial' ? 1 : 0
  return (
    <span className="mt-2 flex h-[7px] w-[22px] gap-[2px]" aria-hidden="true">
      {[0, 1].map((i) => (
        <span
          key={i}
          className={`flex-1 ${i === 0 ? 'rounded-l-full' : 'rounded-r-full'} ${i < filled ? 'bg-ink-2' : 'bg-rule'}`}
        />
      ))}
    </span>
  )
}

// Section F: every claim with its source, how the page was generated, and the
// attributions each licence requires.
import { Fragment } from 'react'
import type { Report } from '../../engine/report'
import { BAND_WEIGHT } from '../../engine/skills'
import { CURATED } from '../../lib/curated'
import type { Meta, SourceRecord } from '../../engine/types'
import { DATASET_VERSION } from '../../lib/data'
import { Link } from '../../lib/router'
import { EvidenceKey } from '../EvidenceGlyph'
import { EvidenceNote, SubHeading } from './SectionShell'

const SECTION_NAME = { A: 'Outlook', B: 'Tasks', C: 'Skills to build', D: 'Career moves', E: '90-day plan' } as const

function steps(r: Report, meta: Meta, fromTitle: string | null): string[] {
  const n = r.national
  const out: string[] = []
  out.push(
    fromTitle
      ? `Your job title, “${fromTitle}”, was matched in your browser against ${meta.counts.searchTitles.toLocaleString('en')} job titles from O*NET, ESCO and Career2032's curated synonyms, and linked to the O*NET occupation “${r.occ.title}” (${r.occ.code}).`
      : `This page describes the O*NET occupation “${r.occ.title}” (${r.occ.code}), one of ${meta.counts.occupations} occupations in the dataset.`,
  )
  if (n?.country === 'US') out.push('For the United States, O*NET occupations carry Bureau of Labor Statistics projections directly, so no mapping is needed.')
  else if (n?.country === 'CA')
    out.push(
      n.method === 'title'
        ? 'For Canada, the occupation is linked to NOC 2021 unit groups by matching its job titles against Statistics Canada’s example titles, and the COPS projections for those unit groups are shown.'
        : 'For Canada, no job title matched closely, so the occupation is linked to NOC 2021 unit groups through Statistics Canada’s official concordance tables, and the COPS projections for those groups are shown.',
    )
  else if (n?.country === 'GB')
    out.push(
      'For the United Kingdom, the occupation is linked to a SOC 2020 sub-major group by matching its job titles against the ONS coding index; the Skills Imperative 2035 projection for that group is shown.',
    )
  else
    out.push(
      `For ${r.country.name}, Career2032 has no occupation-level projections, so the outlook is global: it relies on the WEF employer survey where the report names this occupation, and states plainly when it does not. Economy-wide statistics are never used as a stand-in for an occupation.`,
    )
  out.push(
    'Employer expectations come from the WEF Future of Jobs Report 2027. The WEF names job roles, not O*NET occupations, so Career2032 maps them by editorial judgement and labels each link as direct, part of a broader role, or a partial overlap.',
  )
  out.push(
    'AI exposure is the ILO’s 2025 index for the international occupation group (ISCO-08) linked to this occupation through the official ESCO–O*NET crosswalk.',
  )
  const gwaGroups = Object.values(CURATED.taskRules.gwa).map(([g]) => g)
  const count = (g: string) => gwaGroups.filter((x) => x === g).length
  out.push(
    `Each O*NET task is grouped by the work activities it involves: ${count('automation')} of O*NET’s ${gwaGroups.length} generalized work activities count as routine, ${count('augmentation')} as AI-assisted and ${count('human')} as human-led. A task takes its majority group; ties are settled by its first verb.`,
  )
  out.push(
    `Skills are ranked by how important their linked O*NET ratings are in this occupation (0.6 × the strongest rating + 0.4 × the average), weighted by the WEF’s ranking of expected growth in use (${BAND_WEIGHT.top10.toFixed(1)} for the ten fastest-growing, ${BAND_WEIGHT.rising} for other rising skills, ${BAND_WEIGHT.mixed} where employers are divided). AI literacy has a minimum set by the ILO exposure level.`,
  )
  out.push(
    'Related occupations are O*NET’s similarity ranking. The 90-day plan comes from Career2032 templates for this occupational family, filled with this occupation’s own tasks, skills and tools.',
  )
  out.push(
    `No score combines these dimensions, and nothing here estimates the chance that any person will lose their job. Everything ran in your browser from dataset ${DATASET_VERSION}; nothing you typed was sent anywhere.`,
  )
  return out
}

export function EvidenceSection({ r, meta, fromTitle }: { r: Report; meta: Meta; fromTitle: string | null }) {
  const bySection = (['A', 'B', 'C', 'D', 'E'] as const).map((s) => ({ s, items: r.evidence.filter((e) => e.section === s) }))
  const used = new Map<string, SourceRecord>()
  for (const e of r.evidence) if (e.source) used.set(e.source.id, e.source)
  for (const id of ['onet', 'onet_esco']) {
    const s = meta.sources.find((x) => x.id === id)
    if (s) used.set(s.id, s)
  }
  return (
    <section id="evidence" data-section="evidence" aria-labelledby="evidence-h" className="scroll-mt-6 border-t border-rule pt-10 pb-6">
      <h2 id="evidence-h" className="text-[1.75rem] leading-tight font-semibold text-ink sm:text-[2rem]">
        Evidence and method
      </h2>
      <div className="measure mt-3 space-y-3 text-ink-2">
        <p>Every significant claim on this page, with its source, publication date, forecast period and geography.</p>
        <EvidenceKey />
      </div>

      <SubHeading>How this page was generated</SubHeading>
      <ol className="measure list-decimal space-y-2 pl-5 text-ink-2 marker:text-ink-3">
        {steps(r, meta, fromTitle).map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <p className="measure mt-3 text-ink-2">
        The full rules, weights and limitations are in the <Link href="/methodology">methodology</Link>.
      </p>

      <SubHeading>Forecast periods</SubHeading>
      <ul className="measure list-disc space-y-1 pl-5 text-ink-2">
        {r.forecastPeriods.map((p) => (
          <li key={p}>{p}</li>
        ))}
        <li>ILO generative AI exposure index, assessed 2025 (current technology, no forecast period)</li>
        <li>O*NET tasks, skills and related occupations: current descriptors (O*NET 31.1)</li>
      </ul>

      {bySection.map(({ s, items }) =>
        items.length ? (
          <Fragment key={s}>
            <SubHeading>{SECTION_NAME[s]}</SubHeading>
            <ul className="measure divide-y divide-rule border-y border-rule pt-3">
              {items.map((e) => (
                <EvidenceNote key={e.id} e={e} />
              ))}
            </ul>
          </Fragment>
        ) : null,
      )}

      <SubHeading>Attributions and licences</SubHeading>
      <ul className="measure space-y-3 text-[0.9375rem] text-ink-2">
        {[...used.values()].map((s) => (
          <li key={s.id}>
            <span className="font-semibold text-ink">{s.name}.</span> {s.attribution}{' '}
            {s.licenceUrl ? (
              <a href={s.licenceUrl} target="_blank" rel="noopener">
                {s.licence}
              </a>
            ) : (
              <span>{s.licence}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

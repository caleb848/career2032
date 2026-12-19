// The home page's worked example, computed live from the dataset exactly as a
// results page would be.
import { useEffect, useState } from 'react'
import { countryByCode } from '../engine/countries'
import { buildReport, type Report } from '../engine/report'
import { CURATED } from '../lib/curated'
import { loadMeta, loadOcc, loadSummaries } from '../lib/data'
import { Link } from '../lib/router'
import { resultPath } from '../lib/urls'
import { DirectionMark, DotPlot, GroupKey } from './charts/Charts'
import { Icon } from './Icon'

const EXAMPLE = { code: '29-1141.00', cc: 'CA' }

export default function Specimen() {
  const [r, setR] = useState<Report | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    Promise.all([loadSummaries(), loadMeta(), loadOcc(EXAMPLE.code)])
      .then(([s, meta, occ]) => {
        if (live) setR(buildReport(occ, countryByCode(EXAMPLE.cc)!, meta, s.byCode, CURATED))
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [])

  if (failed) return null
  if (!r)
    return (
      <div className="min-h-[30rem] rounded-2xl border border-rule bg-[#fffdf8] p-6 sm:p-8" aria-hidden="true">
        <div className="skeleton h-5 w-48" />
        <div className="skeleton mt-6 h-9 w-64" />
        <div className="skeleton mt-8 h-24 w-full" />
        <div className="skeleton mt-8 h-16 w-full" />
      </div>
    )

  const n = r.national?.country === 'CA' ? r.national : null
  const p = n?.primary
  const counts = r.transformation.counts
  return (
    <figure className="reveal rounded-2xl border border-rule bg-[#fffdf8] p-6 shadow-[0_18px_40px_-24px_rgb(24_31_35/0.28)] sm:p-8">
      <figcaption>
        <h2 className="font-sans text-[0.9375rem] font-semibold text-ink-2">
          Example: {r.occ.title} in {r.country.name}
        </h2>
      </figcaption>
      <p className="mt-4 flex items-center gap-3 text-[1.625rem] leading-tight font-semibold tracking-[-0.01em] text-ink">
        <DirectionMark direction={r.headline.direction} />
        {r.headline.label}
      </p>
      {p?.growthPct != null && n?.average != null && (
        <DotPlot
          rows={[{ key: p.noc, label: p.title, sub: `NOC ${p.noc}`, value: p.growthPct, emphasis: true }]}
          reference={{ label: 'All occupations', value: n.average }}
          label={`COPS projected employment change 2025 to 2035: ${p.title} ${p.growthPct}%, all occupations ${n.average}%.`}
        />
      )}
      <dl className="grid gap-x-6 gap-y-4 border-t border-rule pt-5 text-[0.9375rem] sm:grid-cols-2">
        <div>
          <dt className="text-ink-3">Exposure to generative AI</dt>
          <dd className="mt-0.5 font-semibold text-ink">{r.exposure ? r.exposure.iloLabel : 'Not classified'} (ILO)</dd>
        </div>
        <div>
          <dt className="text-ink-3">Tasks by group</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink">
            <span className="inline-flex items-center gap-1.5">
              <GroupKey group="automation" /> {counts.automation} routine
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GroupKey group="augmentation" /> {counts.augmentation} AI-assisted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GroupKey group="human" /> {counts.human} human-led
            </span>
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-ink-3">Skills to build first</dt>
          <dd className="mt-0.5 text-ink">{r.skills.picks.slice(0, 3).map((s) => s.def.name).join(' · ')}</dd>
        </div>
      </dl>
      <p className="mt-6">
        <Link href={resultPath(r.occ.slug, r.country.code)} className="inline-flex items-center gap-1.5 font-semibold">
          Open the full example <Icon name="arrow" size={18} />
        </Link>
      </p>
    </figure>
  )
}

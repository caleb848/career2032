// Two occupations, or one occupation in two countries, side by side. A side
// without comparable data says so instead of borrowing numbers.
import { useEffect, useState, type ReactNode } from 'react'
import { countryByCode } from '../engine/countries'
import { buildReport, type Report } from '../engine/report'
import { listJoin } from '../engine/format'
import type { Meta, WefList } from '../engine/types'
import { Icon } from '../components/Icon'
import { SearchForm } from '../components/Search'
import { CURATED } from '../lib/curated'
import { loadMeta, loadOcc, loadSummaries } from '../lib/data'
import { nationalLine } from '../lib/shareCard'
import { Link, navigate, useDocumentTitle, useLocation } from '../lib/router'
import { comparePath, parseSide, resultPath, type CompareSide } from '../lib/urls'

const WEF_LIST_SHORT: Record<WefList, string> = {
  fastest_growing: 'one of the fastest-growing roles',
  fastest_declining: 'one of the fastest-declining roles',
  largest_growth: 'one of the largest job gains',
  largest_decline: 'one of the largest job losses',
}

type Side = { kind: 'empty' } | { kind: 'loading' } | { kind: 'ready'; r: Report } | { kind: 'invalid' }

async function load(side: CompareSide): Promise<{ r: Report; meta: Meta } | null> {
  const sums = await loadSummaries()
  const s = sums.bySlug.get(side.slug)
  const country = countryByCode(side.cc)
  if (!s || !country) return null
  const [meta, occ] = await Promise.all([loadMeta(), loadOcc(s.c)])
  return { r: buildReport(occ, country, meta, sums.byCode, CURATED), meta }
}

export default function Compare() {
  const { search } = useLocation()
  const a = parseSide(search.get('a'))
  const b = parseSide(search.get('b'))
  const [sides, setSides] = useState<[Side, Side]>([{ kind: 'empty' }, { kind: 'empty' }])
  const [meta, setMeta] = useState<Meta | null>(null)
  const key = `${search.get('a')}|${search.get('b')}`

  useEffect(() => {
    let live = true
    const run = (side: CompareSide | null, i: 0 | 1) => {
      if (!side) {
        setSides((s) => (i === 0 ? [{ kind: 'empty' }, s[1]] : [s[0], { kind: 'empty' }]))
        return
      }
      setSides((s) => (i === 0 ? [{ kind: 'loading' }, s[1]] : [s[0], { kind: 'loading' }]))
      load(side)
        .then((res) => {
          if (!live) return
          const next: Side = res ? { kind: 'ready', r: res.r } : { kind: 'invalid' }
          if (res) setMeta(res.meta)
          setSides((s) => (i === 0 ? [next, s[1]] : [s[0], next]))
        })
        .catch(() => live && setSides((s) => (i === 0 ? [{ kind: 'invalid' }, s[1]] : [s[0], { kind: 'invalid' }])))
    }
    run(a, 0)
    run(b, 1)
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const ra = sides[0].kind === 'ready' ? sides[0].r : null
  const rb = sides[1].kind === 'ready' ? sides[1].r : null
  useDocumentTitle(ra && rb ? `${ra.occ.title} (${ra.country.name}) and ${rb.occ.title} (${rb.country.name}) compared · Career2032` : 'Compare · Career2032')

  const setSide = (i: 0 | 1, v: CompareSide | null) => navigate(i === 0 ? comparePath(v, b) : comparePath(a, v), { replace: true })

  return (
    <main id="main" className="mx-auto max-w-[84rem] px-5 pt-10 pb-10 sm:px-8 sm:pt-14">
      <h1 className="text-[2.25rem] leading-tight font-semibold text-ink sm:text-[3rem]">Compare</h1>
      <p className="measure mt-3 text-[1.0625rem] text-ink-2">
        Put two occupations side by side, or the same occupation in two countries. Where one side has no comparable data, it says so rather
        than filling the gap.
      </p>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        {([0, 1] as const).map((i) => (
          <SideSlot key={i} index={i} side={sides[i]} other={i === 0 ? rb : ra} onSet={(v) => setSide(i, v)} />
        ))}
      </div>

      {ra && rb && meta && <Comparison a={ra} b={rb} meta={meta} />}
    </main>
  )
}

function SideSlot({ index, side, other, onSet }: { index: 0 | 1; side: Side; other: Report | null; onSet: (v: CompareSide | null) => void }) {
  const [editing, setEditing] = useState(false)
  const name = index === 0 ? 'First' : 'Second'
  if (side.kind === 'ready' && !editing) {
    const r = side.r
    return (
      <div className="border-t-2 border-ink pt-4">
        <h2 className="text-[1.625rem] leading-tight font-semibold text-ink">
          <Link href={resultPath(r.occ.slug, r.country.code)} className="text-ink no-underline hover:underline">
            {r.occ.title}
          </Link>
        </h2>
        <p className="mt-1 text-ink-2">
          {r.country.name} · {r.headline.basis === 'national' ? 'national projection' : 'global occupational outlook'}
        </p>
        <p className="mt-3 flex gap-4 text-[0.9375rem]">
          <button type="button" className="linklike" aria-label={`Change ${r.occ.title} in ${r.country.name}`} onClick={() => setEditing(true)}>
            Change
          </button>
          <button type="button" className="linklike" aria-label={`Remove ${r.occ.title} in ${r.country.name}`} onClick={() => onSet(null)}>
            Remove
          </button>
        </p>
      </div>
    )
  }
  return (
    <div className="border-t-2 border-ink pt-4">
      <h2 className="text-[1.25rem] font-semibold text-ink">{name} occupation</h2>
      {side.kind === 'invalid' && (
        <p className="field-error" role="alert">
          That part of the link is not a recognised occupation and country. Choose again.
        </p>
      )}
      {side.kind === 'loading' ? (
        <div className="mt-4 space-y-3" aria-busy="true">
          <div className="skeleton h-12 w-full" />
          <div className="skeleton h-12 w-full" />
        </div>
      ) : (
        <div className="mt-4">
          <SearchForm
            initialTitle={side.kind === 'ready' ? side.r.occ.title : ''}
            initialCountry={side.kind === 'ready' ? side.r.country : (other?.country ?? null)}
            submitLabel="Add to comparison"
            onResolved={(res) => {
              setEditing(false)
              onSet({ slug: res.slug, cc: res.country.code })
            }}
          />
        </div>
      )}
    </div>
  )
}

// Below md the two sides stack, so each one is named; the names stay available to screen readers
// in the two-column layout, where the column heads above do the same job by sight.
function Row({ label, sides, a, b, note }: { label: string; sides: [string, string]; a: ReactNode; b: ReactNode; note?: string }) {
  return (
    <div className="border-t border-rule py-5">
      <h3 className="font-sans text-[0.9375rem] font-semibold text-ink-2">{label}</h3>
      <div className="mt-2 grid gap-4 text-ink md:grid-cols-2 md:gap-8">
        {[a, b].map((value, i) => (
          <div key={i} className="min-w-0">
            <p className="mb-0.5 text-[0.8125rem] text-ink-3 md:sr-only">{sides[i]}</p>
            {value}
          </div>
        ))}
      </div>
      {note && <p className="mt-2 text-[0.8125rem] text-ink-3">{note}</p>}
    </div>
  )
}

function Comparison({ a, b, meta }: { a: Report; b: Report; meta: Meta }) {
  const sameOcc = a.occ.code === b.occ.code
  const sameCountry = a.country.code === b.country.code
  const sides: [string, string] = [`${a.occ.title}, ${a.country.name}`, `${b.occ.title}, ${b.country.name}`]
  const skillsA = a.skills.picks.map((p) => p.def.name)
  const skillsB = b.skills.picks.map((p) => p.def.name)
  const shared = new Set(skillsA.filter((s) => skillsB.includes(s)))
  const skillList = (list: string[]) => (
    <ul className="space-y-1">
      {list.map((s) => (
        <li key={s} className="flex items-baseline gap-2">
          {shared.has(s) ? (
            <Icon name="check" size={15} className="flex-none text-ink-2" />
          ) : (
            <span className="inline-block w-[15px] flex-none" aria-hidden="true" />
          )}
          <span>
            {s}
            {shared.has(s) && <span className="sr-only"> (on both lists)</span>}
          </span>
        </li>
      ))}
    </ul>
  )
  let note: string | undefined
  if (a.national && b.national && !sameCountry)
    note = 'National projections come from different agencies with different methods, periods and levels of detail. Compare their direction, not their exact figures.'
  else if (!a.national || !b.national)
    note = 'A side without national occupation-level data shows a global outlook; it is not a national projection for that country.'
  const tasks = (r: Report) =>
    `${r.transformation.counts.automation} routine · ${r.transformation.counts.augmentation} AI-assisted · ${r.transformation.counts.human} human-led`
  const wef = (r: Report) =>
    r.global.roles.length
      ? r.global.roles
          .map((ro) => `“${ro.role}”${ro.lists.length ? `: ${listJoin(ro.lists.map((l) => WEF_LIST_SHORT[l.list]))}` : ''}${ro.match === 'partial' ? ' (partial overlap)' : ''}`)
          .join('; ')
      : 'Not singled out in the WEF report'
  return (
    <section className="mt-12" aria-label="Comparison">
      <p className="measure mb-2 text-ink-2">
        {sameOcc && !sameCountry
          ? `The same occupation in ${a.country.name} and ${b.country.name}. Tasks, skills and AI exposure describe the occupation, so they match; only country evidence can differ.`
          : sameCountry && !sameOcc
            ? `Two occupations in ${a.country.name}.`
            : sameOcc && sameCountry
              ? 'Both sides show the same occupation and country.'
              : 'Different occupations in different countries.'}
      </p>
      <Row sides={sides} label="Outlook" a={<strong className="font-semibold">{a.headline.label}</strong>} b={<strong className="font-semibold">{b.headline.label}</strong>} note={note} />
      <Row sides={sides} label="National projection" a={<span className="text-ink-2">{nationalLine(a, meta)}</span>} b={<span className="text-ink-2">{nationalLine(b, meta)}</span>} />
      <Row sides={sides} label="Employer expectations worldwide (WEF)" a={<span className="text-ink-2">{wef(a)}</span>} b={<span className="text-ink-2">{wef(b)}</span>} />
      <Row
        sides={sides}
        label="Exposure to generative AI (ILO)"
        a={a.exposure ? a.exposure.iloLabel : 'Not classified'}
        b={b.exposure ? b.exposure.iloLabel : 'Not classified'}
      />
      <Row sides={sides} label="How the work may change" a={a.transformation.label} b={b.transformation.label} />
      <Row sides={sides} label="O*NET task statements" a={<span className="tabular-nums">{tasks(a)}</span>} b={<span className="tabular-nums">{tasks(b)}</span>} note="Counts of task statements, not shares of working time." />
      <Row sides={sides} label="Skills to build" a={skillList(skillsA)} b={skillList(skillsB)} note={shared.size ? 'A tick marks a skill on both lists.' : undefined} />
      <Row sides={sides} label="90-day plan family" a={a.plan.family.label} b={b.plan.family.label} />
    </section>
  )
}

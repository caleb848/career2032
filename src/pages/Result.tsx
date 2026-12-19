// The results page for one occupation in one country.
import { useEffect, useMemo, useRef, useState } from 'react'
import { countryByCode } from '../engine/countries'
import { longestUnbreakable, truncateWords } from '../engine/format'
import { buildReport, type Report } from '../engine/report'
import type { Country, Meta } from '../engine/types'
import { CountryCombobox, SearchForm } from '../components/Search'
import { Icon } from '../components/Icon'
import { EvidenceSection } from '../components/report/EvidenceSection'
import { OutlookSection } from '../components/report/OutlookSection'
import { SharePanel } from '../components/report/SharePanel'
import { CareerSection, PlanSection, SkillsSection, TasksSection } from '../components/report/WorkSections'
import { CURATED } from '../lib/curated'
import { DATASET_VERSION, DataError, loadMeta, loadOcc, loadSummaries } from '../lib/data'
import { Link, navigate, useDocumentTitle, useLocation } from '../lib/router'
import { resultPath, SITE_URL } from '../lib/urls'

type State =
  | { kind: 'loading' }
  | { kind: 'ready'; report: Report; meta: Meta }
  | { kind: 'no-occupation' }
  | { kind: 'no-country'; title: string; slug: string; badCode: string | null }
  | { kind: 'error' }

const SECTIONS = [
  ['outlook', 'Outlook'],
  ['tasks', 'Tasks'],
  ['skills', 'Skills to build'],
  ['career', 'Career moves'],
  ['plan', '90-day plan'],
  ['evidence', 'Evidence and method'],
] as const

function printPlan() {
  document.body.classList.add('print-plan')
  const done = () => {
    document.body.classList.remove('print-plan')
    window.removeEventListener('afterprint', done)
  }
  window.addEventListener('afterprint', done)
  window.print()
}

export default function Result({ slug, cc }: { slug: string; cc: string | null }) {
  const { state: nav } = useLocation()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [changing, setChanging] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let live = true
    setState({ kind: 'loading' })
    setChanging(false)
    ;(async () => {
      try {
        const sums = await loadSummaries()
        const summary = sums.bySlug.get(slug)
        if (!summary) return live && setState({ kind: 'no-occupation' })
        const country = cc ? countryByCode(cc) : undefined
        if (!country) return live && setState({ kind: 'no-country', title: summary.t, slug, badCode: cc })
        const [meta, occ] = await Promise.all([loadMeta(), loadOcc(summary.c)])
        const report = buildReport(occ, country, meta, sums.byCode, CURATED)
        if (live) setState({ kind: 'ready', report, meta })
      } catch (e) {
        if (!live) return
        setState(e instanceof DataError && e.kind === 'not-found' ? { kind: 'no-occupation' } : { kind: 'error' })
      }
    })()
    return () => {
      live = false
    }
  }, [slug, cc])

  const title =
    state.kind === 'ready'
      ? `${state.report.occ.title} in ${state.report.country.name}: outlook to 2032 · Career2032`
      : state.kind === 'no-country'
        ? `${state.title}: choose a country · Career2032`
        : 'Career2032'
  useDocumentTitle(title)
  useEffect(() => {
    if (state.kind === 'ready') headingRef.current?.focus({ preventScroll: true })
  }, [state.kind])

  if (state.kind === 'loading') return <ResultSkeleton />
  if (state.kind === 'error')
    return (
      <Message title="The data could not be loaded">
        <p>Check your connection and reload the page. Career2032 loads its dataset from this site only.</p>
      </Message>
    )
  if (state.kind === 'no-occupation')
    return (
      <Message title="We couldn't find that occupation">
        <p>The link may be mistyped or out of date. Search for a job title instead.</p>
        <div className="mt-8 max-w-[40rem]">
          <SearchForm initialCountry={cc ? (countryByCode(cc) ?? null) : null} />
        </div>
      </Message>
    )
  if (state.kind === 'no-country') return <ChooseCountry title={state.title} slug={state.slug} badCode={state.badCode} />

  const { report: r, meta } = state
  const fromTitle = nav?.fromTitle && nav.fromTitle.toLowerCase() !== r.occ.title.toLowerCase() ? nav.fromTitle : null
  return (
    <main id="main" className="mx-auto max-w-[84rem] px-5 pb-10 sm:px-8">
      <div className="print-only mb-6 text-sm">
        Career2032 · {r.occ.title} in {r.country.name} · {SITE_URL}
        {resultPath(r.occ.slug, r.country.code)} · dataset {DATASET_VERSION}
      </div>
      <header className="reveal @container pt-8 pb-10 sm:pt-12" data-print-hide-in-plan="">
        <h1
          ref={headingRef}
          tabIndex={-1}
          style={{ '--letters': longestUnbreakable(r.occ.title) } as React.CSSProperties}
          className="title-fit max-w-[22ch] leading-[1.05] font-semibold text-ink outline-none [--fit-size:2.5rem] sm:[--fit-size:3.5rem] lg:[--fit-size:4rem]"
        >
          {r.occ.title}
        </h1>
        {/* Each item carries its own divider; the one that starts a line is clipped away. */}
        <div className="mt-4 overflow-hidden">
          <p className="-ml-3 flex flex-wrap gap-y-1 text-[1.125rem] leading-snug text-ink-2">
            <span className="border-l border-rule px-3 font-semibold text-ink">{r.country.name}</span>
            <span className="border-l border-rule px-3">{r.headline.basis !== 'national'
                ? 'Global occupational outlook'
                : r.country.code === 'GB'
                  ? 'National projection for its occupational group'
                  : 'National occupation projection'}</span>
            <span className="border-l border-rule px-3">2027–2032</span>
          </p>
        </div>
        <p className="measure mt-4 text-ink-2">{truncateWords(r.occ.description, 260)}</p>
        {fromTitle && (
          <p className="measure mt-3 text-[0.9375rem] text-ink-2">
            Showing the closest O*NET occupation for “{fromTitle}”.
            {nav?.strippedSeniority && ' Seniority words were set aside; occupational data describes the occupation at every level.'}
          </p>
        )}
        <div className="no-print mt-5">
          <button type="button" className="linklike text-[0.9375rem]" aria-expanded={changing} onClick={() => setChanging((c) => !c)}>
            Change occupation or country
          </button>
          {changing && (
            <div className="reveal mt-5 max-w-[60rem] rounded-xl border border-rule bg-paper-2/60 p-5">
              <SearchForm initialTitle={fromTitle ?? r.occ.title} initialCountry={r.country} layout="row" submitLabel="Update" />
            </div>
          )}
        </div>
      </header>

      <div className="result-grid">
        <div className="hidden lg:block" data-print-hide-in-plan="">
          <div className="sticky top-6 space-y-8 pt-10">
            <nav aria-label="Sections">
              <ul className="space-y-1.5 text-[0.9375rem]">
                {SECTIONS.map(([id, label]) => (
                  <li key={id}>
                    <a href={`#${id}`} className="text-ink-2 no-underline hover:text-ink">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <SharePanel r={r} meta={meta} onPrintPlan={printPlan} />
          </div>
        </div>
        <div className="min-w-0">
          <nav aria-label="Sections" className="no-print -mx-5 mb-2 overflow-x-auto px-5 lg:hidden">
            <ul className="flex gap-2 pb-2 text-[0.875rem] whitespace-nowrap">
              {SECTIONS.map(([id, label]) => (
                <li key={id} className="flex-none">
                  <a href={`#${id}`} className="block rounded-full border border-rule px-3 py-1.5 text-ink-2 no-underline hover:border-ink-3 hover:text-ink">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <OutlookSection r={r} meta={meta} />
          <TasksSection r={r} rules={CURATED.taskRules} />
          <SkillsSection r={r} meta={meta} />
          <CareerSection r={r} meta={meta} />
          <PlanSection r={r} onPrint={printPlan} />
          <div data-print-hide-in-plan="">
            <EvidenceSection r={r} meta={meta} fromTitle={fromTitle} />
          </div>
          <div className="mt-10 border-t border-rule pt-8 lg:hidden">
            <SharePanel r={r} meta={meta} onPrintPlan={printPlan} />
          </div>
          <div className="print-only mt-8 text-xs leading-relaxed">
            Career2032 is an independent open-source project built by Caleb. Not affiliated with or endorsed by the WEF, the ILO or any
            government. Includes information from the O*NET 31.1 Database by USDOL/ETA, used under CC BY 4.0, modified by Caleb; USDOL/ETA
            has not approved, endorsed or tested these modifications. Describes an occupation, not any individual.
          </div>
        </div>
      </div>
    </main>
  )
}

function ChooseCountry({ title, slug, badCode }: { title: string; slug: string; badCode: string | null }) {
  const [country, setCountry] = useState<Country | null>(null)
  const [err, setErr] = useState<string | null>(null)
  return (
    <Message title={title}>
      <p>
        {badCode
          ? `“${badCode.toUpperCase()}” is not a country code Career2032 recognises. Choose the country where you work.`
          : 'Choose the country where you work to see this occupation’s outlook.'}
      </p>
      <form
        className="mt-6 grid max-w-[36rem] gap-4 sm:grid-cols-[1fr_auto] sm:items-start"
        onSubmit={(e) => {
          e.preventDefault()
          if (!country) return setErr('Choose a country from the list.')
          navigate(resultPath(slug, country.code), { replace: true })
        }}
      >
        <CountryCombobox country={country} onChange={(c) => (setCountry(c), setErr(null))} error={err} />
        <div className="sm:pt-[1.875rem]">
          <button className="btn btn-primary w-full" type="submit">
            See the outlook <Icon name="arrow" size={18} />
          </button>
        </div>
      </form>
    </Message>
  )
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [title])
  return (
    <main id="main" className="@container mx-auto max-w-[84rem] px-5 pt-12 pb-16 sm:px-8 sm:pt-20">
      <h1
        ref={ref}
        tabIndex={-1}
        style={{ '--letters': longestUnbreakable(title) } as React.CSSProperties}
        className="title-fit max-w-[24ch] leading-tight font-semibold text-ink outline-none [--fit-size:2.25rem] sm:[--fit-size:3rem]"
      >
        {title}
      </h1>
      <div className="measure mt-4 text-[1.0625rem] text-ink-2">{children}</div>
      <p className="mt-10">
        <Link href="/">Back to the start</Link>
      </p>
    </main>
  )
}

function ResultSkeleton() {
  const blocks = useMemo(() => [72, 92, 64, 88, 56], [])
  return (
    <main id="main" className="mx-auto max-w-[84rem] px-5 pt-12 sm:px-8" aria-busy="true">
      <p className="sr-only" role="status">
        Loading the outlook…
      </p>
      <div className="skeleton h-14 w-[min(36rem,90%)]" />
      <div className="skeleton mt-5 h-5 w-64" />
      <div className="mt-12 max-w-[42rem] space-y-4">
        {blocks.map((w, i) => (
          <div key={i} className="skeleton h-4" style={{ width: `${w}%` }} />
        ))}
      </div>
    </main>
  )
}


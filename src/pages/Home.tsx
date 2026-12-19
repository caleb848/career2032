import { lazy, Suspense } from 'react'
import { EvidenceGlyph } from '../components/EvidenceGlyph'
import { SearchForm } from '../components/Search'
import { countryByCode } from '../engine/countries'
import { Link, useDocumentTitle, useLocation } from '../lib/router'
import { resultPath } from '../lib/urls'

const Specimen = lazy(() => import('../components/Specimen'))

const EXAMPLES: [string, string, string][] = [
  ['Software Developer', 'software-developers', 'US'],
  ['Graphic Designer', 'graphic-designers', 'GB'],
  ['Electrician', 'electricians', 'CA'],
  ['Accountant', 'accountants-and-auditors', 'IN'],
]

const PARTS: [string, string][] = [
  ['Outlook', 'Whether demand looks set to grow, hold or shrink, from national projections where they exist, with the evidence and its limits.'],
  ['Tasks', 'Which parts of the work are routine, which AI is likely to assist, and which rest on human expertise.'],
  ['Skills', 'Six to eight skills to prioritise, why each matters, and free or low-cost ways to build them.'],
  ['Career moves', 'Related occupations that share your strengths, kept apart from published transition evidence.'],
  ['90-day plan', 'Thirty days to learn and assess, thirty to practise, thirty to show what you can do.'],
  ['Evidence', 'Every claim linked to its source, publication date, forecast period and geography.'],
]

export default function Home() {
  useDocumentTitle('Career2032: how your job may change by 2032, and what to do about it')
  const { state } = useLocation()
  return (
    <main id="main" className="mx-auto max-w-[84rem] px-5 sm:px-8">
      <section className="grid gap-12 pt-10 pb-16 sm:pt-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:pt-20" aria-labelledby="home-h">
        <div className="reveal">
          <h1 id="home-h" className="max-w-[15ch] text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.022em] text-ink sm:text-[4rem] lg:text-[4.5rem]">
            How might your job change by 2032?
          </h1>
          <p className="mt-6 max-w-[36rem] text-[1.1875rem] leading-relaxed text-ink-2">
            Enter a job title and the country where you work. See what the evidence says about demand, which tasks AI is likely to change,
            the skills worth building, and a 90-day plan to start.
          </p>
          <div className="mt-8 max-w-[36rem]">
            <SearchForm initialTitle={state?.fromTitle ?? ''} initialCountry={null} />
          </div>
          <p className="mt-5 max-w-[36rem] text-[0.9375rem] text-ink-3">
            Free and open source. No sign-up and no tracking: what you type never leaves this browser.
          </p>
          <p className="mt-6 max-w-[36rem] text-[0.9375rem] text-ink-2">
            <span className="text-ink-3">Try </span>
            {EXAMPLES.map(([label, slug, cc], i) => (
              <span key={slug}>
                <Link href={resultPath(slug, cc)}>
                  {label} in {countryByCode(cc)!.name === 'United States' ? 'the US' : countryByCode(cc)!.name === 'United Kingdom' ? 'the UK' : countryByCode(cc)!.name}
                </Link>
                {i < EXAMPLES.length - 1 ? ', ' : ''}
              </span>
            ))}
          </p>
        </div>
        <div className="lg:pt-4">
          <Suspense fallback={<div className="min-h-[30rem]" />}>
            <Specimen />
          </Suspense>
        </div>
      </section>

      <section className="border-t border-rule py-14" aria-labelledby="parts-h">
        <h2 id="parts-h" className="text-[1.875rem] leading-tight font-semibold sm:text-[2.25rem]">
          What you'll see
        </h2>
        <dl className="mt-8 grid gap-x-12 gap-y-7 md:grid-cols-2 lg:grid-cols-3">
          {PARTS.map(([term, desc]) => (
            <div key={term} className="border-t border-ink pt-3">
              <dt className="font-serif text-[1.25rem] font-semibold text-ink">{term}</dt>
              <dd className="mt-1.5 text-ink-2">{desc}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="grid gap-10 border-t border-rule py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16" aria-labelledby="evidence-h">
        <div>
          <h2 id="evidence-h" className="text-[1.875rem] leading-tight font-semibold sm:text-[2.25rem]">
            Evidence first, and labelled
          </h2>
          <p className="measure mt-4 text-ink-2">
            Career2032 uses official occupational data and published research. Each statement is marked by the kind of evidence behind it,
            so you can tell a measurement from a projection from this site's own analysis.
          </p>
          <ul className="mt-6 space-y-4">
            <li className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2">
              <span className="pt-1.5">
                <EvidenceGlyph kind="measured" size={12} />
              </span>
              <span>
                <span className="font-semibold text-ink">Measured data.</span>{' '}
                <span className="text-ink-2">Occupational tasks, skills and ratings (O*NET) and the ILO's index of exposure to generative AI.</span>
              </span>
            </li>
            <li className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2">
              <span className="pt-1.5">
                <EvidenceGlyph kind="projection" size={12} />
              </span>
              <span>
                <span className="font-semibold text-ink">Published projections.</span>{' '}
                <span className="text-ink-2">
                  National employment projections and the World Economic Forum's survey of employers' expectations to 2032.
                </span>
              </span>
            </li>
            <li className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2">
              <span className="pt-1.5">
                <EvidenceGlyph kind="analysis" size={12} />
              </span>
              <span>
                <span className="font-semibold text-ink">Career2032 analysis.</span>{' '}
                <span className="text-ink-2">Task groups, skill priorities, plausible moves and the plan, built from published rules you can read.</span>
              </span>
            </li>
          </ul>
        </div>
        <div className="space-y-4 text-ink-2 lg:pt-2">
          <p>
            <span className="font-semibold text-ink">National occupation projections</span> are included for the United States (Bureau of
            Labor Statistics), Canada (Canadian Occupational Projection System) and the United Kingdom (Skills Imperative 2035, by
            occupational group).
          </p>
          <p>
            <span className="font-semibold text-ink">Everywhere else</span>, results are a global occupational outlook and say so. They are
            never inferred from economy-wide statistics.
          </p>
          <p>
            <span className="font-semibold text-ink">923 occupations</span> from O*NET 31.1, found through more than 45,000 job titles,
            abbreviations and international spellings.
          </p>
          <p>
            <span className="font-semibold text-ink">No single score.</span> Demand, AI exposure, tasks and skills stay separate, and nothing
            here estimates the chance that any person will lose a job.
          </p>
          <p>
            <Link href="/methodology">Read how it works</Link> · <Link href="/sources">See every source and licence</Link>
          </p>
        </div>
      </section>
    </main>
  )
}

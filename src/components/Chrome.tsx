// Site header and footer.
import { DATASET_VERSION } from '../lib/data'
import { Link } from '../lib/router'
import { REPO_URL } from '../lib/urls'

export function Wordmark() {
  return (
    <span className="font-serif text-[1.375rem] font-semibold tracking-[-0.01em] text-ink">
      Career<span className="text-accent">2032</span>
    </span>
  )
}

export function SiteHeader() {
  return (
    // One row down to 360px wide; below that the links wrap under the wordmark
    // instead of pushing the page sideways (WCAG 1.4.10 Reflow at 320px).
    <header
      data-site-header=""
      className="mx-auto flex max-w-[84rem] flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 pt-5 pb-3 sm:gap-x-4 sm:px-8"
    >
      <Link href="/" className="no-underline" aria-label="Career2032 home">
        <Wordmark />
      </Link>
      <nav aria-label="Site">
        <ul className="flex items-center gap-4 text-[0.9375rem] sm:gap-7">
          <li>
            <Link href="/compare" className="text-ink-2 no-underline hover:text-ink">
              Compare
            </Link>
          </li>
          <li>
            <Link href="/methodology" className="text-ink-2 no-underline hover:text-ink">
              Method
            </Link>
          </li>
          <li>
            <Link href="/sources" className="text-ink-2 no-underline hover:text-ink">
              Sources
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-rule">
      <div className="mx-auto grid max-w-[84rem] gap-6 px-5 py-10 text-[0.9375rem] text-ink-2 sm:px-8 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          <p className="font-serif text-lg text-ink">An independent open-source career intelligence project built by Caleb.</p>
          <p className="measure">
            Career2032 is not affiliated with or endorsed by the World Economic Forum, the International Labour Organization, the
            U.S. Department of Labor, Employment and Social Development Canada, the UK Department for Education or any other
            government or organisation whose published data it uses.
          </p>
          <p className="measure">
            Results describe occupations, not individuals. They are not predictions about anyone's job, and they are not career,
            financial or legal advice.
          </p>
        </div>
        <div className="space-y-3 md:justify-self-end md:text-right">
          <ul className="space-y-1.5">
            <li>
              <Link href="/methodology">How it works</Link>
            </li>
            <li>
              <Link href="/sources">Data sources and licences</Link>
            </li>
            <li>
              <a href={REPO_URL} rel="noopener">
                Source code on GitHub
              </a>
            </li>
          </ul>
          <p className="text-sm text-ink-3">
            Dataset {DATASET_VERSION}. Code MIT licence; data under each source's licence. Nothing you enter leaves your browser.
          </p>
        </div>
      </div>
    </footer>
  )
}

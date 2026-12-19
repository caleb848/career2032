import { SearchForm } from '../components/Search'
import { Link, useDocumentTitle } from '../lib/router'

export default function NotFound() {
  useDocumentTitle('Page not found · Career2032')
  return (
    <main id="main" className="mx-auto max-w-[84rem] px-5 pt-12 pb-16 sm:px-8 sm:pt-20">
      <h1 className="text-[2.25rem] leading-tight font-semibold text-ink sm:text-[3rem]">This page doesn't exist</h1>
      <p className="measure mt-4 text-[1.0625rem] text-ink-2">The address may be mistyped or out of date. Look up an occupation instead.</p>
      <div className="mt-8 max-w-[40rem]">
        <SearchForm />
      </div>
      <p className="mt-10">
        <Link href="/">Back to the start</Link>
      </p>
    </main>
  )
}

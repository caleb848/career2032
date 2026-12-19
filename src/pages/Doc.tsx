// Methodology and sources pages, rendered from the repository's Markdown so the
// site and the documentation cannot drift apart.
import { useEffect, useMemo } from 'react'
import methodology from '../../METHODOLOGY.md?raw'
import sources from '../../DATA_SOURCES.md?raw'
import { renderMarkdown } from '../lib/markdown'
import { useDocumentTitle } from '../lib/router'

const DOCS = {
  methodology: { src: methodology, title: 'Methodology · Career2032' },
  sources: { src: sources, title: 'Data sources and licences · Career2032' },
}

export default function Doc({ doc }: { doc: keyof typeof DOCS }) {
  const d = DOCS[doc]
  useDocumentTitle(d.title)
  const body = useMemo(() => renderMarkdown(d.src), [d.src])
  useEffect(() => {
    const hash = decodeURIComponent(window.location.hash.slice(1))
    if (hash) document.getElementById(hash)?.scrollIntoView()
  }, [doc])
  return (
    <main id="main" className="mx-auto max-w-[84rem] px-5 pt-10 pb-10 sm:px-8 sm:pt-14">
      <article className="prose-doc text-ink-2 [&_h1]:text-ink [&_h2]:text-ink [&_h3]:text-ink [&_strong]:text-ink">{body}</article>
    </main>
  )
}

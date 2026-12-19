// Share and save: a link carrying only the occupation and country, LinkedIn,
// a PNG image and a printable plan. Nothing is uploaded anywhere.
import { useState } from 'react'
import type { Report } from '../../engine/report'
import type { Meta } from '../../engine/types'
import { Link } from '../../lib/router'
import { comparePath, resultPath, SITE_URL } from '../../lib/urls'
import { Icon } from '../Icon'

export function SharePanel({ r, meta, onPrintPlan }: { r: Report; meta: Meta; onPrintPlan: () => void }) {
  const url = `${SITE_URL}${resultPath(r.occ.slug, r.country.code)}`
  const [status, setStatus] = useState<string>('')
  const [busy, setBusy] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Link copied.')
    } catch {
      setStatus(`Copy this link: ${url}`)
    }
  }
  const download = async () => {
    setBusy(true)
    setStatus('Creating image…')
    try {
      const { renderShareCard } = await import('../../lib/shareCard')
      const blob = await renderShareCard(r, meta, url)
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `career2032-${r.occ.slug}-${r.country.code.toLowerCase()}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      setStatus('Image downloaded.')
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'The image could not be created.')
    } finally {
      setBusy(false)
    }
  }
  const linkedIn = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`

  return (
    <div className="no-print space-y-2">
      <p className="text-[0.8125rem] font-semibold text-ink-2">Share or save</p>
      <ul className="space-y-0.5 text-[0.9375rem]">
        <li>
          <button type="button" className="linklike inline-flex items-center gap-2 py-1 no-underline" onClick={copy}>
            <Icon name="link" size={17} /> Copy link
          </button>
        </li>
        <li>
          <a className="inline-flex items-center gap-2 py-1 no-underline" href={linkedIn} target="_blank" rel="noopener">
            <Icon name="share" size={17} /> Share on LinkedIn<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </li>
        <li>
          <button type="button" className="linklike inline-flex items-center gap-2 py-1 no-underline" onClick={download} disabled={busy}>
            <Icon name="download" size={17} /> Download image
          </button>
        </li>
        <li>
          <button type="button" className="linklike inline-flex items-center gap-2 py-1 no-underline" onClick={onPrintPlan}>
            <Icon name="print" size={17} /> Print the 90-day plan
          </button>
        </li>
        <li>
          <Link className="inline-flex items-center gap-2 py-1 no-underline" href={comparePath({ slug: r.occ.slug, cc: r.country.code })}>
            <Icon name="compare" size={17} /> Compare
          </Link>
        </li>
      </ul>
      <p className="min-h-5 text-[0.8125rem] text-ink-3" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  )
}

// A results section: the text column plus its evidence notes, which sit in the
// right margin on wide screens and fold under the section on smaller ones.
import type { ReactNode } from 'react'
import { EVIDENCE_KIND_LABEL, type EvidenceItem } from '../../engine/report'
import { Disclosure } from '../Disclosure'
import { EvidenceGlyph } from '../EvidenceGlyph'
import { Icon } from '../Icon'

export function sourceLine(e: EvidenceItem): string {
  const parts: string[] = []
  if (e.source) {
    parts.push(e.source.name)
    parts.push(e.source.publishedLabel ?? (e.source.published ? `published ${e.source.published}` : 'publication date not stated'))
  }
  if (e.period && e.period !== '—') parts.push(e.period)
  if (e.geography && e.geography !== '—') parts.push(e.geography)
  if (e.locator) parts.push(e.locator)
  return parts.join(' · ')
}

export function EvidenceNote({ e, compact = false }: { e: EvidenceItem; compact?: boolean }) {
  return (
    <li className="py-3 first:pt-0">
      <p className="flex items-center gap-1.5 text-[0.8125rem] font-semibold tracking-[0.01em] text-ink-2">
        <EvidenceGlyph kind={e.kind} /> {EVIDENCE_KIND_LABEL[e.kind]}
      </p>
      <p className={`mt-1 ${compact ? 'text-[0.875rem]' : 'text-[0.9375rem]'} leading-snug text-ink`}>{e.claim}</p>
      {(e.source || e.locator) && <p className="mt-1 text-[0.8125rem] leading-snug text-ink-3">{sourceLine(e)}</p>}
      {(e.url || e.source?.landing) && (
        <a
          className="mt-1 inline-flex items-center gap-1 text-[0.8125rem]"
          href={e.url ?? e.source!.landing}
          target="_blank"
          rel="noopener"
        >
          {e.url ? 'Open the cited source' : 'Source page'}
          <Icon name="external" size={13} />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      )}
    </li>
  )
}

function SectionNotes({ items }: { items: EvidenceItem[] }) {
  if (!items.length) return null
  const list = (compact: boolean) => (
    <ul className="divide-y divide-rule">
      {items.map((e) => (
        <EvidenceNote key={e.id} e={e} compact={compact} />
      ))}
    </ul>
  )
  return (
    <>
      <aside className="notes-col hidden xl:block" aria-label="Evidence for this section">
        <div className="border-t-2 border-ink pt-3">{list(true)}</div>
      </aside>
      <div className="xl:hidden">
        <Disclosure summary={`Evidence for this section (${items.length})`} className="border-t border-rule pt-4">
          <div className="pt-3">{list(false)}</div>
        </Disclosure>
      </div>
    </>
  )
}

export function Section({
  id,
  title,
  intro,
  notes,
  children,
}: {
  id: string
  title: string
  intro?: ReactNode
  notes: EvidenceItem[]
  children: ReactNode
}) {
  return (
    <section id={id} data-section={id} aria-labelledby={`${id}-h`} className="scroll-mt-6 border-t border-rule pt-10 pb-6">
      <div className="section-grid">
        <div className="min-w-0">
          <h2 id={`${id}-h`} className="text-[1.75rem] leading-tight font-semibold text-ink sm:text-[2rem]">
            {title}
          </h2>
          {intro && <div className="measure mt-2 text-ink-2">{intro}</div>}
          <div className="mt-6">{children}</div>
        </div>
        <SectionNotes items={notes} />
      </div>
    </section>
  )
}

export function SubHeading({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h3 id={id} className="mt-10 mb-3 text-[1.25rem] leading-snug font-semibold text-ink first:mt-0">
      {children}
    </h3>
  )
}

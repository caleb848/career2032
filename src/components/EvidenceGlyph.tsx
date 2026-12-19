import type { EvidenceKind } from '../engine/report'

/** Evidence-kind marks: filled dot = measured, ring = published projection, diamond = Career2032 analysis. */
export function EvidenceGlyph({ kind, size = 11 }: { kind: EvidenceKind; size?: number }) {
  const c = 'var(--color-ink-2)'
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" focusable="false" className="glyph">
      {kind === 'measured' && <circle cx="6" cy="6" r="4.5" fill={c} />}
      {kind === 'projection' && <circle cx="6" cy="6" r="4" fill="none" stroke={c} strokeWidth="1.6" />}
      {kind === 'analysis' && <path d="M6 1.4 10.6 6 6 10.6 1.4 6Z" fill="none" stroke={c} strokeWidth="1.5" strokeLinejoin="round" />}
    </svg>
  )
}

export function EvidenceKey() {
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
      <span className="inline-flex items-center gap-1.5">
        <EvidenceGlyph kind="measured" /> Measured data
      </span>
      <span className="inline-flex items-center gap-1.5">
        <EvidenceGlyph kind="projection" /> Published projection
      </span>
      <span className="inline-flex items-center gap-1.5">
        <EvidenceGlyph kind="analysis" /> Career2032 analysis
      </span>
    </p>
  )
}

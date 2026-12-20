// Custom charts. Each one is a figure whose values are also stated in the
// surrounding text or in an accessible label, so no value depends on colour or
// hover alone.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { TaskGroup } from '../../engine/types'
import { LABEL_GAP, LINE_BREAK, placeLabel, type LabelPlacement } from './labels'

const fmtSigned = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString('en', { maximumFractionDigits: 1 })}%`

/* ---------- projected change: dot plot against the all-occupations average ---------- */

export interface DotRow {
  key: string
  label: string
  sub?: string
  value: number
  emphasis: boolean
}

function niceDomain(values: number[]): [number, number, number[]] {
  const lo = Math.min(-5, ...values)
  const hi = Math.max(15, ...values)
  const span = hi - lo
  const step = span > 60 ? 20 : span > 30 ? 10 : 5
  const min = Math.floor((lo - step * 0.4) / step) * step
  const max = Math.ceil((hi + step * 0.4) / step) * step
  const ticks: number[] = []
  for (let t = min; t <= max + 1e-9; t += step) ticks.push(Math.round(t))
  return [min, max, ticks]
}

const BANDS: { from: number; to: number; tone: string; name: string }[] = [
  { from: -Infinity, to: -1, tone: 'oklch(0.945 0.03 75)', name: 'Decline' },
  { from: -1, to: 1, tone: 'oklch(0.935 0.008 85)', name: 'Little change' },
  { from: 1, to: 5, tone: 'oklch(0.955 0.022 160)', name: 'Modest growth' },
  { from: 5, to: Infinity, tone: 'oklch(0.94 0.035 160)', name: 'Growth' },
]

const labelStyle = (side: LabelPlacement['side'], dotPct: number) =>
  side === 'left' ? { right: `calc(${100 - dotPct}% + ${LABEL_GAP}px)` } : { left: `calc(${dotPct}% + ${LABEL_GAP}px)` }

export function DotPlot({
  rows,
  reference,
  label,
}: {
  rows: DotRow[]
  reference: { label: string; value: number } | null
  label: string
}) {
  const values = rows.map((r) => r.value).concat(reference ? [reference.value] : [])
  const [min, max, ticks] = niceDomain(values)
  const x = (v: number) => ((v - min) / (max - min)) * 100
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setSettled(true)))
    return () => cancelAnimationFrame(id)
  }, [])
  const zero = x(0)

  // Value labels sit right of their dot, or left of it near the right edge. Once the plot's width is
  // known, a label that would cross the dashed reference line moves to the other side of its dot; if
  // neither side is clear, the line breaks behind the label (see placeLabel).
  const axisRef = useRef<HTMLDivElement>(null)
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([])
  const [placed, setPlaced] = useState<LabelPlacement[] | null>(null)
  const refValue = reference?.value ?? null
  useLayoutEffect(() => {
    const axis = axisRef.current
    if (!axis) return
    const place = () => {
      const width = axis.clientWidth
      if (!width) return
      const next = rows.map((r, i) =>
        placeLabel((x(r.value) / 100) * width, labelRefs.current[i]?.offsetWidth ?? 0, refValue == null ? null : (x(refValue) / 100) * width, width),
      )
      const same = (a: LabelPlacement, b: LabelPlacement) => a.side === b.side && a.overLine === b.overLine
      setPlaced((prev) => (prev && prev.length === next.length && prev.every((v, i) => same(v, next[i])) ? prev : next))
    }
    place()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(place)
    observer.observe(axis)
    return () => observer.disconnect()
    // x() depends only on min and max
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, refValue, min, max])

  const lineClass = 'absolute border-l-[1.5px] border-dashed border-ink-2'
  const lineStyle = reference
    ? { left: `${x(reference.value)}%`, borderImage: 'repeating-linear-gradient(to bottom, var(--color-ink-2) 0 6px, transparent 6px 10px) 1' }
    : undefined
  const bandLayer = (breakLine: boolean) => (
    <div className="absolute inset-0" aria-hidden="true">
      {BANDS.map((b) => {
        const l = x(Math.max(min, b.from))
        const r = x(Math.min(max, b.to))
        return r > l ? <div key={b.name} className="absolute inset-y-0" style={{ left: `${l}%`, width: `${r - l}%`, background: b.tone }} /> : null
      })}
      {reference &&
        (breakLine ? (
          <>
            <div data-reference-line className={`${lineClass} top-0`} style={{ ...lineStyle, height: `calc(50% - ${LINE_BREAK}px)` }} />
            <div data-reference-line className={`${lineClass} bottom-0`} style={{ ...lineStyle, height: `calc(50% - ${LINE_BREAK}px)` }} />
          </>
        ) : (
          <div data-reference-line className={`${lineClass} inset-y-0`} style={lineStyle} />
        ))}
    </div>
  )

  return (
    <figure className="my-6" aria-label={label} role="group">
      {reference && (
        <div className="relative ml-0 h-6 sm:ml-[15.5rem]" aria-hidden="true">
          <span
            className="absolute top-0 text-[0.8125rem] whitespace-nowrap text-ink-2"
            style={
              x(reference.value) > 60
                ? { right: `${100 - x(reference.value)}%`, paddingRight: 6 }
                : { left: `${x(reference.value)}%`, paddingLeft: 6 }
            }
          >
            {reference.label} {fmtSigned(reference.value)}
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-[15rem_minmax(0,1fr)] sm:gap-x-2">
        {rows.map((r, i) => {
          const at: LabelPlacement = placed?.[i] ?? { side: x(r.value) > 78 ? 'left' : 'right', overLine: false }
          return (
            <div key={r.key} className="contents">
              <div className="pt-2 pr-2 text-[0.9375rem] leading-snug sm:pt-3 sm:pb-3">
                <span className={r.emphasis ? 'font-semibold text-ink' : 'text-ink-2'}>{r.label}</span>
                {r.sub && <span className="block text-[0.8125rem] text-ink-3">{r.sub}</span>}
              </div>
              <div data-plot-row className="relative h-12 sm:h-auto sm:min-h-14">
                {bandLayer(at.overLine)}
                <div className="absolute inset-x-0 top-1/2 h-px bg-rule" aria-hidden="true" />
                <div
                  className="marker-settle absolute top-1/2"
                  style={{ left: `${settled ? x(r.value) : zero}%`, transitionProperty: 'left' }}
                  aria-hidden="true"
                >
                  <span
                    className={`block -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper ${r.emphasis ? 'h-4 w-4 bg-ink' : 'h-3 w-3 bg-ink-3'}`}
                  />
                </div>
                <span
                  data-value-label
                  ref={(el) => {
                    labelRefs.current[i] = el
                  }}
                  className={`absolute top-1/2 -translate-y-1/2 text-[0.9375rem] whitespace-nowrap ${r.emphasis ? 'font-semibold text-ink' : 'text-ink-2'}`}
                  style={labelStyle(at.side, x(r.value))}
                >
                  {fmtSigned(r.value)}
                </span>
              </div>
            </div>
          )
        })}
      </div>
      <div ref={axisRef} className="relative mt-1 h-5 sm:ml-[15.5rem]" aria-hidden="true">
        {ticks.map((t, i) => (
          <span
            key={t}
            className={`absolute text-xs text-ink-3 tabular-nums ${i === 0 ? '' : i === ticks.length - 1 ? '-translate-x-full' : '-translate-x-1/2'}`}
            style={{ left: `${x(t)}%` }}
          >
            {t === 0 ? '0%' : fmtSigned(t)}
          </span>
        ))}
      </div>
      <figcaption className="mt-3 text-[0.8125rem] leading-relaxed text-ink-3">
        Projected change in employment over ten years. Shading marks Career2032's bands: decline (−1% or less), little change (−1%
        to +1%), modest growth (+1% to +5%) and growth (+5% or more)
        {reference ? '; the dashed line is the average for all occupations.' : '.'}
      </figcaption>
    </figure>
  )
}

/* ---------- ordinal step scale (ILO gradients, BLS categories, COPS conditions) ---------- */

export function StepScale({
  steps,
  selected,
  label,
  startLabel,
  endLabel,
}: {
  steps: { id: string; label: string }[]
  selected: string
  label: string
  startLabel?: string
  endLabel?: string
}) {
  const idx = steps.findIndex((s) => s.id === selected)
  const n = steps.length
  // The label starts at its segment's left edge in the first half of the scale and ends at its
  // right edge in the second half, so it can never run past either end of the bar.
  const anchor = idx < n / 2 ? { left: `${(idx / n) * 100}%` } : { right: `${(1 - (idx + 1) / n) * 100}%` }
  return (
    <figure className="my-5 max-w-[34rem]" role="img" aria-label={label}>
      <div className="relative h-7" aria-hidden="true">
        {idx >= 0 && (
          <span
            className="absolute bottom-1 text-[0.9375rem] font-semibold whitespace-nowrap text-ink"
            style={anchor}
          >
            {steps[idx].label}
          </span>
        )}
      </div>
      <div className="flex gap-[2px]" aria-hidden="true">
        {steps.map((s, i) => (
          <span
            key={s.id}
            className={`h-2.5 flex-1 ${i === 0 ? 'rounded-l-full' : ''} ${i === n - 1 ? 'rounded-r-full' : ''} ${i === idx ? 'bg-accent' : 'bg-paper-3'}`}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between gap-6 text-[0.8125rem] text-ink-3" aria-hidden="true">
        <span>{startLabel ?? steps[0].label}</span>
        <span className="text-right">{endLabel ?? steps[n - 1].label}</span>
      </div>
    </figure>
  )
}

/* ---------- task statements: one square per O*NET task ---------- */

export const GROUP_COLOR: Record<TaskGroup, string> = {
  automation: 'var(--color-routine)',
  augmentation: 'var(--color-assisted)',
  human: 'var(--color-human)',
}

export function GroupKey({ group, size = 10 }: { group: TaskGroup; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block flex-none rounded-[2px]"
      style={{ width: size, height: size, background: GROUP_COLOR[group] }}
    />
  )
}

export function TaskUnits({
  groups,
  labels,
  total,
}: {
  groups: { group: TaskGroup; tasks: { id: number; text: string }[] }[]
  labels: Record<TaskGroup, string>
  total: number
}) {
  const summary = groups.map((g) => `${g.tasks.length} ${labels[g.group].toLowerCase()}`).join(', ')
  return (
    <figure className="my-6" role="img" aria-label={`${total} O*NET task statements: ${summary}.`}>
      <div className="space-y-3" aria-hidden="true">
        {groups.map((g) => (
          <div key={g.group} className="grid grid-cols-[9.5rem_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <div className="flex items-center gap-2 pt-px text-[0.9375rem] leading-tight text-ink">
              <GroupKey group={g.group} />
              <span>
                {labels[g.group]} <span className="text-ink-3 tabular-nums">{g.tasks.length}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-[3px] pt-[3px]">
              {g.tasks.map((t) => (
                <span
                  key={t.id}
                  title={t.text}
                  className="block h-3.5 w-3.5 rounded-[2px]"
                  style={{ background: GROUP_COLOR[g.group] }}
                />
              ))}
              {g.tasks.length === 0 && <span className="text-[0.8125rem] text-ink-3">None</span>}
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mt-3 text-[0.8125rem] text-ink-3">
        Each square is one task statement. Counts are not shares of working time.
      </figcaption>
    </figure>
  )
}

/* ---------- direction mark beside the headline finding ---------- */

export function DirectionMark({ direction }: { direction: string }) {
  const tone =
    direction === 'growth' || direction === 'modest'
      ? { bg: 'oklch(0.93 0.045 160)', fg: 'var(--color-grow)' }
      : direction === 'decline'
        ? { bg: 'oklch(0.93 0.05 75)', fg: 'var(--color-decline)' }
        : { bg: 'var(--color-paper-3)', fg: 'var(--color-ink-2)' }
  const path =
    direction === 'growth'
      ? 'M9 19 19 9M11.5 9H19v7.5'
      : direction === 'modest'
        ? 'M8 17.5 19.5 11.5M13 10.5l6.5 1-2.5 6'
        : direction === 'decline'
          ? 'M9 9l10 10M19 11.5V19h-7.5'
          : direction === 'flat'
            ? 'M7.5 14h13M16 9.5l4.5 4.5-4.5 4.5'
            : direction === 'mixed'
              ? 'M7.5 11h13M16.5 7l4 4-4 4M20.5 17h-13M11.5 13l-4 4 4 4'
              : 'M9 14h10'
  return (
    <svg width="44" height="44" viewBox="0 0 28 28" aria-hidden="true" className="flex-none">
      <circle cx="14" cy="14" r="14" fill={tone.bg} />
      <path d={path} fill="none" stroke={tone.fg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

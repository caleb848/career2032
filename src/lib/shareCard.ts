// Draws the downloadable share image in the browser. Every image states its
// forecast periods, its limits and its sources, as the result page does.
import { fmtPct } from '../engine/format'
import type { Report } from '../engine/report'
import type { Meta, TaskGroup } from '../engine/types'

const W = 1200
const H = 1500
const PAD = 84
const C = {
  paper: '#f8f4ec',
  ink: '#181f23',
  ink2: '#41494d',
  ink3: '#5c6368',
  rule: '#d5d0c7',
  accent: '#0a625e',
  group: { automation: '#bc7d19', augmentation: '#0095a9', human: '#006a48' } as Record<TaskGroup, string>,
}
const SERIF = '"Source Serif 4", Georgia, serif'
const SANS = '"Source Sans 3", "Segoe UI", system-ui, sans-serif'

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width <= maxWidth) line = test
    else {
      if (line) lines.push(line)
      line = w
      if (lines.length === maxLines) break
    }
  }
  if (lines.length < maxLines && line) lines.push(line)
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    let last = lines[maxLines - 1]
    while (ctx.measureText(`${last}…`).width > maxWidth && last.includes(' ')) last = last.slice(0, last.lastIndexOf(' '))
    lines[maxLines - 1] = `${last}…`
  }
  return lines
}

function text(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, color: string, maxWidth: number, maxLines: number, lineHeight: number): number {
  ctx.font = font
  ctx.fillStyle = color
  const lines = wrap(ctx, t, maxWidth, maxLines)
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight))
  return y + lines.length * lineHeight
}

export function nationalLine(r: Report, meta: Meta): string {
  const n = r.national
  if (n?.country === 'US') return `U.S. BLS projections 2025–2035: ${n.growthLabel.replace(/\s*\(.*\)$/, '').toLowerCase()} (${n.growthLabel.match(/\((.*)\)/)?.[1] ?? 'see source'})`
  if (n?.country === 'CA') {
    const p = n.primary
    if (p && p.growthPct == null) return `Canada, COPS 2026–2035: no employment projection published for NOC ${p.noc}`
    if (p?.growthPct != null)
      return `Canada, COPS 2026–2035: employment ${fmtPct(p.growthPct)} by 2035 (all occupations ${fmtPct(n.average)})${p.flmc ? `; ${meta.flmcLabels[p.flmc].toLowerCase()}` : ''}`
    // Low confidence: the same groups and range as the headline note.
    if (n.range && n.range.min !== n.range.max)
      return `Canada, COPS 2026–2035: linked unit groups range from ${fmtPct(n.range.min)} to ${fmtPct(n.range.max)} by 2035 (linked with low confidence)`
    const vals = n.linked.map((c) => c.growthPct).filter((v): v is number => v != null)
    if (!vals.length) return 'Canada, COPS 2026–2035: projection linked with low confidence'
    const lo = Math.min(...vals)
    const hi = Math.max(...vals)
    return lo === hi
      ? `Canada, COPS 2026–2035: employment ${fmtPct(lo)} by 2035 in the linked unit group${vals.length > 1 ? 's' : ''} (linked with low confidence)`
      : `Canada, COPS 2026–2035: linked unit groups range from ${fmtPct(lo)} to ${fmtPct(hi)} by 2035 (linked with low confidence)`
  }
  if (n?.country === 'GB') {
    // Low confidence: the outlook rests on several groups, so the card gives their range, as the headline note does.
    if (n.confidence === 'low' && n.range && n.range.min !== n.range.max)
      return `UK Skills Imperative 2035: linked occupational groups range from ${fmtPct(n.range.min)} to ${fmtPct(n.range.max)}, 2025 to 2035 (linked with low confidence)`
    return `UK Skills Imperative 2035, occupational group ${n.group.code}: jobs ${fmtPct(n.group.changePct)} from 2025 to 2035 (all occupations ${fmtPct(n.average)})`
  }
  return `No occupation-level projection for ${r.country.name} in the dataset; global occupational outlook`
}

/** The WEF signal for the card: direct or member matches only, never figures from the report. */
export function wefLine(r: Report): string | null {
  const role = r.global.roles.find((x) => x.match !== 'partial' && x.lists.length > 0)
  if (!role) return null
  const trends = new Set(role.lists.map((l) => l.trend))
  const pages = [...new Set(role.lists.map((l) => l.page))].sort((a, b) => a - b)
  const cite = `WEF report, ${pages.length > 1 ? 'pp.' : 'p.'} ${pages.join(', ')}`
  const what =
    trends.size > 1
      ? 'on both the expected-growth and expected-decline lists'
      : trends.has('growth')
        ? 'among the roles employers expect to grow most'
        : 'among the roles employers expect to decline most'
  return `“${role.role}”: ${what}, 2027–2032 (${cite})`
}

/**
 * Type sizes [px, line height, max lines] and spacing. Later layouts are used
 * only when the content would reach the footer: first smaller type, then
 * single-line facts, then single-line titles. The WEF line always keeps two lines.
 */
const LAYOUTS = [
  { title: [70, 80, 2], head: [54, 62, 2], nat: [29, 40, 2], gapHead: 56, fact: [28, 38, 2], sq: 18, gap: 5 },
  { title: [62, 70, 2], head: [48, 56, 2], nat: [27, 36, 2], gapHead: 44, fact: [26, 34, 2], sq: 16, gap: 4 },
  { title: [58, 66, 2], head: [46, 54, 2], nat: [26, 34, 2], gapHead: 40, fact: [26, 34, 1], sq: 14, gap: 4 },
  { title: [56, 64, 1], head: [44, 52, 1], nat: [26, 34, 2], gapHead: 32, fact: [24, 32, 1], sq: 12, gap: 4 },
] as const
type Layout = (typeof LAYOUTS)[number]

const FOOT_TOP = H - PAD - 236
/** Content must end this far above the footer rule. */
const CONTENT_LIMIT = FOOT_TOP - 34 - 28

/** Draws the occupation, headline, facts and tasks; returns the y where the content ends. */
function drawContent(ctx: CanvasRenderingContext2D, r: Report, meta: Meta, L: Layout): number {
  const inner = W - PAD * 2
  let y = PAD + 150
  y = text(ctx, r.occ.title, PAD, y, `600 ${L.title[0]}px ${SERIF}`, C.ink, inner, L.title[2], L.title[1])
  const tier =
    r.headline.basis !== 'national'
      ? 'global occupational outlook'
      : r.country.code === 'GB'
        ? 'national projection for its occupational group'
        : 'national occupation projection'
  y = text(ctx, `${r.country.name} · ${tier}`, PAD, y + 6, `400 32px ${SANS}`, C.ink2, inner, 1, 40)

  // Headline
  y += L.gapHead
  y = text(ctx, r.headline.label, PAD, y, `600 ${L.head[0]}px ${SERIF}`, C.ink, inner, L.head[2], L.head[1])
  y = text(ctx, nationalLine(r, meta), PAD, y + 8, `400 ${L.nat[0]}px ${SANS}`, C.ink2, inner, L.nat[2], L.nat[1])

  // Facts
  y += 40
  ctx.fillStyle = C.rule
  ctx.fillRect(PAD, y - 6, inner, 1.5)
  y += 44
  const fact = (label: string, value: string, maxLines: number = L.fact[2]) => {
    ctx.font = `600 ${L.fact[0]}px ${SANS}`
    ctx.fillStyle = C.ink
    ctx.fillText(label, PAD, y)
    y = text(ctx, value, PAD + 290, y, `400 ${L.fact[0]}px ${SANS}`, C.ink2, inner - 290, maxLines, L.fact[1]) + 18
  }
  fact('AI exposure', r.exposure ? `ILO 2025: ${r.exposure.iloLabel.charAt(0)}${r.exposure.iloLabel.slice(1).toLowerCase()} (${r.exposure.iscoTitle})` : 'No ILO classification linked')
  fact('How work may change', r.transformation.label)
  fact('Skills to build', r.skills.picks.slice(0, 3).map((p) => p.def.name).join(' · '))
  const wef = wefLine(r)
  if (wef) fact('Global employers', wef, 2)

  // Task statements: one square per O*NET task
  ctx.font = `600 ${L.fact[0]}px ${SANS}`
  ctx.fillStyle = C.ink
  ctx.fillText('Tasks', PAD, y)
  const groups: TaskGroup[] = ['automation', 'augmentation', 'human']
  const names = { automation: 'Routine', augmentation: 'AI-assisted', human: 'Human-led' }
  const step = L.sq + L.gap
  let gy = y - 22
  for (const g of groups) {
    const n = r.tasks.groups[g].length
    ctx.font = `400 26px ${SANS}`
    ctx.fillStyle = C.ink2
    ctx.fillText(`${names[g]} ${n}`, PAD + 290, gy + 21)
    const sx = PAD + 290 + 190
    const perRow = Math.floor((W - PAD - sx) / step)
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = C.group[g]
      ctx.beginPath()
      ctx.roundRect(sx + (i % perRow) * step, gy + 4 + Math.floor(i / perRow) * step, L.sq, L.sq, 3)
      ctx.fill()
    }
    gy += Math.max(1, Math.ceil(n / perRow)) * step + 14
  }
  y = gy + 12
  return text(ctx, 'One square per O*NET task statement; counts are not shares of working time.', PAD + 290, y, `400 22px ${SANS}`, C.ink3, inner - 290, 2, 30)
}

export async function renderShareCard(r: Report, meta: Meta, url: string): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`600 72px ${SERIF}`),
    document.fonts.load(`400 30px ${SANS}`),
    document.fonts.load(`600 30px ${SANS}`),
  ]).catch(() => undefined)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available in this browser.')
  ctx.textBaseline = 'alphabetic'

  // Measure on a scratch canvas first and step down to a tighter layout
  // when the content would reach the footer.
  const probe = document.createElement('canvas')
  probe.width = W
  probe.height = H
  const pctx = probe.getContext('2d')
  let layout: Layout = LAYOUTS[0]
  if (pctx) {
    pctx.textBaseline = 'alphabetic'
    for (const L of LAYOUTS) {
      layout = L
      if (drawContent(pctx, r, meta, L) <= CONTENT_LIMIT) break
      pctx.clearRect(0, 0, W, H)
    }
  }

  ctx.fillStyle = C.paper
  ctx.fillRect(0, 0, W, H)
  const inner = W - PAD * 2

  // Masthead
  ctx.font = `600 40px ${SERIF}`
  ctx.fillStyle = C.ink
  ctx.fillText('Career', PAD, PAD + 30)
  const cw = ctx.measureText('Career').width
  ctx.fillStyle = C.accent
  ctx.fillText('2032', PAD + cw, PAD + 30)
  ctx.font = `400 26px ${SANS}`
  ctx.fillStyle = C.ink3
  const tag = 'Occupational outlook to 2032'
  ctx.fillText(tag, W - PAD - ctx.measureText(tag).width, PAD + 28)
  ctx.fillStyle = C.ink
  ctx.fillRect(PAD, PAD + 58, inner, 3)

  drawContent(ctx, r, meta, layout)

  // Limits, periods and sources, anchored to the bottom
  let by = FOOT_TOP
  ctx.fillStyle = C.rule
  ctx.fillRect(PAD, by - 34, inner, 1.5)
  const periods = [...r.forecastPeriods, 'ILO exposure assessed 2025'].join(' · ')
  by = text(ctx, `Forecast periods: ${periods}.`, PAD, by, `400 23px ${SANS}`, C.ink2, inner, 2, 31)
  by = text(
    ctx,
    'Describes an occupation, not any individual. Not a prediction that anyone will lose or keep a job. National projections are included only for the US, Canada and the UK (the UK’s for occupational groups).',
    PAD,
    by + 4,
    `400 23px ${SANS}`,
    C.ink2,
    inner,
    3,
    31,
  )
  by = text(
    ctx,
    'Sources: O*NET 31.1 (USDOL/ETA, CC BY 4.0); ILO Working Paper 140 (CC BY 4.0, adapted); WEF Future of Jobs Report 2027; BLS; ESDC COPS (OGL–Canada); UK DfE (OGL v3).',
    PAD,
    by + 4,
    `400 21px ${SANS}`,
    C.ink3,
    inner,
    2,
    29,
  )
  // The link has no spaces to wrap at, so it is set smaller until it fits.
  const link = url.replace(/^https?:\/\//, '')
  let size = 21
  ctx.font = `600 ${size}px ${SANS}`
  while (size > 13 && ctx.measureText(link).width > inner) ctx.font = `600 ${--size}px ${SANS}`
  ctx.fillStyle = C.ink3
  ctx.fillText(link, PAD, by + 10)
  text(ctx, 'Independent open-source project by Caleb; not affiliated with the WEF, ILO or any government.', PAD, by + 39, `600 21px ${SANS}`, C.ink3, inner, 1, 29)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Image could not be created.'))), 'image/png'))
}

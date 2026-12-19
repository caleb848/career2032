const nf = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })

export function fmtInt(n: number | null | undefined): string {
  return n == null ? '—' : nf.format(n)
}

/** Rounds employment to a sensible precision for display (never more precise than the source). */
export function fmtEmployment(n: number | null | undefined): string {
  if (n == null) return '—'
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)} million`
  return nf.format(Math.round(n / 100) * 100)
}

export function fmtPct(p: number | null | undefined, signed = true): string {
  if (p == null) return '—'
  const s = Math.abs(p).toFixed(1).replace(/\.0$/, '')
  if (!signed) return `${s}%`
  return `${p > 0 ? '+' : p < 0 ? '−' : '±'}${s}%`
}

/** O*NET importance anchors (1 Not important … 5 Extremely important). */
export function importanceLabel(im: number | null | undefined): string {
  if (im == null) return 'not rated'
  if (im >= 4.5) return 'extremely important'
  if (im >= 3.5) return 'very important'
  if (im >= 2.5) return 'important'
  if (im >= 1.5) return 'somewhat important'
  return 'not important'
}

export function truncateWords(text: string, max = 90): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.]$/, '') + '…'
}

/**
 * Letters in the longest piece of a title that a browser will not break across
 * lines: pieces end at spaces and after hyphens, but not at slashes. Headings
 * use it (as --letters, with .title-fit) to shrink just enough for a long word
 * such as "Telecommunications" to fit a narrow screen.
 */
export function longestUnbreakable(title: string): number {
  return Math.max(1, ...title.split(/\s+|(?<=-)/).map((s) => s.length))
}

export function listJoin(items: string[], conj = 'and'): string {
  if (items.length <= 1) return items.join('')
  // Items that contain 'and' or commas themselves are separated by semicolons.
  const sep = items.some((i) => / and |,/.test(i)) ? '; ' : ', '
  if (items.length === 2) return sep === '; ' ? `${items[0]}; ${conj} ${items[1]}` : `${items[0]} ${conj} ${items[1]}`
  return `${items.slice(0, -1).join(sep)}${sep}${conj} ${items[items.length - 1]}`
}

/** 'Strong risk of Shortage' -> 'Strong risk of shortage'. */
export function sentenceCase(s: string): string {
  return s.charAt(0) + s.slice(1).toLowerCase()
}

/** O*NET element names in running text: lower case, except proper nouns. */
export function elementInText(name: string): string {
  return name.toLowerCase().replace(/\benglish\b/g, 'English')
}

export function lowerFirst(s: string): string {
  return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s
}

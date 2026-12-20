// Placement of the dot plot's value labels, kept apart from the components so it can be unit tested.

export type LabelPlacement = { side: 'right' | 'left'; overLine: boolean }

export const LABEL_GAP = 14 // px from a dot's centre to its label
export const LINE_CLEAR = 4 // px kept clear on each side of the dashed reference line
export const LINE_BREAK = 14 // px above and below a row's centre where the line stops behind a label

/**
 * Where a value label goes, from pixel positions across a plot `width` wide. A label always sits
 * beside its own dot, so it can never be read against the wrong part of the scale: right of the
 * dot by default, left of it when the right side would run off the plot or cross the reference
 * line. When neither side avoids the line, the label keeps the side that fits and the line breaks
 * behind it (`overLine`).
 */
export function placeLabel(dot: number, labelWidth: number, line: number | null, width: number): LabelPlacement {
  const right: [number, number] = [dot + LABEL_GAP, dot + LABEL_GAP + labelWidth]
  const left: [number, number] = [dot - LABEL_GAP - labelWidth, dot - LABEL_GAP]
  const crosses = ([a, b]: [number, number]) => line != null && line > a - LINE_CLEAR && line < b + LINE_CLEAR
  const fitsRight = right[1] <= width
  const fitsLeft = left[0] >= 0
  if (fitsRight && !crosses(right)) return { side: 'right', overLine: false }
  if (fitsLeft && !crosses(left)) return { side: 'left', overLine: false }
  const side = fitsRight ? 'right' : fitsLeft ? 'left' : width - dot >= dot ? 'right' : 'left'
  return { side, overLine: crosses(side === 'right' ? right : left) }
}

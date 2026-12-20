import { describe, expect, it } from 'vitest'
import { LABEL_GAP, LINE_CLEAR, placeLabel } from '../../src/components/charts/labels'

// Positions in pixels across a 350px plot, roughly a phone. A "+3.1%" label is about 40px wide.
describe('dot plot value labels', () => {
  it('sits right of the dot when nothing is in the way', () => {
    expect(placeLabel(100, 40, null, 350)).toEqual({ side: 'right', overLine: false })
    expect(placeLabel(100, 40, 250, 350)).toEqual({ side: 'right', overLine: false })
  })

  it('moves left of the dot when it would cross the reference line', () => {
    // Dot at 100, label would run from 114 to 154; the line at 140 is inside it.
    expect(placeLabel(100, 40, 140, 350)).toEqual({ side: 'left', overLine: false })
    // A line just past the label's end still counts, so the label never touches it.
    expect(placeLabel(100, 40, 156, 350)).toEqual({ side: 'left', overLine: false })
  })

  it('moves left of the dot near the right edge of the plot', () => {
    expect(placeLabel(330, 40, null, 350)).toEqual({ side: 'left', overLine: false })
  })

  it('stays beside its dot and breaks the line when neither side is clear', () => {
    // Near the left edge, with the line just right of the dot: no room on the left.
    expect(placeLabel(30, 40, 60, 350)).toEqual({ side: 'right', overLine: true })
    // UK chart on a phone: +12.2% near the right edge, the +4.3% line just left of it.
    expect(placeLabel(295, 47, 240, 350)).toEqual({ side: 'left', overLine: true })
  })

  it('stays inside the plot when it can, and breaks the line whenever it crosses it', () => {
    const width = 350
    const w = 47
    for (let dot = 0; dot <= width; dot += 5) {
      for (const line of [null, 20, 100, 175, 250, 330]) {
        const { side, overLine } = placeLabel(dot, w, line, width)
        const [a, b] = side === 'right' ? [dot + LABEL_GAP, dot + LABEL_GAP + w] : [dot - LABEL_GAP - w, dot - LABEL_GAP]
        if (dot + LABEL_GAP + w <= width || dot - LABEL_GAP - w >= 0) expect(a >= 0 && b <= width).toBe(true)
        expect(overLine).toBe(line != null && line > a - LINE_CLEAR && line < b + LINE_CLEAR)
      }
    }
  })
})

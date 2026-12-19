import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { elementInText, fmtPct, importanceLabel, listJoin, longestUnbreakable, sentenceCase, truncateWords } from '../../src/engine/format'

describe('text helpers', () => {
  it('counts the longest piece of a title that browsers will not break', () => {
    // Pieces end at spaces and after hyphens; a slash does not end one.
    expect(longestUnbreakable('Telecommunications Line Installers and Repairers')).toBe(18)
    expect(longestUnbreakable('Industrial-Organizational Psychologists')).toBe(14)
    expect(longestUnbreakable('Helpers--Brickmasons, Blockmasons, Stonemasons, and Tile and Marble Setters')).toBe(12)
    expect(longestUnbreakable('Computer Systems Engineers/Architects')).toBe(20)
    expect(longestUnbreakable('Registered Nurses')).toBe(10)
    expect(longestUnbreakable('')).toBe(1)
  })

  it('lower-cases O*NET element names in running text but keeps proper nouns', () => {
    expect(elementInText('English Language')).toBe('English language')
    expect(elementInText('Medicine and Dentistry')).toBe('medicine and dentistry')
    expect(elementInText('Working with Computers')).toBe('working with computers')
  })

  it('sentence-cases agency labels', () => {
    expect(sentenceCase('Strong risk of Shortage')).toBe('Strong risk of shortage')
    expect(sentenceCase('Not Exposed')).toBe('Not exposed')
  })

  it('joins lists, switching to semicolons when an item contains "and" or a comma', () => {
    expect(listJoin([])).toBe('')
    expect(listJoin(['biology'])).toBe('biology')
    expect(listJoin(['biology', 'chemistry'])).toBe('biology and chemistry')
    expect(listJoin(['biology', 'chemistry', 'mathematics'])).toBe('biology, chemistry, and mathematics')
    expect(listJoin(['psychology', 'medicine and dentistry', 'English language'])).toBe(
      'psychology; medicine and dentistry; and English language',
    )
  })

  it('formats signed percentages without false precision', () => {
    expect(fmtPct(25.2)).toBe('+25.2%')
    expect(fmtPct(-3)).toBe('−3%')
    expect(fmtPct(0)).toBe('±0%')
    expect(fmtPct(null)).toBe('—')
  })

  it('maps O*NET importance to anchor labels', () => {
    expect(importanceLabel(4.6)).toBe('extremely important')
    expect(importanceLabel(3.5)).toBe('very important')
    expect(importanceLabel(null)).toBe('not rated')
  })

  it('truncates on a word boundary', () => {
    expect(truncateWords('one two three four', 9)).toBe('one two…')
    expect(truncateWords('short', 9)).toBe('short')
  })
})

describe('source hygiene', () => {
  // A stray control character (for example a backspace written where "\b" was meant)
  // compiles silently and breaks text at runtime.
  const roots = ['src', 'scripts', 'tests', 'data/curated', 'data/provenance']
  const files: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      if (statSync(p).isDirectory()) walk(p)
      else if (/\.(tsx?|py|json|css|md|mjs)$/.test(name)) files.push(p)
    }
  }
  roots.forEach(walk)

  it('has no control characters in source, scripts or curated data', () => {
    const bad = files.filter((f) => /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
    expect(files.length).toBeGreaterThan(20)
  })
})

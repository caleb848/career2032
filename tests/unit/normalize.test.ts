import { describe, expect, it } from 'vitest'
import { matchKey, normalizeTitle } from '../../src/engine/normalize'
import { rows } from './data'

describe('title normalisation', () => {
  it('reproduces every search key built by the Python pipeline', () => {
    const mismatches = rows.filter(([display, key]) => matchKey(display) !== key).slice(0, 10)
    expect(mismatches).toEqual([])
    expect(rows.length).toBeGreaterThan(45000)
  })

  it('folds accents, symbols, British spellings and plurals', () => {
    expect(normalizeTitle('Café Manager')).toBe('cafe manager')
    expect(normalizeTitle('R&D Lead')).toBe('r and d lead')
    expect(matchKey('Registered Nurses')).toBe('registered nurse')
    expect(matchKey('Registered Nurse')).toBe('registered nurse')
    expect(matchKey('Business Analysts')).toBe('business analyst')
  })
})

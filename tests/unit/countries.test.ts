import { describe, expect, it } from 'vitest'
import { COUNTRIES, exactCountry, searchCountries } from '../../src/engine/countries'

describe('country lookup', () => {
  it.each([
    ['Canada', 'CA'],
    ['canada', 'CA'],
    ['UK', 'GB'],
    ['Great Britain', 'GB'],
    ['USA', 'US'],
    ['u.s.', 'US'],
    ['de', 'DE'],
    ['  Australia ', 'AU'],
  ])('“%s” is an exact match for %s', (typed, code) => {
    expect(exactCountry(typed)?.code).toBe(code)
  })

  it('ignores accents and apostrophe styles in names', () => {
    const civ = COUNTRIES.find((c) => c.code === 'CI')!
    const plain = civ.name.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'")
    expect(exactCountry(plain)?.code).toBe('CI')
  })

  it('does not treat a prefix as an exact match', () => {
    expect(exactCountry('Cana')).toBeNull()
    expect(exactCountry('')).toBeNull()
    expect(searchCountries('Cana', 3)[0].code).toBe('CA')
  })

  it('lists 244 economies, each with a unique code', () => {
    expect(COUNTRIES).toHaveLength(244)
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(244)
  })
})

import { describe, expect, it } from 'vitest'
import { queryVariants, resolveQuery, searchRows, type Resolution } from '../../src/engine/search'
import { codeAt, rows } from './data'

function resolve(title: string): { res: Resolution; stripped: boolean; partial: boolean } {
  const r = searchRows(rows, title, 8)
  return { res: resolveQuery(r), stripped: r.strippedSeniority, partial: r.partial }
}
const direct = (title: string) => {
  const { res } = resolve(title)
  return res.kind === 'direct' ? codeAt(res.occ) : `not direct (${res.kind})`
}
const picks = (title: string) => {
  const { res } = resolve(title)
  return res.kind === 'pick' ? res.candidates.map((c) => codeAt(c.occ)) : []
}

describe('job title search: titles named in the brief', () => {
  it.each([
    ['Graphic Designer', '27-1024.00'],
    ['Software Engineer', '15-1252.00'],
    ['Structural Engineer', '17-2051.00'],
    ['Accountant', '13-2011.00'],
    ['Registered Nurse', '29-1141.00'],
    ['SEO Specialist', '13-1161.01'],
    ['Electrician', '47-2111.00'],
    ['Construction Project Manager', '11-9021.00'],
    ['Marketing Manager', '11-2021.00'],
  ])('%s goes straight to %s', (title, code) => {
    expect(direct(title)).toBe(code)
  })

  it('Senior Project Manager sets seniority aside and asks which project role fits', () => {
    const { res, stripped } = resolve('Senior Project Manager')
    expect(stripped).toBe(true)
    expect(res.kind).toBe('pick')
    const codes = picks('Senior Project Manager')
    expect(codes.slice(0, 2)).toEqual(['13-1082.00', '15-1299.09'])
    expect(codes).not.toContain('11-3051.06')
  })

  it.each([
    ['Marketing Project Manager', ['13-1082.00', '11-2021.00']],
    ['Creative Director', ['27-1011.00', '11-2011.00']],
    ['Media Buyer', ['13-1023.00', '27-3031.00']],
    ['Teacher', ['25-2021.00', '25-2031.00']],
    ['Nurse', ['29-1141.00', '29-2061.00', '29-1171.00']],
  ])('%s asks the user to choose, offering %j first', (title, expected) => {
    expect(picks(title).slice(0, expected.length)).toEqual(expected)
  })
})

describe('job title search: synonyms, abbreviations and spelling', () => {
  it.each([
    ['RN', '29-1141.00'],
    ['Physio', '29-1123.00'],
    ['Solicitor', '23-1011.00'],
    ['HR Manager', '11-3121.00'],
    ['Sr. Software Eng', '15-1252.00'],
    ['UX Designer', '15-1255.00'],
    ['Paralegal', '23-2011.00'],
  ])('%s resolves to %s', (title, code) => {
    expect(direct(title)).toBe(code)
  })

  it('expands abbreviations and strips seniority as separate variants', () => {
    const v = queryVariants('Sr PM')
    expect(v.map((x) => x.key)).toContain('senior project manager')
    expect(v.map((x) => x.key)).toContain('project manager')
  })

  it('falls back to partial matches for a misspelling, without going direct', () => {
    const { res, partial } = resolve('Project Manger')
    expect(partial).toBe(true)
    expect(res.kind).toBe('pick')
    // Pooled from near matches, so the picker must not claim the title is shared.
    expect(res.kind === 'pick' && res.exact).toBe(false)
    expect(picks('Project Manger')[0]).toBe('13-1082.00')
  })

  it('marks a title shared by several occupations as an exact pick', () => {
    const { res } = resolve('Teacher')
    expect(res.kind === 'pick' && res.exact).toBe(true)
  })

  it('returns nothing for nonsense rather than a guess', () => {
    expect(resolve('zzzqqq').res.kind).toBe('none')
    expect(resolve('   ').res.kind).toBe('none')
  })
})

import { describe, expect, it } from 'vitest'
import { GENERAL_TITLES, generalTitle, queryVariants, resolveQuery, roleOfForms, searchRows, type Resolution } from '../../src/engine/search'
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

// O*NET links these widely used titles to several occupations and, by link type
// alone, would put an unlikely one first (insurance policy clerks for "Policy
// Analyst", radio programming directors for "Program Manager"). Curated synonyms
// put the most common meaning first without removing O*NET's own links.
describe('job title search: the most common meaning comes first', () => {
  it.each([
    ['Program Manager', ['13-1082.00', '15-1299.09', '11-9151.00', '11-1021.00']],
    ['Programme Manager', ['13-1082.00', '15-1299.09', '11-9151.00', '11-1021.00']],
    ['Data Analyst', ['15-2051.00', '15-2051.01']],
    ['Policy Analyst', ['19-3094.00', '19-2041.01', '19-3041.00']],
    ['Sales Representative', ['41-4012.00', '41-3091.00', '41-4011.00']],
  ])('%s offers %j first', (title, expected) => {
    const codes = picks(title)
    expect(codes.slice(0, expected.length)).toEqual(expected)
  })

  it.each([
    ['Administrative Assistant', '43-6014.00'],
    ['Cybersecurity Analyst', '15-1212.00'],
    ['Cloud Engineer', '15-1299.08'],
  ])('%s goes straight to %s', (title, code) => {
    expect(direct(title)).toBe(code)
  })

  it('keeps O*NET’s own links as further choices', () => {
    expect(picks('Policy Analyst')).toContain('43-9041.00')
    expect(picks('Program Manager')).toContain('27-2012.03')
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

describe('job title search: titles people use on professional profiles', () => {
  it.each([
    ['Business Development Manager', ['11-2022.00', '11-2021.00', '11-9199.10']],
    ['Founder', ['11-1011.00', '11-1021.00']],
    ['Co-Founder', ['11-1011.00', '11-1021.00']],
    ['Business Owner', ['11-1011.00', '11-1021.00']],
    ['CMO', ['11-2021.00', '11-1011.00', '47-5041.00']],
    ['CHRO', ['11-3121.00', '11-1011.00']],
    ['Media Planner', ['13-1161.00', '11-2011.00', '27-3031.00']],
    ['Account Executive', ['41-3091.00', '11-2011.00', '41-3011.00']],
    ['Product Owner', ['15-1299.09', '11-3021.00']],
    ['Prompt Engineer', ['15-1252.00', '15-1221.00']],
    ['Virtual Assistant', ['43-6014.00', '43-6011.00']],
    ['Server', ['35-3031.00', '35-3023.00']],
    ['Financial Adviser', ['13-2052.00', '41-3031.00']],
    ['Customer Success Manager', ['43-1011.00', '41-3091.00', '11-2022.00']],
  ])('%s offers %j first', (title, codes) => {
    expect(picks(title).slice(0, codes.length)).toEqual(codes)
  })

  it.each([
    ['Mechanic', '49-3023.00'],
    ['Physician', '29-1215.00'],
    ['Doctor', '29-1215.00'],
    ['Engineer', '17-2051.00'],
    ['Copy Editor', '27-3041.00'],
    ['Farmer', '11-9013.00'],
    ['Advocate', '23-1011.00'],
    ['Principal', '11-9032.00'],
  ])('%s lists %s first', (title, code) => {
    expect(picks(title)[0]).toBe(code)
  })

  it.each([
    ['General Manager', '11-1021.00'],
    ['Head of People', '11-3121.00'],
    ['PR Manager', '11-2032.00'],
  ])('%s goes straight to %s', (title, code) => {
    expect(direct(title)).toBe(code)
  })
})

describe('job title search: O*NET title links set aside as errors', () => {
  // data/curated/title_exclusions.json
  it.each([
    ['Full Stack Developer', '51-9151.00'],
    ['Growth Hacker', '45-4011.00'],
    ['AI Consultant', '33-3021.06'],
    ['Owner', '29-1229.03'],
  ])('%s no longer offers %s', (title, code) => {
    const { res } = resolve(title)
    const offered = res.kind === 'pick' ? res.candidates.map((c) => codeAt(c.occ)) : res.kind === 'direct' ? [codeAt(res.occ), ...res.alternatives.map(codeAt)] : []
    expect(offered.length).toBeGreaterThan(0)
    expect(offered).not.toContain(code)
  })
})

describe('job title search: "Head of", "Director of" and "VP of" titles', () => {
  it('reads the field first, as the sources write it', () => {
    expect(roleOfForms('head of marketing')).toEqual(['marketing manager', 'marketing director'])
    expect(roleOfForms('vice president of sale')).toEqual(['sale vice president', 'sale director', 'sale manager'])
    expect(roleOfForms('associate director of marketing')).toEqual(['marketing director', 'marketing manager'])
    expect(roleOfForms('head chef')).toEqual([])
    expect(roleOfForms('chief of staff')).toEqual([])
  })

  it.each([
    ['Head of Marketing', '11-2021.00'],
    ['Head of Sales', '11-2022.00'],
    ['Director of Marketing', '11-2021.00'],
    ['Associate Director of Marketing', '11-2021.00'],
    ['VP of Sales', '11-2022.00'],
    ['VP Marketing', '11-2021.00'],
  ])('%s goes straight to %s', (title, code) => {
    expect(direct(title)).toBe(code)
  })

  it('Director of Finance offers Financial Managers first', () => {
    const { res } = resolve('Director of Finance')
    expect(res.kind === 'direct' ? codeAt(res.occ) : picks('Director of Finance')[0]).toBe('11-3031.00')
  })

  it('Director of Product offers the product manager occupations', () => {
    expect(picks('Director of Product').slice(0, 3)).toEqual(['11-2021.00', '15-1299.09', '11-3021.00'])
  })

  it('a near match must share a word about the work, not only "head" or "manager"', () => {
    const shared = (title: string) => searchRows(rows, title, 8).suggestions.map((s) => s.key)
    expect(shared('Head of Growth').every((k) => k.includes('growth'))).toBe(true)
    expect(shared('SEO Manager')[0]).toBe('seo manager')
    expect(resolve('Marketting Manager').res.kind).toBe('none')
  })
})

describe('job title search: a level or career stage on its own', () => {
  it.each([
    ['Manager', 'role'],
    ['Senior Manager', 'role'],
    ['Director', 'role'],
    ['VP', 'role'],
    ['Assistant', 'role'],
    ['Representative', 'role'],
    ['Team Lead', 'role'],
    ['Analyst', 'role'],
    ['Intern', 'stage'],
    ['Student', 'stage'],
    ['Freelancer', 'stage'],
  ])('%s asks for the field instead of guessing (%s)', (title, kind) => {
    expect(generalTitle(title)?.kind).toBe(kind)
  })

  it.each(['Executive Director', 'Assistant Manager', 'Marketing Manager', 'Lead Engineer', 'Head of Marketing', 'Engineer', 'Designer', 'Staff Nurse'])(
    '%s is specific enough to search',
    (title) => {
      expect(generalTitle(title)).toBeNull()
    },
  )

  it('every example it suggests resolves to an occupation', () => {
    for (const { example } of Object.values(GENERAL_TITLES)) {
      expect(generalTitle(example), example).toBeNull()
      const { res, partial } = resolve(example)
      expect(res.kind, example).not.toBe('none')
      expect(partial, example).toBe(false)
    }
  })
})

// Title normalisation shared with scripts/data/common.py. Both read the same
// rules file; tests/normalize.test.ts checks every search key in the shipped
// index is reproduced exactly by this code.
import rulesFile from '../../data/curated/normalization_rules.json'

const RULES: [RegExp, string][] = (rulesFile.rules as [string, string][]).map(([pattern, repl]) => [
  new RegExp(pattern, 'g'),
  repl,
])

export function normalizeTitle(text: string): string {
  let t = text
    .normalize('NFKD')
    .replace(/[^\x00-\x7f]/g, '')
    .toLowerCase()
  t = t.replace(/&/g, ' and ').replace(/\+/g, ' plus ')
  t = t.replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()
  for (const [re, repl] of RULES) t = t.replace(re, repl)
  return t
}

/** Light, symmetric plural folding ('nurses' -> 'nurse'), as in common.py. */
export function stemToken(token: string): string {
  if (token.length <= 3 || !/^[a-z]+$/.test(token)) return token
  if (token.endsWith('ies') && token.length > 4) return token.slice(0, -3) + 'y'
  if (token.endsWith('sses')) return token.slice(0, -2)
  if (token.endsWith('ches') || token.endsWith('shes') || token.endsWith('xes')) return token.slice(0, -2)
  if (token.endsWith('s') && !token.endsWith('ss') && !token.endsWith('us') && !token.endsWith('is')) {
    return token.slice(0, -1)
  }
  return token
}

export function matchKey(text: string): string {
  const n = normalizeTitle(text)
  if (!n) return ''
  return n.split(' ').map(stemToken).join(' ')
}

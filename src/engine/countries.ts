import countriesFile from '../data/countries.json'
import type { Country } from './types'
import { normalizeTitle } from './normalize'

export const COUNTRIES: Country[] = (countriesFile as { countries: Country[] }).countries

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))

export function countryByCode(code: string | undefined | null): Country | undefined {
  if (!code) return undefined
  return BY_CODE.get(code.toUpperCase())
}

export type EvidenceTier = 'national' | 'global'

export function tierOf(c: Country): EvidenceTier {
  return c.national ? 'national' : 'global'
}

const fold = (s: string) => normalizeTitle(s)

/** The country whose name, alias or ISO code matches typed text exactly, ignoring case, accents and punctuation. */
export function exactCountry(typed: string): Country | null {
  const q = fold(typed)
  if (!q) return null
  return COUNTRIES.find((c) => c.code.toLowerCase() === q || [c.name, ...(c.aliases ?? [])].some((n) => fold(n) === q)) ?? null
}

/** Country search by name, alias or ISO code; prefix matches rank first. */
export function searchCountries(query: string, limit = 12): Country[] {
  const q = fold(query)
  if (!q) return COUNTRIES.slice(0, limit)
  const scored: [Country, number][] = []
  for (const c of COUNTRIES) {
    const names = [c.name, ...(c.aliases ?? [])].map(fold)
    let s = 0
    if (c.code.toLowerCase() === q) s = 100
    for (const n of names) {
      if (n === q) s = Math.max(s, 100)
      else if (n.startsWith(q)) s = Math.max(s, 80)
      else if (n.split(' ').some((w) => w.startsWith(q))) s = Math.max(s, 60)
      else if (n.includes(q)) s = Math.max(s, 30)
    }
    if (s) scored.push([c, s])
  }
  return scored
    .sort((a, b) => b[1] - a[1] || a[0].name.localeCompare(b[0].name))
    .slice(0, limit)
    .map(([c]) => c)
}

/** The official careers service for a country, or a neutral phrase. */
export function serviceLabel(c: Country | undefined): string {
  const s = c?.services?.[0]
  return s ? s.name.replace(/\s*\(.*\)$/, '') : 'your public employment or careers service'
}

/** Best guess at the user's country from the browser locale, never sent anywhere. */
export function guessCountry(locales: readonly string[] = typeof navigator !== 'undefined' ? navigator.languages : []): Country | undefined {
  for (const l of locales) {
    const region = l.split('-')[1]
    if (region && region.length === 2) {
      const c = countryByCode(region)
      if (c) return c
    }
  }
  return undefined
}

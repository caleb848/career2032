// Loads the shipped dataset from disk so unit tests exercise exactly what the
// browser receives.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { countryByCode } from '../../src/engine/countries'
import { buildReport, type Report } from '../../src/engine/report'
import type { IndexRow } from '../../src/engine/search'
import type { Meta, OccDetail, OccSummary } from '../../src/engine/types'
import { CURATED } from '../../src/lib/curated'

const root = resolve(import.meta.dirname, '../..')
export const readJson = <T>(p: string): T => JSON.parse(readFileSync(resolve(root, p), 'utf8')) as T

export const meta = readJson<Meta>('public/data/meta.json')
export const summaries = readJson<{ occupations: OccSummary[] }>('public/data/occupations.json').occupations
export const summaryMap = new Map(summaries.map((s) => [s.c, s]))
export const core = readJson<{ t: IndexRow[] }>('public/data/search-core.json').t
export const full = readJson<{ t: IndexRow[] }>('public/data/search-full.json').t
export const rows: IndexRow[] = [...core, ...full]

const occCache = new Map<string, OccDetail>()
export function occ(code: string): OccDetail {
  let o = occCache.get(code)
  if (!o) {
    o = readJson<OccDetail>(`public/data/occ/${code}.json`)
    occCache.set(code, o)
  }
  return o
}

export function report(code: string, cc: string): Report {
  const country = countryByCode(cc)
  if (!country) throw new Error(`unknown country ${cc}`)
  return buildReport(occ(code), country, meta, summaryMap, CURATED)
}

export const codeAt = (i: number) => summaries[i].c

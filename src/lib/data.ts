// Loads the versioned dataset from /data. Everything is static and same-origin;
// requests carry no query beyond the dataset version used for cache busting.
import dataset from '../../data/provenance/dataset.json'
import type { IndexRow } from '../engine/search'
import type { Meta, OccDetail, OccSummary } from '../engine/types'

export const DATASET_VERSION: string = dataset.version

const cache = new Map<string, Promise<unknown>>()

function getJSON<T>(path: string): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined
  if (!p) {
    p = fetch(`${path}?v=${DATASET_VERSION}`).then((r) => {
      if (!r.ok) throw new DataError(r.status === 404 ? 'not-found' : 'network', path)
      return r.json() as Promise<T>
    })
    p.catch(() => cache.delete(path))
    cache.set(path, p)
  }
  return p
}

export class DataError extends Error {
  kind: 'not-found' | 'network'
  constructor(kind: 'not-found' | 'network', path: string) {
    super(`${kind}: ${path}`)
    this.kind = kind
  }
}

export interface Summaries {
  list: OccSummary[]
  byCode: Map<string, OccSummary>
  bySlug: Map<string, OccSummary>
}

let summariesPromise: Promise<Summaries> | null = null
export function loadSummaries(): Promise<Summaries> {
  summariesPromise ??= getJSON<{ occupations: OccSummary[] }>('/data/occupations.json').then(({ occupations }) => ({
    list: occupations,
    byCode: new Map(occupations.map((o) => [o.c, o])),
    bySlug: new Map(occupations.map((o) => [o.s, o])),
  }))
  summariesPromise.catch(() => (summariesPromise = null))
  return summariesPromise
}

export const loadMeta = () => getJSON<Meta>('/data/meta.json')
export const loadOcc = (code: string) => getJSON<OccDetail>(`/data/occ/${code}.json`)

export const loadIndexCore = () => getJSON<{ t: IndexRow[] }>('/data/search-core.json').then((d) => d.t)
export const loadIndexFull = () => getJSON<{ t: IndexRow[] }>('/data/search-full.json').then((d) => d.t)

// Shareable URLs carry only an occupation and a country.
export const SITE_URL = 'https://career2032.netlify.app'
export const REPO_URL = 'https://github.com/caleb848/career2032'

export const resultPath = (slug: string, cc?: string) => (cc ? `/o/${slug}/${cc.toLowerCase()}` : `/o/${slug}`)

export interface CompareSide {
  slug: string
  cc: string
}
export function comparePath(a?: CompareSide | null, b?: CompareSide | null): string {
  const q = new URLSearchParams()
  if (a) q.set('a', `${a.slug}.${a.cc.toLowerCase()}`)
  if (b) q.set('b', `${b.slug}.${b.cc.toLowerCase()}`)
  const s = q.toString()
  return s ? `/compare?${s}` : '/compare'
}
export function parseSide(v: string | null): CompareSide | null {
  if (!v) return null
  const m = v.match(/^([a-z0-9-]+)\.([a-z]{2})$/)
  return m ? { slug: m[1], cc: m[2] } : null
}

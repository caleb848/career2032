// Checks every external link Career2032 shows to users: learning resources,
// official careers services and source pages. Writes the results to
// data/provenance/link-check.json and exits non-zero if any link fails.
//
// Run: node scripts/check-links.mjs        (needs network access)
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const readJson = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'))

const links = new Map() // url -> where it is used
const add = (url, where) => {
  if (!url) return
  if (!links.has(url)) links.set(url, new Set())
  links.get(url).add(where)
}

for (const s of readJson('data/curated/skills_library.json').skills) {
  for (const r of s.resources) add(r.url, `skill:${s.id}`)
}
const extra = readJson('data/curated/countries_extra.json')
for (const [cc, services] of Object.entries(extra.services)) {
  for (const s of services) add(s.url, `service:${cc}`)
}
for (const s of readJson('data/provenance/sources.json').sources ?? []) {
  add(s.landing, `source:${s.id}`)
  add(s.licenceUrl, `licence:${s.id}`)
  if (s.doi) add(`https://doi.org/${s.doi}`, `doi:${s.id}`)
}
const wef = readJson('data/curated/wef_fjr_2027.json').source
add(wef.url, 'source:wef_fjr_2027')
add(wef.pdfUrl, 'source:wef_fjr_2027:pdf')

const UA = 'Mozilla/5.0 (compatible; career2032-link-check/1.0)'

// Links whose servers refuse or time out on automated requests from some
// networks but were confirmed to load by a separate fetch. Each entry records
// when and how. Re-confirm them by hand when you update the dataset.
const MANUALLY_VERIFIED = {
  'https://www.jobbank.gc.ca/': { date: '2026-12-19', method: 'Separate web fetch: 302 to /home, 200 OK, title "Job Bank"' },
  'https://www.core-econ.org/': { date: '2026-12-19', method: 'Separate web fetch: 200 OK, title "CORE Econ: Home of The Economy 2.0 and More"' },
}

async function check(url) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'user-agent': UA, accept: 'text/html,application/pdf;q=0.9,*/*;q=0.8' },
        signal: AbortSignal.timeout(25000),
      })
      // Read a little of the body so the connection completes, then drop it.
      try {
        await res.body?.cancel()
      } catch {
        /* ignore */
      }
      return { status: res.status, finalUrl: res.url }
    } catch (err) {
      if (attempt === 2) return { status: 0, error: String(err?.cause?.code ?? err?.name ?? err) }
    }
  }
}

const results = []
const queue = [...links.keys()]
const workers = Array.from({ length: 6 }, async () => {
  while (queue.length) {
    const url = queue.shift()
    const r = await check(url)
    let ok = r.status >= 200 && r.status < 400
    const manual = !ok && MANUALLY_VERIFIED[url]
    if (manual) ok = true
    results.push({ url, ok, ...r, ...(manual ? { manuallyVerified: manual } : {}), usedBy: [...links.get(url)].sort() })
    const tag = manual ? 'MANU' : ok ? 'OK  ' : 'FAIL'
    console.log(`${tag} ${r.status} ${url}${r.finalUrl && r.finalUrl !== url ? ` -> ${r.finalUrl}` : ''}`)
  }
})
await Promise.all(workers)
results.sort((a, b) => a.url.localeCompare(b.url))
const failed = results.filter((r) => !r.ok)
writeFileSync(
  resolve(root, 'data/provenance/link-check.json'),
  JSON.stringify({ checked: new Date().toISOString(), total: results.length, failed: failed.length, results }, null, 1) + '\n',
)
console.log(`\n${results.length - failed.length}/${results.length} links OK`)
if (failed.length) process.exit(1)

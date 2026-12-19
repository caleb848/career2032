// Runs after `vite build`. Writes a static HTML page for each occupation and
// each top-level route, so links shared on LinkedIn and elsewhere show the
// right title and description (link-preview crawlers do not run JavaScript),
// and so search engines and readers without JavaScript see real content.
// Also writes 404.html, sitemap.xml and robots.txt.
//
// The app replaces the static content when it starts; nothing here is
// interactive.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const SITE = 'https://career2032.netlify.app'
const template = readFileSync(resolve(dist, 'index.html'), 'utf8')
const { occupations } = JSON.parse(readFileSync(resolve(dist, 'data/occupations.json'), 'utf8'))
const { version } = JSON.parse(readFileSync(resolve(root, 'data/provenance/dataset.json'), 'utf8'))

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function setMeta(html, { title, description, canonical, ogTitle, ogDescription, noindex }) {
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(ogTitle ?? title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(ogDescription ?? description)}$2`)
  if (canonical) {
    out = out
      .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${esc(canonical)}$2`)
      .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${esc(canonical)}$2`)
  } else {
    // Shared result links carry a country (/o/{slug}/{cc}) and are served by this
    // page; without og:url and canonical, previews keep the address that was shared.
    out = out.replace(/\s*<link rel="canonical" href="[^"]*" \/>/, '').replace(/\s*<meta property="og:url" content="[^"]*" \/>/, '')
  }
  if (noindex) out = out.replace('</title>', '</title>\n    <meta name="robots" content="noindex" />')
  return out
}

function withBody(html, body) {
  const out = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`)
  if (out === html) throw new Error('Could not find the #root element in dist/index.html')
  return out
}

function write(path, html) {
  const file = resolve(dist, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

const shell = (inner) =>
  `<main class="mx-auto max-w-[84rem] px-5 pb-10 sm:px-8"><div class="pt-8 pb-10 sm:pt-12">${inner}</div></main>`

// Same rule as longestUnbreakable() in src/engine/format.ts: letters in the
// longest piece of a title a browser will not break (pieces end at spaces and
// after hyphens). The heading's .title-fit rule shrinks long words to fit.
const longestUnbreakable = (title) => Math.max(1, ...title.split(/\s+|(?<=-)/).map((s) => s.length))

// Occupation pages.
let count = 0
for (const o of occupations) {
  const detail = JSON.parse(readFileSync(resolve(dist, `data/occ/${o.c}.json`), 'utf8'))
  const description = `${o.t}: how the work may change between 2027 and 2032. Demand where national projections exist, exposure to generative AI, tasks, skills to build and a 90-day plan, from official occupational data.`
  const html = setMeta(template, {
    title: `${o.t}: how the work may change by 2032 · Career2032`,
    ogTitle: `${o.t}: how the work may change by 2032`,
    description,
    canonical: null,
  })
  const body = shell(
    `<div class="@container"><h1 style="--letters:${longestUnbreakable(o.t)}" class="title-fit max-w-[22ch] leading-[1.05] font-semibold text-ink [--fit-size:2.5rem] sm:[--fit-size:3.5rem] lg:[--fit-size:4rem]">${esc(o.t)}</h1></div>` +
      `<p class="measure mt-4 text-ink-2">${esc(detail.description)}</p>` +
      `<p class="measure mt-3 text-[0.9375rem] text-ink-3">Description from O*NET 31.1 (U.S. Department of Labor, CC BY 4.0). Career2032 loads the outlook for this occupation in your browser.</p>`,
  )
  write(`o/${o.s}/index.html`, withBody(html, body))
  count++
}

// Top-level routes with their own titles.
const ROUTES = [
  {
    path: 'compare',
    title: 'Compare occupations · Career2032',
    description: 'Put two occupations side by side, or the same occupation in two countries: outlook, AI exposure, tasks and skills, from official occupational data.',
    h1: 'Compare',
  },
  {
    path: 'methodology',
    title: 'How Career2032 works · Career2032',
    description: 'Every rule, threshold and weight Career2032 uses to describe how occupations may change by 2032, and the limits of the evidence.',
    h1: 'How Career2032 works',
  },
  {
    path: 'sources',
    title: 'Data sources and licences · Career2032',
    description: 'The twelve published sources behind Career2032, with publishers, dates, coverage, licences and attributions.',
    h1: 'Data sources and licences',
  },
]
for (const r of ROUTES) {
  // Netlify serves a folder's index.html at the address with a trailing slash
  // (and redirects the bare one there), so canonical links and the sitemap use it.
  const html = setMeta(template, { title: r.title, description: r.description, canonical: `${SITE}/${r.path}/` })
  write(`${r.path}/index.html`, withBody(html, shell(`<h1 class="text-[2.5rem] leading-[1.05] font-semibold text-ink">${esc(r.h1)}</h1>`)))
}

// 404: the app's router shows the not-found page for any unknown address.
write(
  '404.html',
  setMeta(template, {
    title: 'Page not found · Career2032',
    description: 'This page does not exist. Search for a job title instead.',
    canonical: null,
    noindex: true,
  }),
)

// Sitemap and robots.
const urls = ['', 'compare', 'methodology', 'sources', ...occupations.map((o) => `o/${o.s}`)]
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${SITE}/${u ? `${u}/` : ''}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
)
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)

console.log(`prerender: ${count} occupation pages, ${ROUTES.length} routes, 404.html, sitemap (${urls.length} URLs), dataset ${version}`)

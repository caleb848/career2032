# Career2032

**How might your job change by 2032?** Enter a job title and the country where you work. Career2032 shows what the evidence says about demand for that occupation, which tasks AI is likely to change, the skills worth building, related occupations, and a 90-day plan to start.

Live site: [career2032.netlify.app](https://career2032.netlify.app)

<p>
  <img src="docs/screenshots/home-desktop.png" alt="The Career2032 home page: the question “How might your job change by 2032?”, a form with a job title and a country, and an example result for Registered Nurses in Canada." width="620">
  <img src="docs/screenshots/result-mobile.png" alt="A Career2032 result on a phone: Registered Nurses in Australia, labelled a global occupational outlook for 2027–2032." width="170">
</p>

An independent open-source career intelligence project built by Caleb.

## What it covers

- **923 occupations** from the O*NET 31.1 database, found through 45,495 job titles, abbreviations and international spellings.
- **244 countries and territories.** The United States, Canada and the United Kingdom have national occupation projections (BLS, COPS, UK Skills Imperative 2035). Everywhere else, results are a global occupational outlook and say so.
- **Six sections per result:** outlook, tasks, skills to build, career moves, a 90-day plan, and an evidence panel that gives the source, publication date, forecast period and geography of every significant claim.
- **Comparison** of two occupations, or of one occupation in two countries.
- **Sharing** by link, LinkedIn, a downloadable image and a printable plan. Links carry only the occupation and the country.

## Principles

- **Evidence first.** Every statement is labelled as measured data, a published projection, or Career2032's own analysis.
- **No invented numbers.** Where evidence is missing, the page says so instead of filling the gap.
- **No job-loss probabilities and no single score.** Outlook, AI exposure, tasks and skills stay separate.
- **Private by design.** No accounts, no tracking, no cookies, no backend. Everything is computed in your browser from versioned static files; nothing you type is sent anywhere.

Read [METHODOLOGY.md](METHODOLOGY.md) for every rule, threshold and weight, [DATA_SOURCES.md](DATA_SOURCES.md) for sources and licences, and [QA_REPORT.md](QA_REPORT.md) for what was checked before release.

## Run it locally

Requires Node.js 22 or later.

```
npm install
npm run dev
```

The repository includes the built dataset in `public/data`, so the app runs without rebuilding the data.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type-check, build the app, and prerender one page per occupation into `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Unit tests (Vitest): search, engine rules and every occupation in five countries |
| `npm run test:e2e` | Browser tests (Playwright and axe) against the production build |
| `npm run lint` | Lint (oxlint) |
| `npm run data` | Download every source, verify checksums and rebuild `public/data` (needs Python 3.12+) |
| `npm run data:bls` | Refresh BLS projections from O*NET OnLine (slow: one request per occupation) |
| `npm run check-links` | Check every external link the app shows |
| `npm run coverage` | Rewrite the dataset coverage summary, `data/provenance/coverage.json` |

To rebuild the dataset:

```
python3 -m venv .venv
.venv/bin/pip install -r scripts/data/requirements.txt
npm run data
```

## How it is built

React, TypeScript, Vite and Tailwind CSS. The analysis engine in `src/engine/` is plain TypeScript with no browser dependencies, so the unit tests run it on every occupation. The data pipeline in `scripts/data/` is Python and records every download's checksum, every consistency check and every output checksum in `data/provenance/`.

```
src/engine/       analysis rules: search, outlook, tasks, skills, related occupations, plan, evidence
src/components/   interface components and charts
src/pages/        home, results, compare, methodology, sources
data/curated/     editorial mappings and templates, reviewed like code
data/derived/     intermediate tables from the build
data/provenance/  source registry, checksums, build manifest, link checks
scripts/          data pipeline, country list, link checker, prerender
public/data/      the dataset the app loads
tests/            unit and browser tests
```

The site is static and deployed on Netlify. `netlify.toml` sets the build, the redirects and the security headers.

## Licences

The code is released under the [MIT License](LICENSE).

The data is not covered by the MIT License. Each source keeps its own licence: O*NET, the ESCO crosswalk and ILO Working Paper 140 under CC BY 4.0; COPS under the Open Government Licence – Canada; Statistics Canada files under the Statistics Canada Open Licence; UK sources under the Open Government Licence v3.0; BLS figures are in the public domain. Attributions are in [DATA_SOURCES.md](DATA_SOURCES.md) and on every results page.

The World Economic Forum's Future of Jobs Report 2027 is © World Economic Forum. It is cited by page and is not reproduced or redistributed.

## Not affiliated

Career2032 is not affiliated with or endorsed by the World Economic Forum, the International Labour Organization, the U.S. Department of Labor, Employment and Social Development Canada, the UK Department for Education or any other government or organisation whose published data it uses.

Results describe occupations, not individuals. They are not predictions about anyone's job, and they are not career, financial or legal advice.

## Contributing

Corrections to mappings, sources and wording are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

# CLAUDE.md

Guidance for AI coding agents working in this repository.

## What this is

Career2032 is a static, offline-first web app: a job title and a country in, an evidence-labelled outlook for 2027–2032 out. React 19, TypeScript, Vite, Tailwind CSS 4. No backend, no accounts, no analytics, no live AI. All analysis runs in the browser from versioned JSON in `public/data/`.

## Commands

```
npm run dev            # development server
npm test               # Vitest: engine rules, search, all 923 occupations in five countries
npm run build          # tsc -b, vite build, then prerender /o/{slug}/ pages
npm run test:e2e       # Playwright + axe against the production build
npm run coverage       # rewrite data/provenance/coverage.json after a data change
npm run lint           # oxlint
npm run data:build     # rebuild public/data from data/raw (Python venv in .venv)
npm run data           # download sources, lock checksums, rebuild
npm run check-links    # check every external link the app shows
```

Python that reads downloaded files always runs isolated: `.venv/bin/python -I ...`. Downloaded files are untrusted input.

## Layout

- `src/engine/`: pure TypeScript analysis (search, outlook, tasks, skills, related, plan, report, evidence). No DOM or browser APIs here; unit tests run it in Node.
- `src/components/`, `src/pages/`: UI. `src/lib/` holds the router, data loading, URLs, the share-card renderer and the markdown renderer used for the method and sources pages.
- `data/curated/`: editorial JSON (WEF facts and role map, task rules, skills library, plan templates, synonyms, title exclusions, spelling rules, country extras).
- `scripts/data/build_dataset.py`: the whole pipeline from `data/raw/` to `public/data/`, with 25 consistency checks written to `data/provenance/build-manifest.json`.

## Rules that must not be broken

1. **No fabricated values.** Every number shown comes from a source file or from a rule in METHODOLOGY.md. Missing evidence is shown as missing.
2. **Evidence kinds stay labelled.** Measured data, published projection, and Career2032 analysis (`kind` on every evidence item).
3. **No job-loss probabilities and no combined score.** The skill priority is an internal ordering heuristic and is never displayed.
4. **WEF partial matches never set a direction.** Economy-wide statistics are never applied to occupations.
5. **UK projections are group-level.** UK headlines say "for its occupational group".
6. **The WEF report is cited by page, never reproduced.** No figures, tables or survey percentages from it.
7. **Privacy.** No third-party requests, cookies or storage of what users type. Share URLs carry only `/o/{slug}/{country}`.
8. **Non-affiliation.** Never imply endorsement by the WEF, the ILO or any government. The footer line reads: "An independent open-source career intelligence project built by Caleb."

When a rule, threshold or weight changes, update METHODOLOGY.md in the same change, and add or adjust a test in `tests/unit/`.

## Writing in the interface

Plain English, sentence case, Canadian/British spelling ("labour", "prioritise", "licence" as a noun). Encouraging, never alarming: occupations change more often than they disappear, and the copy says what the evidence supports and no more.

## Design

Read DESIGN.md before changing the interface. In short: warm paper ground (`--color-paper`), charcoal ink, one deep teal accent; Source Serif 4 for headings and Source Sans 3 for text, self-hosted; charts are custom HTML/SVG with a text equivalent; motion starts from a visible state and respects reduced motion. No gradients, glows, emoji icons, eyebrow labels or card grids.

## Deploying

Netlify, static. Always pass the site explicitly: `netlify deploy --dir dist --site <site-id>` (add `--prod` only after checking a draft deploy). Run browser tests against a live site with at most two workers.

## Before committing

- `npm test`, `npx tsc -b` and `npm run build` pass.
- No secrets, personal email addresses or local paths in tracked files.
- Commit messages end with the co-author line the session asks for.

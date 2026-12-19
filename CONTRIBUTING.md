# Contributing to Career2032

Thank you for helping. Career2032 is only as useful as its evidence is accurate, so the most valuable contributions are corrections: a wrong mapping, a misread source, a broken link, a sentence that claims more than the evidence supports.

## Ground rules

- **Never add a number without a source.** Every value must come from a published dataset or follow from a rule documented in METHODOLOGY.md. If evidence is missing, the app says so; it does not estimate.
- **Keep the three kinds of evidence apart.** Measured data, published projections and Career2032 analysis are labelled differently, and new statements must say which they are.
- **No probabilities of job loss and no combined scores.** Proposals that merge outlook, exposure, tasks and skills into one number will not be accepted.
- **Respect licences.** Use only sources whose licence allows reuse, record the attribution they require, and never reproduce copyrighted tables or long excerpts. The WEF Future of Jobs Report is cited by page and is not redistributed.
- **Privacy stays absolute.** No analytics, cookies, accounts, third-party scripts or network requests beyond the site's own static files. Share links carry only an occupation and a country.

## Reporting a problem

Open an issue with:

1. the page address (for example `/o/registered-nurses/ca`);
2. what the page says;
3. what you believe is correct, with a link to the source and the page or table number.

## Changing a mapping or template

Most judgement calls live in `data/curated/` as JSON, so they can be reviewed like code:

| File | Change it when |
| --- | --- |
| `wef_role_map.json` | A WEF role should link to different O*NET occupations, or a link type (`direct`, `member`, `partial`) is wrong |
| `task_rules.json` | A generalized work activity belongs in a different task group |
| `skills_library.json` | A skill's O*NET links, development advice or learning resources need updating |
| `plan_templates.json` | A 90-day plan action is unclear or unsuitable for a family of occupations |
| `search_synonyms.json` | A common job title finds the wrong occupation, or offers the right ones in an unlikely order. Record the evidence in `basis` |
| `title_exclusions.json` | An O*NET job title is attached to an occupation in an unrelated field. Give the reason; the build checks that the title still matches an O*NET row |
| `countries_extra.json` | A country alias, careers service or note is missing or wrong |

Explain the reasoning in the pull request, with sources. Then rebuild and test:

```
npm run data:build
npm run coverage
npm test
```

`npm run data:build` rebuilds `public/data` from the raw files you already have (run `npm run data` once first). The build runs 25 consistency checks and stops if any fails. `npm run coverage` rewrites `data/provenance/coverage.json`; review its diff, because `npm test` fails until the committed summary matches the data.

## Adding a learning resource

Resources must be free or low-cost, from a reputable provider, and relevant to the skill. Add them to `skills_library.json` and run `npm run check-links`. Do not add affiliate links or tracking parameters.

## Adding a country's national projections

A national source can be added when it:

- publishes projections at occupation level (or a clearly stated group level);
- has an open licence that allows reuse and redistribution of derived values;
- can be linked to O*NET occupations through an official concordance or reliable title matching.

Add it to `data/provenance/sources.json` with its files, licence and attribution; add the linking step to `scripts/data/build_dataset.py` with consistency checks; describe the method in METHODOLOGY.md and the source in DATA_SOURCES.md; and add tests for at least three occupations, including one where the link is uncertain. Jobs and Skills Australia is the next candidate.

## Code changes

```
npm install
npm run dev
npm test
npm run build && npm run test:e2e
```

- The engine in `src/engine/` must stay free of browser APIs so the unit tests can run it on all 923 occupations.
- User-facing wording is plain English, in sentence case, with Canadian/British spelling.
- Interfaces must work with a keyboard and a screen reader, at 320 pixels wide, and in print. The browser tests run axe on every page type.
- Every chart needs a text equivalent.

## Releasing a new dataset

1. Update dates and URLs in `data/provenance/sources.json` and bump `data/provenance/dataset.json`.
2. Run `npm run data` and `npm run coverage`, and review the diff of `data/derived/`, `data/provenance/build-manifest.json` and `data/provenance/coverage.json`.
3. Run `npm run check-links`, `npm test` and `npm run test:e2e`.
4. Update counts and dates in METHODOLOGY.md, DATA_SOURCES.md and README.md from `coverage.json` and the build manifest.

## Licence

By contributing, you agree that your code contributions are released under the MIT License, and that data contributions follow the licence of their source.

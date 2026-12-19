# QA report

Release checked: dataset 2026.12.1, code b334f07, live at [career2032.netlify.app](https://career2032.netlify.app) since 19 December 2026.

This report records what was checked before release and how to repeat each check. Every number in it comes from a command or script in this repository, or from the committed coverage summary, `data/provenance/coverage.json`.

## Results at a glance

| Check | How to repeat it | Result |
| --- | --- | --- |
| Data pipeline consistency checks | `npm run data:build` | 24 of 24 pass |
| Type check | `npx tsc -b` | No errors |
| Unit tests: engine rules, search, every occupation in five countries | `npm test` | 75 of 75 pass |
| Browser tests against the production site, desktop (1366×900) and phone (Pixel 7) | `E2E_BASE_URL=https://career2032.netlify.app npm run test:e2e` | 194 pass, 4 skipped |
| Links the app shows to outside sources | `npm run check-links` | 84 of 84 answer 200 |
| No sideways scrolling on a 320px screen, every occupation page | `node scripts/qa/reflow-sweep.mjs` | 923 of 923 fit |
| Lint | `npm run lint` | No errors; 11 style warnings |

The four skipped browser tests are checks that run once, in the desktop project, instead of twice. Against a local build, the security-header test is also skipped, because it needs a deployed site.

Browser tests run in Chromium. Firefox and WebKit (Safari's engine) passed a shorter smoke test, described under [Other browsers](#other-browsers).

## The six cases named in the brief

| Typed | Country | Occupation shown | What the outlook says |
| --- | --- | --- | --- |
| Senior Project Manager | Canada | The seniority is set aside and the user chooses; Project Management Specialists | **Mixed evidence.** No Canadian job title matched strongly enough, so the link to NOC 2021 runs through Statistics Canada's concordance tables, with low confidence. The four linked unit groups range from +3% to +20.1% (COPS, 2025 base to 2035), and the page says to read them as alternatives. |
| Marketing Manager | Canada | Marketing Managers | **Growth projected.** NOC 10022, +6% over ten years against +8.3% for all occupations; expected labour market conditions "Balance". The link is labelled a close but not exact match. |
| Software Engineer | United States | Software Developers | **Growth projected.** BLS category "Much faster than average (7% or higher)", 2025–2035. The WEF's "Full stack engineers" overlaps only partly, so it is shown as context and does not set the outlook. |
| Graphic Designer | United Kingdom | Graphic Designers | **Growth projected for its occupational group.** SOC 2020 sub-major group 21, +11.1% against +4.3% for all occupations (2025–2035). The WEF lists graphic designers among the roles with the largest expected decline; the page shows both and says they point different ways. |
| Structural Engineer | India | Civil Engineers | **Global occupational outlook; direction not established.** There is no national projection for India in the dataset, and the WEF report does not single the role out. Tasks, skills and AI exposure still apply. |
| Registered Nurse | Australia | Registered Nurses | **Global occupational outlook: employers expect growth (global survey).** "Nurses" is on the WEF's fastest-growing and largest-growth lists (pp. 23 and 26). The page states that this is not a forecast for Australia. |

The unit tests assert these outcomes (`tests/unit/report.test.ts`), and the browser tests open each page.

## Wider coverage: 38 occupation and country pairs

`tests/e2e/results.spec.ts` opens 38 results across 16 countries (Canada, the United States, the United Kingdom, India, Australia, Germany, the Philippines, Singapore, Brazil, Japan, South Africa, France, Nigeria, Mexico, Kenya and New Zealand) and occupations from nursing and law to trucking, cleaning, farm work, policing and the legislature. Each page is checked for:

- the occupation's heading and page title, and all six sections;
- five to eight prioritised skills;
- a 90-day plan in three phases (days 1–30, 31–60, 61–90), each with at least two actions;
- the right evidence tier: "National occupation projection", "National projection for its occupational group" (UK) or "Global occupational outlook";
- the BLS source named on US pages and group wording on UK pages;
- no job-loss probability wording ("% chance", "probability that you…");
- the footer line, and no broken text such as "undefined" or "NaN";
- no sideways scrolling.

The unit tests also build the report for every one of the 923 occupations in five countries (US, Canada, UK, India, Australia). Each report must pass these checks:

- no broken text;
- every O*NET task in exactly one group;
- five to eight skills, each with at least one resource;
- three plan phases with at least three actions each;
- unique evidence items, each naming its source unless it is Career2032's own analysis;
- a stated national-projection status.

## Countries differ only where the evidence does

- Two countries without national data produce the same outlook, tasks and skills for an occupation, apart from the country's name (unit test, and a browser test comparing India with Australia).
- Two countries with a WEF economy profile differ only in that profile link.
- A country without national data never shows a national projection.
- Tasks are the same in every country, because they come from O*NET; the page says the task data describes work in the United States.

## Search

Browser and unit tests cover:

- exact titles going straight to their occupation;
- "Senior Project Manager" and "Teacher" asking the user to choose among occupations;
- misspellings offering the closest occupations instead of guessing;
- nonsense getting a clear message instead of a guess;
- abbreviations and synonyms (RN, Physio, Solicitor);
- country aliases (UK);
- a keyboard-only flow;
- Escape closing the list without clearing the text;
- messages explaining what is missing when the form is submitted empty.

The search asks for nothing beyond a job title and a country.

## Addresses and errors

- An unknown occupation says so and offers a way back.
- An unknown or missing country code asks for the country instead of guessing.
- An upper-case country code works, and an unknown path shows the 404 page.
- Query strings beyond the comparison pair are ignored.
- In comparison mode, a malformed side is treated as empty and an unknown occupation is flagged.
- Every address in the sitemap is served directly, without a redirect.

## Accessibility

- **Automated rules:** axe-core with the WCAG 2.0, 2.1 and 2.2 A and AA rule sets reported no violations on six result pages, the home page (empty, with errors showing, and with the occupation picker and suggestion list open), the method and sources pages, the comparison page, the 404 page and both error messages. Every collapsible section was opened first.
- **Keyboard:** the skip link is the first Tab stop and moves focus into the content. A result page puts focus on its heading. On a result page, the first 25 Tab stops all show a visible focus ring, and the section links move to their sections.
- **Reduced motion:** nothing is left invisible.
- **Reflow (WCAG 1.4.10):** these pages do not scroll sideways at 320px or 360px wide:
  - the home page and five result pages, three of them with the longest titles;
  - the choose-a-country message, the comparison page, the method and sources pages, and the 404 page.

  A separate sweep found no sideways scrolling on any of the 923 occupation pages at 320px.

## Privacy and security

- A full visit makes no third-party requests and sets no cookies. All data comes from the site's own origin.
- The deployed site sends a strict Content-Security-Policy (`default-src 'self'`), X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, Strict-Transport-Security and Cross-Origin-Opener-Policy. The browser tests assert the first three on the home page, a result page and the data files, and all seven were checked on the production site.
- Share links carry only `/o/{occupation}/{country}`, and copy-link puts that clean address on the clipboard.
- Prerendered occupation pages carry their own title and description.

## Sharing and downloads

- The share image downloads as a 1200×1500 PNG for six cases: Registered Nurses in Canada, Graphic Designers in the UK, Software Developers in the US, Civil Engineers in India, Legislators in Canada, and crop farmworkers in Brazil.
- Each image states the forecast periods, that it describes an occupation and not a person, its sources and attribution, and that the project is not affiliated with the WEF, the ILO or any government. Cards were also checked by eye, including the longest titles.
- "Print the 90-day plan" prints only the plan, with its source line. Printing the whole page keeps every section and drops the controls.

## Data and citation checks

- The pipeline's 24 checks confirm that each source parsed as expected and covers what it should. The sources are O*NET tasks and work activities, the ESCO crosswalk, the ILO's Annex Table A1 (with its labels re-derived from the paper's rules), BLS categories, COPS totals, Statistics Canada's concordances, the ONS coding index and the UK group projections.
- The checks also confirm that every WEF role link points at an O*NET 31.1 occupation and a role the report names, that the curated synonyms and slugs are valid, and that known links hold: Elementary School Teachers → ISCO 2341, Telemarketers → ISCO 5244.
- They also cross-check the two independent ways of linking O*NET occupations to UK groups: title matches agree with the ISCO-08 route for 610 of 862 occupations (70.8%).
- Separately, `npm run data` records each downloaded file's size and SHA-256 in `data/provenance/sources.lock.json`.
- Every WEF statement the app shows was checked against the report text and its page number. No figures, tables or survey percentages from the report are reproduced.
- The final pass found survey percentages in four places, all now reworded or removed:
  - one statement the app shows, about programming skills;
  - a statement in the data files that the app does not show;
  - an editorial note in the same files;
  - an unused block of headline statistics.
- `data/provenance/coverage.json` summarises the whole dataset. A unit test fails if it no longer matches the data.

## Coverage summary (dataset 2026.12.1)

923 occupations from O*NET 31.1, with 18,838 task statements.

| Country | Basis of the outlook | Direction shown |
| --- | --- | --- |
| United States | BLS national projection for all 923 | Growth 341, modest growth 332, little change 51, decline 199 |
| Canada | COPS national projection for 867; WEF global survey for 1; no projection for 55 | Growth 523, modest 119, little change 50, decline 61, mixed evidence 115, not established 55 |
| United Kingdom | Skills Imperative 2035 projection for the occupational group, all 923 | Growth 437, modest 63, little change 40, decline 272, mixed evidence 111 |
| Every other country (for example India, Australia, Germany, Brazil) | WEF global survey for 133; nothing occupation-specific for 790 | Employers expect growth 111, decline 22; not established 790 |

| Classification link | Result |
| --- | --- |
| Canada (NOC 2021) | 773 by job-title match, 150 by concordance; confidence high 397, medium 260, low 266 |
| United Kingdom (SOC 2020 groups) | 863 by job-title match, 60 through ISCO-08; confidence high 365, medium 374, low 184 |
| ILO generative-AI exposure (ISCO-08) | 897 through the crosswalk's unit-group row, 23 by most ESCO matches, 3 not linked |

| Measure | Count |
| --- | --- |
| ILO generative-AI exposure | Highest exposure (gradient 4): 23 · significant (gradient 3): 74 · moderate (gradient 2): 106 · low, high task variability (gradient 1): 36 · low, moderate task variability: 207 · not exposed: 474 · not linked: 3 |
| How work may change | Human-centred work, light AI change: 412 · human-centred work with AI-assisted parts: 97 · AI assists much of the work: 215 · routine parts open to automation: 33 · routine tasks, mainly process or physical automation: 166 |
| Related occupations shown | 7,384, of which 4,716 are marked "Plausible move" (a Career2032 heuristic, labelled apart from O*NET's relatedness) |
| Occupations linked to a WEF job role | 153 (133 of them closely enough to set a direction) |

## Issues found in the final QA pass, and fixed

1. **The site header ran off screens narrower than 348px.** That failed WCAG 1.4.10 at 320px, which is also what many phones reach under browser zoom. The links now wrap under the wordmark below 360px, and a reflow test guards it.
2. **Long occupation titles overflowed phone screens.** Words such as "Telecommunications" could not fit the heading at full size: 133 titles overflowed at 320px, 28 at 360px and 9 at 412px. Headings now shrink just enough for their longest unbreakable word to fit (`.title-fit` in `src/index.css`). Titles without a long word keep the full size.
3. **Long file paths widened the method and sources pages on phones.** Inline code now wraps.
4. **Canonical links and the sitemap named addresses that Netlify redirects.** They now use the trailing-slash addresses that are served directly, and a test reads the sitemap to check.
5. **WEF survey percentages had crept into the data**, against the project's own rule. One statement the app shows, about programming skills, quoted a survey percentage. So did an unused statement, an editorial note and a block of headline statistics served with the data. All were reworded or removed and checked again against the report text.

## Other browsers

The automated suite runs in Chromium, on a desktop window and an emulated Pixel 7. Two other engines were smoke-tested against the production site:

- **Firefox 162:** Playwright's build, run with `scripts/qa/smoke.mjs`. Tested on the home page, a long-title result, a global-outlook result and the method page, at 320px and 390px, plus the search flow.
- **WebKit, Safari's engine:** a small WKWebView harness, `scripts/qa/webkit-check.swift`, on macOS 14, because Playwright's WebKit build does not run on this machine. Tested on the same pages, plus a desktop result at 1280px. WebKit's scrollbar left 310px and 380px of usable width at the phone sizes.

In both engines:

- nothing scrolls sideways;
- long titles shrink to fit (to about 25–26px at the narrowest);
- all six result sections render and both web fonts load;
- there are no script errors and no broken text.

WebKit also reported no Content-Security-Policy violations. In Firefox, the search flow (type a job title, pick a suggestion, choose a country, submit) reaches the right result.

These are smoke tests, not the full suite. Safari on an iPhone was not tested on a real device.

## Known limitations

[METHODOLOGY.md](METHODOLOGY.md#limitations) lists the limits of the evidence. In short:

- Results describe occupations, not people.
- Tasks come from O*NET and describe work in the United States.
- National projections exist only for the United States, Canada and the UK. The UK's cover 26 broad groups.
- Classification links are approximate. Their confidence is shown on each page.
- The WEF survey reflects large employers' expectations, not an employment forecast.
- Three occupations have no ILO exposure link.

Known mapping weaknesses:

- **UK industry variants.** The ONS coding index includes industry-specific variants of titles, which can pull an occupation into an unexpected group. For example, restaurant cooks land in group 81 rather than 54. The page shows the share of matched titles and the alternatives.
- **Australia.** Jobs and Skills Australia publishes occupation projections, but they are not yet in the dataset, so Australian results are global outlooks.

## How to repeat this report

```
npm ci
npm run data:build          # 24 checks; needs data/raw (npm run data downloads it)
npx tsc -b && npm test
npm run build
npm run test:e2e            # local production build
E2E_BASE_URL=https://career2032.netlify.app npx playwright test   # deployed site, two workers
npm run check-links
node scripts/qa/reflow-sweep.mjs http://127.0.0.1:4174 320       # with npx vite preview --port 4174 running
ENGINE=firefox node scripts/qa/smoke.mjs                          # after npx playwright install firefox
swiftc -O scripts/qa/webkit-check.swift -o /tmp/webkit-check      # macOS; see the file for usage
```

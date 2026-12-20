# QA report

Release checked: dataset 2026.12.2, code c71db2c, live at [career2032.netlify.app](https://career2032.netlify.app). The first release went live on 19 December 2026. This report covers two later releases of the same day: the validation release, described under [Validation pass, 19 December 2026](#validation-pass-19-december-2026), and the design polish, described under [Design polish, 19 December 2026](#design-polish-19-december-2026).

This report records what was checked before release and how to repeat each check. Every number in it comes from a command or script in this repository, or from the committed coverage summary, `data/provenance/coverage.json`.

## Results at a glance

| Check | How to repeat it | Result |
| --- | --- | --- |
| Data pipeline consistency checks | `npm run data:build` | 25 of 25 pass |
| Type check | `npx tsc -b` | No errors |
| Unit tests: engine rules, search, chart label placement, every occupation in five countries | `npm test` | 154 of 154 pass |
| Browser tests against the production site, desktop (1366×900) and phone (Pixel 7) | `E2E_BASE_URL=https://career2032.netlify.app npm run test:e2e` | 200 pass, 4 skipped |
| Links the app shows to outside sources | `npm run check-links` | 84 of 84 answer 200 |
| No sideways scrolling on a 320px screen, every occupation page | `node scripts/qa/reflow-sweep.mjs` | 923 of 923 fit |
| Chart value labels clear of the dashed average line and inside the plot, every chart in Canada, the US and the UK | `node scripts/qa/label-sweep.mjs` at 390px and 1440px | No problems at either width: 1,819 charts and 3,379 labels on 2,769 pages |
| Lint | `npm run lint` | No errors; 11 style warnings |

The four skipped browser tests are checks that run once, in the desktop project, instead of twice. Against a local build, the security-header test is also skipped, because it needs a deployed site.

Browser tests run in Chromium. Firefox and WebKit (Safari's engine) passed a shorter smoke test, described under [Other browsers](#other-browsers).

## The six cases named in the brief

| Typed | Country | Occupation shown | What the outlook says |
| --- | --- | --- | --- |
| Senior Project Manager | Canada | The seniority is set aside and the user chooses; Project Management Specialists | **Modest growth projected**, with low confidence. No Canadian job title matched strongly enough, so the link to NOC 2021 runs through Statistics Canada's concordance tables. All four linked unit groups are projected to grow, from +3% to +20.1% (COPS, 2025 base to 2035), so the headline gives the reading all four support and states the range. The chart names the part of each group the concordance covers, for example "for project management specialists in interior design only". |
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
- a level on its own ("Manager") asking for the field instead of guessing;
- titles from professional profiles ("Head of Marketing", "Business Development Manager") reaching the common meaning first;
- a title O*NET also files under an unrelated field ("Full Stack Developer") not offered there;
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

- The pipeline's 25 checks confirm that each source parsed as expected and covers what it should. The sources are O*NET tasks and work activities, the ESCO crosswalk, the ILO's Annex Table A1 (with its labels re-derived from the paper's rules), BLS categories, COPS totals, Statistics Canada's concordances, the ONS coding index and the UK group projections.
- The checks also confirm that every WEF role link points at an O*NET 31.1 occupation and a role the report names, that the curated synonyms and slugs are valid, that every job-title link set aside as an error still matches an O*NET row, and that known links hold: Elementary School Teachers → ISCO 2341, Telemarketers → ISCO 5244.
- They also cross-check the two independent ways of linking O*NET occupations to UK groups: title matches agree with the ISCO-08 route for 610 of 862 occupations (70.8%).
- Separately, `npm run data` records each downloaded file's size and SHA-256 in `data/provenance/sources.lock.json`.
- Every WEF statement the app shows was checked against the report text and its page number. No figures, tables or survey percentages from the report are reproduced.
- The final pass found survey percentages in four places, all now reworded or removed:
  - one statement the app shows, about programming skills;
  - a statement in the data files that the app does not show;
  - an editorial note in the same files;
  - an unused block of headline statistics.
- `data/provenance/coverage.json` summarises the whole dataset. A unit test fails if it no longer matches the data.

## Coverage summary (dataset 2026.12.2)

923 occupations from O*NET 31.1, with 18,838 task statements.

| Country | Basis of the outlook | Direction shown |
| --- | --- | --- |
| United States | BLS national projection for all 923 | Growth 341, modest growth 332, little change 51, decline 199 |
| Canada | COPS national projection for 867; WEF global survey for 1; no projection for 55 | Growth 523, modest 153, little change 50, decline 61, mixed evidence 81, not established 55 |
| United Kingdom | Skills Imperative 2035 projection for the occupational group, all 923 | Growth 437, modest 81, little change 40, decline 272, mixed evidence 93 |
| Every other country (for example India, Australia, Germany, Brazil) | WEF global survey for 133; nothing occupation-specific for 790 | Employers expect growth 111, decline 22; not established 790 |

| Classification link | Result |
| --- | --- |
| Canada (NOC 2021) | 773 by job-title match, 150 by concordance; confidence high 397, medium 260, low 266 |
| United Kingdom (SOC 2020 groups) | 863 by job-title match, 60 through ISCO-08; confidence high 366, medium 373, low 184 |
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

## Validation pass, 19 December 2026

A second, independent pass after the first release rechecked the published numbers against their sources, then ran about 400 job titles through the search, most of them titles common on professional profiles.

### Numbers checked against the sources

No errors were found in the figures the app shows:

- all 2,074 occupation–unit group links to Canada's COPS projections, including employment, change and labour market conditions;
- the 26 UK sub-major groups and the all-occupations figure from Skills Imperative 2035;
- the BLS growth categories for all 923 occupations;
- the ILO exposure gradients for the 407 ISCO-08 unit groups the app uses;
- every WEF page reference, role name and skill name, against the report text.

### Search: what was wrong, and the fix

Some titles led to an occupation in an unrelated field, or put an unlikely occupation first:

| Typed | Before | Now |
| --- | --- | --- |
| Business Development Manager | Straight to Wind Energy Development Managers | Choose from Sales Managers, Marketing Managers, then the wind-energy role |
| Full Stack Developer, Growth Hacker, AI Consultant, Owner | Offered photographic process workers, forest and conservation workers, intelligence analysts and urologists, through O*NET job-posting links | Those four links are set aside, each with a reason, in `data/curated/title_exclusions.json` |
| Founder, Co-Founder, CMO | Iron founders, co-pilots, mining machine operators | Founder and Co-Founder: Chief Executives or General and Operations Managers. CMO: Marketing Managers first, with O*NET's continuous mining machine operators kept as a later choice |
| Product Owner, Agile Coach, Prompt Engineer, Virtual Assistant | Urologists, bus drivers, ship engineers, dental assistants | The occupations these roles belong to, to choose from |
| Head of Marketing, CHRO, SEO Manager | Titles that shared only "head", chrome platers, spa managers | Marketing Managers; Human Resources Managers; Search Marketing Strategists first |
| Manager, Director, Intern, Assistant | A guess from titles that contain the word | A request for the field, with an example |
| Mechanic, Physician, Call Centre Agent, Financial Advisor | The most common occupation missing, or listed late | The most common occupation first |

The fixes:

- 62 curated titles were added (73 to 135). Each records its evidence: O*NET, NOC 2021, the ONS coding index or the ESCO crosswalk. Where no classification lists a title, it offers a choice rather than one answer.
- Four O*NET title links were set aside, in search and in Canadian and UK title matching. As a result, the four occupations' UK title shares changed slightly, and Intelligence Analysts moved from medium to high confidence. None moved to a different group, and their Canadian links did not change.
- "Head of …", "Director of …" and "VP of …" titles are also tried in the order the sources use.
- A level or career stage on its own asks for the field.
- A near match must share a word that says what the work is.

Unit tests cover each case, and browser tests cover a bare level, two profile titles and a set-aside link.

### Outlook and skills: what changed

- **Low-confidence readings.** When every linked group grows, the outlook now reads "Modest growth", the reading all of them support, instead of "Mixed evidence". The page also states the range of the linked groups' projections. Canada's mixed readings fell from 115 to 81 and the UK's from 111 to 93.
- **Concordance links** name the part of a unit group they cover.
- **Small COPS unit groups**, under 10,000 workers, carry a note that rounding makes the percentage approximate.
- **Energy and utilities management** is limited to energy and utility occupations. Before, it was suggested to dishwashers and truck drivers.
- **Share card and evidence.** For a low-confidence reading, the share card and the evidence panel now give the same groups and range as the headline. Before, the Canadian evidence line cited only the first linked group, and the UK card gave only the main group's figure.
- **Dataset version.** It moved to 2026.12.2, so browsers do not reuse the earlier search index.

### Judgement calls left in place

- **Chief officers.** CTO, CFO, CIO and COO lead to Chief Executives, because O*NET lists these titles only under that occupation.
- **O*NET's own links.** "Social Media Manager" leads to Public Relations Managers and "Influencer" to Models; both are O*NET's links.
- **Media buyers.** "Media Buyer" offers Purchasing Agents first. NOC 2021 lists media buyer under procurement and purchasing agents and officers (12102), and the ONS coding index under buyers and procurement officers (3551).
- **UK marketing managers.** In the ONS coding index, O*NET's titles for Marketing Managers spread over three sub-major groups: 35, associate professionals (45% of the matched title weight), 24, professionals (26%), and 11, corporate managers and directors (21%). The page reads this as low confidence, shows all three, and states their range, +4.6% to +12.2%. ONS codes the plain title "marketing manager" to group 24, so a UK reader may expect that group first.

## Design polish, 19 December 2026

A last pass over the interface at desktop (1440px) and phone (390px) widths. The look, copy and layout stay the same. These details changed:

- **Coverage marks.** The list "What this outlook rests on" used filled, half-filled and empty circles, which look like the evidence glyphs: a filled dot means measured data and a ring means a published projection. It now uses a small two-step bar. Each line also starts with its status in words ("Available.", "Partly available." or "Not available."). On a phone, the status no longer wraps onto a line of its own.
- **Chart labels.** On a phone, a value label could sit on the dashed all-occupations line. One example was "+3.1%" on Project Management Specialists in Canada. A label now moves to the other side of its dot when it would cross the line. Where neither side is clear, it stays beside its dot and the line breaks behind it, so no label sits on the line or away from its dot. `scripts/qa/label-sweep.mjs` checks every chart in Canada, the United States and the United Kingdom. At 390px and again at 1440px, it found 1,819 charts with 3,379 value labels on 2,769 pages, and none touch the line or leave the plot. The line breaks behind 2 labels at 390px, both on UK pages; at 1440px, no label needs it.
- **Compare page.** On a phone, the rows were two narrow columns with no names. They now stack, and each value is captioned with its occupation and country. Screen readers hear the captions at every width. On desktop, the rows now line up with the column headings; they were 4px off.
- **Task-group headings.** The task count, for example "17 tasks", no longer breaks over two lines on a phone.
- **Plausible move.** This flag was a teal pill. Teal is kept for links, the main button and focus rings, and the flag is Career2032 analysis. It now uses the analysis diamond in grey. The compare page's tick for a skill on both lists is grey for the same reason.
- **Search errors.** Screen readers now announce messages such as "“Manager” is used in many different occupations…" when they appear.
- **Spelling.** The footer now says "organisation", like the rest of the site.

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

These are smoke tests, not the full suite, and they ran on the first release; they were not repeated for the two later releases. Safari on an iPhone was not tested on a real device.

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
npm run data:build          # 25 checks; needs data/raw (npm run data downloads it)
npx tsc -b && npm test
npm run build
npm run test:e2e            # local production build
E2E_BASE_URL=https://career2032.netlify.app npx playwright test   # deployed site, two workers
npm run check-links
node scripts/qa/reflow-sweep.mjs http://127.0.0.1:4174 320       # with npx vite preview --port 4174 running
node scripts/qa/label-sweep.mjs http://127.0.0.1:4174 390        # also at 1440
ENGINE=firefox node scripts/qa/smoke.mjs                          # after npx playwright install firefox
swiftc -O scripts/qa/webkit-check.swift -o /tmp/webkit-check      # macOS; see the file for usage
```

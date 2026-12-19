# How Career2032 works

Career2032 describes how an occupation may change between 2027 and 2032, using official occupational data and published research. This page sets out every rule the app uses, so anyone can check a result or reproduce it.

Dataset version 2026.12.2. Sources were retrieved on 19 December 2026. The full list of sources, licences and files is in [DATA_SOURCES.md](DATA_SOURCES.md).

## What the app does, and what it does not

Career2032 answers one question for an occupation and a country: what does the evidence say about where this work is heading?

It does not predict what will happen to any person. There is no score that combines the dimensions, and no estimate of the chance that anyone will lose their job. Occupational data describes the typical work of an occupation; your own job may differ.

The app never fills a gap with an invented number. When evidence is missing for a country or an occupation, the page says so.

## Three kinds of evidence

Every significant statement on a results page is labelled with the kind of evidence behind it.

| Mark | Kind | What it means |
| --- | --- | --- |
| Filled dot | Measured data | Values an official body collected or computed: O*NET task statements and importance ratings, the ILO's exposure scores. |
| Ring | Published projection | A forecast or survey result someone else published: BLS, COPS and UK Skills Imperative 2035 projections, and the WEF Future of Jobs survey. |
| Diamond | Career2032 analysis | A rule this project applies to published data: task groups, skill priorities, "plausible move" flags, the 90-day plan. |

Each item in the evidence panel names its source, publication date, forecast period and geography.

## From a job title to an occupation

Career2032 works with the 923 occupations of the O*NET 31.1 database that have task statements. O*NET has 93 more codes that are left out because they have no task statements: residual "All Other" categories and military occupations. They are listed in `data/provenance/build-manifest.json`.

You can search 45,524 job titles:

- O*NET occupation titles, the titles workers reported to O*NET, and O*NET's alternate titles (which include many abbreviations);
- occupation titles from ESCO, the European classification, linked through the official ESCO to O*NET crosswalk;
- 135 curated titles in `data/curated/search_synonyms.json`, for titles the sources spell differently (for example "Nurse" or "Solicitor") and for titles common on professional profiles that the sources link poorly or not at all (for example "Product Manager", "Founder" or "Business Development Manager").

Curated titles are editorial judgements, not official classifications. Each one added since December 2026 records its evidence (O*NET, NOC 2021, the ONS SOC 2020 coding index or the ESCO crosswalk). When no classification lists a title, the entry offers two or more occupations to choose from rather than a single answer. A curated title also sets the order of the choices, most common meaning first, but never removes O*NET's own links for the same title.

A few O*NET job titles are attached to an occupation in an unrelated field, most of them from O*NET's job-postings source: "Full Stack Developer" is listed under photographic process workers, for example, and "Growth Hacker" under forest and conservation workers. These links are set aside in `data/curated/title_exclusions.json`, each with a reason, wherever Career2032 uses O*NET titles: in search and in the title matching for Canada and the United Kingdom. O*NET's other links for the same titles are kept. Four links are set aside, and the build checks that each one still matches an O*NET row.

Typed text and titles are normalised the same way: accents removed, lower case, punctuation dropped, British spellings aligned with American ones (35 rules), and plurals folded. The rules are in `data/curated/normalization_rules.json`. The build script and the browser apply the same rules, and a unit test checks that both give identical results for all 45,524 titles.

Seniority words such as "Senior", "Lead" or "Junior" are set aside when they stop a title from matching. Occupational data describes the occupation at every level, so a senior project manager and a project manager see the same occupation, and the page says so. Titles written as "Head of …", "Director of …", "VP of …" or "Manager of …" are also tried in the order the sources use, so "Head of Marketing" finds Marketing Managers and "VP of Sales" finds Sales Managers.

A title made only of a level or a career stage, such as "Manager", "Director", "Consultant", "Intern" or "Freelancer", does not describe an occupation. Rather than guess, the app asks for the field and gives an example, such as "Marketing Manager". Choosing such a title from the suggestion list still works when the sources link it to occupations.

When a title points to more than one occupation (for example "Teacher" or "Media Buyer"), the app lists the candidates with their descriptions and asks you to choose. When nothing matches every word you typed, for example after a typing error, the app says there is no exact match and offers the occupations whose titles share most of your words; it never picks one for you. A near match has to share at least one word that says what the work is, not only words such as "head", "manager" or "senior" that appear in titles across every field. Text that shares too few words with any title gets a "no match" message instead. Either way, the app never asks for anything else about you.

Countries match on their name, common aliases ("UK", "USA") or ISO code, ignoring case and accents.

## Countries and evidence tiers

The country list has 244 economies: the ISO 3166-1 codes, without uninhabited territories, plus Kosovo. Names come from the Unicode CLDR.

| Tier | Countries | What the outlook is based on |
| --- | --- | --- |
| National occupation projection | United States, Canada, United Kingdom | Official national projections, linked to the occupation as described below. UK projections cover occupational groups, so UK results say "National projection for its occupational group". |
| Global occupational outlook | Every other country | The WEF Future of Jobs survey of large employers, where it names the occupation's role. This is not a forecast for the country. |

The WEF report includes profiles of 55 economies. Where your country has one, the page links to it, and says it describes employers' expectations across the whole economy. Career2032 never applies an economy-wide statistic to an occupation.

Australia publishes official occupation-level projections through Jobs and Skills Australia. They are not yet in the dataset, so results for Australia are a global outlook and say so.

Tasks, skills, AI exposure, related occupations and the 90-day plan describe the occupation, so they are the same in every country. The country-specific parts are the national projection (also shown for each related occupation), the WEF economy profile link, the official careers service named in the plan, and learning resources that apply to one country. A unit test checks that two countries without national data produce identical results apart from the economy profile.

## Section A: Outlook

### Bands

National projections are read on one scale of projected ten-year employment change:

| Band | Projected change |
| --- | --- |
| Growth | +5% or more |
| Modest growth | +1% to under +5% |
| Little change | between −1% and +1% |
| Decline | −1% or lower |

The bands follow the categories the U.S. Bureau of Labor Statistics uses, as republished in O*NET OnLine, so the three national sources read on one scale. On a results page, the chart shows the shaded bands and the all-occupations figure as a dashed line.

### United States

The BLS publishes 2025–2035 projections for each occupation in a growth category. Career2032 maps the categories to bands:

| BLS category | Band |
| --- | --- |
| Much faster than average (7% or higher) | Growth |
| Faster than average (5% to 6%) | Growth |
| Average (3% to 4%) | Modest growth |
| Slower than average (1% to 2%) | Modest growth |
| Little or no change | Little change |
| Decline (−1% or lower) | Decline |

For O*NET specialty occupations (codes that do not end in `.00`), BLS figures describe the broader occupation. The page names that occupation.

### Canada

The Canadian Occupational Projection System (COPS) publishes 2026–2035 projections (base year 2025) for NOC 2021 unit groups. For each unit group it gives the projected employment change and an assessment of future labour market conditions, from strong risk of surplus to strong risk of shortage.

O*NET uses the U.S. SOC classification, so each occupation has to be linked to Canadian unit groups:

1. **Title match.** The occupation's O*NET titles are matched exactly against Statistics Canada's NOC 2021 example titles. Each title carries a weight: the occupation's own title 3 (in the plural and the singular, so "Registered Nurses" also matches "registered nurse"), titles workers reported 2, alternate titles 1. A title with a bracketed part, such as "Pharmacy Technician (Pharm Tech)" or "RN (Registered Nurse)", also matches by the text outside and inside the brackets; a part that is one short word or an abbreviation ("RN", "CPhT") is not used on its own, because it could match an unrelated title. A title listed under several unit groups splits its weight between them. A unit group linked only by titles needs at least a quarter of the matched weight.
2. **Concordance.** Statistics Canada's official tables link SOC 2018 to NOC 2016 and NOC 2016 to NOC 2021. These tables decide the links when no title matches, and also when the matched titles carry a combined weight below 3: one reported title, or one or two alternate titles, is too thin to rely on. (Project Management Specialists, for example, match only the alternate title "technical project manager", which would otherwise tie them to information systems specialists.)

Confidence follows the title evidence:

| Confidence | Rule | What the page shows |
| --- | --- | --- |
| High | One unit group holds 75% or more of the matched title weight | That unit group's projection sets the outlook. |
| Medium | One unit group holds 50% to 75% | That unit group's projection sets the outlook; other linked groups are shown. |
| Low | No unit group holds half, or the link comes only from the concordance | The outlook rests on every unit group the titles point to (or, for a concordance link, every linked group), and the page states the lowest and highest of their projections. When they all fall in the same band, the outlook is that band. When they all grow, some by 5% or more and some by less, it is modest growth, the reading every one of them supports. Otherwise it reads "Mixed evidence". The chart shows up to four of the groups. |

Linking results for the 923 occupations: 773 by title and 150 by concordance, 66 of them because their title evidence was below the floor. High confidence 397, medium 260, low 266. These figures come from `data/provenance/coverage.json` (`npm run coverage`), which a unit test keeps in step with the data.

Some concordance links cover only part of a unit group, for example "Only project management specialists in interior design". The chart names that restriction beside the group, so a narrow link is not read as the whole occupation.

COPS rounds employment and employment change to the nearest 100 jobs. When the unit group that sets the outlook has fewer than 10,000 workers, that rounding can move its percentage by more than half a point, so the page notes that the figure is approximate.

COPS publishes no employment projection for some unit groups. When an occupation links to one of those, the page says so by name, and the outlook falls back to the global outlook. Other linked groups are shown only as context.

### United Kingdom

The UK Skills Imperative 2035 projections, published by the Department for Education, give employment change for the 26 sub-major groups of SOC 2020, and for all occupations. The publisher states that its unit-group values are derived from the sub-major group's value, so Career2032 uses the group figures only and says so.

Occupations are linked to SOC 2020 through the ONS coding index:

1. **Title match.** The occupation's O*NET titles, weighted and split as for Canada, are matched against the coding index's job titles, which ONS has coded to SOC 2020 unit groups. Index entries with and without an industry or qualification qualifier all count: ONS codes a plain "accountant" as a book-keeper but a qualified accountant as an accountancy professional. Two alternatives were tested, plain entries only, and plain entries plus "qualified" ones; both agreed less often with the ISCO route described next.
2. **ISCO route.** When no title matches, or the matched titles carry a combined weight below 3, the link comes from the occupation's ISCO-08 unit groups instead: every group the ESCO to O*NET crosswalk links it to, weighted by its crosswalk rows, each spread over SOC 2020 unit groups in the proportions ONS codes that ISCO group's index titles.

Matching results: 863 occupations by title and 60 by the ISCO route, 35 of them because their title evidence was below the floor. The sub-major group with the largest share sets the outlook: high confidence at 75% or more (366 occupations), medium at 50% to 75% (373). Below 50% (184), the outlook rests on the main group and up to two alternative groups, read as for Canada: the same band gives that band, all growing gives modest growth, anything else reads "Mixed evidence", and the page states the lowest and highest of their projections.

As a check, the build also runs the ISCO route for every title-linked occupation. For 610 of the 862 with an ISCO link (70.8%), both routes give the same sub-major group. Where they differ, the title route is used, because ONS coded those job titles directly; both results are kept in `data/derived/onet_to_soc2020_group.csv`. Some differences are real limitations: restaurant cooks, for example, match only the title "cook", and ONS codes most of its entries to food manufacturing, so their UK group is process operatives (81) rather than the skilled trades group (54) the ISCO route gives.

UK headlines always say "for its occupational group", because no UK projection describes a single occupation.

### Comparison with the national average

When one projection sets the headline, the page compares it with the all-occupations figure from the same source: +8.3% for Canada (COPS, 2025 to 2035) and +4.3% for the United Kingdom (2025 to 2035). A figure within one percentage point of the average is described as close to it. A projection can show growth that is still slower than the average, and the page says so.

### WEF Future of Jobs survey

The WEF Future of Jobs Report 2027 surveyed large employers (500 or more employees) between May and September 2026, across 55 economies and 28 industry clusters, about the period 2027–2032. It names roles among:

- the 15 fastest-growing and the 15 fastest-declining roles, by expected net change as a share of current workforce (Figure 2.1, p.23);
- the 15 roles with the largest expected net growth and the 15 with the largest net decline in absolute numbers (Figure 2.3, p.26).

WEF roles are broader than O*NET occupations. Career2032 maps them by editorial judgement in `data/curated/wef_role_map.json`, and each link has a type:

| Link | Meaning | Use |
| --- | --- | --- |
| Direct | The role and the occupation are the same work | Can set a global outlook |
| Member | The occupation is part of a broader WEF role | Can set a global outlook; the page names the broader role |
| Partial | The role overlaps only part of the occupation | Shown as context only; never sets a direction |

Six WEF roles have no O*NET equivalent close enough to map: AI and machine learning specialists, autonomous and electric vehicle specialists, big data specialists, Internet of Things specialists, process automation specialists, and sales and purchasing agents and brokers.

For countries without a national projection, the headline comes from the WEF lists. If all the occupation's direct or member roles point the same way, the headline says "Employers expect growth (global survey)" or "Employers expect decline (global survey)". If they disagree, it says "Mixed employer expectations". If the report does not single the role out, the headline reads "Direction not established", because absence from a top-15 list is not evidence of stability.

Where a national projection sets the headline and the WEF names the occupation's own role with the opposite trend, the headline note says so and both are shown. For example, UK Graphic Designers belong to a growing sub-major group, while the WEF lists graphic designers among the roles with the largest expected decline.

The report's statements about transition pathways (Table 4.2 and Figure 4.7) and AI deployment by job family (p.96) appear as short paraphrases with page references. No figures, tables or substantial excerpts from the report are reproduced.

## Exposure to generative AI

Exposure comes from the ILO's refined global index (Gmyrek et al., ILO Working Paper 140, 2025). The ILO scored every task of each ISCO-08 unit group for exposure to generative AI. It then classed each group by the mean and standard deviation of its task scores (Table 5, p.38):

| ILO class | Rule |
| --- | --- |
| Gradient 4 | mean ≥ 0.6 and mean − SD ≥ 0.5 |
| Gradient 3 | 0.5 ≤ mean < 0.6 and mean + SD ≥ 0.5 |
| Gradient 2 | 0.4 ≤ mean < 0.5 and mean + SD ≥ 0.5 |
| Gradient 1 | mean < 0.4 and mean + SD ≥ 0.5 |
| Minimal exposure | mean < 0.5 and mean + SD > 0.4 |
| Not exposed | everything else |

Career2032 reads the published class for all 427 unit groups from Annex Table A1. It also checks each class against the rules: 4 groups sit on a boundary where the rounded published values point to a neighbouring class, and the published class is used.

Each O*NET occupation is linked to an ISCO-08 unit group through the official ESCO to O*NET crosswalk. Besides its rows for individual ESCO occupations, the crosswalk maps almost every O*NET occupation to one ISCO-08 unit group as a whole, and that group is used: 897 occupations. For example, it maps Elementary School Teachers to 2341 Primary school teachers, although more of their ESCO occupation rows point to special needs teaching. When an occupation has no such row (23 occupations), the group most of its ESCO occupation rows point to is used, ties going to the lower code; when it has several (6 occupations), the one of those with the most rows. Other linked groups are named on the page. Three occupations have no ISCO link, and their pages say so.

Exposure measures how much of the work generative AI could technically do or assist with. It is not a forecast of job loss: the ILO concludes that "as most occupations consist of tasks that require human input, transformation of jobs is the most likely impact of GenAI" (ILO Working Paper 140, abstract, p.1).

## How the work may change

The summary combines two separate measures without merging them into a score: which task group is largest (Section B), and the ILO class. "Exposed" means Gradient 1 or higher.

| Largest task group | Not exposed or minimal exposure | Exposed |
| --- | --- | --- |
| More dependent on human expertise | Human-centred work, light AI change | Human-centred work with AI-assisted parts |
| Likely to be enhanced by AI | Augmentation: AI assists much of the work | Augmentation: AI assists much of the work |
| More susceptible to automation | Routine tasks, mainly process or physical automation | Routine parts open to automation |

When two groups are equally large, the order human, AI-assisted, routine decides which one leads, and the summary names both.

## Section B: Tasks

O*NET links each task statement to detailed work activities, and each detailed work activity belongs to one of 41 generalized work activities (GWAs). Career2032 assigns every GWA to one of three groups in `data/curated/task_rules.json`:

- **More susceptible to automation** (7 GWAs): routine information handling and repetitive work in predictable settings.
- **Likely to be enhanced by AI** (14 GWAs): analytical, creative or technical work where AI tools can search, draft, calculate or suggest, with a person directing and checking the result.
- **More dependent on human expertise** (20 GWAs): work that rests on relationships, care, leadership, accountable judgement, or skilled physical work in changing environments.

A task goes to the group most of its GWAs point to. A tie is settled by the task's first verb, using the verb lists in the same file. If that does not settle it, the order human, AI-assisted, routine decides.

The groups are qualitative. Pages show task lists and counts, never shares of working time, because a task statement says nothing about how long the task takes.

## Section C: Skills to build

The 34 skills come from the WEF report's ranking of skills by net increase in use: the share of employers expecting more use by 2032, minus the share expecting less (Figure 3.6, p.43). Career2032 groups them into three bands, with a weight for each:

| Band | Ranks | Weight |
| --- | --- | --- |
| Top ten | 1 to 10, named on p.43 | 1.00 |
| Rising | 11 to 28 | 0.85 |
| Mixed | 29 to 34, where far fewer employers expect a net increase | 0.70 |

Each skill is linked to O*NET skills, knowledge areas or work activities in `data/curated/skills_library.json`. For an occupation:

1. Each linked element's importance rating (1 to 5) is rescaled to 0–1 as (rating − 1) ÷ 4.
2. Relevance = 0.6 × the strongest linked element + 0.4 × the mean of the linked elements.
3. For AI literacy, relevance is raised to a floor set by the ILO class: Gradient 4 0.90, Gradient 3 0.85, Gradient 2 0.80, Gradient 1 0.70, minimal exposure 0.55, not exposed 0.40.
4. Priority = relevance × band weight.

One skill has a scope. O*NET's elements cannot tell energy and utilities management apart from operating and monitoring equipment in general, so on ratings alone it would be suggested to dishwashers and truck drivers. It is considered only for occupations in energy and utilities work: plant and system operators, energy engineers and production managers, power-line and substation workers, meter readers, and solar, wind, nuclear, geothermal, oil and gas occupations. The list is kept by O*NET-SOC code prefix in `data/curated/skills_library.json`.

The six highest priorities are shown, extended to at most eight when the next skills are within 0.03 of the sixth. Three skills with no O*NET counterpart (agility, flexibility and resilience; motivation and self-awareness; attention to detail and dependability) are named as foundations rather than ranked.

**This priority is an experimental heuristic.** It only orders skills. The page shows the ratings behind each pick, not the number.

Each skill lists ways to develop it, tools from the occupation's O*NET technology skills, and free or low-cost learning resources. The learning resources, careers services, source pages and licences (84 links) are checked by `scripts/check-links.mjs`; the last check was on 19 December 2026. Two sites refuse automated checks, so they were confirmed by a separate fetch on the same day, as the script records. Links to report pages and to O*NET OnLine occupation pages follow those sites' published address patterns. Career2032 has no relationship with any provider.

### Occupations without O*NET ratings

O*NET has not yet published skill, knowledge and work-activity ratings for 13 occupations. For these, Career2032 uses the mean ratings of up to five rated occupations that O*NET ranks as most similar (rank 10 or better). The page names the occupations used, labels this as analysis, and marks the data as partial.

## Section D: Career moves

Published transition evidence comes first. Where the occupation maps to a WEF role with a transition-pathway class, the page gives the WEF's class and definition (Table 4.2, p.69; Figure 4.7, p.72).

Related occupations are O*NET's similarity rankings. Closeness follows the convention the WEF uses in its own transition analysis: ranks 1 to 5 very close, 6 to 10 close, 11 and above distant. The page shows up to eight.

For each related occupation, Career2032 compares key skills and knowledge areas, meaning O*NET elements rated 3.5 or more out of 5 (very important). Shared elements are listed as strengths, the destination's other key elements as things to build.

A related occupation is flagged as a **plausible move**, as Career2032 analysis, when all three of these hold:

- it is very close or close in O*NET's ranking;
- it needs at most one more O*NET Job Zone of preparation;
- the two occupations share at least half of the destination's key elements.

A plausible move is not a published transition rate. Of 7,384 related occupations shown across the dataset, 4,716 meet this rule.

## Section E: The 90-day plan

Plans come from 15 family templates, each covering one or more SOC major groups (for example, healthcare covers SOC 29 and 31), plus a general template. They are in `data/curated/plan_templates.json`. Each template has three phases: days 1 to 30 learn and assess, days 31 to 60 practise and implement, days 61 to 90 demonstrate. Each action is filled with the occupation's own tasks, top skills, in-demand technologies, related occupations and, where one exists, the country's official careers service. When an action needs a detail the occupation does not have, a simpler wording is used if the template provides one; otherwise the action is left out rather than filled with a generic phrase.

## Section F: The evidence panel

The evidence panel lists, for every significant statement, the source, publication date, forecast period and geography. It also covers the steps that produced the page, every forecast period that applies, and the attributions each licence requires.

## What Career2032 never does

- It never states a probability that a person will lose a job.
- It never combines outlook, AI exposure, tasks and skills into one score.
- It never infers an occupation's national trend from economy-wide statistics.
- It never presents qualitative task groups as measured shares of working time.
- It never fills missing data with placeholder numbers.
- It never sends what you type anywhere. Every result is computed in your browser from versioned files.

## Limitations

- **Occupations, not people.** All data describes occupations. Pay, employer, region, specialism and seniority are outside its scope.
- **U.S. task data used internationally.** O*NET describes work in the United States. Career2032 uses it as a general description of each occupation everywhere, and the page says so; tasks can differ by country.
- **Classification links are approximate.** Linking O*NET to NOC, SOC 2020 and ISCO-08 relies on title matching and official concordances. The confidence of each link is shown.
- **Different periods.** BLS covers 2025–2035, COPS 2026–2035 (base 2025), UK Skills Imperative 2025–2035, and the WEF survey 2027–2032. The ILO index describes exposure as assessed in 2025, with no forecast period.
- **UK figures are for broad groups.** UK projections exist only for 26 sub-major groups, which can mix occupations with very different prospects.
- **A survey of large employers.** The WEF survey reflects the expectations of large employers, not a forecast of employment.
- **Editorial mappings.** The WEF role links, task-group rules, skill links and plan templates are editorial judgements. They are published as data files, so anyone can review or challenge them.

## Reproducing the dataset

```
npm install
python3 -m venv .venv && .venv/bin/pip install -r scripts/data/requirements.txt
npm run data
```

`npm run data` downloads every source listed in `data/provenance/sources.json`, records each file's size and SHA-256 in `data/provenance/sources.lock.json`, rebuilds the country list, and builds `public/data`. It also runs 25 consistency checks and writes their results to `data/provenance/build-manifest.json`. Collecting the BLS figures from O*NET OnLine is a separate, slow step (`npm run data:bls`), because it requests one page per occupation at a polite rate.

Each release has a version number. The version appears in the footer, in the evidence panel and in every data request, so a result can always be traced to the files that produced it.

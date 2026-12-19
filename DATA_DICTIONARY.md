# Data dictionary

This file describes every data file Career2032 ships or builds from. The rules that produce the values are in [METHODOLOGY.md](METHODOLOGY.md); the sources and licences are in [DATA_SOURCES.md](DATA_SOURCES.md).

Codes used throughout:

| Code | Classification |
| --- | --- |
| O*NET-SOC | O*NET occupation code, for example `29-1141.00` (O*NET-SOC 2019 taxonomy) |
| SOC 2018 | U.S. Standard Occupational Classification, for example `29-1141` |
| NOC 2021 | Canadian National Occupational Classification unit group, for example `31301` |
| SOC 2020 | UK Standard Occupational Classification; sub-major groups are two digits, for example `22` |
| ISCO-08 | International Standard Classification of Occupations unit group, for example `2221` |

## Files the app loads (`public/data/`)

The browser loads these files and nothing else. Every request carries the dataset version as a query string, so a cached file never mixes with a newer release.

### `meta.json`

Shared lookups, loaded once.

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | string | Dataset version, for example `2026.12.2` |
| `builtFrom` | string | When the sources were retrieved |
| `counts` | object | Totals: occupations, excluded codes, search titles, task statements, and occupations with each kind of evidence |
| `sources` | array | The source registry from `data/provenance/sources.json` |
| `elements` | object | O*NET skill, knowledge and work-activity element id → name (130 elements) |
| `gwas` | object | Generalized work activity id → name (41) |
| `jobZones` | object | O*NET Job Zone → label. O*NET 31.1 combines Job Zones 1 and 2 under `2` |
| `socMajor` | object | SOC major group code → title (23) |
| `ukGroups` | object | SOC 2020 sub-major group → `{group, title, jobs2025, jobs2035, changePct}` from UK Skills Imperative 2035 (26 groups) |
| `nationalAverages` | object | All-occupations figures: `CA` (COPS: `employment2025`, `growth`, `growthPct`) and `GB` (`jobs2025`, `jobs2035`, `changePct`) |
| `growthLabels` | object | BLS growth category → label as published in O*NET OnLine |
| `flmcLabels` | object | COPS labour market condition code → label as published |
| `ilo` | object | ILO class labels, the PDF pages of Annex Table A1, the printed-page offset and the Table 5 reference |
| `wef` | object | The curated WEF facts from `data/curated/wef_fjr_2027.json` |
| `unmappedWefRoles` | array | WEF roles with no O*NET occupation close enough to map |

### `occupations.json`

One summary row per occupation, used for related occupations, comparisons and search results. Field names are short because the file is loaded on every results page.

| Field | Type | Meaning |
| --- | --- | --- |
| `c` | string | O*NET-SOC code |
| `t` | string | Occupation title |
| `s` | string | URL slug, unique |
| `z` | number or null | O*NET Job Zone (2 to 5) |
| `x` | string or null | ILO exposure class of the linked ISCO-08 group: `none`, `min`, `g1`, `g2`, `g3`, `g4` |
| `us` | string or null | BLS growth category: `much_faster`, `faster`, `average`, `slower`, `little_change`, `decline` |
| `ca` | array or null | COPS labour market conditions of up to three linked NOC unit groups (`na` when not assessed) |
| `gb` | string or null | Linked SOC 2020 sub-major group |
| `w` | array | WEF lists the occupation's roles appear on: `fastest_growing`, `fastest_declining`, `largest_growth`, `largest_decline` |
| `p` | string or null | WEF transition-pathway class of the occupation's role |
| `k` | array | Key elements: O*NET skills and knowledge areas rated 3.5 or more of 5 in importance, strongest first |

### `occ/{code}.json`

Everything one results page needs. 923 files, one per occupation.

| Field | Type | Meaning |
| --- | --- | --- |
| `code`, `slug`, `title`, `description` | string | From O*NET |
| `soc`, `socTitle` | string | Linked SOC 2018 occupation |
| `family` | string | SOC major group (two digits), which selects the 90-day plan template |
| `jobZone` | number or null | O*NET Job Zone |
| `tasks` | array | `{id, text, type, im, gwa}`: O*NET task id, statement, `Core` or `Supplemental`, importance (1 to 5) and the generalized work activities it links to |
| `emergingTasks` | array | `{text, category, date, source}`: tasks O*NET has identified as new or changing |
| `skills`, `knowledge`, `workActivities` | object | Element id → `[importance]` on O*NET's 1 to 5 scale |
| `workStyles` | object | Element id → `[rating]` as published in O*NET 31.1 |
| `technology` | array | `{name, category, hot, inDemand}`: up to 40 technology skills, with O*NET's "hot technology" and "in demand" flags |
| `technologyCount` | number | How many technology skills O*NET lists in total |
| `related` | array | `{code, tier, index}`: O*NET related occupations with their similarity rank (1 to 20) |
| `exposure` | object or null | `{isco, iscoTitle, gradient, mean, sd, via, links, others}`: the linked ISCO-08 group, its ILO class, mean task score and standard deviation; `via` is `group` when the ESCO to O*NET crosswalk maps the occupation to this unit group directly and `majority` when most of its ESCO occupation rows point to it; `links` is the number of crosswalk rows to this group; `others` are other linked groups with their row counts |
| `national.US` | object | `{growth, growthLabel, employment, employmentYear, period, soc, socTitle, socLevel}`. `socLevel` is true when the figures describe a broader SOC occupation |
| `national.CA` | object | `{soc, method, titleWeight, candidates, more}`. `method` is `title` or `concordance`; `titleWeight` is the combined weight of the O*NET titles that matched NOC example titles (below 3, the concordance decides). Each candidate: `{noc, title, flmc, employment2025, growthPct, titleShare, matchedTitles, concordance, concordanceNotes, viaNoc2016, nocSplit}` |
| `national.GB` | object | `{group, share, method, matchedTitles, titleWeight, alternatives, unitGroups}`. `method` is `title` or `isco`; `share` is the linked group's share of the matching evidence; `titleWeight` is the combined weight of the titles that matched the ONS coding index (below 3, the ISCO route decides) |
| `wef` | array | `{role, match, lists, pathway, deployment, statements}`: linked WEF roles. `match` is `direct`, `member` or `partial` |
| `ratingsFrom` | object, optional | `{codes, parts}`: present when O*NET has not rated this occupation; names the related occupations whose mean ratings are used, and which rating types |

### `search-core.json` and `search-full.json`

The job-title index, split in two so the first search can start before the larger file arrives. The files are disjoint: 7,836 and 37,688 titles, 45,524 in all.

| Field | Meaning |
| --- | --- |
| `v` | Dataset version |
| `flags` | (core file only) Bit values: occupation title 1, reported title 2, alternate title 4, ESCO title 8, curated synonym 16 |
| `t` | Rows of `[display, key, occupations, flags, strong]` |

In each row, `display` is the title as published and `key` is its normalised search key. `occupations` lists indexes into `occupations.json`, strongest link first. `flags` combines the bit values of the sources that contain the title. `strong` counts how many of the listed occupations are linked through an occupation title or a curated synonym.

## Build inputs and outputs

### `data/raw/` (not in the repository)

Downloaded source files, recreated by `npm run data`. Their checksums are in `data/provenance/sources.lock.json`.

### `data/curated/`

Editorial files, written by hand and reviewed like code.

| File | Contents |
| --- | --- |
| `wef_fjr_2027.json` | Paraphrased WEF findings with page references: role lists, skill ranking bands, transition pathways, AI deployment by job family, economy profile pages |
| `wef_role_map.json` | WEF role → O*NET occupations, each with a link type (`direct`, `member`, `partial`) |
| `task_rules.json` | Generalized work activity → task group; tie-break verb lists; tie order |
| `skills_library.json` | The 34 WEF skills: linked O*NET elements, ways to develop them, tool patterns and checked learning resources |
| `plan_templates.json` | 90-day plan phases and 16 templates (15 families plus general) with slots for occupation details |
| `search_synonyms.json` | 135 curated search titles, each linked to one or more occupations, most common meaning first |
| `title_exclusions.json` | 4 O*NET job-title links set aside as errors, each with a reason |
| `normalization_rules.json` | 35 spelling rules shared by the build script and the browser |
| `countries_extra.json` | Country list exclusions and additions, search aliases, official careers services, notes |

### `data/derived/`

Intermediate tables written by the build, kept in the repository so changes can be reviewed.

| File | Columns | Rows |
| --- | --- | --- |
| `ilo_wp140_table_a1.csv` | `isco08, title, exposure, mean, sd, pdf_page` | 427 |
| `onet_to_isco08.csv` | `onet_soc, isco08, esco_links, unit_group_row` (1 when the crosswalk maps the occupation to the unit group directly) | 4,103 |
| `onet_to_noc2021.csv` | `onet_soc, method, noc2021, noc2021_title, title_share, matched_titles, concordance, noc2016_via` | 2,074 |
| `onet_to_soc2020_group.csv` | `onet_soc, soc2020_submajor, share, method, matched_titles, title_weight, top_unit_groups, isco_route_submajor` (the sub-major group the ISCO route alone gives, kept as a cross-check) | 923 |
| `coverage_by_occupation.csv` | `onet_soc, title, task_statements, skill_ratings, ilo_exposure, us_bls_growth, ca_noc2021_candidates, uk_soc2020_group, wef_roles` | 923 |

### `data/provenance/`

| File | Contents |
| --- | --- |
| `sources.json` | The source registry: publisher, dates, coverage, licence, attribution, files |
| `sources.lock.json` | Size, SHA-256 and retrieval date of each downloaded file |
| `dataset.json` | Dataset version |
| `build-manifest.json` | Counts, the result of every consistency check, excluded occupations, unmapped WEF roles and output checksums |
| `coverage.json` | What the engine produces for all 923 occupations in seven countries: outlook directions, evidence basis, link confidence, link methods, exposure classes. Written by `npm run coverage`; a unit test checks it matches the data |
| `link-check.json` | The latest check of every external link the app shows |

### `src/data/countries.json`

Built by `scripts/build-countries.mjs`: the 244 economies with their CLDR names, aliases, national evidence, WEF economy profile pages, careers services and notes.

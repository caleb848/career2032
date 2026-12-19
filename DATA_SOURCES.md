# Data sources and licences

Career2032 uses twelve published sources. Each is listed here with its publisher, publication date, coverage, licence and the use Career2032 makes of it. The machine-readable registry is `data/provenance/sources.json`; `data/provenance/sources.lock.json` records the size and SHA-256 checksum of every file that was downloaded.

Dataset version 2026.12.1. All sources were retrieved on 19 December 2026.

Career2032 is an independent project. No publisher listed here has reviewed, approved or endorsed it.

## Summary

| Source | Publisher | Published | Coverage | Licence |
| --- | --- | --- | --- | --- |
| O*NET 31.1 Database | U.S. Department of Labor, Employment and Training Administration | December 2026 | United States occupations | CC BY 4.0 |
| ESCO to O*NET-SOC crosswalk | O*NET Resource Center; ESCO © European Union | Not stated | ESCO and ISCO-08 to O*NET-SOC 2019 | CC BY 4.0; ESCO reuse with acknowledgement |
| O*NET-SOC 2019 to 2018 SOC crosswalk | O*NET Resource Center | Not stated | United States | CC BY 4.0 |
| Employment Projections 2025–2035 | U.S. Bureau of Labor Statistics, as republished in O*NET OnLine | 2026 | United States, 2025–2035 | Public domain; O*NET OnLine CC BY 4.0 |
| ILO Working Paper 140 | International Labour Organization | May 2025 | Global, ISCO-08 | CC BY 4.0 |
| COPS 2026–2035 projections | Employment and Social Development Canada | 30 October 2026 | Canada, 2026–2035 | Open Government Licence – Canada |
| NOC 2016 – SOC 2018 correspondence | Statistics Canada | 3 July 2025 | Canada, United States | Statistics Canada Open Licence |
| NOC 2016 – NOC 2021 correspondence | Statistics Canada | 28 September 2021 | Canada | Statistics Canada Open Licence |
| NOC 2021 classification elements | Statistics Canada | 28 September 2021 | Canada | Statistics Canada Open Licence |
| UK Skills Imperative 2035 projections | Department for Education | 9 May 2024 | United Kingdom, 2025–2035 used | Open Government Licence v3.0 |
| SOC 2020 coding index, version 14 | Office for National Statistics | 27 August 2026 | United Kingdom | Open Government Licence v3.0 |
| Future of Jobs Report 2027 | World Economic Forum | December 2026 | 55 economies, 2027–2032 | © WEF, all rights reserved; not redistributed |

## O*NET 31.1 Database

- **Publisher:** U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), through the National Center for O*NET Development.
- **Published:** December 2026 release. Ratings were collected between 2008 and 2026.
- **Coverage:** United States occupations. O*NET's descriptions are widely used as a reference taxonomy in other countries.
- **Used for:** occupations, job titles, task statements, detailed work activities, skills, knowledge, work styles, technology skills, related occupations, Job Zones and emerging tasks.
- **Licence:** [CC BY 4.0](https://www.onetcenter.org/license_db.html).
- **Files:** `db_31_1_csv.zip` from [onetcenter.org/database.html](https://www.onetcenter.org/database.html).

Attribution: This site includes information from the O*NET 31.1 Database by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA). Used under the CC BY 4.0 license. O*NET® is a trademark of USDOL/ETA. Caleb has modified all or some of this information. USDOL/ETA has not approved, endorsed, or tested these modifications.

## ESCO to O*NET-SOC crosswalk

- **Publisher:** O*NET Resource Center (USDOL/ETA). ESCO is the European Commission's classification of skills, competences and occupations.
- **Used for:** linking O*NET occupations to ISCO-08 unit groups (for AI exposure and the UK fallback link), and adding ESCO occupation titles to search.
- **Licence:** the crosswalk file is CC BY 4.0. The [ESCO classification](https://esco.ec.europa.eu/en/about-esco/faq) may be reused free of charge with acknowledgement (Commission Decision 2011/833/EU).
- **Files:** `ESCO_to_ONET-SOC.xlsx` from [onetcenter.org/crosswalks.html](https://www.onetcenter.org/crosswalks.html).

Attribution: This service uses the ESCO classification of the European Commission. The ESCO to O*NET-SOC crosswalk is provided by the O*NET Resource Center (USDOL/ETA) under CC BY 4.0. Its publisher states that the mapping combined AI techniques with human validation.

## O*NET-SOC 2019 to 2018 SOC crosswalk

- **Publisher:** O*NET Resource Center (USDOL/ETA).
- **Used for:** linking O*NET occupations to 2018 SOC occupations, the codes BLS projections and the Canadian concordance use.
- **Licence:** [CC BY 4.0](https://www.onetcenter.org/crosswalks.html).
- **Files:** `2019_to_SOC_Crosswalk.xlsx`.

## BLS Employment Projections 2025–2035

- **Publisher:** U.S. Bureau of Labor Statistics, as republished on [O*NET OnLine](https://www.onetonline.org/) occupation pages.
- **Coverage:** United States, 2025–2035.
- **Used for:** employment in 2025 and the projected-growth category for each occupation.
- **Licence:** BLS data are in the public domain; [O*NET OnLine content](https://www.onetonline.org/help/license) is CC BY 4.0.
- **How it was collected:** `scripts/data/crawl_onetonline.py` reads each occupation's summary page (robots.txt permits `/link/summary/`) at one request every 1.3 seconds and keeps only the projection fields. The BLS website refused automated downloads during the build, so its figures are taken from this official republication. For O*NET specialty occupations, the figures describe the broader SOC occupation.

Attribution: Employment projections: U.S. Bureau of Labor Statistics (public domain), as republished in O*NET OnLine by USDOL/ETA under CC BY 4.0.

## ILO Working Paper 140

Gmyrek, P., Berg, J., Kamiński, K., Konopczyński, F., Ładna, A., Nafradi, B., Rosłaniec, K. and Troszyński, M. *Generative AI and Jobs: A Refined Global Index of Occupational Exposure.* ILO Working Paper 140. Geneva: International Labour Office, 2025. [doi.org/10.54394/HETP0387](https://doi.org/10.54394/HETP0387)

- **Coverage:** 427 ISCO-08 unit groups worldwide; exposure to generative AI as assessed in 2025.
- **Used for:** each unit group's exposure class, mean task score and standard deviation, read from Annex Table A1. The class rules come from Table 5 (p.38).
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Files:** `WP140_web.pdf`. Table A1 is extracted by `scripts/data/build_dataset.py` into `data/derived/ilo_wp140_table_a1.csv`.

Attribution: © ILO. This is an adaptation of a copyrighted work of the International Labour Organization (ILO). This adaptation has not been prepared, reviewed or endorsed by the ILO and should not be considered an official ILO adaptation. The ILO disclaims all responsibility for its content and accuracy. Responsibility rests solely with the author(s) of the adaptation.

## Canadian Occupational Projection System (COPS), 2026 to 2035

- **Publisher:** Employment and Social Development Canada, on the [Open Government Portal](https://open.canada.ca/data/en/dataset/e80851b8-de68-43bd-a85c-c72e1b3a3890).
- **Published:** 30 October 2026.
- **Coverage:** Canada, national; NOC 2021 occupations; 2026–2035 with base year 2025. 516 unit groups, 459 with a labour market assessment.
- **Used for:** 2025 employment, projected employment change to 2035, and projected labour market conditions (from strong risk of surplus to strong risk of shortage).
- **Licence:** [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
- **Files:** `summary_sommaire_2026_2035.csv`, `flmc_cfmt_2026_2035.csv`, `employment_emploi_2026_2035.csv`.

Attribution: Contains information licensed under the Open Government Licence – Canada.

## Statistics Canada classifications

Three Statistics Canada files link O*NET occupations to the NOC 2021 unit groups COPS uses:

| File | Published | Used for |
| --- | --- | --- |
| [Correspondence table: NOC 2016 Version 1.3 – SOC 2018 (US)](https://www.statcan.gc.ca/en/statistical-programs/document/noc2016v1_3-soc2018US) | 3 July 2025 | First step of the official chain from U.S. SOC 2018 to Canadian NOC |
| [Correspondence table: NOC 2016 Version 1.3 – NOC 2021 Version 1.0](https://www.statcan.gc.ca/en/subjects/standard/noc/2021/indexV1) | 28 September 2021 | Second step, from NOC 2016 to NOC 2021 |
| [NOC 2021 Version 1.0 classification elements](https://www.statcan.gc.ca/en/subjects/standard/noc/2021/indexV1) | 28 September 2021 | 27,932 example job titles, matched against O*NET titles |

- **Licence:** [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence).

Attribution: Adapted from Statistics Canada, Correspondence table: NOC 2016 Version 1.3 – SOC 2018 (US); Correspondence table: NOC 2016 Version 1.3 – NOC 2021 Version 1.0; and National Occupational Classification (NOC) 2021 Version 1.0. This does not constitute an endorsement by Statistics Canada of this product.

## UK Skills Imperative 2035 employment projections

- **Publisher:** Department for Education, on [Explore Education Statistics](https://explore-education-statistics.service.gov.uk/data-catalogue/data-set/7c4f23df-1d18-4979-b8d2-1d48b53326f6).
- **Published:** 9 May 2024.
- **Coverage:** United Kingdom, SOC 2020, 2021–2035. Career2032 uses the change from 2025 to 2035.
- **Used for:** projected employment change for the 26 SOC 2020 sub-major groups, and for all occupations (+4.3%). The publisher states that unit-group values are based on the value for the relevant sub-major group, so Career2032 reports group-level figures only.
- **Licence:** [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
- **Files:** `si2035_occupation.csv`.

Attribution: Contains public sector information licensed under the Open Government Licence v3.0.

## ONS SOC 2020 coding index

- **Publisher:** Office for National Statistics. [SOC 2020 Volume 2: the coding index](https://www.ons.gov.uk/methodology/classificationsandstandards/standardoccupationalclassificationsoc/soc2020/soc2020volume2codingrulesandconventions), version 14.
- **Published:** 27 August 2026.
- **Used for:** linking O*NET occupations to SOC 2020 unit and sub-major groups, by matching job titles and through the ISCO-08 code ONS assigns to each index entry.
- **Licence:** [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

Attribution: Source: Office for National Statistics licensed under the Open Government Licence v3.0.

## World Economic Forum, Future of Jobs Report 2027

- **Publisher:** World Economic Forum. [Report page](https://www.weforum.org/publications/the-future-of-jobs-report-2027).
- **Published:** Insight Report, December 2026.
- **Coverage:** the Future of Jobs Survey 2026, fielded May to September 2026. It gathered the expectations of more than 1,500 large employers, representing over 24 million workers across 28 industry clusters and 55 economies, for 2027–2032 (pp.5 and 11). The survey is open only to organisations with 500 or more employees (p.11).
- **Used for:** short paraphrased findings and list memberships, each with a page reference, in `data/curated/wef_fjr_2027.json`. These are the role lists in Figures 2.1 and 2.3, the skill ranking in Figure 3.6, the transition pathways in Table 4.2 and Figure 4.7, AI deployment by job family (p.96), and the page ranges of the 55 economy profiles.
- **Licence:** © World Economic Forum, all rights reserved.
- **Not redistributed.** The report's PDF is not included in this repository or on the site. No figures, tables, survey percentages or substantial excerpts are reproduced. Links open the WEF's own copy of the report at the cited page.

## Sources considered but not used

| Source | Why not, for now |
| --- | --- |
| Jobs and Skills Australia employment projections | Official occupation-level projections for Australia. Not yet in the dataset, so Australian results are a global outlook and say so. Adding them is a priority. |
| BLS Employment Projections downloads | The BLS website refused automated downloads during the build. The same figures come from O*NET OnLine, which republishes them. |
| Job Bank (Government of Canada) outlooks | Three-year outlooks by region. Career2032 uses COPS, the national ten-year projections, and links to Job Bank as Canada's careers service. |
| ESCO skills and occupations (full classification) | Only the ESCO occupation titles in the official crosswalk are used, for search. |
| National projections of other countries | Not included. A national projection is added only when it is published at occupation level with an open licence, and it can be linked to O*NET reliably. |
| Economy-wide WEF statistics | Never applied to occupations. The page links to the economy profile instead. |

## Learning resources and careers services

Each skill lists free or low-cost learning resources, and each country with an official careers service links to it. These are links, not data, and they are recorded in `data/curated/skills_library.json` and `data/curated/countries_extra.json`. `scripts/check-links.mjs` checks them, together with every source page and licence above. Career2032 has no relationship with any provider.

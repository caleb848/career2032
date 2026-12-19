# Product

<!-- impeccable:product-schema 1 -->

> Recorded from the owner's written brief (December 2026). The owner asked for autonomous work, so no interview round was held; every fact below is quoted or directly derived from that brief and is marked *inferred* where it is an interpretation.

## Platform

web

## Stack

React, TypeScript, Vite, Tailwind CSS, custom SVG charts, Vitest, Playwright; static hosting on Netlify (named in the brief). No backend, database, accounts, API keys or runtime language model.

## Users

Anyone wondering how their own profession may change between 2027 and 2032: employees, job seekers and career changers in any country. They arrive with a job title and a country, often anxious about AI, and want to understand their outlook and what to do next. *Inferred:* most first visits come from a shared link on a phone.

## Product Purpose

Career2032 turns public labour-market evidence into a clear, personal outlook for one occupation in one country: whether demand is growing, stable or declining where evidence exists; how AI may affect its tasks; which skills to build; related occupations; and a practical 90-day plan. Success: a visitor understands their situation, trusts why, and leaves with concrete next steps. The product must empower people, not scare them.

## Positioning

Every significant claim is traceable to a named source, with its publication date, forecast period and geography, and the product says plainly when evidence does not exist for a country or occupation instead of filling the gap. It keeps employment outlook, AI exposure, transferable skills and human-dependent work as separate dimensions rather than one score, and runs entirely in the browser with no personal data.

## Operating Context

Two inputs only: job title (autocomplete with synonyms, abbreviations and seniority variants, mapped to O*NET-SOC, SOC, NOC, ISCO) and country of employment (worldwide list). Ambiguous titles prompt a choice of the closest occupation. Results: Outlook; Tasks (more susceptible to automation / likely enhanced by AI / more dependent on human expertise); 5–8 prioritised skills; career evolution; 90-day plan (days 1–30 learn and assess, 31–60 practise and implement, 61–90 demonstrate); evidence panel with a "how this was generated" explanation. Shareable URLs carry only occupation and country; share card PNG, printable roadmap, LinkedIn sharing, and comparison of two occupations or two countries where comparable data exists.

## Capabilities and Constraints

- Data: O*NET 31.1 (923 occupations with task data), ILO Working Paper 140 generative-AI exposure index, WEF Future of Jobs Report 2027 (cited, never redistributed), BLS 2025–2035 projections via O*NET OnLine (US), COPS 2026–2035 (Canada), Skills Imperative 2035 (UK, group level only), StatCan and ONS classification files, ESCO crosswalk.
- Country evidence tiers: national occupational projections for the United States, Canada and the United Kingdom; an economy-wide WEF profile link for 55 economies; a labelled global occupational outlook everywhere else.
- Never fabricate statistics, country predictions or citations; never fill missing data with placeholders; never present qualitative task groups as measured percentages; never give an individual a probability of job loss; no false precision.
- Collect no personal data: no names, emails, ages, employers, locations beyond the selected country, or salaries.
- Do not imply endorsement by the World Economic Forum, the ILO or any government organisation.

## Brand Commitments

- Name: Career2032.
- Footer line, verbatim: "An independent open-source career intelligence project built by Caleb."
- Visual direction pinned by the owner: "editorial look: warm off-white background, deep charcoal text, teal or emerald accents, carefully designed charts, generous whitespace and subtle animation"; "avoid generic AI-SaaS aesthetics, heavy gradients, unnecessary cards and clutter"; "the homepage must communicate the product's value within three seconds."

## Evidence on Hand

Real, versioned data in `public/data/` built by `scripts/data/build_dataset.py` from the sources listed in `data/provenance/sources.json`. No testimonials, user counts, press or endorsements exist; none may be invented.

## Product Principles

1. Evidence first: show the source behind every claim, and say "not established" when it is.
2. Separate dimensions, honest categories: no composite score, no individual probabilities.
3. Empower: frame change as tasks and skills a person can act on.
4. Private by construction: two inputs, nothing stored or sent.
5. Show coverage limits in place, not buried in fine print.

## Accessibility & Inclusion

WCAG 2.2 AA: accessible contrast, full keyboard navigation, screen-reader-friendly charts with text equivalents, reduced-motion support, excellent mobile layout (brief).

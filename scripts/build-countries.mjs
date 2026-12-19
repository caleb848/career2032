// Builds src/data/countries.json: every ISO 3166-1 alpha-2 economy with a
// resident workforce, its English name (Unicode CLDR via Intl.DisplayNames),
// search aliases, the national evidence Career2032 holds for it, and the pages
// of its WEF Future of Jobs Report 2027 economy profile where one exists.
//
// Run: node scripts/build-countries.mjs   (also part of `npm run data`)
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const readJson = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'))

// ISO 3166-1 alpha-2 officially assigned codes (249).
const ISO = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ
CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR
GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP
KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT
MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW
SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG
UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(/\s+/)

if (ISO.length !== 249 || new Set(ISO).size !== 249) {
  throw new Error(`Expected 249 unique ISO codes, got ${ISO.length}`)
}

const extra = readJson('data/curated/countries_extra.json')
const wef = readJson('data/curated/wef_fjr_2027.json').economyProfiles
// Countries with national occupational projections in the dataset, and their grain.
const NATIONAL = {
  US: { source: 'bls_ep', grain: 'occupation' },
  CA: { source: 'cops', grain: 'unit-group' },
  GB: { source: 'uk_si2035', grain: 'sub-major-group' },
}

const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' })
const codes = ISO.filter((c) => !extra.exclude.includes(c)).concat(extra.add)

const countries = codes.map((code) => {
  const name = names.of(code)
  if (!name) throw new Error(`No CLDR name for ${code}`)
  const entry = { code, name }
  const aliases = extra.aliases[code]
  if (aliases) entry.aliases = aliases
  if (NATIONAL[code]) entry.national = NATIONAL[code]
  if (wef.profiles[code]) {
    entry.wefProfile = { pages: wef.profiles[code], name: wef.names[code] }
  }
  if (extra.services[code]) entry.services = extra.services[code]
  if (extra.notes[code]) entry.note = extra.notes[code]
  return entry
})

for (const code of Object.keys(wef.profiles)) {
  if (!countries.some((c) => c.code === code)) throw new Error(`WEF profile ${code} missing from country list`)
}

countries.sort((a, b) => a.name.localeCompare(b.name, 'en'))
const out = resolve(root, 'src/data/countries.json')
writeFileSync(out, JSON.stringify({ countries }, null, 0) + '\n')
console.log(
  `countries.json: ${countries.length} economies; ${Object.keys(NATIONAL).length} with national occupational projections; ` +
    `${countries.filter((c) => c.wefProfile).length} with a WEF economy profile`,
)

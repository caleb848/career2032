#!/usr/bin/env python3
"""Build Career2032's static, versioned dataset from the raw sources.

Inputs  : data/raw/** (see data/provenance/sources.json; fetch with fetch_sources.py)
          data/curated/** (hand-maintained, reviewed files)
Outputs : public/data/** (loaded by the web app)
          data/derived/** (intermediate crosswalks, committed for transparency)
          data/provenance/build-manifest.json (counts, checks and output hashes)

The build is deterministic: the same inputs always produce byte-identical
outputs. It fails loudly when a validation check does not pass.

Run: .venv/bin/python scripts/data/build_dataset.py
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (  # noqa: E402
    CURATED, DERIVED, PROVENANCE, PUBLIC_DATA, RAW, match_key, normalize_title, num, onet,
    read_csv, sentence_case, sha256, slugify, stem_token, write_csv, write_json,
)

CHECKS: list[dict] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    CHECKS.append({"check": name, "ok": bool(ok), "detail": detail})
    status = "PASS" if ok else "FAIL"
    print(f"[{status}] {name}{(': ' + detail) if detail else ''}")


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


DATASET = load_json(PROVENANCE / "dataset.json")

# ---------------------------------------------------------------------------
# 1. O*NET
# ---------------------------------------------------------------------------
print("Loading O*NET 31.1 ...")
occ_rows = onet("occupation_data")
OCC_TITLE = {r["O*NET-SOC Code"]: r["Title"] for r in occ_rows}
OCC_DESC = {r["O*NET-SOC Code"]: r["Description"] for r in occ_rows}

task_rows = onet("task_statements")
tasks_by_occ: dict[str, list[dict]] = defaultdict(list)
for r in task_rows:
    tasks_by_occ[r["O*NET-SOC Code"]].append(r)

INCLUDED = sorted(code for code in OCC_TITLE if tasks_by_occ.get(code))
EXCLUDED = sorted(code for code in OCC_TITLE if not tasks_by_occ.get(code))
INC_SET = set(INCLUDED)
check("O*NET occupations with task data", len(INCLUDED) > 900, f"{len(INCLUDED)} included, {len(EXCLUDED)} excluded (no task statements)")

# Task importance (IM scale)
task_im: dict[str, float] = {}
for r in onet("task_ratings"):
    if r["Scale ID"] == "IM":
        v = num(r["Data Value"])
        if v is not None:
            task_im[r["Task ID"]] = v

# Task -> DWA -> GWA
dwa_to_gwa: dict[str, str] = {}
GWA_NAMES: dict[str, str] = {}
for r in onet("gwas_to_iwas_to_dwas"):
    dwa_to_gwa[r["DWA Element ID"]] = r["GWA Element ID"]
    GWA_NAMES[r["GWA Element ID"]] = r["GWA Element Name"]
task_gwas: dict[str, set[str]] = defaultdict(set)
task_dwas: dict[str, list[str]] = defaultdict(list)
DWA_NAMES: dict[str, str] = {}
for r in onet("tasks_to_dwas"):
    gwa = dwa_to_gwa.get(r["DWA Element ID"])
    if gwa:
        task_gwas[r["Task ID"]].add(gwa)
    task_dwas[r["Task ID"]].append(r["DWA Element ID"])
    DWA_NAMES[r["DWA Element ID"]] = r["DWA Element Name"]
check("GWA dictionary", len(GWA_NAMES) == 41, f"{len(GWA_NAMES)} generalized work activities")


def ratings(name: str, scales: tuple[str, str]) -> dict[str, dict[str, list]]:
    """{occ: {element: [scaleA, scaleB]}} for a ratings file."""
    out: dict[str, dict[str, list]] = defaultdict(lambda: defaultdict(lambda: [None, None]))
    for r in onet(name):
        sid = r["Scale ID"]
        if sid not in scales:
            continue
        if r.get("Recommend Suppress") == "Y":
            continue
        v = num(r["Data Value"])
        out[r["O*NET-SOC Code"]][r["Element ID"]][scales.index(sid)] = v
    return out


ELEMENT_NAMES: dict[str, str] = {}
for r in onet("content_model_reference"):
    ELEMENT_NAMES[r["Element ID"]] = r["Element Name"]

skills_ess = ratings("essential_skills", ("IM", "LV"))
skills_tra = ratings("transferable_skills", ("IM", "LV"))
knowledge = ratings("knowledge", ("IM", "LV"))
work_acts = ratings("work_activities", ("IM", "LV"))
work_styles = ratings("work_styles", ("WI", "DR"))

software: dict[str, list[dict]] = defaultdict(list)
for r in onet("software_skills"):
    software[r["O*NET-SOC Code"]].append({
        "name": r["Workplace Example"],
        "category": r["Element Name"],
        "hot": r["Hot Technology"] == "Y",
        "inDemand": r["In Demand"] == "Y",
    })

related: dict[str, list[dict]] = defaultdict(list)
for r in onet("related_occupations"):
    related[r["O*NET-SOC Code"]].append({
        "code": r["Related O*NET-SOC Code"],
        "tier": r["Relatedness Tier"],
        "index": int(r["Index"]),
    })

job_zone = {r["O*NET-SOC Code"]: int(r["Job Zone"]) for r in onet("job_zones")}
JOB_ZONE_NAMES = {int(r["Job Zone"]): r["Name"] for r in onet("job_zone_reference")}

emerging: dict[str, list[dict]] = defaultdict(list)
for r in onet("emerging_tasks"):
    emerging[r["O*NET-SOC Code"]].append({
        "text": r["Task"], "category": r["Category"], "date": r["Date"], "source": r["Domain Source"],
    })

SOC_MAJOR_NAMES = {
    "11": "Management", "13": "Business and Financial Operations", "15": "Computer and Mathematical",
    "17": "Architecture and Engineering", "19": "Life, Physical, and Social Science",
    "21": "Community and Social Service", "23": "Legal", "25": "Educational Instruction and Library",
    "27": "Arts, Design, Entertainment, Sports, and Media", "29": "Healthcare Practitioners and Technical",
    "31": "Healthcare Support", "33": "Protective Service", "35": "Food Preparation and Serving Related",
    "37": "Building and Grounds Cleaning and Maintenance", "39": "Personal Care and Service",
    "41": "Sales and Related", "43": "Office and Administrative Support",
    "45": "Farming, Fishing, and Forestry", "47": "Construction and Extraction",
    "49": "Installation, Maintenance, and Repair", "51": "Production",
    "53": "Transportation and Material Moving", "55": "Military Specific",
}

# ---------------------------------------------------------------------------
# 2. Crosswalks: O*NET-SOC 2019 -> SOC 2018, ESCO/ISCO-08
# ---------------------------------------------------------------------------
print("Loading crosswalks ...")
from openpyxl import load_workbook  # noqa: E402


def xlsx_rows(path: Path, header_contains: str) -> list[dict]:
    wb = load_workbook(path, read_only=True, data_only=True)
    ws = wb.worksheets[0]
    header = None
    out = []
    for row in ws.iter_rows(values_only=True):
        if header is None:
            if row and any(isinstance(c, str) and header_contains in c for c in row):
                header = [str(c).strip() if c is not None else "" for c in row]
            continue
        if not any(row):
            continue
        out.append({header[i]: ("" if v is None else str(v).strip()) for i, v in enumerate(row) if i < len(header)})
    wb.close()
    return out


soc_rows = xlsx_rows(RAW / "crosswalks" / "2019_to_SOC_Crosswalk.xlsx", "O*NET-SOC 2019 Code")
ONET_TO_SOC = {r["O*NET-SOC 2019 Code"]: (r["2018 SOC Code"], r["2018 SOC Title"]) for r in soc_rows}
missing_soc = [c for c in INCLUDED if c not in ONET_TO_SOC]
check("Every included occupation has a 2018 SOC code", not missing_soc, f"missing: {missing_soc[:5]}")

esco_rows = xlsx_rows(RAW / "crosswalks" / "ESCO_to_ONET-SOC.xlsx", "ESCO/ISCO Code")
onet_isco_w: dict[str, Counter] = defaultdict(Counter)
# Rows whose ESCO/ISCO code is a bare four-digit ISCO-08 unit group: the
# crosswalk maps the O*NET occupation to that unit group as a whole.
onet_isco_group: dict[str, set[str]] = defaultdict(set)
esco_titles: dict[str, set[str]] = defaultdict(set)  # title -> onet codes
for r in esco_rows:
    code = r["O*NET-SOC 2019 Code"]
    isco = r["ESCO/ISCO Code"][:4]
    if not re.fullmatch(r"\d{4}", isco):
        continue
    onet_isco_w[code][isco] += 1
    if r["ESCO/ISCO Code"] == isco:
        onet_isco_group[code].add(isco)
    esco_titles[r["ESCO/ISCO Title"].strip()].add(code)
check("ESCO crosswalk rows", len(esco_rows) > 8000, f"{len(esco_rows)} rows, {len(onet_isco_w)} O*NET codes linked")


def isco_ranked(code: str, allowed=None) -> list[tuple[str, int]]:
    """ISCO-08 unit groups linked to an O*NET occupation, best first.

    A unit group the crosswalk maps the occupation to directly comes first;
    then the group most of its crosswalk rows point to; ties go to the lower
    code. `allowed` limits the candidates (for example to classified groups).
    """
    groups = onet_isco_group.get(code, set())
    cands = [(i, n) for i, n in onet_isco_w.get(code, {}).items() if allowed is None or i in allowed]
    return sorted(cands, key=lambda x: (0 if x[0] in groups else 1, -x[1], x[0]))

# ---------------------------------------------------------------------------
# 3. ILO WP140 Annex Table A1
# ---------------------------------------------------------------------------
print("Parsing ILO WP140 Annex Table A1 ...")
from pypdf import PdfReader  # noqa: E402

LABEL_RE = r"(Gradient [1-4]|Minimal Exposure|Not Exposed)"
ROW_RE = re.compile(LABEL_RE + r"\s+(\d{4})\s+(.+?)\s+(\d(?:\.\d+)?)\s+(\d(?:\.\d+)?)$")
reader = PdfReader(str(RAW / "ilo" / "WP140_web.pdf"))
ilo: dict[str, dict] = {}
for page_no, page in enumerate(reader.pages, start=1):
    text = page.extract_text() or ""
    # Two-word labels are sometimes split over two lines by the PDF layout.
    text = re.sub(r"Minimal\s*\n\s*Exposure", "Minimal Exposure", text)
    text = re.sub(r"Not\s*\n\s*Exposed", "Not Exposed", text)
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    buf = ""
    for ln in lines:
        if re.match(LABEL_RE + r"\s+\d{4}\b", ln):
            buf = ln
        elif buf:
            buf = f"{buf} {ln}"
        else:
            continue
        m = ROW_RE.match(buf)
        if m:
            label, isco, title, mean, sd = m.groups()
            ilo[isco] = {"label": label, "title": title, "mean": float(mean), "sd": float(sd), "page": page_no}
            buf = ""
        elif len(buf) > 200:
            buf = ""


def ilo_rule(mean: float, sd: float) -> str:
    """Table 5 of WP140 (p.38)."""
    if mean >= 0.6 and mean - sd >= 0.5:
        return "Gradient 4"
    if 0.5 <= mean < 0.6 and mean + sd >= 0.5:
        return "Gradient 3"
    if 0.4 <= mean < 0.5 and mean + sd >= 0.5:
        return "Gradient 2"
    if mean < 0.4 and mean + sd >= 0.5:
        return "Gradient 1"
    if mean < 0.5 and mean + sd > 0.4:
        return "Minimal Exposure"
    return "Not Exposed"


ilo_mismatch = [k for k, v in ilo.items() if ilo_rule(v["mean"], v["sd"]) != v["label"]]
check("ILO Annex Table A1 parsed", len(ilo) >= 420, f"{len(ilo)} ISCO-08 unit groups; labels by category: {dict(Counter(v['label'] for v in ilo.values()))}")
check("ILO labels consistent with Table 5 rules (rounded inputs)", len(ilo_mismatch) <= 10,
      f"{len(ilo_mismatch)} boundary cases where rounded mean/SD disagree with the published label (published label is used): {ilo_mismatch[:10]}")
write_csv(DERIVED / "ilo_wp140_table_a1.csv", ["isco08", "title", "exposure", "mean", "sd", "pdf_page"],
          [[k, v["title"], v["label"], v["mean"], v["sd"], v["page"]] for k, v in sorted(ilo.items())])

ILO_CODE = {"Gradient 4": "g4", "Gradient 3": "g3", "Gradient 2": "g2", "Gradient 1": "g1",
            "Minimal Exposure": "min", "Not Exposed": "none"}

# ---------------------------------------------------------------------------
# 4. United States: BLS projections via O*NET OnLine
# ---------------------------------------------------------------------------
print("Loading BLS projections (via O*NET OnLine) ...")
bls_raw = load_json(RAW / "onetonline" / "projections.json")
GROWTH_CODES = {
    "Much faster than average (7% or higher)": "much_faster",
    "Faster than average (5% to 6%)": "faster",
    "Average (3% to 4%)": "average",
    "Slower than average (1% to 2%)": "slower",
    "Little or no change": "little_change",
    "Decline (-1% or lower)": "decline",
}
bls: dict[str, dict] = {}
unknown_growth = Counter()
for code in INCLUDED:
    rec = bls_raw.get(code)
    if not rec or rec.get("status") != "ok" or not rec.get("proj_growth"):
        continue
    g = GROWTH_CODES.get(rec["proj_growth"])
    if g is None:
        unknown_growth[rec["proj_growth"]] += 1
        continue
    soc, soc_title = ONET_TO_SOC.get(code, (code[:7], ""))
    bls[code] = {
        "growth": g,
        "growthLabel": rec["proj_growth"],
        "employment": rec.get("employment"),
        "employmentYear": rec.get("employment_year"),
        "period": rec.get("proj_period"),
        "soc": soc,
        "socTitle": soc_title,
        "socLevel": not code.endswith(".00"),
    }
check("BLS growth categories recognised", not unknown_growth, f"unrecognised: {dict(unknown_growth)}")
check("BLS coverage", len(bls) >= 0.9 * len(INCLUDED), f"{len(bls)} of {len(INCLUDED)} occupations")

# ---------------------------------------------------------------------------
# 5. Canada: COPS 2026-2035 via StatCan concordances
# ---------------------------------------------------------------------------
print("Linking Canadian COPS projections ...")
cops_rows = read_csv(RAW / "cops" / "summary_sommaire_2026_2035.csv", encodings=("cp1252",))
FLMC_CODES = {
    "Strong risk of Shortage": "strong_shortage",
    "Moderate risk of Shortage": "moderate_shortage",
    "Balance": "balance",
    "Moderate risk of Surplus": "moderate_surplus",
    "Strong risk of Surplus": "strong_surplus",
}
cops: dict[str, dict] = {}
for r in cops_rows:
    noc = r["NOC2021_CNP2021"]
    if not re.fullmatch(r"\d{5}", noc) or noc == "00000":
        continue
    emp = num(r["Employment_emploi_2025"])
    growth = num(r["Employment_Growth_Croissance_emploi"])
    cops[noc] = {
        "noc": noc,
        "title": r["Occupation_Name"].strip(),
        "flmc": FLMC_CODES.get(r["Future_Labour_Market_Conditions"].strip()),
        "employment2025": int(emp) if emp is not None else None,
        "growthPct": round(100 * growth / emp, 1) if (emp and growth is not None) else None,
    }
all_row = next((r for r in cops_rows if r["NOC2021_CNP2021"] == "00000"), None)
ca_all = None
if all_row:
    _e, _g = num(all_row["Employment_emploi_2025"]), num(all_row["Employment_Growth_Croissance_emploi"])
    if _e and _g is not None:
        ca_all = {"label": "All occupations", "employment2025": int(_e), "growth": int(_g), "growthPct": round(100 * _g / _e, 1)}
check("COPS all-occupations total", ca_all is not None, f"{ca_all}")
check("COPS occupations", len(cops) == 516, f"{len(cops)} NOC 2021 unit groups; {sum(1 for v in cops.values() if v['flmc'])} with a labour market assessment")

soc_to_noc16: dict[str, list[tuple[str, bool, str]]] = defaultdict(list)
for r in read_csv(RAW / "statcan" / "noc2016v1_3-soc2018us-eng.csv"):
    keys = {re.sub(r"\s+", " ", k.strip()): v for k, v in r.items() if k}
    noc16 = keys.get("NOC 2016 Version 1.3 Code", "").strip()
    soc = keys.get("SOC 2018 (US) Code", "").strip()
    if noc16 and soc:
        soc_to_noc16[soc].append((noc16, keys.get("Partial", "").strip() == "*", keys.get("Explanatory Notes", "").strip()))

noc16_to_21: dict[str, list[tuple[str, str]]] = defaultdict(list)
for r in read_csv(RAW / "statcan" / "noc2016v1_3-noc2021v1_0-eng.csv"):
    keys = {k.strip(): v for k, v in r.items() if k}
    a, b = keys.get("NOC 2016 V1.3 Code", "").strip(), keys.get("NOC 2021 V1.0 Code", "").strip()
    if re.fullmatch(r"\d{4}", a) and re.fullmatch(r"\d{5}", b):
        noc16_to_21[a].append((b, keys.get("GSIM Type of Change", "").strip()))
check("StatCan concordances loaded", len(soc_to_noc16) > 700 and len(noc16_to_21) > 450,
      f"{len(soc_to_noc16)} SOC codes, {len(noc16_to_21)} NOC 2016 codes")

# NOC 2021 example job titles (Statistics Canada 'Elements' file).
noc_titles: dict[str, set[str]] = defaultdict(set)
for r in read_csv(RAW / "statcan" / "noc-2021-v1.0-elements.csv"):
    if r["Element Type Label English"] in ("All examples", "Illustrative example(s)"):
        noc_titles[normalize_title(r["Element Description English"])].add(r["Code - NOC 2021 V1.0"].strip())
check("NOC 2021 example titles", len(noc_titles) > 25000, f"{len(noc_titles)} distinct example titles")

def title_keys(raw: str) -> list[str]:
    """Matching keys for one O*NET title.

    A title with a bracketed part, such as 'Pharmacy Technician (Pharm Tech)'
    or 'RN (Registered Nurse)', also yields the text outside and inside the
    brackets, so either form can meet a NOC or ONS title. A part that is one
    short word or an abbreviation ('RN', 'CPhT') is dropped, because it could
    match an unrelated title.
    """
    keys = [normalize_title(raw)]
    m = re.fullmatch(r"\s*([^()]*?)\s*\(([^()]*)\)\s*([^()]*?)\s*", raw)
    if m:
        for part in (f"{m.group(1)} {m.group(3)}".strip(), m.group(2).strip()):
            k = normalize_title(part)
            if not k or k in keys:
                continue
            if " " not in part and (len(k) < 5 or not (part.istitle() or part.islower())):
                continue
            keys.append(k)
    return keys


def singular_title(title: str) -> str | None:
    """'Registered Nurses' -> 'registered nurse'; None for compound titles."""
    k = normalize_title(title)
    if " and " in f" {k} " or "," in title:
        return None
    *head, last = k.split()
    one = stem_token(last)
    return " ".join([*head, one]) if one != last else None


# O*NET titles attached to an occupation in an unrelated field (for example
# 'Full Stack Developer' under Photographic Process Workers). Each listed link
# is set aside wherever O*NET titles are used: the title matching below and the
# search index. data/curated/title_exclusions.json gives the reason for each.
TITLE_EXCLUSIONS = {(x["title"], x["code"]) for x in load_json(CURATED / "title_exclusions.json")["exclusions"]}
excluded_hits: Counter = Counter()


def excluded_title(title: str, code: str) -> bool:
    if (title, code) in TITLE_EXCLUSIONS:
        excluded_hits[(title, code)] += 1
        return True
    return False


# Titles of each O*NET occupation, weighted: own title x3 (plural and
# singular), reported titles x2, alternate titles x1.
onet_titles_w: dict[str, Counter] = defaultdict(Counter)
for c in INCLUDED:
    onet_titles_w[c][normalize_title(OCC_TITLE[c])] += 3
    one = singular_title(OCC_TITLE[c])
    if one:
        onet_titles_w[c][one] += 3
for r in onet("sample_of_reported_titles"):
    if excluded_title(r["Reported Job Title"], r["O*NET-SOC Code"]):
        continue
    for k in title_keys(r["Reported Job Title"]):
        onet_titles_w[r["O*NET-SOC Code"]][k] += 2
for r in onet("job_titles"):
    if excluded_title(r["Job Title"], r["O*NET-SOC Code"]):
        continue
    for k in title_keys(r["Job Title"]):
        onet_titles_w[r["O*NET-SOC Code"]][k] += 1
_stale = sorted(t for t in TITLE_EXCLUSIONS if not excluded_hits[t])
check("Title exclusions match O*NET rows", not _stale, f"{len(TITLE_EXCLUSIONS)} links set aside" + (f"; no longer in O*NET: {_stale}" if _stale else ""))

# A title match sets a link only when the matched titles carry a combined
# weight of at least 3: the occupation's own title, or two or more of its other
# titles. One reported title or one or two alternate titles are too thin; the
# official concordance (Canada) or the ISCO route (UK) decides instead.
MIN_TITLE_WEIGHT = 3

canada: dict[str, dict] = {}
ca_methods = Counter()
ca_thin = 0
for code in INCLUDED:
    # Method 1: exact matches between the occupation's O*NET titles and NOC 2021 example titles.
    votes: Counter = Counter()
    matched: dict[str, list[str]] = defaultdict(list)
    for key, wt in onet_titles_w.get(code, {}).items():
        nocs = noc_titles.get(key)
        if not nocs:
            continue
        for noc in nocs:
            votes[noc] += wt / len(nocs)
            if len(matched[noc]) < 3:
                matched[noc].append(key)
    total_votes = sum(votes.values())
    soc = ONET_TO_SOC.get(code, ("", ""))[0]
    paths: dict[str, dict] = {}
    for noc16, partial, note in soc_to_noc16.get(soc, []):
        targets = noc16_to_21.get(noc16, [])
        for noc21, change in targets:
            p = paths.setdefault(noc21, {"paths": 0, "partial": True, "via": set(), "notes": [], "split": False})
            p["paths"] += 1
            p["partial"] = p["partial"] and partial
            p["via"].add(noc16)
            if note and note not in p["notes"]:
                p["notes"].append(note)
            # A NOC 2016 group divided between several NOC 2021 groups.
            p["split"] = p["split"] or len({t for t, _ in targets}) > 1
    def ca_candidates(votes: Counter, total_votes: float) -> list[dict]:
        out = []
        for noc21 in set(votes) | set(paths):
            c = cops.get(noc21)
            if not c:
                continue
            p = paths.get(noc21)
            share = round(votes[noc21] / total_votes, 2) if total_votes else 0.0
            if not p and share < 0.25:
                continue  # title-only links need at least a quarter of the matched-title evidence
            out.append({
                **c,
                "titleShare": share,
                "matchedTitles": matched.get(noc21, []) if total_votes else [],
                "concordance": bool(p),
                "concordanceNotes": p["notes"] if p else [],
                "viaNoc2016": sorted(p["via"]) if p else [],
                "nocSplit": p["split"] if p else False,
            })
        return out

    title_weight = round(total_votes, 2)
    cands = []
    if 0 < total_votes < MIN_TITLE_WEIGHT:
        cands = ca_candidates(Counter(), 0)  # thin title evidence: the concordance decides
        if cands:
            total_votes = 0
            ca_thin += 1
    if not cands:
        cands = ca_candidates(votes, total_votes)
    if not cands:
        continue
    # Order: title-match share first; then official concordance links (non-partial
    # first, more paths, larger employment); NOC code as a final tie-break.
    cands.sort(key=lambda c: (-c["titleShare"], not c["concordance"],
                              -(paths[c["noc"]]["paths"] if c["noc"] in paths else 0),
                              -(c["employment2025"] or 0), c["noc"]))
    method = "title" if total_votes else "concordance"
    ca_methods[method] += 1
    canada[code] = {"soc": soc, "method": method, "titleWeight": title_weight, "candidates": cands[:8], "more": max(0, len(cands) - 8)}
check("Canadian coverage", len(canada) >= 0.85 * len(INCLUDED),
      f"{len(canada)} of {len(INCLUDED)} occupations linked to COPS ({dict(ca_methods)}; "
      f"{ca_thin} with title evidence below weight {MIN_TITLE_WEIGHT} use the concordance)")
write_csv(DERIVED / "onet_to_noc2021.csv",
          ["onet_soc", "method", "noc2021", "noc2021_title", "title_share", "matched_titles", "concordance", "noc2016_via"],
          [[k, v["method"], c["noc"], c["title"], c["titleShare"], "|".join(c["matchedTitles"]), c["concordance"], " ".join(c["viaNoc2016"])]
           for k, v in sorted(canada.items()) for c in v["candidates"]])

# ---------------------------------------------------------------------------
# 6. United Kingdom: Skills Imperative 2035 (group level) via ONS ISCO coding
# ---------------------------------------------------------------------------
print("Linking UK Skills Imperative 2035 projections ...")
wb = load_workbook(RAW / "ons" / "soc2020_coding_index.xlsx", read_only=True, data_only=True)
ws = wb["SOC2020 coding index"]
hdr = None
isco_soc = defaultdict(Counter)
ons_titles: dict[str, Counter] = defaultdict(Counter)        # entries without industry/addendum qualifiers
ons_titles_qual: dict[str, Counter] = defaultdict(Counter)   # entries with an industry or addendum qualifier
for row in ws.iter_rows(values_only=True):
    if hdr is None:
        hdr = [str(c) if c is not None else "" for c in row]
        i_soc, i_isco = hdr.index("SOC_2020"), hdr.index("ISCO-08 code based on SOC2020")
        i_nat, i_ind, i_add = hdr.index("INDEXOCC_-_natural_word_order"), hdr.index("IND"), hdr.index("ADD")
        continue
    soc20, isco = row[i_soc], row[i_isco]
    if soc20 is None:
        continue
    soc20 = str(soc20).strip()
    if not re.fullmatch(r"\d{4}", soc20):
        continue
    if isco is not None and re.fullmatch(r"\d{4}", str(isco).strip()):
        isco_soc[str(isco).strip()][soc20] += 1
    if row[i_nat]:
        key = normalize_title(str(row[i_nat]))
        if row[i_ind] or row[i_add]:
            ons_titles_qual[key][soc20] += 1
        else:
            ons_titles[key][soc20] += 1
fw = wb["SOC2020 framework"]
SMG_TITLES: dict[str, str] = {}
UG_TITLES: dict[str, str] = {}
fh = None
for row in fw.iter_rows(values_only=True):
    if fh is None:
        fh = row
        continue
    _, major, smg, minor, ug, title = (list(row) + [None] * 6)[:6]
    if smg and title:
        SMG_TITLES[str(smg)] = sentence_case(str(title))
    if ug and title:
        UG_TITLES[str(ug)] = str(title).strip()
wb.close()
check("ONS coding index ISCO links", len(isco_soc) > 380, f"{len(isco_soc)} ISCO-08 unit groups linked to SOC 2020; {len(SMG_TITLES)} sub-major groups")

si = read_csv(RAW / "uk" / "si2035_occupation.csv")
jobs = defaultdict(lambda: defaultdict(float))
for r in si:
    m = re.match(r"(\d{4}) - ", r["occupation_name"])
    if not m:
        continue
    v = num(r["jobs"])
    if v is None:
        continue
    jobs[m.group(1)[:2]][int(r["time_period"])] += v
uk_group: dict[str, dict] = {}
for smg, series in jobs.items():
    if 2025 in series and 2035 in series and series[2025] > 0:
        uk_group[smg] = {
            "group": smg,
            "title": SMG_TITLES.get(smg, smg),
            "jobs2025": round(series[2025]),
            "jobs2035": round(series[2035]),
            "changePct": round(100 * (series[2035] - series[2025]) / series[2025], 1),
        }
check("UK sub-major group projections", len(uk_group) == 26, f"{len(uk_group)} sub-major groups")
_uk25 = sum(series[2025] for series in jobs.values() if 2025 in series)
_uk35 = sum(series[2035] for series in jobs.values() if 2035 in series)
uk_all = {"label": "All occupations", "jobs2025": round(_uk25), "jobs2035": round(_uk35), "changePct": round(100 * (_uk35 - _uk25) / _uk25, 1)}

# Occupation-level link to UK SOC 2020. Method 1 ('title'): the occupation's
# O*NET titles (weighted as for Canada) are matched exactly against the job
# titles of the ONS SOC 2020 coding index, whose entries ONS has coded to SOC
# 2020. Entries with and without industry/qualification qualifiers both count
# (for example, ONS codes a plain 'accountant' as a book-keeper but qualified
# accountants as 2421). Tested alternatives (plain entries only; plain plus
# 'qualified' entries) agreed less often with the independent ISCO route.
# Method 2 ('isco', fallback): the ISCO-08 unit groups
# the occupation links to through the ESCO crosswalk and, for each, the share
# of ONS index entries coded to each SOC 2020 unit group.
uk: dict[str, dict] = {}
uk_isco_route: dict[str, str] = {}  # sub-major group the ISCO route alone gives (an independent cross-check)
uk_methods = Counter()
uk_thin = 0
for code in INCLUDED:
    ug_p = Counter()
    matched_titles = 0
    matched_weight = 0
    for key, wt in onet_titles_w.get(code, {}).items():
        dist = ons_titles.get(key, Counter()) + ons_titles_qual.get(key, Counter())
        if not dist:
            continue
        matched_titles += 1
        matched_weight += wt
        n = sum(dist.values())
        for soc20, cnt in dist.items():
            ug_p[soc20] += wt * cnt / n
    method = "title"
    # Every ISCO-08 group the crosswalk links the occupation to, weighted by
    # its crosswalk rows, each spread over SOC 2020 unit groups in proportion
    # to the ONS index titles coded to that ISCO group.
    isco_p = Counter()
    for isco, n_links in isco_ranked(code):
        dist = isco_soc.get(isco)
        if not dist:
            continue
        n = sum(dist.values())
        for soc20, cnt in dist.items():
            isco_p[soc20] += n_links * cnt / n
    isco_route_group = ""
    if isco_p:
        smg_i = Counter()
        for soc20, p_ in isco_p.items():
            smg_i[soc20[:2]] += p_
        isco_route_group = sorted(smg_i.items(), key=lambda x: (-x[1], x[0]))[0][0]
    if not ug_p or matched_weight < MIN_TITLE_WEIGHT:
        if isco_p:
            if ug_p:
                uk_thin += 1  # thin title evidence: the ISCO route decides
            ug_p = isco_p
            method = "isco"
        elif not ug_p:
            continue
    smg_p = Counter()
    for soc20, p in ug_p.items():
        smg_p[soc20[:2]] += p
    norm = sum(smg_p.values())
    ranked = sorted(((g, p / norm) for g, p in smg_p.items()), key=lambda x: (-x[1], x[0]))
    top_group, top_share = ranked[0]
    if top_group not in uk_group:
        continue
    top_ugs = [u for u, _ in sorted(((u, p) for u, p in ug_p.items() if u.startswith(top_group)), key=lambda x: (-x[1], x[0]))[:3]]
    uk_methods[method] += 1
    uk[code] = {
        "group": top_group,
        "share": round(top_share, 2),
        "method": method,
        "matchedTitles": matched_titles,
        "titleWeight": matched_weight,
        "alternatives": [{"group": g, "share": round(s, 2)} for g, s in ranked[1:3] if s >= 0.15 and g in uk_group],
        "unitGroups": [{"code": u, "title": UG_TITLES.get(u, "")} for u in top_ugs],
    }
    uk_isco_route[code] = isco_route_group
check("UK coverage", len(uk) >= 0.85 * len(INCLUDED),
      f"{len(uk)} of {len(INCLUDED)} occupations mapped to a SOC 2020 sub-major group ({dict(uk_methods)}; "
      f"{uk_thin} with title evidence below weight {MIN_TITLE_WEIGHT} use the ISCO route)")
_title_linked = [k for k, v in uk.items() if v["method"] == "title" and uk_isco_route.get(k)]
_agree = sum(1 for k in _title_linked if uk[k]["group"] == uk_isco_route[k])
check("UK title links agree with the independent ISCO route", _agree >= 0.6 * len(_title_linked),
      f"{_agree} of {len(_title_linked)} title-linked occupations ({100 * _agree / max(1, len(_title_linked)):.1f}%) get the same sub-major group from the ISCO route")
write_csv(DERIVED / "onet_to_soc2020_group.csv",
          ["onet_soc", "soc2020_submajor", "share", "method", "matched_titles", "title_weight", "top_unit_groups", "isco_route_submajor"],
          [[k, v["group"], v["share"], v["method"], v["matchedTitles"], v["titleWeight"], " ".join(u["code"] for u in v["unitGroups"]), uk_isco_route.get(k, "")]
           for k, v in sorted(uk.items())])

# ---------------------------------------------------------------------------
# 7. ILO exposure per O*NET occupation (via ESCO -> ISCO-08)
# ---------------------------------------------------------------------------
exposure: dict[str, dict] = {}
via_count = Counter()
for code in INCLUDED:
    linked = isco_ranked(code, allowed=ilo)
    if not linked:
        continue
    primary, primary_links = linked[0]
    via = "group" if primary in onet_isco_group.get(code, set()) else "majority"
    via_count[via] += 1
    p = ilo[primary]
    exposure[code] = {
        "isco": primary,
        "iscoTitle": p["title"],
        "gradient": ILO_CODE[p["label"]],
        "mean": p["mean"],
        "sd": p["sd"],
        "via": via,
        "links": primary_links,
        "others": [{"isco": i, "iscoTitle": ilo[i]["title"], "gradient": ILO_CODE[ilo[i]["label"]], "links": n}
                   for i, n in linked[1:5]],
    }
check("ILO exposure coverage", len(exposure) >= 0.85 * len(INCLUDED),
      f"{len(exposure)} of {len(INCLUDED)} occupations ({via_count['group']} through a unit-group row, {via_count['majority']} through ESCO occupation rows)")
check("ISCO links: Elementary School Teachers -> 2341, Telemarketers -> 5244",
      exposure.get("25-2021.00", {}).get("isco") == "2341" and exposure.get("41-9041.00", {}).get("isco") == "5244",
      f"{exposure.get('25-2021.00', {}).get('isco')}, {exposure.get('41-9041.00', {}).get('isco')}")
write_csv(DERIVED / "onet_to_isco08.csv", ["onet_soc", "isco08", "esco_links", "unit_group_row"],
          [[k, i, n, 1 if i in onet_isco_group.get(k, set()) else 0] for k in sorted(onet_isco_w) for i, n in sorted(onet_isco_w[k].items())])

# ---------------------------------------------------------------------------
# 8. WEF role signals (curated)
# ---------------------------------------------------------------------------
print("Applying curated WEF role mapping ...")
wef = load_json(CURATED / "wef_fjr_2027.json")
role_map = load_json(CURATED / "wef_role_map.json")["roles"]
role_codes: dict[str, list[tuple[str, str]]] = {}
bad_codes = []
for role, spec in role_map.items():
    if isinstance(spec, str):
        m = re.fullmatch(r"SOC_PREFIX:([\d-]+):EXCEPT:(.*)", spec)
        prefix, exc = m.group(1), set(m.group(2).split(","))
        role_codes[role] = [(c, "member") for c in INCLUDED if c.startswith(prefix) and c not in exc]
    else:
        role_codes[role] = [(c, mt) for c, mt in spec]
    for c, _ in role_codes[role]:
        if c not in OCC_TITLE:
            bad_codes.append((role, c))
check("WEF role map codes exist in O*NET 31.1", not bad_codes, f"invalid: {bad_codes}")

all_roles_named = set()
for lst in wef["roleLists"].values():
    all_roles_named.update(lst["roles"])
for cls in wef["pathways"]["classes"].values():
    all_roles_named.update(cls["roles"])
for ex in wef["aiDeployment"]["roleExamples"]:
    all_roles_named.update(ex["roles"])
unmapped_roles = sorted(r for r in all_roles_named if r not in role_codes)
unknown_roles = sorted(r for r in role_codes if r not in all_roles_named)
check("WEF role map refers only to roles named in the report", not unknown_roles, f"unknown: {unknown_roles}")

wef_by_occ: dict[str, list[dict]] = defaultdict(list)
for role, codes in role_codes.items():
    lists = [k for k, v in wef["roleLists"].items() if role in v["roles"]]
    pathway = next((k for k, v in wef["pathways"]["classes"].items() if role in v["roles"]), None)
    deploy = next((ex["model"] for ex in wef["aiDeployment"]["roleExamples"] if role in ex["roles"]), None)
    statements = [s["id"] for s in wef["pathways"]["statements"] if role in s["roles"]]
    for c, mt in codes:
        if c in INC_SET:
            wef_by_occ[c].append({"role": role, "match": mt, "lists": lists, "pathway": pathway,
                                  "deployment": deploy, "statements": statements})

# ---------------------------------------------------------------------------
# 9. Search index
# ---------------------------------------------------------------------------
print("Building search index ...")
OCC_INDEX = {c: i for i, c in enumerate(INCLUDED)}
FLAG_OCC, FLAG_REPORTED, FLAG_ALT, FLAG_ESCO, FLAG_CURATED = 1, 2, 4, 8, 16
# Strength of the link between a title and an occupation, by source (lower = stronger).
FLAG_RANK = {FLAG_OCC: 0, FLAG_CURATED: 1, FLAG_REPORTED: 2, FLAG_ALT: 3, FLAG_ESCO: 4}
# Preferred source of the displayed spelling of a title: a job title people use
# (curated or reported) reads better than the plural occupation title.
DISPLAY_PREF = {FLAG_CURATED: 0, FLAG_REPORTED: 1, FLAG_OCC: 2, FLAG_ALT: 3, FLAG_ESCO: 4}
entries: dict[str, dict] = {}


def add_title(text: str, codes, flag: int) -> None:
    text = re.sub(r"\s+", " ", text).strip()
    key = match_key(text)
    if not key or len(key) < 2:
        return
    idx = {OCC_INDEX[c] for c in codes if c in OCC_INDEX}
    if not idx:
        return
    e = entries.setdefault(key, {"display": text, "dpref": DISPLAY_PREF[flag], "occ": {}, "flags": 0, "cpos": {}})
    for i in idx:
        best, n = e["occ"].get(i, (9, 0))
        e["occ"][i] = (min(best, FLAG_RANK[flag]), n + 1)
    # A curated synonym lists its occupations in editorial order (the most
    # common meaning of the title first); that order is kept in the picker.
    if flag == FLAG_CURATED:
        for pos, c in enumerate(codes):
            if c in OCC_INDEX:
                i = OCC_INDEX[c]
                e["cpos"][i] = min(e["cpos"].get(i, 99), pos)
    e["flags"] |= flag
    if DISPLAY_PREF[flag] < e["dpref"]:
        e["display"], e["dpref"] = text, DISPLAY_PREF[flag]


for c in INCLUDED:
    add_title(OCC_TITLE[c], [c], FLAG_OCC)
for r in onet("sample_of_reported_titles"):
    if (r["Reported Job Title"], r["O*NET-SOC Code"]) in TITLE_EXCLUSIONS:
        continue
    add_title(r["Reported Job Title"], [r["O*NET-SOC Code"]], FLAG_REPORTED)
for r in onet("job_titles"):
    if (r["Job Title"], r["O*NET-SOC Code"]) in TITLE_EXCLUSIONS:
        continue
    add_title(r["Job Title"], [r["O*NET-SOC Code"]], FLAG_ALT)
    if r.get("Short Title"):
        add_title(r["Short Title"], [r["O*NET-SOC Code"]], FLAG_ALT)
for title, codes in esco_titles.items():
    add_title(title[:1].upper() + title[1:], codes, FLAG_ESCO)
synonyms = load_json(CURATED / "search_synonyms.json")["synonyms"]
bad_syn = []
for s in synonyms:
    for c in s["codes"]:
        if c not in INC_SET:
            bad_syn.append((s["title"], c))
    add_title(s["title"], s["codes"], FLAG_CURATED)
check("Curated synonyms point at included occupations", not bad_syn, f"invalid: {bad_syn}")


def us_employment(i: int) -> int:
    rec = bls.get(INCLUDED[i])
    return (rec or {}).get("employment") or 0


core, full = [], []
for key in sorted(entries):
    e = entries[key]
    # Occupations ordered by the strongest source linking them to this title,
    # then by a curated synonym's editorial order, then by how many sources
    # link them, then by US employment (a commonness proxy used only for
    # ordering), then by code.
    ordered = sorted(e["occ"], key=lambda i: (e["occ"][i][0], e["cpos"].get(i, 99), -e["occ"][i][1], -us_employment(i), i))
    # How many leading occupations are linked by an occupation's own title or a
    # curated synonym (the strongest links). The client goes straight to the
    # result when exactly one is, and asks the user to choose when several are.
    strong = sum(1 for i in ordered if e["occ"][i][0] <= FLAG_RANK[FLAG_CURATED])
    row = [e["display"], key, ordered, e["flags"], strong]
    if e["flags"] & (FLAG_OCC | FLAG_REPORTED | FLAG_CURATED):
        core.append(row)
    else:
        full.append(row)

# ---------------------------------------------------------------------------
# 10. Assemble outputs
# ---------------------------------------------------------------------------
print("Writing outputs ...")
ELEMENT_IDS = sorted({e for d in (skills_ess, skills_tra, knowledge, work_acts, work_styles) for occ in d.values() for e in occ})
SKILL_IDS = [e for e in ELEMENT_IDS if e.startswith("2.A") or e.startswith("2.B")]
KNOW_IDS = [e for e in ELEMENT_IDS if e.startswith("2.C")]


def compact(d: dict[str, list], ids: list[str], digits: int = 2) -> dict[str, list]:
    out = {}
    for e in ids:
        if e in d:
            a, b = d[e]
            out[e] = [None if a is None else round(a, digits), None if b is None else round(b, digits)]
    return out


def strong_elements(code: str) -> list[str]:
    """Skills and knowledge areas rated important (O*NET importance >= 3.5 of 5)."""
    out = []
    for src in (skills_ess, skills_tra, knowledge):
        for e, (im, _lv) in src.get(code, {}).items():
            if im is not None and im >= 3.5:
                out.append((e, im))
    out.sort(key=lambda x: (-x[1], x[0]))
    return [e for e, _ in out]


RATING_PARTS = {
    "skills": ((skills_ess, skills_tra), SKILL_IDS),
    "knowledge": ((knowledge,), KNOW_IDS),
    "workActivities": ((work_acts,), sorted(GWA_NAMES)),
}


def own_ratings(code: str, part: str) -> dict:
    merged: dict = {}
    for src in RATING_PARTS[part][0]:
        merged.update(src.get(code, {}))
    return merged


def borrowed_ratings(code: str, parts: list[str]) -> tuple[list[str], dict]:
    """For an occupation O*NET has not yet rated: the mean importance and level
    of up to five rated related occupations (O*NET similarity ranks 1-10)."""
    donors = [
        r["code"]
        for r in sorted(related.get(code, []), key=lambda r: r["index"])
        if r["index"] <= 10 and r["code"] in INC_SET and all(own_ratings(r["code"], p) for p in parts)
    ][:5]
    out = {}
    for part in parts:
        acc: dict = defaultdict(lambda: ([], []))
        for d in donors:
            for e, (a, b) in own_ratings(d, part).items():
                if a is not None:
                    acc[e][0].append(a)
                if b is not None:
                    acc[e][1].append(b)
        out[part] = {e: [sum(a) / len(a) if a else None, sum(b) / len(b) if b else None] for e, (a, b) in acc.items()}
    return donors, out


summary = []
borrowed_count = 0
borrowed_without_donor = []
occ_out_dir = PUBLIC_DATA / "occ"
written = 0
slugs = Counter()
for code in INCLUDED:
    title = OCC_TITLE[code]
    slug = slugify(title)
    slugs[slug] += 1
    if slugs[slug] > 1:
        slug = f"{slug}-{code.replace('.', '-')}"
    tasks = []
    for t in tasks_by_occ[code]:
        tid = t["Task ID"]
        tasks.append({
            "id": int(tid),
            "text": t["Task"],
            "type": t["Task Type"] or None,
            "im": task_im.get(tid),
            "gwa": sorted(task_gwas.get(tid, [])),
        })
    tasks.sort(key=lambda t: (-(t["im"] or 0), 0 if t["type"] == "Core" else 1, t["id"]))
    tech = sorted(software.get(code, []), key=lambda s: (not s["inDemand"], not s["hot"], s["name"].lower()))
    rel = [r for r in sorted(related.get(code, []), key=lambda r: r["index"]) if r["code"] in INC_SET]
    soc_code, soc_title = ONET_TO_SOC.get(code, ("", ""))
    detail = {
        "code": code,
        "slug": slug,
        "title": title,
        "description": OCC_DESC[code],
        "soc": soc_code,
        "socTitle": soc_title,
        "family": code[:2],
        "jobZone": job_zone.get(code),
        "tasks": tasks,
        "emergingTasks": emerging.get(code, []),
        "skills": compact(own_ratings(code, "skills"), SKILL_IDS),
        "knowledge": compact(own_ratings(code, "knowledge"), KNOW_IDS),
        "workActivities": compact(own_ratings(code, "workActivities"), sorted(GWA_NAMES)),
        "workStyles": compact(work_styles.get(code, {}), sorted(e for e in ELEMENT_IDS if e.startswith("1.D"))),
        "technology": tech[:40],
        "technologyCount": len(tech),
        "related": rel,
        "exposure": exposure.get(code),
        "national": {
            "US": bls.get(code),
            "CA": canada.get(code),
            "GB": uk.get(code),
        },
        "wef": wef_by_occ.get(code, []),
    }
    missing = [p for p in RATING_PARTS if not own_ratings(code, p)]
    if missing:
        donors, borrowed = borrowed_ratings(code, missing)
        if donors:
            borrowed_count += 1
            for part in missing:
                detail[part] = compact(borrowed[part], RATING_PARTS[part][1])
            detail["ratingsFrom"] = {"codes": donors, "parts": missing}
        else:
            borrowed_without_donor.append(code)
    written += write_json(occ_out_dir / f"{code}.json", detail)
    us = bls.get(code)
    ca = canada.get(code)
    gb = uk.get(code)
    summary.append({
        "c": code,
        "t": title,
        "s": slug,
        "z": job_zone.get(code),
        "x": exposure[code]["gradient"] if code in exposure else None,
        "us": us["growth"] if us else None,
        "ca": sorted({c["flmc"] or "na" for c in ca["candidates"][:3]}) if ca else None,
        "gb": gb["group"] if gb else None,
        "w": sorted({l for r in wef_by_occ.get(code, []) for l in r["lists"]}),
        "p": next((r["pathway"] for r in wef_by_occ.get(code, []) if r["pathway"]), None),
        "k": strong_elements(code),
    })

check("Slugs unique", len({s["s"] for s in summary}) == len(summary), "")
check(
    "Unrated occupations borrow ratings from rated related occupations",
    not borrowed_without_donor,
    f"{borrowed_count} borrowed; without donor: {borrowed_without_donor}",
)

write_json(PUBLIC_DATA / "occupations.json", {"v": DATASET["version"], "occupations": summary})
write_json(PUBLIC_DATA / "search-core.json", {"v": DATASET["version"], "flags": {"occupation": FLAG_OCC, "reported": FLAG_REPORTED, "alternate": FLAG_ALT, "esco": FLAG_ESCO, "curated": FLAG_CURATED}, "t": core})
write_json(PUBLIC_DATA / "search-full.json", {"v": DATASET["version"], "t": full})

sources = load_json(PROVENANCE / "sources.json")["sources"]
meta = {
    "version": DATASET["version"],
    "builtFrom": DATASET["builtFrom"],
    "counts": {
        "occupations": len(INCLUDED),
        "excludedNoTasks": len(EXCLUDED),
        "searchTitles": len(core) + len(full),
        "searchTitlesCore": len(core),
        "withUS": len(bls),
        "withCA": len(canada),
        "withGB": len(uk),
        "withExposure": len(exposure),
        "withWEF": len(wef_by_occ),
        "tasks": sum(len(tasks_by_occ[c]) for c in INCLUDED),
    },
    "sources": sources,
    "elements": {e: ELEMENT_NAMES.get(e, e) for e in ELEMENT_IDS},
    "gwas": GWA_NAMES,
    "jobZones": {str(k): v for k, v in JOB_ZONE_NAMES.items()},
    "socMajor": SOC_MAJOR_NAMES,
    "ukGroups": uk_group,
    "nationalAverages": {"CA": ca_all, "GB": uk_all},
    "growthLabels": {v: k for k, v in GROWTH_CODES.items()},
    "flmcLabels": {v: k for k, v in FLMC_CODES.items()},
    "ilo": {
        "labels": {v: k for k, v in ILO_CODE.items()},
        "tablePages": sorted({v["page"] for v in ilo.values()}),
        "printedPageOffset": -3,
        "rulesTable": {"table": "Table 5", "printedPage": 38},
    },
    "wef": wef,
    "unmappedWefRoles": unmapped_roles,
}
write_json(PUBLIC_DATA / "meta.json", meta)

# Coverage table for documentation
coverage_rows = []
for code in INCLUDED:
    coverage_rows.append([
        code, OCC_TITLE[code], len(tasks_by_occ[code]), "y" if code in skills_ess else "n",
        exposure[code]["gradient"] if code in exposure else "", bls[code]["growth"] if code in bls else "",
        len(canada[code]["candidates"]) if code in canada else 0, uk[code]["group"] if code in uk else "",
        "|".join(sorted({r["role"] for r in wef_by_occ.get(code, [])})),
    ])
write_csv(DERIVED / "coverage_by_occupation.csv",
          ["onet_soc", "title", "task_statements", "skill_ratings", "ilo_exposure", "us_bls_growth", "ca_noc2021_candidates", "uk_soc2020_group", "wef_roles"],
          coverage_rows)

outputs = sorted(p for p in PUBLIC_DATA.rglob("*.json"))
manifest = {
    "version": DATASET["version"],
    "builtFrom": DATASET["builtFrom"],
    "counts": meta["counts"],
    "checks": CHECKS,
    "unmappedWefRoles": unmapped_roles,
    "excludedOccupations": [[c, OCC_TITLE[c]] for c in EXCLUDED],
    "outputs": {
        "files": len(outputs),
        "bytes": sum(p.stat().st_size for p in outputs),
        "sha256": {str(p.relative_to(PUBLIC_DATA)): sha256(p) for p in outputs if p.parent == PUBLIC_DATA},
    },
}
write_json(PROVENANCE / "build-manifest.json", manifest, pretty=True)

failed = [c for c in CHECKS if not c["ok"]]
print(f"\n{len(CHECKS) - len(failed)}/{len(CHECKS)} checks passed; {len(outputs)} files, {manifest['outputs']['bytes'] / 1e6:.1f} MB")
if failed:
    sys.exit(1)

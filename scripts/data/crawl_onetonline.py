"""Polite crawl of O*NET OnLine occupation summary pages to collect the
BLS 2025-2035 employment projection fields that O*NET OnLine republishes
(CC BY 4.0; underlying BLS data is public domain).

Only these fields are kept: employment (base year), projected growth
category text, projected job openings, and the source sentence.
robots.txt allows /link/summary/. One request every ~1.3 s.

Usage (from the repository root):
    .venv/bin/python -I scripts/data/crawl_onetonline.py \
        data/raw/onet/db_31_1_csv/occupation_data.csv data/raw/onetonline/projections.json

Already-collected occupations are skipped, so an interrupted run can resume.
"""
import csv, html, json, re, sys, time, urllib.request

onet_csv, out_path = sys.argv[1], sys.argv[2]
codes = []
with open(onet_csv, newline="") as f:
    for row in csv.DictReader(f):
        codes.append(row["O*NET-SOC Code"])

try:
    done = json.load(open(out_path))
except Exception:
    done = {}

UA = "open-data-research-script/1.0 (non-commercial research; low request rate)"

def text_of(raw):
    raw = re.sub(r"<script.*?</script>|<style.*?</style>", "", raw, flags=re.S)
    txt = re.sub(r"<[^>]+>", " ", raw)
    return html.unescape(re.sub(r"\s+", " ", txt))

for i, code in enumerate(codes):
    if code in done:
        continue
    url = f"https://www.onetonline.org/link/summary/{code}"
    rec = {"url": url}
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=40) as r:
            raw = r.read().decode("utf-8", "ignore")
        txt = text_of(raw)
        m = re.search(r"Employment \((\d{4})\) ([\d,]+) employees", txt)
        if m:
            rec["employment_year"] = int(m.group(1))
            rec["employment"] = int(m.group(2).replace(",", ""))
        m = re.search(r"Projected growth \((\d{4})-(\d{4})\) (.+?) Projected job openings", txt)
        if m:
            rec["proj_period"] = f"{m.group(1)}-{m.group(2)}"
            rec["proj_growth"] = m.group(3).strip()
        m = re.search(r"Projected job openings \((\d{4})-(\d{4})\) ([\d,]+)", txt)
        if m:
            rec["proj_openings"] = int(m.group(3).replace(",", ""))
        m = re.search(r"Bright Outlook", raw)
        rec["bright_outlook_on_page"] = bool(m)
        m = re.search(r"(Source: Bureau of Labor Statistics [^.]+\.)", txt)
        if m:
            rec["source_sentence"] = m.group(1)
        rec["status"] = "ok"
    except Exception as e:  # keep going; record the failure
        rec["status"] = f"error: {e}"
    done[code] = rec
    if i % 20 == 0:
        json.dump(done, open(out_path, "w"), indent=1)
        print(i, code, rec.get("proj_growth"), flush=True)
    time.sleep(1.3)

json.dump(done, open(out_path, "w"), indent=1)
print("finished", len(done))

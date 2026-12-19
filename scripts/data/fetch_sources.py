"""Download every source file listed in data/provenance/sources.json into
data/raw/, and record each file's size and SHA-256 in
data/provenance/sources.lock.json.

Usage (from the repository root; downloaded files are untrusted, so run
Python in isolated mode):

    .venv/bin/python -I scripts/data/fetch_sources.py            download, then lock
    .venv/bin/python -I scripts/data/fetch_sources.py --verify   check files against the lock
    .venv/bin/python -I scripts/data/fetch_sources.py --lock     record files already present

The BLS projections are collected separately by crawl_onetonline.py.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import time
import urllib.request
import zipfile
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
SOURCES = ROOT / "data" / "provenance" / "sources.json"
LOCK = ROOT / "data" / "provenance" / "sources.lock.json"
# A generic client name: no personal or project-owner details in requests.
UA = "career2032-data-fetch/1.0"
# Files collected by other scripts rather than downloaded here. They are
# committed to the repository and recorded in the lock with their checksums.
COLLECTED = [
    ("bls_ep", "onetonline/projections.json", "https://www.onetonline.org/link/summary/{O*NET-SOC code}",
     "scripts/data/crawl_onetonline.py"),
]


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def download(url: str, dest: Path, attempts: int = 3) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    for attempt in range(1, attempts + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=120) as r, tmp.open("wb") as out:
                while chunk := r.read(1 << 20):
                    out.write(chunk)
            tmp.replace(dest)
            return
        except Exception as err:  # network errors are retried, then reported
            if attempt == attempts:
                tmp.unlink(missing_ok=True)
                raise RuntimeError(f"{url}: {err}") from err
            time.sleep(5 * attempt)


def safe_extract(zip_path: Path, into: Path) -> None:
    """Extract a zip, refusing any member that would land outside `into`."""
    into = into.resolve()
    with zipfile.ZipFile(zip_path) as z:
        for member in z.infolist():
            target = (into / member.filename).resolve()
            if into != target and into not in target.parents:
                raise RuntimeError(f"Unsafe path in {zip_path.name}: {member.filename}")
        z.extractall(into)


def entries() -> list[tuple[str, dict]]:
    registry = json.loads(SOURCES.read_text(encoding="utf-8"))
    return [(s["id"], f) for s in registry["sources"] for f in s.get("files", [])]


def lock(retrieved: str) -> dict:
    previous = {}
    if LOCK.exists():
        previous = {f["path"]: f for f in json.loads(LOCK.read_text(encoding="utf-8")).get("files", [])}
    files = []
    for source_id, f in entries():
        path = RAW / f["path"]
        if not path.exists():
            raise SystemExit(f"Missing {path.relative_to(ROOT)}: run without --lock to download it.")
        digest = sha256(path)
        old = previous.get(f["path"])
        same = old and old.get("sha256") == digest
        files.append({
            "source": source_id,
            "path": f["path"],
            "url": f["url"],
            "bytes": path.stat().st_size,
            "sha256": digest,
            # Keep the original retrieval date while the file is unchanged.
            "retrieved": old["retrieved"] if same else retrieved,
        })
    for source_id, rel, url, script in COLLECTED:
        path = RAW / rel
        if not path.exists():
            raise SystemExit(f"Missing {path.relative_to(ROOT)}: run {script}.")
        digest = sha256(path)
        old = previous.get(rel)
        same = old and old.get("sha256") == digest
        files.append({
            "source": source_id,
            "path": rel,
            "url": url,
            "collectedBy": script,
            "bytes": path.stat().st_size,
            "sha256": digest,
            "retrieved": old["retrieved"] if same else retrieved,
        })
    data = {
        "_comment": "Written by scripts/data/fetch_sources.py. One entry per file under data/raw/: downloaded files, and files collected by the script named in collectedBy.",
        "files": files,
    }
    LOCK.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    return data


def verify() -> int:
    if not LOCK.exists():
        print("No sources.lock.json yet.")
        return 1
    bad = 0
    for f in json.loads(LOCK.read_text(encoding="utf-8"))["files"]:
        path = RAW / f["path"]
        if not path.exists():
            print(f"MISSING  {f['path']}")
            bad += 1
        elif sha256(path) != f["sha256"]:
            print(f"CHANGED  {f['path']}")
            bad += 1
        else:
            print(f"OK       {f['path']}")
    return 1 if bad else 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--verify", action="store_true", help="check files against the lock; download nothing")
    ap.add_argument("--lock", action="store_true", help="record files already in data/raw; download nothing")
    ap.add_argument("--only", help="download only this source id")
    args = ap.parse_args()

    if args.verify:
        return verify()
    today = date.today().isoformat()
    if not args.lock:
        failures = []
        for source_id, f in entries():
            if args.only and source_id != args.only:
                continue
            dest = RAW / f["path"]
            print(f"{source_id}: {f['url']}")
            try:
                download(f["url"], dest)
                if f.get("unzip"):
                    safe_extract(dest, dest.parent)
            except RuntimeError as err:
                failures.append(str(err))
                print(f"  FAILED: {err}", file=sys.stderr)
        if failures:
            print(f"\n{len(failures)} download(s) failed; the lock file was not updated.", file=sys.stderr)
            return 1
    data = lock(today)
    print(f"Locked {len(data['files'])} files in {LOCK.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

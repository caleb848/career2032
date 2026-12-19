"""Shared helpers for the Career2032 data pipeline.

All paths are resolved relative to the repository root so the scripts can be
run from anywhere: python3 scripts/data/build_dataset.py
"""
from __future__ import annotations

import csv
import hashlib
import io
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
CURATED = ROOT / "data" / "curated"
DERIVED = ROOT / "data" / "derived"
PROVENANCE = ROOT / "data" / "provenance"
PUBLIC_DATA = ROOT / "public" / "data"
ONET_DIR = RAW / "onet" / "db_31_1_csv"


def read_csv(path: Path, encodings=("utf-8-sig", "utf-8", "cp1252")) -> list[dict]:
    """Read a CSV into a list of dicts, trying encodings in order."""
    raw = path.read_bytes()
    last_err: Exception | None = None
    for enc in encodings:
        try:
            text = raw.decode(enc)
        except UnicodeDecodeError as err:  # try the next encoding
            last_err = err
            continue
        return list(csv.DictReader(io.StringIO(text)))
    raise RuntimeError(f"Could not decode {path}: {last_err}")


def onet(name: str) -> list[dict]:
    return read_csv(ONET_DIR / f"{name}.csv")


def write_json(path: Path, data, pretty: bool = False) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    if pretty:
        text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    else:
        text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    path.write_text(text, encoding="utf-8")
    return len(text.encode("utf-8"))


def write_csv(path: Path, header: list[str], rows: list[list]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(header)
        w.writerows(rows)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def num(value: str | None) -> float | None:
    if value is None:
        return None
    value = value.strip().replace(",", "")
    if value in ("", "N/A", "N/D", "n/a"):
        return None
    try:
        return float(value)
    except ValueError:
        return None


_SLUG_RE = re.compile(r"[^a-z0-9]+")


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    return _SLUG_RE.sub("-", text.lower()).strip("-")


def sentence_case(text: str) -> str:
    """'CORPORATE MANAGERS AND DIRECTORS' -> 'Corporate managers and directors'."""
    text = text.strip()
    if not text:
        return text
    lowered = text.lower()
    return lowered[0].upper() + lowered[1:]


# Normalisation used for search keys. The client applies the same rules
# (src/engine/normalize.ts, reading the same JSON file); a unit test checks
# that both produce identical keys for a fixture list.
_RULES = [
    (re.compile(pattern), repl.replace("$1", r"\1"))
    for pattern, repl in json.loads(
        (CURATED / "normalization_rules.json").read_text(encoding="utf-8")
    )["rules"]
]


def normalize_title(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii").lower()
    text = text.replace("&", " and ").replace("+", " plus ")
    text = re.sub(r"[^a-z0-9]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    for pattern, repl in _RULES:
        text = pattern.sub(repl, text)
    return text


def stem_token(token: str) -> str:
    """Light, symmetric plural folding for search keys ('nurses' -> 'nurse').

    Applied identically to index titles and queries (src/engine/normalize.ts),
    so over-folding ('sales' -> 'sale') never prevents a match.
    """
    if len(token) <= 3 or not token.isalpha():
        return token
    if token.endswith("ies") and len(token) > 4:
        return token[:-3] + "y"
    if token.endswith("sses"):
        return token[:-2]
    if token.endswith(("ches", "shes", "xes")):
        return token[:-2]
    if token.endswith("s") and not token.endswith(("ss", "us", "is")):
        return token[:-1]
    return token


def match_key(text: str) -> str:
    """Search key: normalized title with each word plural-folded."""
    return " ".join(stem_token(t) for t in normalize_title(text).split())

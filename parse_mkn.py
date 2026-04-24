#!/usr/bin/env python3
"""
Parse ÚZIS MKN-10-CZ CSV → split output for optimal web delivery.

Strategy:
  - mkn10-core.json      — all chapters except XX (~14 500 codes, ~1.7 MB raw, ~400 KB gzipped)
  - mkn10-external.json  — chapter XX only (~24 000 codes, lazy-loaded)
  - mkn10-meta.json      — chapters + version info only (~3 KB)
"""
import csv, json, gzip
from datetime import date
from pathlib import Path
from collections import Counter

SRC = Path("/mnt/user-data/uploads/Otevrena-data-OIS-12-03-ciselnik-mkn-10-cz.csv")
OUT_DIR = Path("/home/claude/mkn-search/data")
TODAY = date.today().isoformat()
EXTERNAL_CHAPTER = "XX"

def parse_date(s):
    s = (s or "").strip().strip('"')
    if not s: return None
    try: return date.fromisoformat(s)
    except ValueError: return None

def main():
    chapters = {}
    core_rows = []
    ext_rows = []
    total = 0
    filtered_historical = 0

    with SRC.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            total += 1
            kod = row["kod"].strip()
            kod_tecka = row["kod_tecka"].strip()
            nazev = row["nazev"].strip()
            kap_rozsah = row["kod_kapitola_rozsah"].strip()
            kap_cislo = row["kod_kapitola_cislo"].strip().rstrip(".")
            kap_nazev = row["nazev_kapitola"].strip()
            platnost_do = parse_date(row["platnost_do"])

            if platnost_do is not None and platnost_do.isoformat() < TODAY:
                filtered_historical += 1
                continue
            if not kod or not nazev: continue

            if kap_cislo and kap_cislo not in chapters:
                chapters[kap_cislo] = {"code": kap_cislo, "range": kap_rozsah, "name": kap_nazev}

            entry = {"c": kod_tecka or kod, "n": nazev, "ch": kap_cislo}
            (ext_rows if kap_cislo == EXTERNAL_CHAPTER else core_rows).append(entry)

    def dedupe(rows):
        seen = {}
        for r in rows: seen[r["c"]] = r
        return list(seen.values())
    core_rows = dedupe(core_rows); ext_rows = dedupe(ext_rows)
    core_rows.sort(key=lambda r: r["c"]); ext_rows.sort(key=lambda r: r["c"])

    ROMAN_ORDER = ["I","II","III","IV","V","VI","VII","VIII","IX","X",
                   "XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX",
                   "XXI","XXII","XXIII"]
    chapter_list = sorted(chapters.values(),
                          key=lambda c: ROMAN_ORDER.index(c["code"]) if c["code"] in ROMAN_ORDER else 99)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    VERSION = "2025-01-01"
    meta = {
        "version": VERSION,
        "chapters": chapter_list,
        "counts": {"core": len(core_rows), "external": len(ext_rows), "total": len(core_rows)+len(ext_rows)},
        "generatedAt": TODAY,
        "source": "ÚZIS ČR · CC BY 4.0",
        "sourceUrl": "https://www.nzip.cz/data/2479-ciselnik-mkn-10-cz-otevrena-data",
        "citation": "Zvolský M. et al. Číselník MKN-10-CZ. NZIP, 2025.",
    }
    files = [
        ("mkn10-meta.json", meta),
        ("mkn10-core.json", {"version": VERSION, "codes": core_rows}),
        ("mkn10-external.json", {"version": VERSION, "codes": ext_rows}),
    ]
    print(f"✓ Parsed {total} rows. Active core: {len(core_rows)}, External: {len(ext_rows)}, Filtered: {filtered_historical}")
    print(f"{'File':<28}{'Raw':>12}{'Gzipped':>12}")
    print("-" * 52)
    for name, data in files:
        raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        gz = gzip.compress(raw, compresslevel=9)
        (OUT_DIR / name).write_bytes(raw)
        print(f"{name:<28}{len(raw)/1024:>10.1f} KB{len(gz)/1024:>10.1f} KB")

if __name__ == "__main__":
    main()

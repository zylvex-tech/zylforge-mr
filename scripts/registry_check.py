#!/usr/bin/env python3
"""Registry structural-integrity check.

Validates that every data row of the capability registry CSV carries exactly
the 17 declared header fields. Rows with MORE fields than the header are the
known defect class: unquoted commas inside a NOTES/TEST_EVIDENCE-style field
shift every later column (CURRENT_STATUS then parses as garbage). Rows with
FEWER fields are truncated records.

Usage:
    python scripts/registry_check.py            # report only (exit 1 if bad)
    python scripts/registry_check.py --repair   # rewrite the file, fixing rows
                                                # where the overflow is a
                                                # tail-field comma burst

The repair joins every field from the first overflowing index onward back
into QUOTED fields positionally: it assumes the overflow starts at the NOTES
column (the only free-text column that historically carried unquoted commas)
and re-splits from the RIGHT so SOURCE_PATHS/TEST_PATHS/EVIDENCE_PATHS keep
their trailing positions. Every repaired row is printed for review, and a
.git/registry-repair-backup.csv snapshot is written before any rewrite.
"""
from __future__ import annotations

import csv
import shutil
import sys
from pathlib import Path

REGISTRY = Path(__file__).resolve().parent.parent / "docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv"
EXPECTED_FIELDS = 17


def read_rows():
    with REGISTRY.open("r", encoding="utf-8", newline="") as fh:
        rows = list(csv.reader(fh))
    return rows


def report(rows) -> list[tuple[int, int, list[str]]]:
    bad = []
    for i, row in enumerate(rows[1:], start=2):
        if len(row) != EXPECTED_FIELDS:
            bad.append((i, len(row), row))
    return bad


def repair_row(row: list[str]) -> list[str] | None:
    """Repair a malformed row.

    Two known classes (validated against the live registry 2026-10-14):

    * 16 fields — EVIDENCE_PATHS (the trailing column) was omitted entirely.
      Append one empty field; no meaning changes.
    * >17 fields — unquoted commas inside the free-text NOTES column shifted
      every later column right. The TRUE tail (SOURCE_PATHS, TEST_PATHS,
      EVIDENCE_PATHS) is always the LAST 3 fields, so everything from NOTES
      (index 13) to the 4th-from-last is joined back into one quoted NOTES
      field. Validated semantically against SKETCH-014/016/019.
    """
    n = len(row)
    if n == EXPECTED_FIELDS - 1:
        return row + [""]
    if n <= EXPECTED_FIELDS:
        return None
    tail_keep = EXPECTED_FIELDS - 14  # 3 tail columns after NOTES
    split = n - tail_keep             # first index of the true tail
    if split <= 13:
        return None
    notes = ",".join(row[13:split])
    fixed = row[:13] + [notes] + row[split:]
    if len(fixed) != EXPECTED_FIELDS:
        return None
    return fixed


def main() -> int:
    repair = "--repair" in sys.argv
    rows = read_rows()
    header = rows[0]
    if len(header) != EXPECTED_FIELDS:
        print(f"FATAL: header has {len(header)} fields, expected {EXPECTED_FIELDS}")
        return 2
    bad = report(rows)
    long_rows = [b for b in bad if b[1] > EXPECTED_FIELDS]
    short_rows = [b for b in bad if b[1] < EXPECTED_FIELDS]
    print(f"rows checked: {len(rows) - 1}")
    print(f"malformed: {len(bad)} (overlong: {len(long_rows)}, short: {len(short_rows)})")
    if not bad:
        print("REGISTRY STRUCTURE: OK")
        return 0
    for line_no, count, row in bad[:8]:
        print(f"  line {line_no}: {count} fields | {row[0]}")
    if len(bad) > 8:
        print(f"  ... and {len(bad) - 8} more")

    if not repair:
        print("REGISTRY STRUCTURE: NEEDS REPAIR (run with --repair)")
        return 1

    fixable = [b for b in bad if repair_row(b[2])]
    print(f"repairable: {len(fixable)}; unfixable: {len(bad) - len(fixable)}")
    backup = REGISTRY.parents[2] / ".git" / "registry-repair-backup.csv"
    shutil.copyfile(REGISTRY, backup)
    print(f"backup written: {backup}")
    out = [header]
    bad_lines = {b[0]: b for b in bad}
    # enumerate rows[1:] so i matches report()'s file-line numbering exactly
    # (an off-by-one here repaired the row ABOVE each target).
    for i, row in enumerate(rows[1:], start=2):
        if i in bad_lines:
            fixed = repair_row(row)
            if fixed is None:
                print(f"  line {i}: UNFIXABLE, left as-is ({row[0]})")
                out.append(row)
            else:
                print(f"  line {i}: repaired {row[0]} ({len(row)} -> {len(fixed)} fields)")
                out.append(fixed)
        else:
            out.append(row)
    with REGISTRY.open("w", encoding="utf-8", newline="") as fh:
        csv.writer(fh, quoting=csv.QUOTE_MINIMAL).writerows(out)
    # Post-verify with the strict DictReader pass (CURRENT_STATUS must parse).
    with REGISTRY.open("r", encoding="utf-8", newline="") as fh:
        dict_rows = list(csv.DictReader(fh))
    still_bad = [r["ID"] for r in dict_rows if any(v is None for v in r.values())]
    print(f"post-repair DictReader problems: {len(still_bad)} {still_bad[:6]}")
    print("post-repair status tally:")
    from collections import Counter
    for k, v in Counter(r["CURRENT_STATUS"] for r in dict_rows).most_common():
        print(f"  {v:5d}  {k or '(empty)'}")
    return 0 if not still_bad else 1


if __name__ == "__main__":
    raise SystemExit(main())

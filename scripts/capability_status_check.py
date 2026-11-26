#!/usr/bin/env python3
"""Keep capability-registry statuses consistent with their own evidence.

The registry is the artifact leadership reads, so a stale row is worse than a
missing one. On 2026-11-24 two rows were already wrong in the newest work:
`ASM-004` (mate constraint set) and `ASM-010` (interference detection) both said
`NOT_IMPLEMENTED` / `absent` while `MateConstraint`, `add_mate`,
`AssemblyModel::solve` and `brep_overlap.rs` existed with tests.

Neither existing gate can see that: `registry_check.py` validates row *shape*
(17 fields), and `capability_drift_check.py` validates operation-tag parity
across four mirrors. Both are about form, not truth.

Conventions read from the registry itself (see `STATUS_VOCABULARY.md`):

* `absent` / `none` are the vocabulary for "no capability here".
* `TEST_PATHS` and `SOURCE_PATHS` are `;`-separated, and a bare `#anchor`
  continues the previous path (e.g. `mod.rs#a; #b`).
* A trailing `tests` qualifier means "the tests in this path".
* Anchors may be truncated for display, so a test is matched by prefix.

Rules:

1. A `NOT_IMPLEMENTED` row must say `absent`/`none` for implementation, test
   evidence and UI wiring. Claiming no capability while claiming evidence
   contradicts itself.
2. A cited test anchor must resolve to a real test in the cited file (prefix
   match, because the registry truncates long names).
3. Every cited path must exist.

Usage:
    python scripts/capability_status_check.py
"""

from __future__ import annotations

import csv
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
REGISTRY = REPO / "docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv"

ABSENT_STATUSES = {"NOT_IMPLEMENTED", "ABSENT"}
NOTHING = {"", "none", "absent", "n/a", "na", "-"}
ANNOTATION = re.compile(r"\s*\([^)]*\)\s*$")
# Evidence that proves a refusal, not a working capability.
REFUSAL = re.compile(r"refus|unsupported|typed error", re.IGNORECASE)


def clean_path(value: str) -> str:
    path = ANNOTATION.sub("", value).strip().strip("/")
    path = re.sub(r"\s+tests?$", "", path)
    return path.strip()


def entries(field: str):
    """Yield (path, anchor) following the registry's `;` + inherited-path form."""
    current = ""
    for raw in (field or "").split(";"):
        segment = raw.strip()
        if not segment:
            continue
        if "#" in segment:
            path_part, _, anchor = segment.partition("#")
            if path_part.strip():
                current = clean_path(path_part)
            yield current, anchor.strip()
        else:
            candidate = clean_path(segment)
            # A prose fragment ("not one per pointer-move") is not a path.
            if not candidate or " " in candidate:
                continue
            current = candidate
            yield current, ""


def main() -> int:
    if not REGISTRY.is_file():
        print(f"FAIL: registry not found at {REGISTRY.relative_to(REPO)}")
        return 1

    with REGISTRY.open("r", encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle))

    problems: list[str] = []
    checked_paths: dict[str, bool] = {}

    def path_exists(path: str) -> bool:
        # The registry cites modules both with and without a `.rs` suffix
        # (`geometry/session` and `geometry/session.rs` both occur), so accept
        # either spelling, plus a module directory.
        if path not in checked_paths:
            base = REPO / path
            checked_paths[path] = (
                base.exists()
                or base.with_suffix(".rs").exists()
                or (base / "mod.rs").exists()
            )
        return checked_paths[path]

    for row in rows:
        cap_id = (row.get("ID") or "?").strip()
        status = (row.get("CURRENT_STATUS") or "").strip().upper()

        # Rule 1: absence claims must not carry *capability* evidence.
        #
        # Proving that an unsupported format is refused is not a claim that the
        # format works, so refusal evidence is compatible with NOT_IMPLEMENTED.
        # That distinction is encoded here rather than exempted by ID.
        if status in ABSENT_STATUSES:
            evidence = (row.get("TEST_EVIDENCE") or "").strip()
            refusal_evidence = bool(
                REFUSAL.search(evidence)
            )
            for field in ("CURRENT_IMPLEMENTATION", "TEST_EVIDENCE", "UI_WIRING"):
                value = (row.get(field) or "").strip()
                if field == "TEST_EVIDENCE" and refusal_evidence:
                    continue
                if value.lower() not in NOTHING:
                    problems.append(
                        f"{cap_id}: status {status} but {field} says '{value}' — "
                        "an unimplemented capability cannot carry evidence"
                    )

        for field in ("SOURCE_PATHS", "TEST_PATHS"):
            seen_paths: set[str] = set()
            for path, anchor in entries(row.get(field) or ""):
                if not path:
                    continue
                if path not in seen_paths:
                    seen_paths.add(path)
                    # Rule 3: cited paths must exist.
                    if not path_exists(path):
                        problems.append(f"{cap_id}: {field} points at missing {path}")
                        continue

                # Rule 2: cited test anchors must resolve.
                if not anchor or not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", anchor):
                    continue
                if len(anchor) < 6:
                    continue
                target = REPO / path
                if not target.is_file():
                    continue  # directory citation such as "crates/kernel/src/sketch tests"
                text = target.read_text(encoding="utf-8", errors="replace")
                if not re.search(rf"\bfn\s+{re.escape(anchor)}\w*\s*\(", text):
                    problems.append(
                        f"{cap_id}: {field} cites test '{anchor}' which does not "
                        f"exist in {path}"
                    )

    if problems:
        print(f"FAIL: {len(problems)} registry consistency problem(s)")
        for problem in problems:
            print(f"  {problem}")
        print(
            "\nFix the row to match the code, or the code to match the claim. "
            "A status is a fact, not a wish."
        )
        return 1

    print(f"OK: {len(rows)} registry rows are internally consistent")
    return 0


if __name__ == "__main__":
    sys.exit(main())

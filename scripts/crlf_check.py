#!/usr/bin/env python3
"""Reject double-carriage-return (`CR CR LF`) line endings.

`crates/kernel/src/plan/mod.rs` reached the branch tip with 7,362 `CRCRLF`
endings, which rustc reports as *bare CR not allowed in doc-comment* and
*unknown character escape: \\r*. The build failed for 415 errors whose real
cause was one EOL fault, and the repair was a 14,901-line diff.

`core.autocrlf=true` alone does not prevent this (both CRs are content), so the
guard is explicit. Tracked text sources only; generated and vendored trees are
skipped.

Usage:
    python scripts/crlf_check.py
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
BAD = b"\r\r\n"

SUFFIXES = {".rs", ".ts", ".tsx", ".js", ".jsx", ".json", ".toml", ".py", ".md", ".csv"}


def walk() -> list[Path]:
    """Tracked files only.

    `git ls-files` is both fast and the right scope: the guard exists to stop a
    corrupted blob reaching the branch, and that is exactly what git tracks.
    """
    result = subprocess.run(
        ["git", "ls-files", "-z"],
        cwd=REPO,
        capture_output=True,
        check=True,
    )
    files: list[Path] = []
    for raw in result.stdout.split(b"\0"):
        if not raw:
            continue
        path = REPO / raw.decode("utf-8", errors="replace")
        if path.suffix.lower() in SUFFIXES and path.is_file():
            files.append(path)
    return files


def main() -> int:
    offenders: list[tuple[Path, int]] = []
    for path in walk():
        try:
            data = path.read_bytes()
        except OSError as exc:  # unreadable file is a real problem, not a skip
            print(f"FAIL: cannot read {path.relative_to(REPO)}: {exc}")
            return 1
        count = data.count(BAD)
        if count:
            offenders.append((path, count))

    if offenders:
        print("FAIL: double-carriage-return (CR CR LF) line endings found")
        total = 0
        for path, count in offenders:
            total += count
            print(f"  {path.relative_to(REPO)}: {count} lines")
        print(
            f"\n{total} lines. Rewrite the file with LF endings: "
            "`python -c \"import pathlib,sys;p=pathlib.Path(sys.argv[1]);"
            "p.write_bytes(p.read_bytes().replace(b'\\r\\r\\n',b'\\n'))\" <file>`"
        )
        return 1

    print("OK: no CRCRLF line endings")
    return 0


if __name__ == "__main__":
    sys.exit(main())

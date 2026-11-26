#!/usr/bin/env python3
"""Every Rust source file must be reachable from its crate root.

A `.rs` file that no `mod` declaration reaches is **never compiled**. This is
not hypothetical: `crates/kernel/src/plan/assembly/{mod,insert,mate}.rs` were
committed and imported by other code, yet sat dead until `pub mod assembly;` was
declared in `plan/mod.rs` — at which point thirteen errors appeared at once.

`cargo check` cannot catch this, because the orphan is not part of the crate.
This check walks the `mod` graph from each crate root and reports anything left
over.

Usage:
    python scripts/module_coverage_check.py        # exit 1 if an orphan exists
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent

MOD_DECL = re.compile(
    r"^\s*(?:#\[[^\]]*\]\s*)*(?:pub(?:\([^)]*\))?\s+)?mod\s+([a-z_][a-z0-9_]*)\s*;",
    re.MULTILINE,
)
PATH_ATTR = re.compile(r'#\[path\s*=\s*"([^"]+)"\]')

# Directories whose files are roots in their own right (each is a separate
# compilation unit that rustc drives directly).
IMPLICIT_ROOT_GLOBS = ("src/bin/*.rs",)


def crate_dirs() -> list[Path]:
    dirs: list[Path] = []
    for pattern in ("crates/*/Cargo.toml", "apps/*/src-tauri/Cargo.toml"):
        for cargo in REPO.glob(pattern):
            src = cargo.parent / "src"
            if src.is_dir():
                dirs.append(cargo.parent)
    return dirs


def resolve(frm: Path, name: str) -> list[Path]:
    base = frm.parent / name
    return [p for p in (base.with_suffix(".rs"), base / "mod.rs") if p.is_file()]


def reachable(roots: list[Path]) -> set[Path]:
    seen: set[Path] = set()
    queue = list(roots)
    while queue:
        current = queue.pop()
        if current in seen or not current.is_file():
            continue
        seen.add(current)
        text = current.read_text(encoding="utf-8", errors="replace")

        # `#[path = "..."] mod x;` redirects resolution; treat only that target
        # (plus normal resolution of other declarations) as reachable.
        redirected = {
            (current.parent / rel).resolve()
            for rel in PATH_ATTR.findall(text)
        }
        for name in MOD_DECL.findall(text):
            for candidate in resolve(current, name):
                if candidate not in seen:
                    queue.append(candidate)
        for target in redirected:
            if target.is_file() and target not in seen:
                queue.append(target)
    return seen


def main() -> int:
    problems: list[str] = []
    checked = 0

    for crate in crate_dirs():
        src = crate / "src"
        roots = [src / name for name in ("lib.rs", "main.rs") if (src / name).is_file()]
        for pattern in IMPLICIT_ROOT_GLOBS:
            roots.extend(sorted(src.glob(pattern.replace("src/", ""))))
        if not roots:
            problems.append(f"{crate.relative_to(REPO)}: no lib.rs/main.rs under src/")
            continue

        seen = reachable(roots)
        all_rs = {p.resolve() for p in src.rglob("*.rs")}
        orphans = sorted(all_rs - seen)
        checked += len(all_rs)
        for orphan in orphans:
            problems.append(
                f"{orphan.relative_to(REPO)}: not reachable from a crate root "
                f"— no `mod` declaration resolves to it, so it is never compiled"
            )

    if problems:
        print("FAIL: unreachable Rust modules")
        for problem in problems:
            print(f"  {problem}")
        print(
            "\nDeclare each file from its parent module (e.g. `pub mod assembly;`), "
            "or delete it."
        )
        return 1

    print(f"OK: {checked} Rust source files, all reachable from a crate root")
    return 0


if __name__ == "__main__":
    sys.exit(main())

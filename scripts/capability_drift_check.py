#!/usr/bin/env python3
"""Capability registry drift check.

The kernel's operation universe is mirrored in several places that must stay
in sync; history shows they drift silently (e.g. `sweep_helix` was executable
in the worker but absent from the advertised capability list until 2026-11-11,
and the MCP `PLANNED_OPERATION_TAGS` list lagged the kernel by 3 operations).

This script asserts, from source text only (no build required):

1. The kernel `PlannedOperation` enum tags (`crates/kernel/src/plan/mod.rs`)
   equal the daemon gate registry (`crates/daemon/src/main.rs`
   `KNOWN_OPERATION_TAGS`) and the MCP mirror
   (`mcp/zylforge-mcp/src/types.ts` `PLANNED_OPERATION_TAGS`).
2. The OCCT worker's advertised capabilities
   (`crates/kernel/src/geometry/protocol.rs` `supported_capabilities`) equal
   the operations it actually dispatches (`session.rs` `execute()` match arms).

Exit 0 = in sync. Exit 1 = drift detected (with a diff).
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent

PLAN_MOD = REPO / "crates/kernel/src/plan/mod.rs"
DAEMON_MAIN = REPO / "crates/daemon/src/main.rs"
MCP_TYPES = REPO / "mcp/zylforge-mcp/src/types.ts"
PROTOCOL = REPO / "crates/kernel/src/geometry/protocol.rs"
SESSION = REPO / "crates/kernel/src/geometry/session.rs"


def to_snake(name: str) -> str:
    """Rust UpperCamelCase variant name -> serde snake_case tag."""
    out = re.sub(r"(?<=[a-z0-9])([A-Z])", r"_\1", name)
    out = re.sub(r"(?<=[A-Z])([A-Z][a-z])", r"_\1", out)
    return out.lower()


def kernel_planned_operation_tags() -> set[str]:
    """Tags of the `PlannedOperation` enum in plan/mod.rs."""
    text = PLAN_MOD.read_text(encoding="utf-8")
    match = re.search(
        r"pub enum PlannedOperation \{(.*?)\n\}", text, re.DOTALL
    )
    if not match:
        raise SystemExit(f"FAIL: PlannedOperation enum not found in {PLAN_MOD}")
    body = match.group(1)
    # Braced variants (`Name { ... }`) AND unit variants (`Name,`).
    variants = re.findall(r"\n    ([A-Z][A-Za-z0-9]*)(?: \{|,)", body)
    if not variants:
        raise SystemExit(f"FAIL: no PlannedOperation variants parsed in {PLAN_MOD}")
    return {to_snake(v) for v in variants}


def daemon_known_operation_tags() -> set[str]:
    """Tags inside `KNOWN_OPERATION_TAGS` in daemon/main.rs."""
    text = DAEMON_MAIN.read_text(encoding="utf-8")
    match = re.search(
        r"KNOWN_OPERATION_TAGS:\s*\[&str;\s*\d+\]\s*=\s*\[(.*?)\];", text, re.DOTALL
    )
    if not match:
        raise SystemExit(f"FAIL: KNOWN_OPERATION_TAGS not found in {DAEMON_MAIN}")
    return set(re.findall(r'"([a-z0-9_]+)"', match.group(1)))


def mcp_planned_operation_tags() -> set[str]:
    """Tags inside `PLANNED_OPERATION_TAGS` in mcp types.ts."""
    text = MCP_TYPES.read_text(encoding="utf-8")
    match = re.search(
        r"PLANNED_OPERATION_TAGS[^=]*=\s*\[(.*?)\]\s*as const", text, re.DOTALL
    )
    if not match:
        raise SystemExit(f"FAIL: PLANNED_OPERATION_TAGS not found in {MCP_TYPES}")
    return set(re.findall(r'"([a-z0-9_]+)"', match.group(1)))


def worker_advertised_capabilities() -> set[str]:
    """Tags listed in `supported_capabilities()` in protocol.rs (via CAP_ consts)."""
    text = PROTOCOL.read_text(encoding="utf-8")
    consts: dict[str, str] = {}
    for const, value in re.findall(r'pub const (CAP_[A-Z0-9_]+): &str = "([a-z0-9_]+)";', text):
        consts[const] = value
    match = re.search(r"pub fn supported_capabilities\(\) -> Vec<String> \{\s*vec!\[(.*?)\]", text, re.DOTALL)
    if not match:
        raise SystemExit(f"FAIL: supported_capabilities() not found in {PROTOCOL}")
    entries = re.findall(r"(CAP_[A-Z0-9_]+)\.to_string\(\)", match.group(1))
    missing_consts = [e for e in entries if e not in consts]
    if missing_consts:
        raise SystemExit(f"FAIL: unknown CAP_ consts referenced: {missing_consts}")
    return {consts[e] for e in entries}


def worker_executed_operations() -> set[str]:
    """Top-level match arms of `execute()` in session.rs.

    Nested matches inside a single arm (e.g. the `convert` format switch) are
    indented deeper and must not be counted as operations.
    """
    text = SESSION.read_text(encoding="utf-8")
    match = re.search(r"fn execute\(&mut self, req: &Request\).*?match req\.op\.as_str\(\) \{(.*?)\n    \}", text, re.DOTALL)
    if not match:
        raise SystemExit(f"FAIL: execute() match not found in {SESSION}")
    return set(re.findall(r'\n            "([a-z0-9_]+)"\s*=>', match.group(1)))


def diff(label: str, left: set[str], right: set[str]) -> list[str]:
    problems: list[str] = []
    only_left = sorted(left - right)
    only_right = sorted(right - left)
    if only_left:
        problems.append(f"  {label}: in {label.split(' != ')[0]} only (missing from the right side): {only_left}")
    if only_right:
        problems.append(f"  {label}: on the right side only: {only_right}")
    return problems


def main() -> int:
    problems: list[str] = []

    kernel = kernel_planned_operation_tags()
    daemon = daemon_known_operation_tags()
    mcp = mcp_planned_operation_tags()

    print(f"kernel PlannedOperation tags : {len(kernel)}")
    print(f"daemon KNOWN_OPERATION_TAGS  : {len(daemon)}")
    print(f"MCP PLANNED_OPERATION_TAGS   : {len(mcp)}")

    problems += diff(f"kernel({len(kernel)}) != daemon({len(daemon)})", kernel, daemon)
    problems += diff(f"kernel({len(kernel)}) != mcp({len(mcp)})", kernel, mcp)

    advertised = worker_advertised_capabilities()
    executed = worker_executed_operations()
    print(f"worker advertised caps       : {len(advertised)}")
    print(f"worker executed ops          : {len(executed)}")

    problems += diff(
        f"advertised({len(advertised)}) != executed({len(executed)})", advertised, executed
    )

    if problems:
        print("DRIFT DETECTED:")
        for problem in problems:
            print(problem)
        return 1

    print("OK: kernel, daemon, and MCP operation registries are in sync;")
    print("    worker advertisement matches worker dispatch.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

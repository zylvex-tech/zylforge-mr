# Phase Gates — Validation Evidence

**No phase advances without gate evidence committed to this directory.**

Each gate document records the criteria, the concrete evidence (test output, videos, measurements), and the pass/fail result. Evidence must be reproducible, not asserted.

## Gate index

| Gate | Criteria | Status |
|---|---|---|
| [Phase 1: Real geometry kernel](PHASE1_GEOMETRY_GATE.md) | `cargo test -p zylforge-kernel geometry` passes with real OCCT; desktop app shows exact volumes | **PASSED** (evidence committed; current kernel suite: Rust 300+ / 0 at `dd02300`) |
| Phase 2: Real AI parsing | Video of NL → JSON with real constraints, confidence scores | Planned |
| Phase 3: Manufacturing match | Video of Lagos CNC match + NGN cost estimate | Planned |
| Phase 4: Cross-platform sync | Video editing same project desktop + web simultaneously | Planned |
| Phase 5: User traction | 100+ active users, 10+ manufacturers, NPS > 40 | Planned |

> Note: this public 5-phase gate scheme tracks product-generation milestones.
> Released engineering verticals (evaluation workspace, decision & release
> authority, typed quantities) are recorded by commit in the capability matrix
> and the repository release history — those internal phase numbers are not the
> same as the public milestones above.

## Rules

- Evidence = command output, screenshots/videos, recorded measurements. No "trust me".
- A gate that fails does not silently progress; it produces a `docs/blockers.md` entry and a fallback proposal.
- Every committed artifact must state how it was produced (tool, version, machine, date).

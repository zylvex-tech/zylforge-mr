# STATUS_VOCABULARY

Canonical reference for every capability status string used in ZylForge marketing, product pages, internal dashboards, and commissioning reports. No capability may be described without a status that maps back to this document.

---

## Public Product States

These strings appear on the website and in user-facing materials.

| Status | Definition | Evidence Required | Example |
|--------|-----------|-------------------|---------|
| **AVAILABLE** | Feature ships today. User can trigger it and get a result. | Live demo capture, passing commissioning test, user can reproduce. | "STEP file import" — D02 passes, real capture exists. |
| **BETA** | Feature works but is not yet hardened for production edge cases. | Partial commissioning tests pass, known gaps documented, user can trigger with caveats. | "Multi-view renderer" — D03 partially passes, known viewport quirks. |
| **ROADMAP** | Feature is planned and has a named owner or sprint, but no working code yet. | Design doc or issue linked, timeline stated. | "PCB trace export" — design phase, no implementation. |
| **CONCEPT** | Feature has been discussed in principle but has no formal plan, owner, or timeline. | Mentioned in roadmap/brainstorm notes only. | "AI-driven generative design" — ideation stage. |

---

## Internal Evidence States

These strings appear in commissioning tables, STATUS.md, and internal reports. They map to public states via the matrix below.

| Status | Definition | Evidence Required |
|--------|-----------|-------------------|
| **IMPLEMENTED** | Code exists and compiles. No runtime verification yet. | Cargo check passes, file exists in source tree. |
| **TESTED** | Automated tests pass in CI or locally. No live manual test. | Test output captured, green pass confirmed. |
| **VERIFIED** | Tested + manually confirmed in a live environment (editor, runtime, browser). | Screenshot, capture, or log evidence attached. |
| **PRODUCTION-READY** | Verified + hardened (error handling, edge cases, documentation). | Full commissioning suite passes, docs written, no known regressions. |
| **LIVE** | Deployed to production and serving real users or real workloads. | Production deployment confirmed, monitoring active. |

---

## Mapping Rules: Internal → Public

| Internal State | Public State |
|----------------|--------------|
| LIVE | AVAILABLE |
| PRODUCTION-READY | AVAILABLE |
| VERIFIED | BETA |
| TESTED | ROADMAP |
| IMPLEMENTED | CONCEPT |
| Not created / Not applicable | Not displayed (omit from UI) |

---

## NOT YET VERIFIED Mandate

**Any capability without at least VERIFIED status must NOT be displayed as AVAILABLE or BETA on the website.**

If a capability has only TESTED or IMPLEMENTED status internally, the public display must be:
- Omitted entirely, OR
- Labeled as ROADMAP or CONCEPT with a note that it is in development

The following rules apply:
1. No placeholder or screenshot may carry the label "REAL PRODUCT" unless the commissioning test for that journey has passed with a live capture.
2. Homepage "Real Product Proof" sections must reflect only VERIFIED+ capabilities.
3. Media in `docs/media/` is governed by capture-log and must not be presented as live product evidence until the corresponding commissioning test passes.

---

## Status Audit Trail

Every status change must be recorded in the relevant commissioning report or STATUS.md with:
- Date of change
- Previous status
- New status
- Evidence (test output, capture path, commit hash)
- Approver (for PRODUCTION-READY and LIVE transitions)

---

## Quick Reference

| Public | Internal (min) | Commissioning Gate |
|--------|----------------|--------------------|
| AVAILABLE | PRODUCTION-READY | Full suite PASS + live capture |
| BETA | VERIFIED | Manual test PASS + partial suite |
| ROADMAP | TESTED | Unit/integration test PASS |
| CONCEPT | IMPLEMENTED | Code compiles, no runtime proof |

---

*This vocabulary is authoritative. All marketing copy, product pages, and internal dashboards must use these strings exactly. No invented statuses are permitted.*

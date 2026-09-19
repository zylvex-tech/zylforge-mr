# Status Vocabulary — ZylForge

> Standardized internal and public capability state names. Governs all status claims.

**Status:** GOVERNING
**Companion:** `ZYLCODE_CAPABILITY_MODEL.md` (capability registry), `PUBLIC_CLAIM_MATRIX.yaml`

---

## 1. Internal Status Vocabulary (engineering use)

Tracks implementation maturity through the development lifecycle.

| Status | Definition |
|---|---|
| **IMPLEMENTED** | Code exists and compiles. No further claim warranted. |
| **WIRED** | Connected to IPC/UI surface. Not tested end-to-end. |
| **TESTED** | Has automated tests that pass in CI. |
| **VALIDATED** | Tested with real data or real operations (not synthetic). |
| **RUNTIME-EVIDENCED** | Observed working in the actual application environment. |
| **PRODUCTION-READY** | Runtime-evidenced with no known blocking issues. |

---

## 2. Public Status Vocabulary (customer-facing)

Used in product pages, documentation, and customer communications. Never exposes internal states.

| Status | Definition |
|---|---|
| **AVAILABLE** | Working and verified. Users can access it now. |
| **BETA** | Working but may have limitations. Users can try it. |
| **ROADMAP** | Planned and scheduled. Not yet available. |
| **CONCEPT** | Being explored. No commitment to timeline. |

---

## 3. Mapping Table — Internal → Public

| Internal | Public | Conditions |
|---|---|---|
| IMPLEMENTED | *not visible* | Internal only. No public claim permitted. |
| WIRED | *not visible* | Internal only. No public claim permitted. |
| TESTED | **BETA** | Requires user-accessible surface (entry point exists). |
| VALIDATED | **AVAILABLE** | Requires user-accessible surface. |
| RUNTIME-EVIDENCED | **AVAILABLE** | — |
| PRODUCTION-READY | **AVAILABLE** | — |

If a capability has no user-accessible surface (e.g. only reachable internally), it has no public status regardless of internal maturity.

---

## 4. Mapping to Capability Model Rungs (R0–R5)

The `ZYLCODE_CAPABILITY_MODEL.md` rung system and this vocabulary are **independent axes** that reinforce each other.

| Rung | Proof Level | Internal Status Ceiling |
|---|---|---|
| R0 | CLAIMED | IMPLEMENTED |
| R1 | OBSERVED | WIRED |
| R2 | EXECUTED | TESTED |
| R3 | VERIFIED | VALIDATED |
| R4 | REPRODUCIBLE | RUNTIME-EVIDENCED |
| R5 | COMMISSIONED | PRODUCTION-READY |

A capability cannot claim a public status higher than what its rung permits. R3 is the minimum for any public claim.

**GREEN rule (from Capability Model §4.2):** GREEN requires R3+. This means VALIDATED (minimum) before any public-facing status other than CONCEPT.

---

## 5. Rules

1. **Never expose internal vocabulary to customers.** Use only AVAILABLE/BETA/ROADMAP/CONCEPT externally.
2. **PUBLIC status requires evidence.** Test results, runtime captures, or validated operations — not assertions.
3. **BETA requires at least TESTED** + a user-accessible surface (entry point a user or agent can reach).
4. **AVAILABLE requires at least VALIDATED** + a user-accessible surface.
5. **ROADMAP requires an approved plan** — not just an idea. Must have a named owner and scope.
6. **CONCEPT requires documented exploration** — no timeline commitment. Must have written rationale.

---

## 6. Evidence Requirements

| Public Status | Minimum Evidence |
|---|---|
| CONCEPT | Documented exploration with rationale. No proof required. |
| ROADMAP | Approved plan: scope, owner, rough target. No proof required. |
| BETA | Automated tests pass (R2+). User-accessible surface confirmed reachable. |
| VALIDATED | Real data or real operations tested (not synthetic). User-accessible. |
| AVAILABLE | Runtime-evidenced or production-ready. No blocking issues. |

Evidence is attached to the capability registry entry (`evidence` field in `capability-registry.json`), not to this document.

---

## 7. Anti-Patterns

| Pattern | Why it fails |
|---|---|
| Claiming AVAILABLE from TESTED alone | TESTED = R2. AVAILABLE requires R3+ (VALIDATED minimum). |
| Using "IMPLEMENTED" in customer docs | Internal vocabulary. Violates Rule 1. |
| ROADMAP without an owner | A wish list is not a roadmap. Violates Rule 5. |
| BETA without a user-accessible surface | No user can reach it. The status is meaningless. |
| Asserting status by hand without evidence | Hand-asserted status is R0. Violates Rule 2. |

---

*Document version: 1.0 | 2026-09-19*

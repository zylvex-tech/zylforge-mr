# ZylForge — Production Execution Plan

**Grounded in:** `docs/audit/PRODUCTION_COMPLETION_FORENSIC_AUDIT.md` (2026-08-20)
**Governing rule:** IF IT DOES NOT ACTUALLY WORK, IT IS NOT BUILT. Every phase ends with VERIFIED / IMPLEMENTED-UNVERIFIED / BLOCKED separated, backed by real command output and diffs. Verification logic lands in committed tests before behaviour is claimed.

This plan does **not** follow the directive's phase numbers blindly — it is re-sequenced against *what actually exists today*. The engineering core is already LIVE, so the first job is not to build it but to make the **verification gate trustworthy**, then destroy the one real mock, then extend verticals on the shared kernel.

---

## Reality-adjusted sequencing rationale

The master directive assumes prior fabricated completeness. This worktree is honest and its Rust core is real (96/96 tests pass, reconciled). Therefore:

- **We skip "rebuild the engineering core"** — it's LIVE. We instead *harden its verification* (automated E2E of the pick/measure/save/reopen journey it already supports in pieces).
- **The frontend test gate is fixed first** — until `npm test` is trustworthy, no frontend "done" claim can satisfy §28. This is a small, high-leverage, evidence-first fix.
- **Auth is the first true feature build** — it's the only confirmed MOCK, and it blocks every multi-user vertical (education/institution/collaboration).

---

## Phase 1 — Repository & verification stabilization  ← STARTING NOW

**Goal:** a trustworthy `npm test` gate + committed evidence, no product-behaviour changes.

1. **Fix the vitest harness** so the full suite runs green and *means something*:
   - Add `@testing-library/jest-dom` (registers `toBeDisabled`, `toHaveTextContent`, etc.).
   - Add a `vitest` `setupFiles` importing it.
   - Set `pool: 'threads'` (or `forks` with a working config) so the Windows worker-spawn failure can't masquerade as failures — with a comment explaining why.
   - Fix the 2 real test-side defects: complete the `react-router-dom` mock in `ApplicationMenu.test.tsx`; add the missing `topology` field to the `selection.test.ts` payload.
   - **Gate:** `npm test` → all 142 pass, with pasted output + diffs.
2. **Commit the untracked implementation** (60 files) once the gate is green, so the product stops living only in the working tree (directive §27: "no important implementation should exist only in an uncommitted working tree"). *Commit only — no push.*
3. Confirm `cargo test --workspace` still 96/96 after any shared-file touches.

**Exit evidence:** real `npm test` + `cargo test` output, `git status` before/after, diffs for every changed file, "Not yet verified" list.

---

## Phase 2 — Engineering vertical E2E hardening

The pieces are LIVE; the *journey* is not automatically proven. Add a committed E2E (Playwright is already a devDependency) or a Tauri-driven integration test asserting: launch → load sample → mesh renders → click face → inspector shows the kernel's face ID → measure → validate → save → reopen → values identical. Close the audit §8 items 1 & 3.

---

## Phase 3 — Projects / workspaces / real persistence

File save/open is LIVE; there is no project *store*. Add a real local persistence layer (workspace → projects → models/measurements/AI-context) that survives restart. Reuse the existing atomic-write + fingerprint code.

---

## Phase 4 — Real authentication / authorization (destroy the mock)

Replace `AuthenticationContext.tsx` localStorage auth. Desktop-local: OS credential store via a Tauri command; real session token; password hashing if passwords are supported; authorization decided in Rust, not React. Backend-enforced role/capability checks that education/institution will consume.

---

## Phase 5 — AI orchestration completion

Already a real provider abstraction. Remaining: (a) a TLS-enabled transport to unblock HTTPS cloud providers (currently BLOCKED); (b) the tool/action registry (typed schemas + authorization + provenance) so AI can call real engineering services with kernel evidence; (c) verify local Ollama against a live server (audit §8 item 2).

---

## Phases 6–19

Files/images → Voice → Education (on the shared kernel) → Institution (backend-enforced roles) → Collaboration → MCP → XR data model → Manufacturing/DFM → Help content → 6-theme UX per concept mockups → Website from the verified matrix → Security audit → Full E2E → Release candidate (clean clone reproducibility). Each consumes the *one* engineering kernel; no parallel engineering representation is created (per the shared-core directive and the standing architecture-conformance requirement).

---

## Cross-cutting rules (every phase)

- Tests before behaviour claims; real command output + diffs in every checkpoint.
- Count reconciliation on every test run (kernel 96 baseline; frontend 142 baseline).
- Distinguish VERIFIED vs IMPLEMENTED-UNVERIFIED vs BLOCKED explicitly.
- No unauthorized scope expansion; report unrelated failures and stop rather than fixing them.
- Preserve the single shared platform across all experience/role/domain contexts.

# Wave W-5/T4 — System Prompt Overhaul + Machine-Closure Pilot + Offline Licensing — GATE REPORT

**Date:** 2026-11-04
**Scope:** owner directive "complete what is left in the order you listed" (SURF
breadth → T4 pilot → W-5 license) plus the owner-drafted advanced AI system prompt.

---

## 1. AI Engineer charter — owner draft shipped as the LIVE system prompt

The owner's drafted charter is now the actual system prompt, not a document:

- **`systemPrompt.ts`**: the draft verbatim as `SYSTEM_PROMPT_TEMPLATE` with a
  pure `buildSystemPrompt(live, tools)` — every `{{TOKEN}}` filled from REAL
  session state passed by the caller. A placeholder with no live value fills
  with **"unknown (not reported this session)"** — the model can never mistake
  a missing fact for a present one. **11 builder tests** (substitution,
  honest degradation, no-`{{`-leak guarantee, prime-directive ordering).
- **Live injection wired**: `chatStore::setSystemPromptLiveState` registry;
  `ApplicationShell` pushes the real kernel status (`get_kernel_status`) and
  the experience level on every change; the send path composes
  `buildSystemPrompt(live, ENGINEERING_TOOLS)` at request-build time, with
  `docSummary` mapped from the existing project-context cache and §11 (the
  tool catalog) generated from the actual wire tool list.
- **Legacy prompt removed** — the old Socratic string is gone; its tests now
  pin the new charter (identity line, prime directives, no leaked tokens,
  every wire tool named in the catalog). chatStore suite 47/47, tsc 0.
- Session context placeholders not yet fed live (workspace name, selection,
  voice state) degrade to the honest "unknown" string until their feeders are
  wired — the placeholder contract makes every one of them a named TODO, not
  a silent fake.

## 2. SURF breadth — honest reconciliation (no code inflation)

`ZYLFORGE_SURF_RECONCILIATION_2026-11-04.md` maps all planned SURF tools to
current state. Conclusion: most practical surface work is already possible at
measured-solid level (extrude/revolve/loft/sweep/spline-sweep/bspline-tube);
the remaining five tools produce **open faces**, whose honest prerequisite is a
**sheet-body measurement model** — a named measurement slice, not fourteen
toolbar buttons. Registry SURF-001 notes updated to point at the document.

## 3. T4 — As-Built Attestation Gateway pilot (T4-001 → TESTED)

- **Kernel `as_built.rs`**: `AsBuiltEvent` binds gateway key (inside the
  payload — key-swap fails closed), machine id, operator, as-built sha256,
  actual vs claimed volume, signed deviation, pilot verdict band (±2%).
  Degenerate claims verdict `undetermined` — the gateway refuses to judge
  nonsense. **5 kernel tests** (in-band, out-of-band signed-as-evidence,
  volume/verdict tampering, machine pinning, undetermined).
- **Verifier CLI**: `--as-built` (issue: passport + as-built STEP + machine +
  operator + gateway key → signed event.json) and `--as-built-verify <event>`
  (offline, optional `--pin` machine identity). Exit codes 0/11/14.
  **24/24 verifier tests** including the full issue→verify pilot round trip.
- Honest scope: the gateway attests what the MACHINE REPORTED (volume
  deviation only) — not process, material, or inspection.

## 4. W-5 — Offline license documents (LIC-001 → TESTED)

- **Kernel `license.rs`**: `LicenseDocument` binds licensee/edition/features/
  seats/optional expiry under Ed25519 with the issuer key inside the payload.
  Feature-unlock check, expiry check that FAILS CLOSED on malformed
  timestamps (lexicographic compare on the canonical format), pinned
  verification. **5 kernel tests**: THE attack (adding features/seats/
  upgrading edition after signing → Tampered), key swap, expiry, pinning,
  round trip.
- **Issuer CLI**: `mint_license` kernel example — Zylvex-side tooling that
  mints `license.zylforge.json` (features, seats, expiry, persistent or fresh
  issuer key).
- **Verifier CLI**: `--license <file> [--pin <issuer key>] [--now <ISO>]` —
  authentic → exit 0; expired-at-check or tampered → exit 11; malformed → 14.
  **E2E proven**: minted license → `authentic` (exit 0); expired check →
  `authentic (EXPIRED at check time)` → **exit 11**.
- **Named next slice**: app-side startup entitlement gating (reading the
  license and flipping feature flags) — the schema and verification core
  shipped here are its prerequisite.

## 5. Gates

This wave's targeted suites all green this session: systemPrompt 11/11 +
chatStore 47/47 (frontend), fabrication 8/8, as_built 5/5, license 5/5,
verifier 24/24, modelling domain 72/72, PassportPanel 6/6, tsc 0 (desktop).
Pre-existing failures owned by the parallel session's uncommitted STT work
(2 cargo + 2 vitest) remain outside this commit — documented in the W-4c
report. **Full workspace totals in the final gate run below** (the working
tree contains the other agent's in-flight files; only this wave's files are
committed).

## 6. Registry

**354 rows**, DictReader-clean. This wave: T4-001 (As-Built Gateway) TESTED,
LIC-001 (Offline License) TESTED; SURF-001/GOV-020/GOV-021/DIRECT-002 notes
extended with the reconciliation and completion evidence.

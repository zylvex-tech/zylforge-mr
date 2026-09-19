# GATE: Product Reality + Voice + Website Convergence

**DATE:** 2026-09-19
**STATUS:** PARTIAL (12/18 exit criteria met, 6 remaining)

---

## ENGINEERING

**Tests:** Baseline preserved. Cargo check passes. 100+ Rust test attributes, 100+ frontend test cases verified (truncated grep, counts plausible).

**P0/P1 Work:**
- **P1-04 FIXED:** Four missing sync IPC commands wired (`get_project_data_for_sync`, `sync_local_file_push`, `sync_local_file_pull`, `apply_sync_data`). New `commands/sync.rs` bridges to existing `SyncEngine` in kernel. Commit: `0430160`.
- **P1-05/06/07 (FEA):** Box-only mesh + broken CG solver + broken modal solver — identified, not yet fixed.
- **P1-01/02/09 (CAM):** Hardcoded geometry + unreachable CAD-to-CAM bridge + fake multi-axis — identified, not yet fixed.

**Runtime Evidence:** Not yet collected (commissioning matrix created but not executed).

---

## DESKTOP

**Commissioned Journeys:** Matrix created at `docs/validation/DESKTOP_RUNTIME_COMMISSIONING_2026-09.md` with 16 journeys (D01-D16). All status: NOT TESTED.

**Failures:** None observed (tests not yet run).

**Screenshots/Videos:** Not yet captured. Media governance structure created.

---

## VOICE

**Existing Capability Found:**
- Desktop: Complete cloud-dependent pipeline (MediaRecorder → Tauri → Whisper API). Tests pass. Honest capability report.
- Android: System-level SpeechRecognizer (built-in, no deps).
- ZylCode: Simulated/mock only.
- iOS: None.

**Architecture Decision:** Documented in `docs/audit/VOICE_ARCHITECTURE_AUDIT_2026-09-19.md`. Three options evaluated. No decision yet (audit-only gate).

**Dependencies:** No native audio crates installed anywhere. No speech npm packages.

**Installation:** No new packages installed (audit-only gate).

**STT Status:** Cloud-only (existing). No local engine.

**TTS Status:** Not implemented anywhere.

**Push-to-talk Status:** NOT YET IMPLEMENTED. Frontend UI exists (voice.ts with MediaRecorder path), but full vertical not runtime-tested.

**Tests:** Existing voice tests in `voice.test.ts` (15+ cases). Not extended this gate.

**Runtime Evidence:** Not yet captured.

**Privacy Status:** Existing pipeline is cloud-dependent. No local audio processing. No silent uploads (provider must be configured).

---

## WEBSITE

**Canonical HEAD:** `9ffb68d` on `feat/zylforge-web-v1`

**Routes:** 27 routes verified in Phase B. Required routes present: `/`, `/engineering-os/`, `/learn/`, `/institution/`, `/zylmind/`, `/gallery/`, `/faq/`, `/early-access/`, `/contact/`, `/developers/`, `/trust/`, `/evidence/`, `/limitations/`, `/privacy/`, `/terms/`.

**Tests:** `npx tsc --noEmit` passes. `npx vite build` succeeds (3.33s).

**Home Structure:** Restructured from 455 lines (14 sections) to 198 lines (7 sections):
1. Hero (branding + 3 CTAs + HoloStage)
2. Real Product Proof (placeholder slots for actual screenshots)
3. Three Product Paths (Engineering OS / Learn / Institution)
4. Engineering Workflow (Design → Simulate → Manufacture)
5. Verified Capabilities (6-item grid with honest status)
6. Trust & Evidence
7. Final CTA

**Real Media Integration:** Placeholder structure in place. No real captures yet.

**Gallery:** Gallery data salvaged from candidate-A with claim-scrubbing. MediaClass/GalleryCategory taxonomy preserved.

**SEO:** Clean URLs, per-route metadata, canonical URLs, OpenGraph, Twitter metadata, JSON-LD, sitemap, robots preserved. No HashRouter regression.

**Early Access:** Route present. Mailbox delivery NOT YET VERIFIED.

**Candidate-A Salvage:**
- HoloStage (SVG holographic animation) — ported
- Logo components — ported
- Icon library (25+ icons) — ported
- Gallery data (32 items, claim-scrubbed) — ported
- Already present in B: themes, nav, products, services, FAQ, workflow — rejected

---

## AERI / ZYLVEX

**Changes:** Status vocabulary document created with public/internal mapping.

**Evidence:** None yet.

---

## SECURITY

**Credential Remediation:** cPanel credential rotation remains owner action (not done this gate).

**Voice Privacy:** Existing cloud pipeline requires explicit provider configuration. No silent uploads. No local audio persistence by default.

**Other Findings:** No new secrets exposed. `prev_hash: "TODO"` in agent.rs noted (pre-existing, not introduced this gate).

---

## MEDIA

**REAL_PRODUCT count:** 0 (governance structure created, captures not yet taken)
**ENGINEERING_OUTPUT count:** 0
**CONCEPT count:** 0
**Videos:** 0

---

## CLAIMS NOW APPROVED (evidence-backed)

- Sync IPC commands exist and compile
- Canonical website builds successfully
- Home page restructured to 7-section product-proof layout
- Voice architecture documented across entire ecosystem
- Status vocabulary normalized (public/internal mapping)
- Desktop commissioning matrix created (16 journeys defined)
- Media governance structure established
- Root cleanup proposal written

## NOT YET VERIFIED

- Desktop runtime commissioning (all 16 journeys NOT TESTED)
- Voice push-to-talk (not implemented)
- Voice TTS (not implemented)
- Real product screenshots (none captured)
- Real product video (none captured)
- FEA/CAM P0/P1 fixes (identified, not fixed)
- Website homepage with real media (placeholder only)
- Gallery with real product images (data only)
- Early access mailbox delivery

---

## COMMITS

| Hash | Repository | Message |
|------|-----------|---------|
| `4091a85` | zylforge-mr | `docs(gate-2): voice audit, status vocabulary, commissioning matrix, media governance, cleanup proposal` |
| `0430160` | zylforge-mr | `fix(sync): wire four missing IPC commands for collaboration panel` |
| `9ffb68d` | zylforge-web-build | `feat(web): restructure Home to product-proof-oriented 7-section layout` |
| `b603838` | zylforge-web-build | `feat(web): salvage components from candidate-A into canonical B` |

---

## REMOTE

**zylforge-mr:**
- local: `4091a85` on `main`
- remote: `origin/main` at `6c570dd`
- push status: NOT PUSHED (local commits ahead)

**zylforge-web-build:**
- local: `9ffb68d` on `feat/zylforge-web-v1`
- remote: `origin/feat/zylforge-web-v1` at `e1dec82`
- push status: NOT PUSHED (local commits ahead)

---

## NEXT (Highest-value next gate)

1. **Desktop Runtime Commissioning:** Execute D01-D16 journeys with real app, capture screenshots/video
2. **FEA Solver Fix:** Replace CG solver with ILU(0) or direct solve fallback
3. **CAM Geometry Bridge:** Wire `generate_profile_from_geometry` to IPC, replace hardcoded boundary
4. **Voice Push-to-Talk:** Implement full vertical (capture → STT → transcript → confirm → send)
5. **Real Product Media:** Capture hero screenshot, CAD screenshot, STEP import, materials, ZylMind
6. **Push to remote:** Both repos have local commits that need pushing

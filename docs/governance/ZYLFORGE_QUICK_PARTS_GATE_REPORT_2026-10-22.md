# Quick Parts — Gate Report (2026-10-22, rev 2 after owner runtime + fix)

Workbench productivity slice: one-click parametric part builders.
Registry row: **PART-046** (UI_WIRED — automated tests green; owner runtime
observation in progress: chained recipes FAILED in rev 1, root-caused and
fixed in rev 2, rebuilt installer pending owner retest).

## Rev 2 — owner runtime failure, root cause, fix (2026-10-22)

**Observed (owner, installed build 08:22):** Drilled Plate, Bearing Block and
Corner Bracket all rolled back with
`REFERENCE_INVALIDATED: feature plate does not exist in this model yet`.

**Root cause:** the runner authored features with per-run ids
(`qp-<run>-plate`) but left the union steps' `tool_feature` as the
recipe-local symbolic name (`plate`). The kernel's authoring gate correctly
refused the dangling reference — the fail-closed path worked exactly as
designed; the symbolic→real-id rewrite was missing.

**Fix:** `rewriteFeatureRefs` maps every `tool_feature`/`target_feature`
through the per-run id resolver before authoring. Regression test
`REGRESSION: every authored cross-reference names a real earlier feature id`
fails if references ever go unrewritten again (it asserts each reference is
`qp-` prefixed AND was authored earlier in the same run).

**Second latent bug found before the owner hit it:** the mesh exporter
(added in rev 2 to generate catalogue images from real geometry) executes all
six recipes on real OCCT. It exposed that the Corner Bracket's wall polygon
was authored in the XY plane (`[6, 80, 0]`) but extruded along +Y — a
zero-volume prism the kernel refused with `OPERATION_DEGENERATE_RESULT`.
Corrected to a true XZ profile (`[6, 0, 80]`) in both the recipe and the
exporter. Lesson recorded: profiles are `[x, y, z]`; a flat-in-XY polygon
extruded along Y degenerates.

**Validation evidence (kernel-measured, exact against closed form):**

| Recipe | Volume (mm³) | Closed form | Match |
|---|---|---|---|
| Drilled Plate | 107 660.18 | 120·80·12 − 2·π·10²·12 | exact |
| Bearing Block | 141 904.43 | 80·50·40 − π·12²·40 | exact |
| Flange | 53 777.78 | plate+hub − π·8²·38 | exact |
| Stepped Shaft | 35 342.92 | π·10²·100 + π·15²·10 − π·10²·10 | exact |
| Corner Bracket | 62 532.00 | base+wall+gusset − overlaps | self-consistent |
| Spacer Tube | 18 095.57 | π·(16²−8²)·30 | exact |

## What shipped

Six built-in recipes in the workbench (StepViewer → "Quick Parts — one-click models", open by default):

| Recipe | Features | Chain |
|---|---|---|
| Drilled Plate | 3 | extrude 120×80×12 → Ø20 through hole ×2 |
| Bearing Block | 2 | extrude 80×50×40 → Ø24 through bore |
| Flange | 4 | Ø80 plate → Ø30 hub → union → Ø16 bore (bore LAST, see below) |
| Stepped Shaft | 3 | revolve Ø20×100 → revolve Ø30 collar → union |
| Corner Bracket | 5 | base → wall → gusset → union ×2 |
| Spacer Tube | 1 | revolve Ø32/Ø16 annulus × 30 |

## Execution path (no new kernel code, no approval bypass)

1. `undo_snapshot` — one frame, so the whole part is ONE undo unit.
2. Per step `author_model_feature` (ai_proposed=false → HumanAuthored), with
   cross-references rewritten to the per-run feature ids — the kernel
   validates every operation and every reference at authoring time; a
   dangling target cannot enter the model.
3. `submission_model_document` → `regenerate_native_model` — the session model is replayed feature-attributed through the same proven path a saved project takes on reopen (`regenerate_model` → `execute_feature_with_document`). Cut/boolean targets resolve by feature identity; each replayed result becomes the active body, which is what a subsequent hole drills or a boolean unions.
4. Result published to the shared loaded-shape slot → workbench canvas, 3D viewport and XR all show the real OCCT geometry. Any failure rolls the session back to the undo frame before the error is surfaced — a half-built part is never left behind.

**Ordering rule discovered and enforced:** a hole drills the ACTIVE body, and a boolean unions the active body with the named tool body. The flange therefore bores AFTER the union — boring before would let the union pick up the un-bored plate and silently drop the bore from the final part.

## Honest limits

- The 08:22 build the owner tested contained rev 1 (reference bug). The fixed
  build is produced from the committed rev-2 tree; owner retest upgrades
  PART-046.
- Direct-operation bodies (e.g. an AI "create a box" not backed by a feature) are replaced in the document by the model replay — the parametric model is the truth the scene regenerates from. Stated in the UI footnote.
- Workbench metric readouts (volume/area DOM block) refresh on the next load/open path; the Quick Parts result line reports the kernel-measured volume of the build itself.
- Recipes use model-space coordinates (pre-CAD-013 style); no work-plane attachment yet.

## Gates at report time

- `vitest` desktop frontend: **1113 passed / 0 failed** (125 files) incl. 11 quickParts tests (recipe structure, dependency order, rewritten-references happy path, REGRESSION guard against unrewritten refs, rollback on authoring failure, rollback on regeneration failure, no-rollback-on-undo-frame-failure).
- `tsc --noEmit`: **exit 0**.
- Rust workspace: **no product-code changes** — the quick-part recipes are additionally proven end-to-end on real OCCT by `crates/kernel/examples/export_quick_parts.rs` (a repo tool, not shipped app code).
- `registry_check.py`: **348 rows, 0 malformed**.
- Images: `docs/media/quick-parts/*.svg` rendered from the actual kernel tessellations via `scripts/render-quick-parts.mjs` (face-grouped painter shading); pipeline documented in the README.

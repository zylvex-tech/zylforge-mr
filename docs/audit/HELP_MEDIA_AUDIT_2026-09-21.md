# ZylForge — Help Media Audit (21 September 2026)

## Help Content Architecture

- **18 top-level help component pages** (Tutorials, LearningCenter, UserGuide, etc.)
- **12 topic sub-routes** via HelpArticlePage → MarkdownHelpPanel
- **~100 markdown articles** in `src/docs/help/` loaded at build time via `import.meta.glob`

## MEDIA PLACEHOLDER Inventory

Every instance of "MEDIA PLACEHOLDER" in the help markdown files:

| File | Placeholder Type | Referenced Media |
|------|-----------------|------------------|
| tutorials/first-project.md | SCREENSHOT | first-project-workbench.png |
| tutorials/first-project.md | SCREENSHOT | first-project-box.png |
| tutorials/first-project.md | SCREENSHOT | first-project-measurements.png |
| tutorials/first-project.md | SCREENSHOT | first-project-fillet.png |
| tutorials/first-project.md | SCREENSHOT | first-project-model-tree.png |
| tutorials/first-project.md | SCREENSHOT | first-project-export.png |
| tutorials/first-project.md | SCREENSHOT | first-project-save.png |
| tutorials/first-project.md | SCREENSHOT | first-project-boolean.png |
| tutorials/first-project.md | SCREENSHOT | first-project-command-palette.png |
| tutorials/evaluating-constraints.md | SCREENSHOT | (constraint evaluation UI) |
| concepts/canonical-units.md | DIAGRAM | (unit system diagram) |
| concepts/decision-states.md | DIAGRAM | (decision state flow) |
| concepts/approval-release-authority.md | DIAGRAM | (approval flow) |
| concepts/engineering-decisions.md | SCREENSHOT | (decision workspace) |
| concepts/engineering-constraints.md | DIAGRAM | (constraint flow) |
| concepts/geometry-derived-facts.md | SCREENSHOT | (derived facts UI) |
| concepts/evaluation-workspace.md | SCREENSHOT | (evaluation workspace) |
| concepts/curves.md | SCREENSHOT | (curve display) |
| concepts/solids-surfaces.md | SCREENSHOT | (solids/surfaces) |
| concepts/constraint-evaluation.md | SCREENSHOT | (constraint eval) |
| concepts/validation-basics.md | SCREENSHOT | (validation UI) |
| concepts/manufacturing.md | SCREENSHOT | (manufacturing UI) |
| concepts/decision-verification.md | SCREENSHOT | (verification UI) |
| concepts/derived-mass.md | DIAGRAM | (mass derivation) |
| concepts/material-facts.md | SCREENSHOT | (material facts) |
| concepts/engineering-facts.md | DIAGRAM | (engineering facts) |
| manuals/measurement.md | SCREENSHOT | (measurement panel) |
| manuals/engineering-constraints.md | DIAGRAM | (constraint diagram) |

### Additional Image References (not marked MEDIA PLACEHOLDER)

| File | Referenced Image | Exists? |
|------|-----------------|---------|
| api/automation-apis.md | automation-scripting.png | ❌ NO |
| api/sdk.md | sdk-usage.png | ❌ NO |
| documentation/api.md | api-sdk.png | ❌ NO |
| tutorials/automation.md | automation-script-example.png | ❌ NO |
| tutorials/exporting.md | export-qr-code.png | ❌ NO |
| concepts/geometry-basics.md | geometry-edge-incidence.png | ❌ NO |

## Help Content Categories

| Category | Article Count | Has Media | Media Status |
|----------|--------------|-----------|-------------|
| tutorials | 14 | 3 referenced | ALL PLACEHOLDER |
| user-guide | 14 | 0 | N/A |
| concepts | 17 | 12+ referenced | ALL PLACEHOLDER |
| ai-guide | 8 | 0 | N/A |
| api | 7 | 2 referenced | ALL ABSENT |
| education | 11 | 0 | N/A |
| troubleshooting | 6 | 0 | N/A |
| commands | 6 | 0 | N/A |
| documentation | 8 | 1 referenced | ABSENT |
| manuals | 2 | 2 referenced | ALL PLACEHOLDER |
| report | 3 | 0 | N/A |
| **Total** | **~96** | **~34 references** | **0 EXIST** |

## Help vs Capability Accuracy

| Help Article | Content Claims | Actual Status | Accurate? |
|-------------|---------------|---------------|-----------|
| tutorials/first-project.md | Detailed step-by-step with screenshots | STEP import + viewport works; screenshots absent | PARTIAL |
| tutorials/importing-cad.md | Import STEP files | STEP import is LIVE | ✅ YES |
| tutorials/evaluating-constraints.md | Evaluate constraints | Screen exists, content LIVE | ✅ YES |
| tutorials/ai-assistant.md | AI engineering assistant | AI sidebar works; limited context | PARTIAL |
| tutorials/parametric.md | Parametric engineering | Modelling panel exists | ✅ YES |
| tutorials/geometry-validation.md | Geometry validation | Validation screen exists | ✅ YES |
| tutorials/exporting.md | Export with QR code | Export works; QR code absent | PARTIAL |
| tutorials/plugins.md | Plugin system | Integrations screen exists | PARTIAL |
| user-guide/cad.md | CAD features | CAD workflow partially implemented | PARTIAL |
| user-guide/fea.md | FEA analysis | FEA screen exists; CG solver has failures | PARTIAL |
| user-guide/cam.md | CAM manufacturing | CamScreen exists; ProfileFromGeometry implemented | ✅ YES |
| ai-guide/*.md | AI engineering guide | AI pipeline works; context is route-only | PARTIAL |
| concepts/*.md | Engineering concepts | Text-only; no visual aids | PARTIAL |

## Recommendations

1. **Priority 1:** Capture real screenshots of the engineering workbench, viewport, model tree, and measurement panel. These are the most referenced and most impactful media items.
2. **Priority 2:** Create engineering diagrams for constraint evaluation, decision states, and approval workflow.
3. **Priority 3:** Remove or hide MEDIA PLACEHOLDER lines when no media exists — they expose internal development state to users.
4. **Priority 4:** Consider a canonical media directory structure: `media/REAL_PRODUCT/`, `media/DIAGRAMS/`, `media/CONCEPT/`.

## Remediation — Priority 3 executed (2026-09-23, Phase 1 honesty pass)

All internal media-production notes were **removed from shipped help content**:

| Marker kind | Removed | Files touched |
|---|---|---|
| `## Media Placeholders` sections (incl. the 6 non-existent `.png` bullets) | 83 | 104 |
| Inline `MEDIA PLACEHOLDER — …` blocks | 20 | (subset) |
| `MEDIA: NOT REQUIRED …` editorial notes | 21 | (subset) |

Post-removal verification: `grep -E "MEDIA PLACEHOLDER|Media Placeholder|^MEDIA:|PLACEHOLDER"`
across `apps/desktop/src/docs` = **0 matches**; join spot-checks (measurement, first-project,
menu) clean; no test referenced the markers.

This audit remains the **tracker for the 34 media assets themselves** — generation belongs to
Wave A (external image/video models, see `docs/MEDIA_RECOMMENDATIONS_2026-09-22.md`), captures
to Wave B/C after G2/G8. Removing the markers does not deliver media; it stops shipped help
from exposing internal dev state (the backlog's stated fix option when captures are
unavailable).

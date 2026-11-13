# Media pack — missing files (Prompt C, Step 2)

Every slot is declared in `apps/desktop/src/assets/manifest.ts`; a test
(`manifest.test.ts`) fails if status and disk state disagree, so this list can
never drift from the code. Generated below from the manifest plus the visual
inventory of the owner's source folder
(`C:\Users\MBARIESERVICESLTD\OneDrive\Documents\Downloads\files`, 36 files,
inventoried 2026-11-12).

## 1. Real screenshots — slots exist, no file, NO placeholder by rule

These render an honest "Screenshot pending" panel until a genuine capture of
the running app is committed. Generated art must never stand in for them.

| Exact filename (under `apps/desktop/public/media/shots/`) | Slot | Must show |
|---|---|---|
| `workbench-overview.png` | `shot-workbench-overview` | Engineering workbench with a part loaded |
| `first-project.png` | `shot-first-project` | First Project tutorial: part created from a sketch |
| `sketch-extrude.png` | `shot-sketch-extrude` | Sketch profile extruded into a solid |
| `approval-gate.png` | `shot-approval-gate` | AI tool call waiting at the human approval gate |
| `import-step.png` | `shot-import-step` | STEP import with unit/geometry validation results |
| `validation-panel.png` | `shot-validation-panel` | Geometry validation panel, kernel-witnessed results |
| `diagnostics.png` | `shot-diagnostics` | Diagnostics page: provider + kernel state |
| `occt-modelling.png` | `shot-occt-modelling` | OCCT solid modelling operations on a body |

More shot slots will be declared as help pages are rebuilt (Step 5); each new
slot follows the same `shots/<slug>.png` rule.

## 2. Website slot — apps/web

| Exact filename | Status |
|---|---|
| `apps/web/public/media/web/web-hero.jpg` (16:9) | **missing** — apps/web currently has brand SVGs, `og-image.png` (existing, 1200×630) and a brand film, but no static web-hero |

## 3. Placeholders shipped with the exact final filename (wiring-testable now)

51 neutral graphite-gradient files, 126 KB total, all under
`apps/desktop/public/media/`:

- `sections/<slug>-banner.webp` ×15 (tutorials, learning, user-guide, manuals,
  documentation, concepts, commands, api, ai-guide, troubleshooting, whats-new,
  release-notes, report, shortcuts, diagnostics)
- `brand/about-banner.webp`, `brand/auth-bg.webp`, `brand/hero-welcome.webp`
- `covers/<slug>-cover.webp` ×29 (all tutorial slugs)
- `video/hero-loop.webm` + `video/hero-loop-poster.webp`
- `video/splash-intro.webm` + `video/splash-intro-poster.webp`
- (`icons/.gitkeep`, `shots/.gitkeep`)

## 4. Which of those placeholders the owner's media can actually fill

From the visual inventory (36 source files: 25 jpg, 7 mp4, 2 webm, 2 webp):

**Fills well (Step 4 will place, compressed to webp where budgeted):**
`brand/auth-bg` ← Abstract_dark_architectural_geometry; `brand/about-banner` ←
Solid_object_enclosed_by_lattice; 17 tutorial covers (first-project,
importing-cad, instructor-start, student-start, workspace, admin-start,
automation, parametric, advanced-engineering, ai-assistant, ai-workflows,
inspecting-geometry, threads-and-helical-sweeps, drawing-dxf-export,
format-conversion, sketch-solver-diagnostics, workflow); `video/splash-intro` +
poster (already final-named); `video/hero-loop` + poster (already final-named,
desktop welcome AND website hero); `sections/documentation-banner` ← crop of
Technical_drawings_library; `web/og-image` ← crop of Premium_dark-mode
(apps/web already ships its own og-image.png — compare before replacing).

**No candidate exists — needs generated art (banners/covers only; videos for
these sections are not required by any wired slot):**

- 14 of 15 section banners: tutorials, learning, user-guide, manuals,
  concepts, commands, api, ai-guide, troubleshooting, whats-new,
  release-notes, report, shortcuts, diagnostics
- 12 of 29 covers: ai-model-explanation, evaluating-constraints, exporting,
  geometry-validation, loft, plugins, proof-of-geometry, quick-parts,
  recording-a-decision, sketch-editing-undo, split-body-and-path-pattern,
  validation
- static `web-hero` (the hero-loop video can serve the website hero; a static
  fallback still needs a 16:9 image)

Backup/skipped source files (kept out of the pack): the second
Engineering_bench jpg (near-duplicate with baked "ZYLFORGE" title), the
second Wireframe-forge mp4 (bitrate twin), Ember_spark_forms mp4 (third
logo-form animation), Ember_spark_on_blueprint_grid jpg, ZylForge_machine_hub
jpg (auth-bg alternate), Redraw_logo_as_vector_emblem jpg (off-palette
blue/orange on white).

## 5. Budget guardrail

Shipped media must stay **< 25 MB**. Placeholders today: 126 KB. Real media
placement (Step 4) converts 2K jpgs to webp and strips audio/muxes mp4s down;
`manifest.test.ts` plus the Step 7 size audit enforce the cap.

# Media pack — missing files (Prompt C, Step 2; updated after Step 4)

Every slot is declared in `apps/desktop/src/assets/manifest.ts`; a test
(`manifest.test.ts`) fails if status and disk state disagree, so this list can
never drift from the code.

**Step 4 placed the owner's real media** (see `BRANDING_REPORT.md` for the
conversion log): 17 of 29 tutorial covers, the documentation section banner,
the About banner, the sign-in background, and the real hero-loop and
splash-intro videos with their owner-supplied posters. Total shipped media is
~6.1 MB, inside the < 25 MB budget.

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

## 2. Still-placeholder generated-art slots (wired, awaiting artwork)

All wired and rendering today as neutral graphite gradients with honest alt
text; each needs one generated image (generation prompts live in
`BRANDING_REPORT.md`):

- 14 of 15 section banners: tutorials, learning, user-guide, manuals,
  concepts, commands, api, ai-guide, troubleshooting, whats-new,
  release-notes, report, shortcuts, diagnostics
  (`sections/<slug>-banner.webp`, 1600×480)
- 12 of 29 covers: ai-model-explanation, evaluating-constraints, exporting,
  geometry-validation, loft, plugins, proof-of-geometry, quick-parts,
  recording-a-decision, sketch-editing-undo, split-body-and-path-pattern,
  validation (`covers/<slug>-cover.webp`, 800×450)
- `brand/hero-welcome.webp` (16:9 workspace welcome banner, eager-loaded)

## 3. Website slot — apps/web

| Exact filename | Status |
|---|---|
| `apps/web/public/media/web/web-hero.jpg` (1600×900) | **shipped in Step 4** — a real frame (t=1 s) of the owner's hero-loop.webm; registered in the web media-manifest as an editorial brand frame, not displayed yet |
| `apps/web/public/media/social/og-image.png` | kept as-is (existing, 1200×630); replacing it with the Premium_dark-mode crop is an owner decision — OG/Twitter meta now reference it |

## 4. Videos not required by any wired slot

The remaining owner mp4s (Mechanical parts, Sketch lines extrude, Solid
scanned by cyan line, Spark ignites and forms logo, Wireframe aed4c8ad,
Ember spark forms) have no manifest slot; they stay in the owner's source
folder and are NOT shipped. Near-duplicates and off-palette files
(second Engineering_bench, second Wireframe, Ember spark forms/on-blueprint,
Redraw logo, ZylForge_machine_hub) were excluded on quality/palette grounds.

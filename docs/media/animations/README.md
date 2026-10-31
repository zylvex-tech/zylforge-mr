# ZylForge Animations — Sorted Index

Every animation in this directory is generated from a **real kernel
tessellation** — the OCCT mesh of a Quick Part, projected orthographically,
painter-sorted, Lambert-shaded. No artistic licence: every polygon is a
triangle the kernel produced. Regenerate with
`node scripts/render-showcase.mjs`.

## SMIL turntables (360° azimuth sweeps)

| File | Part | Also appears as |
|---|---|---|
| `turntable-drilled-plate.svg` | Drilled plate (parametric holes) | still: `showcase/aspect-modelling.svg` |
| `turntable-spacer-tube.svg` | Spacer tube (kernel-measured truth) | still: `showcase/aspect-measurement.svg` |
| `turntable-bearing-block.svg` | Bearing block (assembly specimen) | still: `showcase/aspect-assembly.svg` |
| `turntable-flange.svg` | Flange (learning-studio specimen) | still: `showcase/aspect-education.svg` |
| `turntable-stepped-shaft.svg` | Stepped shaft (CAM/manufacturing) | still: `showcase/aspect-manufacturing.svg` |
| `turntable-corner-bracket.svg` | Corner bracket (interoperability) | still: `showcase/aspect-interoperability.svg` |

Pure SVG + SMIL keyframes — no JavaScript, no video codec; renders on
GitHub and in any SVG-capable viewer. Viewers without SMIL show frame 0,
which is a valid still.

## In-app procedural demonstrations (deterministic SVG, not files)

These live in the Learning Studio lessons and animate step-by-step with a
replayable loop; under reduced motion they show the final frame
immediately:

| Demonstration id | Component | Lesson |
|---|---|---|
| `concentric-circles` | `apps/desktop/src/components/education/ConcentricCircleDemo.tsx` | edu-001 Your First Sketch |
| `extrude-basics` | `apps/desktop/src/components/education/ExtrudeDemo.tsx` | edu-002 From Sketch to Solid |
| `boolean-cut` | `apps/desktop/src/components/education/BooleanDemo.tsx` | edu-003 Boolean Operations |
| `revolve-basics` | `apps/desktop/src/components/education/RevolveDemo.tsx` | edu-004 Revolve: Solids of Rotation |

The catalog contract test (`apps/desktop/src/components/education/demos.test.tsx`)
pins that every lesson's demonstration id is implemented.

## Provenance

Meshes: `docs/media/quick-parts/mesh/*.json`, exported from real OCCT
geometry by `cargo run -p zylforge-kernel --example export_quick_parts`.
Every part's volume is closed-form-verified before it reaches a renderer.

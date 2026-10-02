# ZylForge Reference Product — Professional Angle Grinder (Acceptance Journey v1.0)

**Status:** GOVERNING PROPOSAL · 2026-09-29. A long-horizon system acceptance scenario. **Nothing is built in this pass.** Each stage names the registry capabilities it requires; the journey is complete when every stage's acceptance test passes against this one product.

## Reference article

A professional 115/125 mm angle grinder: motor, rotor, shaft, bearings, spiral bevel gearbox, spindle, lock button, guard, side handle, cord/cordless variants, trigger switch, field housing + gear case (ergonomic polymer housings), fasteners, nameplate. Chosen because it exercises nearly every domain: turned+ground steel parts, gears, bearings, polymer housings (freeform), sheet-ish guard, weldment-adjacent accessories, mechanisms, thermal load, and full documentation.

## Stages → required registry capabilities

| # | Stage | Required capabilities (registry IDs) |
|---|---|---|
| 1 | Model motor/rotor/shaft/bearings/gearbox/spindle/guard/handles/fasteners | PART-001..005 (primitives), PART-008..018 (extrude/revolve/sweep/loft/hole/thread/fillet/chamfer), PART-027 (offset), PART-030..032 (booleans), PART-034..035 (patterns), REF-001/002 (planes/axes), CALC-001/005 (shaft/bolt sizing), MAT-007 (material assignment) |
| 2 | Ergonomic housing (freeform/surfacing) | FREEFORM-001..006, SURF-001..014, PART-024/025 (emboss/wrap for grips+logos), PART-026 (thicken) |
| 3 | Assemble everything | ASM-001..007 (insertion, hierarchy, ground, mates, replace), REF-011 (clearance) |
| 4 | Constrain joints (spindle rotates, gears mesh) | MOTION-001..003 (joints, gear relations), ASM-012 (contacts) |
| 5 | Interference check | ASM-010/011 |
| 6 | Exercise the mechanism | MOTION-004..008 (motor driver, kinematic sim, plots) |
| 7 | Assign engineering materials | MAT-001..007 (catalogue, families, derived props, provenance) |
| 8 | Mass & centre of gravity | REF-009/012/013, ASM-013 |
| 9 | Structural/thermal analysis (gear case, windings heat) | CAE-001/002 (+004 as maturity allows), CAE-010..012 |
| 10 | Manufacturing definition (gear cutting, housing moulding, guard blanking) | CAM-001..005 (toolpath/G-code engines), CAM-006..014 (strategies/libraries/simulation), SHEET (guard) or D6-adjacent tooling |
| 11 | Drawings + GD&T | DRAW-001..013 |
| 12 | BOM | ASM-014, DATA-011 |
| 13 | Inspection documentation | QA-001..004 |
| 14 | Exploded assembly | ASM-015 |
| 15 | Assembly/disassembly animation | ANIM-001..006 |
| 16 | Realistic PBR appearances | RENDER-002..003 |
| 17 | Studio photorealistic render | RENDER-004..008 |
| 18 | Technical/service animation | ANIM-005..007 |
| 19 | Education reuse | EDU-002/003 (real exercises from this model), EDU-004 (evidence) |
| 20 | Controlled job pack | DELIVERY-001..005 (package, bundle, certificates, QR), GOV-001..008 |

## Cross-cutting invariants

Every AI-assisted step (variant proposals, material suggestions, CAM assistance) flows through INTENT→PLAN→EVIDENCE→APPROVAL→EXECUTION→MEASUREMENT→RECORDED RESULT (AI-001..007, GOV-001..008). Configurations (CONFIG) deliver the 115/125/150 mm family from one master model (stage 1 variant). No stage claims RUNTIME_VERIFIED until its journey is executed and recorded in `.evidence/`.

## Completion definition

The grinder journey is ACCEPTED when: (a) all 20 stages have passing acceptance tests, (b) the job pack (stage 20) revalidates end-to-end with release certificates, and (c) at least one education lesson (stage 19) is completed by a student with kernel-validated geometry. This — not a tool count — is the production maturity claim.

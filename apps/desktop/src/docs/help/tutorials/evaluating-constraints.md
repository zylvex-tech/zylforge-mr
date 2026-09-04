# Tutorial: Evaluating a Constraint Against a Loaded Part

This tutorial shows the real end-to-end evaluation workflow: load a part, author
a typed constraint, run the kernel evaluation, and read the deterministic
verdict.

## Before you start

- Run the **ZylForge desktop application** (evaluation runs in the kernel).
- A STEP model must be loaded before facts can be derived.

## Step 1 — Load a part

Open **Engineering → Workbench**. The bundled sample loads automatically; you
can also load your own STEP file. The workbench reports the measured solid
(volume, watertightness) from real OCCT geometry.

## Step 2 — Open Constraint Evaluation

Open **Engineering → Constraint Evaluation**. If you arrived without loading a
shape, the workspace will tell you honestly that no shape is loaded — return to
the workbench, load a model, and come back.

## Step 3 — Author a typed constraint

In the **Typed constraints** block:

1. Choose a **quantity** (for example `Mass`).
2. Choose an **operator** (`<`, `<=`, `>`, `>=`, `=`).
3. Enter a numeric **bound** in the quantity's canonical unit — for Mass that is
   grams, so `500` means 500 g.
4. Press **Add constraint**.

The row shows the typed expression the kernel will parse, e.g.
`mass < 500 g`. The renderer does not evaluate — it only composes the typed
constraint.

Add as many constraints as you need. Remove one with its **Remove** button.

## Step 4 — Choose a material (optional)

In **Evaluation source**, pick a material from the kernel catalog (for example
6061-T6 aluminum). Material facts (density, yield strength) and derived mass are
only produced when a resolvable material is selected; with no material those
constraints evaluate to UNKNOWN.

## Step 5 — Run the evaluation

Press **Run evaluation**. The kernel:

1. Derives real facts from the loaded shape (volume, surface area,
   bounding-box dimensions, circular diameter) and the catalog (density, yield
   strength) and the derivation `mass = density × volume`.
2. Normalises every fact and bound to the canonical unit.
3. Compares each constraint deterministically.
4. Returns `SATISFIED`, `VIOLATED`, or `UNKNOWN` per constraint, with evidence.

## Step 6 — Read the verdict

The **Result** block shows an overall state plus each constraint:

- **SATISFIED** — requirement supported by evidence.
- **VIOLATED** — requirement contradicted by evidence.
- **UNKNOWN** — insufficient evidence. **UNKNOWN is not a pass.**

Each row shows a reason and the kernel's evidence (fact value, unit, and source
where present). You can also press **Measure loaded solid** to see the
provenance-bound measurements behind the facts.

## Example

A 6061-T6 part with volume 6000 mm³ has derived mass ≈ 16.2 g. Authoring
`mass < 500 g` and running gives SATISFIED; authoring `mass < 5 g` gives
VIOLATED (16.2 g is not < 5 g); authoring `yield >= 200 MPa` without selecting a
material gives UNKNOWN because no material fact exists.

The same part can be bounded by its measured surface area: author
`surface_area <= 2500 mm2` and the kernel compares the loaded solid's measured
mm² value against the bound (normalising cm²/m² input if you use them) and
returns SATISFIED or VIOLATED deterministically; with no shape loaded it is
UNKNOWN.

## Troubleshooting

| Problem | Fix |
|---|---|
| "No STEP shape is loaded" | Load a model in the Engineering Workbench first |
| Mass/density/yield show UNKNOWN | Select the material the part is made of |
| A typo in the bound | The constraint is not added until the bound is a valid number |

## Related

- [Constraint Evaluation workspace](/help/concepts/evaluation-workspace)
- [Engineering constraints](/help/concepts/engineering-constraints)
- [Derived mass](/help/concepts/derived-mass)
- [First project](/help/tutorials/first-project)

MEDIA PLACEHOLDER — SCREENSHOT:
The Constraint Evaluation workspace immediately after "Run evaluation" for a
loaded part, showing the overall UNKNOWN banner and one SATISFIED / one
VIOLATED / one UNKNOWN constraint row with evidence, plus a material selected in
the Evaluation source block.

MEDIA: NOT REQUIRED for the worked example — text content.

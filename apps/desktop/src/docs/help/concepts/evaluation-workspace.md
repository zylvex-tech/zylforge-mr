# Constraint Evaluation Workspace

The **Constraint Evaluation** workspace (Engineering → Constraint Evaluation in the
application) is the engineer-facing surface for the deterministic typed
constraint engine. It makes the Phase 2/3 kernel capability visible and usable:
you author typed constraints, choose a material, and run a real evaluation
against the loaded geometry.

## What it is

A workspace that connects four things the kernel already does:

```text
Typed constraints (you author them)
        ↓
Real facts (derived from the loaded OCCT shape + material catalog)
        ↓
Deterministic evaluation (kernel)
        ↓
SATISFIED / VIOLATED / UNKNOWN + evidence
```

## Why it exists

Before this workspace the constraint engine existed in the kernel and bridge but
had no engineer-facing surface. This page turns it into a usable workflow so an
engineer can ask *"does my part meet this requirement?"* and read a
deterministic, evidence-backed answer.

## When to use it

- After loading a model in the Engineering Workbench (the evaluation runs
  against the **loaded** OCCT shape).
- When you need to check a dimensional, surface-area, mass, or material limit
  against real geometry (for example `mass < 500 g`, `volume <= 100000 mm3`, or
  `surface_area <= 1000 mm2`).
- When you want to see the evidence and provenance behind a verdict, not just a
  pass/fail.

## Preconditions

1. Run the ZylForge desktop application (the kernel performs the evaluation).
2. Load a STEP model in the Engineering Workbench — with no loaded shape there
   are no real geometry facts, and the workspace says so honestly.

## Steps

1. Open **Engineering → Constraint Evaluation**.
2. Author a constraint: choose a **quantity**, an **operator**, and a numeric
   **bound** in the quantity's canonical unit, then **Add constraint**. The
   renderer composes a typed expression (e.g. `mass < 500 g`) — it never
   evaluates.
3. Optionally choose a **material** from the kernel catalog. With no material,
   density / yield-strength / derived-mass constraints have no fact source and
   evaluate to UNKNOWN.
4. Press **Run evaluation**. The kernel derives facts from the loaded shape and
   catalog and returns the verdict for every constraint.
5. Read the result: an overall state plus per-constraint rows with the reason
   and evidence.

## Outputs

- **Overall** verdict: `SATISFIED`, `VIOLATED`, or `UNKNOWN`.
- **Per constraint**: its state, a human reason, and the kernel evidence
  (including the fact value, unit, and source where produced).
- **Measured geometry** (optional): press **Measure loaded solid** to see the
  provenance-bound `MeasurementResult`s (volume, surface area, bounding
  dimensions, edge lengths, face boundary edges) that are the evidence source.

## Engineering meaning

The workspace does **not** decide for you. It reports what the deterministic
engine concluded from the available evidence:

- `SATISFIED` → the requirement is supported by the evidence.
- `VIOLATED` → the requirement is contradicted by the evidence.
- `UNKNOWN` → there is insufficient evidence (missing fact, incompatible unit,
  unparseable expression, or no loaded shape). **UNKNOWN is not a pass.**

## Constraints and limitations

- The evaluation is only as good as the loaded geometry. No shape → no
  geometry facts → honest error/UNKNOWN.
- Material facts come from the embedded kernel catalog; a material outside it is
  treated as absent.
- Only the quantities the fact feed can produce are evaluable (volume,
  surface area, length/width/height/diameter, mass, density, yield strength).
  Load, feature, and cost constraints remain UNKNOWN in the current release.

## Persisting an authored constraint set (Phase 7)

The project document supports carrying an **authored constraint set** under the
Phase 7 persistence contract: each constraint is stored in its canonical typed
form — quantity, operator, bound, canonical unit, and the kernel-grammar
expression (for example `surface_area <= 1000 mm2`) — together with the material
selection and the source-geometry fingerprint it was evaluated against.

Re-running a persisted set **replays the kernel-grammar expressions**: the
renderer ships exactly what the kernel parses, and the kernel is the sole
authority. A tampered or stale expression therefore yields UNKNOWN or VIOLATED
honestly — never a fabricated pass. UNKNOWN can never be persisted or released
as a pass.

The contract and round-trip are exercised by the project-document layer; a
dedicated in-workspace save/reopen affordance for constraint sets is not yet
wired into the UI.

## Errors and failure states

| Condition | What you see |
|---|---|
| No shape loaded | Honest error telling you to load a model in the workbench first |
| Non-numeric bound | "Enter a valid numeric bound…" — the constraint is not added |
| No constraints | "Add at least one typed constraint…" |
| Missing fact | `UNKNOWN` with the reason (e.g. "Missing engineering fact for Mass") |
| Browser preview | "Kernel not available in this preview" — nothing is simulated |

## Troubleshooting

- **Evaluation says no shape is loaded.** Open the Engineering Workbench, load
  a model (or the bundled sample), then return to Constraint Evaluation.
- **Mass constraint is UNKNOWN.** Select a material — derived mass needs a
  material density plus a volume.
- **Density/yield constraints are UNKNOWN.** Select the matching material.

## Related features

- [Engineering constraints](/help/concepts/engineering-constraints)
- [Typed constraint evaluation](/help/concepts/constraint-evaluation)
- [Canonical units and unit normalisation](/help/concepts/canonical-units)
- [Measurement manual](/help/manuals/measurement)
- [Tutorial: evaluating a constraint](/help/tutorials/evaluating-constraints)

## Terminology

- **Typed constraint** — quantity + operator + numeric bound (canonical unit).
- **EvaluationSet** — the kernel's result for a set of constraints (overall +
  per-constraint verdicts + evidence).
- **Fact source** — where a fact came from (geometry measurement, material
  catalog, or a derived value).

MEDIA PLACEHOLDER — SCREENSHOT:
The Constraint Evaluation workspace showing a part with four authored
constraints (`mass < 500 g`, `volume <= 100000 mm3`, `surface_area <= 1000 mm2`,
`yield >= 200 MPa`) after Run evaluation: one SATISFIED, one VIOLATED, one
UNKNOWN row, each with its reason and evidence, and the measured-geometry
readout (including the surface-area measurement) beside it.

MEDIA: NOT REQUIRED for the error table — text/reference content.

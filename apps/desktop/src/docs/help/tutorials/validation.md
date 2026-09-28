# Validation Tutorial

This tutorial covers geometry validation in ZylForge: the constraint evaluation
engine, engineering facts, measurement verification, and how to fix validation
failures.

## Overview

Validation is the process of checking that a geometry meets a set of engineering
constraints. ZylForge's validation engine runs automatically after every modelling
operation and can also be triggered manually. It produces a validation report that
lists each constraint, whether it passed or failed, and the measured value.

Validation is distinct from inspection. Inspection is about understanding the
geometry; validation is about checking that the geometry meets specific requirements.

The validation engine checks:

- **Watertightness**: Is the boundary closed?
- **Volume bounds**: Is the volume within a specified range?
- **Dimensional bounds**: Are the bounding box dimensions within specified ranges?
- **Topology constraints**: Does the topology match an expected pattern?
- **Custom constraints**: User-defined checks expressed as Python-like expressions.

## Prerequisites

- ZylForge installed and running.
- A project with at least one body (see [Workspace Tutorial](/help/tutorials/workspace)).
- Basic understanding of geometry concepts (see [Inspecting Geometry](/help/tutorials/inspecting-geometry)).

## Constraint Evaluation

The constraint evaluation engine is the core of ZylForge's validation system. It
takes a set of constraints and a geometry, and produces a validation report.

### Built-in Constraints

ZylForge ships with several built-in constraints:

| Constraint         | Description                                      | Type      |
|--------------------|--------------------------------------------------|-----------|
| `watertight`       | Body must be watertight                          | Boolean   |
| `volume_min`       | Volume must be ≥ minimum                         | Numeric   |
| `volume_max`       | Volume must be ≤ maximum                         | Numeric   |
| `bbox_x_min`       | Bounding box X dimension must be ≥ minimum       | Numeric   |
| `bbox_x_max`       | Bounding box X dimension must be ≤ maximum       | Numeric   |
| `bbox_y_min`       | Bounding box Y dimension must be ≥ minimum       | Numeric   |
| `bbox_y_max`       | Bounding box Y dimension must be ≤ maximum       | Numeric   |
| `bbox_z_min`       | Bounding box Z dimension must be ≥ minimum       | Numeric   |
| `bbox_z_max`       | Bounding box Z dimension must be ≤ maximum       | Numeric   |
| `face_count_min`   | Number of faces must be ≥ minimum                | Numeric   |
| `face_count_max`   | Number of faces must be ≤ maximum                | Numeric   |
| `edge_count_min`   | Number of edges must be ≥ minimum                | Numeric   |
| `edge_count_max`   | Number of edges must be ≤ maximum                | Numeric   |

### Running Validation

To run validation:

1. Select the body or feature to validate.
2. Go to **Tools → Validate** or press `Ctrl+Shift+V`.
3. The Validation Panel appears with the results.

The validation panel shows each constraint as a row:

```text
✓ watertight          = true
✓ volume_min (≥1000)  = 125,000 mm³
✓ volume_max (≤200000)= 125,000 mm³
✓ bbox_x_min (≥50)    = 100 mm
✓ bbox_z_max (≤50)    = 25 mm
✗ face_count_max (≤4) = 6 faces  ← FAILED
```

A green checkmark (✓) indicates a pass. A red cross (✗) indicates a failure.

## Engineering Facts

Engineering facts are the raw measurements that the validation engine uses to
evaluate constraints. They are computed by the kernel and stored in the document
body.

The engineering facts for a body include:

```json
{
  "volume_mm3": 125000.0,
  "is_watertight": true,
  "face_count": 6,
  "edge_count": 24,
  "vertex_count": 8,
  "bbox_x_mm": 100.0,
  "bbox_y_mm": 50.0,
  "bbox_z_mm": 25.0,
  "surface_area_mm2": 12500.0,
  "topology_digest": "a1b2c3d4e5f6..."
}
```

These facts are available:

- In the **Modelling Panel** after a modelling operation completes.
- In the **Validation Panel** when you run validation.
- In the **document body** (accessible via IPC).
- In the **release certificate** (included in the signed payload).

## Measurement Verification

Measurement verification is the process of checking that the measured values match
the expected values from the design parameters.

### Automatic Verification

ZylForge automatically verifies basic measurements after every modelling operation:

- **Volume**: Compared against the expected volume from the operation parameters.
- **Watertightness**: Always checked.
- **Face/edge counts**: Compared against the expected counts from the operation.

If the verification fails, the Modelling Panel shows a warning. For example:

```text
⚠ Volume mismatch: expected 125,000 mm³, got 124,999.998 mm³
  (within tolerance: 0.002 mm³ < 1.0 mm³)
```

### Manual Verification

To manually verify measurements:

1. Compute the expected value from the design parameters.
2. Run the measurement tool (**Tools → Measure → [measurement type]**).
3. Compare the measured value against the expected value.
4. Check that the difference is within the acceptable tolerance.

### Tolerance

Tolerance is the acceptable difference between the expected and measured values.
ZylForge uses different tolerances for different measurements:

| Measurement      | Default Tolerance | Rationale                           |
|------------------|-------------------|-------------------------------------|
| Volume           | 1e-3 mm³          | OCCT mass properties accuracy       |
| Surface area     | 1e-2 mm²          | OCCT surface integration accuracy   |
| Edge length      | 1e-6 mm           | OCCT curve parameterisation accuracy|
| Bounding box     | 1e-6 mm           | OCCT vertex position accuracy       |
| Face count       | 0 (exact)         | Topology is discrete                |
| Edge count       | 0 (exact)         | Topology is discrete                |

## Tolerance Checking

ZylForge's validation engine supports explicit tolerance checking. You can specify
a tolerance for any numeric constraint:

```text
volume_min ≥ 1000 mm³ ± 1%
bbox_x_min ≥ 50 mm ± 0.5 mm
```

The tolerance is expressed as either an absolute value (for example, `± 0.5 mm`) or
a percentage (for example, `± 1%`). If the measured value is within tolerance of the
constraint boundary, the constraint passes.

For example, if `volume_min ≥ 1000 mm³` and the measured volume is `999.5 mm³`:

- With no tolerance: FAIL (999.5 < 1000).
- With ±1% tolerance: PASS (999.5 > 1000 × 0.99 = 990).

## Quality Metrics

ZylForge computes several quality metrics for each body:

### Geometry Quality Score

The geometry quality score is a composite metric (0–100) that reflects the overall
quality of the geometry. It considers:

- Watertightness (30 points).
- No degenerate edges (20 points).
- No self-intersecting faces (20 points).
- No tiny faces (15 points).
- Reasonable face/edge counts (15 points).

A score of 100 means the geometry is perfect. A score below 80 indicates issues that
may cause problems with manufacturing or further operations.

### Topology Stability

Topology stability measures how consistent the topology is across model
regenerations. If you replay the feature history multiple times and get the same
topology digest each time, the topology is stable.

Stability is expressed as:

- **Stable**: Same digest across all regenerations.
- **Unstable**: Different digest on some regenerations (indicates a numerical issue).

## Validation Reports

ZylForge can generate validation reports in several formats:

### Console Report

The default format, shown in the Validation Panel:

```text
═══════════════════════════════════════════════
  VALIDATION REPORT — bracket-v2 — 2026-09-06
═══════════════════════════════════════════════

  Body: main (feature #5, extrude_profile)

  ✓ watertight          = true
  ✓ volume_min (≥1000)  = 125,000.000 mm³
  ✓ volume_max (≤200000)= 125,000.000 mm³
  ✓ bbox_x_min (≥50)    = 100.000 mm
  ✓ bbox_z_max (≤50)    = 25.000 mm
  ✓ face_count_min (≥4) = 6 faces
  ✓ face_count_max (≤8) = 6 faces

  RESULT: 7/7 PASSED
═══════════════════════════════════════════════
```

### JSON Report

For programmatic access:

```json
{
  "project": "bracket-v2",
  "date": "2026-09-06T14:30:00Z",
  "body": "main",
  "feature_index": 5,
  "constraints": [
    { "name": "watertight", "expected": true, "actual": true, "passed": true },
    { "name": "volume_min", "expected": "≥1000", "actual": 125000.0, "passed": true }
  ],
  "result": "PASS",
  "passed": 7,
  "total": 7
}
```

### PDF Report

For formal documentation:

1. Go to **Tools → Validate → Generate Report**.
2. Choose **PDF** format.
3. ZylForge generates a PDF with:
   - Project metadata.
   - Geometry screenshot.
   - Constraint table.
   - Signature block.

## Fixing Failures

When a constraint fails, you need to fix the geometry. Here are common failures
and their fixes:

### Volume Too Small

If `volume_min` fails, the geometry is smaller than expected:

1. Check the feature history for errors.
2. Increase the dimensions of the relevant features.
3. Re-run validation.

### Volume Too Large

If `volume_max` fails, the geometry is larger than expected:

1. Check the feature history for errors.
2. Decrease the dimensions of the relevant features.
3. Re-run validation.

### Not Watertight

If `watertight` fails, the boundary has gaps:

1. Run **Tools → Inspect → Free Edges** to find the gaps.
2. Fix the gaps by adjusting feature parameters or re-importing.
3. Re-run validation.

### Face/Edge Count Wrong

If `face_count` or `edge_count` constraints fail:

1. Run **Tools → Inspect → Topology Summary** to see the actual counts.
2. Check if a fillet or chamfer added unexpected faces.
3. Adjust the fillet/chamfer parameters or remove the feature.

## Custom Constraints

You can define custom constraints using a simple expression language:

### Expression Syntax

Custom constraints use the format:

```text
<metric> <operator> <value> [± <tolerance>]
```

Where:

- `<metric>` is an engineering fact name (for example, `volume_mm3`, `face_count`).
- `<operator>` is `=`, `≠`, `<`, `>`, `≤`, `≥`.
- `<value>` is the expected value.
- `<tolerance>` is optional (absolute or percentage).

Examples:

```text
volume_mm3 ≥ 1000
face_count = 6
bbox_x_mm ≥ 50 ± 0.5
surface_area_mm2 ≤ 20000 ± 1%
```

### Adding Custom Constraints

To add custom constraints:

1. Go to **Tools → Validate → Edit Constraints**.
2. Click **Add Constraint**.
3. Enter the expression.
4. Click **Save**.

Custom constraints are composed in-app and persisted as an **authored constraint
set** (`authoredConstraintSet.ts`) — typed quantity + operator + bound plus the
kernel-grammar expression, bound to the source geometry's fingerprint. On re-run
the kernel re-parses every expression, so a stale or tampered expression reports
UNKNOWN / VIOLATED honestly, never a fabricated pass.

## Batch Validation

Batch validation runs the validation engine on all bodies in a document:

1. Go to **Tools → Validate All** or press `Ctrl+Shift+Alt+V`.
2. The Validation Panel shows results for each body.
3. Bodies are listed with their pass/fail status.

This is useful for checking an entire assembly or a family of parts at once.

## CI Integration

Constraint evaluation itself runs in the app (IPC: `constraint_evaluate`,
`measure_constraints`, `gate_evaluate`) — there is no headless constraint-runner
CLI. What CI *can* gate on is a released part: build `zylforge-verify` from source
and verify the certificate against the STEP file:

```bash
cargo build --release -p zylforge-verify
./target/release/zylforge-verify --key release.pub --certificate cert.json --step part.stp
```

Exit codes (stable): `0` authentic · `10` untrusted signer · `11` signature
invalid · `12` wrong STEP file · `13` unsupported version · `14` malformed
certificate or key · `2` usage error. Non-zero means **do not machine**.

See the [CI/CD Pipeline](/help/tutorials/automation) tutorial for integration
examples.

## Related Articles

- [Inspecting Geometry](/help/tutorials/inspecting-geometry)
- [Geometry Validation Deep Dive](/help/tutorials/geometry-validation)
- [Exporting Tutorial](/help/tutorials/exporting)
- [User Guide: Validation](/help/user-guide/validation)
- [Troubleshooting: Validation](/help/troubleshooting/validation)

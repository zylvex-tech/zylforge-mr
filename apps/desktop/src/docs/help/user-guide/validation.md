# Validation

This guide covers validation tools in ZylForge: constraint evaluation, measurements,
engineering facts, and validation reports.

## Overview

Validation checks that geometry meets engineering constraints. ZylForge runs validation
automatically after every modelling operation and can also be triggered manually.

## Running Validation

1. Select the body or feature.
2. Go to **Tools → Validate** or press `Ctrl+Shift+V`.
3. The Validation Panel shows results.

## Built-in Constraints

| Constraint       | Description                              | Type    |
|------------------|------------------------------------------|---------|
| `watertight`     | Body must be watertight                  | Boolean |
| `volume_min`     | Volume ≥ minimum                         | Numeric |
| `volume_max`     | Volume ≤ maximum                         | Numeric |
| `bbox_x_min`     | Bounding box X ≥ minimum                 | Numeric |
| `bbox_x_max`     | Bounding box X ≤ maximum                 | Numeric |
| `bbox_y_min`     | Bounding box Y ≥ minimum                 | Numeric |
| `bbox_y_max`     | Bounding box Y ≤ maximum                 | Numeric |
| `bbox_z_min`     | Bounding box Z ≥ minimum                 | Numeric |
| `bbox_z_max`     | Bounding box Z ≤ maximum                 | Numeric |
| `face_count_min` | Number of faces ≥ minimum                | Numeric |
| `face_count_max` | Number of faces ≤ maximum                | Numeric |

## Engineering Facts

Engineering facts are the raw measurements used for validation:

```json
{
  "volume_mm3": 125000.0,
  "is_watertight": true,
  "face_count": 6,
  "edge_count": 24,
  "bbox_x_mm": 100.0,
  "bbox_y_mm": 50.0,
  "bbox_z_mm": 25.0,
  "surface_area_mm2": 12500.0,
  "topology_digest": "a1b2c3d4..."
}
```

## Custom Constraints

Constraints are authored in-app (Validation workspace) as an **authored
constraint set** (`authoredConstraintSet.ts`) — each entry is a typed
quantity + operator + bound, which the module persists as the exact kernel
expression string bound to the geometry fingerprint:

```json
{
  "id": "…",
  "quantity": "volume",
  "operator": ">=",
  "value": "1000",
  "unit": "mm3",
  "constraint_type": "dimensional",
  "expression": "volume >= 1000 mm3",
  "validated": true
}
```

There is no config-file location for constraints — the kernel re-parses every
expression on each evaluation.

## Validation Reports

### Console

Text output in the Validation Panel:

```text
✓ watertight          = true
✓ volume_min (≥1000)  = 125,000 mm³
RESULT: 2/2 PASSED
```

### JSON

Machine-readable output for programmatic access.

### PDF

Formal documentation with screenshots and signature blocks.

## Batch Validation

Validate all bodies: **Tools → Validate All** or `Ctrl+Shift+Alt+V`.

## CI Integration

Constraint checks run in the app; CI gates on released parts with the real
verifier:

```bash
cargo build --release -p zylforge-verify
./target/release/zylforge-verify --key release.pub --certificate cert.json --step part.stp
```

Exit codes: `0` authentic · `10` untrusted signer · `11` signature invalid ·
`12` wrong STEP file · `13` unsupported version · `14` malformed input ·
`2` usage error. Non-zero means do not machine.

## Tolerance

Numeric constraints support tolerance:

```text
volume_min ≥ 1000 mm³ ± 1%
```

## Common Failures

- **Not watertight**: Find and close gaps with **Tools → Inspect → Free Edges**.
- **Volume too small/large**: Adjust feature dimensions.
- **Face count wrong**: Check for unexpected fillet/chamfer faces.

## Related Articles

- [Geometry](/help/user-guide/geometry)
- [CAD Operations](/help/user-guide/cad)
- [Validation Tutorial](/help/tutorials/validation)
- [Troubleshooting: Validation](/help/troubleshooting/validation)

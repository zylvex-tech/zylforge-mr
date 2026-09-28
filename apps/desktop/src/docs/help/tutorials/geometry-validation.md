# Geometry Validation Deep Dive

This tutorial provides a deep dive into ZylForge's geometry validation system: the
topology checks, measurement verification pipeline, watertightness verification, and
boundary representation integrity checks that ensure every geometry is correct.

## Overview

ZylForge's geometry validation goes beyond simple constraint checking. It performs a
comprehensive analysis of the geometry's topological structure, geometric properties,
and boundary representation integrity. This deep dive explains each check, why it
matters, and how to interpret the results.

The validation system has three layers:

1. **Topology checks**: Verify the connectivity structure (faces, edges, vertices).
2. **Measurement checks**: Verify the geometric properties (volume, area, length).
3. **Integrity checks**: Verify the B-Rep data structure is consistent.

Each layer catches different types of errors. Topology checks catch structural
problems (missing faces, extra edges). Measurement checks catch dimensional errors
(wrong volume, wrong area). Integrity checks catch data corruption (invalid face
normals, inconsistent edge directions).

## Prerequisites

- ZylForge installed and running.
- Familiarity with the workspace and Modelling Panel.
- Understanding of B-Rep concepts (see [Inspecting Geometry](/help/tutorials/inspecting-geometry)).

## Topology Checks

Topology checks verify the connectivity structure of the geometry. They answer:
"Is the structure of faces, edges, and vertices correct?"

### Face-Edge Count Verification

Every face in a B-Rep body is bounded by a set of edges. ZylForge verifies:

- Each face has at least 3 edges (a face cannot be bounded by fewer than 3 edges).
- Each face's edges form a closed loop (the last edge connects back to the first).
- Each edge in the loop has a consistent direction (forward or reversed).

For a simple box, each face has exactly 4 edges (a rectangle). For a filleted box,
some faces have more edges (the fillet arc adds edges).

```text
Face 0: 4 edges ✓ (rectangle)
Face 1: 4 edges ✓ (rectangle)
Face 2: 4 edges ✓ (rectangle)
Face 3: 4 edges ✓ (rectangle)
Face 4: 4 edges ✓ (rectangle)
Face 5: 4 edges ✓ (rectangle)
```

A face with fewer than 3 edges is degenerate and indicates a geometry error.

### Edge Connectivity Verification

Every edge in a valid B-Rep body is shared by exactly two faces (for a manifold body).
ZylForge verifies:

- Each edge appears in exactly 2 face loops.
- No edge appears more than twice (non-manifold).
- No edge appears only once (free edge, indicates a gap).

For a box with 12 unique edges and 6 faces:

```text
Edge 0: shared by Face 0 and Face 1 ✓
Edge 1: shared by Face 0 and Face 2 ✓
...
Edge 11: shared by Face 4 and Face 5 ✓
Total: 12 edges, all shared by exactly 2 faces ✓
```

### Vertex Connectivity Verification

Every vertex in a valid B-Rep body is connected to at least 2 edges. ZylForge
verifies:

- Each vertex is connected to at least 2 edges.
- No vertex is isolated (connected to 0 edges).

### Shell Closure Verification

A shell is a closed collection of faces. ZylForge verifies:

- The body has exactly 1 outer shell.
- The outer shell is closed (every edge is shared by exactly 2 faces in the shell).
- Any inner shells (voids) are also closed.

## Measurement Checks

Measurement checks verify the geometric properties of the body. They answer:
"Are the dimensions correct?"

### Volume Verification

The volume is computed by OCCT's mass properties algorithm, which integrates over
the B-Rep boundary. ZylForge verifies:

- The volume is finite (not NaN or infinity).
- The volume is positive (for a solid body).
- The volume matches the expected value within tolerance.

For a box 100 × 50 × 25 mm:

```text
Expected: 100 × 50 × 25 = 125,000 mm³
Measured: 125,000.000 mm³
Tolerance: ±1.0 mm³
Result: ✓ PASS
```

### Surface Area Verification

The surface area is computed by integrating over all faces. ZylForge verifies:

- The surface area is finite.
- The surface area is positive.
- The surface area matches the expected value within tolerance.

For the same box:

```text
Expected: 2 × (100×50 + 100×25 + 50×25) = 12,500 mm²
Measured: 12,500.000 mm²
Tolerance: ±1.0 mm²
Result: ✓ PASS
```

### Bounding Box Verification

The bounding box is the smallest axis-aligned box that contains the geometry.
ZylForge verifies:

- The bounding box dimensions are finite.
- The bounding box dimensions match the expected values within tolerance.

### Edge Length Verification

For each edge, ZylForge verifies:

- The edge length is finite.
- The edge length is positive (for non-degenerate edges).
- The edge length matches the expected value within tolerance.

## Watertightness Verification

Watertightness is the most important topology check. A body is watertight if its
boundary forms a closed surface with no gaps.

### How Watertightness is Checked

ZylForge checks watertightness by verifying:

1. Every edge is shared by exactly 2 faces (no free edges).
2. Every face loop is closed (the last edge connects back to the first).
3. The shell is closed (all faces form a single connected surface).

If any of these checks fail, the body is not watertight.

### Free Edge Detection

A free edge is an edge that belongs to only one face. It indicates a gap in the
boundary. ZylForge detects free edges by counting how many faces each edge belongs
to:

```text
Edge 0: 2 faces ✓
Edge 1: 2 faces ✓
Edge 2: 1 face ✗ (FREE EDGE)
Edge 3: 2 faces ✓
```

Free edges are highlighted in red in the viewport.

### Common Causes of Non-Watertight Geometry

1. **Import errors**: STEP files from other CAD systems may have gaps.
2. **Boolean failures**: A boolean operation may produce non-manifold geometry.
3. **Degenerate geometry**: Very small faces or edges may be collapsed.
4. **Manual editing**: Direct vertex/edge editing may introduce gaps.

### Fixing Non-Watertight Geometry

1. Run **Tools → Inspect → Free Edges** to find the gaps.
2. If the gaps are small, try re-importing with a different tolerance.
3. If the gaps are in a boolean result, adjust the tool body.
4. Use **Tools → Repair → Close Gaps** for small gaps.

## Boundary Representation Integrity

B-Rep integrity checks verify that the internal data structure is consistent.

### Face Normal Consistency

Every face has a normal vector that points outward (away from the solid). ZylForge
verifies:

- All face normals point outward.
- Adjacent faces have consistent normals (no sudden flips).

If a face normal is inverted, the face will appear inside-out in the viewport.

### Edge Direction Consistency

Every edge has a direction (from start vertex to end vertex). In a face loop, each
co-edge has a direction (forward or reversed) that indicates which side of the edge
is inside the face. ZylForge verifies:

- Each co-edge's direction is consistent with the face loop.
- Adjacent faces have consistent edge directions.

### Surface Parameterisation

Each face's surface is parameterised by two parameters (u, v). ZylForge verifies:

- The surface parameterisation is valid (no singularities).
- The face boundary maps correctly to the surface parameter space.

### Tolerance Consistency

OCCT uses tolerances to handle floating-point imprecision. ZylForge verifies:

- Vertex tolerances are within acceptable bounds (typically < 0.01 mm).
- Edge tolerances are within acceptable bounds.
- Face tolerances are within acceptable bounds.

If tolerances are too large, the geometry may have numerical issues.

## Validation Pipeline Architecture

The validation pipeline runs in the following order:

```text
1. Topology Checks
   ├── Face-edge count verification
   ├── Edge connectivity verification
   ├── Vertex connectivity verification
   └── Shell closure verification

2. Measurement Checks
   ├── Volume verification
   ├── Surface area verification
   ├── Bounding box verification
   └── Edge length verification

3. Integrity Checks
   ├── Face normal consistency
   ├── Edge direction consistency
   ├── Surface parameterisation
   └── Tolerance consistency

4. Custom Constraints
   ├── User-defined expressions
   └── Project-specific rules
```

Each layer must pass before the next layer runs. If a topology check fails,
measurement checks are skipped (because measurements are meaningless if the topology
is wrong).

## Error Taxonomy

ZylForge categorises validation errors by severity:

| Severity  | Description                                      | Action              |
|-----------|--------------------------------------------------|---------------------|
| Critical  | Geometry is invalid (not watertight, self-intersecting). | Must fix before proceeding. |
| Warning   | Geometry has issues (tiny faces, large tolerances). | Should fix, but can proceed. |
| Info      | Geometry has noteworthy properties (many faces, complex topology). | No action needed. |

### Critical Errors

- **Not watertight**: The boundary has gaps.
- **Self-intersecting**: Faces cross each other.
- **Degenerate geometry**: A face or edge has zero area/length.
- **Invalid B-Rep**: The data structure is corrupted.

### Warnings

- **Tiny faces**: A face has area < 1e-3 mm².
- **Large tolerances**: A vertex tolerance > 0.01 mm.
- **High face count**: The body has > 1000 faces (may slow operations).
- **Non-manifold edges**: An edge is shared by > 2 faces.

### Info

- **Complex topology**: The body has many faces/edges.
- **Mixed face types**: The body has both planar and curved faces.
- **Import warnings**: The imported STEP file had minor issues.

## Fixing Failures

### Critical Failures

1. **Not watertight**: Find and close the gaps (see above).
2. **Self-intersecting**: Simplify the geometry or adjust parameters.
3. **Degenerate geometry**: Adjust fillet/chamfer parameters to avoid collapsing edges.
4. **Invalid B-Rep**: Re-import from STEP or recreate the feature.

### Warnings

1. **Tiny faces**: Adjust fillet/chamfer parameters or accept the warning.
2. **Large tolerances**: Re-import with tighter tolerance.
3. **High face count**: Simplify the geometry or accept the performance impact.
4. **Non-manifold edges**: Adjust boolean operations to avoid non-manifold results.

## Automated CI Validation

ZylForge has no headless constraint-validation CLI — constraint evaluation runs
in the app (`constraint_evaluate` / `measure_constraints` / `gate_evaluate`).
What CI can gate on is release authenticity with the `zylforge-verify` tool:

```bash
cargo build --release -p zylforge-verify
./target/release/zylforge-verify --key release.pub --certificate cert.json --step part.stp
echo $?   # 0 = authentic; anything else = do not machine
```

Exit codes:

- `0`: authentic — safe to machine.
- `10`: signed by an untrusted key.
- `11`: signature invalid (certificate altered).
- `12`: certificate genuine, wrong STEP file.
- `13`: unsupported certificate version.
- `14`: malformed certificate or key.
- `2`: usage error.

## Custom Rules

Custom validation rules are **authored in the app** and persisted with the
workspace — there is no project TOML file. Each rule is a typed constraint
(quantity + operator + bound) plus its kernel-grammar expression:

```typescript
// domain/authoredConstraintSet.ts — persisted form
type PersistedConstraint = {
  id: string;
  quantity: string;      // e.g. a canonical engineering quantity
  operator: string;      // comparison operator
  value: string;
  unit: string;          // canonical unit for the quantity
  constraint_type: string;
  // … plus the kernel expression string
};
```

Re-running a set sends the rebuilt `TypedConstraint` payloads to
`measure_constraints`; the kernel re-parses every expression
(`ConstraintBound::from_expression`), so a stale or tampered rule evaluates to
UNKNOWN / VIOLATED honestly — never a fabricated pass.

## Reporting

ZylForge generates validation reports in three formats:

1. **Console**: Text output in the Validation Panel.
2. **JSON**: Machine-readable output for programmatic access.
3. **PDF**: Formal documentation for compliance.

See the [Validation Tutorial](/help/tutorials/validation) for details on each format.

## Related Articles

- [Inspecting Geometry](/help/tutorials/inspecting-geometry)
- [Validation Tutorial](/help/tutorials/validation)
- [Exporting Tutorial](/help/tutorials/exporting)
- [Troubleshooting: Validation](/help/troubleshooting/validation)
- [User Guide: Validation](/help/user-guide/validation)

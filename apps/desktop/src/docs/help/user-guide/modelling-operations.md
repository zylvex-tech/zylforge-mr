# Modelling Operations Reference

ZylForge supports 26 parametric modelling operations, all routed through the
same HMAC-gated pipeline: **plan → approve → execute → measure**.

## Primitives (always available)

| Operation | Parameters | Description |
|---|---|---|
| **Box** | dx, dy, dz (mm) | Axis-aligned box from origin |
| **Cylinder** | radius, height (mm) | Cylinder along +Z axis |
| **Sphere** | radius (mm) | Sphere centred at origin |
| **Cone** | r1, r2, height (mm) | Cone along +Z (either radius may be zero) |
| **Torus** | r_major, r_minor (mm) | Torus at origin, axis along +Z |
| **Translate** | dx, dy, dz (mm) | Rigid move of active body |

## Profile-Based Operations (always available)

| Operation | Parameters | Description |
|---|---|---|
| **Extrude** | profile, vector (mm) | Extrude closed profile along vector |
| **Loft** | sections[], ruled | Loft between 2+ cross-sections |
| **Sweep** | profile, spine_points[] | Sweep profile along spine polyline |
| **Revolve** | profile, axis, angle (rad) | Revolve profile around axis |

## Body-Dependent Operations (require existing body)

| Operation | Parameters | Description |
|---|---|---|
| **Boolean** | kind, tool_feature | Union/subtract/intersect with named tool body |
| **Fillet** | radius (mm), edges | Round selected edges |
| **Chamfer** | distance (mm), edges | Bevel selected edges |
| **Hole** | position, direction, radius, depth | Drill cylindrical hole (compound: cylinder + boolean subtract) |
| **Shell** | thickness, open_face_ids | Hollow body with uniform wall thickness |
| **Rect Pattern** | direction, count, spacing | Rectangular grid pattern (clone + translate + union) |
| **Circ Pattern** | axis, count, angle | Circular pattern (clone + rotate + union) |
| **Mirror** | plane_origin, plane_normal | Mirror across plane |
| **Scale** | factor | Uniform scale about origin |
| **Rotate** | axis_origin, axis_direction, angle (rad) | Rotate around arbitrary axis |
| **Offset** | offset_mm | Offset all faces (positive = grow, negative = shrink) |
| **Sew** | tolerance_mm | Heal topology gaps |
| **Clean** | (none) | Remove degenerate topology |

## Metadata-Only (no geometry produced)

| Operation | Parameters | Description |
|---|---|---|
| **Work Plane** | origin, normal | Reference plane for other operations |
| **Work Axis** | origin, direction | Reference axis for other operations |

## Stubbed Operations

| Operation | Status | Notes |
|---|---|---|
| **Draft Angle** | Implemented | Uses OCCT BRepOffsetAPI_DraftAngle. Only planar, cylindrical, and conical faces can be drafted. |

## Edge Selection

For fillet and chamfer operations, edges are selected using:

- **All** — every edge of the solid
- **At Z** — edges whose endpoints lie on the plane z = z_mm (within tolerance)

Edge IDs are deliberately excluded from persisted selections because OCCT
topology IDs are transient and process-dependent.

## Profile Types

- **Polygon** — closed polygon through ordered 3D points (minimum 3 points)
- **Circle** — circle defined by radius, normal vector, and center point
- **Ellipse** — ellipse defined by semi-major (a) and semi-minor (b) axes, normal, and center; approximated as 64-segment polygon for OCCT operations
- **Spline** — B-spline curve through control points with configurable degree, knot vector, and weights; approximated as polygon through control points

All profile-based operations (extrude, loft, sweep, revolve) accept any profile type.

## Undo / Redo

Every modelling operation is captured in a two-stack undo/redo system:

- **Before each mutation**, a snapshot of the geometry document and parametric model is pushed onto the undo stack.
- **Undo** restores the previous state and pushes the current state onto the redo stack.
- **Redo** re-applies the undone state.
- The stack has a configurable maximum depth (default 50).
- Undo frames carry a trigger description (the operation name) for UI display.

The undo snapshot is automatically taken before every `execute_geometry_operation` call in the ModellingPanel.

## Multi-Body STEP Import

STEP files containing multiple solids are supported. The kernel's `load_step_multi` function returns all bodies from a STEP file, preserving each as a separate `DocumentBody` in the geometry document. This enables:

- Importing assemblies as individual selectable bodies
- Boolean operations between imported bodies
- Per-body topology and measurement

## Approval Flow

Every operation goes through:

1. **Validation** — parameter bounds checked in the UI and kernel
2. **Planning** — kernel builds a deterministic plan with canonical bytes
3. **HMAC signing** — SHA-256 over canonical operation bytes, bound to plan ID
4. **User approval** — UI shows summary, user approves
5. **Execution** — kernel verifies HMAC, executes on session worker
6. **Measurement** — kernel measures the result (volume, area, topology)
7. **Provenance** — result carries plan ID, signature, intent hash, params hash

## AI Tool Calling

All 26 operations are exposed as AI tools. The AI proposes parameters, the
kernel validates and plans, the user approves, then the kernel executes.

The AI never directly mutates geometry — it always goes through the same
approval pipeline as human-authored operations.

# Loft Sections

> **Prerequisites:** Complete [Workspace Overview](/help/tutorials/workspace) and [Inspection](/help/tutorials/inspecting-geometry). Familiarity with [Extrude](/help/tutorials/parametric) is recommended.

The **Loft** operation creates a smooth solid by sweeping a cross-section through two or more profile curves. Unlike extrusion, which pushes a single profile along a straight axis, lofting interpolates between profiles that may differ in shape, position, and orientation. This makes loft the go-to tool for organic transitions — turbine blades, ergonomic housings, ductwork, and any geometry where a constant cross-section is not the goal.

---

## When to use loft

| Scenario | Loft | Extrude | Sweep |
|----------|------|---------|-------|
| Transition between a circle and a square | ✓ | ✗ | Possible but complex |
| Constant cross-section along a straight path | ✗ | ✓ | ✓ |
| Constant cross-section along a curved path | ✗ | ✗ | ✓ |
| Variable cross-section along any path | ✓ | ✗ | ✗ |
| Aerodynamic fairing between two wing profiles | ✓ | ✗ | Possible |

If every cross-section is identical and the path is straight, use **Extrude**. If every cross-section is identical and the path is curved, use **Sweep**. If the cross-sections change shape, use **Loft**.

---

## Core concepts

### Sections

A **section** is a closed 2D profile positioned in 3D space. Each section defines the shape the loft will pass through at that station. The minimum is two sections; there is no hard maximum, but each additional section increases kernel computation time and may introduce undulations if the profiles are dissimilar.

### Spine (optional)

The **spine** is a curve that governs how the loft interpolates between sections. Without a spine the kernel uses a shortest-path algorithm between section centroids. A spine gives you explicit control over the twist and sweep of the intermediate geometry.

### Guide curves (optional)

**Guide curves** are curves that the loft surface must pass through. They constrain the shape between sections more precisely than a spine alone. Use guide curves when the default interpolation produces unacceptable waviness.

### Tangency and curvature

At each section you can specify **G0 (position)**, **G1 (tangent)**, or **G2 (curvature)** continuity with the adjacent faces. G1 and G2 produce smoother transitions but require the adjacent geometry to support them.

---

## Loft in ZylForge

ZylForge exposes loft through the modelling panel. The operation takes:

1. **Two or more closed profiles** — sketch entities on distinct planes or faces
2. **An optional spine curve** — a 3D wire guiding interpolation
3. **Optional guide curves** — additional wires constraining the surface
4. **Continuity settings** — per-section G0/G1/G2

The kernel validates:

- All sections are closed and planar
- All sections have compatible vertex counts (or the kernel will re-parameterize)
- The spine, if provided, does not self-intersect
- Guide curves, if provided, span the full loft distance

---

## Step-by-step guide

### 1. Prepare sections

Create each cross-section as a closed sketch on its own plane. The planes should be parallel or smoothly divergent — sharp angular changes between planes produce twisted or self-intersecting lofts.

```
Plane Z=0    → Circle Ø50 mm
Plane Z=40   → Rounded square 50 × 50 mm, corner radius 8
Plane Z=80   → Circle Ø30 mm
```

Place sections in the order the loft should follow. The kernel connects them sequentially.

### 2. Select the loft operation

In the modelling panel, click **Loft Sections** or press `L`. The panel enters section-selection mode.

### 3. Pick sections

Click each profile in order. ZylForge highlights each selected section and numbers them. The order matters — loft from section 1 through section N.

If you pick sections out of order, use the **Reorder** arrows in the panel to correct the sequence.

### 4. (Optional) Add a spine

Click **Add Spine** and select a 3D curve. The spine should run roughly parallel to the loft direction. If the spine is too short or branches, the kernel rejects it with a descriptive message.

### 5. (Optional) Add guide curves

Click **Add Guide** and select one or more 3D curves. Each guide must intersect every section plane. The kernel verifies intersection and rejects guides that miss a section.

### 6. Set continuity (optional)

For each section, expand the **Continuity** row and choose G0, G1, or G2. The default is G0. Higher continuity requires adjacent faces to provide tangent or curvature data.

### 7. Plan

Click **Plan**. The kernel computes the loft, validates watertightness, estimates volume and surface area, and returns a plan summary.

### 8. Review and approve

Review the plan summary. If the kernel reports issues (non-watertight, self-intersection warnings), adjust sections or continuity before approving.

### 9. Build

Click **Approve** to execute. ZylForge creates the solid body and records provenance.

---

## Configuration reference

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| sections | `BodyRef[]` | — | Two or more closed profiles (required) |
| spine | `BodyRef?` | `null` | A 3D wire guiding interpolation |
| guides | `BodyRef[]` | `[]` | Additional constraint curves |
| continuity | `"G0" \| "G1" \| "G2"` | `"G0"` | Per-section continuity level |
| close | `bool` | `false` | Close the loft back to the first section |
| tolerance_mm | `f64` | `0.01` | Kernel tolerance for coincidence checks |

---

## Examples

### Circle-to-square transition

```
Section 1: Circle Ø60 mm on plane Z=0
Section 2: Square 60 × 60 mm on plane Z=50
Continuity: G0
```

Result: a smooth solid that begins circular and ends square. The intermediate cross-sections are automatic blends.

### Three-section duct

```
Section 1: Circle Ø100 mm on plane Z=0
Section 2: Ellipse 120 × 80 mm on plane Z=200
Section 3: Circle Ø100 mm on plane Z=400
Spine: straight line along Z axis
```

Result: a duct that flares to an ellipse at the midpoint and returns to circular.

### Organic housing with guide curves

```
Section 1: Rounded rectangle on plane Y=0
Section 2: Circle on plane Y=100
Section 3: Teardrop on plane Y=200
Guides: two curves tracing the desired edge flow
Continuity: G1 at sections 1 and 3
```

Result: an ergonomic housing with controlled edge transitions.

---

## Common patterns

### Loft with twist

If sections have different vertex counts, the kernel re-parameterizes them. This can introduce twist. To control twist, add a spine or align section vertices manually.

### Closed loft

Set `close: true` to connect the last section back to the first, creating a toroidal solid. Useful for rings, cuffs, and hollow bodies.

### Multi-loft chains

For complex shapes, break the loft into segments: loft sections 1–3, then loft sections 3–5 with G1 continuity at the shared section. This gives finer control than a single long loft.

---

## Troubleshooting

| Problem | Likely cause | Fix |
|---------|--------------|-----|
| "Sections are not coplanar" | A section is not on a flat plane | Flatten the section sketch |
| "Vertex count mismatch" | Sections have incompatible point counts | Add or remove points to match |
| "Self-intersection detected" | Sections are too dissimilar or twisted | Simplify profiles or add a spine |
| "Guide curve does not intersect section N" | Guide misses a section plane | Extend the guide or adjust the section |
| Unexpected twist | Different vertex ordering across sections | Re-order vertices or add a spine |
| Non-watertight result | Open profiles used as sections | Close all profiles before lofting |

---

## Advanced topics

### Loft vs. blend

A **blend** (fillet/chamfer) rounds an existing edge. A **loft** creates new volume between profiles. Use loft for shape creation; use blend for edge finishing.

### Loft and the capability graph

Loft requires no pre-existing bodies — the sections are self-contained. The capability graph therefore always lists loft as available.

### Performance

Loft computation scales with section complexity and count. For production models, keep sections under 200 vertices each and limit to 10 sections. For very long lofts, consider chaining shorter lofts.

### Interoperability

ZylForge exports lofted solids as STEP AP214. Downstream CAD/CAM systems import them as native B-rep solids with full face and edge topology.

---

## Related articles

- [Extrude a Profile](/help/tutorials/parametric)
- [Sweep Along a Path](/help/tutorials/sweep)
- [Revolve Around an Axis](/help/tutorials/revolve)
- [Geometry Validation](/help/tutorials/geometry-validation)
- [Inspecting Geometry](/help/tutorials/inspecting-geometry)

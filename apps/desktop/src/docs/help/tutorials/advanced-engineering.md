# Advanced Engineering Tutorial

This tutorial covers advanced engineering techniques in ZylForge: complex booleans,
multi-section lofts, sweep paths, revolve operations, and strategies for handling
challenging geometry.

## Overview

ZylForge's modelling operations are powered by OpenCASCADE Technology (OCCT) 8.0.0,
one of the most capable open-source B-Rep kernels available. This tutorial explores
the advanced capabilities of each operation and provides strategies for achieving
complex geometry.

The operations covered are:

- **Boolean**: Complex boolean operations with multiple bodies.
- **Loft**: Multi-section lofts with varying profiles.
- **Sweep**: Sweeping profiles along complex paths.
- **Revolve**: Revolving profiles around arbitrary axes.
- **Extrude**: Advanced extrusion techniques.
- **Fillet/Chamfer**: Advanced blending strategies.

## Prerequisites

- ZylForge installed and running.
- Familiarity with basic modelling operations.
- Understanding of B-Rep concepts.
- A project with at least one body.

## Complex Boolean Operations

Boolean operations combine two bodies using set operations: subtract, union, or
intersect. Advanced boolean usage involves multiple bodies, partial intersections,
and chained operations.

### Multi-Body Booleans

You can boolean multiple bodies in sequence:

```text
1. Create base plate (box 200×100×10 mm)
2. Create boss (cylinder radius 20, height 15) at center
3. Boolean union → base + boss
4. Create hole (cylinder radius 8, height 25) at center
5. Boolean subtract → base + boss - hole
```

Each boolean operation produces a new body that becomes the base for the next
operation.

### Partial Intersection

When a tool body only partially intersects the base body, the boolean result includes
only the intersecting region. This is useful for creating complex shapes:

```text
Base: box 100×100×100 mm
Tool: cylinder radius 60, height 100, at center
Boolean subtract: creates a cylindrical pocket in the box
```

The pocket is only as deep as the cylinder intersects the box.

### Boolean with Multiple Tools

You can subtract multiple tool bodies from a single base:

```text
1. Create base plate (box 200×100×10 mm)
2. Create hole 1 (cylinder radius 5, height 10) at (20, 20, 0)
3. Boolean subtract
4. Create hole 2 (cylinder radius 5, height 10) at (180, 20, 0)
5. Boolean subtract
6. Create hole 3 (cylinder radius 5, height 10) at (20, 80, 0)
7. Boolean subtract
8. Create hole 4 (cylinder radius 5, height 10) at (180, 80, 0)
9. Boolean subtract
```

Each subtract removes material from the evolving base body.

### Boolean Failure Strategies

Boolean operations can fail when:

- The tool body only touches the base body at a single point or edge.
- The tool body is tangent to the base body.
- The intersection produces non-manifold geometry.

Strategies to avoid failures:

1. **Ensure overlap**: Make sure the tool body clearly penetrates the base body.
2. **Avoid tangency**: Offset the tool body slightly to avoid tangent surfaces.
3. **Use smaller tools**: A smaller tool body is less likely to cause non-manifold
   geometry.
4. **Split the operation**: If a complex boolean fails, try splitting it into simpler
   operations.

## Multi-Section Lofts

A loft blends between two or more cross-section profiles. Multi-section lofts have
more than two sections and can create complex organic shapes.

### Two-Section Loft

The simplest loft has two sections:

```text
Section 0: Rectangle 100×50 mm at Z=0
Section 1: Circle radius 30 mm at Z=50
```

The loft creates a smooth transition from the rectangle to the circle.

### Multi-Section Loft

A multi-section loft has three or more sections:

```text
Section 0: Rectangle 100×50 mm at Z=0
Section 1: Circle radius 30 mm at Z=25
Section 2: Rectangle 80×40 mm at Z=50
```

The loft creates a smooth transition through all three sections.

### Loft with Guide Curves

Guide curves control the shape of the loft between sections. ZylForge supports
guide curves as additional parameters:

```text
Sections: [rectangle at Z=0, circle at Z=50]
Guide: spline from corner of rectangle to edge of circle
```

The guide curve ensures the loft passes through specific points.

### Loft Best Practices

1. **Consistent section topology**: All sections should have the same number of
   edges. A rectangle (4 edges) to circle (1 closed edge) loft works because OCCT
   maps the edges automatically.
2. **Smooth transitions**: Place sections at reasonable intervals. Very close sections
   may produce kinks.
3. **Avoid self-intersecting sections**: Each section must be a valid closed profile.

## Sweep Paths

A sweep operation extrudes a profile along a path (spine). This is useful for creating
pipes, cables, and complex structural members.

### Simple Sweep

```text
Profile: Circle radius 5 mm
Spine: Line from (0,0,0) to (100,0,0)
Result: A straight cylinder
```

### Curved Sweep

```text
Profile: Circle radius 5 mm
Spine: Spline through (0,0,0), (50,50,0), (100,0,0)
Result: A curved pipe
```

### Sweep with Orientation

The profile's orientation along the spine affects the result. ZylForge uses the
Frenet-Serret frame by default:

- The profile's normal aligns with the spine's tangent.
- The profile's up direction aligns with the spine's normal.

You can override the orientation by specifying a reference vector.

### Sweep Best Practices

1. **Profile size vs. spine curvature**: If the profile is too large relative to
   the spine's curvature radius, the sweep may self-intersect.
2. **Spine smoothness**: A smooth spine produces a smooth sweep. Sharp corners in
   the spine may cause kinks.
3. **Profile placement**: Place the profile at the start of the spine.

## Revolve Operations

A revolve operation rotates a profile around an axis. This is useful for creating
rotationally symmetric parts.

### Simple Revolve

```text
Profile: Rectangle 50×25 mm, one edge on the axis
Axis: Z-axis through origin
Angle: 360°
Result: A cylinder with a rectangular cross-section
```

### Partial Revolve

```text
Profile: Rectangle 50×25 mm
Axis: Z-axis through origin
Angle: 180°
Result: A half-cylinder
```

### Revolve with Offset Axis

```text
Profile: Circle radius 10 mm at (50, 0, 0)
Axis: Z-axis through origin
Angle: 360°
Result: A torus (donut shape)
```

The distance from the profile to the axis determines the torus's major radius.

### Revolve Best Practices

1. **Profile must not cross the axis**: If the profile crosses the axis, the revolve
   will produce self-intersecting geometry.
2. **Profile must be closed**: The profile must be a closed loop.
3. **Axis direction**: The axis direction determines the rotation direction (right-hand
   rule).

## Advanced Extrusion

### Tapered Extrude

A tapered extrude creates geometry that narrows or widens along the extrusion
direction:

```text
Profile: Rectangle 100×50 mm
Direction: Z-axis
Distance: 50 mm
Taper angle: 10°
Result: A trapezoidal prism
```

The taper angle is measured from the extrusion direction. A positive angle narrows
the shape; a negative angle widens it.

### Extrude with Draft

Draft is similar to taper but applies to the side faces:

```text
Profile: Rectangle 100×50 mm
Direction: Z-axis
Distance: 50 mm
Draft angle: 5°
Result: A prism with tapered sides
```

Draft is commonly used in injection-molded parts to allow the part to be ejected
from the mold.

## Advanced Fillet and Chamfer

### Variable Radius Fillet

A variable radius fillet has different radii at different points along the edge:

```text
Edge: Top edge of a box
Radius at start: 5 mm
Radius at end: 15 mm
Result: A fillet that transitions from 5 mm to 15 mm
```

Variable radius fillets are useful for creating smooth transitions in high-stress
areas.

### Chamfer with Two Distances

A chamfer can have two different distances:

```text
Edge: Top edge of a box
Distance 1: 5 mm (along the top face)
Distance 2: 10 mm (along the side face)
Result: An asymmetric chamfer
```

### Blend Chains

When multiple edges meet at a vertex, the fillet/chamfer must handle the intersection.
OCCT automatically computes the blend chain:

```text
Edge A: Fillet radius 5 mm
Edge B: Fillet radius 5 mm
Edge C: Fillet radius 5 mm
Result: A smooth three-way blend at the vertex
```

### Fillet Failure Strategies

Fillet operations can fail when:

- The radius is too large for the edge.
- Adjacent edges have conflicting radii.
- The edge is very short.

Strategies:

1. **Reduce the radius**: Try a smaller radius.
2. **Use variable radius**: Use a smaller radius on short edges.
3. **Split the edge**: Add a feature to split the edge before filleting.
4. **Chamfer instead**: Chamfers are more robust than fillets.

## Complex Part Strategies

### Strategy: Build, then Blend

1. Create the basic shape using extrude, boolean, loft, sweep, or revolve.
2. Add fillets and chamfers last.

This strategy avoids issues where fillets/chamfers interfere with later operations.

### Strategy: Symmetric Parts

For symmetric parts, create half the geometry and mirror it:

1. Create the half geometry.
2. Mirror using a boolean union with a reflected copy.

### Strategy: Multi-Body Assembly

For complex assemblies, create each part as a separate body:

1. Create body 1 (part A).
2. Create body 2 (part B).
3. Position body 2 relative to body 1 using translate.
4. Export each body separately.

### Strategy: Import and Modify

Start with an imported STEP file and modify it:

1. Import the STEP file.
2. Add features (holes, fillets, chamfers).
3. Export the modified geometry.

## Troubleshooting Advanced Operations

**Loft fails**: Check that all sections have consistent topology. Ensure sections
do not self-intersect.

**Sweep fails**: Check that the spine is smooth and the profile does not self-intersect
when swept. Reduce the profile size if necessary.

**Revolve fails**: Check that the profile does not cross the axis. Ensure the profile
is closed.

**Boolean fails**: Check that the tool body clearly penetrates the base body. Avoid
tangent surfaces.

**Fillet fails**: Reduce the radius. Try chamfer instead. Split the edge if it is
too short.

## Related Articles

- [Workspace Tutorial](/help/tutorials/workspace)
- [Parametric Design](/help/tutorials/parametric)
- [AI Workflows](/help/tutorials/ai-workflows)
- [User Guide: CAD](/help/user-guide/cad)
- [Troubleshooting: Validation](/help/troubleshooting/validation)

## Media Placeholders

- `advanced-boolean-multi.png` — Multi-body boolean operation
- `advanced-loft-sections.png` — Multi-section loft with three profiles
- `advanced-sweep-curved.png` — Sweep along a curved spine
- `advanced-revolve-torus.png` — Revolve creating a torus
- `advanced-taper-extrude.png` — Tapered extrusion
- `advanced-variable-fillet.png` — Variable radius fillet
- `advanced-blend-chain.png` — Three-way blend at a vertex

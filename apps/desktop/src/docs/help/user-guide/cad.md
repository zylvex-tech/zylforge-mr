# CAD Operations

This guide covers all CAD modelling operations available in ZylForge: extrude,
boolean, fillet, chamfer, loft, sweep, revolve, and translate.

## Overview

ZylForge provides 10 modelling operations powered by OpenCASCADE Technology (OCCT)
8.0.0. Each operation follows the plan → approve → execute workflow.

## Extrude

Extrude pushes a closed profile along a direction to create a solid body.

### Parameters

| Parameter    | Type      | Description                          |
|--------------|-----------|--------------------------------------|
| `profile`    | Profile   | The closed profile to extrude        |
| `direction`  | Vector3   | Extrusion direction [dx, dy, dz]     |
| `distance`   | Number    | Extrusion distance in mm             |

### Profile Types

- **Rectangle**: Width × height, centered at origin.
- **Circle**: Radius, centered at origin.

### Example

```text
Profile: Rectangle 100×50 mm
Direction: [0, 0, 1] (Z-axis)
Distance: 25 mm
Result: A box 100×50×25 mm
```

## Boolean

Boolean combines two bodies using set operations.

### Parameters

| Parameter      | Type      | Description                              |
|----------------|-----------|------------------------------------------|
| `kind`         | Enum      | subtract, union, or intersect            |
| `tool_feature` | Index     | The feature index of the tool body       |

### Kinds

- **Subtract**: Remove the tool body from the base body.
- **Union**: Combine the base and tool bodies.
- **Intersect**: Keep only the overlapping region.

### Example

```text
Base: Box 100×50×25 mm
Tool: Cylinder radius 10, height 25 mm at center
Kind: Subtract
Result: Box with cylindrical hole
```

## Fillet

Fillet rounds selected edges with a specified radius.

### Parameters

| Parameter   | Type      | Description                              |
|-------------|-----------|------------------------------------------|
| `radius_mm` | Number    | Fillet radius in mm                      |
| `edges`     | Selection | Which edges to fillet                    |

### Edge Selection

- **All**: Fillet all edges.
- **At Z**: Fillet all edges at a specific Z height.

### Example

```text
Radius: 5 mm
Edges: All
Result: All edges rounded with 5 mm radius
```

## Chamfer

Chamfer bevels selected edges with a specified distance.

### Parameters

| Parameter     | Type      | Description                              |
|---------------|-----------|------------------------------------------|
| `distance_mm` | Number    | Chamfer distance in mm                   |
| `edges`       | Selection | Which edges to chamfer                   |

### Example

```text
Distance: 3 mm
Edges: All
Result: All edges beveled with 3 mm distance
```

## Loft

Loft blends between two or more cross-section profiles.

### Parameters

| Parameter  | Type        | Description                              |
|------------|-------------|------------------------------------------|
| `sections` | Profile[]   | Array of cross-section profiles          |

### Example

```text
Section 0: Rectangle 100×50 mm at Z=0
Section 1: Circle radius 30 mm at Z=50
Result: Smooth transition from rectangle to circle
```

## Sweep

Sweep extrudes a profile along a path (spine).

### Parameters

| Parameter | Type      | Description                              |
|-----------|-----------|------------------------------------------|
| `profile` | Profile   | The cross-section profile                |
| `spine`   | Path      | The sweep path                           |

### Example

```text
Profile: Circle radius 5 mm
Spine: Line from (0,0,0) to (100,0,0)
Result: A straight cylinder
```

## Revolve

Revolve rotates a profile around an axis.

### Parameters

| Parameter      | Type      | Description                              |
|----------------|-----------|------------------------------------------|
| `profile`      | Profile   | The closed profile to revolve            |
| `axis_origin`  | Point3    | A point on the axis                      |
| `axis_direction`| Vector3  | The axis direction                       |
| `angle_rad`    | Number    | Revolve angle in radians                 |

### Example

```text
Profile: Rectangle 50×25 mm
Axis: Z-axis through origin
Angle: 2π (360°)
Result: A cylinder with rectangular cross-section
```

## Translate

Translate moves a body by a vector.

### Parameters

| Parameter | Type      | Description                              |
|-----------|-----------|------------------------------------------|
| `dx`      | Number    | X displacement in mm                     |
| `dy`      | Number    | Y displacement in mm                     |
| `dz`      | Number    | Z displacement in mm                     |

### Example

```text
Vector: [50, 0, 0]
Result: Body moved 50 mm along X
```

## Import STEP

Import a STEP file as a new body.

### Parameters

| Parameter | Type   | Description                    |
|-----------|--------|--------------------------------|
| `path`    | String | Path to the STEP file          |

## Operation Preconditions

| Operation   | Requires                        |
|-------------|---------------------------------|
| Extrude     | None                            |
| Boolean     | ≥ 2 bodies                      |
| Fillet      | ≥ 1 body                        |
| Chamfer     | ≥ 1 body                        |
| Loft        | None                            |
| Sweep       | None                            |
| Revolve     | None                            |
| Translate   | ≥ 1 body                        |

## Related Articles

- [Geometry](/help/user-guide/geometry)
- [Validation](/help/user-guide/validation)
- [Parametric Design](/help/tutorials/parametric)
- [Advanced Engineering](/help/tutorials/advanced-engineering)

## Media Placeholders

- `cad-extrude.png` — Extrude operation
- `cad-boolean.png` — Boolean operations
- `cad-fillet.png` — Fillet operation
- `cad-chamfer.png` — Chamfer operation
- `cad-loft.png` — Loft operation
- `cad-sweep.png` — Sweep operation
- `cad-revolve.png` — Revolve operation

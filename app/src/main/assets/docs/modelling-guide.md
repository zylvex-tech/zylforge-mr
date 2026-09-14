# ZylForge Modelling Guide

## The 3D Viewport

The Modelling screen features a real 3D viewport powered by Three.js that renders geometry directly on your device — no internet connection required.

## Navigating the Viewport

- **Touch and drag** to orbit around the model (rotate the camera)
- **Pinch to zoom** in and out for a closer look
- The model **auto-rotates** by default — tap the rotation icon to pause

## Available Operations (23 total)

### Create Operations (4)
| Operation | What It Does | Key Parameters |
|---|---|---|
| Extrude | Extends a 2D profile into 3D | Depth (extrusion distance) |
| Revolve | Rotates a profile around an axis | Profile shape, revolution angle |
| Loft | Blends between multiple profiles | Profile count, guide curves |
| Sweep | Extrudes a profile along a curved path | Profile shape, path curve |

### Primitives (5)
| Primitive | Shape | Key Parameters |
|---|---|---|
| Box | Rectangular block | Width, Height, Depth |
| Cylinder | Circular tube | Radius, Height |
| Sphere | Ball | Radius |
| Cone | Tapered cylinder | Bottom radius, Top radius, Height |
| Torus | Donut ring | Ring radius, Tube radius |

### Boolean Operations (3)
| Operation | What It Does |
|---|---|
| Union | Merges two overlapping solids into one |
| Subtract | Removes one solid from another |
| Intersect | Keeps only the overlapping volume |

### Modify Operations (6)
| Operation | What It Does |
|---|---|
| Fillet | Rounds edges with a specified radius |
| Chamfer | Cuts edges at a specified angle |
| Shell | Hollows out a solid, leaving walls |
| Draft | Tapers vertical walls for mould ejection |
| Mirror | Creates a copy across a plane |
| Pattern | Repeats features in linear or circular arrays |

### Transform Operations (3)
| Operation | What It Does |
|---|---|
| Scale | Changes the size of the model |
| Rotate | Rotates the model in space |
| Offset | Creates a uniform offset of the surface |

### Heal Operations (2)
| Operation | What It Does |
|---|---|
| Sew | Stitches surface edges together |
| Clean | Removes degenerate geometry |

## Using the Depth Slider

The **depth slider** controls the primary dimension of the current operation:
- **Extrude**: extrusion distance
- **Box**: height
- **Cylinder**: height
- **Sphere**: radius multiplier
- **Cone**: height
- **Torus**: tube radius

Tap the **+** and **-** buttons to adjust in 0.2 increments (range: 0.2 to 2.0).

## Viewport Controls

| Control | What It Does |
|---|---|
| Auto-rotate toggle | Start/stop automatic rotation |
| Grid chip | Show/hide the reference grid and axes |
| Wireframe chip | Toggle wireframe/solid rendering |

## Operation History

Every operation you select is added to the **history panel** below the viewport. This tracks your modelling session and shows the sequence of operations you've applied.

## Important Note

The geometry rendered in the mobile viewport is a **Three.js mesh approximation** for educational purposes. It demonstrates the concepts accurately but is not the same as the authoritative B-rep geometry produced by the ZylForge engineering kernel on the desktop application.

For production engineering work, always use the ZylForge OS desktop application.

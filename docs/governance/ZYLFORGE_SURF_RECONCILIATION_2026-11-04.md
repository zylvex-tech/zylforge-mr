# SURF Surface Engine — Honest Reconciliation (2026-11-04)

The master plan's D3 names 20 tools (SURF 14 + FREEFORM 6). This document
maps every planned SURF tool to its CURRENT state against the shipped kernel,
so the breadth gap is explicit rather than implied. Principle: the kernel is
solid-first — every shipped body is measured, watertight-checked, exportable
and passport-able. Open-sheet bodies (single faces with boundary edges) are a
MEASUREMENT-MODEL extension, not a toolbar list: shipped only when the
honesty contract (no unmeasured geometry) can hold for them.

## Mapping (planned → current)

| Planned SURF tool | Current state | Vehicle |
|---|---|---|
| 3D interpolating spline | **TESTED** (as a sweep spine; canonical disc 40) | `Edge::bspline` (cadrum FFI, no C++ changes needed) |
| Helix / spiral | **TESTED** (real helix worker op; polyline preview) | `Edge::helix` + turn-by-turn thread |
| Extruded surface | **Covered at solid level** — extrude produces the prism's side surfaces | `BRepPrimAPI_MakePrism` |
| Revolved surface | **Covered at solid level** — revolve produces the revolution surfaces | `BRepPrimAPI_MakeRevol` |
| Swept surface (pipe) | **Covered at solid level** — polyline sweep (PART) + spline sweep (disc 40) | `Solid::sweep` / `sweep_profile_spline` |
| Lofted surface | **Covered at solid level** — loft with ruled/smooth blending (PART-015) | ThruSections |
| **FREEFORM: B-spline tube** | **TESTED** (disc 42) — watertight tensor-product tube through a u×v grid, V-periodic/U-optional, panel tool "Spline Tube" | `Solid::bspline` |
| Freeform: subdivision cage | absent | needs a mesh/modeller bridge |
| Projected curve | absent | requires surface references |
| Intersection curve | absent | requires two surfaces |
| Composite curve | absent | wire-group plumbing |
| Boundary fill / patch | absent | `BRepOffsetAPI_MakeFilling` produces an open FACE — blocked on the sheet-body honesty contract below |
| Continuity checking | absent | analysis surface, not a solid op |
| Surface from edges | absent | same sheet-body blocker |

## The sheet-body blocker (named, not hidden)

Five of the fourteen SURF tools produce OPEN FACES — geometry with boundary
edges that cannot pass the kernel's watertight measurement contract. Shipping
them as toolbar buttons would mean unmeasured geometry on screen: a violation
of the kernel-as-root-of-trust principle. The honest prerequisite is a
**sheet-body measurement model** (open-shell topology evidence, boundary
report, area-only facts, explicit "not solid" flags in the document schema).
That is a measurement-model slice, not fourteen toolbar slices — it is the
named prerequisite for the remaining SURF breadth.

## What IS shipped at solid level (the good news)

Because the shipped ops build SURFACES as the boundary of measured solids,
most of the practical surface work is ALREADY possible: extrude/revolve/
loft/sweep/spline-sweep all create real surface geometry wrapped in verified
solids, and the freeform B-spline tube covers the tensor-product case the
master plan's FREEFORM list cared about. The registry reflects exactly this.

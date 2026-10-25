# Radius, Diameter and Equal Length

**Radius** and **Diameter** dimension a circle or arc's size (two views of the same
quantity — the solver stores one row). **Equal length** forces two line segments (or
two arcs' radii) to match.

## When to use them

- Radius/Diameter: every hole, boss and fillet sketch; pick the convention your
  drawing will call out and stay consistent.
- Equal length: bolt-circle legs, slot symmetry, grid holes — combine with Circular
  Pattern intent in the sketch.

## What the solver does

Radius removes **one** degree of freedom; Equal length removes **one per pair**. A
circle is fully placed by centre (2 DOF via coincident/distance) + radius (1).

## The hexagon pattern

A regular hexagon is six chords with six Equal Length rows plus the inscribed
Distance-to-centre per vertex: the solver reports **dof = 3** on the solved hexagon
(rotation, position, size) — that is correct, not under-constrained by accident.

## Conflicts to avoid

- Radius + Diameter on the same circle is the same row twice — refused as redundant.
- Equal length across lines that are already fixed at different lengths conflicts;
  the panel names the pair.

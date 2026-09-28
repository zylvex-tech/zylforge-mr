# Sketch Arc Support — Implementation Design Gate — 2026-09-28

## Decision

**NOT_IMPLEMENTED in this pass.** The design below is complete and implementable, but the current kernel solver's variable model cannot host arcs without an extension that touches every constraint's Jacobian — not a safe change to bolt onto this reconciliation pass. The blocker is precise; the design is the follow-up's starting point.

## Existing architecture (measured)

- Solver variables: the packed vector is exactly **2 doubles per `SketchPoint`** — point coordinates. There are no scalar (non-point) solver variables.
- Circles are represented as `SketchCircle { center: PointId, rim_point: PointId }` — the radius is the **derived** distance between two points, and the rim point IS the radius variable. This works because a circle is fully determined by its center and one radius.
- Constraints evaluate residuals against points (and derived circle radii); the Jacobian is finite-differenced over point coordinates only.

## What an arc needs

`SketchArc { center: PointId, start: PointId, end: PointId, clockwise: bool }`:

| Aspect | Design |
|---|---|
| Representation | center + start + end points, plus a CW/CCW orientation flag; the arc is the swept portion of the circle through the three points. |
| Radius derivation | `r = dist(start, center)`; the END point is a separate variable, so the arc is only circular if `dist(end, center) = r` — that is a CONSTRAINT the solver must be able to violate (`arc_closedness`), not an identity like a circle's rim. |
| Angle parameterization | `start_angle = atan2(start−center)`, `end_angle = atan2(end−center)`; the sweep is `(end−start)` mod 2π, signed by `clockwise`. Degrees never enter the kernel: radians everywhere, degrees only at the UI boundary. |
| Serialization | v3 sketch segments gain `{ type: "arc", center, start, end, clockwise }` — additive; documents without arcs deserialize unchanged (backwards compatible). |
| IPC | `SketchArc` in `SketchSolveInput` with `#[serde(default)]`, mirroring `circles`. |
| Solver variables | No new variable KIND is required (center/start/end are points) — but the arc's residual set must include arc-closedness, and tangency to an arc requires the CONTACT-ANGLE to be free, which point-based variables cannot express without adding a contact-point variable ON the arc. |
| Jacobian | Every existing constraint that may reference an arc (tangent, perpendicular-at-point, coincident-at-endpoint) needs arc-aware residual branches; the finite-difference machinery otherwise carries over. |
| Persistence | Canvas `SketchDocument.segments` already carries the arc shape — the gap is kernel-side only. |

## The precise blocker

1. **Contact semantics**: tangent-to-arc requires either a contact-point variable constrained to lie ON the arc (a new variable class with a nonlinear on-curve constraint) or accepting the circle-tangent approximation — which the directive forbids classifying as native arc support.
2. **`Tangent` semantics bifurcation**: line↔arc tangent is exact only at the tangent point; the current constraint model has no notion of "at the shared endpoint" for arcs, so a new typed constraint (or a mode field) is required — the same typed-extension exercise as `InternalTangent`, but larger.
3. **DOF diagnostics**: arc-closedness adds equations whose rank contribution depends on whether endpoints are shared with other geometry — the diagnostics tests must be re-derived, not reused.

None of these is a research problem; all three are solver-core surgery. Doing them in this pass would have put the reconciliation checkpoint at risk for a matrix cell. Spline kernel solving is additionally blocked by the same variable-model question and by a knot/degree contract that has never been specified.

# Troubleshooting: Geometry

Common geometry problems and what the kernel evidence tells you.

## "Closed shell" but the shape looks odd

The shell check passed — every boundary edge has two incident faces. Inspect
faces and edges in the model tree to understand the topology. A cylinder, for
example, has a lateral seam edge that is valid.

## "Open shell" or boundary edges reported

The shape has edges with only one incident face. Common causes:

- Imported STEP data that is not watertight.
- A surface with a hole or a missing face.

The viewport shows the *actual* evidence; ZylForge does not label an open model
as valid.

## Non-manifold edges

An edge with three or more incident faces is non-manifold. This usually means
self-intersecting or duplicated geometry. Re-export the source model cleanly.

## Wrong units

ZylForge is **millimetre** canonical. If an imported part appears 25.4× too
large, the source file was likely authored in inches.

## Nothing renders after import

The parser runs in an isolated process with bounded output. If a model is
rejected, the status panel reports the specific failure — size limit, parse
error, or topology rejection.

## Next steps

- [Geometry basics](/help/concepts/geometry-basics)
- [Validation basics](/help/concepts/validation-basics)
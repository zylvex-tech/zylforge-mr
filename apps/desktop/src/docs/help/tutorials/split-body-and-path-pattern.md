# Split Body and Path Pattern

Two vertical operations that grew the modelling spine in Wave D2: cutting
one body into two addressable pieces, and sweeping a profile along a path
to carve or build geometry. Both run with volume-verified results — this
tutorial shows the mechanics and the guarantees.

## Overview

**Split Body** divides a solid into two bodies with one cutting plane. The
result is not a visual effect: both pieces become first-class document
bodies with stable keys, addressable by later operations, surviving
save/reopen/regeneration.

**Path Pattern** repeats a feature along a path — the natural way to lay
out slots, bolt rows on a curve, or repeated cuts along a trajectory.

Both operations are capability-gated: the toolbar only offers them when
the current model can accept them (Split Body needs a body; Path Pattern
needs an active body and its inputs).

## Where to find them

Modelling workbench (Engineering → Modelling), in the tool rail:
**Split Body** and **Path Pattern**.

---

## Split Body

### Worked example: splitting a plate

1. Build a box 100 × 50 × 20 mm (the kernel reports exactly
   **100,000 mm³**).
2. Select **Split Body**, choose the cutting plane — for example the
   XZ-oriented plane through `Y = 25`.
3. Approve and run.

What happens in the kernel, in order:

1. The target body is resolved **exactly** — the plane, not a guess.
2. The plane normal is normalized; a zero-length or non-finite normal is
   refused (`SPLIT_PLANE_INVALID`).
3. A tool box is constructed **on one side of the plane**, sized from the
   target's bounding-box diagonal, so the intersect/subtract pair covers
   the whole body.
4. Two booleans produce the pieces: `piece_a` (the +normal side) and
   `piece_b` (the −normal side).
5. **Volume conservation is checked**: the two pieces must sum to the
   original volume within 1%. A mismatch is a boolean failure and the
   whole split is refused.

The document now has **two** bodies where there was one:

- Each carries a stable `body_key` (`…:piece_a` / `…:piece_b`).
- A later operation (a hole in one piece, a fillet on the other)
  addresses a piece by its key — and if the key does not resolve, you get
  a typed `BODY_KEY_NOT_FOUND` error, never a silent "first match wins".
- Both pieces survive save → close → reopen → regenerate with their
  identity intact.

### The atomic guarantee

A split is all-or-nothing. If either boolean fails — a tangent plane
producing a zero-volume sliver (`SPLIT_DEGENERATE_PIECE`), a topology
surprise (`SPLIT_AMBIGUOUS_RESULT`), a conservation violation
(`SPLIT_VOLUME_MISMATCH`) — the document is **not** mutated: no partial
pieces, no changed active body, no orphaned STEP bytes. You can retry
with a different plane freely; failure leaves the model exactly as it
was.

### Honest limitations

- **SplitFace is deferred.** Splitting at a *face* requires stable face
  identity across regeneration, which OCCT's topology-naming behaviour
  does not guarantee. Splitting with a plane is the reliable operation.
- **One cut, two pieces.** A compound result (multiple disconnected
  solids from one cut) is refused rather than silently collapsed — the
  extra solids are reported, not discarded.

---

## Path Pattern

### Worked example: a row of ventilation cuts

1. Build a base box and cut one slot through it (Boolean Cut).
2. Select **Path Pattern**, choose the slot cut as the feature to repeat,
   give the direction vector and spacing.
3. Approve and run — the kernel replays the cut at each pattern position
   and re-measures the final body.

The pattern is executed against the **document's feature graph**, not a
copy-paste of geometry: each instance is a real operation in history, so
suppressing the pattern suppresses all instances, and editing the original
cut propagates to every instance on regeneration.

### Reading the results

As with every operation, the metrics after the run are kernel-measured:

- The volume drops by (instances × per-instance removal) ± boolean
  tolerance — check it against your expectation, because the number is
  real.
- Watertight must read yes.

## Error reference

| Error | Meaning |
|-------|---------|
| `SPLIT_PLANE_INVALID` | The plane normal was zero or non-finite |
| `SPLIT_TARGET_MISSING` | The referenced body does not exist |
| `SPLIT_DEGENERATE_PIECE` | A side of the cut has (near-)zero volume — tangent plane |
| `SPLIT_AMBIGUOUS_RESULT` | The cut produced unexpected topology; nothing discarded silently |
| `SPLIT_VOLUME_MISMATCH` | Pieces do not conserve volume within 1% — boolean failure |
| `BODY_KEY_NOT_FOUND` | A downstream reference names a body that does not resolve |
| `AMBIGUOUS_BODY_REFERENCE` | A legacy reference matches two bodies — disambiguate with keys |

## Related pages

- [Modelling operations](/help/user-guide/modelling-operations)
- [Boolean operations (Learning Studio)](app/learn)
- [Threads and helical sweeps](/help/tutorials/threads-and-helical-sweeps)

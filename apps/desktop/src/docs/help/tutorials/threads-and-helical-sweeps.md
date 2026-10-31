# Threads and Helical Sweeps: Real Turn-by-Turn Geometry

How ZylForge models a genuine helical thread — one real sweep per turn —
why it is built that way, and how to read the kernel's verification.

## Overview

Many CAD packages model threads with a *cosmetic* texture: a spiral image
wrapped on a cylinder that looks right but has zero geometric truth. That
approach cannot tell you whether a bolt actually engages a nut.

ZylForge refuses cosmetics. The **Helical Thread** operation sweeps a
real triangular profile along a **real helix curve** (OCCT's `Edge::helix`
geometry, not a polyline approximation), one full revolution at a time,
and fuses each turn into the body. The result is a solid with real thread
flanks — measurable, manufacturable, and verifiable.

## Where to find it

Modelling workbench (Engineering → Modelling). With a body present, the
**Thread** tool appears in the capability-gated toolbar. Like every
operation, it is only offered when the current model can actually accept
it — the capability graph checks for an active body before rendering the
button.

## Worked example: threading a Ø20 boss

1. Build a cylinder: radius 10 mm, height 30 mm. The kernel reports
   volume **9424.777961 mm³** (exactly π·10²·30 — a good sanity anchor).
2. Select **Thread** and confirm the parameters (turn count, pitch,
   profile).
3. Approve and run. The kernel reports the new measured volume.

The volume after threading is the boss volume **plus the ridge material**.
The ridge volume for a V-thread is a fraction of the swept profile's
prism volume, so the increase is small and lands in a narrow band — the
kernel test suite verifies exactly this band on a reference cylinder. What
matters at the workbench: the number moves **up slightly**, never down
(a thread on a boss removes nothing from the boss itself), and the result
is kernel-verified watertight before it enters your document.

## Why turn-by-turn?

A naive implementation would sweep the profile along all N turns as a
single face and fuse once. ZylForge tried that, and the kernel said no:

- A single multi-turn swept face (e.g. 16 turns) forms a self-touching
  ribbon; OCCT's boolean fusion refuses it at the seam — reliably, across
  parameter ranges.
- ZylForge's answer: sweep **one turn at a time** and union after each.
  Every single-turn union is a well-behaved boolean that succeeds, and
  the accumulated body is exactly the thread.

Two engineering consequences follow, both honest limitations rather than
secrets:

1. **Cost scales with turns.** A 16-turn thread performs 16 unions.
   Threads are inherently expensive geometry; there is no shortcut that
   preserves real flanks (a pre-fused ridge fails at the first seam).
2. **A hard cap protects you.** The operation refuses absurd turn counts
   (above 500) instead of grinding the worker for minutes.

## The helix is real geometry

The sweep uses OCCT's helix edge — a true parametric helix with torsion
awareness — not a chorded polyline. ZylForge also exposes helix polylines
for **preview** purposes (`helix_polyline`, 4–256 points per revolution);
the preview is explicitly a drawing aid, while the executed operation uses
the exact curve. When you see a thread preview, you are seeing the path;
when you approve the thread, you are getting the geometry.

## Reading the result

After the operation, the workbench metrics show the re-measured facts:

- **Volume** — base body + ridge material (band-checked by the kernel
  tests on reference geometry).
- **Faces** — jumps by roughly two faces per turn (flank pairs), a useful
  eyeball check that all turns landed.
- **Watertight** — must read yes. A thread result that were not closed
  would be refused by the measurement path before it ever became a body.

Every operation is feature-attributed: the thread is a named feature in
the document history, so suppressing it restores the unthreaded body and
re-enabling it regenerates deterministically.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Thread button missing | No active body, or the body cannot accept the op | Build/select a body first — the capability graph is honest about what can run |
| Very slow execution | Many turns (each is a real boolean union) | Fewer turns or coarser pitch; real threads are expensive by nature |
| `KNOWN_OPERATION_TAGS` / plan refusal | The planned op was not among the tags the kernel advertised | This is a fail-closed guard; re-plan the operation |
| Volume barely changed | Small ridge relative to the body — expected on large bodies | Compare against the reported band, not eyeballing |

## Related pages

- [Modelling operations](/help/user-guide/modelling-operations)
- [Split body and path pattern](/help/tutorials/split-body-and-path-pattern)
- [Quick Parts](/help/tutorials/quick-parts)

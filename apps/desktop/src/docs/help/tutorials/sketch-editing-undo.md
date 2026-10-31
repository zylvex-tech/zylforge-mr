# Sketch Editing and Undo

How to edit a solved sketch safely — selection, offsets, dimensional
edits — and how ZylForge's undo model protects every step. This is the
editing surface that passed a full owner-verified persistence lifecycle:
edit → save → reopen → regenerate → sketch restored and editable.

## Overview

Editing is where CAD systems lose trust: a change here corrupts a
constraint there, and undo quietly stops covering what you did. ZylForge's
sketch editing is built on three rules:

1. **Edits go through the domain model.** Every edit is a typed operation
   on the SketchDocument — never a direct mutation of rendering state.
2. **The solver re-solves and reports.** After each edit the sketch is
   re-evaluated; the status chip (six-state taxonomy, DOF) updates from
   real solver output.
3. **Undo covers the whole stack.** Sketch edits, solver acceptance and
   derived state move together through undo — an undo never leaves you
   between two truths.

## Worked example: offsetting a flange outline

1. Load or draw a closed profile (e.g. a 120 × 80 plate outline with two
   Ø20 holes at (30, 40) and (90, 40)).
2. Select the outer loop and run **Offset** with 5 mm.
3. The solver re-solves: the offset loop's arcs and lines appear with
   their own constraint set; the status chip shows the new DOF.

The offset is a first-class edit: it is in history, it survives
save/reopen, and undo removes it exactly — restoring the pre-offset
constraint set, not an approximation of it.

## Editing dimensions

Edit any driven dimension (a radius, a distance):

- The solver re-solves from the edited value.
- A FullyConstrained sketch stays FullyConstrained — determinism is the
  contract (see the solver diagnostics page for why).
- Downstream consumers — the extrude profile, the measured area — update
  from the edited sketch. The frozen specimen's arithmetic is the
  regression anchor: a 120 × 80 plate with the two Ø20 holes and a 40 ×
  20 slot has area 8378.584 mm² and extrudes to 125,678.76 mm³; widening
  the plate to 150 re-solves to 161,678.76 mm³. If those numbers move
  without an edit, something is wrong — and the test suite would fail
  before you ever saw it.

## Undo and redo: what is covered

| Action | Undo restores |
|--------|---------------|
| Entity add/remove | The exact entity set and ids |
| Constraint add/remove | The constraint list **and** the solver state |
| Dimension edit | The previous value and the re-solved geometry |
| Offset/edit operations | The pre-operation document |
| Workbench continuity | Undo history survives session continuity — you can undo across a reopen |

The last row matters most in practice: undo is not reset by closing and
reopening your document. The history is part of the persisted state.

## Redo discipline

Redo mirrors undo one-for-one. A **new edit after undo truncates the redo
stack** — the standard, expected semantics: you chose a new direction,
so the abandoned branch is dropped rather than resurrected later
unexpectedly.

## Selection correctness

Editing begins with selecting the right thing. Selections resolve through
the display → buffer mapping so what you click is what gets edited — the
display layer cannot desynchronize from the editing layer. If a selection
ever looks wrong, the buffer contents (shown in the status line) are the
authoritative record.

## Persistence lifecycle (verified end to end)

The full loop, verified on the installed app:

1. Build a box; sketch on the workbench; solve; select; offset.
2. Workbench continuity holds across tab switches.
3. **Save As** to a native project file (with overwrite confirmation).
4. Close the app, relaunch, reopen.
5. The model regenerates; the sketch is restored **and editable** —
   constraint state, DOF, and undo history included.

This lifecycle is not aspirational: it is the acceptance test the
application ships against, with the registry rows to show for it.

## Related pages

- [Sketch solver diagnostics](/help/tutorials/sketch-solver-diagnostics)
- [Parametric editing](/help/tutorials/parametric)
- [Projects and recovery](/help/user-guide/projects)

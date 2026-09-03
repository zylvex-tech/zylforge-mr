# Tutorial: Recording an Evaluation as a Decision

This tutorial walks the real end-to-end decision flow: evaluate a part, record
the evaluation as a decision, then approve and release it through the kernel
authority.

## Before you start

- Run the **ZylForge desktop application**.
- A STEP model must be loaded (Engineering → Workbench).
- An **Engineer or Administrator** role must be set in the decision authority
  context (Engineering → Engineering Decisions & Release → Act as Engineer).

## Step 1 — Run an evaluation

Open **Engineering → Constraint Evaluation**. Author one or more typed
constraints (for example `mass < 500 g`), select a material, and press **Run
evaluation**. Note the overall verdict — SATISFIED, VIOLATED, or UNKNOWN.

> An **UNKNOWN** evaluation can be recorded, but it can **never be released** —
> insufficient evidence is not a release.

## Step 2 — Record the decision

In the Result section, enter a **Decision subject** (the goal/proposal this
decision records, e.g. "box-100x50x20 mass limit") and press **Record decision
(DRAFT)**. The kernel freezes this evaluation run and its evidence into a
hash-bound snapshot and stores a new decision in `DRAFT`.

You will see confirmation with the decision id.

## Step 3 — Open the Decision workspace

Open **Engineering → Engineering Decisions & Release**. The recorded decision is
listed as `DRAFT` with its subject and constraints.

## Step 4 — Submit, approve, release

1. Press **Submit** → the decision becomes `SUBMITTED`.
2. Press **Approve** → `APPROVED`.
3. Press **Release** → `RELEASED`.

Each transition is recorded in the tamper-evident audit chain. The recorded
actor role is written by the kernel from the **authority context**, never from
the payload.

> A decision released here is authoritative for its subject. It does **not**
> make geometry execute — executing geometry still requires its own separate
> approval flow.

## Step 5 — Verify

Press **Verify decision log**. If records are intact you will see a verified
message. Remember what that means:

`decision_verify` proves that the recorded decision and its frozen evidence
have not been altered since authorization/release. It does not prove that the
original engineering conclusion remains valid against changed project state.

## Example

A 6061-T6 part with volume 6000 mm³ evaluates `mass < 500 g` as SATISFIED.
Recording it as a decision and releasing it produces a `RELEASED` decision whose
frozen evidence says "16.2 g < 500 g". If you later re-measure a different
part, the old released decision is still intact (verify passes) but you must
re-evaluate to know whether the new geometry satisfies the limit.

## Troubleshooting

| Problem | Fix |
|---|---|
| "no human role is asserted" | Act as Engineer/Administrator in the Decision workspace first |
| Can't release an UNKNOWN decision | UNKNOWN evaluations cannot be released — re-evaluate with the needed facts/material |
| Actions denied despite a stored Administrator role | The live role is the authority context, not the stored record — set it there |

## Related

- [Engineering Decisions & Release](/help/concepts/engineering-decisions)
- [Decision states](/help/concepts/decision-states)
- [Decision verification](/help/concepts/decision-verification)
- [Evaluating a constraint](/help/tutorials/evaluating-constraints)

MEDIA PLACEHOLDER — SCREENSHOT:
A sequence showing the Constraint Evaluation Result section with the "Record
decision (DRAFT)" control, then the Decision workspace listing the DRAFT and
its Submit → Approve → Release buttons.

MEDIA: NOT REQUIRED for the worked example — text content.

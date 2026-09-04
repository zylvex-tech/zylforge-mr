# Engineering Decisions & Release

The **Engineering Decision & Release** capability (Engineering → Engineering
Decisions & Release in the application) is the durable, authoritative layer
that records an engineering decision and moves it through approval to release.
It closes the boundary that Phase 4 opened: evaluation produces a verdict and
evidence; this capability turns that into a **recorded, approved, released**
engineering truth that can be verified later.

## What it is

A kernel-authoritative record of *"this requirement (subject) was evaluated to
this verdict, on this evidence, and was decided/released by this role."* It
builds on the deterministic evaluation you already use in the Constraint
Evaluation workspace:

```text
Evaluation → durable Engineering Decision → authoritative Approval
          → Release state → historical verification
```

## Why it exists

Phase 4 could answer *"does my requirement appear satisfied by the available
evidence?"* but the answer was ephemeral. An engineer also needs to ask *"has
this requirement been formally decided and released, by whom, on what evidence,
and can that be checked later?"* Without a decision record there is no durable
engineering truth and no boundary an AI cannot cross to "release" something
itself.

## When to use it

- After running an evaluation whose verdict you want to record as a durable
  decision (from the Constraint Evaluation workspace: **Record decision**).
- When a requirement must be **approved** and **released** as authoritative.
- When you need to **verify** that a recorded decision has not been altered.

## Preconditions

1. Run the ZylForge desktop application (the decision authority runs natively).
2. Establish an **authority-context role** in the Decision workspace (Engineer
   or Administrator for submitting/approving/releasing; Operators can read).
3. Have an evaluation result to record (or a previously recorded decision to
   transition).

## Steps

1. **Evaluate** a subject in the Constraint Evaluation workspace.
2. **Record decision** — give it a subject name; the kernel freezes the
   evaluation + evidence and creates a `DRAFT`.
3. Open **Engineering → Engineering Decisions & Release**.
4. **Submit** the DRAFT → `SUBMITTED`.
5. **Approve** → `APPROVED`; or **Reject** → `REJECTED`.
6. **Release** an APPROVED decision → `RELEASED`.
7. **Verify** the decision log to confirm records are intact.

## Outputs

- A durable, hash-bound `EngineeringDecision` with its frozen evidence snapshot.
- A tamper-evident audit history of every transition.
- An integrity verification result.

## Engineering meaning

`RELEASED` means the engineering decision is **formally released as the
authoritative truth for its subject**. It is a lifecycle authority, distinct
from geometry-execution approval (a released decision does not make geometry
run). `UNKNOWN` evaluations can never be released: insufficient evidence is
not a release.

## Constraints and limitations

- Only the role currently held in the native **authority context** may
  transition decisions. A role written on an old record is an audit fact, not a
  live credential.
- Decisions bind to **one evaluation run** (its frozen snapshot), not to a live
  document that changes later.

## Project and source-revision linkage (Phase 7)

When a decision is recorded while a project is open, the kernel attaches the
decision to its **project** (the `.zylforge.json` project id) and to the
**source-geometry revision** it was evaluated against (the SHA-256 fingerprint
of the loaded STEP file, computed natively — never supplied by the renderer).
This linkage lives on the decision *envelope* (provenance metadata), never
inside the frozen snapshot, so it never weakens the hash-bound evidence or
`decision_verify`.

The Decision workspace shows a **source-revision badge** next to each decision:

- **matches current source revision** — the recorded fingerprint equals the
  currently loaded source.
- **source revision changed since this decision** — the loaded STEP differs from
  the one evaluated; re-evaluate before relying on the conclusion.
- **source revision not scoped** — the decision predates project scoping or no
  source is loaded.

The badge is an **advisory comparison only**. It never mutates the decision and
never stands in for the integrity check: `decision_verify` remains
cryptographic/historical verification, and a decision whose source changed
later still verifies as long as its frozen snapshot is unaltered.

## Errors and failure states

| Condition | Result |
|---|---|
| No authority role set | Transition denied (`DECISION_NO_HUMAN_ROLE`) |
| Role too low for the action | Denied (`DECISION_ROLE_DENIED`) |
| `UNKNOWN` evaluation | Release denied (`DECISION_UNKNOWN_CANNOT_RELEASE`) |
| Wrong state for the action | Denied (`DECISION_ILLEGAL_TRANSITION`) |
| Tampered record | `decision_verify` reports not verified |

## Troubleshooting

- **Can't release a decision.** Confirm the evaluation was not UNKNOWN and that
  an Engineer/Administrator role is set in the authority context.
- **A stored record says Administrator but actions are denied.** The live role
  comes from the authority context, not the record — establish the role there.

## Related features

- [Constraint Evaluation workspace](/help/concepts/evaluation-workspace)
- [Decision states](/help/concepts/decision-states)
- [Decision verification](/help/concepts/decision-verification)
- [AI cannot release](/help/concepts/ai-cannot-release)
- [Tutorial: recording an evaluation as a decision](/help/tutorials/recording-a-decision)

## Terminology

- **Authority context** — the native current role used to authorize decisions.
- **Decision snapshot** — the frozen evaluation + evidence of one run.
- **Audit chain** — the tamper-evident history of transitions.

MEDIA PLACEHOLDER — SCREENSHOT:
The Engineering Decisions & Release workspace showing a DRAFT decision being
submitted, approved, and released, with the authority-context role displayed
and the audit/history entries visible.

MEDIA: NOT REQUIRED for the error table — text/reference content.

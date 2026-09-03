# Decision States

An engineering decision moves through a small, deterministic state machine.
Each transition is authorized from the **authority context** (never from a
recorded role claim) and is appended to the tamper-evident audit chain.

## The states

| State | Meaning |
|---|---|
| `DRAFT` | A decision has been recorded from a frozen evaluation; nothing has been decided yet. |
| `SUBMITTED` | The decision has been submitted for review. |
| `APPROVED` | A reviewer approved the decision (still not released). |
| `REJECTED` | A reviewer rejected the decision — terminal. |
| `RELEASED` | The decision is formally released as authoritative for its subject. |
| `SUPERSEDED` | A released decision was superseded by a successor — terminal. |

## Legal transitions

```text
DRAFT      → SUBMITTED   (submit)
SUBMITTED  → APPROVED    (approve)
SUBMITTED  → REJECTED    (reject)
APPROVED   → RELEASED    (release)
RELEASED   → SUPERSEDED  (supersede)
```

`REJECTED` and `SUPERSEDED` are terminal. `RELEASED` may only transition to
`SUPERSEDED`.

## What the state machine prevents

- **UNKNOWN can never auto-release.** A decision whose frozen evaluation is
  `UNKNOWN` cannot be released — insufficient evidence is not a release.
- **AI cannot approve or release.** When no human role is present in the
  authority context, every transition is denied. An AI-proposed decision may be
  recorded as a candidate, but only an authorized human role can approve or
  release it.
- **Wrong-state actions are rejected.** You cannot approve a DRAFT directly, or
  release a SUBMITTED decision, etc.

## Roles

- Engineer / Administrator: submit, approve, reject, release.
- Administrator only: supersede.
- Operator: read and verify only — the kernel rejects mutating actions
  regardless of the UI.

## Errors

| Condition | Denial |
|---|---|
| No human role in the authority context | `DECISION_NO_HUMAN_ROLE` |
| Role too low | `DECISION_ROLE_DENIED` |
| Release of an UNKNOWN evaluation | `DECISION_UNKNOWN_CANNOT_RELEASE` |
| Action not legal in current state | `DECISION_ILLEGAL_TRANSITION` |

## Related

- [Engineering Decisions & Release](/help/concepts/engineering-decisions)
- [Approval & release authority](/help/concepts/approval-release-authority)
- [Decision verification](/help/concepts/decision-verification)
- [AI cannot release](/help/concepts/ai-cannot-release)

MEDIA PLACEHOLDER — DIAGRAM:
The decision state machine: DRAFT → SUBMITTED → APPROVED/REJECTED →
RELEASED/SUPERSEDED, with the actions (submit/approve/reject/release/supersede)
labelled on the arrows and the UNKNOWN-cannot-release guard highlighted.

MEDIA: NOT REQUIRED for the state table — text/reference content.

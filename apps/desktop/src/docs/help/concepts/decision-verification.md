# Decision Verification

Decision verification checks that a recorded engineering decision and its frozen
evidence have **not been altered** since they were recorded. It is historical
**integrity** verification — it does not re-run the evaluation and does not tell
you whether the original conclusion is still correct today.

## What `decision_verify` proves

`decision_verify` recomputes:

- the tamper-evident **audit chain** (every transition intact, in order);
- each decision's **frozen snapshot hash** (the recorded evidence is unaltered);
- that each decision's current state is consistent with its logged transitions.

If all pass, the recorded decisions are authentic and unaltered.

## The mandated wording

`decision_verify` proves that the recorded decision and its frozen evidence
have not been altered since authorization/release. It does not prove that the
original engineering conclusion remains valid against changed project state.

This distinction is deliberate and important:

- **Integrity** = *this record is the one that was authorized, and nothing in it
  was edited.*
- **Semantic validity** = *the engineering conclusion would still hold if we
  re-evaluated today against the current project state.*

`decision_verify` answers the first question only. A decision whose subject
geometry has since changed is still a genuine, unaltered historical decision —
and `decision_verify` will confirm it, without claiming it is still correct.

## Live re-evaluation is separate

To know whether a conclusion *still holds today*, you must re-run the evaluation
(Constraint Evaluation workspace → Run evaluation). That is a separate operation
and is not what `decision_verify` does. Never treat a verified record as proof
that a requirement is still satisfied under current conditions.

## When to use it

- To confirm a recorded decision has not been tampered with.
- Before relying on a historical record for an audit or review.
- To confirm the audit chain of transitions is intact.

## Troubleshooting

| Condition | Meaning |
|---|---|
| Verify fails | A record or the audit chain was altered after recording (or the store is corrupt) — the record cannot be trusted as-is. |
| Verify passes but the part changed | Expected: integrity is about the record, not current semantic truth. Re-evaluate to check today's state. |

## Related

- [Engineering Decisions & Release](/help/concepts/engineering-decisions)
- [Decision states](/help/concepts/decision-states)
- [Approval & release authority](/help/concepts/approval-release-authority)
- [Constraint Evaluation workspace](/help/concepts/evaluation-workspace)

MEDIA PLACEHOLDER — SCREENSHOT:
The Decision workspace verification result showing "Verified: N recorded
decision(s) are intact (integrity only)" with the mandated wording visible
beneath the Verify button.

MEDIA: NOT REQUIRED for the troubleshooting table — text/reference content.

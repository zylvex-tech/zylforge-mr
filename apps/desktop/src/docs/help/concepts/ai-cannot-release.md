# AI Cannot Release

ZylForge's engineering-release authority is deterministic and human-gated. AI
may help propose and evaluate, but **AI can never approve or release an
engineering decision**.

## What AI may do

- Propose an intent / candidate decision.
- Explain and assist.
- Invoke the deterministic evaluation mechanisms (which always run in the
  kernel).
- Produce an AI-proposed candidate decision (marked `AI-proposed` provenance).

## What AI must never do

- Forge an approval or impersonate an approver.
- Manufacture or alter engineering evidence.
- Self-approve or self-release.
- Transition a decision to `APPROVED` / `RELEASED` without an authorized human
  role.
- Bypass RBAC or the deterministic evaluation requirements.
- Convert an AI proposal directly into executable authority.

## How it is enforced

Enforcement lives in the **kernel/domain authority**, not in the UI and not in a
prompt:

- The acting role for every decision transition is read from the **native
  authority context** — an AI channel holds no human role.
- When no human role is asserted, every decision transition is denied
  (`DECISION_NO_HUMAN_ROLE`).
- AI-proposed candidates are recorded with their provenance flag, but only an
  authorized human role in the authority context can approve or release them.
- A released decision never mints a geometry-execution token, so an AI proposal
  cannot flow into executable geometry without the separate execution approval
  flow.

A button being hidden or a convention being stated is not the security boundary.
The kernel rejects the invalid transition deterministically.

## Related

- [Engineering Decisions & Release](/help/concepts/engineering-decisions)
- [Approval & release authority](/help/concepts/approval-release-authority)
- [Decision states](/help/concepts/decision-states)

MEDIA: NOT REQUIRED — text-only/reference content explaining the AI authority
boundary.

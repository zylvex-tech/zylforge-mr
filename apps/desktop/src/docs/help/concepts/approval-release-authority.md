# Approval & Release Authority

ZylForge separates two very different authorities. Confusing them is unsafe:

1. **Engineering Decision & Release Authority** (Phase 5) — decides whether an
   engineering requirement is *formally decided and released*. It is a
   **lifecycle-truth** authority: role-scoped, durable, audited.
2. **Geometry-execution Approval** (`ApprovalAuthority`) — authorizes a specific
   *geometry operation to run* (a plan + hashes, HMAC-signed, short-lived). It is
   a **machine-operation** authority.

They are not the same thing and are never merged.

## The decision/release authority

- The acting role is read from the **native authority context**, never from a
  payload or a stored record.
- Every transition is checked by the kernel state machine and appended to the
  tamper-evident audit chain.
- A released decision does **not** mint a geometry-execution token. Executing
  geometry always requires its own plan → approval flow.

## Roles and actions

| Action | Minimum role |
|---|---|
| Submit / Approve / Reject / Release | Engineer |
| Supersede | Administrator |
| Read / Verify | any (including Operator) |

Operators cannot submit, approve, reject, release, or supersede — the kernel
rejects these regardless of the UI.

## A recorded role is not a live credential

The role stored on a decision record is a **kernel-recorded audit fact** about a
validated transition. It is not a live credential. Live authority is only
established by a fresh authorization against the current authority context. If a
record was tampered with to claim `role = Administrator`, the kernel still
checks the actual authority context and rejects the action unless that role is
genuinely held.

## Release ≠ geometry execution

`RELEASED` means "this engineering decision is formally released as
authoritative truth for its subject." It does not mean geometry was approved to
run. A released decision never implicitly creates executable authority — the
geometry-execution `ApprovalAuthority` is a separate, explicit step.

## AI boundary

AI may propose and assist. AI cannot approve or release: without a human role in
the authority context, every decision transition is denied. See
[AI cannot release](/help/concepts/ai-cannot-release).

## Related

- [Engineering Decisions & Release](/help/concepts/engineering-decisions)
- [Decision states](/help/concepts/decision-states)
- [Decision verification](/help/concepts/decision-verification)

MEDIA PLACEHOLDER — DIAGRAM:
Two separate authority lanes: Engineering Decision & Release Authority
(role-scoped, durable, audited) beside Geometry-execution ApprovalAuthority
(HMAC plan+hashes, short TTL), with an explicit "no token crosses between them"
note.

MEDIA: NOT REQUIRED for the role table — text/reference content.

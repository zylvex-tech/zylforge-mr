# Education System Documentation

This document covers ZylForge's education system: governance model, RBAC, audit
chain, and institutional features.

## Overview

ZylForge's education system provides a complete platform for engineering education:
institution management, course creation, assignment workflows, student portfolios,
and grading.

## Governance Model

### Institution

An institution is the top-level entity:

- Has a name, domain, and branding.
- Contains users, courses, and licenses.
- Configures policies (AI usage, provenance requirements).

### Course

A course belongs to an institution:

- Has a name, code, and description.
- Contains assignments and students.
- Has its own settings and constraints.

### Assignment

An assignment belongs to a course:

- Has a title, description, and deadline.
- Defines constraints and rubric.
- Collects submissions from students.

## Role-Based Access Control (RBAC)

### Roles

| Role        | Permissions                              |
|-------------|------------------------------------------|
| Admin       | Manage users, courses, settings, audit   |
| Instructor  | Create courses, assignments, grade       |
| Student     | Complete assignments, build portfolios   |

### Permissions

Each role has specific permissions:

- **Admin**: `user.create`, `user.delete`, `course.create`, `course.delete`,
  `settings.edit`, `audit.view`.
- **Instructor**: `course.edit`, `assignment.create`, `assignment.grade`,
  `submission.view`.
- **Student**: `assignment.start`, `assignment.submit`, `portfolio.edit`.

## Audit Chain

Every action is recorded in an HMAC-keyed audit chain:

- User creation/modification.
- Course changes.
- Assignment creation/publication.
- Submission/grading actions.
- Policy changes.

The audit chain is tamper-proof: each entry is signed with an HMAC computed from
the previous entry.

## Provenance Tracking

ZylForge tracks the origin of every feature:

- **HumanAuthored**: Created entirely by a human.
- **AiProposedAccepted**: AI proposed, human accepted unchanged.
- **AiProposedEdited**: AI proposed, human edited.
- **FullyAiAuthored**: Created entirely by AI.

### Attestation

Students declare provenance when creating features. The kernel derives the final
origin from two flags:

- `ai_proposed`: Was the feature proposed by AI?
- `accepted_as_is`: Was the feature accepted without editing?

## Submission Workflow

1. Student starts an assignment.
2. Student creates geometry.
3. Student validates against constraints.
4. Student submits.
5. ZylForge captures validation report, topology digest, and provenance.
6. Instructor grades using the rubric.
7. Student receives grade and feedback.

## Licensing

### Seat-Based Licensing

- Student seats: Full modelling, AI, assignments.
- Instructor seats: All student features + grading.
- Admin seats: All features.

### Seat Management

Admins allocate, reassign, and monitor seats.

## Related Articles

- [Education User Guide](/help/user-guide/education)
- [Student Getting Started](/help/tutorials/student-start)
- [Instructor Getting Started](/help/tutorials/instructor-start)

## Media Placeholders

- `education-governance.png` — Governance model diagram
- `education-rbac.png` — RBAC permissions matrix
- `education-audit.png` — Audit chain
- `education-provenance.png` — Provenance tracking

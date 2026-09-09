# Student Assignments

This guide covers viewing and submitting assignments: requirements, deadlines, file
upload, and submission status.

## Overview

Assignments are tasks created by your instructor that you complete using ZylForge.
Each assignment has specific requirements, constraints, and a deadline.

## Viewing Assignments

1. Click **Assignments** in the sidebar.
2. The Assignment List shows all your assignments.
3. Click an assignment to view its details.

## Assignment Details

Each assignment shows:

- **Title**: The assignment name.
- **Description**: What you need to create.
- **Course**: The course this assignment belongs to.
- **Deadline**: When the assignment is due.
- **Status**: Not Started, In Progress, Submitted, or Graded.

## Requirements

Requirements define what your geometry must satisfy:

### Constraints

Validation rules that your geometry must pass:

```text
watertight = true
volume_min ≥ 1000 mm³
volume_max ≤ 100000 mm³
```

### Rubric

Grading criteria with point values:

| Criterion              | Points |
|------------------------|--------|
| Geometry Correctness   | 40     |
| Design Quality         | 30     |
| Provenance             | 20     |
| Documentation          | 10     |

## Working on Assignments

1. Click **Start Assignment**.
2. ZylForge creates a new project for the assignment.
3. Create geometry using the Modelling Panel or AI assistant.
4. Validate against assignment constraints.
5. Iterate until all constraints pass.

## Submission

### Submitting

1. Click **Submit Assignment**.
2. ZylForge runs validation one final time.
3. Captures topology digest and provenance.
4. Creates submission package.
5. Review the summary.
6. Click **Confirm Submission**.

### After Submission

- You cannot modify the geometry after submission.
- If you need to make changes, ask your instructor to return the submission.
- You can view your submission but not edit it.

### Resubmission

If your instructor returns the submission:

1. The status changes to "Returned".
2. You can modify the geometry.
3. Resubmit when ready.

## Grades

After grading:

1. The status changes to "Graded".
2. Your grade appears in the Assignment Panel.
3. Click **View Feedback** to see detailed comments.

## Common Issues

**Cannot submit**: Check that all constraints pass. Fix any validation failures.

**Deadline passed**: Contact your instructor to request an extension.

**Submission returned**: Read your instructor's feedback and make the requested changes.

## Related Articles

- [Student Workspace](/help/education/student-workspace)
- [Student Portfolio](/help/education/student-portfolio)
- [Validation](/help/user-guide/validation)

## Media Placeholders

- `assignments-list.png` — Assignment list
- `assignments-details.png` — Assignment details
- `assignments-constraints.png` — Assignment constraints
- `assignments-submit.png` — Submission dialog
- `assignments-grades.png` — Grades view

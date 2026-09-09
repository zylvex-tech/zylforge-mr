# Instructor Getting Started

This tutorial helps instructors get started with ZylForge: setting up courses,
creating assignments, managing students, and grading submissions.

## Overview

As an instructor, you use ZylForge to:

- Create and manage courses.
- Design assignments with specific constraints and rubrics.
- Monitor student progress.
- Grade submissions and provide feedback.
- Review student portfolios.

ZylForge's education system is designed for engineering courses where students create
3D geometry, validate it, and submit it for grading.

## Prerequisites

- ZylForge installed on your computer.
- An instructor account at your institution (set up by your admin).
- A course to manage.

## Your First Login

When you first launch ZylForge as an instructor:

1. The **Home** screen appears with your institution's branding.
2. The sidebar shows your **Courses** and **Assignments**.
3. You see an **Instructor Dashboard** button in the top-right corner.
4. The dashboard shows:
   - Active courses.
   - Pending submissions to grade.
   - Recent student activity.

## Creating a Course

To create a new course:

1. Go to **Instructor Dashboard → Courses**.
2. Click **Create Course**.
3. Fill in the course details:
   - **Name**: The course name (for example, "ME 301 — Mechanical Design").
   - **Code**: The course code (for example, "ME301").
   - **Description**: A brief description of the course.
   - **Semester**: The current semester.
   - **Enrollment**: How students enroll (manual, self-enrollment, or LMS sync).
4. Click **Create**.

The course appears in your Courses list and in the students' sidebar.

### Course Settings

After creating a course, configure its settings:

- **AI Policy**: Whether students can use the AI assistant, and to what extent.
- **Provenance Requirements**: Whether students must declare provenance for each feature.
- **Default Constraints**: Validation constraints that apply to all assignments in the
  course.
- **Grading Scale**: How points are distributed across rubric criteria.

## Enrolling Students

Students can enroll in your course through several methods:

### Manual Enrollment

1. Go to **Instructor Dashboard → Courses → [Course] → Students**.
2. Click **Add Student**.
3. Enter the student's email address or student ID.
4. Click **Add**.

### Self-Enrollment

1. Go to **Course Settings → Enrollment**.
2. Enable **Self-Enrollment**.
3. Share the enrollment code with your students.
4. Students enter the code in their ZylForge app to enroll.

### LMS Sync

If your institution uses an LMS (for example, Moodle, Canvas, Blackboard):

1. Go to **Course Settings → LMS Integration**.
2. Enter your LMS credentials.
3. ZylForge syncs enrollment from the LMS.

## Creating Assignments

To create a new assignment:

1. Go to **Instructor Dashboard → Assignments**.
2. Click **Create Assignment**.
3. Fill in the assignment details:
   - **Title**: The assignment title.
   - **Course**: The course this assignment belongs to.
   - **Description**: What students need to create.
   - **Deadline**: When the assignment is due.
   - **Constraints**: Validation rules the geometry must satisfy.
   - **Rubric**: Grading criteria and point distribution.
4. Click **Create**.

### Assignment Constraints

Constraints define what the student's geometry must satisfy. Common constraints:

```text
watertight = true
volume_min ≥ 1000 mm³
volume_max ≤ 100000 mm³
bbox_x_min ≥ 50 mm
face_count_min ≥ 6
```

Students must satisfy all constraints to submit.

### Assignment Rubric

The rubric defines how the assignment is graded. Each criterion has:

- **Name**: The criterion name (for example, "Geometry Correctness").
- **Description**: What the criterion evaluates.
- **Points**: How many points the criterion is worth.
- **Levels**: Performance levels (for example, Excellent, Good, Acceptable, Poor).

Example rubric:

| Criterion              | Points | Excellent (100%)      | Good (75%)           | Acceptable (50%)     | Poor (25%)          |
|------------------------|--------|-----------------------|----------------------|----------------------|---------------------|
| Geometry Correctness   | 40     | All constraints pass, clean geometry | All constraints pass, minor issues | Most constraints pass | Many constraints fail |
| Design Quality         | 30     | Efficient, well-documented | Good design, some documentation | Adequate design | Poor design |
| Provenance             | 20     | Honest, well-declared | Mostly honest | Some undeclared AI use | Significant undeclared AI use |
| Documentation          | 10     | Clear comments and notes | Some comments | Minimal comments | No comments |

### Publishing an Assignment

After creating an assignment:

1. Review the assignment details.
2. Click **Publish**.
3. The assignment appears in students' **Assignments** panel.
4. Students can now start working on it.

## Monitoring Student Progress

You can monitor student progress in real-time:

### Submission Status

1. Go to **Instructor Dashboard → Assignments → [Assignment]**.
2. The Assignment Panel shows:
   - Total enrolled students.
   - Students who have started.
   - Students who have submitted.
   - Students who have been graded.

### Individual Student Progress

1. Click a student's name in the Assignment Panel.
2. The Student Panel shows:
   - Current geometry (3D preview).
   - Feature history.
   - Validation status.
   - Provenance record.
   - Submission status.

### Activity Feed

The Activity Feed shows recent student activity:

- Features created or modified.
- Validation runs.
- AI assistant usage.
- Submissions.

## Grading Submissions

To grade a submission:

1. Go to **Instructor Dashboard → Assignments → [Assignment] → Submissions**.
2. Click a submission.
3. The Submission Panel shows:
   - The student's geometry (3D preview).
   - The feature history.
   - The validation report.
   - The provenance record.
   - The rubric.
4. For each rubric criterion:
   - Select the performance level.
   - Add comments.
5. Click **Submit Grade**.

The student receives a notification with their grade and feedback.

### Bulk Grading

To grade multiple submissions at once:

1. Go to **Instructor Dashboard → Assignments → [Assignment] → Submissions**.
2. Click **Bulk Grade**.
3. For each submission, select the rubric levels.
4. Click **Submit All Grades**.

### Returning Submissions

If a student needs to revise their work:

1. Go to the submission.
2. Click **Return to Student**.
3. Add a note explaining why.
4. The student can now modify and resubmit.

## Reviewing Student Portfolios

Student portfolios showcase their best work. To review portfolios:

1. Go to **Instructor Dashboard → Portfolios**.
2. Select a course.
3. The Portfolio Panel shows all student portfolios.
4. Click a portfolio to view it.
5. Each portfolio item shows:
   - 3D preview.
   - Feature history.
   - Validation report.
   - Provenance record.
   - Student's notes.

## Course Analytics

ZylForge provides analytics for your course:

### Assignment Analytics

- Average grade per assignment.
- Grade distribution histogram.
- Common validation failures.
- Average time to complete.
- AI usage statistics.

### Student Analytics

- Individual student progress.
- Feature creation patterns.
- Validation success rate.
- Provenance distribution.

### Course Analytics

- Overall course performance.
- Assignment completion rates.
- Student engagement metrics.

## Best Practices for Instructors

1. **Clear descriptions**: Write clear, detailed assignment descriptions.
2. **Reasonable constraints**: Set constraints that are achievable but challenging.
3. **Fair rubrics**: Design rubrics that reward understanding, not just compliance.
4. **Timely feedback**: Grade promptly and provide detailed feedback.
5. **AI policy**: Be clear about AI usage expectations.
6. **Iterative assignments**: Design assignments that encourage iteration.
7. **Portfolio emphasis**: Encourage students to build portfolios.

## Common Instructor Issues

**Students not appearing**: Check enrollment settings. Ensure students have accepted
the enrollment invitation.

**Constraints too strict**: If many students cannot satisfy the constraints, consider
loosening them.

**AI overuse**: If students rely too heavily on the AI, adjust the rubric to weight
provenance more heavily.

**Grading taking too long**: Use bulk grading and focus on the rubric criteria.

## Related Articles

- [Student Getting Started](/help/tutorials/student-start)
- [Admin Getting Started](/help/tutorials/admin-start)
- [Course Management](/help/education/course-management)
- [Assessment Tools](/help/education/assessment)
- [Validation Tutorial](/help/tutorials/validation)

## Media Placeholders

- `instructor-dashboard.png` — Instructor dashboard
- `instructor-create-course.png` — Course creation dialog
- `instructor-create-assignment.png` — Assignment creation dialog
- `instructor-rubric.png` — Rubric editor
- `instructor-submissions.png` — Submission list
- `instructor-grading.png` — Grading interface
- `instructor-analytics.png` — Course analytics dashboard
- `instructor-portfolio-review.png` — Portfolio review interface

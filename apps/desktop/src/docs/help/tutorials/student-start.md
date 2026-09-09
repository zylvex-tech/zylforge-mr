# Student Getting Started

This tutorial helps students get started with ZylForge: setting up your workspace,
completing your first assignment, and building your portfolio.

## Overview

ZylForge is used in educational institutions to teach engineering design, CAD
modelling, and manufacturing workflows. As a student, you will use ZylForge to:

- Complete assignments that involve creating 3D geometry.
- Submit your work for grading by your instructor.
- Build a portfolio of your engineering work.
- Learn industry-standard CAD workflows.

This tutorial walks you through the student experience from first login to portfolio
submission.

## Prerequisites

- ZylForge installed on your computer.
- An account at your institution (provided by your instructor or admin).
- A project folder on your computer for saving work.

## Your First Login

When you first launch ZylForge:

1. The **Home** screen appears.
2. You see your institution's branding (logo, colours).
3. The sidebar shows your **Courses** and **Assignments**.
4. The main area shows recent projects (empty on first login).

If your institution uses single sign-on (SSO), you may be prompted to log in through
your institution's identity provider. Otherwise, use the credentials provided by your
admin.

## Setting Up Your Workspace

Before starting work, configure your workspace:

1. Go to **Settings → Appearance**.
   - Choose dark or light theme.
   - Set your preferred units (millimeters by default).
2. Go to **Settings → Keyboard**.
   - Review the keyboard shortcuts.
   - Customize if needed.
3. Go to **Settings → AI**.
   - Configure your AI provider (if allowed by your institution).
   - Some institutions provide shared AI keys.

## Your First Assignment

Your instructor will create assignments that appear in your **Assignments** panel.
Each assignment has:

- **Title**: The name of the assignment.
- **Description**: What you need to create.
- **Deadline**: When the assignment is due.
- **Constraints**: Validation rules that your geometry must satisfy.
- **Rubric**: How your work will be graded.

### Viewing an Assignment

1. Click **Assignments** in the sidebar.
2. Click the assignment title.
3. The Assignment Panel shows:
   - Description and requirements.
   - Deadline and status (Not Started, In Progress, Submitted, Graded).
   - Constraints (for example, "watertight = true", "volume ≥ 1000 mm³").
   - Rubric criteria.

### Starting an Assignment

1. Click **Start Assignment**.
2. ZylForge creates a new project for the assignment.
3. The project is pre-configured with the assignment's constraints.
4. You can now create geometry.

### Working on an Assignment

Use the standard ZylForge workflow:

1. Create geometry using the Modelling Panel or AI assistant.
2. Validate your geometry against the assignment constraints.
3. Iterate until all constraints pass.
4. Add provenance information (declare how each feature was created).

### Submitting an Assignment

When your geometry is ready:

1. Click **Submit Assignment** in the Assignment Panel.
2. ZylForge:
   - Runs validation one final time.
   - Captures the topology digest.
   - Records the provenance for each feature.
   - Creates a submission package.
3. Review the submission summary.
4. Click **Confirm Submission**.

Once submitted, you cannot modify the geometry. If you need to make changes, ask
your instructor to return the submission.

## Your Portfolio

Your portfolio is a collection of your best work. It is used to showcase your skills
to instructors, peers, and potential employers.

### Adding Work to Your Portfolio

1. Go to **Portfolio** in the sidebar.
2. Click **Add to Portfolio**.
3. Select a project or document.
4. Add a title and description.
5. Choose visibility:
   - **Private**: Only you can see it.
   - **Institution**: Your instructors and peers can see it.
   - **Public**: Anyone with the link can see it.

### Portfolio Items

Each portfolio item includes:

- A 3D preview of the geometry.
- The feature history (how you created it).
- The validation report (proving the geometry meets constraints).
- The provenance record (showing how much was AI-assisted).
- Your notes and reflections.

### Exporting Your Portfolio

You can export your portfolio as:

- **STEP files**: For use in other CAD applications.
- **PDF report**: A formatted document with screenshots and descriptions.
- **Web page**: An interactive 3D viewer that can be shared online.

## Using the AI Assistant as a Student

The AI assistant is a powerful learning tool. You can use it to:

- **Learn concepts**: "What does the boolean subtract operation do?"
- **Get help with operations**: "How do I create a loft between two profiles?"
- **Generate geometry**: "Create a bracket with a 100×50×10 mm base and four 6 mm holes."
- **Validate your work**: "Check if this geometry is watertight."

### AI and Academic Integrity

Your institution's academic integrity policy applies to AI usage. In general:

- **Acceptable**: Using the AI to learn concepts, get suggestions, and validate work.
- **Unacceptable**: Having the AI do all the work without understanding it.

ZylForge tracks the provenance of every feature. Your instructor can see how much
of your work was AI-assisted. Be prepared to explain your design decisions.

### Provenance Declaration

When creating a feature, declare how it was created:

- **Human-authored**: You created it yourself.
- **AI-proposed, accepted**: The AI proposed it, you accepted it unchanged.
- **AI-proposed, edited**: The AI proposed it, you modified it.
- **Fully AI-authored**: The AI created it without your input.

Be honest about provenance. Your instructor values transparency.

## Understanding Grading

Your instructor grades your work based on the rubric. Common rubric criteria include:

- **Geometry correctness**: Does the geometry meet all constraints?
- **Design quality**: Is the geometry well-designed and efficient?
- **Provenance**: How much of the work was your own?
- **Documentation**: Did you include clear comments and notes?
- **Iteration**: Did you iterate and improve your design?

### Viewing Grades

1. Go to **Assignments** in the sidebar.
2. Click the assignment.
3. The Assignment Panel shows your grade and feedback.
4. Click **View Feedback** to see detailed comments from your instructor.

## Tips for Success

1. **Start early**: Don't wait until the deadline. ZylForge projects are iterative.
2. **Validate often**: Run validation after every significant change.
3. **Use the AI wisely**: Use it to learn, not to do everything for you.
4. **Document your work**: Add comments explaining your design decisions.
5. **Build your portfolio**: Add your best work to your portfolio.
6. **Ask for help**: Use the AI assistant, ask your instructor, or collaborate with peers.

## Common Student Issues

**Assignment not appearing**: Ask your instructor to verify that the assignment is
published and that you are enrolled in the course.

**Validation failing**: Read the error messages carefully. Common issues include
non-watertight geometry and volume constraints. See the [Validation Tutorial](/help/tutorials/validation).

**Submission rejected**: The submission may not meet all constraints. Fix the issues
and resubmit.

**AI not working**: Check your AI provider configuration in **Settings → AI**. Your
institution may need to provide API keys.

## Related Articles

- [Workspace Tutorial](/help/tutorials/workspace)
- [Validation Tutorial](/help/tutorials/validation)
- [AI Workflows](/help/tutorials/ai-workflows)
- [Student Assignments](/help/education/student-assignments)
- [Student Portfolio](/help/education/student-portfolio)
- [Instructor Getting Started](/help/tutorials/instructor-start)

## Media Placeholders

- `student-home.png` — Student home screen with courses and assignments
- `student-assignment.png` — Assignment details panel
- `student-workspace.png` — Student workspace with geometry
- `student-submit.png` — Submission confirmation dialog
- `student-portfolio.png` — Portfolio view with 3D previews
- `student-grades.png` — Grades and feedback view
- `student-ai-assistant.png` — AI assistant helping a student

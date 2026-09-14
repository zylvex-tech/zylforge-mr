# Education: Student Start

A comprehensive guide for students starting with ZylForge's education platform
— from enrollment and module selection to kernel-backed tasks, competency
badges, and building your engineering portfolio.

## Overview

ZylForge's education platform is built into the application itself. There is
no separate LMS, no cloud enrollment, and no external dependencies. When you
open the Education screen, you see all available learning modules, your
progress through them, and any completed exercises or quizzes.

This guide covers:

- How the education platform works
- Selecting and starting learning modules
- Completing kernel-backed tasks (hands-on exercises)
- Verification questions and how they work
- Building your engineering portfolio
- Understanding competency badges

## How the Education Platform Works

ZylForge's education platform is a **local-first, kernel-backed** learning
system. This means:

### Local-First

- All learning content is stored locally in the application
- Progress is saved to your local project database
- No internet connection is required for learning modules
- No account creation or enrollment is needed

### Kernel-Backed

- Hands-on exercises use the real OCCT geometry kernel
- When a module asks you to "build a 100×50×20 mm box," you actually build it
  in the viewport using the same tools a professional engineer uses
- Verification questions ask you to compute answers by hand, then the kernel
  confirms your calculation
- Quiz questions test your understanding of the concepts, not your ability to
  memorize facts

### Why This Approach?

Traditional engineering education separates theory from practice: you learn
concepts in a lecture, then apply them weeks later in a lab. ZylForge
integrates the two: every concept is immediately applied to real geometry,
and every exercise reinforces the theory.

This approach:

- **Reduces forgetting**: You apply concepts immediately, not weeks later
- **Builds confidence**: You see the results of your calculations in real geometry
- **Develops intuition**: You learn to estimate volumes, areas, and stresses
  before computing them exactly
- **Prepares for practice**: The tools you learn on are the same tools used
  in professional engineering

## Selecting a Learning Module

Open the Education screen from the left navigation rail. The screen shows:

1. **Module catalog**: All available learning modules, grouped by level
2. **Your progress**: Which modules you've started, completed, or not begun
3. **Competency badges**: Badges earned by completing modules and quizzes

### Module Levels

| Level | Description | Prerequisites |
|-------|-------------|---------------|
| **Beginner** | No prior CAD experience needed | None |
| **Intermediate** | Builds on beginner concepts | Completed at least 1 beginner module |
| **Advanced** | Professional-level topics | Completed relevant intermediate modules |

### Recommended Starting Points

| Your background | Start here |
|----------------|------------|
| No engineering experience | "CAD Sketching & Primitives" |
| Some CAD experience | "Core CAD Operations" |
| Engineering student | "CAD Sketching & Primitives" (for ZylForge-specific workflow) |
| Professional engineer | "STEP Import & Inspection" (to learn ZylForge's interface) |

## Starting a Module

Click a module card to open it. The module screen shows:

1. **Module info**: Title, description, estimated duration, level
2. **Steps**: The numbered lessons (5-8 per module)
3. **Progress**: Which steps you've completed
4. **Quiz**: The module's quiz (available after completing all steps)

### Module Steps

Each step contains:

- **Title**: The topic covered (e.g., "Extrusion," "Constraints," "Boolean")
- **Concept text**: 2-4 sentences explaining the engineering concept
- **Example**: A worked example with real numbers (optional)
- **Verification question**: A computation you perform by hand (optional)
- **Kernel task**: A hands-on exercise in the viewport (optional)

### Reading the Concept Text

The concept text is the core teaching content. Read it carefully — it explains
the "why" behind each operation, not just the "how." For example, the Extrusion
step explains:

> Extrusion sweeps a closed profile along a straight path perpendicular to its
> sketch plane, adding material equal to the profile area times the distance.
> The result is a prismatic solid whose volume is simply area × depth, which
> makes it easy to sanity-check by hand.

This teaches you:

- **What extrusion does**: Sweeps a profile along a path
- **How to compute the result**: Area × depth = volume
- **Why it matters**: Easy to verify by hand

### Working Through Examples

Each example shows a complete calculation with real numbers:

> A 100 × 50 mm rectangle has area 100 × 50 = 5,000 mm². Extruded 20 mm,
> its volume is 5,000 × 20 = 100,000 mm³.

Read the example, then try a similar calculation on your own. This builds the
mental arithmetic skills you need for engineering estimation.

## Verification Questions

Verification questions are the heart of ZylForge's education system. They ask
you to compute an answer by hand, then verify it against the kernel's
measurement.

### How Verification Works

1. **The question**: "Compute the volume of a Ø40 mm circle extruded 15 mm."
2. **Your calculation**: V = π × r² × h = π × 20² × 15 ≈ 18,849.56 mm³
3. **Enter your answer**: Type 18849.56 in the answer field
4. **System check**: The system compares your answer to the expected value
   within a tolerance (typically ±1 mm³)
5. **Feedback**: If correct, you see a green checkmark. If incorrect, you see
   a hint showing the correct calculation.

### Why Compute by Hand?

You might wonder: "Why compute by hand when the kernel can measure exactly?"

The answer is **engineering judgment**. Professional engineers need to:

- **Estimate quickly**: In meetings, you need to know if a part weighs 1 kg
  or 10 kg without running software
- **Spot errors**: If the kernel reports 188,495 mm³ instead of 18,849 mm³,
  you need to recognize that something is wrong (10× too large)
- **Design iteratively**: When exploring design options, you need quick
  estimates to compare alternatives before committing to detailed modelling
- **Communicate clearly**: Being able to say "this part is about 200 cm³"
  builds credibility with colleagues and clients

Verification questions train this judgment. After completing enough modules,
you will be able to estimate volumes, areas, and stresses for simple geometry
in your head.

### Tolerance

Verification questions accept answers within a tolerance. For volume questions,
the tolerance is typically ±1 mm³. For angle questions, ±0.1°. This accounts
for:

- **Rounding**: π ≈ 3.14159, but you might use 3.14
- **Hand calculation**: Slight differences in intermediate rounding
- **π precision**: Different calculators use different π precision

The tolerance is generous enough to accept reasonable hand calculations, but
tight enough to catch errors.

## Kernel-Backed Tasks

Kernel-backed tasks are hands-on exercises where you build real geometry in
the viewport. They are the most valuable part of the education platform.

### How Kernel Tasks Work

1. **The task prompt**: "Build a 100 × 50 × 20 mm box in the viewport, then
   confirm the kernel measures its volume as 100,000 mm³."
2. **You build the geometry**: Use the Modelling Panel to create the box
3. **Check the measurement**: The Measurement Panel shows the kernel's volume
4. **Confirm**: Click "Confirm" to record that you completed the task

### What You Learn

Kernel tasks teach you:

- **Workflow**: The plan → approve → execute workflow for geometry operations
- **Verification**: Checking the kernel's measurements against your expectations
- **Tool usage**: Using the Modelling Panel, Measurement Panel, and viewport
- **Error recognition**: What it looks like when something goes wrong

### Example Kernel Task

The Extrusion module includes this task:

```text
Build a 100 × 50 × 20 mm box in the viewport, then confirm the kernel
measures its volume as 100,000 mm³.

Hint: V = 100 × 50 × 20 = 100,000 mm³. The kernel builds the solid in
the isolated worker and measures it — you are not typing the answer.
```

To complete this task:

1. Open the Modelling Panel
2. Select "Box" operation
3. Enter: dx=100, dy=50, dz=20
4. Click "Plan Operation"
5. Review the plan (expected volume: 100,000 mm³)
6. Click "Approve & Build"
7. Check the Measurement Panel (volume should show 100,000 mm³)
8. Click "Confirm" in the task panel

The task is now marked as complete, and your progress is updated.

## Quizzes

Each module ends with a quiz (3-5 questions) that tests your understanding of
the module's concepts.

### Quiz Format

- **Multiple choice**: Select the correct answer from 4 options
- **Immediate feedback**: After answering, you see whether you were correct
  and an explanation of the right answer
- **No penalty**: You can retake the quiz as many times as you need
- **Score tracking**: Your best score is recorded

### Example Quiz Question

```text
A sketch on the XY plane sits at z = 0. Where does a point drawn at
(50, 25) sit in world coordinates?

A) (50, 25, 0)    ← Correct
B) (0, 0, 50)
C) (25, 50, 0)
D) (50, 0, 25)
```

After answering, the system explains:

> Correct. A point on the XY plane at z = 0 retains its x and y coordinates.
> The z-coordinate is the plane's elevation, which is 0 for the default XY
> plane.

## Competency Badges

Competency badges are awarded for completing modules and demonstrating mastery.
They are stored locally and can be exported as part of your engineering
portfolio.

### Badge Types

| Badge | Criteria |
|-------|----------|
| **Module Complete** | Completed all steps and quiz for a module |
| **Perfect Quiz** | Scored 100% on a module quiz |
| **Fast Learner** | Completed a module in under the estimated time |
| **Hands-On Master** | Completed all kernel tasks in a module |
| **Level Complete** | Completed all modules at a given level |
| **Streak** | Completed modules on consecutive days |

### Viewing Your Badges

Open the Education screen and click the **Badges** tab. Your earned badges
are displayed with:

- Badge icon and name
- Date earned
- Module it was earned for
- Your quiz score (if applicable)

## Building Your Engineering Portfolio

Your engineering portfolio is a record of your learning and accomplishments in
ZylForge. It includes:

- **Completed modules**: Which modules you've finished and your scores
- **Kernel tasks**: The geometry you built for each task
- **Verification answers**: Your hand calculations and their results
- **Badges**: The competency badges you've earned
- **Projects**: The engineering projects you've created

### Exporting Your Portfolio

You can export your portfolio as a PDF or HTML document:

1. Open the Education screen
2. Click **Export Portfolio**
3. Choose a format (PDF or HTML)
4. Save the file

The portfolio is useful for:

- **Job applications**: Demonstrating your CAD and engineering skills
- **Course credit**: Showing your instructor what you've completed
- **Personal reference**: Reviewing what you've learned

## Learning Tips

### Tip 1: Compute Before You Build

Always compute the expected answer by hand before building geometry. This
trains your estimation skills and helps you spot errors.

### Tip 2: Check Every Measurement

After building geometry, always check the Measurement Panel. Compare the
kernel's measurements to your expectations. If they don't match, investigate
why.

### Tip 3: Read the Concept Text

Don't skip the concept text to get to the exercises. The concept text explains
the "why" — the exercises teach the "how." You need both.

### Tip 4: Use the AI Assistant

If you're stuck on a concept, ask the AI assistant:

```text
Explain the difference between geometric constraints and dimensions in a sketch.
```

The AI can provide additional explanations, examples, and analogies.

### Tip 5: Take Breaks

Engineering learning is cognitively demanding. Take a 5-10 minute break after
each module. This helps consolidate what you've learned.

### Tip 6: Review Mistakes

When you get a quiz question wrong, don't just move on. Read the explanation,
understand why the correct answer is correct, and try to explain it to yourself
in your own words.

### Tip 7: Build Real Parts

The best way to learn is to build something you actually need. After completing
the beginner modules, try designing a real part — a phone stand, a bracket, a
gear. This applies everything you've learned in a meaningful context.

## Troubleshooting

### "Module not available"

Some modules may be locked if you haven't completed prerequisites. Complete
the required beginner modules first.

### "Kernel task failed"

The geometry operation failed. Check:

1. The kernel is connected (status bar)
2. Your parameters are valid (positive dimensions, reasonable values)
3. The error message for specific guidance

### "Verification answer rejected"

Your hand calculation didn't match the expected answer within tolerance. Check:

1. Your arithmetic (most errors are simple math mistakes)
2. Your units (mm vs cm, degrees vs radians)
3. The hint for the correct calculation

### "Quiz answer incorrect"

Read the explanation for the correct answer. If you still don't understand,
ask the AI assistant for help.

## Related Articles

- [Getting Started](/help/getting-started) — Installation and first steps
- [Your First Project](/help/tutorials/first-project) — Step-by-step project creation
- [Geometry Basics](/help/concepts/geometry-basics) — Understanding BREP solids
- [AI Assistant Tutorial](/help/tutorials/ai-assistant) — Using the AI engineer
- [Learning Modules Reference](/help/user-guide/learning-modules) — Complete module catalog

## Media Placeholders

- `student-start-education-screen.png` — The Education screen with module catalog
- `student-start-module-detail.png` — A module detail view with steps
- `student-start-verification.png` — A verification question with answer field
- `student-start-kernel-task.png` — A kernel-backed task in progress
- `student-start-quiz.png` — A quiz question with options
- `student-start-badges.png` — The badges collection view
- `student-start-portfolio.png` — The exported portfolio document

# Engineering Workflow Tutorial

This tutorial walks through the complete ZylForge engineering workflow — from initial
design intent through geometry creation, validation, provenance capture, and release
certificate generation.

## Overview

ZylForge's workflow is designed around the principle that every geometry change must
be intentional, reviewed, and recorded. The workflow has six phases:

1. **Design Intent**: Capture what the part needs to do.
2. **Geometry Authoring**: Create the geometry using modelling operations.
3. **Validation**: Check that the geometry meets engineering constraints.
4. **Provenance Capture**: Record who created what and how.
5. **Release**: Sign the geometry with an Ed25519 release certificate.
6. **Manufacturing Handoff**: Deliver the signed geometry to manufacturing.

Each phase produces artifacts that feed into the next phase. The entire workflow is
recorded in the document's feature history, making it fully auditable.

## Prerequisites

- ZylForge installed and running.
- Basic understanding of 3D geometry concepts.
- Familiarity with the workspace (see [Workspace Tutorial](/help/tutorials/workspace)).

## Design Intent

Before creating any geometry, capture the design intent. Design intent answers:

- What does this part need to do?
- What are the critical dimensions?
- What materials will it be made from?
- What manufacturing process will be used?
- What loads will it experience?

In ZylForge, you can capture design intent in two ways:

### Project Notes

Go to **File → Project Notes** and enter the design intent as free-form text. This
text is stored in the project's `zylforge.toml` file and is included in the release
certificate.

### AI-Assisted Intent

Open the AI assistant (`Ctrl+Space`) and describe the part in natural language:

```text
I need a mounting bracket for a 50mm diameter motor. The bracket should have:
- A circular hole for the motor shaft (20mm diameter)
- Four mounting holes at the corners (6mm diameter, 80mm × 60mm pattern)
- Wall thickness of at least 5mm
- Total height of 100mm
```

The AI assistant will parse this description and propose a sequence of modelling
operations. You review each operation before it is executed.

## Geometry Authoring

Geometry authoring is the process of creating the 3D model using ZylForge's modelling
operations. Each operation adds a new feature to the feature history.

### The Modelling Loop

The basic modelling loop is:

1. Choose an operation (extrude, boolean, fillet, etc.).
2. Set the parameters.
3. Click **Plan** to generate a plan.
4. Review the plan summary.
5. Click **Approve** to execute.
6. Inspect the result.
7. Repeat.

### Example: L-Bracket

Here is the workflow for creating a simple L-bracket:

**Step 1: Create the base plate**

1. Open the Modelling Panel (`M`).
2. Select **Extrude**.
3. Set profile: Rectangle, 100 × 50 mm.
4. Set direction: Z-axis.
5. Set distance: 10 mm.
6. Click **Plan** → Review → **Approve**.
7. Result: A flat plate, 100 × 50 × 10 mm.

**Step 2: Create the vertical arm**

1. Select **Extrude**.
2. Set profile: Rectangle, 10 × 50 mm.
3. Set direction: Z-axis.
4. Set distance: 80 mm.
5. Click **Plan** → Review → **Approve**.
6. Result: A vertical arm adjacent to the base plate.

**Step 3: Join the arm to the base**

1. Select **Boolean**.
2. Set kind: Union.
3. Set tool feature: Feature #2 (the vertical arm).
4. Click **Plan** → Review → **Approve**.
5. Result: A single L-shaped body.

**Step 4: Fillet the inner corner**

1. Select **Fillet**.
2. Set radius: 5 mm.
3. Select edges: The inner corner edge.
4. Click **Plan** → Review → **Approve**.
5. Result: The inner corner is rounded with a 5 mm fillet.

**Step 5: Add mounting holes**

1. Create a cylinder (radius 3 mm, height 20 mm) at each mounting location.
2. Boolean subtract each cylinder from the L-bracket.
3. Result: Four 6mm diameter through-holes.

### AI-Assisted Authoring

You can also use the AI assistant to create geometry:

```text
Create a box 100×50×10mm at the origin, then extrude a rectangle 10×50mm upward
by 80mm next to it. Union the two bodies and fillet the inner corner with a 5mm
radius. Then subtract four 3mm radius cylinders at the corners of an 80×60mm
pattern on the base plate.
```

The AI assistant will:

1. Parse the description into a sequence of operations.
2. Propose each operation one at a time.
3. Wait for your approval before executing.
4. Show the result after each operation.

## Validation Pipeline

After creating the geometry, run the validation pipeline:

1. Go to **Tools → Validate** or press `Ctrl+Shift+V`.
2. The Validation Panel shows the results.
3. Fix any failures (see [Validation Tutorial](/help/tutorials/validation)).
4. Re-run until all constraints pass.

### Recommended Constraints

For the L-bracket example:

```text
watertight = true
volume_min ≥ 50000 mm³
volume_max ≤ 200000 mm³
bbox_x_min ≥ 80 mm
bbox_z_min ≥ 80 mm
face_count_min ≥ 10
```

### AI-Assisted Validation

You can ask the AI assistant to validate:

```text
Check if this geometry is watertight and has a volume between 50,000 and 200,000 mm³.
```

The AI will run the validation tools and report the results.

## Provenance Capture

Provenance capture records who created each feature and how. ZylForge tracks four
origin categories:

| Origin                  | Description                                      |
|-------------------------|--------------------------------------------------|
| HumanAuthored           | The feature was created entirely by a human.     |
| AiProposedAccepted      | The AI proposed the feature, the human accepted it unchanged. |
| AiProposedEdited        | The AI proposed the feature, the human edited it. |
| FullyAiAuthored         | The feature was created entirely by the AI.      |

### Declaring Provenance

When creating a feature in the Modelling Panel, declare the provenance:

- **Human-authored**: Leave the checkboxes unchecked (default).
- **AI-proposed, accepted**: Check "AI proposed" and "Accepted as-is".
- **AI-proposed, edited**: Check "AI proposed" only.
- **Fully AI-authored**: Check "AI proposed" and "Fully AI-authored".

The provenance is recorded in the feature history and included in the release
certificate.

### Provenance in Education

In the education context, provenance is especially important. Instructors can see
how much of a student's work was AI-assisted and evaluate accordingly. The provenance
is included in the student's submission and cannot be altered after submission.

See the [Academic Provenance](/help/documentation/education) article for details.

## Release Certificate

After validation passes and provenance is captured, create a release certificate:

1. Go to **File → Create Release Certificate**.
2. Fill in the metadata:
   - Part number
   - Revision
   - Author
   - Approver
   - Notes
3. Click **Sign and Export**.

The release certificate includes:

- The STEP file with embedded Ed25519 signature.
- A QR code for verification.
- The validation report.
- The provenance records.
- The topology digest.

See the [Exporting Tutorial](/help/tutorials/exporting) for details.

## Manufacturing Handoff

The final step is delivering the signed geometry to manufacturing:

### For CNC Machining

1. Export the STEP file (already done as part of the release certificate).
2. Send the STEP file to the CNC programmer.
3. Include the QR code for verification.
4. The CNC programmer imports the STEP file into CAM software.

### For 3D Printing

1. Export as STL (see [Exporting Tutorial](/help/tutorials/exporting)).
2. Send the STL file to the 3D printing operator.
3. Include the QR code for verification.
4. The operator imports the STL into a slicer.

### For Sheet Metal

1. Export as STEP.
2. Send to the sheet metal software for unfolding.
3. Include the QR code for verification.

## Iteration Workflow

Engineering is iterative. You will often need to go back and change parameters based
on:

- Validation failures.
- Manufacturing feedback.
- Design review comments.
- Customer requirements changes.

ZylForge makes iteration easy:

1. Select the feature to change in the feature panel.
2. Edit the parameters in the Properties Panel.
3. ZylForge replays the feature history from that point forward.
4. The viewport updates to show the new geometry.
5. Re-run validation.
6. If everything passes, create a new release certificate (increment the revision).

### Topology Stability Across Iterations

If your iteration only changes dimensions (not the number of faces or edges), the
topology digest will remain the same. This is a useful check: if the topology digest
changes unexpectedly, you may have introduced a topological error.

## Team Collaboration

ZylForge supports team collaboration through:

- **Shared projects**: Store projects on a shared drive or version control system.
- **Feature history review**: Team members can review the feature history to understand
  the design intent.
- **Provenance tracking**: Each team member's contributions are recorded.
- **Release certificates**: Multiple team members can sign different parts of an
  assembly.

### Version Control

ZylForge projects are stored as files on disk, so they work naturally with version
control systems like Git:

```bash
git add my-project/
git commit -m "feat: add mounting holes to L-bracket"
git push
```

The feature history is stored as JSON, so diffs are human-readable.

## Compliance Workflow

For regulated industries (aerospace, medical, automotive), ZylForge's workflow provides
the audit trail needed for compliance:

1. **Design intent** is recorded in project notes.
2. **Every geometry change** is recorded in the feature history with provenance.
3. **Validation results** are recorded in the validation report.
4. **Release certificates** provide cryptographic proof of approval.
5. **QR codes** enable verification at any point in the supply chain.

The audit trail is tamper-proof: the HMAC-keyed audit chain in the kernel ensures
that no one can modify the history without detection.

## Related Articles

- [Workspace Tutorial](/help/tutorials/workspace)
- [Inspecting Geometry](/help/tutorials/inspecting-geometry)
- [Validation Tutorial](/help/tutorials/validation)
- [Exporting Tutorial](/help/tutorials/exporting)
- [AI Workflows](/help/tutorials/ai-workflows)
- [Parametric Design](/help/tutorials/parametric)

## Media Placeholders

- `workflow-overview.png` — Workflow phases diagram
- `workflow-design-intent.png` — Design intent capture dialog
- `workflow-modelling-loop.png` — Modelling loop flowchart
- `workflow-l-bracket-1.png` — L-bracket base plate
- `workflow-l-bracket-2.png` — L-bracket with vertical arm
- `workflow-l-bracket-3.png` — L-bracket after boolean union
- `workflow-l-bracket-4.png` — L-bracket with fillet
- `workflow-l-bracket-5.png` — L-bracket with mounting holes
- `workflow-validation.png` — Validation results for L-bracket
- `workflow-release.png` — Release certificate for L-bracket
- `workflow-iteration.png` — Iteration workflow diagram

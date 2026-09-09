# Parametric Design Tutorial

This tutorial covers parametric design in ZylForge: the feature history model,
parameter editing, model regeneration, and design intent capture.

## Overview

Parametric design is a modelling approach where the geometry is defined by parameters
— numerical values and choices that can be changed to produce different versions of
the same part. In ZylForge, every modelling operation stores its parameters in the
feature history. When you change a parameter, ZylForge replays the entire feature
history from that point forward, producing new geometry.

This approach has several advantages:

- **Design intent**: The parameters capture the designer's intent. A box with
  dimensions 100 × 50 × 25 mm is more meaningful than a raw B-Rep.
- **Easy iteration**: Changing a parameter is a single edit that propagates through
  the entire model.
- **Family of parts**: One document can represent an entire family of parts by varying
  the parameters.
- **Auditability**: The feature history records every change, who made it, and when.

## Prerequisites

- ZylForge installed and running.
- Familiarity with the workspace and Modelling Panel.
- A project with at least one body.

## Feature History Model

The feature history is an ordered list of features, where each feature represents
a modelling operation and its parameters. The history is the "recipe" that builds the
geometry.

### Feature Structure

Each feature in the history has:

```json
{
  "index": 0,
  "kind": "extrude_profile",
  "parameters": {
    "profile": { "shape": "rectangle", "width_mm": 100, "height_mm": 50 },
    "direction": [0, 0, 1],
    "distance_mm": 25
  },
  "label": "Extrude rectangle 100×50 along Z 25 mm",
  "origin": "HumanAuthored",
  "generated_refs": {
    "topology_digest": "a1b2c3d4...",
    "volume_mm3": 125000.0,
    "is_watertight": true
  }
}
```

The `generated_refs` field contains the engineering facts computed after the feature
was executed. These facts are used for validation and are included in the release
certificate.

### Feature Dependencies

Features can depend on earlier features. For example, a boolean operation depends on
the bodies created by earlier features. When you edit a feature, ZylForge replays all
features that depend on it.

ZylForge tracks dependencies automatically:

- **Extrude, Loft, Sweep, Revolve**: No dependencies (they create new bodies).
- **Translate**: Depends on the body being translated.
- **Fillet, Chamfer**: Depends on the body being modified.
- **Boolean**: Depends on both the base body and the tool body.

When you delete a feature, ZylForge checks if any later features depend on it. If
so, it warns you that the dependent features will also be deleted.

## Editing Parameters

To edit a feature's parameters:

1. Click the feature in the feature panel.
2. The Properties Panel shows the feature's parameters.
3. Edit the parameter values.
4. Press `Enter` or click **Apply**.
5. ZylForge replays the feature history from the edited feature forward.
6. The viewport updates to show the new geometry.

### Example: Changing Box Dimensions

Start with a box 100 × 50 × 25 mm:

```text
Feature #0: Extrude rectangle 100×50 along Z 25 mm
Volume: 125,000 mm³
```

Change the width from 100 to 150:

```text
Feature #0: Extrude rectangle 150×50 along Z 25 mm
Volume: 187,500 mm³
```

ZylForge replays the extrude operation with the new width and recomputes the volume.

### Example: Changing Fillet Radius

Start with a filleted box:

```text
Feature #0: Extrude rectangle 100×50 along Z 25 mm
Feature #1: Fillet all edges radius 5 mm
```

Change the fillet radius from 5 to 10:

```text
Feature #0: Extrude rectangle 100×50 along Z 25 mm
Feature #1: Fillet all edges radius 10 mm
```

ZylForge replays the fillet operation with the new radius. The geometry updates
in the viewport.

## Model Regeneration

Model regeneration is the process of replaying the feature history to produce new
geometry. ZylForge regenerates the model:

- After every parameter edit.
- After every feature insertion or deletion.
- After every feature reordering.

### How Regeneration Works

1. ZylForge starts with an empty model.
2. It replays each feature in order, executing the corresponding modelling operation.
3. After each feature, it computes the engineering facts (volume, watertightness,
   topology digest).
4. If a feature fails, the regeneration stops and the error is reported.

### Regeneration Performance

Regeneration is fast because the kernel optimises for replay:

- A simple model (10 features) regenerates in under 100 ms.
- A complex model (100 features) regenerates in under 1 second.
- A very complex model (1000 features) may take several seconds.

ZylForge shows a progress indicator during regeneration.

### Regeneration Failures

If a feature fails during regeneration:

1. The regeneration stops at the failed feature.
2. The viewport shows the geometry up to the last successful feature.
3. The failed feature is highlighted in red in the feature panel.
4. The error message appears in the Properties Panel.

Common causes of regeneration failure:

- **Invalid parameters**: A dimension is zero or negative.
- **Degenerate geometry**: A fillet radius is too large for the edge.
- **Boolean failure**: The tool body does not intersect the base body.

To fix a regeneration failure:

1. Click the failed feature.
2. Read the error message.
3. Edit the parameters to fix the issue.
4. ZylForge replays from the fixed feature forward.

## Dependent Features

When you edit a feature, all dependent features are replayed. This is both the
power and the risk of parametric design.

### Example: Dependent Features

```text
Feature #0: Extrude rectangle 100×50 along Z 25 mm (base plate)
Feature #1: Extrude rectangle 10×50 along Z 80 mm (vertical arm)
Feature #2: Boolean union of #0 and #1 (L-bracket)
Feature #3: Fillet inner corner radius 5 mm
```

If you change Feature #0's width from 100 to 120:

- Feature #0 is replayed (new base plate).
- Feature #1 is NOT replayed (it doesn't depend on #0).
- Feature #2 IS replayed (it depends on #0 and #1).
- Feature #3 IS replayed (it depends on #2).

The fillet may behave differently because the inner corner geometry has changed.

### Managing Dependencies

To understand dependencies:

1. Right-click a feature and select **View Dependencies**.
2. The Dependency Panel shows which features depend on this one and which features
   this one depends on.

To break a dependency:

1. Change the dependent feature to use a different input.
2. Or delete the dependent feature and recreate it.

## Topology Stability

Topology stability measures whether the topology of the geometry is consistent
across regenerations. If you replay the feature history multiple times and get the
same topology digest each time, the topology is stable.

### When Topology Changes

The topology can change when:

- A parameter crosses a threshold (for example, a fillet radius that collapses an
  edge to zero length).
- A boolean operation switches from subtract to union (different faces exposed).
- A feature's preconditions change (for example, a fillet on an edge that no longer
  exists after a parameter change).

### Checking Stability

To check topology stability:

1. Run **Tools → Inspect → Topology Digest**.
2. Note the digest.
3. Edit a parameter slightly (for example, change a dimension by 0.001 mm).
4. Run the digest again.
5. If the digest is the same, the topology is stable for that parameter range.

## Design Intent

Design intent is the reason behind each modelling decision. Capturing design intent
makes the model easier to understand, modify, and maintain.

### Naming Conventions

Use descriptive feature labels:

- Bad: "Extrude #1"
- Good: "Base plate 100×50×25 mm"
- Bad: "Boolean #2"
- Good: "Union arm to base plate"

ZylForge auto-generates labels from parameters, but you can override them by
right-clicking a feature and selecting **Rename**.

### Comments

Add comments to features to explain design decisions:

1. Right-click a feature.
2. Select **Add Comment**.
3. Enter the comment text.

Comments are stored in the feature history and are included in the release
certificate.

### Project Notes

Use the Project Notes (**File → Project Notes**) to capture high-level design intent:

- Part function
- Material requirements
- Manufacturing process
- Load conditions
- Critical dimensions

## Parametric Constraints

Parametric constraints are relationships between parameters. For example:

- "The wall thickness must be at least 5 mm."
- "The mounting holes must be symmetric about the center."
- "The fillet radius must be less than half the shortest edge."

ZylForge does not currently support parametric constraints in the traditional CAD
sense (where the solver adjusts parameters to satisfy constraints). Instead, you
capture constraints as validation rules and check them after each regeneration.

See the [Validation Tutorial](/help/tutorials/validation) for details.

## Dimension-Driven Design

Dimension-driven design is an approach where you start with the critical dimensions
and build the geometry to satisfy them.

### Example: Bracket Design

Requirements:

- Mounting hole spacing: 80 mm × 60 mm
- Wall thickness: 5 mm minimum
- Overall height: 100 mm

Design process:

1. Start with the mounting hole pattern (80 × 60 mm).
2. Add wall thickness (90 × 70 mm base).
3. Extrude to the required height (100 mm).
4. Add the mounting holes (6 mm diameter).
5. Validate the wall thickness constraint.

## Family of Parts

A family of parts is a set of parts that share the same feature history but have
different parameter values. In ZylForge, you can create a family of parts by:

1. Create the base document with the feature history.
2. Duplicate the document (**File → Duplicate**).
3. Edit the parameters in the duplicate.
4. Repeat for each variant.

### Example: Bracket Family

Base bracket: 100 × 50 × 25 mm, 4 mounting holes.

Variants:

- Small: 80 × 40 × 20 mm, 4 mounting holes.
- Large: 150 × 75 × 30 mm, 6 mounting holes.
- Heavy: 100 × 50 × 50 mm, 4 mounting holes, extra fillets.

Each variant is a separate document in the same project, sharing the same feature
history structure but with different parameter values.

## What-If Analysis

What-if analysis is the process of exploring how parameter changes affect the
geometry. ZylForge makes this easy:

1. Note the current parameters and engineering facts.
2. Change a parameter.
3. Observe the new engineering facts.
4. Repeat.

### Example: Exploring Fillet Radius

Start with a filleted box:

```text
Fillet radius: 5 mm → Volume: 123,456 mm³
Fillet radius: 10 mm → Volume: 121,234 mm³
Fillet radius: 15 mm → Volume: 118,789 mm³
```

The volume decreases as the fillet radius increases because the fillet removes
material.

## Best Practices

1. **Start simple**: Begin with basic shapes and add complexity gradually.
2. **Name features**: Use descriptive labels for features.
3. **Capture design intent**: Add comments and project notes.
4. **Validate often**: Run validation after every significant change.
5. **Check topology**: Verify topology stability across parameter changes.
6. **Use the AI assistant**: Let the AI propose operations, but always review them.
7. **Version control**: Store projects in Git for traceability.
8. **Release often**: Create release certificates at each milestone.

## Limitations

ZylForge's parametric design has some limitations:

- **No parametric constraints**: You cannot define relationships between parameters
  that the solver automatically satisfies.
- **No equations**: You cannot define parameters as mathematical expressions of other
  parameters.
- **No configurations**: You cannot switch between pre-defined parameter sets within
  a single document.
- **No external references**: You cannot reference geometry from other documents.

These limitations may be addressed in future versions.

## Related Articles

- [Workspace Tutorial](/help/tutorials/workspace)
- [Engineering Workflow](/help/tutorials/workflow)
- [Validation Tutorial](/help/tutorials/validation)
- [AI Workflows](/help/tutorials/ai-workflows)
- [User Guide: CAD](/help/user-guide/cad)
- [User Guide: Geometry](/help/user-guide/geometry)

## Media Placeholders

- `parametric-feature-history.png` — Feature panel with parametric features
- `parametric-edit-parameters.png` — Properties Panel with editable parameters
- `parametric-regeneration.png` — Model regeneration flowchart
- `parametric-dependencies.png` — Feature dependency graph
- `parametric-topology-stability.png` — Topology digest comparison
- `parametric-family.png` — Family of parts with different parameters
- `parametric-what-if.png` — What-if analysis table

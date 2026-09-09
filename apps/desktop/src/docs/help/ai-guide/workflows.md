# AI Workflows

This guide covers multi-step AI workflows: sequential operations, compound parts,
and design iteration.

## Overview

AI workflows are sequences of operations that the AI proposes to achieve a complex
goal. The AI breaks down complex descriptions into manageable steps.

## Sequential Operations

### Example: L-Bracket

```text
Create an L-bracket with a 100×50×10 mm base and a 10×50×80 mm arm.
```

The AI proposes:

1. Extrude rectangle 100×50 along Z 10 mm (base).
2. Extrude rectangle 10×50 along Z 80 mm (arm).
3. Boolean union of base and arm.
4. Fillet inner corner with 5 mm radius.

### Example: Drilled Plate

```text
Create a plate 200×100×10 mm with four 8 mm holes at the corners.
```

The AI proposes:

1. Extrude rectangle 200×100 along Z 10 mm.
2. Create cylinder at (10, 10, 0), radius 4, height 10.
3. Boolean subtract.
4. Repeat for remaining three corners.

## Compound Parts

Compound parts have multiple bodies that are not joined:

```text
Create a shaft (cylinder radius 10, length 200) and a bearing (cylinder radius 15,
length 30) at one end.
```

The AI creates two separate bodies.

## Design Iteration

### Iterating with AI

1. Describe the initial design.
2. Review and approve operations.
3. Ask for changes.
4. The AI proposes changes.
5. Review and approve.
6. Repeat.

### Example Iteration

Round 1: "Create a bracket with a 100×50×10 mm base."

Round 2: "Make the base 15 mm thick."

Round 3: "Add a 5 mm fillet to all edges."

Round 4: "Add two 6 mm mounting holes, 80 mm apart."

## AI-Assisted Validation

Ask the AI to validate:

```text
Check if this geometry is watertight and has a volume between 50,000 and 200,000 mm³.
```

## Best Practices

1. **Start simple**: Begin with basic shapes.
2. **Add complexity gradually**: Don't describe everything at once.
3. **Review each step**: Don't approve blindly.
4. **Provide feedback**: Tell the AI if something is wrong.
5. **Use iteration**: Refine through multiple rounds.

## Related Articles

- [AI Assistant](/help/ai-guide/assistant)
- [AI Actions](/help/ai-guide/actions)
- [AI Context](/help/ai-guide/context)

## Media Placeholders

- `workflows-sequential.png` — Sequential operations
- `workflows-compound.png` — Compound parts
- `workflows-iteration.png` — Design iteration

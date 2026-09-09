# Intent Parsing

This guide covers how ZylForge's AI parses natural language into structured
engineering operations.

## Overview

Intent parsing is the process of translating a user's natural language description
into a sequence of modelling operations. The AI model analyses the text and generates
tool calls that match the user's intent.

## How It Works

### Step 1: User Input

The user types a natural language description:

```text
Create a bracket with a 100×50×10 mm base and a 10×50×80 mm arm.
```

### Step 2: AI Analysis

The AI model analyses the text and identifies:

- **Entities**: Objects (bracket, base, arm).
- **Dimensions**: Numbers with units (100×50×10 mm, 10×50×80 mm).
- **Relationships**: How objects relate (base + arm = bracket).
- **Operations**: What modelling operations are needed (extrude, boolean).

### Step 3: Tool Call Generation

The AI generates tool calls:

```json
{
  "tool": "extrude_profile",
  "parameters": {
    "profile": { "shape": "rectangle", "width": 100, "height": 50 },
    "direction": [0, 0, 1],
    "distance": 10
  }
}
```

### Step 4: Validation

The frontend validates the tool calls:

- All required parameters present.
- Parameter values are valid.
- Operation is appropriate for the current model state.

### Step 5: Plan Generation

The kernel generates a plan with summary and approval token.

## Parsing Capabilities

### Dimensions

The AI can parse various dimension formats:

- `100×50×25 mm`
- `100 x 50 x 25`
- `100mm by 50mm by 25mm`
- `width 100, height 50, depth 25`

### Shapes

The AI recognises shape descriptions:

- `box`, `rectangle`, `block` → PrimitiveBox
- `cylinder`, `pipe`, `rod` → PrimitiveCylinder
- `extrude`, `push`, `pull` → ExtrudeProfile
- `fillet`, `round` → FilletActive
- `chamfer`, `bevel` → ChamferActive

### Operations

The AI recognises operation descriptions:

- `subtract`, `cut`, `remove` → Boolean subtract
- `union`, `join`, `combine` → Boolean union
- `intersect`, `overlap` → Boolean intersect
- `move`, `translate`, `shift` → Translate

### Positions

The AI can parse positions:

- `at the origin` → [0, 0, 0]
- `at (50, 30, 0)` → [50, 30, 0]
- `at the center of the top face` → calculated position

## Ambiguity Handling

When the user's description is ambiguous, the AI asks clarifying questions:

```text
User: Create a box and fillet it.
AI: What dimensions should the box be? And what fillet radius would you like?
```

## Context Awareness

The AI uses the current geometry state to inform its parsing:

- If there is already a body, `fillet` applies to that body.
- If there are multiple bodies, `boolean` asks which one to use.
- If a parameter is ambiguous, the AI uses the most recent context.

## Error Handling

### Invalid Parameters

If the AI generates invalid parameters:

- Zero or negative dimensions.
- Non-finite numbers.
- Invalid profiles.

The frontend rejects the tool call and asks the AI to try again.

### Unsupported Operations

If the user requests something beyond the AI's capabilities:

- Parametric constraints.
- Assembly mates.
- Simulation.

The AI explains the limitation and suggests alternatives.

## Best Practices for Users

1. **Be specific**: Include dimensions, positions, and operations.
2. **Use standard terms**: Box, cylinder, extrude, boolean, fillet, chamfer.
3. **Describe step by step**: "First create a box, then fillet the edges."
4. **Include units**: Always specify "mm" or other units.
5. **Review carefully**: The AI may misinterpret ambiguous descriptions.

## Related Articles

- [AI Assistant](/help/ai-guide/assistant)
- [AI Actions](/help/ai-guide/actions)
- [AI Context](/help/ai-guide/context)

## Media Placeholders

- `intent-parsing-flow.png` — Intent parsing flowchart
- `intent-entities.png` — Entity recognition
- `intent-tool-calls.png` — Generated tool calls

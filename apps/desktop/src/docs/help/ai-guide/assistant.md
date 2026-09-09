# AI Assistant

This guide covers the AI assistant in ZylForge: capabilities, limitations, and the
Socratic gatekeeper role.

## Overview

The AI assistant is an integrated chat interface that helps you create, modify, and
validate 3D geometry using natural language. It uses a tool-calling architecture where
the AI proposes operations, you review and approve them, and the kernel executes them.

## Capabilities

### Natural Language to Geometry

Describe geometry in plain English:

```text
Create a box 100×50×25 mm at the origin.
```

The AI proposes the appropriate modelling operation.

### Multi-Step Operations

Describe complex workflows:

```text
Create a bracket with a 100×50×10 mm base and a 10×50×80 mm arm. Fillet the
inner corner with a 5 mm radius. Add four 6 mm mounting holes at the corners.
```

The AI breaks this into a sequence of operations and proposes them one at a time.

### Validation

Ask the AI to validate geometry:

```text
Check if this geometry is watertight and has a volume between 50,000 and 200,000 mm³.
```

### Explanation

Ask the AI to explain concepts:

```text
What does the boolean subtract operation do?
```

## Limitations

- **No spatial reasoning**: The AI cannot "see" the 3D geometry. It relies on
  engineering facts (volume, topology).
- **No parametric constraints**: Cannot define relationships between parameters.
- **No assembly mates**: Cannot define how parts fit together.
- **FEA and CAM**: The AI can invoke FEA analysis and CAM toolpath generation
  as tool calls. CFD is not yet available.
- **Context window**: Long conversations may lose earlier context.

## Socratic Gatekeeper Role

The AI acts as a Socratic gatekeeper:

- **Asks questions**: "What is the purpose of this hole?"
- **Explains concepts**: "A boolean subtract removes material."
- **Validates assumptions**: "Are you sure the fillet radius should be 10 mm?"
- **Suggests alternatives**: "Consider a chamfer instead."

## Opening the AI Assistant

Press `Ctrl+Space` or click the AI icon in the bottom-right corner.

## Tool Calling

The AI has 27 engineering tools. Each tool call requires your approval.

## Best Practices

1. Be specific with dimensions.
2. Describe workflows step by step.
3. Review every proposal carefully.
4. Start simple, add complexity gradually.
5. Use the AI to learn, not just to execute.

## Related Articles

- [Intent Parsing](/help/ai-guide/intent)
- [AI Actions](/help/ai-guide/actions)
- [AI Workflows](/help/ai-guide/workflows)
- [AI Context](/help/ai-guide/context)

## Media Placeholders

- `ai-assistant-chat.png` — AI chat interface
- `ai-assistant-tools.png` — Available tools
- `ai-assistant-approval.png` — Approval workflow

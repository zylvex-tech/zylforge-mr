# AI Actions

This guide covers AI actions: tool calling, approval workflow, and execution
pipeline.

## Overview

AI actions are the engineering operations that the AI assistant proposes. Each action
goes through a pipeline: propose → validate → plan → approve → execute.

## Tool Calling

### Available Tools

| Tool                       | Description                              |
|----------------------------|------------------------------------------|
| `create_primitive_box`     | Create a box                             |
| `create_primitive_cylinder`| Create a cylinder                        |
| `translate_geometry`       | Move a body                              |
| `extrude_profile`          | Extrude a profile                        |
| `boolean_active`           | Boolean operation                        |
| `fillet_active`            | Round edges                              |
| `chamfer_active`           | Bevel edges                              |
| `loft_active`              | Loft between sections                    |
| `sweep_active`             | Sweep along a path                       |
| `revolve_active`           | Revolve around an axis                   |

### Tool Call Format

```json
{
  "tool": "create_primitive_box",
  "parameters": {
    "width": 100,
    "height": 50,
    "depth": 25
  }
}
```

## Approval Workflow

### Step 1: Proposal

The AI proposes an operation. You see a card with:

- Tool name.
- Parameters.
- Approve/Reject buttons.

### Step 2: Review

Review the parameters. Check:

- Are the dimensions correct?
- Is the operation appropriate?
- Does it match your intent?

### Step 3: Decision

- **Approve**: Execute the operation.
- **Reject**: Skip the operation. The AI may propose an alternative.

### Step 4: Execution

If approved, the kernel:

1. Verifies the approval token.
2. Executes the operation.
3. Computes engineering facts.
4. Returns the result.

### Step 5: Result

The viewport updates with the new geometry. The result appears in the conversation.

## Batch Approval

When the AI proposes multiple operations:

- **Approve All**: Approve all pending operations.
- **Reject All**: Reject all pending operations.
- **Review Each**: Approve or reject individually.

## Execution Pipeline

```text
User Message
    ↓
AI Model → Tool Calls
    ↓
Frontend Validation
    ↓
Kernel Planning (summary + approval token)
    ↓
User Approval
    ↓
Kernel Execution
    ↓
Result (geometry + facts)
```

## Error Handling

### Validation Errors

If the frontend rejects a tool call:

- Missing parameters.
- Invalid parameter values.
- Wrong operation for model state.

The AI is notified and can propose an alternative.

### Execution Errors

If the kernel rejects an execution:

- Approval token mismatch.
- Geometry operation failure.

The error is reported to the user.

## Related Articles

- [AI Assistant](/help/ai-guide/assistant)
- [Intent Parsing](/help/ai-guide/intent)
- [AI Workflows](/help/ai-guide/workflows)

## Media Placeholders

- `actions-tool-call.png` — Tool call card
- `actions-approval.png` — Approval dialog
- `actions-pipeline.png` — Execution pipeline

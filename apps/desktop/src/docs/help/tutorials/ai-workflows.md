# AI Workflows Tutorial

This tutorial covers using ZylForge's AI assistant for multi-step engineering
workflows: natural language to geometry, tool calling, approval workflows, and
design iteration.

## Overview

ZylForge's AI assistant is an integrated chat interface that translates natural
language descriptions into engineering operations. It uses a tool-calling architecture
where the AI proposes operations, you review and approve them, and the kernel
executes them.

The AI assistant has 27 engineering tools:

| Tool                   | Description                                      |
|------------------------|--------------------------------------------------|
| `create_primitive_box` | Create a box with specified dimensions           |
| `create_primitive_cylinder` | Create a cylinder with specified radius and height |
| `create_primitive_sphere` | Create a sphere with specified radius          |
| `create_primitive_cone` | Create a cone with specified radii and height   |
| `create_primitive_torus` | Create a torus with specified radii            |
| `translate_geometry`   | Move a body by a vector                          |
| `extrude_profile`      | Extrude a closed profile along a direction       |
| `boolean_active`       | Boolean operation (subtract, union, intersect)   |
| `fillet_active`        | Round edges with a specified radius              |
| `chamfer_active`       | Bevel edges with a specified distance            |
| `loft_active`          | Blend between cross-section profiles             |
| `sweep_active`         | Sweep a profile along a path                     |
| `revolve_active`       | Rotate a profile around an axis                  |
| `hole_active`          | Drill a cylindrical hole                         |
| `shell_active`         | Hollow body with uniform wall thickness          |
| `draft_angle_active`   | Apply draft angle to faces                       |
| `rect_pattern_active`  | Rectangular grid pattern                         |
| `circ_pattern_active`  | Circular pattern around an axis                  |
| `mirror_active`        | Mirror across a plane                            |
| `scale_active`         | Uniform scale about origin                       |
| `rotate_active`        | Rotate around arbitrary axis                     |
| `offset_active`        | Offset all faces                                 |
| `sew_active`           | Heal topology gaps                               |
| `clean_active`         | Remove degenerate topology                       |
| `import_step`          | Import a STEP file                               |
| `plan_modelling_operation` | General-purpose modelling planner             |

The AI never executes operations without your explicit approval. Every operation
follows the plan → approve → execute workflow.

## Prerequisites

- ZylForge installed and running.
- An AI provider configured (see [AI Model Configuration](/help/ai-guide/model)).
- Basic understanding of modelling operations.

## AI Assistant Basics

### Opening the AI Assistant

Press `Ctrl+Space` or click the AI icon in the bottom-right corner to open the chat
panel. The panel shows:

- A text input at the bottom.
- The conversation history above.
- A toolbar at the top with model selection and settings.

### Sending a Message

Type your message in the text input and press `Enter` or click **Send**. The AI
processes your message and responds with:

- A text explanation of what it proposes to do.
- One or more tool calls (each proposing a modelling operation).

### Reviewing Tool Calls

Each tool call appears as a card in the conversation:

```text
┌─────────────────────────────────────────────┐
│  Tool: create_primitive_box                 │
│  Parameters:                                │
│    width: 100 mm                            │
│    height: 50 mm                            │
│    depth: 25 mm                             │
│  [Approve]  [Reject]                        │
└─────────────────────────────────────────────┘
```

Click **Approve** to execute the operation, or **Reject** to skip it.

### After Approval

After you approve a tool call:

1. The kernel executes the operation.
2. The geometry appears in the viewport.
3. The AI continues with the next step (if any).

## Natural Language Input

The AI assistant understands natural language descriptions of geometry. Here are
some examples:

### Simple Shapes

```text
Create a box 100×50×25 mm.
```

The AI proposes `create_primitive_box` with width=100, height=50, depth=25.

### Multiple Operations

```text
Create a box 100×50×25 mm, then fillet all edges with a 3 mm radius.
```

The AI proposes two operations in sequence:

1. `create_primitive_box` with the specified dimensions.
2. After approval, `fillet_active` with radius=3 and edges=all.

### Boolean Operations

```text
Create a box 100×50×25 mm, then subtract a cylinder with radius 10 mm and height 25 mm
from the center of the top face.
```

The AI proposes:

1. `create_primitive_box` with the specified dimensions.
2. `create_primitive_cylinder` at the center of the top face.
3. `boolean_active` with kind=subtract.

### Complex Descriptions

```text
I need an L-bracket: a base plate 100×50×10 mm, and a vertical arm 10×50×80 mm
attached to the left side. Fillet the inner corner with a 5 mm radius. Add four
6 mm mounting holes at the corners of an 80×60 mm pattern on the base plate.
```

The AI parses this into a sequence of operations and proposes them one at a time.

## Tool Calling Pipeline

The tool calling pipeline is the process by which the AI translates natural language
into engineering operations:

```text
User Message
    ↓
AI Model (LLM)
    ↓
Tool Calls (JSON)
    ↓
Validation (frontend)
    ↓
Plan Generation (kernel)
    ↓
User Approval
    ↓
Execution (kernel)
    ↓
Result (geometry + facts)
```

### Step 1: User Message

You type a natural language description of what you want.

### Step 2: AI Model

The AI model (LLM) processes the message and generates tool calls in JSON format.
The model is configured with the tool definitions, so it knows the parameters and
constraints of each tool.

### Step 3: Tool Calls

The AI outputs one or more tool calls. Each call has:

- A tool name (for example, `create_primitive_box`).
- Parameters (for example, `{"width": 100, "height": 50, "depth": 25}`).

### Step 4: Frontend Validation

The frontend validates the tool calls:

- All required parameters are present.
- Parameter values are valid (positive numbers, valid profiles, etc.).
- The operation is appropriate for the current model state.

### Step 5: Plan Generation

The frontend sends the validated operation to the kernel. The kernel generates a plan:

- A summary of what will happen.
- Engineering facts (expected volume, watertightness).
- An HMAC approval token.

### Step 6: User Approval

The plan is presented to you for approval. You review the summary and click Approve
or Reject.

### Step 7: Execution

If you approve, the kernel executes the operation. The geometry is created and the
viewport updates.

### Step 8: Result

The kernel returns the result:

- The new geometry (B-Rep).
- Engineering facts (volume, watertightness, topology digest).
- Provenance information (origin, assist tier).

## Approval Workflow

The approval workflow is the core of ZylForge's safety model. Every operation must
be approved by a human before it is executed.

### Why Approval is Required

- **Safety**: Prevents accidental geometry changes.
- **Traceability**: Every change is recorded with who approved it.
- **Compliance**: Regulatory requirements often mandate human approval.
- **Education**: Students must understand what they are approving.

### Approval Options

For each tool call, you can:

- **Approve**: Execute the operation as proposed.
- **Reject**: Skip the operation. The AI may propose an alternative.
- **Edit**: Modify the parameters before approving (not yet implemented).

### Batch Approval

When the AI proposes multiple operations, you can:

- **Approve All**: Approve all pending operations at once.
- **Reject All**: Reject all pending operations.
- **Review Each**: Approve or reject each operation individually.

## Multi-Step Operations

The AI assistant can propose multi-step operations — a sequence of tool calls that
build on each other.

### Example: L-Bracket

```text
Create an L-bracket with a 100×50×10 mm base and a 10×50×80 mm vertical arm.
```

The AI proposes:

1. Create the base plate (extrude rectangle 100×50 along Z 10 mm).
2. Create the vertical arm (extrude rectangle 10×50 along Z 80 mm).
3. Union the two bodies.
4. Fillet the inner corner (5 mm radius).

You approve each step in sequence.

### Example: Drilled Plate

```text
Create a plate 200×100×10 mm with four 8 mm holes at the corners, 10 mm from each edge.
```

The AI proposes:

1. Create the plate (extrude rectangle 200×100 along Z 10 mm).
2. Create cylinder at (10, 10, 0), radius 4, height 10.
3. Boolean subtract.
4. Create cylinder at (190, 10, 0), radius 4, height 10.
5. Boolean subtract.
6. Create cylinder at (10, 90, 0), radius 4, height 10.
7. Boolean subtract.
8. Create cylinder at (190, 90, 0), radius 4, height 10.
9. Boolean subtract.

## Compound Parts

A compound part is a part made up of multiple bodies. The AI assistant can create
compound parts by creating multiple bodies without joining them.

### Example: Assembly

```text
Create a shaft (cylinder radius 10, length 200) and a bearing (cylinder radius 15,
length 30) at one end of the shaft.
```

The AI proposes:

1. Create the shaft (cylinder radius 10, height 200).
2. Create the bearing (cylinder radius 15, height 30) at the shaft end.

The two bodies remain separate — they are not joined with a boolean.

## Design Iteration

Design iteration is the process of refining the geometry through multiple rounds of
changes. The AI assistant makes iteration easy.

### Iterating with AI

1. Describe the initial design.
2. Review and approve the operations.
3. Ask for changes: "Make the base plate thicker" or "Add a fillet to the outer edges."
4. The AI proposes the changes.
5. Review and approve.
6. Repeat until satisfied.

### Example Iteration

Round 1: "Create a bracket with a 100×50×10 mm base and a 10×50×80 mm arm."

Round 2: "Make the base plate 15 mm thick instead of 10."

Round 3: "Add a 5 mm fillet to all edges of the arm."

Round 4: "Add two 6 mm mounting holes on the base, 80 mm apart."

Each round builds on the previous geometry, modifying or adding features.

## AI-Assisted Validation

The AI assistant can also run validation:

```text
Check if this geometry is watertight and has a volume between 50,000 and 200,000 mm³.
```

The AI invokes the validation tools and reports the results.

## Context Management

The AI assistant maintains context across the conversation. It remembers:

- The current geometry state.
- Previous operations.
- Your preferences and constraints.

### Context Window

The AI's context window is limited. For very long conversations, earlier messages
may be dropped. If the AI seems to have forgotten something, remind it:

```text
Remember, the base plate should be 15 mm thick, not 10 mm.
```

### File Attachments

You can attach files to the conversation:

- **Images**: The AI can see images and describe what it sees.
- **STEP files**: The AI can import STEP files and work with the geometry.
- **Documents**: The AI can read text documents and extract requirements.

## Conversation History

The conversation history is saved with the project. You can:

- **Scroll up** to review previous operations.
- **Search** for specific messages.
- **Export** the conversation as a text file.

## AI Limitations

The AI assistant has limitations you should be aware of:

- **No spatial reasoning**: The AI cannot "see" the 3D geometry. It relies on the
  engineering facts (volume, topology) to understand the geometry.
- **No parametric constraints**: The AI cannot define relationships between parameters.
- **No assembly mates**: The AI cannot define how parts fit together.
- **FEA and CAM**: The AI can invoke FEA analysis and CAM toolpath generation.
  CFD is not yet available.
- **Tool set**: The AI uses 27 built-in tools. It cannot access plugin tools
  without explicit configuration.

## Prompt Best Practices

To get the best results from the AI assistant:

1. **Be specific**: "Create a box 100×50×25 mm" is better than "Make a box."
2. **Use dimensions**: Always include dimensions in your descriptions.
3. **Describe the workflow**: "First create a box, then fillet the edges" is better
   than "Make a filleted box."
4. **Review carefully**: Always review the AI's proposals before approving.
5. **Iterate**: Start simple and add complexity gradually.
6. **Ask questions**: "What operations are available?" or "How do I create a loft?"

## Related Articles

- [AI Assistant Overview](/help/ai-guide/assistant)
- [Intent Parsing](/help/ai-guide/intent)
- [AI Actions](/help/ai-guide/actions)
- [AI Context Management](/help/ai-guide/context)
- [Automation Tutorial](/help/tutorials/automation)
- [Engineering Workflow](/help/tutorials/workflow)

## Media Placeholders

- `ai-chat-panel.png` — AI chat panel interface
- `ai-tool-call.png` — Tool call card with approve/reject buttons
- `ai-multi-step.png` — Multi-step operation sequence
- `ai-iteration.png` — Design iteration conversation
- `ai-validation.png` — AI-assisted validation results
- `ai-pipeline.png` — Tool calling pipeline diagram

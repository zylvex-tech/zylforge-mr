# AI Assistant

This guide covers the AI assistant in ZylForge: chat interface, tool calling, model
selection, and context management.

## Overview

The AI assistant is an integrated chat interface that translates natural language
into engineering operations. It uses tool calling to interact with the kernel.

## Opening the AI Assistant

Press `Ctrl+Space` or click the AI icon in the bottom-right corner.

## Chat Interface

The chat panel shows:

- A text input at the bottom.
- Conversation history above.
- A toolbar with model selection and settings.

## Sending Messages

Type your message and press `Enter`. The AI responds with:

- A text explanation.
- One or more tool calls (proposing modelling operations).

## Tool Calling

The AI has 10 engineering tools:

| Tool                   | Description                              |
|------------------------|------------------------------------------|
| `create_primitive_box` | Create a box                             |
| `create_primitive_cylinder` | Create a cylinder                   |
| `translate_geometry`   | Move a body                              |
| `extrude_profile`      | Extrude a profile                        |
| `boolean_active`       | Boolean operation                        |
| `fillet_active`        | Round edges                              |
| `chamfer_active`       | Bevel edges                              |
| `loft_active`          | Loft between sections                    |
| `sweep_active`         | Sweep along a path                       |
| `revolve_active`       | Revolve around an axis                   |

## Approval Workflow

Every tool call requires your approval:

1. The AI proposes an operation.
2. You review the parameters.
3. Click **Approve** or **Reject**.
4. If approved, the kernel executes the operation.

## Model Selection

Go to **Settings → AI** to configure:

- **Provider**: OpenAI, Anthropic, Google, or custom.
- **Model**: The specific model to use.
- **API Key**: Your API key.
- **Temperature**: Creativity level (0.0–1.0).

## Context Management

The AI maintains context across the conversation:

- Current geometry state.
- Previous operations.
- Your preferences.

For long conversations, earlier messages may be dropped. Remind the AI if needed.

## File Attachments

Attach files to the conversation:

- **Images**: The AI can see and describe images.
- **STEP files**: The AI can import and work with geometry.
- **Documents**: The AI can read text documents.

## Limitations

- No spatial reasoning (relies on engineering facts).
- No parametric constraints.
- No assembly mates.
- No simulation.

## Best Practices

1. Be specific with dimensions.
2. Describe the workflow step by step.
3. Review every proposal carefully.
4. Start simple, add complexity gradually.

## Related Articles

- [AI Guide: Assistant](/help/ai-guide/assistant)
- [AI Workflows](/help/tutorials/ai-workflows)
- [Settings](/help/user-guide/settings)

## Media Placeholders

- `ai-chat-panel.png` — AI chat panel
- `ai-tool-call.png` — Tool call card
- `ai-settings.png` — AI settings

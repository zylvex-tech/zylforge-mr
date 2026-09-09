# AI Context Management

This guide covers context management: conversation history, file attachments, and
model state.

## Overview

Context management is how the AI assistant maintains awareness of the current
engineering session: what geometry exists, what operations have been performed,
and what the user's goals are.

## Conversation History

### Message Types

- **User messages**: Natural language input from the user.
- **Assistant messages**: AI responses with text and tool calls.
- **Tool results**: Results of executed tool calls.

### History Storage

The conversation history is stored in the chat store:

```typescript
interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];
}
```

### Context Window

The AI's context window is limited. For long conversations:

- Earlier messages may be dropped.
- The system prompt is always included.
- Recent messages are prioritised.

## Model State

The AI has access to the current model state:

- **Feature count**: How many features exist.
- **Body count**: How many bodies exist.
- **Available operations**: What operations are possible.
- **Engineering facts**: Volume, watertightness, topology digest.

The AI uses this context to:

- Propose appropriate operations.
- Avoid invalid operations.
- Reference existing geometry.

## File Attachments

### Images

Attach images to the conversation:

1. Click the attachment button.
2. Select an image file.
3. The AI can see and describe the image.

### STEP Files

Attach STEP files:

1. Click the attachment button.
2. Select a `.stp` or `.step` file.
3. The AI imports the geometry and can work with it.

### Text Files

Attach text files:

1. Click the attachment button.
2. Select a text file.
3. The AI reads the content.

## Context Strategies

### Reminding the AI

If the AI seems to have forgotten something:

```text
Remember, the base plate should be 15 mm thick, not 10 mm.
```

### Starting Fresh

If the context is too cluttered:

1. Click **New Conversation**.
2. Start with a clear description.

### Providing Context

Include relevant context in your messages:

```text
I'm designing a mounting bracket for a 50mm motor. The bracket needs four
6mm mounting holes at the corners of an 80×60mm pattern.
```

## Limitations

- **Context window size**: Long conversations lose earlier messages.
- **No visual context**: The AI cannot see the viewport; it relies on engineering facts.
- **No cross-conversation memory**: Each conversation starts fresh.

## Best Practices

1. **Be specific**: Include all relevant details in your messages.
2. **Provide context**: Describe the overall goal, not just the next step.
3. **Start fresh**: Begin a new conversation for unrelated tasks.
4. **Remind when needed**: If the AI seems confused, provide context.

## Related Articles

- [AI Assistant](/help/ai-guide/assistant)
- [Intent Parsing](/help/ai-guide/intent)
- [AI Model Configuration](/help/ai-guide/model)

## Media Placeholders

- `context-history.png` — Conversation history
- `context-attachments.png` — File attachments
- `context-model-state.png` — Model state context

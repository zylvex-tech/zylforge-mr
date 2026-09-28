# AI System Documentation

This document covers ZylForge's AI system: provider integration, tool calling
protocol, context management, and the Socratic gatekeeper role.

## Architecture

The AI system consists of:

- **Chat Store** (`chatStore.ts`): Manages conversation state and message history.
- **AI Engineer** (`AiEngineer.tsx`): Renders the chat interface.
- **Tool Definitions**: 26 engineering tools registered with the AI.
- **System Prompt**: Instructs the AI on its role and capabilities.

## Provider Integration

ZylForge supports three provider types (custom endpoints included):

| Provider type           | Credentials                  | Notes                                  |
|-------------------------|------------------------------|----------------------------------------|
| `ollama`                | not required                 | Local models                           |
| `openai-compatible`     | renderer-managed             | Any OpenAI-compatible endpoint + model |
| `anthropic-compatible`  | renderer-managed             | Any Anthropic-compatible endpoint      |

The model served by each endpoint is whatever the endpoint exposes — the app
does not hardcode vendor model names.

### Provider Configuration

```typescript
type AIProviderConfiguration = {
  id: string;
  displayName: string;
  type: "ollama" | "openai-compatible" | "anthropic-compatible";
  endpoint: string;   // HTTP(S) URL
  model: string;
  credentialStatus: "not_required" | "not_configured" | "configured" | "unknown";
  enabled: boolean;
};
```

## Tool Calling Protocol

### Tool Definitions

Each tool is defined with:

- Name.
- Description.
- Parameters (JSON Schema).
- Validation function.

### Tool Call Flow

1. User sends a message.
2. AI model generates tool calls (JSON).
3. Frontend validates tool calls.
4. Frontend sends to kernel for planning.
5. Kernel returns plan with approval token.
6. Frontend displays plan for approval.
7. User approves.
8. Frontend sends approval to kernel.
9. Kernel executes and returns result.
10. Result is added to conversation history.

### Registered Tools

26 tools are registered (`ENGINEERING_TOOLS` in `chatStore.ts`). The base ten:

| Tool                       | Description                              |
|----------------------------|------------------------------------------|
| `create_primitive_box`     | Create a box with dimensions             |
| `create_primitive_cylinder`| Create a cylinder with radius and height |
| `translate_geometry`       | Move a body by a vector                  |
| `extrude_profile`          | Extrude a profile along a direction      |
| `boolean_active`           | Boolean operation (subtract/union/intersect) |
| `fillet_active`            | Round edges with a radius                |
| `chamfer_active`           | Bevel edges with a distance              |
| `loft_active`              | Loft between cross-sections              |
| `sweep_active`             | Sweep profile along a path               |
| `revolve_active`           | Revolve profile around an axis           |

The remaining 16 cover holes, shells, patterns, mirror, work planes/axes, sphere/
cone/torus, scale/rotate/offset, sew/clean, and draft angle — see
[AI Assistant](/help/user-guide/ai).

## Context Management

### Conversation History

The chat store maintains the full conversation history:

```typescript
interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];
}
```

### Context Window

The AI's context window is limited. For long conversations, earlier messages may be
dropped. The system prompt and recent messages are always included.

### File Attachments

Users can attach files to the conversation:

- Images: Sent as base64-encoded data.
- STEP files: Imported and geometry facts extracted.
- Text files: Sent as plain text.

## System Prompt

The system prompt (`SYSTEM_PROMPT` in `chatStore.ts`) instructs the AI on its role.
Excerpt:

```text
You are the ZylForge Socratic engineering gatekeeper. Help the user turn an
engineering goal into a precise, measurable intent: ask one clarifying question
at a time, surface missing parameters, and keep every requirement numeric with
units. ...

Never claim a shape was built until the user approves the tool call and the
kernel confirms execution.
```

## Socratic Gatekeeper Role

The AI acts as a Socratic gatekeeper:

- **Asks questions**: "What is the purpose of this hole?"
- **Explains concepts**: "A boolean subtract removes material from the base body."
- **Validates assumptions**: "Are you sure the fillet radius should be 10 mm? The
  edge is only 15 mm long."
- **Suggests alternatives**: "Instead of a fillet, consider a chamfer for a sharper
  edge."

## Multi-Provider Support

ZylForge can use different providers for different tasks:

- **Chat**: OpenAI GPT-4o for fast responses.
- **Complex reasoning**: Anthropic Claude 3.5 Sonnet for complex geometry.
- **Local**: Self-hosted model for air-gapped environments.

## Streaming

Streaming responses are displayed incrementally as the AI generates them. This
provides a better user experience for long responses.

## Error Handling

Common AI errors:

- **API key invalid**: Check **Settings → AI**.
- **Rate limited**: Wait and retry.
- **Context too long**: Start a new conversation.
- **Tool call invalid**: The AI proposed an invalid operation; reject and retry.

## Related Articles

- [AI Guide: Assistant](/help/ai-guide/assistant)
- [AI Guide: Intent](/help/ai-guide/intent)
- [AI Guide: Actions](/help/ai-guide/actions)
- [Product Overview](/help/documentation/product)

# AI Commands

A comprehensive reference for all AI-related commands in ZylForge — opening
the assistant, managing conversations, approving tool calls, and configuring
AI settings.

## Overview

ZylForge's AI engineer is accessed through the AI panel in the Engineering
Workbench. This reference covers every command, shortcut, and setting related
to the AI assistant.

## Opening the AI Assistant

| Command | Shortcut | Description |
|---------|----------|-------------|
| Toggle AI | `Ctrl+Space` | Open or close the AI assistant panel |
| Open AI | — | Open the AI panel from the sidebar |
| Focus AI | — | Move focus to the AI input field |

### From the Command Palette

1. Press `Ctrl+K` to open the command palette
2. Type "AI" to filter AI-related commands
3. Select the desired command

Available commands:

- **Open AI Assistant**: Opens the AI panel
- **New AI Chat**: Creates a new chat session
- **Clear AI History**: Clears the current session's messages
- **Export AI Chat**: Exports the current session as Markdown or JSON
- **Copy AI Chat**: Copies the current session to clipboard

## Chat Commands

### Sending Messages

| Command | Shortcut | Description |
|---------|----------|-------------|
| Send Message | `Enter` | Send the typed message to the AI |
| New Line | `Shift+Enter` | Add a newline without sending |
| Cancel | `Escape` | Cancel the current message or operation |

### Conversation Management

| Command | Description |
|---------|-------------|
| New Chat | Start a fresh conversation in a new session |
| Switch Chat | Switch to a different session from the sidebar |
| Rename Chat | Rename the current session |
| Delete Chat | Delete the current session |
| Copy Chat | Copy all messages to clipboard |
| Export Markdown | Export session as a Markdown file |
| Export JSON | Export session as a JSON file |

### Message Actions

Each assistant message has action buttons:

| Action | Icon | Description |
|--------|------|-------------|
| Copy message | 📋 | Copy the message text to clipboard |
| Copy code | 📄 | Copy code blocks from the message |
| Regenerate | 🔄 | Ask the AI to regenerate the response |

## Tool Calls

When the AI proposes a tool call, the following actions are available:

### Approval Actions

| Action | Shortcut | Description |
|--------|----------|-------------|
| Approve | `Enter` | Execute the proposed operation |
| Reject | `Escape` | Skip the proposed operation |
| Approve All | — | Approve all pending operations in sequence |
| Reject All | — | Reject all pending operations |

### Tool Call Display

A tool call card shows:

```text
┌─────────────────────────────────────────────────────┐
│ Tool: create_primitive_box                           │
│                                                      │
│ Parameters:                                          │
│   dx_mm: 100                                         │
│   dy_mm: 50                                          │
│   dz_mm: 20                                          │
│   units: "mm"                                        │
│                                                      │
│ Expected:                                            │
│   Volume: 100,000 mm³                                │
│   Faces: 6                                           │
│   Edges: 12                                          │
│                                                      │
│ [Approve]  [Reject]                                  │
└─────────────────────────────────────────────────────┘
```

### After Approval

When you approve a tool call:

1. The kernel receives the operation plan
2. The HMAC approval token is verified
3. The operation executes in an isolated OCCT worker
4. The kernel measures the result
5. The AI receives the measurement and reports it in the chat
6. The viewport updates with the new geometry

### After Rejection

When you reject a tool call:

1. The operation is not executed
2. The AI is informed of the rejection
3. The AI may propose an alternative or ask for clarification

## Multi-Step Operations

When the AI proposes a multi-step design:

```text
AI: I'll build this in three steps:
    1. Create the plate as a 200×100×10mm box
    2. Create four Ø6mm cylinders at the corners
    3. Subtract the cylinders from the plate

    Shall I start with step 1?
```

The AI issues one tool call at a time. After each approval:

1. The operation executes
2. The kernel measures the result
3. The AI reports the result and proposes the next step
4. You approve or reject the next step

This deliberate one-at-a-time flow ensures:

- You can inspect each result before proceeding
- You can stop at any point if the geometry isn't right
- Every operation is individually approved and recorded

## AI Settings

Access via **Settings → AI Provider**:

### Provider Settings

| Setting | Default | Description |
|---------|---------|-------------|
| Provider | (none) | Which AI provider to use (OpenAI, Anthropic, Ollama) |
| Model | (provider-dependent) | Which model to use |
| API Key | (empty) | Your provider's API key |
| Temperature | 0.7 | Response randomness (0.0 = deterministic, 1.0 = creative) |
| Max Tokens | 4096 | Maximum response length |
| Stream Responses | true | Whether to stream responses token-by-token |

### Provider-Specific Settings

**OpenAI:**
- Organization ID (optional)
- Project ID (optional)

**Anthropic:**
- API version (optional)

**Ollama:**
- Server URL (default: http://localhost:11434)
- Model name (e.g., llama3, mistral, codellama)

### Offline Mode

If no provider is configured:

- The AI operates in offline template mode
- Responses are generated from pre-built templates
- Tool calls are still fully functional
- Responses are labeled: "Preview mode: no AI provider configured"

## Chat Sessions

### Session Management

| Command | Description |
|---------|-------------|
| New Chat | Create a new session |
| Switch Chat | Click a session in the sidebar |
| Rename Chat | Right-click → Rename |
| Delete Chat | Right-click → Delete |
| Export Markdown | Right-click → Export as Markdown |
| Export JSON | Right-click → Export as JSON |

### Session Persistence

Sessions are persisted locally:

- **Metadata**: `zylforge-ai-sessions` in localStorage
- **Messages**: `zylforge-ai-chat-{sessionId}` in localStorage
- **Survives restarts**: Sessions persist across app restarts
- **Local only**: Not synced to the cloud

### Export Formats

**Markdown:**
```markdown
# Chat Session: Bracket Design
Created: 2026-09-06T10:30:00Z

## User
Create a 200×100×10mm plate with a Ø50mm hole.

## Assistant
I'll create the plate first, then subtract the hole.
[Tool call: create_primitive_box(200, 100, 10)]
...
```

**JSON:**
```json
{
  "id": "session-123",
  "title": "Bracket Design",
  "createdAt": "2026-09-06T10:30:00Z",
  "messages": [...]
}
```

## Keyboard Shortcuts Reference

### AI Panel

| Shortcut | Action |
|----------|--------|
| `Ctrl+Space` | Toggle AI panel |
| `Enter` | Send message (or approve tool call) |
| `Shift+Enter` | Newline in message |
| `Escape` | Cancel current operation |

### Tool Call Approval

| Shortcut | Action |
|----------|--------|
| `Enter` | Approve tool call |
| `Escape` | Reject tool call |
| `Tab` | Cycle between Approve/Reject buttons |

## Common Workflows

### Workflow 1: Create a Box

```text
You: Create a 100×50×20mm box
AI: [Tool call: create_primitive_box(100, 50, 20)]
You: [Approve]
AI: Box created. V=100,000 mm³, F=6, E=12.
```

### Workflow 2: Multi-Step Part

```text
You: I need a plate with four corner holes
AI: I'll build this in 3 steps:
    1. Create the plate (200×100×10mm)
    2. Create four Ø6mm cylinders
    3. Subtract the cylinders from the plate
    Start with step 1?
You: Yes
AI: [Tool call: create_primitive_box(200, 100, 10)]
You: [Approve]
AI: Plate created. V=200,000 mm³. Now step 2...
```

### Workflow 3: Modify Existing Geometry

```text
You: Fillet all edges of the active body with 3mm radius
AI: [Tool call: fillet_active(3, all)]
You: [Approve]
AI: Fillet applied. V=97,216 mm³, F=18, E=36.
```

## Troubleshooting

### "No AI provider configured"

Set up a provider in Settings → AI Provider, or use offline template mode.

### "Tool call failed: approval token invalid"

The HMAC token was invalid. Try:

1. Plan the operation again
2. Approve immediately after planning
3. Don't modify the model between planning and approval

### "AI response is empty"

The provider returned an empty response:

1. Check your API key
2. Check your API quota
3. Check the provider's service status

### "Streaming interrupted"

The stream was interrupted before completion:

1. Check your internet connection
2. Try again — streams are resilient to brief interruptions
3. Disable streaming in settings if the problem persists

## Related Articles

- [AI Assistant](/help/tutorials/ai-assistant) — Using the AI engineer
- [AI Guide](/help/ai-guide/assistant) — Deep dive into the AI assistant
- [AI Actions](/help/ai-guide/actions) — Detailed tool call reference
- [AI Workflows](/help/tutorials/ai-workflows) — Advanced AI workflows
- [Provider Setup](/help/ai-guide/assistant) — Configuring your AI provider

## Media Placeholders

- `ai-commands-panel.png` — The AI panel in the Engineering Workbench
- `ai-commands-tool-call.png` — A tool call card with Approve/Reject
- `ai-commands-sessions.png` — The chat session sidebar
- `ai-commands-settings.png` — The AI provider settings
- `ai-commands-export.png` — The export options
- `ai-commands-shortcuts.png` — Keyboard shortcuts reference

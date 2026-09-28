# Working with the AI Assistant

A complete guide to ZylForge's AI-powered engineering assistant — from provider
setup and first conversation to tool calls, project context injection, chat
sessions, and understanding the boundary between AI interpretation and
authoritative kernel results.

## Overview

The ZylForge AI engineer is a **Socratic gatekeeper**: it helps you turn an
engineering goal into a precise, measurable intent by asking clarifying
questions, surfacing missing parameters, and keeping every requirement numeric
with units. It can also request real geometry through kernel-executable tool
calls — but you always approve the tool call before the kernel builds anything.

Key characteristics:

- **Intent clarification**: The AI asks one question at a time to refine your goal
- **Tool calls**: Requests real geometry operations (box, cylinder, extrude, boolean, etc.)
- **User approval**: Every tool call requires your explicit approval before execution
- **Kernel authority**: The AI never claims a shape was built — the kernel does that
- **Project context**: The AI knows your current model state (available operations, topology)
- **Session management**: Multiple chat sessions with persistence and export

This guide covers:

- Setting up an AI provider (API keys, model selection)
- First conversation: describing an engineering intent
- Tool calls: how the AI requests real geometry
- Project context: what the AI knows about your model
- Chat sessions: creating, switching, exporting
- Offline mode: template responses when no provider is configured
- Understanding AI limitations and the kernel authority boundary

## Prerequisites

| Requirement | Details |
|-------------|---------|
| ZylForge desktop installed | The AI engineer is available in the desktop app |
| AI provider API key (optional) | For live AI conversations; not needed for offline template mode |
| Engineering Workbench open | The AI engineer is accessible from the workbench sidebar |

## The Core Flow

Every AI-assisted operation follows this five-step flow:

1. **Describe the goal** — for example, "create a box 100 × 50 × 20 mm" or
   "create a cylinder with radius 50 mm and height 200 mm".
2. **The model proposes a tool call** — the AI requests a kernel tool such as
   `create_primitive_box`, `create_primitive_cylinder`, or `translate_geometry`
   with concrete parameters.
3. **You approve** — the tool call card shows the exact arguments. Approving
   routes the request to the kernel planner.
4. **The kernel executes** — the plan is bound to an HMAC approval token,
   re-verified on execute, and run in the isolated OCCT worker.
5. **The viewport shows real geometry** — measured, provenance-stamped, not a
   mock.

```text
┌─────────────────────────────────────────────────────────────┐
│ You describe the goal                                        │
│ "Create a 100×50×20mm box with 3mm fillets"                 │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ AI proposes a tool call                                      │
│ { name: "create_primitive_box", arguments: { dx_mm: 100 } } │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ You review and approve                                       │
│ [Approve]  [Reject]                                          │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ Kernel executes in isolated OCCT worker                      │
│ HMAC approval token verified → geometry built → measured     │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ Viewport shows real geometry                                 │
│ V=100,000 mm³  Faces=6  Edges=12  Watertight=Yes            │
└─────────────────────────────────────────────────────────────┘
```

### Principles

- The AI **proposes**; the kernel **decides**.
- Nothing is built without your explicit approval.
- The AI never claims a shape was built — only the executed kernel result is
  shown as confirmed.
- Every operation is bound to an HMAC approval token that the kernel verifies
  before execution.
- The kernel's measurements are always authoritative.

## Provider Setup

### Supported Providers

ZylForge connects to external AI providers through your own API keys:

| Provider | Models | Setup |
|----------|--------|-------|
| OpenAI | GPT-4, GPT-4o, GPT-3.5-turbo | API key from platform.openai.com |
| Anthropic | Claude 3.5 Sonnet, Claude 3 Opus | API key from console.anthropic.com |
| Ollama (local) | Llama 3, Mistral, CodeLlama | Local Ollama server running |

### Configuring a Provider

1. Open **Settings → AI Provider** (click the gear icon in the top-right)
2. Select your provider from the dropdown
3. Enter your API key in the **API Key** field
4. Select a model from the **Model** dropdown
5. Set the **Temperature** (default: 0.7 — balanced between creative and precise)
6. Click **Test Connection** to verify the key works
7. Click **Save**

> Your API key is stored locally on your machine in ZylForge's credential vault.
> It is never sent to ZylForge's servers or any third party. The key is used
> only by the desktop app to communicate directly with your chosen provider.

### Provider Settings Reference

| Setting | Default | Description |
|---------|---------|-------------|
| Provider | (none) | Which AI provider to use |
| API Key | (empty) | Your provider's API key |
| Model | (provider-dependent) | Which model to use for conversations |
| Temperature | 0.7 | Controls response randomness (0.0 = deterministic, 1.0 = creative) |
| Max tokens | 4096 | Maximum response length |
| Stream responses | true | Whether to stream responses token-by-token |

### Offline Template Mode

If no provider is configured, the AI operates in **offline template mode**:

- Responses are generated from pre-built templates, not from a live model
- Tool calls are still functional — the templates can request geometry operations
- Responses are clearly labeled: "Preview mode: no AI provider configured"
- All other features (sessions, export, project context) work normally

> Offline mode is not a degraded experience — it is an honest fallback that
> provides real functionality without pretending to be something it is not.

## First Conversation

### Starting a Chat

1. Open the Engineering Workbench
2. Click the **AI** button in the sidebar (or press the AI shortcut)
3. The AI chat panel opens with a welcome message
4. Type your engineering intent in the message box

### Describing an Intent

The AI works best when you describe a concrete engineering goal with numeric
parameters:

**Good intent:**
```text
Create a 100mm × 50mm × 20mm aluminum plate with four 6mm holes at the corners, spaced 10mm from each edge.
```

**Vague intent (AI will ask clarifying questions):**
```text
I need a plate with some holes in it.
```

The AI will ask one question at a time to refine the vague intent:

```text
AI: What are the dimensions of the plate? (length, width, thickness)
You: 100mm by 50mm by 20mm
AI: How many holes, and what diameter?
You: Four 6mm holes
AI: Where should the holes be placed?
You: 10mm from each edge, at the four corners
AI: I'll build this in steps: (1) create the plate as a box, (2) create four
    cylindrical holes and subtract them. Shall I start with the plate?
```

### Multi-Step Design

For compound parts, the AI describes the full sequence first, then issues
tool calls one at a time:

```text
You: I need a bracket that holds a 50mm shaft with a mounting plate.
AI: What are the mounting plate dimensions?
You: 200mm × 100mm × 10mm
AI: Should the shaft hole go through the full plate thickness?
You: Yes, through-hole
AI: I'll build this in two steps:
    1. Create the plate as a 200×100×10mm box
    2. Subtract a Ø50mm cylinder through the center
    Shall I start with the plate?
You: Yes
AI: [Requests create_primitive_box tool call]
You: [Approve]
AI: Plate created. The kernel measured V=200,000 mm³. Now I'll create the
    hole. [Requests boolean_active tool call]
You: [Approve]
AI: Done. The bracket has a Ø50mm through-hole. V=180,365 mm³.
```

## Tool Calls

### Available Tools

26 tools are registered (`ENGINEERING_TOOLS` in `chatStore.ts`). The base ten:

| Tool | Description | Example prompt |
|------|-------------|----------------|
| `create_primitive_box` | Create a box at the origin | "Create a 100×50×20mm box" |
| `create_primitive_cylinder` | Create a cylinder on the Z axis | "Create a cylinder radius 50mm height 200mm" |
| `translate_geometry` | Move the active body by a vector | "Translate 100mm up" |
| `extrude_profile` | Extrude a closed profile along a direction | "Extrude a 50×30mm rectangle 20mm up" |
| `boolean_active` | Boolean union/subtract/intersect | "Subtract the hole from the plate" |
| `fillet_active` | Round selected edges | "Fillet all edges with 2mm radius" |
| `chamfer_active` | Bevel selected edges | "Chamfer the top edges with 1mm" |
| `loft_active` | Loft between cross-section profiles | "Loft a square to a circle" |
| `sweep_active` | Sweep a profile along a path | "Sweep a circle along a path" |
| `revolve_active` | Revolve a profile around an axis | "Revolve a rectangle 360° around Z" |

The other 16 cover holes, shells, patterns, mirror, work planes/axes, sphere/
cone/torus, scale/rotate/offset, sew/clean, and draft angle — see
[AI Assistant](/help/user-guide/ai).

### Tool Call Parameters

Each tool has specific parameters. Here are the most common:

**create_primitive_box:**
```json
{
  "dx_mm": 100,
  "dy_mm": 50,
  "dz_mm": 20,
  "units": "mm"
}
```

**create_primitive_cylinder:**
```json
{
  "r_mm": 50,
  "h_mm": 200,
  "units": "mm"
}
```

**boolean_active:**
```json
{
  "kind": "subtract",
  "tool_feature": "cylinder_1"
}
```

**fillet_active:**
```json
{
  "radius_mm": 3,
  "edges": { "edges": "all" }
}
```

### One Tool Call Per Request

The AI requests **one tool call per user message**. This is deliberate:

- Each operation requires individual approval
- The kernel executes one operation at a time
- You can inspect the result before approving the next operation

### Translating the Active Body

After a body exists, you can ask to move it:

```text
You: translate the active body 100 mm up
AI: [Proposes translate_geometry({dx_mm: 0, dy_mm: 0, dz_mm: 100})]
```

On approval, the kernel translates the document's active body in a fresh
isolated worker. The volume and topology remain identical — only the position
changes.

## Project Context

### What the AI Knows

Before each message, ZylForge injects your current project context into the
AI's system prompt:

| Context | What it tells the AI |
|---------|---------------------|
| Available operations | Which operations are valid given the current model state |
| Model fingerprint | The SHA-256 hash of the current model |
| Body summaries | Number of bodies, their types (box, cylinder, etc.) |
| Constraints | Any active constraints on the model |
| Feature count | How many operations have been applied |

### How Context Helps

With project context, the AI can:

- Suggest appropriate next operations (e.g., "you can now fillet the edges")
- Avoid suggesting operations that require a body when none exists
- Reference specific features by name or index
- Understand the current state of the model

### Context Refresh

The project context is refreshed **before each message**. This means the AI
always knows the current state of your model, even if you made changes since
the last message.

## Chat Sessions

### Creating a New Session

1. Click the **Chats** button in the AI panel header
2. Click **New Chat** in the session sidebar
3. A new session is created with a default title
4. Start typing to begin the conversation

### Session Features

| Feature | How to access |
|---------|---------------|
| Session list | Click **Chats** in the header |
| Switch sessions | Click a session in the sidebar |
| Rename session | Right-click session → Rename |
| Delete session | Right-click session → Delete |
| Export Markdown | Right-click session → Export as Markdown |
| Export JSON | Right-click session → Export as JSON |
| Copy chat | Click the copy button (📋) in the header |
| Copy response | Click the copy button on any assistant message |

### Session Persistence

Sessions are persisted locally:

- **Session metadata**: Stored in `zylforge-ai-sessions` in localStorage
- **Message history**: Stored per-session in `zylforge-ai-chat-{sessionId}`
- **Survives restarts**: Sessions persist across app restarts
- **Local only**: Sessions are not synced to the cloud

## Understanding AI Limitations

### The Kernel Authority Boundary

The AI interprets your intent and suggests operations, but the kernel is
**always authoritative**:

| AI says | Kernel says | Correct? |
|---------|-------------|----------|
| "The box is 100mm" | V=100,000 mm³ | Kernel ✓ |
| "The fillet radius is 3mm" | V=97,216 mm³ | Kernel ✓ |
| "The part has 6 faces" | face_count=18 | Kernel ✓ |

> Never trust the AI's numeric claims. Always verify against the kernel's
> measured results in the Measurement Panel.

### What the AI Cannot Do

- **Build geometry without approval**: Every tool call requires your approval
- **Access external services**: The AI cannot browse the web, send emails, etc.
- **Modify the kernel**: The AI suggests operations; the kernel executes them
- **Guarantee correctness**: The AI may misunderstand your intent
- **Replace engineering judgment**: The AI is a tool, not an engineer

### Common AI Mistakes

| Mistake | How to catch it |
|---------|-----------------|
| Wrong dimensions | Check tool call parameters before approving |
| Wrong operation | Read the operation description carefully |
| Missing parameters | Ask the AI to clarify |
| Hallucinated results | The kernel hasn't executed yet — reject the claim |

## Best Practices

### For Effective Conversations

1. **Be specific with dimensions**: "100mm × 50mm × 20mm" not "a medium plate"
2. **State the material**: "aluminum 6061-T6" not just "metal"
3. **Describe the full intent**: Include holes, fillets, chamfers upfront
4. **Ask for the sequence**: "What steps do you recommend?"
5. **Verify each step**: Check the Measurement Panel after each operation

### For Multi-Step Designs

1. **Describe the complete part first**: Give the AI the full picture
2. **Let the AI plan the sequence**: It will break the design into steps
3. **Approve one step at a time**: Don't rush through approvals
4. **Inspect after each step**: Verify measurements match expectations
5. **Save after significant changes**: Preserve your work

## Troubleshooting

### "No provider configured"

You haven't set up an AI provider. Either:
- Configure a provider in Settings → AI Provider
- Use offline template mode (works without a provider)

### "Tool call rejected by kernel"

The kernel rejected the tool call. Common reasons:
- The operation requires a body that doesn't exist (e.g., fillet with no body)
- The parameters are invalid (e.g., negative dimensions)
- The approval token was invalid

### "AI response is empty"

The provider returned an empty response. Check:
- Your API key is valid
- You haven't exceeded your API quota
- The provider's service is online

## API Reference

### ai_chat_send

Sends a message to the AI and receives a response.

```typescript
invokeCommand("ai_chat_send", {
  provider: "openai",
  model: "gpt-4",
  messages: [
    { role: "system", content: systemPromptWithContext },
    { role: "user", content: "Create a 100×50×20mm box" }
  ],
  temperature: 0.7,
  tools: ENGINEERING_TOOLS
})
```

### ai_chat_stream_start

Starts a streamed reply (same request shape as `ai_chat_send`); returns
`{ stream_id: string }`. Deltas then arrive as events; if the start is rejected
(for example, command unavailable), the store falls back to `ai_chat_send`.

```typescript
const { stream_id } = await invokeCommand("ai_chat_stream_start", { /* ChatSendRequest */ });

// Events (subscribe with listenFor from domain/ai/runtime):
// "ai://stream"            — each delta         { stream_id, delta }
// "ai://stream-done"       — streaming complete { stream_id, provider_id, model }
// "ai://stream-tool-call"  — a tool call arrived { stream_id, tool_call }
// "ai://stream-error"      — error occurred      { stream_id, error }
```

## Related Articles

- [AI Guide](/help/ai-guide/assistant) — Deep dive into the AI assistant
- [AI Workflows](/help/tutorials/ai-workflows) — Advanced AI engineering workflows
- [Tool Calls](/help/ai-guide/actions) — Detailed tool call reference
- [Project Context](/help/ai-guide/context) — How project context is built
- [CAD Operations](/help/user-guide/cad) — The 10 modelling operations
- [Validation Basics](/help/concepts/validation-basics) — How kernel results are checked

# Frontend APIs

This document covers ZylForge's frontend APIs: React components, domain logic,
and state management — all verified against the application source.

## Overview

The frontend is a React application with TypeScript. It communicates with the kernel
through Tauri's IPC mechanism, wrapped by `invokeCommand` / `listenFor`
(`apps/desktop/src/domain/ai/runtime.ts`).

## Domain Layer

### modelling.ts (`domain/modelling.ts`)

The modelling domain provides types and helpers for modelling operations:

```typescript
// Operation union (~25 variants — full definition at domain/modelling.ts:45)
type ModellingOperation =
  | { op: "extrude_profile"; profile: ProfileValue; vector_mm: Point3 }
  | { op: "boolean_active"; kind: BooleanKind; tool_feature: string }
  | { op: "fillet_active"; radius_mm: number; edges: EdgeSetValue }
  | { op: "chamfer_active"; distance_mm: number; edges: EdgeSetValue }
  // … hole_active, shell_active, rect_pattern_active, circ_pattern_active,
  //   mirror_active, create_work_plane, create_work_axis, create_sphere,
  //   scale_active, rotate_active, draft_angle, …
  ;

// Validation — returns the list of problems ([] means valid)
function validateModellingOperation(operation: ModellingOperation): string[];

// Available operations — filters a name list against the known op tags (sync)
function availableOpSet(names: string[]): Set<ModellingOperation["op"]>;
```

### ai/chatStore.ts (`domain/ai/chatStore.ts`)

The chat store manages AI conversation state (Zustand store `useChatStore`):

```typescript
type ChatStoreState = {
  messages: ChatMessage[];        // conversation history (client-side)
  streaming: boolean;
  streamId: string | null;
  provider: string | null;
  model: string | null;
  // …
  sendMessage: (text: string, options?: ChatSendOptions) => Promise<AiChatResponse | null>;
  sendStreaming: (text: string, options?: ChatSendOptions) => Promise<AiChatResponse | null>;
  resetSession: () => void;
  switchSession: (sessionId: string) => void;
  copyChat: () => void;
  exportChat: (format: "markdown" | "json") => void;
  // …
};
```

`sendMessage` → `ai_chat_send` (non-streaming). `sendStreaming` →
`ai_chat_stream_start` plus `ai://stream` / `ai://stream-done` /
`ai://stream-error` / `ai://stream-tool-call` events, falling back to
`ai_chat_send` when the stream start is rejected. History is the `messages`
field — there is no history IPC command.

### education/provenance.ts (`domain/education/provenance.ts`)

Provenance and assessment types for education workflows:

```typescript
type FeatureOrigin =
  | "human_authored"
  | "ai_proposed_accepted"
  | "ai_proposed_edited"
  | "imported"
  | "unrecorded";

type AssistTier = "full_autonomy" | "guided" | "hint_only" | "locked";

// Also exported: ProvenanceSummary, PolicyBreach, SubmissionEvaluation,
// AttestationVerdict, AttributionConfidence, ASSIST_TIERS, and helpers
// originLabel / tierLabel / parseEvaluation / parseVerdict / verdictLabel /
// attributionConfidence / aiShareLabel.
```

## Components

### ModellingPanel (`components/engineering/ModellingPanel.tsx`)

The Modelling Panel for creating geometry — takes the IPC wrapper as a prop:

```tsx
<ModellingPanel invoke={invokeCommand} />
```

(`ModellingPanel({ invoke }: { invoke: InvokeFn })`.)

### AiEngineer (`components/ai/AiEngineer.tsx`)

The AI assistant chat interface — takes no props:

```tsx
<AiEngineer />
```

### ConstraintEvaluationScreen (`components/engineering/ConstraintEvaluationScreen.tsx`)

The engineering-constraint evaluation screen — takes no props. It calls
`measure_constraints` to derive real facts from the loaded OCCT shape and
evaluates the authored constraint catalog against them.

### MarkdownHelpPanel (`components/help/MarkdownHelpPanel.tsx`)

The help article viewer:

```tsx
<MarkdownHelpPanel category="tutorials" topic="workspace" />
```

(`MarkdownHelpPanel({ category, topic, onNotFound })`.)

## State Management

ZylForge uses React's useState and useEffect for state management. The chat store
uses a custom store pattern (Zustand), with focused stores for other slices
(`gateStore`, `sessionStore`, `loadedShapeStore`, `notifications`, …).

## IPC Invocation

Renderer code calls kernel commands through the app's wrapper (Tauri `invoke`
under the hood; rejects with a typed error in browser previews):

```typescript
import { invokeCommand } from "../domain/ai/runtime";

// Registered command with its real argument shape.
// Note: `interop_export` is registered but has no UI caller yet (backend-only).
const base64 = await invokeCommand<string>("interop_export", {
  format: "stl",
  name: "bracket",
});
```

The full command catalog lives in [ZylForge API](/help/api/zylforge-api).

## Related Articles

- [ZylForge API](/help/api/zylforge-api)
- [Kernel Interfaces](/help/api/kernel-interfaces)
- [Developer Guide](/help/documentation/developer)

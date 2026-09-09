# Frontend APIs

This document covers ZylForge's frontend APIs: React components, domain logic,
and state management.

## Overview

The frontend is a React application with TypeScript. It communicates with the kernel
through Tauri's IPC mechanism.

## Domain Layer

### modelling.ts

The modelling domain provides types and helpers for modelling operations:

```typescript
// Operation types
type ModellingOperation =
  | { op: "extrude_profile"; profile: Profile; vector_mm: number[] }
  | { op: "boolean_active"; kind: BooleanKind; tool_feature: string }
  | { op: "fillet_active"; radius_mm: number; edges: EdgeSetValue }
  | { op: "chamfer_active"; distance_mm: number; edges: EdgeSetValue }
  | { op: "loft_active"; sections: Profile[] }
  | { op: "sweep_active"; profile: Profile; spine: Path }
  | { op: "revolve_active"; profile: Profile; axis_origin: number[]; axis_direction: number[]; angle_rad: number }
  | { op: "translate_active"; dx: number; dy: number; dz: number };

// Validation
function validateModellingOperation(op: ModellingOperation): string | null;

// Available operations
function availableOpSet(): Promise<Set<string>>;
```

### ai/chatStore.ts

The chat store manages AI conversation state:

```typescript
// Message type
interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  toolCalls?: ToolCall[];
}

// Send message
function sendMessage(message: string): Promise<void>;

// Get history
function getHistory(): Message[];
```

### provenance.ts

Provenance types for tracking feature origin:

```typescript
type OriginKind = "HumanAuthored" | "AiProposedAccepted" | "AiProposedEdited" | "FullyAiAuthored";

interface OriginWitness {
  kind: OriginKind;
  ai_proposed: boolean;
  accepted_as_is: boolean;
}
```

## Components

### ModellingPanel

The Modelling Panel for creating geometry:

```tsx
<ModellingPanel invoke={invoke} />
```

### AiEngineer

The AI assistant chat interface:

```tsx
<AiEngineer invoke={invoke} />
```

### ValidationPanel

The validation results panel:

```tsx
<ValidationPanel invoke={invoke} />
```

### MarkdownHelpPanel

The help article viewer:

```tsx
<MarkdownHelpPanel category="tutorials" topic="workspace" />
```

## State Management

ZylForge uses React's useState and useEffect for state management. The chat store
uses a custom store pattern.

## IPC Invocation

All kernel calls go through Tauri's invoke:

```typescript
const result = await invoke("model_create_feature", {
  kind: "PrimitiveBox",
  parameters: { width_mm: 100, height_mm: 50, depth_mm: 25 },
});
```

## Related Articles

- [ZylForge API](/help/api/zylforge-api)
- [Kernel Interfaces](/help/api/kernel-interfaces)
- [Developer Guide](/help/documentation/developer)

## Media Placeholders

- `frontend-architecture.png` — Frontend architecture
- `frontend-components.png` — Component hierarchy
- `frontend-state.png` — State management

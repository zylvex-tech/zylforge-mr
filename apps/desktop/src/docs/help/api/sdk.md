# SDK

**Status: no SDK is published.** Earlier drafts of this page described a
TypeScript client package — that package was never implemented. This page
documents the programmatic access that actually exists.

## What exists instead

| Need | Use |
|------|-----|
| Call ZylForge from the desktop renderer | `invokeCommand<T>(cmd, args)` — `apps/desktop/src/domain/ai/runtime.ts` |
| Call ZylForge from an external tool | [MCP Interface](/help/api/mcp-interfaces) (31 `zylforge_*` tools) |
| HTTP access on localhost | `zylforge-daemon` — 16 `/v1/*` routes on `127.0.0.1:8787` |
| Verify a released part offline | `zylforge-verify` CLI (`crates/release-verifier`) |

## Renderer usage (real)

```typescript
import { invokeCommand, listenFor } from "../domain/ai/runtime";

// Plan a modelling operation produced by the UI
const plan = await invokeCommand<string>("plan_modelling_operation", { operation });

// Evaluate constraints
const verdict = await invokeCommand<string>("constraint_evaluate", { /* payload */ });

// Start a streamed AI reply; deltas arrive on events
const { stream_id } = await invokeCommand<{ stream_id: string }>(
  "ai_chat_stream_start",
  { request },
);
```

`invokeCommand` wraps Tauri's `invoke` and rejects with a clear, typed error when
the app runs in a browser preview instead of the desktop webview. Command names
must match the registered list in `apps/desktop/src-tauri/src/main.rs` — see
[ZylForge API](/help/api/zylforge-api) for the catalog.

## External usage (real)

```json
{
  "mcpServers": {
    "zylforge": {
      "command": "node",
      "args": ["C:/Projects/zylforge-mr/mcp/zylforge-mcp/dist/index.js"],
      "env": { "ZYLFORGE_BRIDGE": "mock" }
    }
  }
}
```

```typescript
// Local daemon HTTP API (propose-only for mutations)
const res = await fetch("http://127.0.0.1:8787/v1/model/operations");
const operations = await res.json();
```

```bash
# Offline release verification
zylforge-verify --key release.pub --certificate cert.json --step part.step
```

## Types

TypeScript types for IPC payloads live in the application source
(`apps/desktop/src/domain/`, `apps/desktop/src/services/`) and are not shipped as a
package. Import them from source when working inside this repository.

## Error handling (real)

```typescript
import { errorMessage } from "../domain/ai/runtime";

try {
  await invokeCommand<string>("execute_geometry_operation", { approved });
} catch (error) {
  // Strings, Errors, and structured kernel errors all normalize here.
  console.error(errorMessage(error));
}
```

## Related Articles

- [ZylForge API](/help/api/zylforge-api)
- [Frontend APIs](/help/api/frontend-apis)
- [Automation APIs](/help/api/automation-apis)

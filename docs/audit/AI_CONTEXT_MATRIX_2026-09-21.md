# ZylForge — AI Context Matrix (21 September 2026)

## AI Architecture Overview

```
Settings → providerConfig (Zustand) → ai_capabilities (native) → ai_register_provider
                                                                      ↓
AIContextSidebar ─→ useChatStore.sendStreaming ─→ ai_chat_stream_start (Tauri IPC)
AiEngineer ───────→ useChatStore.sendStreaming ─→ ai_chat_stream_start (Tauri IPC)
                    (shared store — same conversation)
```

## AI Context by Route

| Route | What AI Receives | Context Quality |
|-------|-----------------|-----------------|
| /app/engineering/workbench | Route: "engineering / workbench" | ROUTE-ONLY |
| /app/engineering/evaluation | Route: "engineering / evaluation" | ROUTE-ONLY |
| /app/engineering/decisions | Route: "engineering / decisions" | ROUTE-ONLY |
| /app/engineering/modelling | Route: "engineering / modelling" | ROUTE-ONLY |
| /app/engineering/analysis | Route: "engineering / analysis" | ROUTE-ONLY |
| /app/engineering/manufacturing | Route: "engineering / manufacturing" | ROUTE-ONLY |
| /app/engineering/production | Route: "engineering / production" | ROUTE-ONLY |
| /app/engineering/assembly | Route: "engineering / assembly" | ROUTE-ONLY |
| /app/engineering/materials | Route: "engineering / materials" | ROUTE-ONLY |
| /app/engineering/machines | Route: "engineering / machines" | ROUTE-ONLY |
| /app/engineering/standards | Route: "engineering / standards" | ROUTE-ONLY |
| /app/engineering/viewport | Route: "engineering / viewport" | ROUTE-ONLY |
| /app/ai | Full AI Engineer UI | FULL (self-managed) |
| /app/education | Route: "education" | ROUTE-ONLY |
| /app/education/modules | Route: "education / modules" | ROUTE-ONLY |
| /app/learn | Route: "learn" | ROUTE-ONLY |
| /app/workspace | Route: "workspace" | ROUTE-ONLY |
| /app/projects | Route: "projects" | ROUTE-ONLY |
| /app/collaboration | Route: "collaboration" | ROUTE-ONLY |
| /app/institution | Route: "institution" | ROUTE-ONLY |
| /app/xr | Route: "xr" | ROUTE-ONLY |
| /app/integrations | Route: "integrations" | ROUTE-ONLY |
| /app/admin | Route: "admin" | ROUTE-ONLY |
| /app/settings | Route: "settings" | ROUTE-ONLY |
| /help/* | AI sidebar NOT rendered | NONE |

## AI Context Elements NOT Provided to Model

| Element | Available in App? | Sent to AI? | Notes |
|---------|-------------------|-------------|-------|
| Current route | Yes | Yes (URL parsed) | Only element sent |
| Current workspace | Yes (WorkspaceContext) | **NO** | Hard-coded "Local engineering workspace" |
| Current project | Yes (session state) | **NO** | Not included |
| Active geometry/shape | Yes (loadedShapeStore) | **NO** | Not included |
| Selected body | Yes (ViewportSelection) | **NO** | Hard-coded "None selected" |
| Selected face | Yes (ViewportSelection) | **NO** | Not included |
| Selected edge | Yes (ViewportSelection) | **NO** | Not included |
| Current operation | Yes (geometryOperation) | **NO** | Not included |
| Measurements | Yes (MeasurementPanel) | **NO** | Not included |
| Validation state | Yes (validationRecords) | **NO** | Not included |
| FEA model | Yes (FeaScreen) | **NO** | Not included |
| CAM setup | Yes (CamScreen) | **NO** | Not included |
| Manufacturing data | Yes (ManufacturingScreen) | **NO** | Not included |
| BOM | No | NO | Not implemented |
| Material | Yes (materials domain) | **NO** | Not included |
| Drawing | No | NO | Not implemented |
| Collaboration state | Yes (CollaborationPanel) | **NO** | Not included |
| Learn lesson content | Yes (LearnLessonView) | **NO** | Not included |
| Help article content | Yes (MarkdownHelpPanel) | **NO** | Not included |
| Errors visible | Yes (notifications) | **NO** | Not included |

## AI Provider Configuration

| Provider | Default Endpoint | Credential Storage | Connection Test |
|----------|-----------------|-------------------|-----------------|
| template-offline | (none) | (none needed) | Always "available" |
| openai-compatible | https://api.openai.com/v1 | Native OS credential store | test_ai_provider_connection |
| anthropic | https://api.anthropic.com/v1 | Native OS credential store | test_ai_provider_connection |
| local-ollama | http://127.0.0.1:11434 | Optional (none by default) | test_ai_provider_connection |

## AI Error Handling

| Error | How Surface | User Message |
|-------|------------|--------------|
| No provider configured | Sidebar: honest "No provider connected" | "Connect a provider in Settings → AI Providers" |
| Provider unavailable | Sidebar: "Provider registry unavailable" | Error from ai_capabilities |
| Send failure | chat.lastSendError in alert role | Provider-specific error message |
| Streaming error | Message kind="error" in chat thread | Provider-specific error |
| Invalid API key | testResult.message in Settings | Provider-specific error |
| Credential not stored | credentialStatusLabel | "Not configured" / "Configured" |

## AI Security

- ✅ API keys stored in native OS credential store, never in renderer
- ✅ Password input type for API key entry
- ✅ No raw secrets in DOM, logs, or localStorage
- ✅ credential_set passes secret directly to native store
- ✅ renderMarkdownSafe escapes all model text before rendering
- ✅ dangerouslySetInnerHTML only on sanitized markdown output

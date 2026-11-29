// ZylForge AI Copilot — the collapsible context sidebar rendered on every
// `/app/*` screen.
//
// This component is NOT a scaffold: it is wired to the same single source of
// truth and the same chat pipeline as the AI Engineer screen (`/app/ai`).
//   * Provider state comes from `useProviderConfigStore` (the store Settings
//     writes: endpoint/model/credential status), never a parallel path.
//   * Sending goes through `useChatStore.sendStreaming` → `ai_chat_stream_start`
//     (with an honest `ai_chat_send` fallback) — the identical commands the AI
//     Engineer uses, so the sidebar and the screen share one conversation and
//     one provider resolution path.
//   * The configured provider is pushed into the kernel registry by the store's
//     `refresh` (which calls `ai_register_provider`), so chat resolves by id.
//   * No OpenRouter- or provider-specific assumptions: any OpenAI-compatible
//     base URL/model saved in Settings is used as-is.

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { useChatStore, type ChatMessage } from "../domain/ai/chatStore";
import {
  credentialStatusLabel,
  useProviderConfigStore,
  type ProviderConfig,
} from "../domain/ai/providerConfig";
import { renderMarkdownSafe } from "../domain/ai/markdown";
import { isTauriRuntime } from "../domain/ai/runtime";
import { useOptionalWorkspace } from "../contexts/WorkspaceContext";
import { shortHash, useViewportStore } from "../store/useViewportStore";
import { useLoadedShape } from "../domain/loadedShapeStore";
import ToolCallCard from "./ai/ToolCallCard";

type Props = { collapsed: boolean; onToggle: () => void };

/** The sidebar's active chat provider: the first non-template provider that has
 *  an endpoint AND a configured credential. Returns null when none is usable —
 *  the composer then honestly reports why instead of pretending. */
export function pickChatProvider(
  configs: ProviderConfig[],
  credentialStatuses: Record<string, string>,
): ProviderConfig | null {
  return (
    configs.find(
      (config) =>
        config.id !== "template-offline" &&
        config.endpoint.trim() !== "" &&
        credentialStatuses[config.id] === "configured",
    ) ?? null
  );
}

export default function AIContextSidebar({ collapsed, onToggle }: Props) {
  const location = useLocation();
  const chat = useChatStore();
  const providers = useProviderConfigStore();
  // P1-2 fix: the "Current context" rows read REAL state now — the workspace
  // provider, the shared viewport-selection slot (written by both viewports),
  // and the loaded shape's measured validation flags — never hard-coded text.
  const workspaceContext = useOptionalWorkspace();
  const selection = useViewportStore((state) => state.selection);
  const loadedShape = useLoadedShape((state) => state.shape);
  const [prompt, setPrompt] = useState("");
  const threadRef = useRef<HTMLDivElement>(null);

  // Load/refresh the live provider registry on mount (preview shows a truthful
  // no-kernel state). This also re-registers Settings-configured providers in
  // the kernel, so a provider added while the app is running is picked up
  // without a restart.
  useEffect(() => {
    void providers.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-select the configured provider into the shared chat store so the
  // composer sends through the same pipeline the AI Engineer uses.
  const active = useMemo(
    () => pickChatProvider(providers.configs, providers.credentialStatuses),
    [providers.configs, providers.credentialStatuses],
  );
  useEffect(() => {
    if (active) {
      if (chat.provider !== active.id) chat.setProvider(active.id);
      // Sync the model independently of the provider id: when the user
      // reconfigures the same provider (e.g. a new model) the chat store must
      // pick it up even though the provider id is unchanged.
      if (active.model.trim() && chat.model !== active.model) chat.setModel(active.model);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id, active?.model]);

  // Auto-scroll the thread on new content / deltas.
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.messages, chat.streaming]);

  if (collapsed) {
    return <button className="ai-sidebar-collapsed" onClick={onToggle} aria-label="Open AI context sidebar" title="Open AI context">AI</button>;
  }

  const routeName = location.pathname.replace(/^\/app\/?/, "").replaceAll("/", " / ") || "workspace";

  // Real workspace name (same lookup the application shell uses); an honest
  // unknown when no provider is mounted instead of an invented label.
  const workspaceName = workspaceContext
    ? workspaceContext.workspace.availableWorkspaces.find((w) => w.id === workspaceContext.workspace.currentWorkspaceId)?.name ??
      "No workspace"
    : "Unknown — no workspace provider";

  // Real selection from the shared slot: "Face a1b2c3d4" / "Edge 9f8e7d6c" /
  // "None". Both viewports write it, and they clear it on unmount.
  const selectionLabel = selection
    ? `${selection.kind === "face" ? "Face" : "Edge"} ${shortHash(selection.id, 8)}`
    : "None";

  // Real validation from the kernel-measured shape currently loaded — validity
  // and watertightness come straight from OCCT's parsed result, not from the
  // chat pipeline's display state.
  const validationLabel = !loadedShape
    ? "No model loaded"
    : `${loadedShape.face_count} faces · ${loadedShape.is_valid ? "valid" : "INVALID"} · ${
        loadedShape.is_watertight ? "watertight" : "NOT watertight"
      }`;

  const preview = !isTauriRuntime();

  // P2-7: the sidebar has no voice control of its own. When the capability
  // report says speech-to-text is unavailable (the shipped build has no
  // speech backend), the section is hidden instead of permanently reading
  // "Unavailable". The AI Engineer screen owns the real voice workflow and
  // its configuration path.
  const speechAvailable = providers.report?.caps.speechToText.available === true;

  // Provider line: live from the shared store, never hard-coded.
  const providerLine = preview
    ? "AI unavailable in browser preview"
    : providers.reportStatus === "checking"
      ? "Checking native providers…"
      : providers.reportStatus === "error"
        ? "Provider registry unavailable"
        : active
          ? `${active.name} — ready (${active.model || "default model"})`
          : "No provider connected";

  function focusComposer(): void {
    document.getElementById("ai-context-composer")?.focus();
  }

  function submitPrompt(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const value = prompt.trim();
    if (!value) return;
    if (!active) {
      // Honest: no provider to send to. Never fabricate a reply.
      return;
    }
    setPrompt("");
    void chat.sendStreaming(value);
  }

  const visibleMessages = chat.messages.slice(-8);

  return (
    <aside className="ai-context-sidebar" aria-label="AI engineering context">
      <div className="ai-sidebar-head">
        <div><span className="ai-sidebar-kicker">ZylForge AI</span><h2>Engineering Copilot</h2></div>
        <button className="ai-sidebar-icon" onClick={onToggle} aria-label="Collapse AI context sidebar" title="Collapse AI context">›</button>
      </div>
      <div className="ai-provider-status"><span className={`ai-status-dot ${active ? "ready" : providers.reportStatus === "checking" ? "checking" : ""}`} />{providerLine}</div>

      <section className="ai-context-section"><h3>Current context</h3>
        <dl><div><dt>Workspace</dt><dd>{workspaceName}</dd></div><div><dt>View</dt><dd>{routeName}</dd></div><div><dt>Selection</dt><dd>{selectionLabel}</dd></div><div><dt>Validation</dt><dd>{validationLabel}</dd></div></dl>
      </section>

      <section className="ai-context-section"><h3>Conversation</h3>
        {visibleMessages.length === 0 ? (
          <p className="ai-sidebar-empty">Ask the copilot about the current workspace or model.</p>
        ) : (
          <div className="ai-thread-mini" ref={threadRef}>
            {visibleMessages.map((msg: ChatMessage) => {
              const isUser = msg.role === "user";
              const isNotice = msg.kind === "notice" || msg.kind === "error";
              return (
                <div
                  key={msg.id}
                  className={`ai-msg-mini${isUser ? " ai-msg-mini-user" : ""}${msg.kind === "error" ? " ai-msg-mini-error" : ""}`}
                >
                  {!isUser && <div className="ai-msg-mini-role">{msg.kind === "error" ? "error" : "copilot"}</div>}
                  {isNotice ? (
                    <p className="ai-msg-mini-plain">{msg.content}</p>
                  ) : (
                    <div
                      className="ai-msg-mini-body"
                      // Safe: renderMarkdownSafe escapes every character of model
                      // text before wrapping it in a fixed tag whitelist.
                      dangerouslySetInnerHTML={{ __html: renderMarkdownSafe(msg.content) }}
                    />
                  )}
                  {/* D-19: the proposal text tells the user to "approve it
                      below" — render the SAME approval card the AI Engineer
                      route uses, so the promise has a control to click. */}
                  {!isUser &&
                    (msg.toolCalls ?? (msg.toolCall ? [msg.toolCall] : [])).map((call, callIndex) => (
                      <ToolCallCard
                        key={`${msg.id}-tool-${callIndex}-${call.name}`}
                        toolCall={call}
                      />
                    ))}
                  {msg.provenance && !isUser && (
                    <div className="ai-msg-mini-provenance">
                      {msg.provenance.provider_id}
                      {msg.provenance.model ? ` · ${msg.provenance.model}` : ""}
                      {msg.provenance.is_template ? " · offline template" : ""}
                    </div>
                  )}
                </div>
              );
            })}
            {chat.streaming && <div className="ai-msg-mini-typing">streaming…</div>}
          </div>
        )}
      </section>

      <section className="ai-context-section"><h3>Available actions</h3>
        {/* Truth rule: only "Ask about this" is real today. The tool-driven
            actions (inspect selection, generate report, plan workflow) stay
            unlisted until tool authorization exists — dead buttons presented
            as a grid read as capability that is not there. */}
        <div className="ai-action-grid"><button type="button" onClick={focusComposer}>Ask about this</button></div>
        <p className="ai-sidebar-empty">Tool-driven actions (inspect selection, reports, workflow planning) arrive with tool execution authorization.</p>
      </section>

      <section className="ai-context-section ai-composer-section"><h3>Ask ZylForge AI</h3>
        <form className="ai-composer" onSubmit={submitPrompt}>
          <label className="sr-only" htmlFor="ai-context-composer">Message ZylForge AI</label>
          <textarea id="ai-context-composer" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder={active ? "Ask about this workspace or model…" : "Connect a provider in Settings → AI Providers"} rows={3} />
          <div className="ai-composer-actions">
            <span>{active ? "Uses the provider configured in Settings." : "No provider connected — configure one in Settings → AI Providers."}</span>
            <button type="submit" disabled={!prompt.trim() || !active || chat.streaming}>{chat.streaming ? "Sending…" : "Send"}</button>
          </div>
        </form>
        {!active && !preview && providers.reportStatus === "ready" && (
          <p className="ai-composer-notice" role="status">No usable provider is configured. In Settings → AI Providers, set an endpoint and model, then save the API key natively.</p>
        )}
        {active && providers.credentialStatuses[active.id] && (
          <p className="ai-composer-cred" role="status">{credentialStatusLabel(providers.credentialStatuses[active.id])}</p>
        )}
        {chat.lastSendError && <p className="ai-composer-notice" role="alert">{chat.lastSendError}</p>}
      </section>

      {speechAvailable && (
        <section className="ai-context-section">
          <h3>Voice</h3>
          <p className="ai-sidebar-empty">
            Speech input is ready. Record and transcribe from the AI Engineer screen; this
            sidebar has no microphone control.
          </p>
        </section>
      )}
      <div className="ai-sidebar-footer">Model responses and tool results remain separate until tool execution is enabled.</div>
    </aside>
  );
}

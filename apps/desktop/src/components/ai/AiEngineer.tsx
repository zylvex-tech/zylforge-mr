// ZylForge AI Engineer — the `/app/ai` screen.
//
// The Socratic gatekeeper pipeline, rendered honestly:
//   USER GOAL → assistant turn (streamed or non-streaming) → "Run Engineering
//   Gate" per assistant turn → `gate_evaluate` decision card → clarification
//   quick-replies / analysis / human approval / ACCEPT → workbench handoff via
//   `/app/engineering/workbench?zf_action=plan&prompt=<goal>`.
//
// Hard rules implemented here:
//   * Every kernel call is guarded — a command that is not registered surfaces
//     its real error; there is no silent failure and no fake success.
//   * Browser preview (no `__TAURI_INTERNALS__`) shows a preview banner and
//     honest notice messages instead of pretending to chat.
//   * Model text is rendered through a tiny escaping renderer; raw HTML from
//     the model never reaches the DOM.
//   * Secrets are never displayed or stored by the renderer.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { aiStatusChip, voiceControlState, type AiCapabilities } from "../../domain/aiCapabilities";
import {
  processAttachment,
  validateAttachment,
  type AttachmentDescriptor,
} from "../../domain/ai/attachments";
import { useChatStore, type ChatMessage } from "../../domain/ai/chatStore";
import { useSessionStore } from "../../domain/ai/sessionStore";
import ChatSessionSidebar from "./ChatSessionSidebar";
import {
  extractIntentProposal,
  fallbackProposal,
  gateDecisionLabel,
  isAccept,
  isApproval,
  isClarification,
  isReject,
  useGateStore,
  type GateProvenanceInput,
  type GateResult,
} from "../../domain/ai/gateStore";
import { renderMarkdownSafe } from "../../domain/ai/markdown";
import { useAiViewportBridge } from "../../domain/ai/useAiViewportBridge";
import { parseGhostBoxDimensions } from "../../utils/meshConverters";
import ThreeViewport from "../viewport/ThreeViewport";
import {
  credentialStatusLabel,
  useProviderConfigStore,
  type RichProviderCapability,
} from "../../domain/ai/providerConfig";
import { errorMessage, invokeCommand, isTauriRuntime } from "../../domain/ai/runtime";
import {
  createRecognizer,
  isMediaRecorderAvailable,
  isSpeechRecognitionAvailable,
  type RecognizerHandle,
  type ProviderSttConfig,
} from "../../domain/ai/voice";
import "./AiEngineer.css";

// Typed voice-input phase. `recording` was a bare boolean that the component
// set true on click — before permission/start-up — which could claim LISTENING
// while no audio was actually captured. This phase only reaches `listening`
// after the recognizer's real start signal, and only reaches `processing` once
// the user stops and the transcript is being handed to the provider.
export type VoicePhase = "idle" | "requesting" | "listening" | "processing" | "error";

const UNKNOWN_CAPS: AiCapabilities = {
  textIntent: { available: false, providers: [] },
  speechToText: {
    available: false,
    status: "unknown",
    reason: "Provider registry is still loading.",
  },
  realtimeVoice: {
    available: false,
    status: "unknown",
    reason: "Provider registry is still loading.",
  },
};

function availabilityChip(
  cap: RichProviderCapability | undefined,
): { label: string; tone: "ready" | "warn" | "err" } {
  if (!cap) return { label: "no registry data", tone: "warn" };
  if (cap.ready) return { label: cap.availability, tone: "ready" };
  if (cap.availability === "ERROR" || cap.availability === "UNREACHABLE") {
    return { label: cap.availability, tone: "err" };
  }
  return { label: cap.availability, tone: "warn" };
}

/** Voice button icon per phase — never a bare "🎤" while actually listening. */
function voiceIcon(phase: VoicePhase): string {
  switch (phase) {
    case "requesting":
      return "🎙";
    case "listening":
      return "🔴";
    case "processing":
      return "⏳";
    case "error":
      return "⚠";
    default:
      return "🎤";
  }
}

/** Human-readable one-line status for the live phase (shown under the composer). */
function voicePhaseLabel(phase: VoicePhase): string | null {
  switch (phase) {
    case "requesting":
      return "Requesting microphone permission…";
    case "listening":
      return "Listening… speak now.";
    case "processing":
      return "Processing transcript…";
    case "error":
      return null; // the error text itself is shown instead
    default:
      return null;
  }
}

/** The goal a given assistant turn is answering: the last user message before it. */
function goalForAssistant(index: number, messages: ChatMessage[]): string {
  for (let i = index - 1; i >= 0; i -= 1) {
    if (messages[i].role === "user") return messages[i].content;
  }
  return "";
}

export default function AiEngineer() {
  const chat = useChatStore();
  const gate = useGateStore();
  const providers = useProviderConfigStore();
  // Subscribe so the component re-renders on session changes (binding intentionally unused).
  useSessionStore();

  const [composer, setComposer] = useState("");
  const [attachments, setAttachments] = useState<AttachmentDescriptor[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [voicePhase, setVoicePhase] = useState<VoicePhase>("idle");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [endpointDraft, setEndpointDraft] = useState("");
  const [modelDraft, setModelDraft] = useState("");
  const [secret, setSecret] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognizerRef = useRef<RecognizerHandle | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  const preview = !isTauriRuntime();

  // Load the live provider registry once on mount (guarded; preview shows a
  // truthful "no kernel" state).
  useEffect(() => {
    void providers.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scroll the thread on new content / deltas.
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.messages, chat.streaming]);

  // Keep the endpoint/model drafts in sync when the selected provider changes.
  const selectedConfig = useMemo(
    () => providers.configs.find((c) => c.id === chat.provider) ?? providers.configs[0] ?? null,
    [providers.configs, chat.provider],
  );
  useEffect(() => {
    if (selectedConfig) {
      setEndpointDraft(selectedConfig.endpoint);
      setModelDraft(selectedConfig.model);
    }
    // Only re-sync when the provider itself changes, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConfig?.id]);

  // Voice availability: the desktop path records audio via MediaRecorder and
  // transcribes it with a ready OpenAI-compatible provider (the Web Speech API
  // is not functional inside WebView2 — proven at runtime). The control is
  // enabled only when BOTH the MediaRecorder API exists AND a ready provider
  // with an endpoint is configured; otherwise it is honestly disabled.
  const caps = providers.report?.caps ?? null;
  // The kernel reports provider kind as `openai_compatible` (snake_case).
  const readyCloudProvider = providers.report?.providers.find(
    (p) => p.ready && !p.offline && p.kind === "openai_compatible",
  );
  const sttConfig: ProviderSttConfig | null = (() => {
    if (!readyCloudProvider) return null;
    const config = providers.configs.find((c) => c.id === readyCloudProvider.id);
    if (!config || !config.endpoint.trim() || !config.model.trim()) return null;
    const sttEndpoint = config.endpoint.trim();
    const sttProvider = config.id;
    const sttProfile = config.profile;
    // Whisper transcription model per the OpenAI-compatible convention; the
    // provider's chat model is NOT the transcription model.
    const sttModel = "whisper-1";
    return {
      provider: sttProvider,
      profile: sttProfile,
      endpoint: sttEndpoint,
      model: sttModel,
      transcribe: async (audio, mimeType) => {
        const bytes = Array.from(new Uint8Array(await audio.arrayBuffer()));
        return invokeCommand<string>("ai_transcribe_audio", {
          request: {
            provider: sttProvider,
            profile: sttProfile,
            endpoint: sttEndpoint,
            model: sttModel,
            audio: bytes,
            mime_type: mimeType,
          },
        });
      },
    };
  })();
  const voiceState = voiceControlState(caps ?? UNKNOWN_CAPS, {
    mediaRecorder: isMediaRecorderAvailable(),
    webSpeech: isSpeechRecognitionAvailable(),
    providerStt: sttConfig !== null,
  });

  // Release the recognizer on unmount.
  useEffect(() => {
    return () => {
      recognizerRef.current?.abort();
    };
  }, []);

  const statusChip = aiStatusChip(
    preview
      ? { state: "preview" }
      : providers.reportStatus === "checking"
        ? { state: "checking" }
        : providers.reportStatus === "error"
          ? { state: "error" }
          : providers.report
            ? { state: "ready", caps: providers.report.caps }
            : { state: "checking" },
  );

  function selectProvider(id: string): void {
    const value = id || null;
    chat.setProvider(value);
    const cap = providers.report?.providers.find((p) => p.id === id);
    chat.setModel(cap?.model ?? null);
  }

  function send(): void {
    const text = composer.trim();
    if ((!text && attachments.length === 0) || chat.streaming) return;
    const content = text || `Attached: ${attachments.map((a) => a.name).join(", ")}`;
    const attach = attachments;
    setComposer("");
    setAttachments([]);
    setFileError(null);
    void chat.sendStreaming(content, { attachments: attach });
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    send();
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

  async function onFiles(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setFileError(null);
    for (const file of files) {
      const validation = validateAttachment(file.name, file.size);
      if (!validation.ok) {
        setFileError(validation.error);
        continue;
      }
      try {
        const descriptor = await processAttachment(file);
        setAttachments((prev) => [...prev, descriptor]);
      } catch (error) {
        setFileError(`Could not attach "${file.name}": ${errorMessage(error)}`);
      }
    }
  }

  function toggleRecording(): void {
    if (!voiceState.enabled) return;
    const current = recognizerRef.current;
    // If we are listening, a second click stops capture and hands the recording
    // to transcription (provider STT) — the UI moves to `processing`. The
    // recognizer fires onEnd once transcription resolves.
    if (current?.isRunning()) {
      setVoicePhase("processing");
      current.stop();
      return;
    }
    // From idle/error a click requests capture. We only claim `requesting`
    // here; `listening` is asserted by the recognizer's onStart signal.
    const handle = createRecognizer({
      onStart: () => setVoicePhase("listening"),
      onInterim: (text) => setComposer(text),
      onFinal: (text) => setComposer(text),
      onError: (message) => {
        setVoiceError(message);
        setVoicePhase("error");
      },
      onEnd: () => setVoicePhase("idle"),
    }, {
      providerStt: sttConfig ?? undefined,
    });
    if (!handle) {
      setVoiceError(voiceState.reason);
      setVoicePhase("error");
      return;
    }
    recognizerRef.current = handle;
    setVoiceError(null);
    setVoicePhase("requesting");
    handle.start();
  }

  async function runGateFor(msg: ChatMessage, index: number): Promise<void> {
    const goal = goalForAssistant(index, chat.messages);
    const proposal = extractIntentProposal(msg.content) ?? fallbackProposal(goal);
    const provenance: GateProvenanceInput | undefined = msg.provenance
      ? {
          provider_id: msg.provenance.provider_id,
          model: msg.provenance.model,
          derived_from_model: msg.provenance.derived_from_model,
          is_template: msg.provenance.is_template,
        }
      : undefined;
    await gate.runGate(goal, proposal, provenance, msg.id);
  }

  const selectedCredentialStatus = providers.credentialStatuses[selectedConfig?.id ?? ""] ?? "unknown";
  const selectedTestResult = selectedConfig ? providers.testResults[selectedConfig.id] : undefined;

  return (
    <div className="aie-screen">
      <header className="aie-head">
        <div className="aie-head-title">
          <h1>AI Engineer</h1>
          <p className="aie-head-sub">Socratic gatekeeper · intent → gate → executable plan</p>
        </div>
        <div className="aie-head-tools">
          <button
            type="button"
            className="aie-ghost-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title={sidebarOpen ? "Hide chat sessions" : "Show chat sessions"}
          >
            {sidebarOpen ? "◀ Chats" : "▶ Chats"}
          </button>
          <button
            type="button"
            className="aie-ghost-btn"
            onClick={() => chat.copyChat()}
            title="Copy entire chat to clipboard"
          >
            📋 Copy
          </button>
          <button
            type="button"
            className="aie-ghost-btn"
            onClick={() => chat.exportChat("markdown")}
            title="Export chat as Markdown"
          >
            📄 Export MD
          </button>
          <button
            type="button"
            className="aie-ghost-btn"
            onClick={() => chat.exportChat("json")}
            title="Export chat as JSON"
          >
            {} Export JSON
          </button>
          <label className="aie-provider-select-label" htmlFor="aie-provider-select">
            Provider
          </label>
          <select
            id="aie-provider-select"
            className="aie-provider-select"
            value={chat.provider ?? ""}
            onChange={(event) => selectProvider(event.target.value)}
          >
            <option value="">Select provider…</option>
            {providers.configs.map((config) => (
              <option key={config.id} value={config.id}>
                {config.name}
              </option>
            ))}
          </select>
          <span className={`aie-status-chip${statusChip.warn ? " aie-status-warn" : ""}`} title={statusChip.title}>
            {statusChip.label}
          </span>
          <button
            type="button"
            className="aie-ghost-btn"
            onClick={() => void providers.refresh()}
            disabled={providers.reportStatus === "checking"}
          >
            Refresh status
          </button>
        </div>
      </header>

      {preview && (
        <div className="aie-preview-banner" role="status">
          Preview mode — no Tauri kernel. Chat, gate, provider, and file commands are unavailable here;
          this screen shows how the desktop app behaves.
        </div>
      )}

      {providers.lastError && (
        <div className="aie-error-banner" role="alert">
          {providers.lastError}
        </div>
      )}

      <div className="aie-body">
        {sidebarOpen && (
          <ChatSessionSidebar />
        )}
        <section className="aie-thread" aria-label="Conversation">
          <div className="aie-messages" ref={threadRef} aria-live="polite">
            {chat.messages.length === 0 && (
              <div className="aie-empty">
                <h2>Describe an engineering goal</h2>
                <p>
                  The AI engineer proposes a structured intent, the Socratic gate asks one question at a
                  time, and the kernel gate decides whether the goal is executable.
                </p>
              </div>
            )}

            {chat.messages.map((msg, index) => {
              const isUser = msg.role === "user";
              const isSystem = msg.role === "system";
              return (
                <div
                  key={msg.id}
                  className={[
                    "aie-msg",
                    isUser ? "aie-msg-user" : isSystem ? "aie-msg-system" : "aie-msg-assistant",
                    msg.kind === "error" ? "aie-msg-error" : "",
                    msg.kind === "notice" ? "aie-msg-notice" : "",
                  ].join(" ")}
                >
                  {!isUser && <div className="aie-msg-role">{isSystem ? "context" : "AI engineer"}</div>}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="aie-msg-attachments">
                      {msg.attachments.map((attachment) => (
                        <span key={attachment.id} className="aie-chip" title={attachment.summary}>
                          {attachment.kind === "step" ? "📐" : "📄"} {attachment.name}
                        </span>
                      ))}
                    </div>
                  )}
                  {msg.kind === "error" || msg.kind === "notice" ? (
                    <p className="aie-msg-plain">{msg.content}</p>
                  ) : (
                    <div
                      className="aie-markdown"
                      // Safe: renderMarkdownSafe escapes every character of model
                      // text before wrapping it in a fixed tag whitelist.
                      dangerouslySetInnerHTML={{ __html: renderMarkdownSafe(msg.content) }}
                    />
                  )}
                  {msg.provenance && (
                    <div className="aie-provenance">
                      <span>provider: {msg.provenance.provider_id}</span>
                      <span>model: {msg.provenance.model ?? "—"}</span>
                      <span>model-derived: {msg.provenance.derived_from_model ? "yes" : "no"}</span>
                      <span>template: {msg.provenance.is_template ? "yes" : "no"}</span>
                      <span>{msg.provenance.reason}</span>
                    </div>
                  )}

                  {!isUser && !isSystem && (
                    <div className="aie-turn-actions">
                      <button
                        type="button"
                        className="aie-ghost-btn aie-copy-msg-btn"
                        onClick={() => void navigator.clipboard.writeText(msg.content).catch(() => {})}
                        title="Copy message"
                      >
                        📋
                      </button>
                      <button
                        type="button"
                        className="aie-gate-btn"
                        disabled={gate.gateStatus === "running" || chat.streaming}
                        onClick={() => void runGateFor(msg, index)}
                      >
                        {gate.gateStatus === "running" ? "Gate running…" : "Run Engineering Gate"}
                      </button>
                      {chat.streaming && msg.content === "" && (
                        <span className="aie-typing">streaming…</span>
                      )}
                    </div>
                  )}

                  {!isUser && !isSystem && gate.lastGateAssistantId === msg.id && gate.lastGateResult && (
                    <GateCard result={gate.lastGateResult} goal={gate.lastGateGoal ?? ""} />
                  )}

                  {!isUser && !isSystem && msg.toolCall && (
                    <ToolCallCard toolCall={msg.toolCall} />
                  )}
                </div>
              );
            })}
          </div>

          {gate.gateStatus === "error" && gate.lastGateError && (
            <div className="aie-gate-error" role="alert">
              {gate.lastGateError}
            </div>
          )}
        </section>

        {/* Live CAD surface: shows the Socratic proposal as a translucent ghost
            while the gate validates, then the token-verified solid the isolated
            OCCT worker measured. Renders geometry only — there is no FEA solver
            in the kernel, so no stress/heatmap data is ever displayed. */}
        <section className="aie-viewport-column" aria-label="Proposed and built geometry">
          <ThreeViewport className="aie-viewport" />
        </section>

        <aside className="aie-context-panel" aria-label="AI context and providers">
          <section className="aie-panel-section">
            <h3>Providers</h3>
            <div className="aie-provider-list">
              {providers.configs.map((config) => {
                const cap = providers.report?.providers.find((p) => p.id === config.id);
                const chip = availabilityChip(cap);
                const selected = chat.provider === config.id;
                return (
                  <button
                    key={config.id}
                    type="button"
                    className={`aie-provider-row aie-tone-${chip.tone}${selected ? " aie-provider-selected" : ""}`}
                    onClick={() => selectProvider(config.id)}
                  >
                    <span className="aie-provider-name">{config.name}</span>
                    <span className="aie-provider-chip">{chip.label}</span>
                  </button>
                );
              })}
            </div>
            {providers.reportStatus === "preview" && (
              <p className="aie-panel-note">Registry unavailable in browser preview.</p>
            )}
            {providers.reportStatus === "error" && (
              <p className="aie-panel-note aie-err-text">Registry read failed — see banner.</p>
            )}
          </section>

          {selectedConfig && (
            <section className="aie-panel-section">
              <h3>Configure {selectedConfig.name}</h3>
              {selectedConfig.id !== "template-offline" ? (
                <>
                  <label className="aie-field">
                    Endpoint
                    <input
                      type="text"
                      value={endpointDraft}
                      onChange={(event) => setEndpointDraft(event.target.value)}
                      placeholder="https://api.provider.example/v1"
                      spellCheck={false}
                    />
                  </label>
                  <label className="aie-field">
                    Model
                    <input
                      type="text"
                      value={modelDraft}
                      onChange={(event) => setModelDraft(event.target.value)}
                      placeholder="model id"
                      spellCheck={false}
                    />
                  </label>
                  <div className="aie-editor-actions">
                    <button
                      type="button"
                      className="aie-primary-btn"
                      onClick={() =>
                        providers.saveConfig({
                          ...selectedConfig,
                          endpoint: endpointDraft.trim(),
                          model: modelDraft.trim(),
                        })
                      }
                    >
                      Save configuration
                    </button>
                    <button
                      type="button"
                      className="aie-ghost-btn"
                      disabled={providers.testing === selectedConfig.id}
                      onClick={() => {
                        void providers.test(
                          {
                            ...selectedConfig,
                            endpoint: endpointDraft.trim(),
                            model: modelDraft.trim(),
                          },
                          secret.trim(),
                        );
                        setSecret("");
                      }}
                    >
                      {providers.testing === selectedConfig.id ? "Testing…" : "Test connection"}
                    </button>
                  </div>
                  {selectedTestResult && (
                    <p
                      className={`aie-test-status ${selectedTestResult.ok ? "aie-ok-text" : "aie-err-text"}`}
                      data-status={selectedTestResult.status}
                      role="status"
                    >
                      {selectedTestResult.message}
                    </p>
                  )}
                  <div className="aie-credential-block">
                    <div className="aie-credential-row">
                      <span className="aie-credential-status">
                        {credentialStatusLabel(selectedCredentialStatus)}
                      </span>
                    </div>
                    <div className="aie-credential-row">
                      <input
                        type="password"
                        className="aie-secret-input"
                        value={secret}
                        onChange={(event) => setSecret(event.target.value)}
                        placeholder="API secret"
                        aria-label="API secret"
                        autoComplete="off"
                      />
                      <button
                        type="button"
                        className="aie-ghost-btn"
                        disabled={!secret.trim()}
                        onClick={() => {
                          void providers.setCredentialSecret(selectedConfig, secret.trim());
                          setSecret("");
                        }}
                      >
                        Set credential
                      </button>
                      <button
                        type="button"
                        className="aie-ghost-btn"
                        disabled={selectedCredentialStatus !== "configured"}
                        onClick={() => void providers.removeCredential(selectedConfig)}
                      >
                        Remove
                      </button>
                    </div>
                    <p className="aie-secret-note">
                      The secret is passed to the native kernel and is never stored or displayed by this app.
                    </p>
                  </div>
                </>
              ) : (
                <p className="aie-panel-note">
                  Deterministic offline template — no endpoint, model, or credentials required. It is
                  explicitly labelled as a template, not a language model.
                </p>
              )}
            </section>
          )}

          {caps && (
            <section className="aie-panel-section">
              <h3>Modalities</h3>
              <dl className="aie-modality-list">
                <div>
                  <dt>Microphone</dt>
                  <dd className={voiceState.enabled ? "aie-ok-text" : "aie-err-text"}>
                    {voiceState.enabled ? "available" : "unavailable"}
                  </dd>
                  <dd className="aie-modality-reason">{voiceState.reason}</dd>
                </div>
                <div>
                  <dt>Speech-to-text (server)</dt>
                  <dd className={caps.speechToText.available ? "aie-ok-text" : "aie-err-text"}>
                    {caps.speechToText.available ? "available" : "unavailable"}
                  </dd>
                  <dd className="aie-modality-reason">{caps.speechToText.reason}</dd>
                </div>
                <div>
                  <dt>Realtime voice (server)</dt>
                  <dd className={caps.realtimeVoice.available ? "aie-ok-text" : "aie-err-text"}>
                    {caps.realtimeVoice.available ? "available" : "unavailable"}
                  </dd>
                  <dd className="aie-modality-reason">{caps.realtimeVoice.reason}</dd>
                </div>
              </dl>
            </section>
          )}

          <section className="aie-panel-section">
            <h3>Session</h3>
            <button type="button" className="aie-ghost-btn" onClick={() => chat.resetSession()}>
              Reset conversation
            </button>
          </section>
        </aside>
      </div>

      <footer className="aie-composer-wrap">
        {attachments.length > 0 && (
          <div className="aie-attachment-chips">
            {attachments.map((attachment) => (
              <span key={attachment.id} className="aie-chip" title={attachment.summary}>
                {attachment.kind === "step" ? "📐" : "📄"} {attachment.name}
                <button
                  type="button"
                  className="aie-chip-remove"
                  aria-label={`Remove ${attachment.name}`}
                  onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== attachment.id))}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <form className="aie-composer" onSubmit={submit}>
          <div className="aie-composer-row">
            <button
              type="button"
              className={`aie-icon-btn aie-voice-${voicePhase}${voicePhase === "listening" ? " aie-recording" : ""}`}
              onClick={toggleRecording}
              disabled={!voiceState.enabled || voicePhase === "processing"}
              title={voiceState.enabled ? voiceState.reason : `Voice not available: ${voiceState.reason}`}
              aria-label="Voice input"
              aria-pressed={voicePhase === "listening" || voicePhase === "requesting"}
            >
              {voiceIcon(voicePhase)}
            </button>
            <button
              type="button"
              className="aie-icon-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Attach .txt .csv .json .md .step .stp"
              aria-label="Attach file"
            >
              📎
            </button>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              multiple
              accept=".txt,.csv,.json,.md,.step,.stp"
              onChange={(event) => void onFiles(event)}
            />
            <textarea
              value={composer}
              onChange={(event) => setComposer(event.target.value)}
              onKeyDown={onComposerKeyDown}
              placeholder="Describe an engineering goal…"
              rows={2}
              aria-label="Message the AI engineer"
            />
            <button
              type="submit"
              className="aie-send-btn"
              disabled={(!composer.trim() && attachments.length === 0) || chat.streaming}
            >
              {chat.streaming ? "Streaming…" : "Send"}
            </button>
          </div>
          {!voiceState.enabled && <p className="aie-composer-note">{voiceState.reason}</p>}
          {voiceError && <p className="aie-composer-note aie-err-text" role="status">{voiceError}</p>}
          {!voiceError && voicePhaseLabel(voicePhase) && (
            <p className="aie-composer-note aie-voice-status" role="status">{voicePhaseLabel(voicePhase)}</p>
          )}
          {fileError && <p className="aie-composer-note aie-err-text">{fileError}</p>}
          {chat.lastSendError && <p className="aie-composer-note aie-err-text">{chat.lastSendError}</p>}
        </form>
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Gate decision card
// ---------------------------------------------------------------------------

function GateCard({ result, goal }: { result: GateResult; goal: string }) {
  const navigate = useNavigate();
  const chat = useChatStore();
  const bridge = useAiViewportBridge();
  const [buildState, setBuildState] = useState<
    { status: "idle" } | { status: "building" } | { status: "built"; volume: number; ms: number } | { status: "failed"; error: string }
  >({ status: "idle" });
  const decision = result.decision;
  const tone = isAccept(decision) ? "accept" : isReject(decision) ? "reject" : "clarify";

  // A ghost preview is only possible for goals the kernel can actually build
  // today (an origin-anchored box). Anything else offers no 3D preview rather
  // than faking an unsupported primitive.
  const previewable = parseGhostBoxDimensions(goal) !== null;

  function handoffToWorkbench(): void {
    navigate(`/app/engineering/workbench?zf_action=plan&prompt=${encodeURIComponent(goal)}`);
  }

  async function buildInViewport(): Promise<void> {
    setBuildState({ status: "building" });
    const outcome = await bridge.execute(goal);
    setBuildState(
      outcome.ok
        ? { status: "built", volume: outcome.volumeMm3, ms: outcome.executionMs }
        : { status: "failed", error: outcome.error },
    );
  }

  return (
    <div className={`aie-gate-card aie-gate-${tone}`} data-decision={decision}>
      <div className="aie-gate-head">
        <span className="aie-gate-badge">{gateDecisionLabel(decision)}</span>
        <span className="aie-gate-goal" title={goal}>
          {goal}
        </span>
      </div>
      <p className="aie-gate-reason">{result.reason}</p>

      {result.missing_parameters.length > 0 && (
        <div className="aie-gate-missing">
          <strong>Missing parameters:</strong> {result.missing_parameters.join(", ")}
        </div>
      )}

      {isAccept(decision) && (
        <div className="aie-gate-actions">
          <button type="button" className="aie-primary-btn aie-gate-cta" onClick={handoffToWorkbench}>
            Create in Workbench
          </button>
          {previewable && (
            <button
              type="button"
              className="aie-ghost-btn"
              onClick={() => void buildInViewport()}
              disabled={buildState.status === "building"}
              title="Plan → native approval token → isolated OCCT worker → 3D viewport"
            >
              {buildState.status === "building" ? "Building in worker…" : "Build in 3D viewport"}
            </button>
          )}
        </div>
      )}

      {buildState.status === "built" && (
        <p className="aie-gate-built">
          Built and measured by the isolated worker: {buildState.volume.toFixed(2)} mm³ in {buildState.ms} ms. The
          viewport shows the token-verified result with its provenance record.
        </p>
      )}
      {buildState.status === "failed" && (
        <p className="aie-gate-build-error">Native execution refused: {buildState.error}</p>
      )}

      {isClarification(decision) && result.questions.length > 0 && (
        <div className="aie-quick-replies">
          <span className="aie-quick-label">Answer to continue:</span>
          {result.questions.map((question, i) => (
            <button key={`${i}-${question}`} type="button" onClick={() => void chat.sendStreaming(question)}>
              {question}
            </button>
          ))}
        </div>
      )}

      {isApproval(decision) && (
        <div className="aie-gate-actions">
          {decision === "REQUIRES_ENGINEERING_ANALYSIS" && (
            <button
              type="button"
              className="aie-ghost-btn"
              onClick={() =>
                void chat.sendStreaming(
                  `Please run the engineering analysis for this goal and propose concrete numeric requirements:\n${goal}`,
                )
              }
            >
              Request analysis
            </button>
          )}
          {decision === "REQUIRES_HUMAN_APPROVAL" && (
            <button type="button" className="aie-primary-btn aie-gate-cta" onClick={handoffToWorkbench}>
              Approve
            </button>
          )}
        </div>
      )}

      {isReject(decision) && (
        <p className="aie-reject-note">No execution path: the goal was rejected by the engineering gate.</p>
      )}

      <div className="aie-gate-provenance">
        <span>provider: {result.provenance.provider_id ?? "—"}</span>
        <span>model: {result.provenance.model ?? "—"}</span>
        <span>model-derived: {result.provenance.derived_from_model ? "yes" : "no"}</span>
        <span>template: {result.provenance.is_template ? "yes" : "no"}</span>
      </div>

      {result.evidence.length > 0 && (
        <details className="aie-evidence-details">
          <summary>Gate evidence ({result.evidence.length})</summary>
          <ul>
            {result.evidence.map((evidence, i) => (
              <li key={i}>{evidence}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tool-call card — renders when the model requested a kernel-executable tool.
// ---------------------------------------------------------------------------

type ToolCallCardProps = {
  toolCall: { name: string; arguments: string };
};

/** Parse `create_primitive_box` arguments into a human-readable goal string
 *  the existing `bridge.execute` pipeline can consume. */
function parseBoxGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const dx = typeof parsed.dx_mm === "number" ? parsed.dx_mm : NaN;
    const dy = typeof parsed.dy_mm === "number" ? parsed.dy_mm : NaN;
    const dz = typeof parsed.dz_mm === "number" ? parsed.dz_mm : NaN;
    if (Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)) {
      return `create a ${dx} x ${dy} x ${dz} mm box`;
    }
    return null;
  } catch {
    return null;
  }
}

/** Parse `create_primitive_cylinder` arguments into a goal string. */
function parseCylinderGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const r = typeof parsed.r_mm === "number" ? parsed.r_mm : NaN;
    const h = typeof parsed.h_mm === "number" ? parsed.h_mm : NaN;
    if (Number.isFinite(r) && Number.isFinite(h)) {
      return `create a cylinder with radius ${r} mm and height ${h} mm`;
    }
    return null;
  } catch {
    return null;
  }
}

/** Parse `translate_geometry` arguments into a goal string. */
function parseTranslateGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const dx = typeof parsed.dx_mm === "number" ? parsed.dx_mm : NaN;
    const dy = typeof parsed.dy_mm === "number" ? parsed.dy_mm : NaN;
    const dz = typeof parsed.dz_mm === "number" ? parsed.dz_mm : NaN;
    if (Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)) {
      return `translate the active body by ${dx}, ${dy}, ${dz} mm`;
    }
    return null;
  } catch {
    return null;
  }
}

/** Parse `extrude_profile` arguments into a goal string. */
function parseExtrudeGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const vec = parsed.vector_mm;
    if (!Array.isArray(vec) || vec.length !== 3) return null;
    const profile = parsed.profile as Record<string, unknown> | undefined;
    if (!profile) return null;
    const kind = profile.profile === "circle" ? `circle r=${profile.r_mm}mm` : "polygon";
    return `extrude ${kind} along (${vec[0]}, ${vec[1]}, ${vec[2]}) mm`;
  } catch {
    return null;
  }
}

/** Parse `boolean_active` arguments into a goal string. */
function parseBooleanGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const kind = typeof parsed.kind === "string" ? parsed.kind : null;
    const tool = typeof parsed.tool_feature === "string" ? parsed.tool_feature : null;
    if (kind && tool) return `${kind} boolean with tool "${tool}"`;
    return null;
  } catch {
    return null;
  }
}

/** Parse `fillet_active` arguments into a goal string. */
function parseFilletGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const r = typeof parsed.radius_mm === "number" ? parsed.radius_mm : NaN;
    if (!Number.isFinite(r)) return null;
    const edges = parsed.edges as Record<string, unknown> | undefined;
    const edgeDesc = edges?.edges === "all" ? "all edges" : `edges at z=${edges?.z_mm}mm`;
    return `fillet ${edgeDesc} with ${r} mm radius`;
  } catch {
    return null;
  }
}

/** Parse `chamfer_active` arguments into a goal string. */
function parseChamferGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const d = typeof parsed.distance_mm === "number" ? parsed.distance_mm : NaN;
    if (!Number.isFinite(d)) return null;
    const edges = parsed.edges as Record<string, unknown> | undefined;
    const edgeDesc = edges?.edges === "all" ? "all edges" : `edges at z=${edges?.z_mm}mm`;
    return `chamfer ${edgeDesc} with ${d} mm distance`;
  } catch {
    return null;
  }
}

/** Parse `loft_active` arguments into a goal string. */
function parseLoftGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const sections = parsed.sections;
    if (!Array.isArray(sections) || sections.length < 2) return null;
    const mode = parsed.ruled === true ? "ruled" : "smooth";
    return `loft ${sections.length} sections (${mode} blending)`;
  } catch {
    return null;
  }
}

/** Parse `sweep_active` arguments into a goal string. */
function parseSweepGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const profile = parsed.profile as Record<string, unknown> | undefined;
    if (!profile) return null;
    const kind = profile.profile === "circle" ? `circle r=${profile.r_mm}mm` : "polygon";
    const spine = parsed.spine_points_mm;
    if (!Array.isArray(spine) || spine.length < 2) return null;
    return `sweep ${kind} along ${spine.length}-point spine`;
  } catch {
    return null;
  }
}

/** Parse `revolve_active` arguments into a goal string. */
function parseRevolveGoal(args: string): string | null {
  try {
    const parsed = JSON.parse(args) as Record<string, unknown>;
    const profile = parsed.profile as Record<string, unknown> | undefined;
    if (!profile) return null;
    const kind = profile.profile === "circle" ? `circle r=${profile.r_mm}mm` : "polygon";
    const angle = typeof parsed.angle_rad === "number" ? parsed.angle_rad : 0;
    const degrees = Math.round((angle * 180) / Math.PI);
    return `revolve ${kind} ${degrees}°`;
  } catch {
    return null;
  }
}

/** Names of tool calls that route through plan_modelling_operation (typed ops). */
const MODELLING_TOOL_NAMES = new Set([
  "extrude_profile", "boolean_active", "fillet_active", "chamfer_active",
  "loft_active", "sweep_active", "revolve_active",
  // Tier 1
  "hole_active", "shell_active", "rect_pattern_active", "circ_pattern_active", "mirror_active",
  "create_work_plane", "create_work_axis",
  // Tier 2
  "create_sphere", "create_cone", "create_torus",
  "scale_active", "rotate_active", "offset_active", "sew_active", "clean_active", "draft_angle",
]);

function toolCallGoal(toolCall: { name: string; arguments: string }): string | null {
  switch (toolCall.name) {
    case "create_primitive_box":
      return parseBoxGoal(toolCall.arguments);
    case "create_primitive_cylinder":
      return parseCylinderGoal(toolCall.arguments);
    case "translate_geometry":
      return parseTranslateGoal(toolCall.arguments);
    case "extrude_profile":
      return parseExtrudeGoal(toolCall.arguments);
    case "boolean_active":
      return parseBooleanGoal(toolCall.arguments);
    case "fillet_active":
      return parseFilletGoal(toolCall.arguments);
    case "chamfer_active":
      return parseChamferGoal(toolCall.arguments);
    case "loft_active":
      return parseLoftGoal(toolCall.arguments);
    case "sweep_active":
      return parseSweepGoal(toolCall.arguments);
    case "revolve_active":
      return parseRevolveGoal(toolCall.arguments);
    default:
      return null;
  }
}

function ToolCallCard({ toolCall }: ToolCallCardProps) {
  const bridge = useAiViewportBridge();
  const [buildState, setBuildState] = useState<
    { status: "idle" } | { status: "building" } | { status: "built"; volume: number; ms: number } | { status: "failed"; error: string }
  >({ status: "idle" });

  const goal = toolCallGoal(toolCall);
  if (!goal) return null; // unsupported tool call — render nothing
  const goalStr: string = goal; // narrowed for the closure

  async function buildInViewport(): Promise<void> {
    setBuildState({ status: "building" });
    let outcome;
    if (MODELLING_TOOL_NAMES.has(toolCall.name)) {
      // Typed modelling op — route through plan_modelling_operation
      try {
        const operation = JSON.parse(toolCall.arguments);
        operation.op = toolCall.name === "extrude_profile" ? "extrude_profile"
          : toolCall.name === "boolean_active" ? "boolean_active"
          : toolCall.name === "fillet_active" ? "fillet_active"
          : toolCall.name === "chamfer_active" ? "chamfer_active"
          : toolCall.name === "loft_active" ? "loft_active"
          : toolCall.name === "sweep_active" ? "sweep_active"
          : "revolve_active";
        outcome = await bridge.executeModelling(operation);
      } catch {
        outcome = { ok: false as const, stage: "parse", error: "Failed to parse tool call arguments." };
      }
    } else {
      // NL primitive path (box/cylinder/translate)
      outcome = await bridge.execute(goalStr);
    }
    setBuildState(
      outcome.ok
        ? { status: "built", volume: outcome.volumeMm3, ms: outcome.executionMs }
        : { status: "failed", error: outcome.error },
    );
  }

  return (
    <div className="aie-tool-call-card">
      <div className="aie-tool-head">
        <span className="aie-tool-badge">Tool call: {toolCall.name}</span>
        <span className="aie-tool-goal">{goal}</span>
      </div>
      <p className="aie-tool-args"><code>{toolCall.arguments}</code></p>
      <div className="aie-tool-actions">
        <button
          type="button"
          className="aie-primary-btn aie-tool-cta"
          onClick={() => void buildInViewport()}
          disabled={buildState.status === "building"}
          title="Plan → native approval token → isolated OCCT worker → 3D viewport"
        >
          {buildState.status === "building" ? "Building in worker…" : "Build in 3D viewport"}
        </button>
      </div>
      {buildState.status === "built" && (
        <p className="aie-tool-built">
          Built and measured by the isolated worker: {buildState.volume.toFixed(2)} mm³ in {buildState.ms} ms.
        </p>
      )}
      {buildState.status === "failed" && (
        <p className="aie-tool-failed">Native execution refused: {buildState.error}</p>
      )}
    </div>
  );
}

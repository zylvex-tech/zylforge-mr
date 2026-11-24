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

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import { aiStatusChip, voiceControlState, type AiCapabilities } from "../../domain/aiCapabilities";
import {
  attachmentKindFor,
  formatBytes,
  imageSendVerdict,
  MAX_IMAGE_ATTACHMENTS,
  processAttachment,
  validateAttachment,
  type AttachmentDescriptor,
  type AttachmentSource,
} from "../../domain/ai/attachments";
import { useChatStore, type ChatMessage } from "../../domain/ai/chatStore";
import {
  describeProfile,
  presenceVerdict,
  usePresencePolicyStore,
  type PresenceProfile,
  type VisionKind,
} from "../../domain/ai/presencePolicy";
import {
  captureSurface,
  useSectionSurface,
  useVisionSurfaces,
  visionCaptureToAttachment,
} from "../../domain/ai/vision";
import { useSessionStore } from "../../domain/ai/sessionStore";
import ChatSessionSidebar from "./ChatSessionSidebar";
import AiOrb from "./AiOrb";
import VoiceWaveform from "./VoiceWaveform";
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
  type ProviderKind,
  type RichProviderCapability,
} from "../../domain/ai/providerConfig";
import { errorMessage, invokeCommand, isTauriRuntime } from "../../domain/ai/runtime";
import {
  createRecognizer,
  isMediaRecorderAvailable,
  isSpeechRecognitionAvailable,
  isTranscriptionUnavailable,
  type RecognizerHandle,
  type ProviderSttConfig,
} from "../../domain/ai/voice";
import "./AiEngineer.css";
import ToolCallCard from "./ToolCallCard";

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

/** D-18: attachments on the user message that originated this assistant reply. */
function attachmentsForAssistant(index: number, messages: ChatMessage[]): AttachmentDescriptor[] {
  for (let i = index - 1; i >= 0; i -= 1) {
    if (messages[i].role === "user") return messages[i].attachments ?? [];
  }
  return [];
}

/** SHA-256 of base64-held bytes as lowercase hex. Returns null when the bytes
 *  are not held or Web Crypto is unavailable — never a fabricated digest. */
async function sha256HexOfBase64(base64: string): Promise<string | null> {
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return null;
  }
}

/** Hover text for a chip: facts first, then the honest send verdict. */
function chipTitle(attachment: AttachmentDescriptor, providerKind: ProviderKind | null): string {
  if (attachment.kind !== "image") return attachment.summary;
  const verdict = imageSendVerdict(attachment.mimeType, providerKind);
  const source = attachment.source ? ` · from ${attachment.source}` : "";
  const bytes = attachment.dataBase64 ? "" : " · bytes kept for this session only";
  const send = verdict.send
    ? " · will be sent to the provider as image input"
    : ` · not sent: ${verdict.reason}`;
  return `${attachment.summary}${source}${bytes}${send}`;
}

export default function AiEngineer() {
  const chat = useChatStore();
  const gate = useGateStore();
  const providers = useProviderConfigStore();
  // Subscribe so the component re-renders on session changes (binding intentionally unused).
  useSessionStore();

  const [composer, setComposer] = useState("");
  const [attachments, setAttachments] = useState<AttachmentDescriptor[]>([]);
  // Cloud-presence policy: the only gate between a workspace pixel and a
  // provider request. Live surfaces register themselves; the section preview is
  // published by the workbench so it is capturable from this screen too.
  const policy = usePresencePolicyStore((state) => state.policy);
  const setPresencePolicy = usePresencePolicyStore((state) => state.setPolicy);
  const setPresenceProfile = usePresencePolicyStore((state) => state.setProfile);
  const viewportSurfaces = useVisionSurfaces("viewport");
  const sectionSurface = useSectionSurface();
  const [captureBusy, setCaptureBusy] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [voicePhase, setVoicePhase] = useState<VoicePhase>("idle");
  // Live mic level (0..1) from the recognizer's analyser; null when no capture
  // is running. Only ever fed by the real analyser — never synthesised.
  const [voiceLevel, setVoiceLevel] = useState<number | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  // Per-provider verdict learned from a real failure: this endpoint has no
  // /audio/transcriptions path (AI_TRANSCRIPTION_UNAVAILABLE), so the mic is
  // honestly disabled for THIS provider until another one is selected.
  const [sttUnavailableFor, setSttUnavailableFor] = useState<string | null>(null);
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

  // D-03: hydrate the persisted session index. loadSessions keeps a
  // still-valid active id, so re-mounting (navigating back) never hijacks the
  // highlight — this was dead code before, which is why the sidebar said
  // "No chats yet" over a live thread.
  useEffect(() => {
    useSessionStore.getState().loadSessions();
  }, []);

  // D-03: list == highlight == displayed thread. A thread that has messages
  // but no session id (first run after upgrade, or a wiped index) is
  // registered under a fresh session — titled by its first user message, so
  // "+ New" style "New chat 16:40" rows stop accumulating under real chats.
  useEffect(() => {
    if (chat.streaming || chat.messages.length === 0) return;
    const sessionsState = useSessionStore.getState();
    const current = chat.activeSessionId ?? null;
    if (current !== null && sessionsState.sessions.some((s) => s.id === current)) {
      if (sessionsState.activeSessionId !== current) sessionsState.setActiveSession(current);
      return;
    }
    const target = sessionsState.createSession();
    useChatStore.getState().attachSession(target);
    useSessionStore.getState().setActiveSession(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat.messages, chat.streaming, chat.activeSessionId]);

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
    // Voice notes and phases belong to the provider that produced them; a
    // provider switch must not strand a stale error under the composer (D-04).
    setVoiceError(null);
    setVoicePhase((p) => (p === "error" ? "idle" : p));
    // Only re-sync when the provider itself changes, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConfig?.id]);

  // Voice availability: the desktop path records audio via MediaRecorder and
  // transcribes it with a ready OpenAI-compatible provider (the Web Speech API
  // is not functional inside WebView2 — proven at runtime). The control is
  // enabled only when BOTH the MediaRecorder API exists AND a ready provider
  // with an endpoint is configured; otherwise it is honestly disabled.
  const caps = providers.report?.caps ?? null;
  // The dedicated speech-to-text provider (verified) drives transcription. A
  // chat-only provider (e.g. DeepSeek) can never transcribe, so the mic must
  // NOT turn green from a chat key alone.
  const sttCapability = caps?.speechToText ?? null;
  const sttConfig: ProviderSttConfig | null = (() => {
    if (!sttCapability?.available || !sttCapability.endpoint || !sttCapability.model) {
      return null;
    }
    const sttEndpoint = sttCapability.endpoint;
    const sttModel = sttCapability.model;
    return {
      provider: "stt",
      profile: "default",
      endpoint: sttEndpoint,
      model: sttModel,
      transcribe: async (audio, mimeType) => {
        const bytes = Array.from(new Uint8Array(await audio.arrayBuffer()));
        return invokeCommand<string>("ai_transcribe_audio", {
          request: {
            provider: "stt",
            profile: "default",
            endpoint: sttEndpoint,
            model: sttModel,
            audio: bytes,
            mime_type: mimeType,
          },
        });
      },
    };
  })();
  const sttUnavailable =
    sttConfig !== null && sttUnavailableFor !== null && sttUnavailableFor === sttConfig.provider;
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
    // Moving on clears any stale voice note; it only persists while the voice
    // flow itself is in error (D-04: the note used to stick forever).
    setVoiceError(null);
    setVoicePhase((p) => (p === "error" ? "idle" : p));
    void chat.sendStreaming(content, {
      attachments: attach,
      providerKind: selectedConfig?.kind ?? null,
    });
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

  /** Shared ingestion for picker, drag-and-drop, and clipboard paste. */
  async function addFiles(files: Array<File>, source: AttachmentSource): Promise<void> {
    setFileError(null);
    const providerKind = selectedConfig?.kind ?? null;
    let imageCount = attachments.filter((a) => a.kind === "image").length;
    for (const file of files) {
      const validation = validateAttachment(file.name, file.size, file.type);
      if (!validation.ok) {
        setFileError(validation.error);
        continue;
      }
      const kind = attachmentKindFor(file.name, file.type);
      if (kind === "image" && imageCount >= MAX_IMAGE_ATTACHMENTS) {
        setFileError(`You can attach up to ${MAX_IMAGE_ATTACHMENTS} images per message.`);
        continue;
      }
      try {
        const descriptor = await processAttachment(file, { source, providerKind });
        setAttachments((prev) => [...prev, descriptor]);
        if (kind === "image") imageCount += 1;
      } catch (error) {
        setFileError(`Could not attach "${file.name}": ${errorMessage(error)}`);
      }
    }
  }

  /**
   * Attach a workspace capture so the copilot can discuss the actual part or
   * section. The presence policy is asked first: a refusal captures nothing.
   */
  async function captureInto(kind: VisionKind): Promise<void> {
    setFileError(null);
    const surface = kind === "viewport" ? viewportSurfaces[0] : sectionSurface;
    if (!surface) {
      setFileError(
        kind === "viewport"
          ? "No 3D viewport is open to capture."
          : "No section has been previewed yet — inspect one in the airfoil workbench; it then stays capturable here.",
      );
      return;
    }
    const imageCount = attachments.filter((attachment) => attachment.kind === "image").length;
    const replacesExisting = attachments.some(
      (attachment) => attachment.source === "capture" && attachment.captureKind === kind,
    );
    if (imageCount >= MAX_IMAGE_ATTACHMENTS && !replacesExisting) {
      setFileError(`You can attach up to ${MAX_IMAGE_ATTACHMENTS} images per message.`);
      return;
    }
    setCaptureBusy(true);
    try {
      const outcome = await captureSurface(surface, usePresencePolicyStore.getState().policy);
      if (!outcome.ok) {
        setFileError(outcome.reason);
        return;
      }
      const descriptor = visionCaptureToAttachment(outcome.capture, {
        providerKind: selectedConfig?.kind ?? null,
      });
      // One capture per surface kind: a second click replaces the first rather
      // than stacking near-identical pictures into the message.
      setAttachments((previous) => [
        ...previous.filter(
          (attachment) => !(attachment.source === "capture" && attachment.captureKind === kind),
        ),
        descriptor,
      ]);
    } finally {
      setCaptureBusy(false);
    }
  }

  function captureTitle(kind: VisionKind): string {
    const surface = kind === "viewport" ? viewportSurfaces[0] : sectionSurface;
    if (!surface) {
      return kind === "viewport"
        ? "No 3D viewport is open to capture."
        : "No section has been previewed yet — inspect one in the airfoil workbench, then it stays capturable here.";
    }
    const verdict = presenceVerdict(policy, kind);
    return verdict.allowed
      ? `Attach a PNG of the ${surface.label} so the copilot can discuss it. It is a picture, not a measurement.`
      : verdict.reason;
  }

  function onFiles(event: ChangeEvent<HTMLInputElement>): void {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    void addFiles(files, "picker");
  }

  /**
   * Ctrl/Cmd+V: images (single, multiple, or mixed with text) become
   * attachments; a text-only paste keeps the browser's default insert.
   */
  function onComposerPaste(event: ClipboardEvent<HTMLTextAreaElement>): void {
    const data = event.clipboardData;
    if (!data) return;
    const files: File[] = [];
    for (const item of Array.from(data.items ?? [])) {
      if (item.kind === "file" && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length === 0) return;
    event.preventDefault();
    const text = data.getData("text/plain");
    if (text) {
      setComposer((current) =>
        current ? `${current}${current.endsWith(" ") ? "" : " "}${text}` : text,
      );
    }
    void addFiles(files, "clipboard");
  }

  function hasFileItems(dataTransfer: DataTransfer | null): boolean {
    return Array.from(dataTransfer?.types ?? []).includes("Files");
  }

  function onComposerDragOver(event: DragEvent<HTMLElement>): void {
    if (!hasFileItems(event.dataTransfer)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    setDragOver(true);
  }

  function onComposerDragLeave(): void {
    setDragOver(false);
  }

  function onComposerDrop(event: DragEvent<HTMLElement>): void {
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length === 0) return;
    event.preventDefault();
    setDragOver(false);
    void addFiles(files, "drop");
  }

  function toggleRecording(): void {
    if (!voiceState.enabled) return;
    const current = recognizerRef.current;
    // If we are listening, a second click stops capture and hands the recording
    // to transcription (provider STT) — the UI moves to `processing`. The
    // recognizer fires onEnd once transcription resolves.
    if (current?.isRunning()) {
      setVoicePhase("processing");
      setVoiceLevel(null);
      current.stop();
      return;
    }
    // From idle/error a click requests capture. We only claim `requesting`
    // here; `listening` is asserted by the recognizer's onStart signal.
    const handle = createRecognizer({
      onStart: () => setVoicePhase("listening"),
      onInterim: (text) => setComposer(text),
      onFinal: (text) => setComposer(text),
      // Real analyser RMS from the provider-STT capture path.
      onLevel: (level) => setVoiceLevel(level),
      onError: (message) => {
        setVoiceError(message);
        setVoicePhase("error");
        setVoiceLevel(null);
        // A missing transcription endpoint is a durable fact about this
        // provider — remember it so the mic stops claiming availability.
        if (sttConfig && isTranscriptionUnavailable(message)) {
          setSttUnavailableFor(sttConfig.provider);
        }
      },
      // Keep an ERROR end state as error (D-04: forcing `idle` here stranded a
      // red note under the composer while the mic itself showed idle).
      onEnd: () => {
        setVoicePhase((p) => (p === "error" ? "error" : "idle"));
        setVoiceLevel(null);
      },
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
    // D-18: attachment provenance is a RENDERER-side merge — the gate wire
    // stays exactly {goal, proposal}. id/MIME/sha256 come from the
    // originating user message's attachments; vision_used is the same
    // structural send verdict the chips show, never a claim about pixels.
    const sourceAttachments = attachmentsForAssistant(index, chat.messages);
    const attachmentProvenance = await Promise.all(
      sourceAttachments.map(async (attachment) => {
        const sha256 = attachment.dataBase64 ? await sha256HexOfBase64(attachment.dataBase64) : null;
        const imageSent =
          attachment.kind === "image" &&
          !!attachment.dataBase64 &&
          imageSendVerdict(attachment.mimeType, selectedConfig?.kind ?? null).send;
        return {
          id: attachment.id,
          name: attachment.name,
          kind: attachment.kind,
          mime: attachment.mimeType ?? null,
          sha256,
          vision_used: imageSent,
        };
      }),
    );
    const base: GateProvenanceInput = msg.provenance
      ? {
          provider_id: msg.provenance.provider_id,
          model: msg.provenance.model,
          derived_from_model: msg.provenance.derived_from_model,
          is_template: msg.provenance.is_template,
        }
      : { provider_id: null, model: null, derived_from_model: false, is_template: false };
    await gate.runGate(goal, proposal, { ...base, attachments: attachmentProvenance }, msg.id);
  }

  const selectedCredentialStatus = providers.credentialStatuses[selectedConfig?.id ?? ""] ?? "unknown";
  const selectedTestResult = selectedConfig ? providers.testResults[selectedConfig.id] : undefined;

  // Honest pre-send verdict per attached image — a statement about the
  // provider family's wire format, never a claim that a model can see pixels.
  const imageNotes = attachments
    .filter((a) => a.kind === "image")
    .map((a) => {
      const verdict = imageSendVerdict(a.mimeType, selectedConfig?.kind ?? null);
      return verdict.send ? null : `${a.name} will not be sent — ${verdict.reason}.`;
    })
    .filter((note): note is string => note !== null);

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
          <AiOrb voicePhase={voicePhase} streaming={chat.streaming} />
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
                          {attachment.kind === "step"
                            ? "📐"
                            : attachment.kind === "image"
                              ? "🖼"
                              : "📄"}{" "}
                          {attachment.name}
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

                  {!isUser && !isSystem &&
                    (msg.toolCalls ?? (msg.toolCall ? [msg.toolCall] : [])).map((call, callIndex) => (
                      <ToolCallCard
                        key={`${msg.id}-tool-${callIndex}-${call.name}`}
                        toolCall={call}
                      />
                    ))}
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

          <section className="aie-panel-section">
            <h3>Cloud presence</h3>
            <label className="aie-policy-row">
              <span>Let the copilot see workspace captures</span>
              <input
                type="checkbox"
                checked={policy.cloudPresence}
                disabled={policy.profile === "air_gapped"}
                onChange={(event) =>
                  setPresencePolicy({ ...policy, cloudPresence: event.target.checked })
                }
              />
            </label>
            <label className="aie-policy-row">
              <span>Profile</span>
              <select
                value={policy.profile}
                aria-label="Workspace presence profile"
                onChange={(event) => setPresenceProfile(event.target.value as PresenceProfile)}
              >
                <option value="standard">Standard</option>
                <option value="institution">Institution</option>
                <option value="air_gapped">Air-gapped</option>
              </select>
            </label>
            <label className="aie-policy-row">
              <span>3D viewport</span>
              <input
                type="checkbox"
                checked={policy.allowViewportCapture}
                disabled={!policy.cloudPresence || policy.profile === "air_gapped"}
                onChange={(event) =>
                  setPresencePolicy({ ...policy, allowViewportCapture: event.target.checked })
                }
              />
            </label>
            <label className="aie-policy-row">
              <span>Section drawings</span>
              <input
                type="checkbox"
                checked={policy.allowSectionCapture}
                disabled={!policy.cloudPresence || policy.profile === "air_gapped"}
                onChange={(event) =>
                  setPresencePolicy({ ...policy, allowSectionCapture: event.target.checked })
                }
              />
            </label>
            <p className="aie-modality-reason">{describeProfile(policy.profile)}</p>
          </section>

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

      <footer
        className={`aie-composer-wrap${dragOver ? " aie-drop-active" : ""}`}
        onDragOver={onComposerDragOver}
        onDragLeave={onComposerDragLeave}
        onDrop={onComposerDrop}
      >
        {attachments.length > 0 && (
          <div className="aie-attachment-chips">
            {attachments.map((attachment) => (
              <span
                key={attachment.id}
                className={`aie-chip${attachment.kind === "image" ? " aie-chip-image" : ""}`}
                title={chipTitle(attachment, selectedConfig?.kind ?? null)}
              >
                {attachment.kind === "image" ? (
                  <>
                    {attachment.dataBase64 && attachment.mimeType ? (
                      <img
                        className="aie-chip-thumb"
                        src={`data:${attachment.mimeType};base64,${attachment.dataBase64}`}
                        alt=""
                      />
                    ) : (
                      <span className="aie-chip-thumb aie-chip-thumb-missing" aria-hidden="true">
                        🖼
                      </span>
                    )}
                    <span className="aie-chip-name">{attachment.name}</span>
                    <span className="aie-chip-meta">
                      {attachment.width && attachment.height
                        ? `${attachment.width}×${attachment.height} · `
                        : ""}
                      {attachment.mimeType ?? "image"} · {formatBytes(attachment.byteSize ?? 0)}
                    </span>
                  </>
                ) : (
                  <>
                    {attachment.kind === "step" ? "📐" : "📄"} {attachment.name}
                  </>
                )}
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
              disabled={!voiceState.enabled || voicePhase === "processing" || sttUnavailable}
              title={
                sttUnavailable
                  ? "Voice transcription is unavailable: this provider has no audio transcription endpoint. Chat is unaffected."
                  : !voiceState.enabled
                    ? `Voice not available: ${voiceState.reason}`
                    : voiceState.reason
              }
              aria-label="Voice input"
              aria-pressed={voicePhase === "listening" || voicePhase === "requesting"}
            >
              {voiceIcon(voicePhase)}
            </button>
            <VoiceWaveform level={voiceLevel} active={voicePhase === "listening"} />
            <button
              type="button"
              className="aie-icon-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Attach .txt .csv .json .md .step .stp or images (PNG, JPEG, WebP, GIF) — or paste/drop them"
              aria-label="Attach file or image"
            >
              📎
            </button>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              multiple
              accept=".txt,.csv,.json,.md,.step,.stp,.png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif"
              onChange={(event) => onFiles(event)}
            />
            <span className="aie-capture-group" role="group" aria-label="Show the copilot a workspace capture">
              <button
                type="button"
                className="aie-icon-btn aie-capture-btn"
                onClick={() => void captureInto("viewport")}
                disabled={captureBusy || viewportSurfaces.length === 0}
                title={captureTitle("viewport")}
                aria-label="Capture the 3D viewport for the copilot"
              >
                View
              </button>
              <button
                type="button"
                className="aie-icon-btn aie-capture-btn"
                onClick={() => void captureInto("section")}
                disabled={captureBusy || sectionSurface === null}
                title={captureTitle("section")}
                aria-label="Capture the section drawing for the copilot"
              >
                Section
              </button>
            </span>
            <textarea
              value={composer}
              onChange={(event) => setComposer(event.target.value)}
              onKeyDown={onComposerKeyDown}
              onPaste={onComposerPaste}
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
          {/* D-17 (reproduced t5-url-paste): a URL pasted into the composer is
              plain text — the app never fetches it. Say so up front so the
              composer never implies otherwise. */}
          <p className="aie-composer-note">
            Image URLs in your message are not fetched — paste the image itself or attach it separately.
          </p>
          {!voiceState.enabled && <p className="aie-composer-note">{voiceState.reason}</p>}
          {voiceError && (
            // A provider that has no transcription endpoint at all is an
            // availability verdict — rendered neutrally, not as a red error.
            // Genuine failures (auth, timeout, transport) stay red.
            <p
              className={`aie-composer-note${isTranscriptionUnavailable(voiceError) ? "" : " aie-err-text"}`}
              role="status"
            >
              {voiceError}
            </p>
          )}
          {!voiceError && voicePhaseLabel(voicePhase) && (
            <p className="aie-composer-note aie-voice-status" role="status">{voicePhaseLabel(voicePhase)}</p>
          )}
          {fileError && <p className="aie-composer-note aie-err-text">{fileError}</p>}
          {imageNotes.length > 0 && (
            <p className="aie-composer-note aie-image-note" role="status">
              {imageNotes.join(" ")}
            </p>
          )}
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

      {/* D-18: renderer-side attachment provenance — facts about what left
          this machine for the request that produced the gated reply. */}
      {(result.provenance.attachments ?? []).length > 0 && (
        <div className="aie-gate-attachment-provenance">
          {(result.provenance.attachments ?? []).map((attachment) => (
            <div key={attachment.id} className="aie-gate-attachment-row">
              <span>attachment id: {attachment.id}</span>
              <span>name: {attachment.name}</span>
              <span>kind: {attachment.kind}</span>
              <span>mime: {attachment.mime ?? "not declared"}</span>
              <span>sha256: {attachment.sha256 ?? "unavailable (bytes not retained)"}</span>
              {attachment.kind === "image" && (
                <span>
                  vision-used:{" "}
                  {attachment.vision_used
                    ? "yes (image included in this request)"
                    : "no (image not included in this request)"}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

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

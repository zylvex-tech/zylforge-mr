// Provider management for the AI engineer: config per provider, live registry
// status, connection tests, and native credential status — with persistence.
//
// Contracts:
//   * Configs persist to localStorage under `zylforge-ai-providers`.
//   * `ai_capabilities` is re-read by `refreshStatuses`; the live registry is
//     authoritative for availability chips (never a hard-coded guess).
//   * `test_ai_provider_connection` and `credential_*` are guarded invokes —
//     an unregistered command surfaces its real error.
//   * Secrets NEVER touch the renderer: only status strings are displayed, and
//     the raw secret passes through `credential_set` once and is discarded.

import { create } from "zustand";
import { parseAiCapabilities, type AiCapabilities } from "../aiCapabilities";
import { useChatStore } from "./chatStore";
import { errorMessage, invokeCommand, isTauriRuntime, type InvokeFn } from "./runtime";

export type ProviderKind = "template-offline" | "openai-compatible" | "anthropic" | "local-ollama";
export const PROVIDER_KINDS: ProviderKind[] = [
  "template-offline",
  "openai-compatible",
  "anthropic",
  "local-ollama",
];

export type ProviderConfig = {
  id: ProviderKind;
  name: string;
  kind: ProviderKind;
  endpoint: string;
  model: string;
  profile: string;
  /** User explicitly allowed a custom endpoint (private/HTTP targets). */
  allowPrivate?: boolean;
};

export const PROVIDER_CONFIG_STORAGE_KEY = "zylforge-ai-providers";

/**
 * Validate a model identifier before it is persisted. A model id is a single
 * token: it must not contain whitespace or control characters. Display names
 * (e.g. "deepseek-v4.1-flash 1017") carry a space/build number and are rejected
 * here so they never reach a provider and surface as an HTTP 400. An empty id is
 * allowed (it means "not configured") — emptiness is handled elsewhere.
 */
export function validateModelId(model: string): string | null {
  if (/[\s\u0000-\u001f\u007f]/.test(model)) {
    return (
      "Model ID must be a single token with no spaces or control characters. " +
      'Use the provider\'s API id (e.g. "deepseek-flash"), not the display name.'
    );
  }
  return null;
}

/** Canonical four providers. `template-offline` is always present. */
export function defaultProviderConfigs(): ProviderConfig[] {
  return [
    { id: "template-offline", name: "Offline template", kind: "template-offline", endpoint: "", model: "", profile: "default" },
    { id: "openai-compatible", name: "OpenAI-compatible", kind: "openai-compatible", endpoint: "https://api.openai.com/v1", model: "", profile: "default" },
    { id: "anthropic", name: "Anthropic", kind: "anthropic", endpoint: "https://api.anthropic.com/v1", model: "", profile: "default" },
    { id: "local-ollama", name: "Local Ollama", kind: "local-ollama", endpoint: "http://127.0.0.1:11434", model: "", profile: "default" },
  ];
}

/** Validate/normalize one stored config; null when the id is not a known kind. */
export function normalizeProviderConfig(raw: unknown): ProviderConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const id = String(item.id ?? "");
  if (!(PROVIDER_KINDS as readonly string[]).includes(id)) return null;
  const kind = id as ProviderKind;
  return {
    id: kind,
    name: typeof item.name === "string" && item.name.trim() ? item.name : id,
    kind,
    endpoint: typeof item.endpoint === "string" ? item.endpoint : "",
    model: typeof item.model === "string" ? item.model : "",
    profile: typeof item.profile === "string" && item.profile.trim() ? item.profile : "default",
    allowPrivate: item.allowPrivate === true || item.allow_private === true,
  };
}

/** Parse stored configs; always merge over the defaults so all four exist. */
export function parseProviderConfigs(raw: string | null | undefined): ProviderConfig[] {
  const defaults = defaultProviderConfigs();
  if (!raw) return defaults;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return defaults;
  }
  if (!Array.isArray(parsed)) return defaults;
  const merged = new Map<ProviderKind, ProviderConfig>();
  for (const entry of parsed) {
    const config = normalizeProviderConfig(entry);
    if (config) merged.set(config.id, config);
  }
  return defaults.map((def) => merged.get(def.id) ?? def);
}

export function serializeProviderConfigs(configs: ProviderConfig[]): string {
  return JSON.stringify(configs);
}

export function saveProviderConfigs(configs: ProviderConfig[]): void {
  try {
    localStorage.setItem(PROVIDER_CONFIG_STORAGE_KEY, serializeProviderConfigs(configs));
  } catch {
    /* quota exceeded / private mode — configs stay in memory */
  }
}

export function loadProviderConfigs(): ProviderConfig[] {
  try {
    return parseProviderConfigs(localStorage.getItem(PROVIDER_CONFIG_STORAGE_KEY));
  } catch {
    return defaultProviderConfigs();
  }
}

/** Rich capability matching the `ai_capabilities` wire shape exactly. */
export type RichProviderCapability = {
  id: string;
  name: string;
  kind: string;
  modelDerived: boolean;
  availability: string;
  ready: boolean;
  model: string | null;
  offline: boolean;
  requiresAuth: boolean;
};

export type CapabilitiesReport = {
  caps: AiCapabilities;
  providers: RichProviderCapability[];
};

/** Defensive parse of the live registry (accepts string or object). */
export function parseRichProviders(raw: unknown): RichProviderCapability[] {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error("invalid ai capabilities response");
    }
  }
  if (!value || typeof value !== "object") throw new Error("invalid ai capabilities response");
  const root = value as { text_intent?: { providers?: unknown[] } };
  if (!Array.isArray(root.text_intent?.providers)) throw new Error("invalid ai capabilities response");
  return root.text_intent.providers.map((entry) => {
    if (!entry || typeof entry !== "object") throw new Error("invalid ai capabilities response");
    const item = entry as Record<string, unknown>;
    return {
      id: String(item.id ?? ""),
      name: String(item.name ?? item.id ?? "provider"),
      kind: String(item.kind ?? "unknown"),
      modelDerived: item.model_derived === true,
      availability: String(item.availability ?? "unknown"),
      ready: item.ready === true,
      model: typeof item.model === "string" ? item.model : null,
      offline: item.offline === true,
      requiresAuth: item.requires_auth === true,
    };
  });
}

export type CredentialStatus = "unknown" | "not_required" | "not_configured" | "configured" | "error";

/** Normalize a credential status from any wire shape (kernel SCREAMING_SNAKE_CASE or lowercase). */
export function normalizeCredentialStatus(value: unknown): CredentialStatus {
  const status = String(value ?? "unknown").toLowerCase();
  if (status === "not_required" || status === "not_configured" || status === "configured" || status === "error") {
    return status as CredentialStatus;
  }
  return "unknown";
}

export function credentialStatusLabel(status: CredentialStatus): string {
  switch (status) {
    case "not_required":
      return "No credentials required";
    case "not_configured":
      return "No credentials configured";
    case "configured":
      return "Credentials configured";
    case "error":
      return "Credential check failed";
    default:
      return "Credential status unknown";
  }
}

/** Guarded read of `ai_capabilities` → live report (caps + rich providers). */
export async function refreshCapabilitiesReport(invokeFn?: InvokeFn): Promise<CapabilitiesReport> {
  const fn = invokeFn ?? invokeCommand;
  const raw = await fn<unknown>("ai_capabilities");
  const serialized = typeof raw === "string" ? raw : JSON.stringify(raw);
  return { caps: parseAiCapabilities(serialized), providers: parseRichProviders(raw) };
}

// Typed connection-test outcome. The UI distinguishes these so a failed test is
// never a silent no-op: it always renders an explicit auth/network/config state.
export type ConnectionTestStatus =
  | "success"
  | "auth_error"
  | "network_error"
  | "timeout"
  | "invalid_configuration"
  | "not_configured"
  | "provider_error";

export type ConnectionTestResult = { ok: boolean; message: string; status: ConnectionTestStatus };

/** Map the kernel's native status string to a typed UI state. */
export function classifyConnectionStatus(status: string): ConnectionTestStatus {
  switch (status) {
    case "READY":
    case "VERIFIED":
      return "success";
    case "NOT_CONFIGURED":
      return "not_configured";
    case "AUTH_REQUIRED":
    case "AI_AUTH_REJECTED":
      return "auth_error";
    case "UNREACHABLE":
    case "NOT_INSTALLED":
      return "network_error";
    case "TIMEOUT":
    case "AI_TIMEOUT":
      return "timeout";
    case "DISABLED":
    case "CONFIGURED_UNVERIFIED":
    case "FAILED":
    case "ERROR":
    default:
      return "provider_error";
  }
}

/** Classify a thrown/normalized error string into a typed UI state. */
export function classifyConnectionError(message: string): ConnectionTestStatus {
  const lower = message.toLowerCase();
  if (lower.includes("authorization") || lower.includes("auth_rejected") || lower.includes("401") || lower.includes("403")) {
    return "auth_error";
  }
  if (lower.includes("timeout") || lower.includes("timed out")) {
    return "timeout";
  }
  if (
    lower.includes("could not reach") ||
    lower.includes("network") ||
    lower.includes("dns") ||
    lower.includes("transport") ||
    lower.includes("connection refused") ||
    lower.includes("not installed")
  ) {
    return "network_error";
  }
  if (
    lower.includes("invalid url") ||
    lower.includes("invalid configuration") ||
    lower.includes("endpoint") ||
    lower.includes("base_url") ||
    lower.includes("bad_request") ||
    lower.includes("rejected the request") ||
    lower.includes("model_not_found") ||
    lower.includes("not found")
  ) {
    return "invalid_configuration";
  }
  return "provider_error";
}

/** Guarded `test_ai_provider_connection`; never throws — returns a typed result. */
export async function testConnection(
  config: ProviderConfig,
  invokeFn?: InvokeFn,
): Promise<ConnectionTestResult> {
  const fn = invokeFn ?? invokeCommand;
  try {
    const raw = await fn<unknown>("test_ai_provider_connection", {
      // The Tauri command takes a single `request` parameter — the args MUST be
      // wrapped or the native side cannot deserialize them and every connection
      // test reports a spurious failure.
      request: {
        provider: config.id,
        profile: config.profile,
        endpoint: config.endpoint,
        model: config.model,
        allow_private: config.allowPrivate ?? false,
      },
    });
    // The Rust command returns `Result<String, String>` — a JSON-serialized
    // ProviderConnectionResult string (on Ok) or an error string (on Err).
    // Tauri's IPC delivers the Ok value as a JS string; parse it. Also accept
    // the object shapes for robustness/tests.
    let parsed: Record<string, unknown> | null = null;
    if (typeof raw === "string") {
      try {
        const value = JSON.parse(raw) as unknown;
        if (value && typeof value === "object") parsed = value as Record<string, unknown>;
      } catch {
        // Not JSON — a plain error string; surface it below.
      }
    } else if (raw && typeof raw === "object") {
      parsed = raw as Record<string, unknown>;
    }
    // Native shape: { provider, status: READY|NOT_CONFIGURED|AUTH_REQUIRED|UNREACHABLE|ERROR, reason, model }.
    if (parsed && typeof parsed.status === "string") {
      const reason =
        typeof parsed.reason === "string" && parsed.reason
          ? parsed.reason
          : "Provider connection test completed.";
      const status = classifyConnectionStatus(parsed.status);
      return { ok: status === "success", message: reason, status };
    }
    // Fallback shape: { ok, message }.
    if (parsed && parsed.ok === false) {
      const message =
        typeof parsed.message === "string" ? parsed.message : "Connection test reported failure.";
      return { ok: false, message, status: classifyConnectionError(message) };
    }
    if (parsed && typeof parsed.message === "string" && parsed.message) {
      return { ok: true, message: parsed.message, status: "success" };
    }
    // Plain error string from the kernel (non-JSON).
    if (typeof raw === "string" && raw.trim()) {
      return { ok: false, message: raw, status: classifyConnectionError(raw) };
    }
    // Unknown shape must not claim a green "Connection succeeded."
    return { ok: false, message: "Provider connection test completed with an unknown result.", status: "provider_error" };
  } catch (error) {
    const message = errorMessage(error);
    return { ok: false, message, status: classifyConnectionError(message) };
  }
}

/**
 * Guarded `ai_list_models`: fetch the model ids an OpenAI-compatible endpoint
 * advertises, using the stored credential. Returns the id list; throws a
 * human-readable error on failure so the Settings UI can surface it.
 */
export async function fetchModels(
  config: ProviderConfig,
  invokeFn?: InvokeFn,
): Promise<string[]> {
  const fn = invokeFn ?? invokeCommand;
  const raw = await fn<unknown>("ai_list_models", {
    request: {
      provider: config.id,
      profile: config.profile,
      endpoint: config.endpoint,
      model: config.model,
      allow_private: config.allowPrivate ?? false,
    },
  });
  let parsed: Record<string, unknown> | null = null;
  if (typeof raw === "string") {
    try {
      const value = JSON.parse(raw) as unknown;
      if (value && typeof value === "object") parsed = value as Record<string, unknown>;
    } catch {
      // Not JSON — the kernel surfaced a plain error string; rethrow it.
      if (raw.trim()) throw new Error(raw);
    }
  } else if (raw && typeof raw === "object") {
    parsed = raw as Record<string, unknown>;
  }
  if (parsed && Array.isArray(parsed.models)) {
    return parsed.models.filter((m): m is string => typeof m === "string");
  }
  throw new Error("Model list was not returned by the provider.");
}

/** Guarded `credential_status`; a missing command reports "error" honestly. */
export async function getCredentialStatus(config: ProviderConfig, invokeFn?: InvokeFn): Promise<CredentialStatus> {
  const fn = invokeFn ?? invokeCommand;
  try {
    const raw = await fn<unknown>("credential_status", {
      provider: config.id,
      profile: config.profile,
    });
    // Rust returns `Result<String, String>` — a JSON-serialized
    // CredentialStatusResult string. Parse it, then read `status`.
    let parsed: Record<string, unknown> | null = null;
    if (typeof raw === "string") {
      try {
        const value = JSON.parse(raw) as unknown;
        if (value && typeof value === "object") parsed = value as Record<string, unknown>;
      } catch {
        // Not JSON — fall through and treat the raw string as the status.
      }
    } else if (raw && typeof raw === "object") {
      parsed = raw as Record<string, unknown>;
    }
    if (parsed && parsed.status !== undefined) return normalizeCredentialStatus(parsed.status);
    return normalizeCredentialStatus(parsed ?? raw);
  } catch {
    return "error";
  }
}

/** Guarded `credential_set`. The secret is passed to the kernel and discarded. */
export async function setCredential(config: ProviderConfig, secret: string, invokeFn?: InvokeFn): Promise<void> {
  const fn = invokeFn ?? invokeCommand;
  await fn<void>("credential_set", { provider: config.id, profile: config.profile, secret });
}

/**
 * Guarded `ai_register_provider`: push the user's Settings-configured provider
 * (endpoint, model) plus the OS-stored credential into the kernel registry so
 * the shared chat pipeline (`ai_chat_send` / `ai_chat_stream_start`) resolves
 * it by id. Returns the provider's post-registration connection status.
 */
export async function registerProvider(
  config: ProviderConfig,
  invokeFn?: InvokeFn,
): Promise<ConnectionTestResult> {
  const fn = invokeFn ?? invokeCommand;
  try {
    const raw = await fn<unknown>("ai_register_provider", {
      request: {
        provider: config.id,
        profile: config.profile,
        endpoint: config.endpoint,
        model: config.model,
        allow_private: config.allowPrivate ?? false,
      },
    });
    let parsed: Record<string, unknown> | null = null;
    if (typeof raw === "string") {
      try {
        const value = JSON.parse(raw) as unknown;
        if (value && typeof value === "object") parsed = value as Record<string, unknown>;
      } catch {
        // Not JSON — a plain error string; surface it below.
      }
    } else if (raw && typeof raw === "object") {
      parsed = raw as Record<string, unknown>;
    }
    if (parsed && typeof parsed.status === "string") {
      const reason =
        typeof parsed.reason === "string" && parsed.reason
          ? parsed.reason
          : "Provider registration completed.";
      const status = classifyConnectionStatus(parsed.status);
      return { ok: status === "success", message: reason, status };
    }
    if (typeof raw === "string" && raw.trim()) {
      const status = classifyConnectionError(raw);
      return { ok: false, message: raw, status };
    }
    return { ok: true, message: "Provider registered.", status: "success" };
  } catch (error) {
    const message = errorMessage(error);
    return { ok: false, message, status: classifyConnectionError(message) };
  }
}

/** Guarded `credential_delete`. */
export async function deleteCredential(config: ProviderConfig, invokeFn?: InvokeFn): Promise<void> {
  const fn = invokeFn ?? invokeCommand;
  await fn<void>("credential_delete", { provider: config.id, profile: config.profile });
}

// ---------------------------------------------------------------------------
// Zustand store — provider statuses consumed by the AiEngineer screen.
// ---------------------------------------------------------------------------

export type ProviderStatus = {
  config: ProviderConfig;
  capability: RichProviderCapability | null;
  credential: CredentialStatus;
  testing: boolean;
  testResult: ConnectionTestResult | null;
  error: string | null;
};

export type ProviderReportStatus = "checking" | "ready" | "error" | "preview";

export type ProviderConfigStoreState = {
  configs: ProviderConfig[];
  report: CapabilitiesReport | null;
  reportStatus: ProviderReportStatus;
  credentialStatuses: Record<string, CredentialStatus>;
  testing: string | null;
  testResults: Record<string, ConnectionTestResult>;
  lastError: string | null;
  modelLists: Record<string, string[]>;
  modelListLoading: string | null;
  modelListError: string | null;
  load: () => void;
  refresh: () => Promise<void>;
  saveConfig: (config: ProviderConfig) => void;
  test: (config: ProviderConfig, secret?: string) => Promise<ConnectionTestResult>;
  saveAndTest: (config: ProviderConfig, secret?: string) => Promise<ConnectionTestResult>;
  fetchModels: (config: ProviderConfig) => Promise<string[]>;
  setCredentialSecret: (config: ProviderConfig, secret: string) => Promise<void>;
  removeCredential: (config: ProviderConfig) => Promise<void>;
};

export const initialProviderConfigState = {
  configs: loadProviderConfigs(),
  report: null,
  reportStatus: "checking" as ProviderReportStatus,
  credentialStatuses: {} as Record<string, CredentialStatus>,
  testing: null,
  testResults: {} as Record<string, ConnectionTestResult>,
  lastError: null,
  modelLists: {} as Record<string, string[]>,
  modelListLoading: null,
  modelListError: null,
};

/**
 * Push a freshly saved model into the shared chat store. Selecting a provider
 * snapshots the registry's model once; saving the editor used to leave that
 * snapshot stale (or empty), so the very next send failed with
 * `AI_BAD_REQUEST: chat model override is empty` until the provider row was
 * clicked again. Only the chat-selected provider owns the chat model.
 */
function syncChatModel(config: ProviderConfig): void {
  const chat = useChatStore.getState();
  if (chat.provider !== config.id) return;
  const saved = config.model.trim();
  const next = saved ? saved : null;
  if (chat.model !== next) chat.setModel(next);
}

export const useProviderConfigStore = create<ProviderConfigStoreState>((set, get) => ({
  ...initialProviderConfigState,
  load: () => set({ configs: loadProviderConfigs() }),
  refresh: async () => {
    if (!isTauriRuntime()) {
      set({ reportStatus: "preview", report: null, lastError: null });
      return;
    }
    set({ reportStatus: "checking", lastError: null });
    let report: CapabilitiesReport;
    try {
      report = await refreshCapabilitiesReport();
    } catch (error) {
      set({ reportStatus: "error", lastError: `Provider registry unavailable: ${errorMessage(error)}` });
      return;
    }
    const statuses: Record<string, CredentialStatus> = {};
    for (const config of get().configs) {
      if (config.id === "template-offline") {
        statuses[config.id] = "not_required";
        continue;
      }
      statuses[config.id] = await getCredentialStatus(config);
      // Push the Settings-configured provider (endpoint/model + OS credential)
      // into the kernel registry so the shared chat pipeline can resolve it.
      // Local Ollama has no renderer-managed credential — `configured` is
      // never true for it — so it registers by kind instead; otherwise the
      // configured model never reaches the kernel and the report keeps the
      // built-in default model (NOT_CONFIGURED) despite a saved one.
      const registerable =
        statuses[config.id] === "configured" || config.kind === "local-ollama";
      if (config.endpoint.trim() && registerable) {
        await registerProvider(config);
      }
    }
    // Re-read capabilities so the registry now reflects the configured provider.
    try {
      report = await refreshCapabilitiesReport();
    } catch (error) {
      set({ reportStatus: "error", lastError: `Provider registry unavailable: ${errorMessage(error)}` });
      return;
    }
    // D-09: a successful refresh clears a stale lastError — an old failure
    // banner must not outlive the state that produced it.
    set({ report, reportStatus: "ready", credentialStatuses: statuses, lastError: null });
  },
  saveConfig: (config) => {
    const modelError = validateModelId(config.model);
    if (modelError) {
      set({ lastError: modelError });
      return;
    }
    const configs = get().configs.map((entry) => (entry.id === config.id ? config : entry));
    saveProviderConfigs(configs);
    set({ configs });
    syncChatModel(config);
    void get().refresh();
  },
  saveAndTest: async (config, secret) => {
    const modelError = validateModelId(config.model);
    if (modelError) {
      set({ lastError: modelError });
      const result: ConnectionTestResult = { ok: false, message: modelError, status: "invalid_configuration" };
      set((state) => ({ testResults: { ...state.testResults, [config.id]: result } }));
      return result;
    }
    // Persist the configuration, then run the connection test against the
    // SAVED config so chat and the test can never diverge.
    const configs = get().configs.map((entry) => (entry.id === config.id ? config : entry));
    saveProviderConfigs(configs);
    set({ configs, lastError: null });
    syncChatModel(config);
    void get().refresh();
    return get().test(config, secret);
  },
  fetchModels: async (config) => {
    set({ modelListLoading: config.id, modelListError: null });
    try {
      const models = await fetchModels(config);
      set((state) => ({
        modelListLoading: null,
        modelLists: { ...state.modelLists, [config.id]: models },
      }));
      return models;
    } catch (error) {
      const message = errorMessage(error);
      set({ modelListLoading: null, modelListError: `Could not fetch models: ${message}` });
      throw error;
    }
  },
  test: async (config, secret) => {
    set({ testing: config.id, lastError: null });
    // Persist a freshly-typed secret natively (the same sanctioned credential_set
    // path "Set credential" uses) BEFORE the round trip, so the test validates
    // exactly what the user entered rather than a stale/absent stored key. The
    // secret is held in renderer state transiently (as the user typed it), sent
    // once to the OS credential store, and never read back.
    if (secret && secret.trim()) {
      try {
        await setCredential(config, secret.trim());
      } catch (error) {
        const message = `Credential not saved: ${errorMessage(error)}`;
        const result: ConnectionTestResult = { ok: false, message, status: "auth_error" };
        set((state) => ({ testing: null, testResults: { ...state.testResults, [config.id]: result } }));
        return result;
      }
    }
    const result = await testConnection(config);
    set((state) => ({ testing: null, testResults: { ...state.testResults, [config.id]: result } }));
    return result;
  },
  setCredentialSecret: async (config, secret) => {
    try {
      await setCredential(config, secret);
      const status = await getCredentialStatus(config);
      // Register (or re-register) the provider now that the key is stored so
      // chat resolves by id with the fresh credential.
      if (config.endpoint.trim() && status === "configured") {
        await registerProvider(config);
      }
      set((state) => ({
        credentialStatuses: { ...state.credentialStatuses, [config.id]: status },
        lastError: null,
      }));
      // D-09: a newly-stored credential changes which providers are ready —
      // re-read the capability report so the chip/summary stop claiming the
      // offline template once a model-backed provider is configured.
      void get().refresh();
    } catch (error) {
      set({ lastError: `Credential not saved: ${errorMessage(error)}` });
    }
  },
  removeCredential: async (config) => {
    try {
      await deleteCredential(config);
      const status = await getCredentialStatus(config);
      set((state) => ({
        credentialStatuses: { ...state.credentialStatuses, [config.id]: status },
        lastError: null,
      }));
    } catch (error) {
      set({ lastError: `Credential not removed: ${errorMessage(error)}` });
    }
  },
}));

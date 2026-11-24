import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  tauriMock: vi.fn(),
}));

vi.mock("./runtime", () => ({
  isTauriRuntime: () => state.tauriMock(),
  invokeCommand: <T>(cmd: string, args?: Record<string, unknown>) =>
    state.invokeMock(cmd, args) as Promise<T>,
  errorMessage: (error: unknown) => (error instanceof Error ? error.message : String(error)),
  // The provider store syncs the shared chat store's model on save, so the
  // chat store (and its runtime imports) is loaded by this module graph.
  listenFor: async () => () => undefined,
  newId: () => "test-id",
}));

import {
  PROVIDER_CONFIG_STORAGE_KEY,
  classifyConnectionError,
  classifyConnectionStatus,
  credentialStatusLabel,
  defaultProviderConfigs,
  deleteCredential,
  fetchModels,
  getCredentialStatus,
  initialProviderConfigState,
  loadProviderConfigs,
  normalizeCredentialStatus,
  normalizeProviderConfig,
  parseProviderConfigs,
  parseRichProviders,
  refreshCapabilitiesReport,
  registerProvider,
  saveProviderConfigs,
  serializeProviderConfigs,
  setCredential,
  testConnection,
  useProviderConfigStore,
  validateModelId,
  type ProviderConfig,
} from "./providerConfig";
import { useChatStore } from "./chatStore";

// Mirrors the JSON shape emitted by `ai_capabilities` in the kernel.
const REPORT = JSON.stringify({
  text_intent: {
    available: true,
    providers: [
      {
        id: "template-offline",
        name: "Offline template",
        kind: "template",
        model_derived: false,
        availability: "READY",
        ready: true,
        model: null,
        offline: true,
        requires_auth: false,
      },
      {
        id: "openai-compatible",
        name: "OpenAI-compatible",
        kind: "openai_compatible",
        model_derived: true,
        availability: "NOT_CONFIGURED",
        ready: false,
        model: "gpt-4o-mini",
        offline: false,
        requires_auth: true,
      },
    ],
  },
  speech_to_text: { available: false, status: "not_configured", reason: "No STT provider." },
  realtime_voice: { available: false, status: "not_configured", reason: "No voice provider." },
});

describe("providerConfig normalization", () => {
  it("normalizeProviderConfig accepts a known kind and defaults missing fields", () => {
    const config = normalizeProviderConfig({ id: "openai-compatible" });
    expect(config).not.toBeNull();
    expect(config?.name).toBe("openai-compatible");
    expect(config?.endpoint).toBe("");
    expect(config?.model).toBe("");
    expect(config?.profile).toBe("default");
    expect(config?.allowPrivate).toBe(false);
  });

  it("normalizeProviderConfig preserves an explicit allowPrivate (custom endpoint)", () => {
    const config = normalizeProviderConfig({ id: "openai-compatible", allowPrivate: true });
    expect(config?.allowPrivate).toBe(true);
    // The snake_case wire spelling is also accepted.
    expect(normalizeProviderConfig({ id: "openai-compatible", allow_private: true })?.allowPrivate).toBe(true);
  });

  it("normalizeProviderConfig rejects unknown ids", () => {
    expect(normalizeProviderConfig({ id: "skynet" })).toBeNull();
    expect(normalizeProviderConfig(null)).toBeNull();
    expect(normalizeProviderConfig("openai-compatible")).toBeNull();
  });

  it("parseProviderConfigs falls back to defaults on missing/corrupt storage", () => {
    expect(parseProviderConfigs(null)).toEqual(defaultProviderConfigs());
    expect(parseProviderConfigs("not json")).toEqual(defaultProviderConfigs());
    expect(parseProviderConfigs(JSON.stringify({ not: "an array" }))).toEqual(defaultProviderConfigs());
  });

  it("parseProviderConfigs merges stored overrides over the canonical four", () => {
    const override: ProviderConfig = {
      id: "local-ollama",
      name: "My Ollama",
      kind: "local-ollama",
      endpoint: "http://127.0.0.1:11434",
      model: "llama3.2",
      profile: "default",
    };
    const parsed = parseProviderConfigs(JSON.stringify([override]));
    expect(parsed).toHaveLength(4);
    expect(parsed.find((p) => p.id === "local-ollama")?.name).toBe("My Ollama");
    expect(parsed.find((p) => p.id === "local-ollama")?.model).toBe("llama3.2");
    // Others fall back to defaults.
    expect(parsed.find((p) => p.id === "template-offline")).toBeTruthy();
  });

  it("serialize/parse round-trips", () => {
    const configs = defaultProviderConfigs();
    configs[1].model = "gpt-4o";
    const reparsed = parseProviderConfigs(serializeProviderConfigs(configs));
    expect(reparsed[1].model).toBe("gpt-4o");
  });

  it("save/load round-trips through localStorage", () => {
    localStorage.clear();
    const configs = defaultProviderConfigs();
    configs[2].endpoint = "https://custom.example/v1";
    saveProviderConfigs(configs);
    expect(loadProviderConfigs()[2].endpoint).toBe("https://custom.example/v1");
    expect(localStorage.getItem(PROVIDER_CONFIG_STORAGE_KEY)).toContain("custom.example");
  });

  it("normalizeCredentialStatus and labels", () => {
    expect(normalizeCredentialStatus("configured")).toBe("configured");
    expect(normalizeCredentialStatus("not_required")).toBe("not_required");
    expect(normalizeCredentialStatus("ready")).toBe("unknown");
    expect(normalizeCredentialStatus(undefined)).toBe("unknown");
    expect(credentialStatusLabel("configured")).toMatch(/configured/i);
    expect(credentialStatusLabel("not_configured")).toMatch(/no credentials/i);
  });
});

describe("providerConfig live registry", () => {
  it("parseRichProviders reads the full wire shape (offline + requires_auth)", () => {
    const providers = parseRichProviders(REPORT);
    expect(providers).toHaveLength(2);
    expect(providers[0].offline).toBe(true);
    expect(providers[0].requiresAuth).toBe(false);
    expect(providers[1].requiresAuth).toBe(true);
    expect(providers[1].model).toBe("gpt-4o-mini");
    expect(providers[1].ready).toBe(false);
  });

  it("parseRichProviders accepts an already-parsed object", () => {
    const providers = parseRichProviders(JSON.parse(REPORT));
    expect(providers).toHaveLength(2);
  });

  it("parseRichProviders throws on a malformed registry", () => {
    expect(() => parseRichProviders("nope")).toThrow(/invalid ai capabilities response/);
    expect(() => parseRichProviders({ text_intent: { providers: "x" } })).toThrow(
      /invalid ai capabilities response/,
    );
  });

  it("refreshCapabilitiesReport returns caps + rich providers via injected invoke", async () => {
    const invokeFn = vi.fn().mockResolvedValueOnce(REPORT);
    const report = await refreshCapabilitiesReport(invokeFn as never);
    expect(invokeFn).toHaveBeenCalledWith("ai_capabilities");
    expect(report.caps.textIntent.available).toBe(true);
    expect(report.providers).toHaveLength(2);
  });
});

describe("providerConfig guarded commands", () => {
  const config = defaultProviderConfigs()[1]; // openai-compatible

  it("testConnection reports success and failure without throwing", async () => {
    state.invokeMock.mockResolvedValueOnce({ ok: true, message: "200 OK" });
    expect(await testConnection(config)).toEqual({ ok: true, message: "200 OK", status: "success" });

    state.invokeMock.mockResolvedValueOnce({ ok: false, message: "401 unauthorized" });
    expect(await testConnection(config)).toEqual({ ok: false, message: "401 unauthorized", status: "auth_error" });

    state.invokeMock.mockRejectedValueOnce(new Error("test_ai_provider_connection not found"));
    const failed = await testConnection(config);
    expect(failed.ok).toBe(false);
    expect(failed.message).toContain("not found");
  });

  it("wraps test_ai_provider_connection args under `request` to match the Tauri command", async () => {
    state.invokeMock.mockResolvedValueOnce({ status: "READY", reason: "ok" });
    await testConnection(config);
    expect(state.invokeMock).toHaveBeenCalledWith("test_ai_provider_connection", {
      request: {
        provider: config.id,
        profile: config.profile,
        endpoint: config.endpoint,
        model: config.model,
        allow_private: false,
      },
    });
  });

  it("parses the JSON-string result the Rust command actually returns (READY)", async () => {
    state.invokeMock.mockResolvedValueOnce(
      JSON.stringify({ provider: "openai-compatible", status: "READY", reason: "Provider responded successfully.", model: null }),
    );
    const result = await testConnection(config);
    expect(result).toEqual({ ok: true, message: "Provider responded successfully.", status: "success" });
  });

  it("parses the JSON-string result the Rust command actually returns (NOT_CONFIGURED)", async () => {
    state.invokeMock.mockResolvedValueOnce(
      JSON.stringify({ provider: "openai-compatible", status: "NOT_CONFIGURED", reason: "No native credential is configured.", model: null }),
    );
    const result = await testConnection(config);
    expect(result).toEqual({ ok: false, message: "No native credential is configured.", status: "not_configured" });
  });

  it("parses the JSON-string result the Rust command actually returns (AUTH_REQUIRED)", async () => {
    state.invokeMock.mockResolvedValueOnce(
      JSON.stringify({ provider: "openai-compatible", status: "AUTH_REQUIRED", reason: "Provider connection test failed: AI_AUTH_REJECTED: provider rejected credentials (HTTP 401)", model: null }),
    );
    const result = await testConnection(config);
    expect(result.ok).toBe(false);
    expect(result.status).toBe("auth_error");
    expect(result.message).toContain("AI_AUTH_REJECTED");
  });

  it("surfaces a plain non-JSON error string from the kernel", async () => {
    state.invokeMock.mockResolvedValueOnce("AI_TRANSPORT_ERROR: could not reach provider");
    const result = await testConnection(config);
    expect(result.ok).toBe(false);
    expect(result.status).toBe("network_error");
    expect(result.message).toContain("could not reach provider");
  });

  it("does not fabricate success when the result shape is unknown", async () => {
    state.invokeMock.mockResolvedValueOnce(JSON.stringify({}));
    const result = await testConnection(config);
    // Unknown shape must not claim a green "Connection succeeded."
    expect(result.ok).toBe(false);
    expect(result.status).toBe("provider_error");
  });

  it("getCredentialStatus maps kernel status and errors honestly", async () => {
    state.invokeMock.mockResolvedValueOnce({ status: "configured" });
    expect(await getCredentialStatus(config)).toBe("configured");
    state.invokeMock.mockRejectedValueOnce(new Error("credential_status not found"));
    expect(await getCredentialStatus(config)).toBe("error");
  });

  it("getCredentialStatus parses the JSON-string result the kernel returns (uppercase)", async () => {
    state.invokeMock.mockResolvedValueOnce(
      JSON.stringify({ provider: "openai-compatible", profile: "default", status: "NOT_CONFIGURED", reason: "No credential is stored for this provider profile." }),
    );
    expect(await getCredentialStatus(config)).toBe("not_configured");
    state.invokeMock.mockResolvedValueOnce(
      JSON.stringify({ provider: "openai-compatible", profile: "default", status: "CONFIGURED", reason: "Credential exists in Windows Credential Manager." }),
    );
    expect(await getCredentialStatus(config)).toBe("configured");
  });

  it("normalizeCredentialStatus accepts both SCREAMING_SNAKE_CASE and lowercase", () => {
    expect(normalizeCredentialStatus("CONFIGURED")).toBe("configured");
    expect(normalizeCredentialStatus("NOT_CONFIGURED")).toBe("not_configured");
    expect(normalizeCredentialStatus("not_required")).toBe("not_required");
    expect(normalizeCredentialStatus("READY")).toBe("unknown");
  });

  it("setCredential forwards the secret once and never reads it back", async () => {
    await setCredential(config, "sk-super-secret");
    expect(state.invokeMock).toHaveBeenCalledWith("credential_set", {
      provider: "openai-compatible",
      profile: "default",
      secret: "sk-super-secret",
    });
    // The store never exposes the secret value.
    expect(JSON.stringify(useProviderConfigStore.getState())).not.toContain("sk-super-secret");
  });

  it("deleteCredential forwards provider and profile", async () => {
    await deleteCredential(config);
    expect(state.invokeMock).toHaveBeenCalledWith("credential_delete", {
      provider: "openai-compatible",
      profile: "default",
    });
  });

  it("registerProvider wraps args under `request` to match the Tauri command", async () => {
    state.invokeMock.mockResolvedValueOnce(
      JSON.stringify({ provider: "openai-compatible", status: "READY", reason: "OpenAI-compatible registered and ready for chat.", model: "deepseek-v4-flash-vision-exp" }),
    );
    await registerProvider(config);
    expect(state.invokeMock).toHaveBeenCalledWith("ai_register_provider", {
      request: {
        provider: config.id,
        profile: config.profile,
        endpoint: config.endpoint,
        model: config.model,
        allow_private: false,
      },
    });
  });

  it("registerProvider reports READY registration as a success", async () => {
    state.invokeMock.mockResolvedValueOnce(
      JSON.stringify({ provider: "openai-compatible", status: "READY", reason: "OpenAI-compatible registered and ready for chat.", model: null }),
    );
    const result = await registerProvider(config);
    expect(result).toEqual({ ok: true, message: "OpenAI-compatible registered and ready for chat.", status: "success" });
  });

  it("registerProvider reports NOT_CONFIGURED registration honestly", async () => {
    state.invokeMock.mockResolvedValueOnce(
      JSON.stringify({ provider: "openai-compatible", status: "NOT_CONFIGURED", reason: "No native credential is configured for this provider.", model: null }),
    );
    const result = await registerProvider(config);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("No native credential");
  });

  it("registerProvider surfaces a plain error string without fabricating success", async () => {
    state.invokeMock.mockResolvedValueOnce("AI_TRANSPORT_ERROR: could not build HTTP client");
    const result = await registerProvider(config);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("could not build HTTP client");
  });
});

describe("providerConfig store", () => {
  beforeEach(() => {
    localStorage.clear();
    state.invokeMock.mockReset();
    state.tauriMock.mockReset();
    state.tauriMock.mockReturnValue(true);
    useProviderConfigStore.setState({ ...initialProviderConfigState });
  });

  it("saveConfig updates configs and persists to localStorage", () => {
    const store = useProviderConfigStore.getState();
    store.saveConfig({
      id: "openai-compatible",
      name: "OpenAI-compatible",
      kind: "openai-compatible",
      endpoint: "https://custom.example/v1",
      model: "gpt-4o",
      profile: "default",
    });
    const configs = useProviderConfigStore.getState().configs;
    expect(configs.find((c) => c.id === "openai-compatible")?.endpoint).toBe("https://custom.example/v1");
    expect(localStorage.getItem(PROVIDER_CONFIG_STORAGE_KEY)).toContain("custom.example");
  });

  it("saveConfig updates the chat model so a send right after saving uses it", () => {
    // Regression: selecting a provider snapshots the registry's model; saving
    // a new model used to leave chat.model stale/empty, so the next send failed
    // with "chat model override is empty" until the provider row was re-clicked.
    useChatStore.setState({ provider: "local-ollama", model: null });
    useProviderConfigStore.getState().saveConfig({
      id: "local-ollama",
      name: "Local Ollama",
      kind: "local-ollama",
      endpoint: "http://127.0.0.1:11434",
      model: "qwen3:8b",
      profile: "default",
    });
    expect(useChatStore.getState().model).toBe("qwen3:8b");
  });

  it("saveConfig leaves the chat model alone for a provider chat is not using", () => {
    useChatStore.setState({ provider: "openai-compatible", model: "gpt-4o" });
    useProviderConfigStore.getState().saveConfig({
      id: "local-ollama",
      name: "Local Ollama",
      kind: "local-ollama",
      endpoint: "http://127.0.0.1:11434",
      model: "qwen3:8b",
      profile: "default",
    });
    expect(useChatStore.getState().model).toBe("gpt-4o");
  });

  it("refresh in preview reports preview without invoking", async () => {
    state.tauriMock.mockReturnValue(false);
    await useProviderConfigStore.getState().refresh();
    expect(useProviderConfigStore.getState().reportStatus).toBe("preview");
    expect(state.invokeMock).not.toHaveBeenCalled();
  });

  it("refresh reads the registry and credential statuses per config, and registers configured providers", async () => {
    state.invokeMock.mockImplementation((cmd: string) => {
      if (cmd === "ai_capabilities") return Promise.resolve(REPORT);
      if (cmd === "credential_status")
        return Promise.resolve(JSON.stringify({ provider: "openai-compatible", profile: "default", status: "CONFIGURED" }));
      if (cmd === "ai_register_provider")
        return Promise.resolve(JSON.stringify({ provider: "openai-compatible", status: "READY", reason: "OpenAI-compatible registered and ready for chat.", model: null }));
      return Promise.reject(new Error(`unexpected command ${cmd}`));
    });
    await useProviderConfigStore.getState().refresh();
    const store = useProviderConfigStore.getState();
    expect(store.reportStatus).toBe("ready");
    expect(store.report?.providers).toHaveLength(2);
    expect(store.credentialStatuses["template-offline"]).toBe("not_required");
    expect(store.credentialStatuses["openai-compatible"]).toBe("configured");
    // The configured provider was pushed into the kernel registry.
    expect(state.invokeMock).toHaveBeenCalledWith("ai_register_provider", expect.any(Object));
  });

  it("refresh registers Local Ollama even when its credential status is NOT_CONFIGURED", async () => {
    // Regression: Ollama has no renderer-managed credential, so the register
    // gate must key off the provider kind — otherwise a Settings-configured
    // model never reaches the kernel and the report reads NOT_CONFIGURED.
    state.invokeMock.mockImplementation((cmd: string, args?: Record<string, unknown>) => {
      if (cmd === "ai_capabilities") return Promise.resolve(REPORT);
      if (cmd === "credential_status") {
        const provider = typeof args?.provider === "string" ? args.provider : "unknown";
        const status = provider === "local-ollama" ? "NOT_CONFIGURED" : "CONFIGURED";
        return Promise.resolve(JSON.stringify({ provider, profile: "default", status }));
      }
      if (cmd === "ai_register_provider")
        return Promise.resolve(JSON.stringify({ provider: "local-ollama", status: "READY", reason: "Local Ollama provider registered.", model: null }));
      return Promise.reject(new Error(`unexpected command ${cmd}`));
    });
    await useProviderConfigStore.getState().refresh();
    expect(state.invokeMock).toHaveBeenCalledWith(
      "ai_register_provider",
      expect.objectContaining({ request: expect.objectContaining({ provider: "local-ollama" }) }),
    );
  });

  it("refresh surfaces a registry read failure honestly", async () => {
    state.invokeMock.mockRejectedValueOnce(new Error("ai_capabilities not found"));
    await useProviderConfigStore.getState().refresh();
    const store = useProviderConfigStore.getState();
    expect(store.reportStatus).toBe("error");
    expect(store.lastError).toContain("ai_capabilities not found");
  });

  it("setCredentialSecret stores via kernel and refreshes status", async () => {
    state.invokeMock.mockResolvedValueOnce(undefined); // credential_set
    state.invokeMock.mockResolvedValueOnce({ status: "configured" }); // credential_status
    await useProviderConfigStore.getState().setCredentialSecret(defaultProviderConfigs()[1], "sk-x");
    expect(useProviderConfigStore.getState().credentialStatuses["openai-compatible"]).toBe("configured");
    expect(useProviderConfigStore.getState().lastError).toBeNull();
  });
});

describe("providerConfig typed connection states", () => {
  beforeEach(() => {
    state.invokeMock.mockReset();
    useProviderConfigStore.setState({ ...initialProviderConfigState });
  });

  it("classifyConnectionStatus maps every kernel availability to a typed UI state", () => {
    expect(classifyConnectionStatus("READY")).toBe("success");
    expect(classifyConnectionStatus("VERIFIED")).toBe("success");
    expect(classifyConnectionStatus("NOT_CONFIGURED")).toBe("not_configured");
    expect(classifyConnectionStatus("AUTH_REQUIRED")).toBe("auth_error");
    expect(classifyConnectionStatus("AI_AUTH_REJECTED")).toBe("auth_error");
    expect(classifyConnectionStatus("UNREACHABLE")).toBe("network_error");
    expect(classifyConnectionStatus("NOT_INSTALLED")).toBe("network_error");
    expect(classifyConnectionStatus("TIMEOUT")).toBe("timeout");
    expect(classifyConnectionStatus("ERROR")).toBe("provider_error");
    expect(classifyConnectionStatus("CONFIGURED_UNVERIFIED")).toBe("provider_error");
    expect(classifyConnectionStatus("FAILED")).toBe("provider_error");
    expect(classifyConnectionStatus("something-unknown")).toBe("provider_error");
  });

  it("classifyConnectionError distinguishes auth, timeout, network, and config failures", () => {
    expect(classifyConnectionError("AI_AUTH_REJECTED: provider rejected credentials (HTTP 401)")).toBe("auth_error");
    expect(classifyConnectionError("Provider rejected credentials (HTTP 403)")).toBe("auth_error");
    expect(classifyConnectionError("request timed out after 10s")).toBe("timeout");
    expect(classifyConnectionError("could not reach provider (DNS)")).toBe("network_error");
    expect(classifyConnectionError("invalid URL: missing scheme")).toBe("invalid_configuration");
    expect(classifyConnectionError("some provider error")).toBe("provider_error");
    // Error-truth mapping: a rejected request or a missing model id is a config
    // problem, never an outage.
    expect(classifyConnectionError("AI_BAD_REQUEST: provider rejected the request (HTTP 400)")).toBe("invalid_configuration");
    expect(classifyConnectionError("AI_MODEL_NOT_FOUND: model or endpoint not found (HTTP 404)")).toBe("invalid_configuration");
  });

  it("store test(config, secret) persists the typed secret natively BEFORE the round trip", async () => {
    state.invokeMock.mockImplementation((cmd: string) => {
      if (cmd === "credential_set") return Promise.resolve(undefined);
      if (cmd === "test_ai_provider_connection")
        return Promise.resolve(JSON.stringify({ provider: "openai-compatible", status: "READY", reason: "Provider responded successfully.", model: null }));
      return Promise.reject(new Error(`unexpected command ${cmd}`));
    });
    const result = await useProviderConfigStore.getState().test(defaultProviderConfigs()[1], "sk-typed");
    expect(result.ok).toBe(true);
    expect(result.status).toBe("success");
    // The secret was persisted first via the sanctioned credential_set path.
    expect(state.invokeMock).toHaveBeenCalledWith("credential_set", {
      provider: "openai-compatible",
      profile: "default",
      secret: "sk-typed",
    });
    expect(JSON.stringify(useProviderConfigStore.getState())).not.toContain("sk-typed");
  });

  it("store test without a secret does NOT call credential_set (uses the stored credential)", async () => {
    state.invokeMock.mockImplementation((cmd: string) => {
      if (cmd === "test_ai_provider_connection")
        return Promise.resolve(JSON.stringify({ provider: "openai-compatible", status: "NOT_CONFIGURED", reason: "No native credential is configured.", model: null }));
      return Promise.reject(new Error(`unexpected command ${cmd}`));
    });
    const result = await useProviderConfigStore.getState().test(defaultProviderConfigs()[1]);
    expect(result.ok).toBe(false);
    expect(result.status).toBe("not_configured");
    expect(state.invokeMock).not.toHaveBeenCalledWith("credential_set", expect.anything());
  });

  it("store test surfaces a credential-save failure as a typed auth error, never throwing", async () => {
    state.invokeMock.mockRejectedValueOnce(new Error("credential_set not found"));
    const result = await useProviderConfigStore.getState().test(defaultProviderConfigs()[1], "sk-typed");
    expect(result.ok).toBe(false);
    expect(result.status).toBe("auth_error");
    expect(result.message).toContain("Credential not saved");
  });

  it("store saveAndTest persists the config BEFORE running the connection test", async () => {
    state.invokeMock.mockImplementation((cmd: string) => {
      if (cmd === "credential_set") return Promise.resolve(undefined);
      if (cmd === "test_ai_provider_connection")
        return Promise.resolve(JSON.stringify({ provider: "openai-compatible", status: "VERIFIED", reason: "Provider responded successfully.", model: null }));
      return Promise.reject(new Error(`unexpected command ${cmd}`));
    });
    const config = { ...defaultProviderConfigs()[1], endpoint: "https://api.deepseek.com", model: "deepseek-flash" };
    const result = await useProviderConfigStore.getState().saveAndTest(config, "sk-typed");
    expect(result.ok).toBe(true);
    const stored = JSON.parse(localStorage.getItem(PROVIDER_CONFIG_STORAGE_KEY) ?? "[]") as ProviderConfig[];
    const saved = stored.find((c) => c.id === "openai-compatible");
    expect(saved?.model).toBe("deepseek-flash");
    expect(saved?.endpoint).toBe("https://api.deepseek.com");
  });

  it("store saveAndTest refuses a model id with whitespace and never tests", async () => {
    const config = { ...defaultProviderConfigs()[1], model: "deepseek-v4.1-flash 1017" };
    const result = await useProviderConfigStore.getState().saveAndTest(config, "sk-typed");
    expect(result.ok).toBe(false);
    expect(result.status).toBe("invalid_configuration");
    expect(state.invokeMock).not.toHaveBeenCalledWith("test_ai_provider_connection", expect.anything());
  });
});

describe("validateModelId", () => {
  it("accepts a single-token model id, including empty (not-configured)", () => {
    expect(validateModelId("deepseek-flash")).toBeNull();
    expect(validateModelId("deepseek-chat")).toBeNull();
    expect(validateModelId("deepseek-reasoner")).toBeNull();
    expect(validateModelId("")).toBeNull();
  });

  it("rejects a display name with a space or build number", () => {
    expect(validateModelId("deepseek-v4.1-flash 1017")).toContain("no spaces");
    expect(validateModelId("model\nname")).toContain("no spaces");
    expect(validateModelId("model\tname")).toContain("no spaces");
    expect(validateModelId("model\u0000name")).toContain("no spaces");
  });
});

describe("fetchModels", () => {
  const config = defaultProviderConfigs()[1];

  beforeEach(() => {
    state.invokeMock.mockReset();
  });

  it("parses a JSON-string { models: [...] } payload", async () => {
    state.invokeMock.mockResolvedValueOnce(JSON.stringify({ models: ["deepseek-flash", "deepseek-v4-pro"] }));
    await expect(fetchModels(config)).resolves.toEqual(["deepseek-flash", "deepseek-v4-pro"]);
    expect(state.invokeMock).toHaveBeenCalledWith("ai_list_models", {
      request: { provider: "openai-compatible", profile: "default", endpoint: expect.any(String), model: "", allow_private: false },
    });
  });

  it("accepts an object payload", async () => {
    state.invokeMock.mockResolvedValueOnce({ models: ["a", "b"] });
    await expect(fetchModels(config)).resolves.toEqual(["a", "b"]);
  });

  it("rethrows a plain error string from the kernel", async () => {
    state.invokeMock.mockResolvedValueOnce("AI_NOT_CONFIGURED: no native credential");
    await expect(fetchModels(config)).rejects.toThrow("AI_NOT_CONFIGURED");
  });
});

import { useEffect, useMemo, useState } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import { DEFAULT_LOCAL_SETTINGS, parseLocalSettings, serializeLocalSettings, SETTINGS_STORAGE_KEY, type LocalSettings } from "../../domain/settings";
import {
  credentialStatusLabel,
  useProviderConfigStore,
  type ProviderConfig,
} from "../../domain/ai/providerConfig";
import { isTauriRuntime } from "../../domain/ai/runtime";
import { useChatStore } from "../../domain/ai/chatStore";
import { AUTO_MODE_LABELS, AUTO_MODE_DESCRIPTIONS, type AutoModeLevel } from "../../domain/ai/autoMode";

export default function SettingsScreen() {
  const { theme, themes, setTheme } = useTheme();
  const [settings, setSettings] = useState<LocalSettings>(() => parseLocalSettings(window.localStorage.getItem(SETTINGS_STORAGE_KEY)));

  // Full AI provider management, reusing the same store the AI Engineer uses —
  // so credentials/endpoints set here (OpenAI-compatible, Anthropic, Ollama,
  // or a custom OpenAI-compatible endpoint like DeepSeek/OpenRouter) are the
  // same ones the engineer uses. Secrets pass to the native credential store
  // once and are never held in the renderer.
  const providers = useProviderConfigStore();
  const [selectedId, setSelectedId] = useState<ProviderConfig["id"]>("openai-compatible");
  const [endpointDraft, setEndpointDraft] = useState("");
  const [modelDraft, setModelDraft] = useState("");
  const [secret, setSecret] = useState("");

  const selected = useMemo(
    () => providers.configs.find((c) => c.id === selectedId) ?? providers.configs[0] ?? null,
    [providers.configs, selectedId],
  );

  useEffect(() => {
    providers.load();
    void providers.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selected) {
      setEndpointDraft(selected.endpoint);
      setModelDraft(selected.model);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  useEffect(() => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, serializeLocalSettings(settings));
    document.documentElement.dataset.reducedMotion = settings.reducedMotion ? "true" : "false";
  }, [settings]);

  function update(patch: Partial<LocalSettings>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  const capability = providers.report?.providers.find((p) => p.id === selected?.id) ?? null;
  const credential = providers.credentialStatuses[selected?.id ?? ""] ?? "unknown";
  const testResult = selected ? providers.testResults[selected.id] : undefined;
  const isTemplate = selected?.id === "template-offline";
  const isOllama = selected?.id === "local-ollama";

  return (
    <main className="domain-screen settings-screen">
      <header className="domain-screen-header">
        <p className="domain-kicker">Application control plane</p>
        <h1>Settings</h1>
        <p>Local preferences are stored on this device. Credentials, hosted identity, and provider secrets are not managed in the renderer.</p>
      </header>
      <div className="settings-grid">
        <section className="domain-card">
          <h2>Appearance</h2>
          <label>Color environment<select value={theme} onChange={(event) => setTheme(event.target.value as typeof theme)}>{themes.map((id) => <option key={id} value={id}>{id}</option>)}</select></label>
          <label className="settings-check"><input type="checkbox" checked={settings.reducedMotion} onChange={(event) => update({ reducedMotion: event.target.checked })} /> Reduce motion</label>
        </section>
        <section className="domain-card">
          <h2>Engineering</h2>
          <label>Display units<select value={settings.unitSystem} onChange={(event) => update({ unitSystem: event.target.value as LocalSettings["unitSystem"] })}><option value="millimetres">Millimetres (mm)</option><option value="inches">Inches (in)</option></select></label>
          <label>Startup<select value={settings.startupRoute} onChange={(event) => update({ startupRoute: event.target.value as LocalSettings["startupRoute"] })}><option value="workbench">Engineering Workbench</option><option value="last-route">Last local route</option></select></label>
        </section>
        <section className="domain-card settings-ai-card">
          <h2>AI providers</h2>
          <p>Configure a local (Ollama) or cloud provider. For DeepSeek or OpenRouter, choose <strong>OpenAI-compatible</strong> and set the endpoint (e.g. https://openrouter.ai/api/v1). Provider status is read from the native AI registry; secrets are stored in the OS credential store, never in the renderer.</p>

          {!isTauriRuntime() && <p className="settings-status">Provider configuration requires the desktop app; browser preview cannot reach the native registry.</p>}
          {providers.lastError && <p className="settings-status" role="alert">{providers.lastError}</p>}

          <label>Provider
            <select value={selected?.id ?? ""} onChange={(event) => setSelectedId(event.target.value as ProviderConfig["id"])}>
              {providers.configs.map((config) => <option key={config.id} value={config.id}>{config.name}</option>)}
            </select>
          </label>

          {selected && !isTemplate && (
            <>
              <label>Endpoint<input type="text" value={endpointDraft} onChange={(event) => setEndpointDraft(event.target.value)} placeholder="https://api.provider.example/v1" spellCheck={false} /></label>
              <label>Model<input type="text" value={modelDraft} onChange={(event) => setModelDraft(event.target.value)} placeholder="model id" spellCheck={false} /></label>
              <div className="settings-actions">
                <button type="button" onClick={() => { providers.saveConfig({ ...selected, endpoint: endpointDraft.trim(), model: modelDraft.trim() }); void providers.refresh(); }}>Save configuration</button>
                <button type="button" disabled={providers.testing === selected.id} onClick={() => { void providers.test({ ...selected, endpoint: endpointDraft.trim(), model: modelDraft.trim() }, secret.trim()); setSecret(""); }}>{providers.testing === selected.id ? "Testing…" : "Test connection"}</button>
              </div>
              {testResult && (
                <p className={`settings-status ${testResult.ok ? "ok" : "err"} settings-status-${testResult.status}`} role="status" data-status={testResult.status}>{testResult.message}</p>
              )}

              <p className="settings-status">Credential: {credentialStatusLabel(credential)}</p>
              {!isOllama && (
                <label>API key (stored natively, never displayed)<input type="password" value={secret} onChange={(event) => setSecret(event.target.value)} autoComplete="off" placeholder="Paste API key" /></label>
              )}
              {isOllama && (
                <label>API key — optional (only if your Ollama endpoint requires one)<input type="password" value={secret} onChange={(event) => setSecret(event.target.value)} autoComplete="off" /></label>
              )}
              <div className="settings-actions">
                <button type="button" disabled={!secret.trim()} onClick={() => { void providers.setCredentialSecret(selected, secret.trim()); setSecret(""); }}>Set credential</button>
                <button type="button" disabled={credential !== "configured"} onClick={() => void providers.removeCredential(selected)}>Remove credential</button>
              </div>
            </>
          )}

          {isTemplate && <p className="settings-status">The offline template needs no endpoint, model, or credentials. It is a deterministic fallback, not a language model.</p>}

          <div className="settings-actions"><button type="button" onClick={() => void providers.refresh()}>Refresh provider status</button></div>
          {capability && <p className="settings-status">Registry: {capability.availability}{capability.model ? ` · ${capability.model}` : ""}</p>}
        </section>
        <section className="domain-card">
          <h2>Reset local preferences</h2>
          <p>Reset appearance and engineering preferences stored on this device.</p>
          <button type="button" onClick={() => { setSettings({ ...DEFAULT_LOCAL_SETTINGS }); setTheme("forge"); }}>Reset preferences</button>
        </section>
        <section className="domain-card">
          <h2>AI Auto-Mode</h2>
          <p>Control how much autonomy the AI engineer has when proposing and executing operations.</p>
          <label>Autonomy level
            <select
              value={useChatStore.getState().autoMode.level}
              onChange={(event) => useChatStore.getState().setAutoModeLevel(Number(event.target.value) as AutoModeLevel)}
            >
              {(Object.keys(AUTO_MODE_LABELS) as unknown as AutoModeLevel[]).map((level) => (
                <option key={level} value={level}>{AUTO_MODE_LABELS[level]} — {AUTO_MODE_DESCRIPTIONS[level]}</option>
              ))}
            </select>
          </label>
          <p className="settings-status">
            {AUTO_MODE_DESCRIPTIONS[useChatStore.getState().autoMode.level]}
          </p>
        </section>
      </div>
    </main>
  );
}

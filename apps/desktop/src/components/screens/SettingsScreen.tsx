import { useEffect, useMemo, useState } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import { DEFAULT_LOCAL_SETTINGS, parseLocalSettings, serializeLocalSettings, SETTINGS_STORAGE_KEY, type LocalSettings } from "../../domain/settings";
import {
  credentialStatusLabel,
  useProviderConfigStore,
  validateModelId,
  type ProviderConfig,
} from "../../domain/ai/providerConfig";
import { PROVIDER_PRESETS, applyProviderPreset } from "../../domain/aiProviderConfiguration";
import { setSttConfig, probeStt, setSttCredential, type SttStatus } from "../../domain/ai/stt";
import { isTauriRuntime } from "../../domain/ai/runtime";
import { useChatStore } from "../../domain/ai/chatStore";
import { AUTO_MODE_LABELS, AUTO_MODE_DESCRIPTIONS, type AutoModeLevel } from "../../domain/ai/autoMode";

/**
 * Settings — application control plane.
 *
 * Presentation follows the shared screen design language (screen-head +
 * kpi-grid + section-block, the same classes the Integrations screen uses);
 * every handler and store interaction is unchanged.
 */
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
  const [sttEndpoint, setSttEndpoint] = useState("");
  const [sttModel, setSttModel] = useState("");
  const [sttSecret, setSttSecret] = useState("");
  const [sttStatus, setSttStatus] = useState<SttStatus | null>(null);
  const [sttTesting, setSttTesting] = useState(false);
  const [sttBusy, setSttBusy] = useState(false);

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
  const autonomyLevel = useChatStore.getState().autoMode.level;
  const desktop = isTauriRuntime();

  const modelList = selected ? (providers.modelLists[selected.id] ?? []) : [];
  const modelIdError = validateModelId(modelDraft);
  const savedModelMissing =
    selected && !isTemplate && !isOllama && modelList.length > 0 && modelDraft.trim()
      ? !modelList.includes(modelDraft.trim())
      : false;

  const draftChanged =
    selected !== null &&
    (endpointDraft.trim() !== selected.endpoint || modelDraft.trim() !== selected.model);

  const sttReport = providers.report?.caps.speechToText ?? null;
  const sttCurrent: SttStatus | null = sttStatus ?? (sttReport
    ? {
        endpoint: sttReport.endpoint ?? "",
        model: sttReport.model ?? "",
        status: sttReport.status === "verified" || sttReport.status === "configured" || sttReport.status === "failed" ? sttReport.status : "not_configured",
        reason: sttReport.reason,
      }
    : null);

  function handleFetchModels(): void {
    if (!selected || !endpointDraft.trim()) return;
    void providers.fetchModels({ ...selected, endpoint: endpointDraft.trim(), model: modelDraft.trim() }).catch(() => {
      /* error surfaced via modelListError in the store */
    });
  }
  const configuredCount = providers.report?.providers.filter((p) => p.ready).length ?? 0;

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">⚙</span>
          <div>
            <h1 className="screen-title">Settings</h1>
            <p className="screen-domain">Appearance · engineering · AI providers · local control</p>
          </div>
        </div>
        <span
          className={`connection-badge ${desktop && configuredCount > 0 ? "connected" : "not-connected"}`}
          title={desktop
            ? "Counted from the live provider registry. Verify reachability with Test connection below."
            : "Provider configuration requires the desktop app; the browser preview cannot reach the native registry."}
        >
          <span className="dot" />
          {desktop ? `${configuredCount} provider${configuredCount === 1 ? "" : "s"} configured` : "browser preview"}
        </span>
      </header>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Theme</span>
          <span className="kpi-value accent">{theme}</span>
          <span className="kpi-sub">color environment</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Units</span>
          <span className="kpi-value">{settings.unitSystem === "millimetres" ? "mm" : "in"}</span>
          <span className="kpi-sub">display units</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Startup</span>
          <span className="kpi-value">{settings.startupRoute === "workbench" ? "Workbench" : "Last route"}</span>
          <span className="kpi-sub">opening screen</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Autonomy</span>
          <span className="kpi-value">{AUTO_MODE_LABELS[autonomyLevel]}</span>
          <span className="kpi-sub">AI auto-mode</span>
        </div>
      </div>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Appearance</h2>
          <span className="section-block-sub">stored locally on this device</span>
        </div>
        <div className="section-block-body settings-form">
          <label className="settings-field">
            <span>Color environment</span>
            <select value={theme} onChange={(event) => setTheme(event.target.value as typeof theme)}>
              {themes.map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
          </label>
          <label className="settings-field settings-check">
            <input type="checkbox" checked={settings.reducedMotion} onChange={(event) => update({ reducedMotion: event.target.checked })} />
            <span>Reduce motion</span>
          </label>
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Engineering</h2>
          <span className="section-block-sub">defaults for new sessions</span>
        </div>
        <div className="section-block-body settings-form">
          <label className="settings-field">
            <span>Display units</span>
            <select value={settings.unitSystem} onChange={(event) => update({ unitSystem: event.target.value as LocalSettings["unitSystem"] })}>
              <option value="millimetres">Millimetres (mm)</option>
              <option value="inches">Inches (in)</option>
            </select>
          </label>
          <label className="settings-field">
            <span>Startup</span>
            <select value={settings.startupRoute} onChange={(event) => update({ startupRoute: event.target.value as LocalSettings["startupRoute"] })}>
              <option value="workbench">Engineering Workbench</option>
              <option value="last-route">Last local route</option>
            </select>
          </label>
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">AI providers</h2>
          <span className="section-block-sub">secrets live in the OS credential store, never in the renderer</span>
        </div>
        <div className="section-block-body settings-form">
          <p className="section-block-sub">
            Configure a local (Ollama) or cloud provider. For a cloud provider, apply a preset or
            choose <strong>OpenAI-compatible</strong> and set the endpoint yourself. Provider
            status is read from the native AI registry.
          </p>

          {selected?.id === "openai-compatible" && (
            <div className="settings-actions" aria-label="Provider presets">
              {PROVIDER_PRESETS.map((preset) => (
                <button
                  key={preset.presetId}
                  type="button"
                  className="btn"
                  title={`${preset.note} (${preset.endpoint} · ${preset.model})`}
                  onClick={() => {
                    const fill = applyProviderPreset(preset.presetId);
                    if (fill) {
                      setEndpointDraft(fill.endpoint);
                      setModelDraft(fill.model);
                    }
                  }}
                >
                  Use {preset.label} preset
                </button>
              ))}
            </div>
          )}

          {!desktop && (
            <p className="status-pill warn" role="status">provider configuration requires the desktop app — browser preview cannot reach the native registry</p>
          )}
          {providers.lastError && (
            <p className="status-pill err" role="alert">{providers.lastError}</p>
          )}

          <label className="settings-field">
            <span>Provider</span>
            <select value={selected?.id ?? ""} onChange={(event) => setSelectedId(event.target.value as ProviderConfig["id"])}>
              {providers.configs.map((config) => <option key={config.id} value={config.id}>{config.name}</option>)}
            </select>
          </label>

          {selected && !isTemplate && (
            <>
              <label className="settings-field">
                <span>Endpoint</span>
                <input type="text" value={endpointDraft} onChange={(event) => setEndpointDraft(event.target.value)} placeholder="https://api.provider.example/v1" spellCheck={false} />
              </label>
              <label className="settings-field settings-field-inline">
                <input
                  type="checkbox"
                  checked={selected?.allowPrivate === true}
                  onChange={(event) => {
                    const enable = event.target.checked;
                    if (
                      enable &&
                      !window.confirm(
                        "Allow private/HTTP endpoints? This lets you connect to non-public or HTTP-only endpoints (e.g. a local server on your network). Connections stay on your configured transport and redirects are disabled.",
                      )
                    ) {
                      return;
                    }
                    providers.saveConfig({ ...selected, allowPrivate: enable });
                  }}
                />
                <span>Custom endpoint — allow private/HTTP targets</span>
              </label>
              <label className="settings-field">
                <span>Model</span>
                <input
                  type="text"
                  value={modelDraft}
                  onChange={(event) => setModelDraft(event.target.value)}
                  placeholder="model id"
                  spellCheck={false}
                  list="provider-model-list"
                />
                <datalist id="provider-model-list">
                  {modelList.map((id) => <option key={id} value={id} />)}
                </datalist>
              </label>
              <div className="settings-actions">
                <button
                  type="button"
                  className="btn"
                  disabled={!endpointDraft.trim() || providers.modelListLoading === selected.id}
                  onClick={handleFetchModels}
                >
                  {providers.modelListLoading === selected.id ? "Fetching…" : "Fetch models"}
                </button>
              </div>
              {modelIdError && <p className="settings-status err" role="alert">{modelIdError}</p>}
              {providers.modelListError && (
                <p className="settings-status err" role="alert">{providers.modelListError}</p>
              )}
              {!modelIdError && savedModelMissing && (
                <p className="settings-status warn" role="status">
                  The saved model is not in this provider's catalog. Click "Fetch models" to pick a valid id.
                </p>
              )}
              <div className="settings-actions">
                <button type="button" className="btn" onClick={() => { providers.saveConfig({ ...selected, endpoint: endpointDraft.trim(), model: modelDraft.trim() }); void providers.refresh(); }}>Save configuration</button>
                <button
                  type="button"
                  className="btn primary"
                  disabled={providers.testing === selected.id}
                  title={draftChanged ? "Tests the values typed above, not the saved configuration" : "Tests the saved configuration"}
                  onClick={() => { void providers.test({ ...selected, endpoint: endpointDraft.trim(), model: modelDraft.trim() }, secret.trim()); setSecret(""); }}
                >
                  {providers.testing === selected.id ? "Testing…" : draftChanged ? "Test draft" : "Test connection"}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={providers.testing === selected.id}
                  onClick={() => { void providers.saveAndTest({ ...selected, endpoint: endpointDraft.trim(), model: modelDraft.trim() }, secret.trim()); setSecret(""); }}
                >
                  Save and test
                </button>
              </div>
              {testResult && (
                <p className={`settings-status ${testResult.ok ? "ok" : "err"} settings-status-${testResult.status}`} role="status" data-status={testResult.status}>{testResult.message}</p>
              )}
              {testResult?.ok && draftChanged && (
                <p className="settings-status" role="status">
                  Draft tested OK — click "Save configuration" to use it for chat.
                </p>
              )}

              <p className="settings-status">Credential: {credentialStatusLabel(credential)}</p>
              {!isOllama && (
                <label className="settings-field">
                  <span>API key (stored natively, never displayed)</span>
                  <input type="password" value={secret} onChange={(event) => setSecret(event.target.value)} autoComplete="off" placeholder="Paste API key" />
                </label>
              )}
              {isOllama && (
                <label className="settings-field">
                  <span>API key — optional (only if your Ollama endpoint requires one)</span>
                  <input type="password" value={secret} onChange={(event) => setSecret(event.target.value)} autoComplete="off" />
                </label>
              )}
              <div className="settings-actions">
                <button type="button" className="btn" disabled={!secret.trim()} onClick={() => { void providers.setCredentialSecret(selected, secret.trim()); setSecret(""); }}>Set credential</button>
                <button type="button" className="btn" disabled={credential !== "configured"} onClick={() => void providers.removeCredential(selected)}>Remove credential</button>
              </div>
            </>
          )}

          {isTemplate && <p className="settings-status">The offline template needs no endpoint, model, or credentials. It is a deterministic fallback, not a language model.</p>}

          <div className="settings-actions">
            <button type="button" className="btn ghost" onClick={() => void providers.refresh()}>Refresh provider status</button>
          </div>
          {capability && (
            <p className="settings-status">Registry: {capability.availability}{capability.model ? ` · ${capability.model}` : ""}</p>
          )}
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Speech-to-text</h2>
          <span className="section-block-sub">a dedicated transcription provider, separate from chat (DeepSeek cannot transcribe)</span>
        </div>
        <div className="section-block-body settings-form">
          <div className="settings-actions" aria-label="Speech-to-text presets">
            <button type="button" className="btn" onClick={() => { setSttEndpoint("https://api.openai.com/v1"); setSttModel("whisper-1"); }}>Use OpenAI preset</button>
            <button type="button" className="btn" onClick={() => { setSttEndpoint("https://api.groq.com/openai/v1"); setSttModel("whisper-large-v3-turbo"); }}>Use Groq preset</button>
          </div>
          <label className="settings-field">
            <span>Endpoint</span>
            <input type="text" value={sttEndpoint} onChange={(event) => setSttEndpoint(event.target.value)} placeholder="https://api.openai.com/v1" spellCheck={false} />
          </label>
          <label className="settings-field">
            <span>Model</span>
            <input type="text" value={sttModel} onChange={(event) => setSttModel(event.target.value)} placeholder="whisper-1" spellCheck={false} />
          </label>
          <label className="settings-field">
            <span>API key (stored natively under "stt", never displayed)</span>
            <input type="password" value={sttSecret} onChange={(event) => setSttSecret(event.target.value)} autoComplete="off" placeholder="Paste API key" />
          </label>
          <div className="settings-actions">
            <button type="button" className="btn" disabled={sttBusy} onClick={() => {
              void (async () => {
                setSttBusy(true);
                try {
                  if (sttSecret.trim()) await setSttCredential(sttSecret.trim());
                  setSttStatus(await setSttConfig(sttEndpoint, sttModel));
                  setSttSecret("");
                } catch (error) {
                  setSttStatus({ endpoint: sttEndpoint, model: sttModel, status: "failed", reason: `STT not saved: ${error instanceof Error ? error.message : String(error)}` });
                } finally {
                  setSttBusy(false);
                }
              })();
            }}>Save STT</button>
            <button type="button" className="btn primary" disabled={sttTesting} onClick={() => {
              void (async () => {
                setSttTesting(true);
                try {
                  setSttStatus(await probeStt());
                } catch (error) {
                  setSttStatus({ endpoint: sttEndpoint, model: sttModel, status: "failed", reason: `STT test failed: ${error instanceof Error ? error.message : String(error)}` });
                } finally {
                  setSttTesting(false);
                }
              })();
            }}>{sttTesting ? "Testing…" : "Test STT"}</button>
            <button type="button" className="btn ghost" onClick={() => {
              void (async () => {
                const confirmed = window.confirm("Are you sure you want to clear the STT configuration? This will remove the saved endpoint and model.");
                if (!confirmed) return;
                setSttBusy(true);
                try {
                  const status = await setSttConfig("", "");
                  setSttStatus(status);

                  // Only reset form state after a successful clear.
                  // Persistence-removal failure still returns "not_configured"
                  // but with a different reason; we guard against that here.
                  if (
                    status.status === "not_configured" &&
                    status.reason.includes("saved configuration removed")
                  ) {
                    setSttEndpoint("");
                    setSttModel("");
                  }
                } catch (error) {
                  setSttStatus({ endpoint: sttEndpoint, model: sttModel, status: "failed", reason: `STT clear failed: ${error instanceof Error ? error.message : String(error)}` });
                } finally {
                  setSttBusy(false);
                }
              })();
            }}>Clear STT</button>
          </div>
          {sttCurrent && (
            <p className={`settings-status ${sttCurrent.status === "verified" ? "ok" : sttCurrent.status === "failed" ? "err" : ""}`} role="status" data-status={sttCurrent.status}>
              {sttCurrent.status === "verified" ? "Speech-to-text verified" : sttCurrent.status === "failed" ? "Speech-to-text failed" : sttCurrent.status === "configured" ? "Speech-to-text configured (unverified)" : "Speech-to-text not configured"}{sttCurrent.reason ? ` — ${sttCurrent.reason}` : ""}
            </p>
          )}
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">AI auto-mode</h2>
          <span className="section-block-sub">how much autonomy the AI engineer has</span>
        </div>
        <div className="section-block-body settings-form">
          <label className="settings-field">
            <span>Autonomy level</span>
            <select
              value={autonomyLevel}
              onChange={(event) => useChatStore.getState().setAutoModeLevel(Number(event.target.value) as AutoModeLevel)}
            >
              {(Object.keys(AUTO_MODE_LABELS) as unknown as AutoModeLevel[]).map((level) => (
                <option key={level} value={level}>{AUTO_MODE_LABELS[level]} — {AUTO_MODE_DESCRIPTIONS[level]}</option>
              ))}
            </select>
          </label>
          <p className="settings-status">{AUTO_MODE_DESCRIPTIONS[autonomyLevel]}</p>
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Reset local preferences</h2>
          <span className="section-block-sub">appearance and engineering preferences on this device</span>
        </div>
        <div className="section-block-body settings-form">
          <p className="section-block-sub">
            Resets theme, units, startup route, and reduced-motion to their defaults. Workspaces,
            projects, and credentials are not touched.
          </p>
          <div className="settings-actions">
            <button type="button" className="btn danger" onClick={() => { setSettings({ ...DEFAULT_LOCAL_SETTINGS }); setTheme("forge"); }}>Reset preferences</button>
          </div>
        </div>
      </section>
    </div>
  );
}

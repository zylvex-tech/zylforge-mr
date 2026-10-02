// D0 feature-history panel — surfaces the session model's real feature
// sequence (deterministic authored order) and edits numeric parameters of a
// selected feature through the kernel's fail-closed edit/regenerate command.
//
// Truth rules honoured here:
//  * Every row comes from `get_feature_history` (kernel state, nothing invented).
//  * Failed/suppressed features render their real state.
//  * A failed parameter edit leaves the model untouched and shows the kernel's
//    named error — no fake success.

import { useCallback, useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { isTauriRuntime } from "../../domain/ai/runtime";
import {
  UNDO_STATE_CHANGED_EVENT,
  notifyEngineeringStateChanged,
  useProjectStatusStore,
} from "../../domain/projectStatus";

export interface FeatureHistoryRow {
  id: string;
  kind: string;
  state: string;
  suppressed: boolean;
  error: string | null;
  authored_index: number;
  parameters: Record<string, unknown>;
}

export interface NumericParameter {
  key: string;
  value: number;
}

/** Extract the numeric, finite, user-editable parameters from a feature row.
 * Profile/alias values are not D0-editable and are filtered out here. */
export function numericParametersOf(row: FeatureHistoryRow): NumericParameter[] {
  return Object.entries(row.parameters ?? {})
    .map(([key, value]) => ({ key, value }))
    .filter(
      (entry): entry is { key: string; value: number } =>
        typeof entry.value === "number" && Number.isFinite(entry.value),
    )
    .sort((a, b) => a.key.localeCompare(b.key));
}

function parseHistory(raw: string): FeatureHistoryRow[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("feature history payload is not a list");
  return parsed as FeatureHistoryRow[];
}

interface Props {
  onLog?: (message: string, level?: "info" | "ok" | "warn" | "error") => void;
}

export default function FeatureHistoryPanel({ onLog }: Props) {
  const [rows, setRows] = useState<FeatureHistoryRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [applying, setApplying] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const refreshStatus = useProjectStatusStore((s) => s.refresh);

  const reload = useCallback(async (): Promise<void> => {
    if (!isTauriRuntime()) return;
    try {
      const raw = await invoke<string>("get_feature_history");
      setRows(parseHistory(raw));
    } catch {
      // Kernel not ready or preview mode: keep the previous rows.
    }
  }, []);

  useEffect(() => {
    void reload();
    const onChanged = (): void => {
      void reload();
      void refreshStatus();
    };
    window.addEventListener(UNDO_STATE_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(UNDO_STATE_CHANGED_EVENT, onChanged);
  }, [reload, refreshStatus]);

  const selected = useMemo(
    () => rows.find((row) => row.id === selectedId) ?? null,
    [rows, selectedId],
  );
  const editable = selected ? numericParametersOf(selected) : [];

  useEffect(() => {
    // Re-seed drafts whenever the selection or its values change.
    const seeds: Record<string, string> = {};
    for (const param of editable) seeds[param.key] = String(param.value);
    setDrafts(seeds);
    setEditError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, rows.length, selected?.id]);

  async function applyEdit(): Promise<void> {
    if (!selected) return;
    const parameters: Record<string, number> = {};
    for (const param of editable) {
      const raw = drafts[param.key];
      const value = raw === undefined ? param.value : Number.parseFloat(raw);
      if (!Number.isFinite(value)) {
        setEditError(`PARAMETER_INVALID: '${param.key}' must be a number`);
        return;
      }
      parameters[param.key] = value;
    }
    setApplying(true);
    setEditError(null);
    try {
      const raw = await invoke<string>("edit_feature_parameters", {
        featureId: selected.id,
        parameters,
      });
      const result = JSON.parse(raw) as { volume_mm3: number; is_watertight: boolean };
      onLog?.(
        `edit_feature ${selected.id}: volume ${result.volume_mm3.toFixed(1)} mm³, watertight=${result.is_watertight}`,
        "ok",
      );
      notifyEngineeringStateChanged();
      void reload();
      void refreshStatus();
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason);
      setEditError(message);
      onLog?.(`edit_feature ${selected.id} failed: ${message}`, "error");
    } finally {
      setApplying(false);
    }
  }

  if (!isTauriRuntime()) {
    return (
      <div className="feature-history-panel" data-testid="feature-history">
        <p className="feature-history-empty">Feature history requires the desktop runtime.</p>
      </div>
    );
  }

  return (
    <div className="feature-history-panel" data-testid="feature-history">
      <div className="feature-history-list" role="list" aria-label="Feature history">
        {rows.length === 0 && (
          <p className="feature-history-empty">No features yet — build one to start the history.</p>
        )}
        {rows.map((row) => (
          <button
            key={row.id}
            type="button"
            role="listitem"
            className={`feature-history-row${row.id === selectedId ? " feature-history-row-selected" : ""}`}
            data-testid={`feature-row-${row.id}`}
            onClick={() => setSelectedId(row.id === selectedId ? null : row.id)}
            title={`${row.kind} · ${row.state}${row.suppressed ? " · suppressed" : ""}${row.error ? ` · ${row.error}` : ""}`}
          >
            <span className="feature-history-index">{row.authored_index + 1}</span>
            <span className="feature-history-kind">{row.kind}</span>
            <span className="feature-history-id">{row.id}</span>
            {row.suppressed && <span className="feature-history-badge warn">suppressed</span>}
            {row.error && <span className="feature-history-badge error">failed</span>}
          </button>
        ))}
      </div>

      {selected && (
        <div className="feature-history-editor" data-testid="feature-editor">
          <div className="feature-history-editor-head">
            <strong>Edit {selected.kind}</strong>
            <span className="feature-history-editor-id">{selected.id}</span>
          </div>
          {editable.length === 0 && (
            <p className="feature-history-empty">This feature has no numeric parameters to edit.</p>
          )}
          {editable.map((param) => (
            <label key={param.key} className="feature-history-param">
              <span>{param.key}</span>
              <input
                type="number"
                step="any"
                value={drafts[param.key] ?? String(param.value)}
                onChange={(event) =>
                  setDrafts((current) => ({ ...current, [param.key]: event.target.value }))
                }
              />
            </label>
          ))}
          {editError && (
            <p className="feature-history-error" role="alert">
              {editError}
            </p>
          )}
          {editable.length > 0 && (
            <button type="button" disabled={applying} onClick={() => void applyEdit()}>
              {applying ? "Regenerating…" : "Apply & regenerate"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

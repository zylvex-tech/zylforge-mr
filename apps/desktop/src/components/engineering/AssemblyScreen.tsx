import { useCallback, useEffect, useState } from "react";
import { AssemblyPanel } from "./AssemblyPanel";
import {
  approvePlan,
  assemblyState,
  insertComponent,
  planAssemblyOperation,
  removeComponent,
  type AssemblyModel,
  type ComponentInstance,
  type OperationPlan,
} from "../../domain/assembly";

/**
 * A proposal the kernel has planned but not authorized. Nothing has changed in
 * the assembly yet: the user is being shown what the kernel resolved and must
 * approve it before it is inserted or removed.
 */
type Pending =
  | { kind: "insert"; plan: OperationPlan; featureId: string }
  | { kind: "remove"; plan: OperationPlan; component: ComponentInstance };

/**
 * Assembly screen. The kernel owns the assembly: the list below is the session
 * document read back with `assembly_state`, and every add/delete is a two-stage
 * operation — plan (Stage A, no token) then an explicit approval click
 * (Stage B, native ledger issues the execution token) — so a click on "Review"
 * can never authorize its own change.
 */
export default function AssemblyScreen() {
  const [model, setModel] = useState<AssemblyModel | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [newFeatureId, setNewFeatureId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const components = model?.components ?? [];

  const refresh = useCallback(async () => {
    try {
      setModel(await assemblyState());
    } catch (e) {
      setError(String(e));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const planInsert = async () => {
    const featureId = newFeatureId.trim();
    if (!featureId) return;
    setBusy(true);
    setError(null);
    try {
      const plan = await planAssemblyOperation({
        op: "insert_component",
        feature_id: featureId,
      });
      setPending({ kind: "insert", plan, featureId });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  const planRemove = async (component: ComponentInstance) => {
    setBusy(true);
    setError(null);
    try {
      const plan = await planAssemblyOperation({
        op: "remove_component",
        component_id: component.id,
      });
      setPending({ kind: "remove", plan, component });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  const commit = async () => {
    if (!pending) return;
    setBusy(true);
    setError(null);
    try {
      const approved = await approvePlan(pending.plan.plan_id);
      if (pending.kind === "insert") {
        const next = await insertComponent(approved);
        setModel(next);
        setNotice(null);
      } else {
        const result = await removeComponent(approved);
        setModel(result.assembly);
        setNotice(
          result.dropped_mates > 0
            ? `Removed ${pending.component.name}; ${result.dropped_mates} mate${
                result.dropped_mates !== 1 ? "s" : ""
              } dropped with it.`
            : `Removed ${pending.component.name}.`,
        );
      }
      setPending(null);
      if (pending.kind === "insert") setNewFeatureId("");
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "flex", height: "100%", overflow: "hidden" }}>
      {/* Component list — the kernel's session assembly */}
      <div style={{ width: 300, borderRight: "1px solid #333", padding: 16, overflowY: "auto" }}>
        <h3 style={{ margin: "0 0 12px" }}>Components</h3>

        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
          <input
            placeholder="Feature ID"
            value={newFeatureId}
            onChange={(e) => setNewFeatureId(e.target.value)}
            style={{ fontSize: 13 }}
          />
          <button onClick={planInsert} disabled={busy || !newFeatureId.trim()} style={{ fontSize: 13 }}>
            Review Insert
          </button>
        </div>

        {error && (
          <div style={{ color: "#f44", fontSize: 12, marginBottom: 8, whiteSpace: "pre-wrap" }}>
            {error}
          </div>
        )}
        {notice && (
          <div style={{ color: "#4f4", fontSize: 12, marginBottom: 8, whiteSpace: "pre-wrap" }}>
            {notice}
          </div>
        )}

        {pending && (
          <div
            style={{
              border: "1px solid #555",
              borderRadius: 4,
              padding: 8,
              marginBottom: 12,
              fontSize: 12,
            }}
          >
            <div style={{ opacity: 0.7, marginBottom: 4 }}>
              Pending approval — the kernel has planned this, nothing has changed yet.
            </div>
            <div style={{ marginBottom: 8 }}>{pending.plan.summary}</div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={commit} disabled={busy} style={{ fontSize: 12 }}>
                {pending.kind === "insert" ? "Approve & Insert" : "Approve & Remove"}
              </button>
              <button onClick={() => setPending(null)} disabled={busy} style={{ fontSize: 12 }}>
                Cancel
              </button>
            </div>
          </div>
        )}

        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {components.map((c) => (
            <li
              key={c.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "6px 0",
                borderBottom: "1px solid #222",
                fontSize: 13,
              }}
            >
              <div>
                <strong>{c.name}</strong>
                <div style={{ opacity: 0.6, fontSize: 11 }}>{c.feature_id}</div>
                <div style={{ opacity: 0.4, fontSize: 10, fontFamily: "monospace" }}>{c.id}</div>
              </div>
              <button
                onClick={() => planRemove(c)}
                disabled={busy}
                style={{ fontSize: 11, padding: "2px 6px" }}
                aria-label={`Remove ${c.name}`}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Main panel */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        <AssemblyPanel components={components} />
      </div>
    </div>
  );
}

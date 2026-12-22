import { useCallback, useEffect, useMemo, useState } from "react";
import { AssemblyPanel } from "./AssemblyPanel";
import {
  addMate,
  approvePlan,
  assemblyHistoryState,
  assemblyState,
  assignComponentToSubAssembly,
  createSubAssembly,
  insertComponent,
  planAssemblyOperation,
  redoAssembly,
  removeComponent,
  replaceComponent,
  setComponentDensity,
  undoAssembly,
  type ApprovedOperation,
  type AssemblyModel,
  type ComponentInstance,
  type FaceRef,
  type HistoryState,
  type MateType,
  type OperationPlan,
} from "../../domain/assembly";

/**
 * A proposal the kernel has planned but not authorized. Nothing has changed in
 * the assembly yet: the user is being shown what the kernel resolved and must
 * approve it before the mutation runs.
 */
type Pending = {
  label: string;
  plan: OperationPlan;
  apply: (approved: ApprovedOperation) => Promise<string | void>;
};

/**
 * Empty input means "no normal" (the solver will report an orientation mate
 * without one as unsupported). A non-empty malformed value is an error, never
 * silently downgraded to "no normal".
 */
function parseNormal(raw: string): {
  value: [number, number, number] | null;
  invalid: boolean;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { value: null, invalid: false };
  const parts = trimmed.split(",").map((p) => Number(p.trim()));
  if (
    parts.length !== 3 ||
    parts.some((v) => !Number.isFinite(v)) ||
    parts.every((v) => v === 0)
  ) {
    return { value: null, invalid: true };
  }
  return { value: [parts[0], parts[1], parts[2]], invalid: false };
}

function faceRef(
  component: string,
  faceId: number,
  normal: [number, number, number] | null,
): FaceRef {
  return {
    component,
    face_id: faceId,
    face_key: null,
    normal,
  };
}

const inputStyle = { fontSize: 12, padding: "3px 5px" } as const;

/**
 * Assembly screen. The kernel owns the assembly: the list below is the session
 * document read back with `assembly_state`, and every mutation is a two-stage
 * operation — plan (Stage A, no token) then an explicit approval click
 * (Stage B, native ledger issues the execution token) — so a click on a
 * planning button can never authorize its own change.
 */
export default function AssemblyScreen() {
  const [model, setModel] = useState<AssemblyModel | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [history, setHistory] = useState<HistoryState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [newFeatureId, setNewFeatureId] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replaceFeatureId, setReplaceFeatureId] = useState("");
  const [density, setDensity] = useState("");

  const [subId, setSubId] = useState("");
  const [subName, setSubName] = useState("");
  const [subParent, setSubParent] = useState("");
  const [subRigid, setSubRigid] = useState(false);
  const [assignGroup, setAssignGroup] = useState("");

  const [mateType, setMateType] = useState<MateType>("Coincident");
  const [mateA, setMateA] = useState("");
  const [mateB, setMateB] = useState("");
  const [faceAId, setFaceAId] = useState("1");
  const [faceBId, setFaceBId] = useState("1");
  const [normalA, setNormalA] = useState("");
  const [normalB, setNormalB] = useState("");
  const [distance, setDistance] = useState("10");
  const [angleDeg, setAngleDeg] = useState("90");
  const [lockOffset, setLockOffset] = useState("0, 0, 0");
  const [planeComp, setPlaneComp] = useState("");
  const [planeFaceId, setPlaneFaceId] = useState("1");
  const [planeNormal, setPlaneNormal] = useState("");
  const [centerComp, setCenterComp] = useState("");
  const [centerFaceId, setCenterFaceId] = useState("1");

  const components = model?.components ?? [];
  const constraints = model?.constraints ?? [];
  const groups = model?.sub_assemblies ?? [];
  const selected = useMemo(
    () => components.find((c) => c.id === selectedId) ?? null,
    [components, selectedId],
  );

  const refresh = useCallback(async () => {
    try {
      const [next, state] = await Promise.all([assemblyState(), assemblyHistoryState()]);
      setModel(next);
      setHistory(state);
    } catch (e) {
      setError(String(e));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const queue = async (
    label: string,
    operation: Record<string, unknown>,
    apply: (approved: ApprovedOperation) => Promise<string | void>,
  ) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const plan = await planAssemblyOperation(operation);
      setPending({ label, plan, apply });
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
      const detail = await pending.apply(approved);
      setNotice(detail ?? `${pending.label} applied.`);
      setPending(null);
      const state = await assemblyHistoryState();
      setHistory(state);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  const stepHistory = async (direction: "undo" | "redo") => {
    setBusy(true);
    setError(null);
    try {
      const result =
        direction === "undo" ? await undoAssembly() : await redoAssembly();
      setModel(result.assembly);
      setHistory({
        can_undo: result.can_undo,
        can_redo: result.can_redo,
        undo_depth: result.undo_depth,
        redo_depth: result.redo_depth,
      });
      setNotice(
        result.changed
          ? direction === "undo"
            ? "Undid the last approved assembly change."
            : "Redid the last assembly change."
          : `Nothing to ${direction}.`,
      );
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  const planInsert = () => {
    const featureId = newFeatureId.trim();
    if (!featureId) return;
    void queue("Insert", { op: "insert_component", feature_id: featureId }, async (approved) => {
      setModel(await insertComponent(approved));
      setNewFeatureId("");
    });
  };

  const planRemove = (component: ComponentInstance) => {
    void queue(
      "Remove",
      { op: "remove_component", component_id: component.id },
      async (approved) => {
        const result = await removeComponent(approved);
        setModel(result.assembly);
        if (selectedId === component.id) setSelectedId(null);
        return `Removed ${component.name}${
          result.dropped_mates > 0
            ? `; ${result.dropped_mates} mate${
                result.dropped_mates !== 1 ? "s" : ""
              } dropped with it`
            : ""
        }.`;
      },
    );
  };

  const planReplace = () => {
    if (!selected) return;
    const featureId = replaceFeatureId.trim();
    if (!featureId) return;
    void queue(
      "Replace geometry",
      {
        op: "replace_component",
        component_id: selected.id,
        feature_id: featureId,
      },
      async (approved) => {
        setModel(await replaceComponent(approved));
        setReplaceFeatureId("");
      },
    );
  };

  const planDensity = () => {
    if (!selected) return;
    const value = density.trim() === "" ? null : Number(density);
    if (value !== null && (!Number.isFinite(value) || value <= 0)) {
      setError("Density must be a positive number in kg/m³ (or blank to clear).");
      return;
    }
    void queue(
      "Set density",
      {
        op: "set_component_density",
        component_id: selected.id,
        density_kg_m3: value,
      },
      async (approved) => setModel(await setComponentDensity(approved)),
    );
  };

  const planCreateGroup = () => {
    const id = subId.trim();
    const name = subName.trim();
    if (!id || !name) return;
    void queue(
      "Create sub-assembly",
      {
        op: "create_sub_assembly",
        id,
        name,
        parent: subParent || null,
        rigid: subRigid,
      },
      async (approved) => {
        setModel(await createSubAssembly(approved));
        setSubId("");
        setSubName("");
        setSubParent("");
        setSubRigid(false);
      },
    );
  };

  const planAssignGroup = () => {
    if (!selected || !assignGroup) return;
    void queue(
      "Assign to sub-assembly",
      {
        op: "assign_component_to_sub_assembly",
        component_id: selected.id,
        group_id: assignGroup,
      },
      async (approved) => setModel(await assignComponentToSubAssembly(approved)),
    );
  };

  const planMate = () => {
    // Grounding names ONE component; every other mate relates two (plus a
    // plane or a center for the three-face kinds).
    if (mateType === "Fixed") {
      if (!mateA) {
        setError("Grounding needs one component.");
        return;
      }
      void queue(
        "Add mate",
        { op: "mate_fixed", component: mateA },
        async (approved) => setModel(await addMate(approved)),
      );
      return;
    }
    if (!mateA || !mateB) {
      setError("A mate needs two components.");
      return;
    }
    if (mateA === mateB) {
      setError("A mate must relate two different components.");
      return;
    }
    const a = Number(faceAId);
    const b = Number(faceBId);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) {
      setError("Face ids must be non-negative integers.");
      return;
    }
    const normalAResult = parseNormal(normalA);
    const normalBResult = parseNormal(normalB);
    if (normalAResult.invalid || normalBResult.invalid) {
      setError(
        "Face normals must be three finite numbers that are not all zero (leave blank if unknown).",
      );
      return;
    }
    const fa = faceRef(mateA, a, normalAResult.value);
    const fb = faceRef(mateB, b, normalBResult.value);
    let operation: Record<string, unknown>;
    switch (mateType) {
      case "Coincident":
        operation = { op: "mate_coincident", face_a: fa, face_b: fb };
        break;
      case "Parallel":
        operation = { op: "mate_parallel", face_a: fa, face_b: fb };
        break;
      case "Perpendicular":
        operation = { op: "mate_perpendicular", face_a: fa, face_b: fb };
        break;
      case "Distance": {
        const value = Number(distance);
        if (!Number.isFinite(value) || value < 0) {
          setError("Mate distance must be a non-negative number of millimetres.");
          return;
        }
        operation = {
          op: "mate_distance",
          face_a: fa,
          face_b: fb,
          distance_mm: value,
        };
        break;
      }
      case "Angle": {
        const degrees = Number(angleDeg);
        if (!Number.isFinite(degrees)) {
          setError("Mate angle must be a finite number of degrees.");
          return;
        }
        operation = {
          op: "mate_angle",
          face_a: fa,
          face_b: fb,
          angle_rad: (degrees * Math.PI) / 180,
        };
        break;
      }
      case "Concentric":
        operation = { op: "mate_concentric", face_a: fa, face_b: fb };
        break;
      case "Lock": {
        const parts = lockOffset.split(",").map((p) => Number(p.trim()));
        if (parts.length !== 3 || parts.some((v) => !Number.isFinite(v))) {
          setError("Lock offset must be three comma-separated finite numbers (x, y, z) in mm.");
          return;
        }
        operation = {
          op: "mate_lock",
          face_a: fa,
          face_b: fb,
          offset_mm: [parts[0], parts[1], parts[2]],
        };
        break;
      }
      case "Symmetric": {
        if (!planeComp) {
          setError("A symmetric mate needs a mirror-plane component.");
          return;
        }
        const p = Number(planeFaceId);
        if (!Number.isInteger(p) || p < 0) {
          setError("Plane face id must be a non-negative integer.");
          return;
        }
        const planeNormalResult = parseNormal(planeNormal);
        if (planeNormalResult.invalid) {
          setError(
            "The plane normal must be three finite numbers that are not all zero (leave blank if unknown).",
          );
          return;
        }
        operation = {
          op: "mate_symmetric",
          face_a: fa,
          face_b: fb,
          plane: faceRef(planeComp, p, planeNormalResult.value),
        };
        break;
      }
      case "Width": {
        if (!centerComp) {
          setError("A width mate needs a center component.");
          return;
        }
        const c = Number(centerFaceId);
        if (!Number.isInteger(c) || c < 0) {
          setError("Center face id must be a non-negative integer.");
          return;
        }
        operation = {
          op: "mate_width",
          tab_a: fa,
          tab_b: fb,
          center: faceRef(centerComp, c, null),
        };
        break;
      }
    }
    void queue("Add mate", operation, async (approved) => {
      setModel(await addMate(approved));
    });
  };

  const orientationMate =
    mateType === "Parallel" ||
    mateType === "Perpendicular" ||
    mateType === "Angle" ||
    mateType === "Concentric";

  return (
    <div style={{ display: "flex", height: "100%", overflow: "hidden" }}>
      {/* Component list — the kernel's session assembly */}
      <div style={{ width: 330, borderRight: "1px solid #333", padding: 16, overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 style={{ margin: "0 0 12px" }}>Components</h3>
          <div style={{ display: "flex", gap: 4 }}>
            <button
              onClick={() => void stepHistory("undo")}
              disabled={busy || !history?.can_undo}
              style={{ fontSize: 11 }}
              title="Undo the last approved assembly change"
            >
              ↶ Undo
            </button>
            <button
              onClick={() => void stepHistory("redo")}
              disabled={busy || !history?.can_redo}
              style={{ fontSize: 11 }}
              title="Redo the last undone assembly change"
            >
              ↷ Redo
            </button>
          </div>
        </div>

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
                Approve &amp; {pending.label}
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
              onClick={() => {
                setSelectedId(c.id);
                setReplaceFeatureId("");
                setDensity(c.density_kg_m3 != null ? String(c.density_kg_m3) : "");
              }}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "6px 4px",
                borderBottom: "1px solid #222",
                fontSize: 13,
                cursor: "pointer",
                background: selectedId === c.id ? "#ffffff10" : "transparent",
              }}
            >
              <div>
                <strong>{c.name}</strong>
                {c.fixed && <span style={{ opacity: 0.5 }}> · fixed</span>}
                <div style={{ opacity: 0.6, fontSize: 11 }}>{c.feature_id}</div>
                <div style={{ opacity: 0.4, fontSize: 10, fontFamily: "monospace" }}>{c.id}</div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  planRemove(c);
                }}
                disabled={busy}
                style={{ fontSize: 11, padding: "2px 6px" }}
                aria-label={`Remove ${c.name}`}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>

        {selected && (
          <div style={{ marginTop: 12, borderTop: "1px solid #333", paddingTop: 10 }}>
            <h4 style={{ margin: "0 0 8px", fontSize: 13 }}>{selected.name} — edit</h4>
            <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
              <input
                placeholder="Replacement feature ID"
                value={replaceFeatureId}
                onChange={(e) => setReplaceFeatureId(e.target.value)}
                style={{ ...inputStyle, flex: 1 }}
              />
              <button
                onClick={planReplace}
                disabled={busy || !replaceFeatureId.trim()}
                style={{ fontSize: 11 }}
                title="Swap geometry; placement, mates and density stay"
              >
                Replace
              </button>
            </div>
            <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
              <input
                placeholder="Density kg/m³"
                value={density}
                onChange={(e) => setDensity(e.target.value)}
                style={{ ...inputStyle, flex: 1 }}
              />
              <button onClick={planDensity} disabled={busy} style={{ fontSize: 11 }}>
                Set
              </button>
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              <select
                value={assignGroup}
                onChange={(e) => setAssignGroup(e.target.value)}
                style={{ ...inputStyle, flex: 1 }}
              >
                <option value="">Sub-assembly…</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
              <button onClick={planAssignGroup} disabled={busy || !assignGroup} style={{ fontSize: 11 }}>
                Assign
              </button>
            </div>
          </div>
        )}

        <div style={{ marginTop: 16, borderTop: "1px solid #333", paddingTop: 12 }}>
          <h4 style={{ margin: "0 0 8px", fontSize: 13 }}>Sub-assemblies</h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <input
              placeholder="ID"
              value={subId}
              onChange={(e) => setSubId(e.target.value)}
              style={inputStyle}
            />
            <input
              placeholder="Name"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              style={inputStyle}
            />
            <select
              value={subParent}
              onChange={(e) => setSubParent(e.target.value)}
              style={inputStyle}
            >
              <option value="">No parent</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  Under {g.name}
                </option>
              ))}
            </select>
            <label
              style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}
              title="A rigid group's parts keep their relative placement and move as one body when solving."
            >
              <input
                type="checkbox"
                checked={subRigid}
                onChange={(e) => setSubRigid(e.target.checked)}
              />
              Rigid (solve as one body)
            </label>
            <button
              onClick={planCreateGroup}
              disabled={busy || !subId.trim() || !subName.trim()}
              style={{ fontSize: 11 }}
            >
              Review Sub-assembly
            </button>
          </div>
          {groups.length > 0 && (
            <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 12 }}>
              {groups.map((g) => (
                <li key={g.id}>
                  {g.name} <span style={{ opacity: 0.5 }}>({g.component_ids.length})</span>
                  {g.rigid ? " · rigid" : ""}
                  {g.parent ? ` under ${g.parent}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Main panel */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        <div style={{ padding: 16, borderBottom: "1px solid #333" }}>
          <h4 style={{ margin: "0 0 8px", fontSize: 13 }}>Mate authoring</h4>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontSize: 12 }}>
            <select
              value={mateType}
              onChange={(e) => setMateType(e.target.value as MateType)}
              style={inputStyle}
            >
              {(
                [
                  "Coincident",
                  "Parallel",
                  "Perpendicular",
                  "Distance",
                  "Angle",
                  "Fixed",
                  "Lock",
                  "Concentric",
                  "Symmetric",
                  "Width",
                ] as MateType[]
              ).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select value={mateA} onChange={(e) => setMateA(e.target.value)} style={inputStyle}>
              <option value="">Component A…</option>
              {components.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              value={faceAId}
              onChange={(e) => setFaceAId(e.target.value)}
              title="Face A id"
              style={{ ...inputStyle, width: 42 }}
            />
            <select value={mateB} onChange={(e) => setMateB(e.target.value)} style={inputStyle}>
              <option value="">Component B…</option>
              {components.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              value={faceBId}
              onChange={(e) => setFaceBId(e.target.value)}
              title="Face B id"
              style={{ ...inputStyle, width: 42 }}
            />
            {mateType === "Distance" && (
              <input
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
                title="Distance (mm)"
                style={{ ...inputStyle, width: 70 }}
              />
            )}
            {mateType === "Angle" && (
              <input
                value={angleDeg}
                onChange={(e) => setAngleDeg(e.target.value)}
                title="Angle (degrees)"
                style={{ ...inputStyle, width: 70 }}
              />
            )}
            {mateType === "Lock" && (
              <input
                value={lockOffset}
                onChange={(e) => setLockOffset(e.target.value)}
                title="Lock offset x, y, z (mm)"
                style={{ ...inputStyle, width: 110 }}
              />
            )}
            {mateType === "Symmetric" && (
              <>
                <select
                  value={planeComp}
                  onChange={(e) => setPlaneComp(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">Plane component…</option>
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  value={planeFaceId}
                  onChange={(e) => setPlaneFaceId(e.target.value)}
                  title="Plane face id"
                  style={{ ...inputStyle, width: 42 }}
                />
              </>
            )}
            {mateType === "Width" && (
              <>
                <select
                  value={centerComp}
                  onChange={(e) => setCenterComp(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">Center component…</option>
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  value={centerFaceId}
                  onChange={(e) => setCenterFaceId(e.target.value)}
                  title="Center face id"
                  style={{ ...inputStyle, width: 42 }}
                />
              </>
            )}
          </div>
          {orientationMate && (
            <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap", fontSize: 12 }}>
              <input
                placeholder="Face A normal x,y,z (optional)"
                value={normalA}
                onChange={(e) => setNormalA(e.target.value)}
                style={{ ...inputStyle, flex: 1 }}
              />
              <input
                placeholder="Face B normal x,y,z (optional)"
                value={normalB}
                onChange={(e) => setNormalB(e.target.value)}
                style={{ ...inputStyle, flex: 1 }}
              />
            </div>
          )}
          {orientationMate &&
            (parseNormal(normalA).value === null || parseNormal(normalB).value === null) && (
            <div style={{ color: "#fa3", fontSize: 11, marginTop: 4 }}>
              Without both normals the solver will report this orientation mate as
              unsupported rather than claim it was satisfied.
            </div>
          )}
          {mateType === "Symmetric" && (
            <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap", fontSize: 12 }}>
              <input
                placeholder="Plane normal x,y,z (required to enforce)"
                value={planeNormal}
                onChange={(e) => setPlaneNormal(e.target.value)}
                style={{ ...inputStyle, flex: 1 }}
              />
            </div>
          )}
          {mateType === "Symmetric" && parseNormal(planeNormal).value === null && (
            <div style={{ color: "#fa3", fontSize: 11, marginTop: 4 }}>
              Without the plane normal the solver will report this symmetric mate as
              unsupported rather than claim it was satisfied.
            </div>
          )}
          <button
            onClick={planMate}
            disabled={busy || !mateA || (mateType !== "Fixed" && !mateB)}
            style={{ fontSize: 12, marginTop: 8 }}
          >
            Review Mate
          </button>
          <div style={{ opacity: 0.5, fontSize: 11, marginTop: 4 }}>
            {constraints.length} constraint{constraints.length !== 1 ? "s" : ""} on the document
          </div>
        </div>
        <AssemblyPanel model={model} onAssemblyChanged={setModel} />
      </div>
    </div>
  );
}

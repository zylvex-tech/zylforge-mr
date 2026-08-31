import { useMemo, useState } from "react";
import { useMeasurementStore } from "../../store/useMeasurementStore";
import { useViewportStore } from "../../store/useViewportStore";
import {
  entityLabel,
  formatMeasurementValue,
  measurementKindLabel,
  type MeasurementResult,
} from "../../domain/measurement";
import type { ShapeResult } from "./geometry-contract";
import "./MeasurementPanel.css";

// Measurement inspector — displays the loaded solid's provenance-bound
// measurements, supports a point-to-point distance between two model-space
// endpoints, and an angle between two selected straight edges. Every value
// shown comes from the kernel (measure_* IPC); the renderer computes nothing.
// A curved/unsupported edge or a non-finite point surfaces the kernel's honest
// refusal rather than a fabricated number.

// A selectable model-space point for the distance measurement. Coordinates come
// from the kernel-measured geometry (edge endpoints), never from the renderer.
type PointOption = { id: string; mm: [number, number, number] };

function pointKey(mm: [number, number, number]): string {
  return mm.map((n) => n.toPrecision(6)).join(",");
}

/** Deduplicated model-space endpoints from the confirmed geometry's edges. */
function collectPointOptions(confirmed: ShapeResult | null): PointOption[] {
  if (!confirmed) return [];
  const seen = new Set<string>();
  const points: PointOption[] = [];
  for (const edge of confirmed.edges ?? []) {
    for (const p of [edge.start_mm, edge.end_mm]) {
      if (!Array.isArray(p) || p.length !== 3 || !p.every((n) => Number.isFinite(n))) continue;
      const mm = p as [number, number, number];
      const key = pointKey(mm);
      if (seen.has(key)) continue;
      seen.add(key);
      points.push({ id: key, mm });
    }
  }
  return points;
}

function ProvenanceLine({ result }: { result: MeasurementResult }) {
  return (
    <div className="measure-provenance">
      <span>{result.kernel}</span>
      <span title={result.method}>{result.method}</span>
      {result.tolerance > 0 && <span>±{result.tolerance} {result.unit === "deg" ? "°" : result.unit}</span>}
      {result.geometry_revision && <span>rev {result.geometry_revision.slice(0, 8)}</span>}
      <span className={result.validated ? "measure-ok" : "measure-warn"}>
        {result.validated ? "validated" : "unvalidated"}
      </span>
    </div>
  );
}

function MeasurementRow({ result }: { result: MeasurementResult }) {
  return (
    <li className="measure-row">
      <div className="measure-row-head">
        <span className="measure-kind">{measurementKindLabel(result.kind)}</span>
        <span className="measure-value">{formatMeasurementValue(result)}</span>
      </div>
      <div className="measure-entities">{result.entities.map(entityLabel).join(", ")}</div>
      <ProvenanceLine result={result} />
    </li>
  );
}

export default function MeasurementPanel() {
  const confirmed = useViewportStore((s) => s.confirmed);
  const selection = useViewportStore((s) => s.selection);
  const { solid, result, busy, error, loadSolid, distance, angle, clear } = useMeasurementStore();
  const [edgeA, setEdgeA] = useState<string | null>(null);
  const [edgeB, setEdgeB] = useState<string | null>(null);
  const [pointA, setPointA] = useState<PointOption | null>(null);
  const [pointB, setPointB] = useState<PointOption | null>(null);

  const selectedEdgeId = selection?.kind === "edge" ? selection.id : null;

  // Real kernel-measured endpoints: the only points the renderer may present as
  // distance candidates. No coordinate is invented here.
  const pointOptions = useMemo(() => collectPointOptions(confirmed), [confirmed]);

  if (!confirmed) {
    return (
      <section className="measure-panel measure-empty" aria-label="Measurements">
        Load a model to measure its geometry.
      </section>
    );
  }

  return (
    <section className="measure-panel" aria-label="Measurements">
      <div className="measure-head">
        <h3>Measurements</h3>
        <button type="button" className="btn" onClick={() => void loadSolid()} disabled={busy}>
          {busy ? "Measuring…" : solid.length ? "Refresh" : "Load measurements"}
        </button>
      </div>

      {error && <p className="measure-error" role="alert">{error}</p>}

      {solid.length > 0 && (
        <ul className="measure-list">
          {solid.map((m, i) => (
            <MeasurementRow key={`${m.kind}-${i}`} result={m} />
          ))}
        </ul>
      )}

      <div className="measure-angle">
        <h4>Angle between two straight edges</h4>
        <p className="measure-hint">
          Select an edge in the viewport, then capture it as A or B. Curved or closed edges are
          rejected by the kernel with a reason — no fabricated angle.
        </p>
        <div className="measure-angle-controls">
          <button type="button" className="btn" disabled={!selectedEdgeId} onClick={() => setEdgeA(selectedEdgeId)}>
            Set edge A{edgeA ? ` (#${edgeA})` : ""}
          </button>
          <button type="button" className="btn" disabled={!selectedEdgeId} onClick={() => setEdgeB(selectedEdgeId)}>
            Set edge B{edgeB ? ` (#${edgeB})` : ""}
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={busy || !edgeA || !edgeB || edgeA === edgeB}
            onClick={() => {
              if (edgeA && edgeB) void angle(edgeA, edgeB);
            }}
          >
            Measure angle
          </button>
        </div>
      </div>

      <div className="measure-distance">
        <h4>Distance between two points</h4>
        <p className="measure-hint">
          Pick two model-space points — the endpoints of the loaded geometry — then measure the
          straight-line distance. Every value comes from the kernel; the renderer never computes it.
        </p>
        {pointOptions.length < 2 ? (
          <p className="measure-hint">
            The loaded geometry exposes fewer than two distinct endpoints, so a distance cannot be
            measured with the real kernel data available.
          </p>
        ) : (
          <div className="measure-distance-controls">
            <label className="measure-field">
              <span>Point A</span>
              <select
                value={pointA?.id ?? ""}
                onChange={(e) => {
                  const mm = pointOptions.find((p) => p.id === e.target.value)?.mm ?? null;
                  setPointA(mm ? { id: e.target.value, mm } : null);
                }}
                aria-label="Point A"
              >
                <option value="">Select point A</option>
                {pointOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    ({p.mm.map((n) => n.toPrecision(4)).join(", ")})
                  </option>
                ))}
              </select>
            </label>
            <label className="measure-field">
              <span>Point B</span>
              <select
                value={pointB?.id ?? ""}
                onChange={(e) => {
                  const mm = pointOptions.find((p) => p.id === e.target.value)?.mm ?? null;
                  setPointB(mm ? { id: e.target.value, mm } : null);
                }}
                aria-label="Point B"
              >
                <option value="">Select point B</option>
                {pointOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    ({p.mm.map((n) => n.toPrecision(4)).join(", ")})
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn primary"
              disabled={busy || !pointA || !pointB || pointA.id === pointB.id}
              onClick={() => {
                if (pointA && pointB) void distance(pointA.mm, pointB.mm);
              }}
            >
              Measure distance
            </button>
          </div>
        )}
        {pointA && pointB && (
          <p className="measure-hint">
            A: {entityLabel({ entity: "point", mm: pointA.mm })} · B:{" "}
            {entityLabel({ entity: "point", mm: pointB.mm })}
          </p>
        )}
      </div>

      {result && (
        <div className="measure-result">
          <div className="measure-row-head">
            <span className="measure-kind">{measurementKindLabel(result.kind)}</span>
            <span className="measure-value">{formatMeasurementValue(result)}</span>
          </div>
          <div className="measure-entities">{result.entities.map(entityLabel).join(", ")}</div>
          <ProvenanceLine result={result} />
          <button type="button" className="btn ghost" onClick={() => clear()}>Clear result</button>
        </div>
      )}
    </section>
  );
}

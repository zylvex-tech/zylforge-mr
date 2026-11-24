// AERO-004 airfoil workbench — inspect the section the kernel generated and
// export it as a Selig `.dat` file.
//
// Truth rules:
//  * The preview points and every measure come from the kernel command
//    `airfoil_preview`; nothing is re-derived in the browser.
//  * A failed preview leaves the last good section alone and shows the kernel's
//    named error.
//  * The facts are geometric only. No lift, drag or certification claim is made.

import { useEffect, useMemo, useRef, useState } from "react";
import type { InvokeFn } from "./ModellingPanel";
import type { Point3 } from "../../domain/modelling";
import {
  captureSection,
  publishSection,
  registerVisionSurface,
  serializeSection,
  type SectionFacts,
} from "../../domain/ai/vision";

export interface AirfoilWorkbenchParams {
  family: "4" | "5";
  thickness_pct: number;
  camber_pct: number;
  camber_position_pct: number;
  design_lift_coefficient: number;
  chord_mm: number;
  span_mm: number;
  points_per_surface: number;
}

interface Inspection {
  designation: string;
  chord_mm: number;
  span_mm: number;
  points: number;
  max_thickness_ratio: number;
  max_thickness_x_ratio: number;
  max_camber_ratio: number;
  max_camber_x_ratio: number;
  le_radius_mm: number;
  te_gap_mm: number;
  section_area_mm2: number;
  centroid_mm: [number, number];
  volume_mm3: number;
}

interface Checks {
  chord_mm: number;
  max_thickness_mm: number;
  trailing_edge_gap_mm: number;
  warnings: string[];
}

export interface AirfoilPreviewPayload {
  designation: string;
  family: string;
  points_mm: Point3[];
  inspection: Inspection;
  checks: Checks;
}

function sectionPath(points: Point3[], width: number, height: number): string {
  if (points.length < 3) return "";
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1e-9);
  const spanY = Math.max(maxY - minY, 1e-9);
  const pad = 10;
  const mapX = (x: number) => pad + ((x - minX) / spanX) * (width - 2 * pad);
  const mapY = (y: number) => height - pad - ((y - minY) / spanY) * (height - 2 * pad);
  return (
    points.map((p, i) => `${i === 0 ? "M" : "L"}${mapX(p[0]).toFixed(2)} ${mapY(p[1]).toFixed(2)}`).join(" ") +
    " Z"
  );
}

/**
 * The kernel's inspection, in the shape the copilot's attachment carries. These
 * are the numbers the model may quote; the picture only shows the outline.
 */
function sectionFacts(preview: AirfoilPreviewPayload): SectionFacts {
  const i = preview.inspection;
  return {
    designation: i.designation,
    chordMm: i.chord_mm,
    spanMm: i.span_mm,
    points: i.points,
    maxThicknessRatio: i.max_thickness_ratio,
    maxThicknessX: i.max_thickness_x_ratio,
    maxCamberRatio: i.max_camber_ratio,
    maxCamberX: i.max_camber_x_ratio,
    leRadiusMm: i.le_radius_mm,
    teGapMm: i.te_gap_mm,
    sectionAreaMm2: i.section_area_mm2,
    volumeMm3: i.volume_mm3,
  };
}

function downloadText(
  text: string,
  filename: string,
  type = "text/plain;charset=utf-8",
): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function AirfoilWorkbench({
  invoke,
  params,
  title = "Section inspection",
}: {
  invoke: InvokeFn;
  params: AirfoilWorkbenchParams;
  title?: string;
}) {
  const [preview, setPreview] = useState<AirfoilPreviewPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const path = useMemo(
    () => sectionPath(preview?.points_mm ?? [], 340, 150),
    [preview],
  );

  // Expose the rendered outline to the engineering copilot as a capturable
  // section. The id carries the designation, so a different section replaces
  // the old target instead of leaving a stale one registered. The snapshot is
  // published too: the workbench unmounts when the user goes to chat, and the
  // serialized outline stays capturable from the AI screen.
  useEffect(() => {
    const svg = svgRef.current;
    if (!preview || !svg) return;
    const designation = preview.designation;
    const label = `${designation} section`;
    const facts = sectionFacts(preview);
    publishSection(serializeSection(svg, { designation, label, facts }));
    return registerVisionSurface({
      id: `section:${designation}`,
      kind: "section",
      label,
      capture: () => captureSection(svg, { label, facts }),
    });
  }, [preview]);

  async function inspect(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const raw = await invoke<string>("airfoil_preview", { params });
      setPreview(JSON.parse(raw) as AirfoilPreviewPayload);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  async function exportDat(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const text = await invoke<string>("airfoil_export_dat", { params });
      downloadText(text, `${preview?.designation ?? "airfoil"}.dat`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  // The outline is the kernel's polygon, drawn at unit scale; the SVG is a
  // convenient section drawing for notes or a laser/plot workflow.
  function exportSvg(): void {
    if (!preview) return;
    const svg = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 150" width="340" height="150">',
      `<path d="${path}" fill="none" stroke="#111" stroke-width="1.2" />`,
      "</svg>",
    ].join("\n");
    downloadText(svg, `${preview.designation}.svg`, "image/svg+xml;charset=utf-8");
  }

  return (
    <div className="governance-block" data-testid="airfoil-workbench">
      <h3 className="governance-block-title">{title}</h3>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <button
          type="button"
          style={{ minHeight: 44, minWidth: 44 }}
          disabled={busy}
          onClick={() => void inspect()}
        >
          {busy ? "Inspecting…" : "Preview & inspect"}
        </button>
        <button
          type="button"
          style={{ minHeight: 44, minWidth: 44 }}
          disabled={busy}
          onClick={() => void exportDat()}
        >
          Export .dat
        </button>
        <button
          type="button"
          style={{ minHeight: 44, minWidth: 44 }}
          disabled={!preview}
          onClick={exportSvg}
        >
          Export SVG
        </button>
      </div>

      {error && (
        <p className="governance-note" role="alert" data-testid="airfoil-workbench-error">
          {error}
        </p>
      )}

      {preview && (
        <div data-testid="airfoil-inspection">
          <svg
            ref={svgRef}
            role="img"
            aria-label={`${preview.designation} section outline`}
            viewBox="0 0 340 150"
            style={{ width: "100%", height: "auto", touchAction: "manipulation" }}
          >
            <path d={path} fill="rgba(120, 180, 255, 0.18)" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          <dl className="airfoil-facts" style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "0.15rem 0.75rem" }}>
            <dt>Designation</dt><dd>{preview.designation}</dd>
            <dt>Max thickness</dt>
            <dd>
              {(preview.inspection.max_thickness_ratio * 100).toFixed(2)}% at{" "}
              {(preview.inspection.max_thickness_x_ratio * 100).toFixed(1)}% chord
            </dd>
            <dt>Max camber</dt>
            <dd>
              {(preview.inspection.max_camber_ratio * 100).toFixed(2)}% at{" "}
              {(preview.inspection.max_camber_x_ratio * 100).toFixed(1)}% chord
            </dd>
            <dt>Leading-edge radius</dt><dd>{preview.inspection.le_radius_mm.toFixed(2)} mm</dd>
            <dt>Trailing-edge gap</dt><dd>{preview.inspection.te_gap_mm.toFixed(4)} mm</dd>
            <dt>Section area</dt><dd>{preview.inspection.section_area_mm2.toFixed(1)} mm²</dd>
            <dt>Volume</dt><dd>{preview.inspection.volume_mm3.toFixed(1)} mm³</dd>
            <dt>Points</dt><dd>{preview.inspection.points}</dd>
          </dl>
          {preview.checks.warnings.length > 0 && (
            <ul className="governance-note" data-testid="airfoil-warnings">
              {preview.checks.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
          <p className="governance-note">
            Geometric facts only — no aerodynamic performance or manufacturing release is claimed.
          </p>
        </div>
      )}
    </div>
  );
}

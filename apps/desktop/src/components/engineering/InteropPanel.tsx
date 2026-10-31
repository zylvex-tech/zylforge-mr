// InteropPanel — DATA-007/DATA-008 surface: universal format conversion and
// drawing DXF export.
//
// Any loadable source (STEP, IGES) converts into any exportable target
// (STEP, IGES, STL, OBJ, GLTF, DXF mesh, SVG, 3MF) through the isolated OCCT
// worker; the result reports the re-measured facts so a conversion is
// provably geometry-preserving, never a byte copy. The drawing exporter
// regenerates the multi-view technical drawing from the kernel-measured
// loaded solid and writes DXF R12 — the open interchange format every 2D CAD
// system reads.
//
// Honesty: DWG is absent (proprietary Open Design Alliance licensing, billed
// per-member); DXF is the open path and the panel says so rather than
// pretending. Every failure surfaces the kernel's typed error verbatim.

import { useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  CONVERT_TARGETS,
  convertFile,
  sourceFormatOf,
  type ConvertTargetFormat,
} from "../../domain/interopConvert";
import "./InteropPanel.css";

const TARGET_LABELS: Record<ConvertTargetFormat, string> = {
  step: "STEP (.step)",
  iges: "IGES (.iges)",
  stl: "STL binary (.stl)",
  obj: "Wavefront OBJ (.obj)",
  gltf: "glTF binary (.glb)",
  dxf: "DXF mesh (.dxf)",
  svg: "SVG projection (.svg)",
  "3mf": "3MF (.3mf)",
};

const TARGET_EXT: Record<ConvertTargetFormat, string> = {
  step: "step",
  iges: "iges",
  stl: "stl",
  obj: "obj",
  gltf: "glb",
  dxf: "dxf",
  svg: "svg",
  "3mf": "3mf",
};

interface ConvertReport {
  to_path: string;
  bytes: number;
  volume_mm3: number;
  is_watertight: boolean;
  face_count: number;
}

function stemOf(path: string): string {
  const clean = path.replace(/[\\/]+$/, "");
  const dot = clean.lastIndexOf(".");
  const slash = Math.max(clean.lastIndexOf("/"), clean.lastIndexOf("\\"));
  return dot > slash ? clean.slice(0, dot) : clean;
}

export default function InteropPanel() {
  const [fromPath, setFromPath] = useState("");
  const [target, setTarget] = useState<ConvertTargetFormat>("iges");
  const [toPath, setToPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ConvertReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [dxfPath, setDxfPath] = useState("");
  const [partName, setPartName] = useState("ZylForge Part");
  const [dxfBusy, setDxfBusy] = useState(false);
  const [dxfStatus, setDxfStatus] = useState<string | null>(null);
  const [dxfError, setDxfError] = useState<string | null>(null);

  const detected = useMemo(() => sourceFormatOf(fromPath), [fromPath]);

  function suggestTargetPath(next: ConvertTargetFormat): void {
    if (!fromPath.trim()) return;
    setToPath(`${stemOf(fromPath.trim())}.${TARGET_EXT[next]}`);
  }

  async function runConvert(): Promise<void> {
    setBusy(true);
    setError(null);
    setReport(null);
    try {
      const result = await convertFile({
        fromPath: fromPath.trim(),
        toPath: toPath.trim(),
        source: detected ?? "step",
        target,
      });
      setReport(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  async function runDxfExport(): Promise<void> {
    setDxfBusy(true);
    setDxfError(null);
    setDxfStatus(null);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const status = await invoke<string>("engdoc_export_drawing_dxf", {
        path: dxfPath.trim(),
        partName: partName.trim() || "ZylForge Part",
        material: "Not specified",
        drawnBy: "ZylForge",
        date: today,
      });
      setDxfStatus(status);
    } catch (reason) {
      setDxfError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setDxfBusy(false);
    }
  }

  return (
    <div className="interop-panel">
      <section className="interop-section">
        <h4>Convert a model file</h4>
        <p className="interop-note">
          STEP or IGES in; STEP, IGES, STL, OBJ, glTF, DXF, SVG or 3MF out.
          Geometry is re-measured by the kernel — the report proves the
          conversion, it is never a byte copy.
        </p>
        <div className="interop-row">
          <input
            type="text"
            spellCheck={false}
            placeholder="C:/parts/client-part.step"
            value={fromPath}
            aria-label="Source file path"
            onChange={(e) => {
              setFromPath(e.target.value);
              setReport(null);
              setError(null);
            }}
          />
          <span
            className={`interop-detected ${detected ? "ok" : fromPath ? "bad" : ""}`}
            aria-live="polite"
          >
            {fromPath
              ? (detected ?? "unknown source format")
              : "STEP or IGES"}
          </span>
        </div>
        <div className="interop-row">
          <select
            aria-label="Target format"
            value={target}
            onChange={(e) => {
              const next = e.target.value as ConvertTargetFormat;
              setTarget(next);
              suggestTargetPath(next);
            }}
          >
            {CONVERT_TARGETS.map((t) => (
              <option key={t} value={t}>
                {TARGET_LABELS[t]}
              </option>
            ))}
          </select>
          <input
            type="text"
            spellCheck={false}
            placeholder="C:/parts/client-part.iges"
            value={toPath}
            aria-label="Target file path"
            onChange={(e) => setToPath(e.target.value)}
          />
        </div>
        <button onClick={runConvert} disabled={busy || !fromPath.trim() || !toPath.trim()}>
          {busy ? "Converting…" : "Convert"}
        </button>
        {report && (
          <p className="interop-status ok" role="status">
            Wrote {report.bytes.toLocaleString()} bytes to{" "}
            <code>{report.to_path}</code> — volume{" "}
            {report.volume_mm3.toLocaleString(undefined, { maximumFractionDigits: 3 })} mm³,{" "}
            {report.face_count} faces, {report.is_watertight ? "watertight" : "open shell"}.
          </p>
        )}
        {error && (
          <p className="interop-status bad" role="alert">
            {error}
          </p>
        )}
      </section>

      <section className="interop-section">
        <h4>Drawing → DXF (2D)</h4>
        <p className="interop-note">
          Exports the loaded solid's multi-view technical drawing as DXF R12
          (FRONT/TOP/RIGHT/ISO layers + title text). DWG is not offered: it is
          a proprietary format behind Open Design Alliance licensing — DXF is
          the open path every 2D CAD system reads.
        </p>
        <div className="interop-row">
          <input
            type="text"
            spellCheck={false}
            placeholder="C:/drawings/bracket.dxf"
            value={dxfPath}
            aria-label="DXF output path"
            onChange={(e) => setDxfPath(e.target.value)}
          />
          <input
            type="text"
            spellCheck={false}
            placeholder="Part name"
            value={partName}
            aria-label="Part name for the title block"
            onChange={(e) => setPartName(e.target.value)}
          />
        </div>
        <button onClick={runDxfExport} disabled={dxfBusy || !dxfPath.trim()}>
          {dxfBusy ? "Exporting…" : "Export DXF drawing"}
        </button>
        {dxfStatus && (
          <p className="interop-status ok" role="status">
            {dxfStatus}
          </p>
        )}
        {dxfError && (
          <p className="interop-status bad" role="alert">
            {dxfError}
          </p>
        )}
      </section>
    </div>
  );
}

// interopConvert — format conversion pipeline (DATA-008).
//
// One IPC command converts any loadable source (STEP, IGES) into any
// exportable target (STEP, IGES, STL, OBJ, GLTF/GLB, DXF mesh, SVG, 3MF).
// The conversion runs through the SAME isolated OCCT worker the workbench
// uses — geometry is re-measured after load, so the conversion result is
// kernel-verified, not a byte copy.
//
// DWG is honestly absent: it is a proprietary format requiring Open Design
// Alliance membership; DXF (open, fully implemented here) is the interchange
// path. IFC (BIM) is scoped separately in the registry.

export type ConvertSourceFormat = "step" | "iges";
export type ConvertTargetFormat =
  | "step"
  | "iges"
  | "stl"
  | "obj"
  | "gltf"
  | "dxf"
  | "svg"
  | "3mf";

export const CONVERT_TARGETS: readonly ConvertTargetFormat[] = [
  "step",
  "iges",
  "stl",
  "obj",
  "gltf",
  "dxf",
  "svg",
  "3mf",
];

export interface ConvertRequest {
  fromPath: string;
  toPath: string;
  source: ConvertSourceFormat;
  target: ConvertTargetFormat;
  /** Name stamped into the exported file's header/title block. */
  name?: string;
}

export interface ConvertResult {
  to_path: string;
  bytes: number;
  volume_mm3: number;
  area_mm2: number;
  is_watertight: boolean;
  face_count: number;
}

/** Client-side guard mirroring the kernel's source-format detection. */
export function sourceFormatOf(path: string): ConvertSourceFormat | null {
  const lower = path.toLowerCase();
  if (lower.endsWith(".step") || lower.endsWith(".stp")) return "step";
  if (lower.endsWith(".iges") || lower.endsWith(".igs")) return "iges";
  return null;
}

export async function convertFile(req: ConvertRequest): Promise<ConvertResult> {
  const source = req.source ?? sourceFormatOf(req.fromPath);
  if (!source) {
    throw new Error(
      "CONVERT_SOURCE_UNKNOWN: the source must be a .step/.stp or .iges/.igs file",
    );
  }
  const raw = await import("@tauri-apps/api/core").then((m) =>
    m.invoke<string>("interop_convert_file", {
      fromPath: req.fromPath,
      toPath: req.toPath,
      source,
      target: req.target,
      name: req.name ?? "ZylForge conversion",
    }),
  );
  const parsed = JSON.parse(raw) as ConvertResult;
  if (typeof parsed.bytes !== "number" || parsed.bytes <= 0) {
    throw new Error("CONVERT_EMPTY: the conversion produced no data");
  }
  return parsed;
}

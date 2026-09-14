import { invoke } from "@tauri-apps/api/core";

// Engineering documentation — the "idea to manufacture" output package.
// Bill of materials, cut list, assembly instructions, and multi-view technical
// drawings. Every value is computed natively by the kernel (mass = volume ×
// density, drawings are true orthographic projections of measured edges).

// ---------------------------------------------------------------------------
// Bill of Materials
// ---------------------------------------------------------------------------

export type BomPart = {
  name: string;
  material: string;
  designation: string;
  density_kg_m3: number;
  volume_mm3: number;
  quantity: number;
};

export type BomLine = {
  item: number;
  part_name: string;
  material: string;
  designation: string;
  quantity: number;
  unit_mass_kg: number;
  total_mass_kg: number;
  volume_mm3: number;
};

export type BillOfMaterials = {
  lines: BomLine[];
  total_parts: number;
  total_mass_kg: number;
  materials_used: string[];
};

export async function generateBom(parts: BomPart[]): Promise<BillOfMaterials> {
  const result = await invoke<string>("engdoc_generate_bom", { parts });
  return JSON.parse(result);
}

// ---------------------------------------------------------------------------
// Cut List
// ---------------------------------------------------------------------------

export type StockForm = "bar" | "plate" | "tube" | "sheet" | "extrusion" | "round_bar";

export type CutItem = {
  part_name: string;
  form: StockForm;
  profile: string;
  material: string;
  length_mm: number;
  quantity: number;
};

export type CutListRow = {
  form: StockForm;
  profile: string;
  material: string;
  pieces: number;
  total_length_mm: number;
  stock_length_mm: number;
};

export type CutList = {
  rows: CutListRow[];
  kerf_mm: number;
  total_stock_m: number;
};

export async function generateCutList(items: CutItem[], kerfMm: number): Promise<CutList> {
  const result = await invoke<string>("engdoc_generate_cut_list", { items, kerfMm });
  return JSON.parse(result);
}

// ---------------------------------------------------------------------------
// Assembly instructions
// ---------------------------------------------------------------------------

export type AssemblyInput = {
  part: string;
  action: string;
  detail?: string;
};

export type AssemblyStep = {
  step: number;
  instruction: string;
  part: string;
};

export type AssemblyInstructions = {
  title: string;
  steps: AssemblyStep[];
  estimated_time_min: number;
};

export async function generateAssembly(
  title: string,
  actions: AssemblyInput[],
): Promise<AssemblyInstructions> {
  const result = await invoke<string>("engdoc_generate_assembly", { title, actions });
  return JSON.parse(result);
}

// ---------------------------------------------------------------------------
// Technical drawing
// ---------------------------------------------------------------------------

export type ViewKind = "front" | "top" | "right" | "isometric";

export type ProjectedView = {
  kind: ViewKind;
  polylines: [number, number][][];
  extent_mm: [number, number, number, number];
};

export type Dimension = { label: string; value_mm: number };

export type TitleBlock = {
  part_name: string;
  material: string;
  units: string;
  scale: string;
  standard: string;
  drawn_by: string;
  date: string;
  revision: string;
};

export type TechnicalDrawing = {
  title_block: TitleBlock;
  views: ProjectedView[];
  dimensions: Dimension[];
  sections: SectionCut[];
  bbox_mm: [number, number, number, number, number, number];
};

export type SectionCut = {
  label: string;
  plane_point: [number, number, number];
  plane_normal: [number, number, number];
  contour: [number, number][];
  extent_mm: [number, number, number, number];
};

export async function generateDrawing(
  partName: string,
  material: string,
  drawnBy: string,
  date: string,
): Promise<TechnicalDrawing> {
  const result = await invoke<string>("engdoc_generate_drawing", {
    partName,
    material,
    drawnBy,
    date,
  });
  return JSON.parse(result);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Render one projected view as an SVG path string (drawing-space mm). */
export function viewToSvgPaths(view: ProjectedView): string[] {
  return view.polylines.map((poly) => {
    if (poly.length === 0) return "";
    const [x0, y0] = poly[0];
    const rest = poly.slice(1).map(([x, y]) => `L ${x.toFixed(3)} ${(-y).toFixed(3)}`);
    return `M ${x0.toFixed(3)} ${(-y0).toFixed(3)} ${rest.join(" ")}`;
  });
}

/** Compute an SVG viewBox for a projected view with padding (mm). */
export function viewBox(view: ProjectedView, padMm = 5): string {
  const [xmin, ymin, xmax, ymax] = view.extent_mm;
  const w = xmax - xmin + padMm * 2;
  const h = ymax - ymin + padMm * 2;
  // Y is flipped for screen space (see viewToSvgPaths).
  return `${(xmin - padMm).toFixed(3)} ${(-ymax - padMm).toFixed(3)} ${w.toFixed(3)} ${h.toFixed(3)}`;
}

export function formatMass(kg: number): string {
  if (kg >= 1) return `${kg.toFixed(3)} kg`;
  return `${(kg * 1000).toFixed(1)} g`;
}

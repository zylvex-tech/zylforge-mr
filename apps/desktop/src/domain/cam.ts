import { invoke } from "@tauri-apps/api/core";

// ---------------------------------------------------------------------------
// Types — matching the Rust wire shapes exactly
// ---------------------------------------------------------------------------

export type ToolType = "FlatEndMill" | "BallEndMill" | "DrillBit" | "ChamferMill";
export type ToolMaterialId = "HSS" | "carbide";
export type MaterialFamilyId =
  | "steel" | "stainless" | "aluminum" | "titanium"
  | "copper" | "plastic" | "magnesium" | "tool-steel";

export type StockDefinition = {
  width_mm: number;
  height_mm: number;
  depth_mm: number;
  origin_offset_mm: [number, number, number];
};

export type ToolDefinition = {
  tool_number: number;
  name: string;
  tool_type: ToolType;
  diameter_mm: number;
  cutting_length_mm: number;
  flutes: number;
  tool_material: ToolMaterialId;
};

export type MoveType = "Rapid" | "Linear" | "Plunge" | "Retract";

export type ToolpathPoint = {
  x: number;
  y: number;
  z: number;
  move_type: MoveType;
  feed_rate_mm_min: number;
  spindle_speed_rpm: number;
  comment: string | null;
};

export type ToolpathStrategy =
  | { Contour: { boundary: [number, number][] } }
  | { Pocket: { boundary: [number, number][]; step_over: number } }
  | { Drill: { positions: [number, number][]; peck_depth_mm: number; dwell_s: number } };

export type CutterCompensation = "Off" | "Left" | "Right";
export type WorkCoordinateSystem = "G54" | "G55" | "G56" | "G57" | "G58" | "G59";

export type MultiAxisConfig = {
  enable_4th_axis: boolean;
  enable_5th_axis: boolean;
  a_angle_deg: number;
  b_angle_deg: number;
  max_angular_velocity: number;
};

export type CamOperation = {
  id: string;
  name: string;
  strategy: ToolpathStrategy;
  target_depth_mm: number;
  step_down_mm: number;
  safe_height_mm: number;
  feed_rate_mm_min: number;
  spindle_speed_rpm: number;
  cutter_compensation: CutterCompensation;
  work_coordinate: WorkCoordinateSystem;
  multi_axis: MultiAxisConfig;
  tool_length_compensation: boolean;
  tool_length_offset_mm: number;
};

export type CamSetup = {
  stock: StockDefinition;
  tool: ToolDefinition;
  material: MaterialFamilyId;
  operations: CamOperation[];
};

export type CamResults = {
  toolpath: ToolpathPoint[];
  gcode: string[];
  estimated_time_s: number;
  total_distance_mm: number;
  rapid_count: number;
  cutting_count: number;
};

export type CutParams = {
  sfm: number;
  feed_per_tooth_mm: number;
  doc_range_mm: [number, number];
  woc_range_mm: [number, number] | null;
};

// ---------------------------------------------------------------------------
// IPC Commands
// ---------------------------------------------------------------------------

/** Look up feeds & speeds for a material/tool combination */
export async function camFeedsSpeedsLookup(
  materialFamily: MaterialFamilyId,
  toolMaterial: ToolMaterialId,
): Promise<CutParams> {
  const result = await invoke<string>("cam_feeds_speeds_lookup", {
    materialFamily,
    toolMaterial,
  });
  return JSON.parse(result);
}

/** Generate toolpath and G-code for a CAM setup */
export async function camGenerateToolpath(setup: CamSetup): Promise<CamResults> {
  const result = await invoke<string>("cam_generate_toolpath", {
    setupJson: JSON.stringify(setup),
  });
  return JSON.parse(result);
}

// ---------------------------------------------------------------------------
// Helper utilities
// ---------------------------------------------------------------------------

/** Compute spindle speed (RPM) from SFM and tool diameter */
export function computeRpm(sfm: number, diameterMm: number): number {
  const dInches = diameterMm / 25.4;
  if (dInches <= 0) return 0;
  return (sfm * 12) / (Math.PI * dInches);
}

/** Compute feed rate (mm/min) from RPM, feed per tooth, and flutes */
export function computeFeedRate(rpm: number, feedPerToothMm: number, flutes: number): number {
  return rpm * feedPerToothMm * flutes;
}

/** Compute material removal rate (cm³/min) */
export function computeMrr(feedRate: number, docMm: number, wocMm: number): number {
  return (feedRate * docMm * wocMm) / 1000;
}

/** Format time in seconds to human-readable */
export function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const mins = Math.floor(seconds / 60);
  const secs = (seconds % 60).toFixed(0);
  return `${mins}m ${secs}s`;
}

/** Get G-code syntax color for a line */
export function gcodeLineColor(line: string): string {
  if (line.startsWith("O")) return "#ff8800"; // Program number
  if (line.startsWith("G0")) return "#888888"; // Rapid
  if (line.startsWith("G1")) return "#44cc44"; // Linear
  if (line.startsWith("M")) return "#cc44cc"; // Machine commands
  if (line.startsWith("T")) return "#4488cc"; // Tool change
  if (line.startsWith("S") || line.startsWith("F")) return "#cccc44"; // Speed/feed
  if (line.includes("(")) return "#666666"; // Comment
  return "#cccccc";
}

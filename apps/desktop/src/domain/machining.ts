export type MaterialFamilyId =
  | "steel"
  | "stainless"
  | "aluminum"
  | "titanium"
  | "copper"
  | "plastic"
  | "magnesium"
  | "tool-steel";
export type OperationKind = "turning" | "milling" | "drilling";
export type ToolMaterial = "HSS" | "carbide";

export type CutParams = {
  sfm: number; // surface feet per minute
  feedPerToothMm: number; // mm per tooth (milling/drilling) or mm/rev feed for turning
  docRangeMm: [number, number]; // depth of cut range [min, max]
  wocRangeMm: [number, number] | null; // width of cut range [min, max]; null for turning/drilling
};

// Indexed by family → operation → tool material.
export const MACHINING_DATA: Record<
  MaterialFamilyId,
  Record<OperationKind, Record<ToolMaterial, CutParams>>
> = {
  steel: {
    turning: {
      HSS: { sfm: 120, feedPerToothMm: 0.2, docRangeMm: [0.5, 4], wocRangeMm: null },
      carbide: { sfm: 500, feedPerToothMm: 0.25, docRangeMm: [0.5, 5], wocRangeMm: null },
    },
    milling: {
      HSS: { sfm: 100, feedPerToothMm: 0.05, docRangeMm: [0.3, 2.5], wocRangeMm: [1, 4] },
      carbide: { sfm: 400, feedPerToothMm: 0.075, docRangeMm: [0.3, 3], wocRangeMm: [1, 4] },
    },
    drilling: {
      HSS: { sfm: 75, feedPerToothMm: 0.08, docRangeMm: [1, 4], wocRangeMm: null },
      carbide: { sfm: 250, feedPerToothMm: 0.1, docRangeMm: [1, 4], wocRangeMm: null },
    },
  },
  stainless: {
    turning: {
      HSS: { sfm: 75, feedPerToothMm: 0.15, docRangeMm: [0.4, 3], wocRangeMm: null },
      carbide: { sfm: 325, feedPerToothMm: 0.18, docRangeMm: [0.4, 3.5], wocRangeMm: null },
    },
    milling: {
      HSS: { sfm: 65, feedPerToothMm: 0.04, docRangeMm: [0.2, 2], wocRangeMm: [0.5, 3] },
      carbide: { sfm: 275, feedPerToothMm: 0.06, docRangeMm: [0.2, 2.5], wocRangeMm: [0.5, 3] },
    },
    drilling: {
      HSS: { sfm: 50, feedPerToothMm: 0.06, docRangeMm: [1, 3], wocRangeMm: null },
      carbide: { sfm: 200, feedPerToothMm: 0.08, docRangeMm: [1, 3], wocRangeMm: null },
    },
  },
  aluminum: {
    turning: {
      HSS: { sfm: 500, feedPerToothMm: 0.2, docRangeMm: [0.5, 5], wocRangeMm: null },
      carbide: { sfm: 1000, feedPerToothMm: 0.25, docRangeMm: [0.5, 6], wocRangeMm: null },
    },
    milling: {
      HSS: { sfm: 400, feedPerToothMm: 0.08, docRangeMm: [0.5, 4], wocRangeMm: [1.5, 10] },
      carbide: { sfm: 800, feedPerToothMm: 0.1, docRangeMm: [0.5, 6], wocRangeMm: [1.5, 10] },
    },
    drilling: {
      HSS: { sfm: 250, feedPerToothMm: 0.1, docRangeMm: [1, 4], wocRangeMm: null },
      carbide: { sfm: 500, feedPerToothMm: 0.12, docRangeMm: [1, 4], wocRangeMm: null },
    },
  },
  titanium: {
    turning: {
      HSS: { sfm: 50, feedPerToothMm: 0.1, docRangeMm: [0.2, 2], wocRangeMm: null },
      carbide: { sfm: 160, feedPerToothMm: 0.15, docRangeMm: [0.25, 2.5], wocRangeMm: null },
    },
    milling: {
      HSS: { sfm: 45, feedPerToothMm: 0.03, docRangeMm: [0.15, 1], wocRangeMm: [0.25, 1.5] },
      carbide: { sfm: 150, feedPerToothMm: 0.05, docRangeMm: [0.2, 1.5], wocRangeMm: [0.25, 1.5] },
    },
    drilling: {
      HSS: { sfm: 30, feedPerToothMm: 0.04, docRangeMm: [0.5, 2], wocRangeMm: null },
      carbide: { sfm: 90, feedPerToothMm: 0.06, docRangeMm: [0.5, 2], wocRangeMm: null },
    },
  },
  copper: {
    turning: {
      HSS: { sfm: 250, feedPerToothMm: 0.15, docRangeMm: [0.4, 4], wocRangeMm: null },
      carbide: { sfm: 650, feedPerToothMm: 0.2, docRangeMm: [0.4, 5], wocRangeMm: null },
    },
    milling: {
      HSS: { sfm: 200, feedPerToothMm: 0.06, docRangeMm: [0.4, 4], wocRangeMm: [1, 6] },
      carbide: { sfm: 550, feedPerToothMm: 0.08, docRangeMm: [0.4, 4], wocRangeMm: [1, 6] },
    },
    drilling: {
      HSS: { sfm: 140, feedPerToothMm: 0.07, docRangeMm: [1, 3], wocRangeMm: null },
      carbide: { sfm: 325, feedPerToothMm: 0.09, docRangeMm: [1, 3], wocRangeMm: null },
    },
  },
  plastic: {
    turning: {
      HSS: { sfm: 300, feedPerToothMm: 0.2, docRangeMm: [0.5, 6], wocRangeMm: null },
      carbide: { sfm: 650, feedPerToothMm: 0.3, docRangeMm: [0.5, 6], wocRangeMm: null },
    },
    milling: {
      HSS: { sfm: 225, feedPerToothMm: 0.1, docRangeMm: [0.5, 5], wocRangeMm: [1.5, 8] },
      carbide: { sfm: 500, feedPerToothMm: 0.12, docRangeMm: [0.5, 5], wocRangeMm: [1.5, 8] },
    },
    drilling: {
      HSS: { sfm: 160, feedPerToothMm: 0.12, docRangeMm: [1, 4], wocRangeMm: null },
      carbide: { sfm: 350, feedPerToothMm: 0.15, docRangeMm: [1, 4], wocRangeMm: null },
    },
  },
  magnesium: {
    turning: {
      HSS: { sfm: 400, feedPerToothMm: 0.25, docRangeMm: [0.5, 6], wocRangeMm: null },
      carbide: { sfm: 850, feedPerToothMm: 0.3, docRangeMm: [0.5, 6], wocRangeMm: null },
    },
    milling: {
      HSS: { sfm: 300, feedPerToothMm: 0.1, docRangeMm: [0.5, 6], wocRangeMm: [1.5, 10] },
      carbide: { sfm: 650, feedPerToothMm: 0.13, docRangeMm: [0.5, 6], wocRangeMm: [1.5, 10] },
    },
    drilling: {
      HSS: { sfm: 200, feedPerToothMm: 0.12, docRangeMm: [1, 4], wocRangeMm: null },
      carbide: { sfm: 450, feedPerToothMm: 0.15, docRangeMm: [1, 4], wocRangeMm: null },
    },
  },
  "tool-steel": {
    turning: {
      HSS: { sfm: 40, feedPerToothMm: 0.1, docRangeMm: [0.2, 1.5], wocRangeMm: null },
      carbide: { sfm: 140, feedPerToothMm: 0.15, docRangeMm: [0.25, 2], wocRangeMm: null },
    },
    milling: {
      HSS: { sfm: 35, feedPerToothMm: 0.03, docRangeMm: [0.1, 0.8], wocRangeMm: [0.25, 1.5] },
      carbide: { sfm: 115, feedPerToothMm: 0.05, docRangeMm: [0.15, 1], wocRangeMm: [0.25, 1.5] },
    },
    drilling: {
      HSS: { sfm: 25, feedPerToothMm: 0.03, docRangeMm: [0.5, 1.5], wocRangeMm: null },
      carbide: { sfm: 70, feedPerToothMm: 0.05, docRangeMm: [0.5, 1.5], wocRangeMm: null },
    },
  },
};

export type MachineKind = "mill" | "lathe" | "plasma" | "laser";
export type MachineProfile = {
  id: string;
  name: string;
  kind: MachineKind;
  workEnvelopeMm: [number, number, number]; // x, y, z
  spindleRpmMax: number;
  feedRateMmpmMax: number; // mm/min max feed
  note: string;
};
export const MACHINE_PROFILES: readonly MachineProfile[] = [
  {
    id: "benchtop-mill",
    name: "Benchtop Mill",
    kind: "mill",
    workEnvelopeMm: [400, 300, 250],
    spindleRpmMax: 10000,
    feedRateMmpmMax: 2000,
    note: "Compact 3-axis mill for prototyping and light production in aluminum, steel, and plastics.",
  },
  {
    id: "vmc",
    name: "VMC",
    kind: "mill",
    workEnvelopeMm: [1000, 600, 600],
    spindleRpmMax: 12000,
    feedRateMmpmMax: 15000,
    note: "Full-size vertical machining center with high-rigidity spindle and high-speed rapids.",
  },
  {
    id: "cnc-lathe",
    name: "CNC Lathe",
    kind: "lathe",
    workEnvelopeMm: [500, 400, 400],
    spindleRpmMax: 6000,
    feedRateMmpmMax: 5000,
    note: "2-axis turning center for shafts and chucked workpieces up to 500 mm swing.",
  },
  {
    id: "plasma-table",
    name: "Plasma Table",
    kind: "plasma",
    workEnvelopeMm: [2500, 1250, 50],
    spindleRpmMax: 0,
    feedRateMmpmMax: 8000,
    note: "CNC plasma cutting table for 2D sheet and plate profiling; no spindle.",
  },
  {
    id: "laser-cutter",
    name: "Laser Cutter",
    kind: "laser",
    workEnvelopeMm: [1300, 900, 50],
    spindleRpmMax: 0,
    feedRateMmpmMax: 12000,
    note: "CO2/fiber laser cutting bed for sheet materials; no spindle.",
  },
];

export type ToolKind = "end-mill" | "ball-mill" | "drill" | "insert";
export type Tool = { id: string; name: string; kind: ToolKind; diametersMm: number[] };
export const TOOL_LIBRARY: readonly Tool[] = [
  {
    id: "end-mill-flat",
    name: "Flat End Mill",
    kind: "end-mill",
    diametersMm: [1, 2, 3, 4, 6, 8, 10, 12, 16],
  },
  {
    id: "ball-mill",
    name: "Ball Nose End Mill",
    kind: "ball-mill",
    diametersMm: [1, 2, 3, 4, 6, 8, 10],
  },
  {
    id: "twist-drill",
    name: "Twist Drill",
    kind: "drill",
    diametersMm: [1, 2, 3, 4, 5, 6, 8, 10, 12],
  },
  {
    id: "turning-insert",
    name: "Turning Insert (CNMG/DNMG)",
    kind: "insert",
    diametersMm: [12.7, 19.05],
  },
];

export type FeedSpeedInput = {
  family: MaterialFamilyId;
  operation: OperationKind;
  toolMaterial: ToolMaterial;
  toolDiameterMm: number;
  teeth: number; // flutes for milling; 1 for drilling (2-flute shown separately)
  wocMm?: number; // width of cut (milling only)
  docMm?: number; // depth of cut used for MRR
};
export type FeedSpeedResult = {
  sfm: number;
  rpm: number; // SFM * 12 / (pi * D)
  feedMmpm: number; // rpm * teeth * feedPerToothMm
  mrrMm3PerMin: number | null; // woc * doc * feed when both provided, else null
  docRangeMm: [number, number];
  wocRangeMm: [number, number] | null;
};
export function rpmFromSfm(sfm: number, diameterMm: number): number {
  // SFM*12/(PI*D)
  return (sfm * 12) / (Math.PI * diameterMm);
}
export function feedMmpm(rpm: number, teeth: number, feedPerToothMm: number): number {
  // rpm*teeth*IPT
  return rpm * teeth * feedPerToothMm;
}
export function mrrMm3PerMin(wocMm: number, docMm: number, feedMmpm: number): number {
  // woc*doc*feed
  return wocMm * docMm * feedMmpm;
}
export function calculateFeedsAndSpeeds(input: FeedSpeedInput): FeedSpeedResult {
  const params = MACHINING_DATA[input.family][input.operation][input.toolMaterial];
  const rpm = Math.round(rpmFromSfm(params.sfm, input.toolDiameterMm));
  const feed = Math.round(feedMmpm(rpm, input.teeth, params.feedPerToothMm));
  const mrr =
    input.wocMm !== undefined && input.docMm !== undefined
      ? Math.round(mrrMm3PerMin(input.wocMm, input.docMm, feed))
      : null;
  return {
    sfm: params.sfm,
    rpm,
    feedMmpm: feed,
    mrrMm3PerMin: mrr,
    docRangeMm: params.docRangeMm,
    wocRangeMm: params.wocRangeMm,
  };
}

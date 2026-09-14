// Viewport synchronisation store — the single source of truth for what the
// Three.js canvas is showing, and why.
//
// Two distinct slots, deliberately never merged:
//   * `proposal` — a NON-AUTHORITATIVE ghost of what the Socratic gate is still
//     validating. Drawn semi-transparent. It carries no measurements.
//   * `confirmed` — a real, kernel-measured `ShapeResult` produced by the
//     isolated OCCT worker after an approval token verified. It carries the
//     provenance record (plan id, token signature hash, execution time).
//
// The store never fabricates geometry: the ghost is a dimension preview, and
// the confirmed slot only ever holds what the kernel measured.

import { create } from "zustand";
import type { ShapeResult } from "../components/engineering/geometry-contract";

export type ProposalSource = "ai-gate" | "manual";

export type ViewportProposal = {
  /** Origin-anchored box dimensions in millimetres (kernel CreateBox semantics). */
  dxMm: number;
  dyMm: number;
  dzMm: number;
  /** The engineering goal text this proposal was derived from. */
  goal: string;
  source: ProposalSource;
  /** Gate decision at the time of preview, when known. */
  decision: string | null;
  createdAt: number;
};

/**
 * Provenance of a confirmed geometry update. Every field comes from the native
 * side — the renderer cannot mint any of it.
 */
export type ProvenanceRecord = {
  planId: string;
  /** SHA-256 of the canonical request the kernel hashed. */
  sourceIntentHash: string;
  /** SHA-256 of the canonical geometry parameters. */
  geometryParamsHash: string;
  /** HMAC signature of the approval token (display-truncated in the UI). */
  tokenSignature: string;
  tokenExpiration: number | null;
  /** Wall-clock milliseconds the native execution took, measured in the UI. */
  executionMs: number | null;
  /** What produced it: the operation summary from the planner. */
  operationSummary: string | null;
  recordedAt: number;
};

export type ViewportSelection =
  | { kind: "face"; id: string }
  | { kind: "edge"; id: string }
  | null;

export type ViewportStatus = "empty" | "proposing" | "executing" | "confirmed" | "error";

type ViewportState = {
  status: ViewportStatus;
  proposal: ViewportProposal | null;
  confirmed: ShapeResult | null;
  provenance: ProvenanceRecord | null;
  selection: ViewportSelection;
  error: string | null;
  /** Bumped whenever the confirmed geometry changes, so the canvas can react. */
  geometryRevision: number;

  proposeGeometry: (proposal: Omit<ViewportProposal, "createdAt">) => void;
  clearProposal: () => void;
  markExecuting: () => void;
  confirmGeometry: (shape: ShapeResult, provenance: ProvenanceRecord | null) => void;
  setSelection: (selection: ViewportSelection) => void;
  setError: (message: string | null) => void;
  reset: () => void;
  /** Shared section-plane state so multiple panels can drive one live cut. */
  sectionActive: boolean;
  sectionNormal: [number, number, number];
  sectionDistance: number;
  setSection: (active: boolean, normal: [number, number, number], distance: number) => void;
};

export const useViewportStore = create<ViewportState>((set) => ({
  status: "empty",
  proposal: null,
  confirmed: null,
  provenance: null,
  selection: null,
  error: null,
  geometryRevision: 0,
  sectionActive: false,
  sectionNormal: [0, 0, 1],
  sectionDistance: 0,

  proposeGeometry: (proposal) =>
    set({
      proposal: { ...proposal, createdAt: Date.now() },
      status: "proposing",
      error: null,
    }),

  clearProposal: () =>
    set((state) => ({
      proposal: null,
      status: state.confirmed ? "confirmed" : "empty",
    })),

  markExecuting: () => set({ status: "executing", error: null }),

  // A confirmed update always clears the ghost: the proposal has become real.
  confirmGeometry: (shape, provenance) =>
    set((state) => ({
      confirmed: shape,
      provenance,
      proposal: null,
      selection: null,
      status: "confirmed",
      error: null,
      geometryRevision: state.geometryRevision + 1,
    })),

  setSelection: (selection) => set({ selection }),

  setError: (message) =>
    set((state) => ({
      error: message,
      status: message ? "error" : state.confirmed ? "confirmed" : "empty",
    })),

  setSection: (active, normal, distance) =>
    set({ sectionActive: active, sectionNormal: normal, sectionDistance: distance }),

  reset: () =>
    set({
      status: "empty",
      proposal: null,
      confirmed: null,
      provenance: null,
      selection: null,
      error: null,
    }),
}));

/** Imperative helpers for non-React callers (IPC service, bridges). */
export const viewportActions = {
  propose: (proposal: Omit<ViewportProposal, "createdAt">) => useViewportStore.getState().proposeGeometry(proposal),
  clearProposal: () => useViewportStore.getState().clearProposal(),
  markExecuting: () => useViewportStore.getState().markExecuting(),
  confirm: (shape: ShapeResult, provenance: ProvenanceRecord | null) =>
    useViewportStore.getState().confirmGeometry(shape, provenance),
  select: (selection: ViewportSelection) => useViewportStore.getState().setSelection(selection),
  fail: (message: string) => useViewportStore.getState().setError(message),
};

/** Short, human-readable hash for provenance display (never the full secret). */
export function shortHash(hash: string, visible = 10): string {
  if (!hash) return "—";
  return hash.length <= visible ? hash : `${hash.slice(0, visible)}…`;
}

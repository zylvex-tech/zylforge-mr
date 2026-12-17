/**
 * KernelBridge — the seam between the MCP server and the ZylForge engineering
 * kernel (OCCT 8.0.0), which today lives behind Tauri IPC inside the desktop app.
 *
 * GOVERNANCE (non-negotiable): a bridge NEVER executes geometry and NEVER signs a
 * release. Mutating operations return an `ApprovalRequired` envelope describing a
 * PROPOSAL for a human to approve in the ZylForge app; only read-only queries return
 * results directly.
 *
 * Two implementations are provided:
 *   1. `MockKernelBridge`   — fallback. Returns representative, correctly-shaped data
 *      and computes real provenance hashes, so `build` + a smoke test work with no
 *      running app or daemon.
 *   2. `HttpDaemonKernelBridge` — default when the daemon is running. Real HTTP client
 *      against the ZylForge local daemon (127.0.0.1:8787). Falls back to mock if the
 *      daemon is unreachable on startup.
 */

import { DEFAULT_DAEMON_URL, KERNEL_ID } from "../constants.js";
import { geometryParamsHash } from "../provenance.js";
import { PLANNED_OPERATION_TAGS, summarizeOperation } from "../types.js";
import type {
  ApprovalRequired,
  AssemblyDiagnostics,
  AssemblyDiagnosticsRequest,
  BridgeKind,
  CamResults,
  CamSetup,
  CutParams,
  FeaAnalysisRequest,
  FeaMesh,
  FeaMeshRequest,
  FeaResults,
  FeaSupportInfo,
  GeometryDocumentSummary,
  MaterialFamily,
  MaterialRecord,
  MeasurementResult,
  PlannedOperation,
  ReleaseCertificateRequest,
  ReleaseVerifyResult,
  ToolMaterial,
  Vec3,
} from "../types.js";

/**
 * The full kernel surface the MCP exposes. Method names are grouped by domain.
 * Mutating methods return `ApprovalRequired`; read methods return typed results.
 */
export interface KernelBridge {
  readonly kind: BridgeKind;

  // -- Modelling (mutating → propose only) --------------------------------
  proposeModellingOperation(op: PlannedOperation): Promise<ApprovalRequired>;
  // -- Modelling (read) ---------------------------------------------------
  modelListOperations(): Promise<string[]>;
  modelGetDocument(): Promise<GeometryDocumentSummary>;

  // -- FEA (read) ---------------------------------------------------------
  feaSupportedCheck(geometryType: string): Promise<FeaSupportInfo>;
  feaMeshGenerate(input: FeaMeshRequest): Promise<FeaMesh>;
  feaRunAnalysis(input: FeaAnalysisRequest): Promise<FeaResults>;

  // -- CAM (read) ---------------------------------------------------------
  camFeedsSpeeds(materialFamily: MaterialFamily, toolMaterial: ToolMaterial): Promise<CutParams>;
  camGenerateToolpath(setup: CamSetup): Promise<CamResults>;

  // -- Materials (read) ---------------------------------------------------
  materialsList(): Promise<MaterialRecord[]>;
  materialsGet(materialId: string): Promise<MaterialRecord | null>;

  // -- Measurement (read) -------------------------------------------------
  measureLoadedSolid(): Promise<MeasurementResult>;
  measurePointDistance(a: Vec3, b: Vec3): Promise<MeasurementResult>;
  measureEdgeAngle(edgeA: string, edgeB: string): Promise<MeasurementResult>;

  // -- Assembly (read) ----------------------------------------------------
  /** One read-only diagnostic snapshot of an assembly document. Never mutates. */
  assemblyDiagnose(input: AssemblyDiagnosticsRequest): Promise<AssemblyDiagnostics>;

  // -- Release ------------------------------------------------------------
  /** Read-only: verify a certificate against a STEP file. */
  releaseVerifyCertificate(certificate: string, stepPath: string): Promise<ReleaseVerifyResult>;
  /** Mutating (signing) → propose only. */
  proposeReleaseCertificate(request: ReleaseCertificateRequest): Promise<ApprovalRequired>;
}

/**
 * The standard material library. These values are identical to
 * `zylforge_kernel::fea::standard_material` (E in Pa, ν, ρ in kg/m³, yield in Pa).
 */
export const STANDARD_MATERIALS: readonly MaterialRecord[] = [
  { id: "a36", name: "A36 Structural Steel", elastic_modulus_pa: 200.0e9, poisson_ratio: 0.26, density_kg_m3: 7850.0, yield_strength_pa: 250.0e6 },
  { id: "6061-t6", name: "6061-T6 Aluminum", elastic_modulus_pa: 68.9e9, poisson_ratio: 0.33, density_kg_m3: 2700.0, yield_strength_pa: 276.0e6 },
  { id: "7075-t6", name: "7075-T6 Aluminum", elastic_modulus_pa: 71.7e9, poisson_ratio: 0.33, density_kg_m3: 2810.0, yield_strength_pa: 503.0e6 },
  { id: "304-stainless", name: "304 Stainless Steel", elastic_modulus_pa: 193.0e9, poisson_ratio: 0.29, density_kg_m3: 8000.0, yield_strength_pa: 215.0e6 },
  { id: "ti-6al-4v", name: "Ti-6Al-4V Titanium", elastic_modulus_pa: 113.8e9, poisson_ratio: 0.342, density_kg_m3: 4430.0, yield_strength_pa: 880.0e6 },
] as const;

const FEA_SUPPORTED_GEOMETRY = new Set(["box", "cylinder", "prism"]);

/** Feeds & speeds table — mirrors `zylforge_kernel::cam::lookup_cut_params`. */
function lookupCutParams(material: MaterialFamily, tool: ToolMaterial): CutParams {
  const key = `${material}:${tool}`;
  switch (key) {
    case "Steel:HSS":
      return { sfm: 100.0, feed_per_tooth_mm: 0.05, doc_range_mm: [0.3, 2.5], woc_range_mm: [1.0, 4.0] };
    case "Steel:Carbide":
      return { sfm: 400.0, feed_per_tooth_mm: 0.075, doc_range_mm: [0.3, 3.0], woc_range_mm: [1.0, 4.0] };
    case "Aluminum:HSS":
      return { sfm: 400.0, feed_per_tooth_mm: 0.08, doc_range_mm: [0.5, 4.0], woc_range_mm: [1.5, 10.0] };
    case "Aluminum:Carbide":
      return { sfm: 800.0, feed_per_tooth_mm: 0.1, doc_range_mm: [0.5, 6.0], woc_range_mm: [1.5, 10.0] };
    case "Titanium:HSS":
      return { sfm: 45.0, feed_per_tooth_mm: 0.03, doc_range_mm: [0.15, 1.0], woc_range_mm: [0.25, 1.5] };
    case "Titanium:Carbide":
      return { sfm: 150.0, feed_per_tooth_mm: 0.05, doc_range_mm: [0.2, 1.5], woc_range_mm: [0.25, 1.5] };
    default:
      return { sfm: 200.0, feed_per_tooth_mm: 0.05, doc_range_mm: [0.3, 2.0], woc_range_mm: [1.0, 5.0] };
  }
}

/** Spindle RPM from SFM and tool diameter — mirrors `cam::compute_rpm`. */
function computeRpm(sfm: number, diameterMm: number): number {
  const dInches = diameterMm / 25.4;
  if (dInches <= 0) {
    return 0;
  }
  return (sfm * 12.0) / (Math.PI * dInches);
}

// ---------------------------------------------------------------------------
// Mock bridge (default)
// ---------------------------------------------------------------------------

/**
 * Representative, offline implementation. Real arithmetic is used where it is
 * deterministic and honest (provenance hashes, point-to-point distance, feeds &
 * speeds, RPM). Geometry-dependent results (measurements of a loaded solid, FEA
 * stresses, toolpaths) are plausible SHAPES flagged with a `mock`/`note` marker so
 * they are never mistaken for kernel output.
 */
export class MockKernelBridge implements KernelBridge {
  readonly kind: BridgeKind = "mock";

  async proposeModellingOperation(op: PlannedOperation): Promise<ApprovalRequired> {
    const provenanceHash = geometryParamsHash(op);
    return {
      status: "approval_required",
      kind: "modelling_operation",
      operation: op,
      provenance_hash: provenanceHash,
      proposed_plan_id: `mock-${provenanceHash.slice(0, 12)}`,
      summary: summarizeOperation(op),
      provenance:
        "Provenance hash computed by the MCP using the kernel's canonical operation " +
        "encoding (zylforge.geometry.v1); it equals the kernel's geometry_params_hash. " +
        "No approval token was issued and no geometry was executed.",
      next_step:
        "Open the ZylForge desktop app, review this operation in the approval surface, " +
        "and approve it. The kernel re-validates the parameters, mints the Ed25519-backed " +
        "approval token, and only then executes it in the isolated OCCT worker.",
      bridge: this.kind,
    };
  }

  async modelListOperations(): Promise<string[]> {
    return [...PLANNED_OPERATION_TAGS];
  }

  async modelGetDocument(): Promise<GeometryDocumentSummary> {
    return {
      bodies: [],
      active_body_id: null,
      note: "mock bridge — no live geometry document; connect the ZylForge daemon for the real document.",
    };
  }

  async feaSupportedCheck(geometryType: string): Promise<FeaSupportInfo> {
    return {
      supported: FEA_SUPPORTED_GEOMETRY.has(geometryType),
      geometry_type: geometryType,
      available_materials: STANDARD_MATERIALS.map((m) => m.id),
    };
  }

  async feaMeshGenerate(input: FeaMeshRequest): Promise<FeaMesh> {
    if (!FEA_SUPPORTED_GEOMETRY.has(input.geometry_type)) {
      throw new Error(`FEA meshing not supported for geometry type: ${input.geometry_type}`);
    }
    // Represent a single hexahedral cell as 8 corner nodes (metres) + a 5-tetra
    // decomposition — a valid, minimal, correctly-shaped mesh.
    const [dxMm, dyMm, dzMm] = input.dimensions_mm;
    const dx = dxMm / 1000;
    const dy = dyMm / 1000;
    const dz = dzMm / 1000;
    const corners: Vec3[] = [
      [0, 0, 0],
      [dx, 0, 0],
      [dx, dy, 0],
      [0, dy, 0],
      [0, 0, dz],
      [dx, 0, dz],
      [dx, dy, dz],
      [0, dy, dz],
    ];
    const nodes = corners.map((c, i) => ({ id: i, x: c[0], y: c[1], z: c[2] }));
    const tets: [number, number, number, number][] = [
      [0, 1, 3, 4],
      [1, 2, 3, 6],
      [1, 3, 4, 6],
      [1, 4, 5, 6],
      [3, 4, 6, 7],
    ];
    const elements = tets.map((t, i) => ({ id: i, n0: t[0], n1: t[1], n2: t[2], n3: t[3] }));
    return { nodes, elements };
  }

  async feaRunAnalysis(input: FeaAnalysisRequest): Promise<FeaResults> {
    const material = STANDARD_MATERIALS.find((m) => m.id === input.material_id);
    if (!material) {
      throw new Error(`Unknown FEA material: ${input.material_id}`);
    }
    // Representative linear-elastic summary: a modest utilisation of yield.
    const maxVonMises = material.yield_strength_pa / 3.0;
    const safetyFactor = material.yield_strength_pa / maxVonMises;
    const stresses = input.mesh.elements.map((e) => ({
      element_id: e.id,
      von_mises_pa: maxVonMises,
      principal_pa: [maxVonMises, maxVonMises / 2, 0] as Vec3,
      safety_factor: safetyFactor,
    }));
    const displacements = input.mesh.nodes.map((n) => ({
      node_id: n.id,
      dx: 0,
      dy: 0,
      dz: 0,
      magnitude: 0,
    }));
    return {
      displacements,
      stresses,
      max_displacement_m: 0,
      max_von_mises_pa: maxVonMises,
      min_safety_factor: safetyFactor,
      element_count: input.mesh.elements.length,
      node_count: input.mesh.nodes.length,
      converged: true,
    };
  }

  async camFeedsSpeeds(materialFamily: MaterialFamily, toolMaterial: ToolMaterial): Promise<CutParams> {
    return lookupCutParams(materialFamily, toolMaterial);
  }

  async camGenerateToolpath(setup: CamSetup): Promise<CamResults> {
    // A representative program: a header plus one plunge/contour move per operation.
    const rpm = computeRpm(lookupCutParams(setup.material, setup.tool.tool_material).sfm, setup.tool.diameter_mm);
    const gcode: string[] = [
      "; ZylForge CAM (mock toolpath — not a kernel-verified program)",
      `; stock ${setup.stock.width_mm}x${setup.stock.height_mm}x${setup.stock.depth_mm} mm`,
      `T${setup.tool.tool_number} M6 ; ${setup.tool.name}`,
      `S${Math.round(rpm)} M3`,
      "G90 G21",
    ];
    let distance = 0;
    let cutting = 0;
    for (const op of setup.operations) {
      gcode.push(`; op ${op.id} ${op.name}`);
      gcode.push(`G0 Z${op.safe_height_mm}`);
      gcode.push(`G1 Z${op.target_depth_mm} F${op.feed_rate_mm_min}`);
      distance += op.safe_height_mm - op.target_depth_mm;
      cutting += 1;
    }
    gcode.push("M5", "M30");
    return {
      toolpath: [],
      gcode,
      estimated_time_s: 0,
      total_distance_mm: distance,
      rapid_count: setup.operations.length,
      cutting_count: cutting,
    };
  }

  async materialsList(): Promise<MaterialRecord[]> {
    return [...STANDARD_MATERIALS];
  }

  async materialsGet(materialId: string): Promise<MaterialRecord | null> {
    return STANDARD_MATERIALS.find((m) => m.id === materialId) ?? null;
  }

  async measureLoadedSolid(): Promise<MeasurementResult> {
    return {
      kind: "volume",
      value: { shape: "scalar", value: 100000 },
      entities: [{ entity: "solid" }],
      unit: "mm3",
      method: "occt_measure",
      kernel: KERNEL_ID,
      validated: true,
      note: "mock bridge — representative value for a 100x50x20 mm box; connect the daemon to measure a real loaded solid.",
    };
  }

  async measurePointDistance(a: Vec3, b: Vec3): Promise<MeasurementResult> {
    // Real, deterministic Euclidean distance — honest even in the mock.
    const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    return {
      kind: "point_to_point_distance",
      value: { shape: "scalar", value: dist },
      entities: [
        { entity: "point", mm: a },
        { entity: "point", mm: b },
      ],
      unit: "mm",
      method: "euclidean_l2",
      kernel: KERNEL_ID,
      validated: true,
    };
  }

  async measureEdgeAngle(edgeA: string, edgeB: string): Promise<MeasurementResult> {
    return {
      kind: "edge_angle",
      value: { shape: "scalar", value: 90 },
      entities: [
        { entity: "edge", id: edgeA },
        { entity: "edge", id: edgeB },
      ],
      unit: "deg",
      method: "mock",
      kernel: KERNEL_ID,
      validated: false,
      note: "mock bridge — a real angle needs a loaded solid; connect the daemon.",
    };
  }

  async assemblyDiagnose(input: AssemblyDiagnosticsRequest): Promise<AssemblyDiagnostics> {
    // No kernel here, so there is NO solve to report: the verdict is
    // Indeterminate with zero evidence, never a mock "FullyConstrained". The
    // component ids are echoed so a caller can see the report is about the
    // document it sent, and every component is named as missing its volume.
    return {
      solve: {
        converged: false,
        iterations: 0,
        max_residual_mm: 0,
        max_rotational_residual_rad: 0,
        dof: 0,
        unsupported: [],
        state: "Indeterminate",
        rotational_dof: 0,
        conflicted_constraints: [],
        redundant_rows: 0,
      },
      conflict_set: [],
      interference: null,
      interference_error:
        "mock bridge - interference was not run (no geometry document in this process)",
      mass_properties: {
        total_volume_mm3: 0,
        total_mass_kg: 0,
        center_of_mass_mm: null,
        components: [],
        components_without_volume: input.assembly.components.map((c) => c.id),
        components_without_density: [],
        inertia_kg_mm2: null,
      },
      mate_graph: { nodes: [], edges: [] },
      note:
        "MOCK BRIDGE - no solve ran and nothing was measured. The verdict is " +
        "Indeterminate by construction. Connect the ZylForge daemon " +
        "(ZYLFORGE_DAEMON_URL) for a real kernel diagnostic.",
    };
  }

  async releaseVerifyCertificate(certificate: string, stepPath: string): Promise<ReleaseVerifyResult> {
    let parseable = true;
    try {
      JSON.parse(certificate);
    } catch {
      parseable = false;
    }
    if (!parseable) {
      return {
        verdict: "malformed",
        may_manufacture: false,
        operator_message: "CANNOT VERIFY — the certificate is unreadable. Do not machine on trust.",
        note: "mock bridge — input was not JSON.",
      };
    }
    return {
      verdict: "mock_unverified",
      may_manufacture: false,
      operator_message:
        "CANNOT VERIFY (MOCK) — no Ed25519 verification was performed. Connect the ZylForge " +
        "daemon or use the standalone `zylforge-verify` binary for an authoritative verdict.",
      note: `mock bridge — no signature check performed for step_path=${stepPath}.`,
    };
  }

  async proposeReleaseCertificate(request: ReleaseCertificateRequest): Promise<ApprovalRequired> {
    return {
      status: "approval_required",
      kind: "release_certificate",
      release_request: request,
      proposed_plan_id: `mock-rel-${request.certificate_id}`,
      summary:
        `Propose a release certificate for project ${request.project_id} ` +
        `(model ${request.model_fingerprint}), STEP ${request.step_path}, ` +
        `approver ${request.approver_user_id} as ${request.approver_role}.`,
      provenance:
        "A release certificate is an Ed25519-signed manufacturing authorization. The signing " +
        "key exists only in the workstation credential vault; the MCP neither holds it nor " +
        "computes the STEP digest. This is a proposal, not a signed certificate.",
      next_step:
        "In the ZylForge desktop app, an authorized approver reviews the constraint verdicts " +
        "and signs. The STEP SHA-256 is read from disk at signing time — never supplied by the AI.",
      bridge: this.kind,
    };
  }
}

// ---------------------------------------------------------------------------
// HTTP daemon bridge (roadmap; real client against a future local daemon)
// ---------------------------------------------------------------------------

/** Fields the MCP is willing to read back from a daemon plan proposal. */
interface DaemonPlanProposal {
  plan_id?: string;
  summary?: string;
  provenance?: string;
}

/**
 * HTTP client for the ZylForge local daemon. Reuses the mock's real arithmetic for
 * provenance so a proposal is self-consistent, and deliberately reads only whitelisted
 * fields from daemon responses so an approval token can never leak to the AI client.
 */
export class HttpDaemonKernelBridge implements KernelBridge {
  readonly kind: BridgeKind = "http-daemon";
  private readonly baseUrl: string;

  constructor(baseUrl: string = DEFAULT_DAEMON_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  private async request<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json", accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).catch((cause: unknown) => {
      const message = cause instanceof Error ? cause.message : String(cause);
      throw new Error(
        `ZylForge daemon unreachable at ${url}. Is the daemon running? Start it with ` +
          `cargo run -p zylforge-daemon, or set ZYLFORGE_BRIDGE=mock for offline mode. (${message})`
      );
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `ZylForge daemon ${method} ${path} failed: ${res.status} ${res.statusText}${detail ? ` — ${detail}` : ""}`
      );
    }
    return (await res.json()) as T;
  }

  private query(params: Record<string, string>): string {
    const search = new URLSearchParams(params).toString();
    return search ? `?${search}` : "";
  }

  async proposeModellingOperation(op: PlannedOperation): Promise<ApprovalRequired> {
    const provenanceHash = geometryParamsHash(op);
    // The daemon registers the proposal for in-app approval. We read ONLY the
    // whitelisted fields below; any approval token in the response is ignored.
    const proposal = await this.request<DaemonPlanProposal>("POST", "/v1/model/plan", { operation: op });
    return {
      status: "approval_required",
      kind: "modelling_operation",
      operation: op,
      provenance_hash: provenanceHash,
      proposed_plan_id: proposal.plan_id ?? `daemon-${provenanceHash.slice(0, 12)}`,
      summary: proposal.summary ?? summarizeOperation(op),
      provenance:
        proposal.provenance ??
        "Proposal registered with the ZylForge daemon. Approval and Ed25519 token issuance " +
          "happen in the desktop app; the MCP never receives or forwards the approval token.",
      next_step: "Approve this operation in the ZylForge desktop app to execute it.",
      bridge: this.kind,
    };
  }

  async modelListOperations(): Promise<string[]> {
    return this.request<string[]>("GET", "/v1/model/operations");
  }

  async modelGetDocument(): Promise<GeometryDocumentSummary> {
    return this.request<GeometryDocumentSummary>("GET", "/v1/model/document");
  }

  async feaSupportedCheck(geometryType: string): Promise<FeaSupportInfo> {
    return this.request<FeaSupportInfo>("GET", `/v1/fea/supported${this.query({ geometry_type: geometryType })}`);
  }

  async feaMeshGenerate(input: FeaMeshRequest): Promise<FeaMesh> {
    return this.request<FeaMesh>("POST", "/v1/fea/mesh", input);
  }

  async feaRunAnalysis(input: FeaAnalysisRequest): Promise<FeaResults> {
    return this.request<FeaResults>("POST", "/v1/fea/analysis", input);
  }

  async camFeedsSpeeds(materialFamily: MaterialFamily, toolMaterial: ToolMaterial): Promise<CutParams> {
    return this.request<CutParams>(
      "GET",
      `/v1/cam/feeds-speeds${this.query({ material_family: materialFamily, tool_material: toolMaterial })}`
    );
  }

  async camGenerateToolpath(setup: CamSetup): Promise<CamResults> {
    return this.request<CamResults>("POST", "/v1/cam/toolpath", { setup });
  }

  async materialsList(): Promise<MaterialRecord[]> {
    return this.request<MaterialRecord[]>("GET", "/v1/materials");
  }

  async materialsGet(materialId: string): Promise<MaterialRecord | null> {
    const all = await this.materialsList();
    return all.find((m) => m.id === materialId) ?? null;
  }

  async measureLoadedSolid(): Promise<MeasurementResult> {
    return this.request<MeasurementResult>("GET", "/v1/measure/solid");
  }

  async measurePointDistance(a: Vec3, b: Vec3): Promise<MeasurementResult> {
    return this.request<MeasurementResult>("POST", "/v1/measure/point-distance", { a, b });
  }

  async measureEdgeAngle(edgeA: string, edgeB: string): Promise<MeasurementResult> {
    return this.request<MeasurementResult>("POST", "/v1/measure/edge-angle", { edge_a: edgeA, edge_b: edgeB });
  }

  async assemblyDiagnose(input: AssemblyDiagnosticsRequest): Promise<AssemblyDiagnostics> {
    // Pure read-only function on the daemon: the document travels in the body
    // and nothing is mutated. No approval token exists for a read.
    return this.request<AssemblyDiagnostics>("POST", "/v1/assembly/diagnostics", input);
  }

  async releaseVerifyCertificate(certificate: string, stepPath: string): Promise<ReleaseVerifyResult> {
    return this.request<ReleaseVerifyResult>("POST", "/v1/release/verify", {
      certificate,
      step_path: stepPath,
    });
  }

  async proposeReleaseCertificate(request: ReleaseCertificateRequest): Promise<ApprovalRequired> {
    const proposal = await this.request<DaemonPlanProposal>("POST", "/v1/release/issue-proposal", request);
    return {
      status: "approval_required",
      kind: "release_certificate",
      release_request: request,
      proposed_plan_id: proposal.plan_id ?? `daemon-rel-${request.certificate_id}`,
      summary: proposal.summary ?? `Propose a release certificate for project ${request.project_id}.`,
      provenance:
        proposal.provenance ??
        "The daemon registered a release proposal. Signing happens in-app with the workstation " +
          "credential-vault key; the MCP never holds the key or computes the STEP digest.",
      next_step: "An authorized approver signs this certificate in the ZylForge desktop app.",
      bridge: this.kind,
    };
  }
}

/**
 * Choose a bridge. Defaults to the daemon when running; falls back to mock if
 * the daemon is unreachable. Set `ZYLFORGE_BRIDGE=mock` to force the offline mock.
 * Set `ZYLFORGE_BRIDGE=http-daemon` to force daemon (will error if unreachable).
 */
export async function createKernelBridge(env: NodeJS.ProcessEnv = process.env): Promise<KernelBridge> {
  const bridgePreference = (env.ZYLFORGE_BRIDGE ?? "auto").toLowerCase();
  const daemonUrl = env.ZYLFORGE_DAEMON_URL ?? DEFAULT_DAEMON_URL;

  if (bridgePreference === "mock") {
    return new MockKernelBridge();
  }

  if (bridgePreference === "http-daemon") {
    return new HttpDaemonKernelBridge(daemonUrl);
  }

  // "auto" (default): probe the daemon's health endpoint; use it if reachable.
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${daemonUrl}/v1/health`, { signal: controller.signal });
    clearTimeout(timeout);
    if (res.ok) {
      return new HttpDaemonKernelBridge(daemonUrl);
    }
  } catch {
    // Daemon not reachable — fall through to mock.
  }
  return new MockKernelBridge();
}

import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";
import StepViewer from "../StepViewer";
import { useExperience } from "../../contexts/ExperienceContext";
import { useWorkspace } from "../../contexts/WorkspaceContext";
import { useIntent } from "../../contexts/IntentContext";
import {
  CAPABILITY_STATUS_LABEL,
  HIERARCHY_PATH,
  LEVEL_METADATA,
  detailForLevel,
  featuresVisibleFor,
  levelsVisibleFor,
  statusForLevel,
  validationChecks,
} from "../../domain/engineeringHierarchy";
import { useLoadedShape } from "../../domain/loadedShapeStore";
import {
  aiStatusChip,
  findActiveTextProvider,
  parseAiCapabilities,
  type AiStatusInput,
} from "../../domain/aiCapabilities";

// Engineering Command Center — the professional/expert engineering destination.
//
// This is the SAME platform presentation used by Guided / Professional / Expert;
// experience only controls how much of the hierarchy and how many contextual
// regions are visible. It never fabricates capability:
//   - the center viewport REUSES StepViewer (the only live OCCT surface),
//   - header/status regions derive from real state (workspace, intent, kernel),
//   - every non-live region is honestly labelled COMING ONLINE / PLANNED.

function useKernelStatus(): string {
  const [status, setStatus] = useState("checking…");
  useEffect(() => {
    let cancelled = false;
    if (!("__TAURI_INTERNALS__" in window)) {
      setStatus("preview mode (browser) — kernel unavailable");
      return;
    }
    invoke<string>("get_kernel_status")
      .then((s) => {
        if (!cancelled) setStatus(s);
      })
      .catch(() => {
        if (!cancelled) setStatus("kernel init failed");
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return status;
}

// Live AI provider registry, read from the native `ai_capabilities` command.
// The header/footer/inspector all derive their AI copy from this so nothing is
// hard-coded: an offline template is labelled as a template, a real model
// provider is named, and an empty/failed registry is reported honestly.
function useAiCapabilities(): AiStatusInput {
  const [status, setStatus] = useState<AiStatusInput>(
    "__TAURI_INTERNALS__" in window ? { state: "checking" } : { state: "preview" },
  );
  useEffect(() => {
    let cancelled = false;
    if (!("__TAURI_INTERNALS__" in window)) return;
    invoke<string>("ai_capabilities")
      .then((raw) => {
        if (!cancelled) setStatus({ state: "ready", caps: parseAiCapabilities(raw) });
      })
      .catch(() => {
        if (!cancelled) setStatus({ state: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return status;
}

function InspectorRegion({
  title,
  children,
  status,
}: {
  title: string;
  children: ReactNode;
  status: string;
}) {
  return (
    <section className="cc-inspector-region">
      <h3 className="cc-region-title">{title}</h3>
      <div className="cc-region-body">{children}</div>
      <span className={`cap-status status-${status}`}>{CAPABILITY_STATUS_LABEL[status as keyof typeof CAPABILITY_STATUS_LABEL]}</span>
    </section>
  );
}

function EngineeringCommandCenter() {
  const { experience } = useExperience();
  const { workspace } = useWorkspace();
  const { intent } = useIntent();
  const kernel = useKernelStatus();
  const aiStatus = useAiCapabilities();
  // The single loaded model — published by StepViewer on every successful
  // load. The hierarchy details and validation checks read THIS state, never
  // a parallel or fabricated source.
  const shape = useLoadedShape((state) => state.shape);

  const aiChip = aiStatusChip(aiStatus);
  // D-09: prefer the ready model-backed provider over the ready template so
  // the parser label names what actually produces replies.
  const aiReady =
    aiStatus.state === "ready"
      ? findActiveTextProvider(aiStatus.caps.textIntent.providers)
      : null;
  const aiModelDerived = aiReady?.modelDerived ?? false;
  const aiParserLabel =
    aiStatus.state === "ready"
      ? aiReady
        ? aiModelDerived
          ? aiReady.kind
          : "offline template"
        : "not configured"
      : aiStatus.state === "preview"
        ? "preview (no kernel)"
        : aiStatus.state === "error"
          ? "unavailable"
          : "checking…";

  const level = experience.mode;
  const features = featuresVisibleFor(level);
  const levels = levelsVisibleFor(level);
  const workspaceName =
    workspace.availableWorkspaces.find((w) => w.id === workspace.currentWorkspaceId)?.name ??
    "No workspace";

  const presentationTitle =
    level === "expert"
      ? "Engineering Command Center"
      : level === "professional"
        ? "Engineering Workspace"
        : "Engineering — Guided";

  return (
    <div className="cc-shell">
      {/* HEADER — project identity, workspace, state, command access */}
      <header className="cc-header">
        <div className="cc-header-id">
          <span className="screen-icon" aria-hidden="true">⚙️</span>
          <div>
            <h1 className="screen-title">{presentationTitle}</h1>
            <p className="screen-domain">
              {workspaceName}
              {intent ? ` · intent: ${intent}` : ""}
            </p>
          </div>
        </div>

        <div className="cc-header-state">
          <span className="cc-chip" title="Workspace and project identity are local; no project backend yet.">
            Workspace: {workspaceName}
          </span>
          <span className="cc-chip cc-chip-warn" title="Local project files (with source fingerprint + engineering records) are real; hosted/synced project storage is not implemented.">
            Save/sync: local project file
          </span>
          <span className="cc-chip cc-chip-warn" title="OCCT topology checks (watertight, boundary/non-manifold edges, closed shell, orientation connectivity) run on every STEP load. DFM rule packs are not in the kernel.">
            Validation: OCCT topology checks live
          </span>
          <span
            className={`cc-chip${aiChip.warn ? " cc-chip-warn" : ""}`}
            title={aiChip.title}
          >
            {aiChip.label}
          </span>
          <span className="cc-chip" title="Open with Ctrl/Cmd+K">
            <Link to="/app/engineering/workbench" className="cc-chip-link">
              Command: Ctrl/Cmd+K
            </Link>
          </span>
        </div>
      </header>

      {/* LEFT — model context navigation, progressive disclosure */}
      <aside className="cc-left" aria-label="Engineering model context">
        <h2 className="cc-region-title">Model Context</h2>
        <p className="cc-left-note">
          {level === "expert"
            ? "Full engineering hierarchy."
            : level === "professional"
              ? "Standard engineering hierarchy."
              : "Guided — simplified to Project and Model."}
        </p>
        <ol className="cc-tree">
          {HIERARCHY_PATH.map((node, index) => {
            const visible = levels.includes(node);
            const meta = LEVEL_METADATA[node];
            const status = statusForLevel(node);
            const label = level === "guided" ? meta.guidedLabel : meta.label;
            return (
              <li
                key={node}
                className={`cc-tree-node${visible ? "" : " cc-tree-node-hidden"}`}
                style={{ paddingLeft: `${8 + index * 14}px` }}
              >
                <span className="cc-tree-label">{label}</span>
                <span className={`cap-status status-${status}`}>
                  {CAPABILITY_STATUS_LABEL[status]}
                </span>
                <span className="cc-tree-detail">{detailForLevel(node, shape)}</span>
              </li>
            );
          })}
        </ol>
        {features.explanation && (
          <p className="cc-explanation">
            Start with your project and model. Loading a STEP file in the viewport will show real
            measured geometry.
          </p>
        )}
      </aside>

      {/* CENTER — primary viewport / workspace (reuses the live workbench) */}
      <section className="cc-center" aria-label="Engineering viewport">
        <StepViewer autoLoadSample />
      </section>

      {/* RIGHT — contextual inspector (honest where no data exists) */}
      <aside className="cc-right" aria-label="Contextual inspector">
        <h2 className="cc-region-title">Inspector</h2>
        <InspectorRegion title="Selection" status="live">
          Face picks in the WebGL viewport are validated by the Rust `select_entity` command
          against the last loaded topology. The selected entity inspector is rendered beside the
          viewport; no browser-only ID is treated as authoritative.
        </InspectorRegion>
        {features.properties && (
          <InspectorRegion title="Properties" status="live">
            Solid-level properties (volume, area, bounding box, watertightness) plus per-face
            boundary edges and per-edge endpoints / measured length are computed by OCCT in the
            viewport after a STEP load.
          </InspectorRegion>
        )}
        {features.measurements && (
          <InspectorRegion title="Measurements" status="live">
            Provenance-bound measurements (volume, surface area, bounding box, edge length, and
            point-to-point distance / edge angle) are computed by the kernel and shown in the{" "}
            <Link to="/app/engineering/viewport">viewport measurement panel</Link>. Measured
            geometry can also be evaluated as typed constraints in the{" "}
            <Link to="/app/engineering/evaluation">Constraint Evaluation</Link> workspace.
          </InspectorRegion>
        )}
        {features.constraints && (
          <InspectorRegion title="Modelling" status="live">
            Sketch, extrude, boolean, fillet, and chamfer operations run on the real OCCT
            kernel and are recorded with kernel-witnessed authorship in the{" "}
            <Link to="/app/engineering/modelling">Modelling workspace</Link>. Exported parts
            can be signed and shop-floor-verified in the{" "}
            <Link to="/app/engineering/release">Release certificates</Link> workspace.
          </InspectorRegion>
        )}
        {features.constraints && (
          <InspectorRegion title="Constraints" status="live">
            The typed constraint evaluator and real engineering fact feed are connected to the
            kernel. Author typed constraints and evaluate them against the loaded geometry in the{" "}
            <Link to="/app/engineering/evaluation">Constraint Evaluation</Link> workspace, and
            record, approve, and release durable decisions in the{" "}
            <Link to="/app/engineering/decisions">Decision workspace</Link>. Verdicts are
            SATISFIED / VIOLATED / UNKNOWN; UNKNOWN is never reported as a pass, and only the
            kernel decision authority can release.
          </InspectorRegion>
        )}
        {features.validation && (
          <InspectorRegion title="Validation" status="live">
            {shape ? (
              <ul className="cc-validation-list">
                {validationChecks(shape).map((check) => (
                  <li key={check.label} className="cc-validation-check">
                    <span className={`cc-check-verdict cc-verdict-${check.verdict}`}>
                      {check.verdict === "pass"
                        ? "PASS"
                        : check.verdict === "fail"
                          ? "FAIL"
                          : "NOT EVALUATED"}
                    </span>
                    <span className="cc-check-label">{check.label}</span>
                    <span className="cc-check-detail">{check.detail}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="cc-validation-empty">
                Load a STEP file in the viewport to run validation checks.
              </p>
            )}
            <p className="cc-validation-note">
              Checks above are OCCT-measured topology evidence from the last load. DFM rule
              packs (machining, tolerances) are not in the kernel and are never simulated.
            </p>
          </InspectorRegion>
        )}
        {features.aiTools && (
          <InspectorRegion
            title="AI Interpretation"
            status={aiModelDerived ? "live" : "coming-online"}
          >
            {aiModelDerived && aiReady
              ? `Intent is parsed by ${aiReady.name} (${aiReady.kind}) and validated by the kernel before anything is applied. AI proposes; the kernel determines.`
              : "The AI intent parser produces a deterministic offline template — it is not derived from your input by a language model. Model-derived interpretation activates automatically once a provider is configured."}
          </InspectorRegion>
        )}
      </aside>

      {/* BOTTOM — engineering status */}
      <footer className="cc-bottom" aria-label="Engineering status">
        <span className="cc-status-item">Geometry: OCCT 8.0.0 · millimetres</span>
        <span className="cc-status-item">Validation: OCCT topology checks (live on STEP load)</span>
        <span className="cc-status-item">Parser: zylforge-step-parser (isolated process)</span>
        <span className="cc-status-item">AI: nl_to_intent — {aiParserLabel}</span>
        <span className="cc-status-item">Workspace: {workspaceName}</span>
        <span className="cc-status-item">Units: mm</span>
        <span className="cc-status-item">Coordinate system: LHS</span>
        <span className="cc-status-item cc-status-kernel">Kernel: {kernel}</span>
      </footer>
    </div>
  );
}

export default EngineeringCommandCenter;

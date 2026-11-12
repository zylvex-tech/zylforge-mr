import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { parseShapeResult, type ShapeResult } from "./engineering/geometry-contract";
import EngineeringViewport, { type ViewportHandle, type ViewportState } from "./engineering/EngineeringViewport";
import ExtrudeDepthHandle from "./engineering/ExtrudeDepthHandle";
import HelixPreviewOverlay from "./engineering/HelixPreviewOverlay";
import type { ThreadPreviewParams } from "./engineering/ModellingPanel";
import { findExtrudeDepthTarget, type DepthTargetRow, type ExtrudeDepthTarget } from "../domain/depthDrag";
import { INITIAL_CAMERA } from "./engineering/viewport-math";
import ModellingPanel from "./engineering/ModellingPanel";
import QuickParts from "./engineering/QuickParts";
import ProofPanel from "./engineering/ProofPanel";
import InteropPanel from "./engineering/InteropPanel";
import PassportPanel from "./engineering/PassportPanel";
import GuidedTour, { WORKBENCH_TOUR_STEPS, WORKBENCH_TOUR_STORAGE_KEY } from "./GuidedTour";
import RecentProjects from "./RecentProjects";
import FeatureHistoryPanel from "./engineering/FeatureHistoryPanel";
import { notifyEngineeringStateChanged, UNDO_STATE_CHANGED_EVENT, useProjectStatusStore } from "../domain/projectStatus";
import { registerProjectSaveHandler, saveCurrentProject } from "../domain/projectSave";
import { onCommand } from "../domain/commandBus";
import { buildNativeRecoverySnapshot, parseNativeRecoverySnapshots, type NativeRecoverySnapshot } from "../domain/nativeRecovery";
import {
  buildMeasurementRecords,
  buildNativeProjectDocument,
  buildProjectDocument,
  buildValidationRecords,
  defaultProjectPath,
  parsePersistedSketch,
  parsePersistedWorkbenchState,
  parseProjectViewportState,
  restoreProjectRecords,
} from "../domain/projectDocument";
import { useOptionalSketch } from "../contexts/SketchContext";
import type { SketchDocument } from "./engineering/SketchCanvas";
import { parseProjectOpenResult, parseProjectOperationError, projectErrorMessage, projectSourceNeedsConfirmation } from "../domain/projectOpen";
import { resetMeasuredMetricDisplay, writeMeasuredMetricDisplay } from "../domain/measuredMetrics";
import { validateStepUpload } from "../domain/uploadValidation";
import { liveControlState, parseAiCapabilities, textIntentSummary, voiceControlState } from "../domain/aiCapabilities";
import { isSpeechRecognitionAvailable } from "../domain/ai/voice";
import { publishLoadedShape, useLoadedShape } from "../domain/loadedShapeStore";
import { pushNotification } from "../domain/notifications";
import { isTauriRuntime } from "../domain/ai/runtime";
import { nativeProjectFileDialogService, unavailableProjectFileDialogService } from "../domain/projectFileDialog";
import { MACHINE_PROFILES } from "../domain/machining";
import { materialById, massForVolume } from "../domain/materials";
import {
  currentPlan,
  exportableOperation,
  initialOperationState,
  isOperationBusy,
  operationReducer,
  operationStepFilename,
  parseOperationPlan,
  planAwaitingApproval,
  type OperationAction,
  type OperationPlan,
  type OperationState,
} from "../domain/geometryOperation";

// ZylForge Engineering Workbench — real OCCT STEP loading, geometry operations,
// persistence, and provider-backed intent resolution. Native response metadata
// carries provenance so the UI never guesses whether output is model-derived.

type IntentResult = {
  name: string;
  prompt_echo?: string;
  requirements: { id: string; description: string; priority: string; origin?: string }[];
  constraints: { type: string; expression: string; validated: boolean; origin?: string }[];
  metadata: {
    generator: string;
    confidence: number | null;
    phase: string;
    is_template?: boolean;
    derived_from_model?: boolean;
    note?: string;
  };
};

type LogEntry = { t: string; op: string; detail: string; ms?: number; level: "info" | "ok" | "warn" | "err" };

type StepViewerProps = {
  // When true (the desktop workbench route), auto-load the bundled sample solid
  // on mount so the workbench opens showing real OCCT geometry with no file
  // dialog. A live recovery snapshot always takes precedence over the sample.
  autoLoadSample?: boolean;
};

function StepViewer({ autoLoadSample = false }: StepViewerProps) {
  const { currentSketch, setCurrentSketch } = useOptionalSketch() ?? { currentSketch: null, setCurrentSketch: () => {} };
  const [loadedShape, setLoadedShape] = useState<ShapeResult | null>(null);
  const [recentRefreshToken, setRecentRefreshToken] = useState(0);
  const [recentOpenPath, setRecentOpenPath] = useState<string | null>(null);
  const [viewportState, setViewportState] = useState<ViewportState | undefined>(undefined);
  const viewportRef = useRef<ViewportHandle>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [newProjectRequested, setNewProjectRequested] = useState(false);
  const [threadPreview, setThreadPreview] = useState<ThreadPreviewParams | null>(null);
  const onThreadPreview = useRef((params: ThreadPreviewParams | null) => setThreadPreview(params)).current;
  // Publishers outside this component's imperative flows (Quick Parts, the AI
  // bridge) push the current model into the shared slot; adopting it keeps the
  // workbench canvas on the same real geometry. The reference check stops the
  // mirror from re-setting a shape this component published itself.
  const sharedLoadedShape = useLoadedShape((s) => s.shape);
  useEffect(() => {
    if (sharedLoadedShape && sharedLoadedShape !== loadedShape) {
      setLoadedShape(sharedLoadedShape);
    }
  }, [sharedLoadedShape, loadedShape]);
  // The measured readouts must always agree with loadedShape. A null model
  // returns them to their placeholders — stale numbers next to a "No model"
  // viewport present a model that no longer exists — and a shape adopted
  // from outside the file-load path (Quick Parts, the AI bridge) rewrites
  // them with that shape's measurements, because the file-load path is not
  // the only way the viewport's model changes anymore.
  useEffect(() => {
    if (loadedShape === null) resetMeasuredMetricDisplay(document);
    else writeMeasuredMetricDisplay(document, loadedShape);
  }, [loadedShape]);

  // Guided tour (help parity): first-run offer unless completed/dismissed.
  const [tourOpen, setTourOpen] = useState(() => {
    try {
      return window.localStorage.getItem(WORKBENCH_TOUR_STORAGE_KEY) === null;
    } catch {
      return false;
    }
  });

  // Direct manipulation (SLICE 3.1): the last successful +Z extrusion is the
  // feature the viewport's depth handle edits. The target re-derives from the
  // kernel's own feature history on every engineering-state change (including
  // the handle's own edits), so the depth shown is always the kernel's value.
  const [depthTarget, setDepthTarget] = useState<ExtrudeDepthTarget | null>(null);
  useEffect(() => {
    if (!isTauriRuntime()) return;
    let cancelled = false;
    const reload = (): void => {
      invoke<string>("get_feature_history")
        .then((raw) => {
          if (cancelled) return;
          const parsed: unknown = JSON.parse(raw);
          setDepthTarget(findExtrudeDepthTarget(Array.isArray(parsed) ? (parsed as DepthTargetRow[]) : []));
        })
        .catch(() => {
          if (!cancelled) setDepthTarget(null);
        });
    };
    reload();
    window.addEventListener(UNDO_STATE_CHANGED_EVENT, reload);
    return () => {
      cancelled = true;
      window.removeEventListener(UNDO_STATE_CHANGED_EVENT, reload);
    };
  }, []);
  useEffect(() => {
    const $ = <T extends HTMLElement>(sel: string): T => {
      const el = document.querySelector<T>(sel);
      if (!el) throw new Error(`missing element: ${sel}`);
      return el;
    };

    const pathInput = $<HTMLInputElement>("#step-path");
    const loadBtn = $<HTMLButtonElement>("#load-btn");
    const meshLoadBtn = $<HTMLButtonElement>("#mesh-load-btn");
    const sampleBtn = $<HTMLButtonElement>("#sample-btn");
    const projectPathInput = $<HTMLInputElement>("#project-path");
    const saveProjectBtn = $<HTMLButtonElement>("#save-project-btn");
    const saveAsProjectBtn = $<HTMLButtonElement>("#save-as-project-btn");
    const saveStatusEl = $<HTMLSpanElement>("#save-status");
    const openProjectBtn = $<HTMLButtonElement>("#open-project-btn");
    const parseBtn = $<HTMLButtonElement>("#parse-btn");
    const uploadBtn = $<HTMLButtonElement>("#upload-btn");
    const fileInput = $<HTMLInputElement>("#file-input");
    const voiceBtn = $<HTMLButtonElement>("#voice-btn");
    const liveBtn = $<HTMLButtonElement>("#live-btn");
    // Real kernel geometry-creation flow (Group 3 §14–§19): request → deterministic
    // plan → user approval → kernel execute → real viewport → STEP export.
    const createPrompt = $<HTMLInputElement>("#create-prompt");
    const planOpBtn = $<HTMLButtonElement>("#plan-op-btn");
    const opPlan = $<HTMLDivElement>("#op-plan");
    const opSummary = $<HTMLParagraphElement>("#op-summary");
    const opProvenance = $<HTMLParagraphElement>("#op-provenance");
    const approveOpBtn = $<HTMLButtonElement>("#approve-op-btn");
    const discardOpBtn = $<HTMLButtonElement>("#discard-op-btn");
    const opExport = $<HTMLDivElement>("#op-export");
    const exportPathInput = $<HTMLInputElement>("#export-path");
    const exportOpBtn = $<HTMLButtonElement>("#export-op-btn");
    const exportIgesBtn = $<HTMLButtonElement>("#export-iges-btn");
    const opStatus = $<HTMLParagraphElement>("#op-status");
    const modalityNote = $<HTMLParagraphElement>("#modality-note");
    const dropZone = $<HTMLDivElement>("#drop-zone");
    const geometryBadges = $<HTMLDivElement>("#geometry-badges");
    const intentBadges = $<HTMLDivElement>("#intent-badges");
    const geometryOutput = $<HTMLPreElement>("#geometry-output");
    const intentOutput = $<HTMLPreElement>("#intent-output");
    const opTiming = $<HTMLSpanElement>("#op-timing");
    const lastOp = $<HTMLSpanElement>("#last-op");
    const kernelVersion = $<HTMLSpanElement>("#kernel-version");
    const kernelBadge = $<HTMLSpanElement>("#kernel-badge");
    const kernelBadgeLabel = kernelBadge.querySelector<HTMLElement>("[data-kernel-label]")!;
    const memUsage = $<HTMLSpanElement>("#mem-usage");

    // The header badge must reflect the *real* kernel state, never a hard-coded
    // "connected": browser preview has no kernel, and in the desktop app it
    // stays neutral ("Checking kernel…", the JSX default) until get_kernel_status
    // actually answers. Only these two transitions are driven from JS.
    function setKernelBadge(connected: boolean, text: string): void {
      kernelBadge.className = `connection-badge ${connected ? "connected" : "not-connected"}`;
      kernelBadgeLabel.textContent = text;
    }
    const logList = $<HTMLUListElement>("#log-list");
    const confidenceFill = $<HTMLDivElement>("#confidence-fill");
    const confidenceValue = $<HTMLSpanElement>("#confidence-value");
    const confidenceNote = $<HTMLParagraphElement>("#confidence-note");
    const meter = $<HTMLDivElement>(".meter");
    const copyBtn = $<HTMLButtonElement>("#copy-report-btn");
    const recoveryBanner = $<HTMLDivElement>("#recovery-banner");
    const recoverBtn = $<HTMLButtonElement>("#recover-btn");
    const dismissRecoveryBtn = $<HTMLButtonElement>("#dismiss-recovery-btn");
    const corruptRecoveryBanner = $<HTMLDivElement>("#corrupt-recovery-banner");
    const discardCorruptRecoveryBtn = $<HTMLButtonElement>("#discard-corrupt-recovery-btn");
    const changedProjectBanner = $<HTMLDivElement>("#changed-project-banner");
    const changedProjectFile = $<HTMLElement>("#changed-project-file");
    const loadChangedProjectBtn = $<HTMLButtonElement>("#load-changed-project-btn");
    const dismissChangedProjectBtn = $<HTMLButtonElement>("#dismiss-changed-project-btn");

    const isTauri = "__TAURI_INTERNALS__" in window;
    if (!isTauri) {
      const banner = $("#preview-banner");
      banner.hidden = false;
      loadBtn.disabled = true;
      sampleBtn.disabled = true;
      sampleBtn.title = "The bundled sample can only be loaded from the ZylForge desktop app.";
      saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
      openProjectBtn.disabled = true;
      saveProjectBtn.title = "Project files can only be saved from the ZylForge desktop app.";
      parseBtn.disabled = true;
      uploadBtn.disabled = true;
      uploadBtn.title = "Files can only be opened from the ZylForge desktop app.";
      planOpBtn.disabled = true;
      planOpBtn.title = "Kernel geometry creation requires the ZylForge desktop app.";
      createPrompt.disabled = true;
      voiceBtn.disabled = true;
      voiceBtn.title = "Voice input requires the ZylForge desktop app.";
      liveBtn.disabled = true;
      liveBtn.title = "Live sessions require the ZylForge desktop app.";
      modalityNote.textContent = "Voice, live, and file upload require the ZylForge desktop app.";
      dropZone.setAttribute("aria-disabled", "true");
      kernelVersion.textContent = "Kernel: preview mode (browser)";
      setKernelBadge(false, "Preview mode — kernel offline");
    } else {
      openProjectBtn.disabled = false;
    }

    let lastShape: ShapeResult | null = null;
    let lastSourcePath: string | null = null;
    let isNativeProject = false;
    let currentProjectId: string | undefined;
    let currentProjectName: string | undefined;
    let currentProjectCreatedAt: string | undefined;
    // D0: the path the project was last saved to / opened from. "Save Project"
    // targets THIS path; "Save As" targets the path input, allowing a new file.
    let currentProjectPath: string | null = null;
    let lastIntent: IntentResult | null = null;
    let pendingChangedSource: string | null = null;
    let pendingChangedProjectPath: string | null = null;
    let pendingChangedViewportState: ViewportState | undefined;
    let pendingChangedSketch: SketchDocument | null = null;
    let pendingChangedProjectId: string | undefined;
    let pendingChangedProjectName: string | undefined;
    let pendingChangedProjectCreatedAt: string | undefined;
    let pendingRecovery: NativeRecoverySnapshot | null = null;

    function log(op: string, detail: string, level: LogEntry["level"] = "info", ms?: number): void {
      const li = document.createElement("li");
      li.className = level;
      const t = new Date().toLocaleTimeString("en-GB", { hour12: false });
      const parts =
        `<span class="log-time">${t}</span><span class="log-op">${op}</span>${escapeHtml(detail)}${
          ms !== undefined ? ` (${ms.toFixed(0)} ms)` : ""
        }`;
      li.innerHTML = parts;
      logList.prepend(li);
      while (logList.children.length > 200) logList.removeChild(logList.lastChild!);
    }

    function escapeHtml(s: string): string {
      return s
        .replace(/&/g, "&" + "amp;")
        .replace(/</g, "&" + "lt;")
        .replace(/>/g, "&" + "gt;");
    }

    function fmt(n: number, digits = 2): string {
      return n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
    }

    function highlightJson(json: string): string {
      const esc = escapeHtml(json);
      return esc.replace(
        /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
        (m) => {
          let cls = "j-num";
          if (m.startsWith('"')) cls = m.endsWith(":") ? "j-key" : "j-str";
          else if (m === "true" || m === "false") cls = "j-bool";
          else if (m === "null") cls = "j-null";
          return `<span class="${cls}">${m}</span>`;
        },
      );
    }

    function setBadge(container: HTMLDivElement, text: string, kind: "ok" | "err" | "warn"): void {
      const el = document.createElement("span");
      el.className = `badge ${kind}`;
      el.textContent = text;
      container.append(el);
    }

    async function loadStep(path: string, createRecovery = true, preserveProjectState = false): Promise<boolean> {
      const t0 = performance.now();
      if (!preserveProjectState) {
        currentProjectId = undefined;
        currentProjectName = undefined;
        currentProjectCreatedAt = undefined;
        setViewportState(undefined);
        // A fresh (non-project-preserving) load replaces the document being
        // worked on; its predecessor's sketch must not survive to be saved into
        // whatever is saved next.
        setCurrentSketch(null);
      }
      geometryBadges.replaceChildren();
      setBadge(geometryBadges, "Parsing…", "warn");
      saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
      isNativeProject = false;
      opTiming.textContent = "";
      try {
        const raw = await invoke<string>("load_step_file", { path });
        const shape = parseShapeResult(raw);
        lastShape = shape;
        lastSourcePath = path;
        setLoadedShape(shape);
        publishLoadedShape(shape);
        projectPathInput.value = defaultProjectPath(path);
        saveProjectBtn.disabled = false; saveAsProjectBtn.disabled = false;
        currentProjectId ??= crypto.randomUUID();
        currentProjectName ??= shape.source_file.replace(/\.(step|stp)$/i, "");
        currentProjectCreatedAt ??= new Date().toISOString();
        if (createRecovery) {
          const recoveryDocument = buildNativeRecoverySnapshot({
            projectId: currentProjectId,
            projectName: currentProjectName,
            sourcePath: path,
            sourceFile: shape.source_file,
            savedAt: new Date().toISOString(),
            volumeMm3: shape.volume_mm3,
            areaMm2: shape.area_mm2,
            faceCount: shape.face_count,
            edgeCount: shape.edge_count,
            isWatertight: shape.is_watertight,
          });
          try {
            await invoke("write_recovery_snapshot", { document: recoveryDocument });
          } catch (recoveryError) {
            log("recovery", `model loaded, but durable recovery could not be written: ${String(recoveryError)}`, "err");
          }
        }
        recoveryBanner.hidden = true;
        const ms = performance.now() - t0;
        renderShape(shape, ms);
        log("load_step", `${shape.source_file} — V=${fmt(shape.volume_mm3)} mm³, watertight=${shape.is_watertight}`, "ok", ms);
        opTiming.textContent = `Loaded in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: STEP load · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
        return true;
      } catch (e) {
        const ms = performance.now() - t0;
        const msg = projectErrorMessage(parseProjectOperationError(e));
        geometryBadges.replaceChildren();
        setBadge(geometryBadges, "Load failed — see Geometry tab", "err");
        geometryOutput.innerHTML = `<span class="j-null">${escapeHtml(msg)}</span>`;
        log("load_step", msg, "err", ms);
        opTiming.textContent = `Failed after ${ms.toFixed(0)} ms`;
        lastShape = null;
        lastSourcePath = null;
        currentProjectId = undefined;
        currentProjectName = undefined;
        currentProjectCreatedAt = undefined;
        setViewportState(undefined);
        setCurrentSketch(null);
        setLoadedShape(null);
        saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
        renderDfmEmpty();
        return false;
      }
    }

    // DATA-006/REVERSE-001 — mesh intake: STL/OBJ files render from their own
    // verified triangles (no B-rep). The report carries the kernel-verified
    // facts; the shape slot is populated so metrics and export behave.
    async function loadMesh(path: string): Promise<boolean> {
      const t0 = performance.now();
      geometryBadges.replaceChildren();
      setBadge(geometryBadges, "Parsing mesh…", "warn");
      try {
        const raw = await invoke<string>("interop_import_mesh_file", { path });
        const parsed = JSON.parse(raw) as { shape: unknown; mesh_intake: {
          triangle_count: number; vertex_count: number; volume_mm3: number;
          area_mm2: number; watertight: boolean; boundary_edge_count: number;
          non_manifold_edge_count: number; b_rep: boolean } };
        const shape = parseShapeResult(JSON.stringify(parsed.shape));
        lastShape = shape;
        lastSourcePath = path;
        setLoadedShape(shape);
        publishLoadedShape(shape);
        const intake = parsed.mesh_intake;
        const ms = performance.now() - t0;
        renderShape(shape, ms);
        const verdict = intake.watertight
          ? "watertight"
          : `NOT watertight (${intake.boundary_edge_count} boundary edges)`;
        log("import_mesh", `${shape.source_file} — V=${fmt(intake.volume_mm3)} mm³, ${intake.triangle_count} triangles, ${verdict}`, intake.watertight ? "ok" : "warn", ms);
        geometryOutput.innerHTML =
          `<span class="j-key">mesh intake</span> (not B-rep): ${intake.triangle_count} triangles · ` +
          `${intake.vertex_count} welded vertices · V=${fmt(intake.volume_mm3)} mm³ · ` +
          `A=${fmt(intake.area_mm2)} mm² · ${verdict}`;
        opTiming.textContent = `Mesh loaded in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: mesh intake · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
        return true;
      } catch (e) {
        const ms = performance.now() - t0;
        const msg = String(e);
        geometryBadges.replaceChildren();
        setBadge(geometryBadges, "Mesh load failed — see Geometry tab", "err");
        geometryOutput.innerHTML = `<span class="j-null">${escapeHtml(msg)}</span>`;
        log("import_mesh", msg, "err", ms);
        return false;
      }
    }

    // Load the compile-time-bundled sample solid through the real kernel. It is
    // a genuine STEP file parsed by the same isolated process as any user file;
    // it is NOT a saved project, so Save stays disabled and no recovery snapshot
    // is written (the sample lives at an internal temp path, not a user file).
    async function loadSample(): Promise<boolean> {
      const t0 = performance.now();
      currentProjectId = undefined;
      currentProjectName = undefined;
      currentProjectCreatedAt = undefined;
      setViewportState(undefined);
      setCurrentSketch(null); // the bundled sample is not this session's sketch
      geometryBadges.replaceChildren();
      setBadge(geometryBadges, "Loading bundled sample…", "warn");
      saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
      isNativeProject = false;
      opTiming.textContent = "";
      try {
        const raw = await invoke<string>("load_sample_model");
        const shape = parseShapeResult(raw);
        lastShape = shape;
        lastSourcePath = null;
        setLoadedShape(shape);
        publishLoadedShape(shape);
        pathInput.value = `bundled sample · ${shape.source_file}`;
        const ms = performance.now() - t0;
        renderShape(shape, ms);
        setBadge(geometryBadges, "Bundled sample — real OCCT geometry, not a saved project", "warn");
        log("load_sample", `${shape.source_file} — V=${fmt(shape.volume_mm3)} mm³, watertight=${shape.is_watertight}`, "ok", ms);
        opTiming.textContent = `Loaded in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: sample load · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
        return true;
      } catch (e) {
        const ms = performance.now() - t0;
        const msg = String(e);
        geometryBadges.replaceChildren();
        setBadge(geometryBadges, "Sample load failed — see Geometry tab", "err");
        geometryOutput.innerHTML = `<span class="j-null">${escapeHtml(msg)}</span>`;
        log("load_sample", msg, "err", ms);
        opTiming.textContent = `Failed after ${ms.toFixed(0)} ms`;
        lastShape = null;
        lastSourcePath = null;
        setLoadedShape(null);
        saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
        renderDfmEmpty();
        return false;
      }
    }

    // Real file upload: read the picked file's bytes in the WebView and parse
    // them through the same OCCT kernel as any STEP file (backend
    // `load_step_bytes`). Like the sample, an upload is not a saved project —
    // we hold only bytes at an internal temp path, not the user's source path,
    // so Save stays disabled and no recovery snapshot is written.
    async function loadUpload(file: File): Promise<boolean> {
      const check = validateStepUpload({ name: file.name, size: file.size });
      if (!check.ok) {
        geometryBadges.replaceChildren();
        setBadge(geometryBadges, "Upload rejected", "err");
        geometryOutput.innerHTML = `<span class="j-null">${escapeHtml(check.reason)}</span>`;
        log("upload", check.reason, "warn");
        return false;
      }
      const t0 = performance.now();
      currentProjectId = undefined;
      currentProjectName = undefined;
      currentProjectCreatedAt = undefined;
      setViewportState(undefined);
      setCurrentSketch(null); // an upload starts a fresh, unsaved document
      geometryBadges.replaceChildren();
      setBadge(geometryBadges, `Uploading ${file.name}…`, "warn");
      saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
      isNativeProject = false;
      opTiming.textContent = "";
      try {
        const buffer = await file.arrayBuffer();
        const contents = Array.from(new Uint8Array(buffer));
        const raw = await invoke<string>("load_step_bytes", { fileName: file.name, contents });
        const shape = parseShapeResult(raw);
        lastShape = shape;
        lastSourcePath = null;
        setLoadedShape(shape);
        publishLoadedShape(shape);
        pathInput.value = `uploaded · ${shape.source_file}`;
        const ms = performance.now() - t0;
        renderShape(shape, ms);
        setBadge(geometryBadges, "Uploaded file — real OCCT geometry, not a saved project", "warn");
        log("upload", `${shape.source_file} — V=${fmt(shape.volume_mm3)} mm³, watertight=${shape.is_watertight}`, "ok", ms);
        opTiming.textContent = `Loaded in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: file upload · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
        return true;
      } catch (e) {
        const ms = performance.now() - t0;
        const msg = String(e);
        geometryBadges.replaceChildren();
        setBadge(geometryBadges, "Upload failed — see Geometry tab", "err");
        geometryOutput.innerHTML = `<span class="j-null">${escapeHtml(msg)}</span>`;
        log("upload", msg, "err", ms);
        opTiming.textContent = `Failed after ${ms.toFixed(0)} ms`;
        lastShape = null;
        lastSourcePath = null;
        setLoadedShape(null);
        saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
        renderDfmEmpty();
        return false;
      }
    }

    async function saveProject(saveAsMode = false): Promise<void> {
      // D0: every terminal point reports to the VISIBLE save-status element —
      // a failed save must never silently disappear.
      const setSaveStatus = (text: string, level: "info" | "ok" | "warn" | "err" = "info"): void => {
        if (saveStatusEl) {
          saveStatusEl.textContent = text;
          saveStatusEl.dataset.level = level;
        }
      };
      if (!isTauri) {
        log("save_project", "desktop runtime required; browser preview cannot write project files", "warn");
        setSaveStatus("Save unavailable in browser preview", "warn");
        return;
      }
      setSaveStatus("Saving…", "info");
      log("save_project", `save invoked (mode=${saveAsMode ? "saveAs" : "current"})`, "info");

      // ── Native save decision ─────────────────────────────────────────────
      // D0: a native model may exist even when the workbench's local flag is
      // stale — e.g. features authored through the Modelling panel route set
      // the BACKEND session model without touching workbench view state. The
      // authoritative check is the backend's session model fingerprint.
      let hasNativeSession = isNativeProject;
      if (!hasNativeSession) {
        try {
          const fingerprint = await invoke<string | null>("get_session_model_fingerprint");
          hasNativeSession = Boolean(fingerprint);
        } catch {
          hasNativeSession = false; // preview mode / kernel unavailable
        }
      }

      // Save Project targets the CURRENT project path once one exists (the
      // professional Ctrl+S semantic); Save As always uses the path input so
      // the user can write a new file. With no current path, Save falls back
      // to the input (first save = naming moment).
      let projectPath = saveAsMode
        ? projectPathInput.value.trim()
        : (currentProjectPath ?? projectPathInput.value.trim());
      if (!projectPath && !saveAsMode && hasNativeSession) {
        // D0 professional first-save: a native project with no path yet saves
        // to the user's Documents/ZylForge folder under its display name —
        // Ctrl+S must not dead-end on an empty path field.
        try {
          const { documentDir } = await import("@tauri-apps/api/path");
          const dir = await documentDir();
          const slug =
            (currentProjectName ?? "Untitled Project")
              .replace(/[^a-zA-Z0-9-_ ]/g, "")
              .trim()
              .replace(/\s+/g, "-") || "Untitled-Project";
          projectPath = `${dir}${dir.endsWith("\\") || dir.endsWith("/") ? "" : "\\"}ZylForge\\${slug}.zylforge.json`;
          // The default folder may not exist yet (Documents is often
          // OneDrive-redirected) — create it explicitly for the DERIVED path
          // only; user-typed paths are never auto-created.
          await invoke("ensure_directory", { path: `${dir}${dir.endsWith("\\") || dir.endsWith("/") ? "" : "\\"}ZylForge` });
          projectPathInput.value = projectPath;
          log("save_project", `no path set — saving to the default project folder`, "info");
        } catch (pathError) {
          log("save_project", `could not resolve the default project folder: ${String(pathError)}`, "err");
          return;
        }
      }
      if (!projectPath) {
        log("save_project", "a project path is required", "warn");
        setSaveStatus("Save failed: a project path is required", "err");
        pushNotification("error", "Save failed", "A project path is required.");
        return;
      }

      let nativeModelJson: string | null = null;
      if (hasNativeSession) {
        nativeModelJson = await invoke<string>("submission_model_document");
      }

      if (nativeModelJson) {
        // ── Native ZylForge model save ──────────────────────────────────
        // Embed the authoritative v3 model definition in the project envelope.
        // No external STEP file is needed.
        const oldText = saveProjectBtn.textContent;
        saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
        saveProjectBtn.textContent = "Saving…";
        const t0 = performance.now();
        try {
          const document = buildNativeProjectDocument({
            nativeModelJson,
            projectId: currentProjectId,
            projectName: currentProjectName ?? "Untitled Native Project",
            savedAt: new Date().toISOString(),
            volumeMm3: lastShape?.volume_mm3 ?? 0,
            areaMm2: lastShape?.area_mm2 ?? 0,
            faceCount: lastShape?.face_count ?? 0,
            edgeCount: lastShape?.edge_count ?? 0,
            isWatertight: lastShape?.is_watertight ?? false,
            viewportState,
            sketch: currentSketch ?? undefined,
          });
          await invoke("save_project_file", { path: projectPath, document });
          const persisted = JSON.parse(document) as Record<string, unknown>;
          currentProjectId = typeof persisted.project_id === "string" ? persisted.project_id : currentProjectId;
          currentProjectName = typeof persisted.project_name === "string" ? persisted.project_name : currentProjectName;
          currentProjectCreatedAt = typeof persisted.created_at === "string" ? persisted.created_at : currentProjectCreatedAt;
          if (currentProjectId) await invoke("clear_recovery_snapshot", { projectId: currentProjectId });
          const ms = performance.now() - t0;
          log("save_project", `saved native project ${projectPath}`, "ok", ms);
          currentProjectPath = projectPath;
          setSaveStatus(`Saved ✓ ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`, "ok");
          const statusStore = useProjectStatusStore.getState();
          statusStore.setProjectName(currentProjectName ?? "Untitled Native Project");
          void statusStore.refresh();
          notifyEngineeringStateChanged();
          opTiming.textContent = `Native project saved in ${ms.toFixed(0)} ms`;
          lastOp.textContent = `Last operation: native project save · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
          setRecentRefreshToken((value) => value + 1);
        } catch (e) {
          const ms = performance.now() - t0;
          const msg = String(e);
          log("save_project", msg, "err", ms);
          setSaveStatus("Save failed: " + msg, "err");
          opTiming.textContent = "Project not saved — see Logs";
          activateTab("logs");
        } finally {
          saveProjectBtn.disabled = false; saveAsProjectBtn.disabled = false;
          saveProjectBtn.textContent = oldText;
        }
        return;
      }

      // ── Imported STEP project save (existing flow) ──────────────────────
      if (!lastShape || !lastSourcePath) {
        // OWNER-GATE FIX: this refusal used to be COMPLETELY invisible (a log
        // line only) — the exact silent failure behind the manual-gate "Save
        // As closed without a file" report when only the bundled sample is
        // loaded. It is now a visible notification.
        const reason = "Build or open a model first — a project saves the current model (and its sketch), and the bundled sample is not a project. Build one via Plan → Approve & build (here or in the Modelling Workspace), or open an existing project via File → Open.";
        log("save_project", reason, "warn");
        setSaveStatus("Save failed: " + reason, "err");
        pushNotification("error", "Save failed", reason);
        return;
      }

      const document = buildProjectDocument({
        sourcePath: lastSourcePath,
        sourceFile: lastShape.source_file,
        savedAt: new Date().toISOString(),
        volumeMm3: lastShape.volume_mm3,
        areaMm2: lastShape.area_mm2,
        faceCount: lastShape.face_count,
        edgeCount: lastShape.edge_count,
        isWatertight: lastShape.is_watertight,
        projectId: currentProjectId,
        projectName: currentProjectName,
        createdAt: currentProjectCreatedAt,
        viewportState,
        // G1-05: the sketch document travels with STEP projects too — the save
        // path must not silently drop it.
        sketch: currentSketch ?? undefined,
        // Phase 7: persist the real kernel-backed measurement + validation
        // records so the project carries durable engineering truth. The native
        // save layer stamps the authoritative source fingerprint onto them.
        measurements: buildMeasurementRecords(lastShape),
        validation: buildValidationRecords(lastShape),
      });

      const oldText = saveProjectBtn.textContent;
      saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
      saveProjectBtn.textContent = "Saving...";
      const t0 = performance.now();
      try {
        await invoke("save_project_file", { path: projectPath, document });
        const persisted = JSON.parse(document) as Record<string, unknown>;
        currentProjectId = typeof persisted.project_id === "string" ? persisted.project_id : currentProjectId;
        currentProjectName = typeof persisted.project_name === "string" ? persisted.project_name : currentProjectName;
        currentProjectCreatedAt = typeof persisted.created_at === "string" ? persisted.created_at : currentProjectCreatedAt;
        if (currentProjectId) await invoke("clear_recovery_snapshot", { projectId: currentProjectId });
        const ms = performance.now() - t0;
        log("save_project", `saved ${projectPath}`, "ok", ms);
        currentProjectPath = projectPath;
        {
          const statusStore = useProjectStatusStore.getState();
          statusStore.setProjectName(currentProjectName ?? null);
          void statusStore.refresh();
          notifyEngineeringStateChanged();
        }
        opTiming.textContent = `Project saved in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: project save · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
        setRecentRefreshToken((value) => value + 1);
      } catch (e) {
        const ms = performance.now() - t0;
        const msg = String(e);
        log("save_project", msg, "err", ms);
        setSaveStatus("Save failed: " + msg, "err");
        opTiming.textContent = "Project not saved — see Logs";
        activateTab("logs");
      } finally {
        saveProjectBtn.disabled = false; saveAsProjectBtn.disabled = false;
        saveProjectBtn.textContent = oldText;
      }
    }

    async function openProject(): Promise<void> {
      if (!isTauri) {
        log("open_project", "desktop runtime required; browser preview cannot read project files", "warn");
        return;
      }
      const projectPath = projectPathInput.value.trim();
      if (!projectPath) {
        log("open_project", "enter a .zylforge.json project path", "warn");
        return;
      }
      openProjectBtn.disabled = true;
      try {
        const raw = await invoke<string>("open_project_file", { path: projectPath });
        const result = parseProjectOpenResult(raw);
        projectPathInput.value = result.projectPath;
        const doc = result.projectDocument;
        const restoredViewportState = parseProjectViewportState({ viewport: doc?.viewport, selection: doc?.selection });
        // The stored sketch is re-validated here once and used by whichever open
        // path (native, STEP, or confirmation banner) proceeds below.
        const restoredSketch = parsePersistedSketch(doc?.sketch);
        const restoredProjectId = typeof doc?.project_id === "string" ? doc.project_id : undefined;
        const restoredProjectName = typeof doc?.project_name === "string" ? doc.project_name : undefined;
        const restoredProjectCreatedAt = typeof doc?.created_at === "string" ? doc.created_at : undefined;
        setRecentRefreshToken((value) => value + 1);

        if (result.nativeModel) {
          // ── Native ZylForge project open ─────────────────────────────
          // The project carries an embedded v3 model definition. Regenerate
          // real OCCT geometry through the kernel instead of loading a STEP file.
          const t0 = performance.now();
          geometryBadges.replaceChildren();
          // G1-03: a model-fingerprint mismatch is surfaced, not silently
          // tolerated — warn before regeneration. The model still opens so the
          // user is never locked out of their own file (native has no external
          // source to confirm-against, unlike the STEP flow's confirmation gate).
          if (result.sourceStatus === "mismatch") {
            changedProjectFile.textContent = result.projectPath;
            changedProjectBanner.querySelector<HTMLElement>("[data-project-warning]")!.textContent =
              "model fingerprint does not match its contents — the file may be tampered with or corrupted";
            changedProjectBanner.hidden = false;
            log(
              "open_project",
              "native model fingerprint mismatch — stored fingerprint disagrees with the recomputed content hash",
              "warn",
            );
          }
          setBadge(geometryBadges, "Regenerating native model…", "warn");
          saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
          opTiming.textContent = "";
          try {
            const nativeModelJson = JSON.stringify(result.nativeModel);
            const shapeRaw = await invoke<string>("regenerate_native_model", { nativeModel: nativeModelJson });
            const shape = parseShapeResult(shapeRaw);
            lastShape = shape;
            lastSourcePath = null;
            isNativeProject = true;
            setLoadedShape(shape);
            publishLoadedShape(shape);
            currentProjectId = restoredProjectId;
            currentProjectName = restoredProjectName;
            currentProjectCreatedAt = restoredProjectCreatedAt;
            setViewportState(restoredViewportState);
            // G1-05: restore the project's sketch document. The stored value was
            // re-validated above — raw JSON from disk is never trusted — and a
            // project without a sketch clears any leftover document, so a later
            // save cannot carry a stale sketch into this project.
            setCurrentSketch(restoredSketch ?? null);
            if (doc?.sketch && !restoredSketch) {
              log("open_project", "the project's sketch document is malformed and was not restored", "warn");
            }
            saveProjectBtn.disabled = false; saveAsProjectBtn.disabled = false;
            const ms = performance.now() - t0;
            renderShape(shape, ms);
            // D0: reopen restores the SAVED engineering state — the dirty
            // indicator must reflect that, and undo history resets with the
            // session (reset done backend-side at open).
            currentProjectPath = result.projectPath;
            {
              const statusStore = useProjectStatusStore.getState();
              statusStore.setProjectName(restoredProjectName ?? null);
              void statusStore.refresh();
              notifyEngineeringStateChanged();
            }
            setBadge(geometryBadges, "Native model regenerated — real OCCT geometry", "ok");
            log("open_project", `native model regenerated — V=${fmt(shape.volume_mm3)} mm³`, "ok", ms);
            opTiming.textContent = `Regenerated in ${ms.toFixed(0)} ms`;
            lastOp.textContent = `Last operation: native project open · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
          } catch (e) {
            const ms = performance.now() - t0;
            const msg = projectErrorMessage(parseProjectOperationError(e));
            geometryBadges.replaceChildren();
            setBadge(geometryBadges, "Native regeneration failed — see Logs", "err");
            geometryOutput.innerHTML = `<span class="j-null">${escapeHtml(msg)}</span>`;
            log("open_project", msg, "err", ms);
            opTiming.textContent = `Failed after ${ms.toFixed(0)} ms`;
            lastShape = null;
            lastSourcePath = null;
            isNativeProject = false;
            currentProjectId = undefined;
            currentProjectName = undefined;
            currentProjectCreatedAt = undefined;
            setViewportState(undefined);
            setCurrentSketch(null);
            setLoadedShape(null);
            saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;
            renderDfmEmpty();
          }
          return;
        }

        // ── Imported STEP project open (existing flow) ──────────────────
        isNativeProject = false;
        if (projectSourceNeedsConfirmation(result)) {
          pendingChangedSource = result.sourcePath;
          pendingChangedProjectPath = result.projectPath;
          pendingChangedViewportState = restoredViewportState;
          pendingChangedSketch = restoredSketch ?? null;
          pendingChangedProjectId = restoredProjectId;
          pendingChangedProjectName = restoredProjectName;
          pendingChangedProjectCreatedAt = restoredProjectCreatedAt;
          changedProjectFile.textContent = result.sourceFile ?? result.sourcePath;
          changedProjectBanner.querySelector<HTMLElement>("[data-project-warning]")!.textContent = result.sourceStatus === "changed"
            ? "changed since this project was saved"
            : "was saved by an older ZylForge build without an integrity fingerprint";
          changedProjectBanner.hidden = false;
          log("open_project", result.sourceStatus === "changed"
            ? "source STEP changed since the project was saved; confirmation required"
            : "project has no source fingerprint; confirmation required before reload", "warn");
          return;
        }
        currentProjectId = restoredProjectId;
        currentProjectName = restoredProjectName;
        currentProjectCreatedAt = restoredProjectCreatedAt;
        setViewportState(restoredViewportState);
        setCurrentSketch(restoredSketch ?? null);
        const loaded = await loadStep(result.sourcePath, false, true);
        if (loaded) {
          projectPathInput.value = result.projectPath;
          log("open_project", `verified ${result.sourceFile ?? result.sourcePath}`, "ok");
          restoreEngineeringRecords(doc, result.currentFingerprint ?? null);
        }
      } catch (e) {
        log("open_project", projectErrorMessage(parseProjectOperationError(e)), "err");
        activateTab("logs");
      } finally {
        openProjectBtn.disabled = !isTauri;
      }
    }

    /**
     * Phase 7: restore the persisted engineering records (measurements /
     * validation) against the CURRENT source fingerprint + reloaded entity ids
     * and log an honest VALID/STALE/UNRESOLVED summary. Restoration never
     * fabricates values — it only marks status from fingerprint/id presence.
     */
    function restoreEngineeringRecords(doc: Record<string, unknown> | undefined, currentFingerprint: string | null): void {
      if (!lastShape || !doc || !currentFingerprint) {
        // No reloaded shape, legacy document, or unscoped source → nothing to
        // restore; records (if any) are left unlabelled rather than guessed.
        return;
      }
      const entityIds = new Set([
        ...lastShape.faces.map((face) => String(face.id)),
        ...lastShape.edges.map((edge) => String(edge.id)),
      ]);
      const restored = restoreProjectRecords(
        parsePersistedWorkbenchState(doc),
        currentFingerprint,
        entityIds,
      );
      const total = restored.measurements.length + restored.validation.length;
      if (total === 0) return;
      const parts: string[] = [];
      if (restored.staleCount > 0) parts.push(`${restored.staleCount} STALE (source changed)`);
      if (restored.unresolvedCount > 0) parts.push(`${restored.unresolvedCount} UNRESOLVED (entity gone)`);
      const validCount = total - restored.staleCount - restored.unresolvedCount;
      if (validCount > 0) parts.push(`${validCount} VALID`);
      log("open_project", `restored ${total} engineering record(s): ${parts.join(", ")}`, restored.staleCount > 0 ? "warn" : "ok");
    }

    function onLoadChangedProjectClick() {
      const source = pendingChangedSource;
      const project = pendingChangedProjectPath;
      const restoredViewportState = pendingChangedViewportState;
      const restoredSketch = pendingChangedSketch;
      const restoredProjectId = pendingChangedProjectId;
      const restoredProjectName = pendingChangedProjectName;
      const restoredProjectCreatedAt = pendingChangedProjectCreatedAt;
      pendingChangedSource = null;
      pendingChangedProjectPath = null;
      pendingChangedViewportState = undefined;
      pendingChangedSketch = null;
      pendingChangedProjectId = undefined;
      pendingChangedProjectName = undefined;
      pendingChangedProjectCreatedAt = undefined;
      changedProjectBanner.hidden = true;
      if (source) {
        currentProjectId = restoredProjectId;
        currentProjectName = restoredProjectName;
        currentProjectCreatedAt = restoredProjectCreatedAt;
        setViewportState(restoredViewportState);
        setCurrentSketch(restoredSketch);
        void loadStep(source, false, true).then((loaded) => {
          if (loaded && project) projectPathInput.value = project;
        });
      }
    }
    function onDismissChangedProjectClick() {
      pendingChangedSource = null;
      pendingChangedProjectPath = null;
      pendingChangedViewportState = undefined;
      pendingChangedSketch = null;
      pendingChangedProjectId = undefined;
      pendingChangedProjectName = undefined;
      pendingChangedProjectCreatedAt = undefined;
      changedProjectBanner.hidden = true;
      log("open_project", "changed source left unopened", "info");
    }

    function renderShape(shape: ShapeResult, ms: number): void {
      geometryBadges.replaceChildren();
      if (shape.topology.closed_shell && shape.topology.edge_incidence_checked) {
        setBadge(geometryBadges, "Closed shell — every boundary edge has two incident faces", "ok");
      } else {
        setBadge(geometryBadges, "Open or non-manifold shell — engineering validation failed", "err");
      }
      setBadge(geometryBadges, `Orientation consistency: ${shape.topology.orientation_consistency.replaceAll("_", " ")}`, "warn");

      const [xmin, ymin, zmin, xmax, ymax, zmax] = shape.bounding_box_mm;
      const dx = xmax - xmin;
      const dy = ymax - ymin;
      const dz = zmax - zmin;

      $("#m-volume").textContent = fmt(shape.volume_mm3);
      $("#m-area").textContent = fmt(shape.area_mm2);
      $("#m-size").textContent = `${fmt(dx, 1)} × ${fmt(dy, 1)} × ${fmt(dz, 1)}`;
      $("#m-topology").textContent = `${shape.face_count} / ${shape.edge_count}`;

      const topologyLines: string[] = [];
      if (shape.edges.length > 0) {
        const lengths = shape.edges.map((e) => e.length_mm.toFixed(2)).join(", ");
        topologyLines.push(`Edges: ${shape.edges.length} · lengths (mm): ${lengths}`);
      }
      if (shape.faces.length > 0) {
        const boundaryCounts = shape.faces.map((f) => f.edge_ids.length).join(", ");
      topologyLines.push(`Faces: ${shape.faces.length} · boundary edges: ${boundaryCounts}`);
      }
      topologyLines.push(
        `Shell: ${shape.topology.closed_shell ? "closed" : "open/non-manifold"} · `
        + `boundary anomalies: ${shape.topology.boundary_edge_count} · `
        +
        `non-manifold edges: ${shape.topology.non_manifold_edge_count}`,
      );
      $("#topology-detail").textContent =
        topologyLines.length > 0 ? topologyLines.join("   ") : "Topology: none exposed";

      const [cx, cy, cz] = shape.center_mm;
      $("#geometry-detail").textContent =
        `Center (${fmt(cx)}, ${fmt(cy)}, ${fmt(cz)}) mm · BBox [${fmt(xmin)}, ${fmt(ymin)}, ${fmt(zmin)}] → [${fmt(xmax)}, ${fmt(ymax)}, ${fmt(zmax)}] mm · ${shape.source_file}`;

      const pretty = JSON.stringify(
        {
          source_file: shape.source_file,
          volume_mm3: shape.volume_mm3,
          area_mm2: shape.area_mm2,
          center_mm: shape.center_mm,
          size_mm: [dx, dy, dz],
          bounding_box_mm: shape.bounding_box_mm,
          is_watertight: shape.is_watertight,
          face_count: shape.face_count,
          edge_count: shape.edge_count,
          faces: shape.faces,
          edges: shape.edges,
          parser: "zylforge-step-parser (isolated process)",
          time_ms: Math.round(ms),
        },
        null,
        2,
      );
      geometryOutput.innerHTML = highlightJson(pretty);
      renderDfm(shape);
    }

    // ── DFM preview (Manufacturing tab) ──────────────────────────────────
    // Real, computed checks over the kernel-measured ShapeResult: minimum
    // feature dimension vs the default 6 mm tool, stock bounds vs machine
    // envelope presets, a thin-wall estimate from the shortest edge, and a
    // volume/cost estimate with the default material (6061-T6). Every value is
    // clearly labelled as a DFM estimate — engineering validation, not this
    // preview, is authoritative.
    const DEFAULT_TOOL_DIAMETER_MM = 6;
    const DEFAULT_MATERIAL_ID = "6061-t6";
    const COST_TIER_PER_KG: Record<string, number> = { low: 3, medium: 10, high: 30, premium: 60 };

    function renderDfm(shape: ShapeResult): void {
      const container = document.getElementById("dfm-checks");
      const summary = document.getElementById("dfm-summary");
      const note = document.getElementById("dfm-note");
      if (!container || !summary || !note) return;

      const [xmin, ymin, zmin, xmax, ymax, zmax] = shape.bounding_box_mm;
      const dx = xmax - xmin;
      const dy = ymax - ymin;
      const dz = zmax - zmin;

      const minEdgeLength =
        shape.edges.length > 0
          ? Math.min(...shape.edges.map((edge) => edge.length_mm))
          : Number.POSITIVE_INFINITY;

      const checks: { icon: string; label: string; value: string; cls: string }[] = [];

      // 1. Minimum feature dimension vs default tool diameter.
      const belowTool = minEdgeLength < DEFAULT_TOOL_DIAMETER_MM;
      checks.push({
        icon: belowTool ? "⚠" : "✓",
        label: `Minimum feature dimension vs ${DEFAULT_TOOL_DIAMETER_MM} mm default tool`,
        value:
          shape.edges.length === 0
            ? "no edge topology reported"
            : `${minEdgeLength.toFixed(2)} mm shortest edge — ${belowTool ? "finer than the default tool; small tools or EDM required" : "above the default tool diameter"}`,
        cls: belowTool ? "dfm-check-warn" : "dfm-check-pass",
      });

      // 2. Stock bounds vs machine envelope presets (benchtop mill first, then VMC).
      const benchtop = MACHINE_PROFILES.find((m) => m.id === "benchtop-mill");
      const vmc = MACHINE_PROFILES.find((m) => m.id === "vmc");
      const [ex, ey, ez] = benchtop?.workEnvelopeMm ?? [0, 0, 0];
      const fitsBenchtop = dx <= ex && dy <= ey && dz <= ez;
      const fitsVmc = vmc ? dx <= vmc.workEnvelopeMm[0] && dy <= vmc.workEnvelopeMm[1] && dz <= vmc.workEnvelopeMm[2] : true;
      checks.push({
        icon: fitsBenchtop ? "✓" : fitsVmc ? "⚠" : "✕",
        label: `Stock ${fmt(dx, 1)} × ${fmt(dy, 1)} × ${fmt(dz, 1)} mm vs machine envelope`,
        value: fitsBenchtop
          ? `fits the ${benchtop?.name ?? "Benchtop Mill"} envelope (${ex} × ${ey} × ${ez} mm)`
          : fitsVmc
            ? `exceeds the Benchtop Mill envelope — fits a ${vmc?.name ?? "VMC"} (${vmc?.workEnvelopeMm[0]} × ${vmc?.workEnvelopeMm[1]} × ${vmc?.workEnvelopeMm[2]} mm)`
            : `exceeds every configured machine envelope — check fixture strategy`,
        cls: fitsBenchtop ? "dfm-check-pass" : fitsVmc ? "dfm-check-warn" : "dfm-check-fail",
      });

      // 3. Thin-wall estimate from the shortest edge length.
      const thinWallLimit = 1.5;
      const thinWall = minEdgeLength < thinWallLimit;
      checks.push({
        icon: thinWall ? "⚠" : "✓",
        label: "Thin-wall estimate",
        value:
          shape.edges.length === 0
            ? "no edge topology reported"
            : `shortest edge ${minEdgeLength.toFixed(2)} mm — ${thinWall ? "below the 1.5 mm thin-wall heuristic; vibration risk in milling" : "above the 1.5 mm thin-wall heuristic"}`,
        cls: thinWall ? "dfm-check-warn" : "dfm-check-pass",
      });

      // 4. Volume / cost estimate with the default material (6061-T6).
      // massForVolume returns grams → ÷1000 for kg (grams-as-kg was a 1000× error).
      const material = materialById(DEFAULT_MATERIAL_ID);
      const volumeCm3 = shape.volume_mm3 / 1000;
      const massKg = material ? massForVolume(material, volumeCm3) / 1000 : null;
      const costPerKg = material ? COST_TIER_PER_KG[material.cost_tier] ?? 10 : null;
      const costEstimate = massKg !== null && costPerKg !== null ? massKg * costPerKg : null;
      const costValue =
        material && massKg !== null && costEstimate !== null
          ? `V=${fmt(shape.volume_mm3)} mm³ · m≈${massKg.toFixed(3)} kg · raw material ≈ $${costEstimate.toFixed(2)} at $${costPerKg}/kg (${material.cost_tier} tier)`
          : `volume ${fmt(shape.volume_mm3)} mm³ — material catalog unavailable`;
      checks.push({
        icon: "✓",
        label: `Volume / cost estimate (default material: ${material?.name ?? DEFAULT_MATERIAL_ID})`,
        value: costValue,
        cls: "dfm-check-pass",
      });

      summary.innerHTML = [
        `<div class="dfm-stat"><span class="dfm-stat-label">Bounds (mm)</span><span class="dfm-stat-value">${fmt(dx, 1)} × ${fmt(dy, 1)} × ${fmt(dz, 1)}</span></div>`,
        `<div class="dfm-stat"><span class="dfm-stat-label">Volume</span><span class="dfm-stat-value">${fmt(shape.volume_mm3)} mm³</span></div>`,
        `<div class="dfm-stat"><span class="dfm-stat-label">Shortest edge</span><span class="dfm-stat-value">${shape.edges.length > 0 ? `${minEdgeLength.toFixed(2)} mm` : "—"}</span></div>`,
        `<div class="dfm-stat"><span class="dfm-stat-label">Default tool</span><span class="dfm-stat-value">${DEFAULT_TOOL_DIAMETER_MM} mm</span></div>`,
      ].join("");

      container.replaceChildren();
      for (const check of checks) {
        const el = document.createElement("div");
        el.className = `dfm-check ${check.cls}`;
        el.innerHTML =
          `<span class="dfm-check-icon">${check.icon}</span>` +
          `<div class="dfm-check-body"><span class="dfm-check-label">${escapeHtml(check.label)}</span>` +
          `<span class="dfm-check-value">${escapeHtml(check.value)}</span></div>`;
        container.append(el);
      }

      note.textContent =
        "DFM estimates — computed locally from kernel-measured geometry. Engineering validation is authoritative, not this preview.";
    }

    function renderDfmEmpty(): void {
      const container = document.getElementById("dfm-checks");
      const summary = document.getElementById("dfm-summary");
      const note = document.getElementById("dfm-note");
      if (!container || !summary || !note) return;
      summary.replaceChildren();
      container.replaceChildren();
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.innerHTML = "<strong>No model loaded</strong><span>Load a STEP file to run real DFM checks on kernel-measured geometry.</span>";
      container.append(empty);
      note.textContent = "";
    }

    async function parseIntent(prompt: string): Promise<void> {
      const t0 = performance.now();
      intentBadges.replaceChildren();
      setBadge(intentBadges, "Parsing…", "warn");
      try {
        const raw = await invoke<string>("nl_to_intent", { prompt });
        const intent = JSON.parse(raw) as IntentResult;
        lastIntent = intent;
        const ms = performance.now() - t0;
        renderIntent(intent, ms);
        const providerLabel = intent.metadata?.is_template
          ? "offline template"
          : intent.metadata?.derived_from_model
            ? `model${intent.metadata.generator ? ` (${intent.metadata.generator})` : ""}`
            : "provider response";
        log("nl_to_intent", `${providerLabel} — "${prompt.slice(0, 60)}"`, intent.metadata?.is_template ? "warn" : "ok", ms);
        opTiming.textContent = `Parsed in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: intent parse · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
      } catch (e) {
        const ms = performance.now() - t0;
        const msg = String(e);
        intentBadges.replaceChildren();
        setBadge(intentBadges, "Parse failed — see Intent tab", "err");
        intentOutput.innerHTML = `<span class="j-null">${escapeHtml(msg)}</span>`;
        log("nl_to_intent", msg, "err", ms);
      }
    }

    function renderIntent(intent: IntentResult, ms: number): void {
      intentBadges.replaceChildren();
      for (const c of intent.constraints) {
        if (c.type === "manufacturing") {
          setBadge(intentBadges, `Manufacturing constraint — ${c.validated ? "validated" : "not validated"}`, c.validated ? "ok" : "warn");
        } else if (c.type === "material") {
          setBadge(intentBadges, `Material constraint — ${c.validated ? "validated" : "not validated"}`, c.validated ? "ok" : "warn");
        } else {
          setBadge(intentBadges, `${c.type}: ${c.expression}`, "warn");
        }
      }
      const isTemplate = intent.metadata?.is_template === true;
      const isModelDerived = intent.metadata?.derived_from_model === true;
      setBadge(
        intentBadges,
        isTemplate ? "Offline template — not a language model" : isModelDerived ? "Model-derived intent — kernel validation still required" : "Provider response — provenance unavailable",
        isTemplate ? "warn" : isModelDerived ? "ok" : "warn",
      );

      const conf = intent.metadata?.confidence;
      if (typeof conf === "number" && Number.isFinite(conf)) {
        const pct = Math.round(conf * 100);
        confidenceFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
        confidenceValue.textContent = `${pct}%`;
        meter.setAttribute("aria-valuenow", String(pct));
        meter.setAttribute("aria-valuetext", `${pct} percent (provider-reported value)`);
        confidenceNote.textContent = isTemplate
          ? "The offline template does not provide calibrated confidence."
          : "Confidence is shown only when the provider reports it; it is not a kernel validation result.";
      } else {
        confidenceFill.style.width = "0%";
        confidenceValue.textContent = "—";
        meter.setAttribute("aria-valuenow", "0");
        confidenceNote.textContent = "No confidence signal in output.";
      }

      const pretty = JSON.stringify(
        {
          ...intent,
          note: isTemplate
            ? "Deterministic offline template; not derived from a language model. Kernel validation remains authoritative."
            : isModelDerived
              ? "Model-derived proposal. Kernel validation remains authoritative."
              : "Provider response with no explicit provenance flag. Kernel validation remains authoritative.",
          time_ms: Math.round(ms),
        },
        null,
        2,
      );
      intentOutput.innerHTML = highlightJson(pretty);
    }

    // ── Real kernel geometry creation (Group 3 §14–§19) ──────────────────
    // AI PROPOSES (the request text) → KERNEL DETERMINES (a deterministic,
    // parameterized plan) → USER APPROVES (an explicit click on a plan they can
    // see) → KERNEL EXECUTES (real OCCT) → real viewport/selection/inspector →
    // STEP export to a real file. No geometry is ever built without an approval
    // taken from a shown plan (the reducer enforces this), and every number
    // shown is measured by the kernel, not by this component.
    let opState: OperationState = initialOperationState;

    function dispatchOp(action: OperationAction): void {
      opState = operationReducer(opState, action);
      renderOpState();
    }

    function renderOpState(): void {
      const busy = isOperationBusy(opState);
      const plan = currentPlan(opState);
      const awaiting = planAwaitingApproval(opState);
      const exportable = exportableOperation(opState);

      planOpBtn.disabled = busy || !isTauri;
      planOpBtn.textContent = opState.status === "planning" ? "Planning…" : "Plan operation";
      createPrompt.disabled = busy || !isTauri;

      // The plan/approval area appears whenever a concrete plan exists (planned
      // → building → built → buildFailed). Its text comes straight from the
      // kernel plan; this component never authors a summary or provenance.
      opPlan.hidden = plan === null;
      if (plan) {
        opSummary.textContent = plan.summary;
        opProvenance.textContent = plan.provenance;
      }
      // Approve is live only while a shown plan is awaiting approval.
      approveOpBtn.disabled = awaiting === null;
      approveOpBtn.textContent = opState.status === "building" ? "Building…" : "Approve & build";
      // Discard clears a plan or failure when nothing is in flight.
      discardOpBtn.disabled = busy || opState.status === "idle" || opState.status === "planning";

      // Export writes a real STEP or IGES file; offer both once a concrete plan exists.
      opExport.hidden = exportable === null;
      exportOpBtn.disabled = busy || exportable === null;
      exportIgesBtn.disabled = busy || exportable === null;
      if (exportable && !exportPathInput.value.trim()) {
        exportPathInput.value = operationStepFilename(exportable.operation);
      }
    }

    async function planOperation(): Promise<void> {
      if (!isTauri || isOperationBusy(opState)) return;
      const prompt = createPrompt.value.trim();
      if (!prompt) {
        // The grey text in the input is a PLACEHOLDER, not a value — make the
        // guidance impossible to miss (owner clicked 'Plan operation' with an
        // empty field and concluded nothing happens, 2026-10-27).
        opStatus.className = "note op-status-alert";
        opStatus.setAttribute("role", "alert");
        opStatus.textContent =
          'Type a request first — the grey text is an example, not a value. E.g. "create a 100 x 50 x 20 mm box" or "cylinder radius 10 height 30". Planning is deterministic in the kernel — no AI provider needed.';
        opStatus.scrollIntoView({ block: "nearest" });
        return;
      }
      dispatchOp({ type: "planRequested" });
      opStatus.className = "note";
      opStatus.removeAttribute("role");
      opStatus.textContent = "Planning deterministically in the kernel…";
      const t0 = performance.now();
      try {
        const raw = await invoke<string>("plan_geometry_operation", { prompt });
        const plan = parseOperationPlan(raw);
        dispatchOp({ type: "planSucceeded", plan });
        const ms = performance.now() - t0;
        opStatus.textContent =
          "Plan ready — review the operation and its provenance, then approve to build.";
        log("plan_geometry", plan.summary, "ok", ms);
        opTiming.textContent = `Planned in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: geometry plan · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
      } catch (e) {
        const ms = performance.now() - t0;
        const msg = String(e);
        dispatchOp({ type: "planFailed", error: msg });
        opStatus.className = "note op-status-alert";
        opStatus.setAttribute("role", "alert");
        opStatus.scrollIntoView({ block: "nearest" });
        opStatus.textContent = `No plan produced: ${msg} — the kernel planner is deterministic: name a primitive and its dimensions (e.g. "cylinder radius 10 height 30").`;
        log("plan_geometry", msg, "warn", ms);
      }
    }

    function approveOperation(): void {
      // THE approval gate. The reducer advances planned→building only, and the
      // operation released to the kernel is exactly the approved plan's
      // operation — nothing is re-derived here.
      const plan = planAwaitingApproval(opState);
      if (plan === null) return;
      dispatchOp({ type: "approved" });
      void buildApproved(plan);
    }

    async function buildApproved(plan: OperationPlan): Promise<void> {
      const t0 = performance.now();
      opStatus.textContent = "Awaiting native approval of this exact plan…";
      try {
        // STAGE B — the human decision, executed natively. Planning issued no
        // token; only the native ledger can confirm this pending plan and mint
        // the execution authorization bound to it.
        const approvedRaw = await invoke<string>("approve_operation_plan", {
          planId: plan.plan_id,
        });
        const approved = parseOperationPlan(approvedRaw);
        if (!approved.approval_token) {
          throw new Error("native approval returned no execution authorization");
        }
        // Keep the state machine's plan in sync with the authorized one so a
        // later STEP export presents the token the ledger actually issued.
        dispatchOp({ type: "authorized", plan: approved });

        opStatus.textContent = "Building real geometry in the kernel…";
        geometryBadges.replaceChildren();
        setBadge(geometryBadges, "Building…", "warn");
        const raw = await invoke<string>("execute_geometry_operation", {
          approved: {
            plan_id: approved.plan_id,
            request: approved.request,
            operation: approved.operation,
            approval_token: approved.approval_token,
          },
        });
        const shape = parseShapeResult(raw);
        lastShape = shape;
        lastSourcePath = null; // created geometry, not a saved-project source file
        isNativeProject = true; // kernel-created geometry is a native model
        setLoadedShape(shape);
        publishLoadedShape(shape);
        pathInput.value = `kernel-created · ${shape.source_file}`;
        saveProjectBtn.disabled = false; saveAsProjectBtn.disabled = false; // native projects can always be saved
        // OWNER-GATE FIX (2026-10-07): record the built primitive into the
        // SESSION MODEL (the same authoring the Modelling panel performs).
        // Without this, an AI-panel build lived only in the geometry document
        // and the viewport: session_model stayed EMPTY, so get_session_model_
        // fingerprint returned None and File→Save As (correctly) refused —
        // the built box was real geometry but never a SAVEABLE project, and
        // navigating away lost it entirely (the workbench remount fell back
        // to the bundled sample). The feature enters the session model with
        // honest provenance: the assistant proposed the parameters.
        try {
          const featureId = `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
          await invoke<string>("author_model_feature", {
            request: {
              feature_id: featureId,
              operation: approved.operation,
              ai_proposed: true,
              student_modified: false,
            },
          });
          log("execute_geometry", `primitive recorded as session feature ${featureId}`, "ok");
        } catch (recordError) {
          // The geometry exists but the saveable session record failed. Say it
          // loudly — the project will refuse to save until this is resolved.
          pushNotification(
            "error",
            "Feature recording failed",
            `The geometry was built, but recording it into the saveable project failed: ${String(recordError)}`,
          );
          log("execute_geometry", `session authoring failed: ${String(recordError)}`, "err");
        }
        // D0: an approved build is an engineering mutation — refresh the undo
        // stacks and the project dirty indicator.
        {
          const statusStore = useProjectStatusStore.getState();
          if (!statusStore.projectName) statusStore.setProjectName("Untitled Project");
          void statusStore.refresh();
          notifyEngineeringStateChanged();
        }
        const ms = performance.now() - t0;
        renderShape(shape, ms);
        setBadge(geometryBadges, "Created by kernel — real OCCT geometry, not a saved project", "warn");
        dispatchOp({ type: "buildSucceeded" });
        opStatus.textContent = `Built — V=${fmt(shape.volume_mm3)} mm³, ${shape.face_count} faces / ${shape.edge_count} edges (measured by OCCT). Export a STEP file below.`;
        log("execute_geometry", `${shape.source_file} — V=${fmt(shape.volume_mm3)} mm³, ${shape.face_count} faces`, "ok", ms);
        opTiming.textContent = `Built in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: geometry build · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
      } catch (e) {
        const ms = performance.now() - t0;
        const msg = String(e);
        dispatchOp({ type: "buildFailed", error: msg });
        geometryBadges.replaceChildren();
        setBadge(geometryBadges, "Build failed — see Logs", "err");
        opStatus.textContent = `Build failed: ${msg}`;
        log("execute_geometry", msg, "err", ms);
        activateTab("logs");
        renderDfmEmpty();
      }
    }

    async function exportOperation(): Promise<void> {
      const plan = exportableOperation(opState);
      if (!plan || isOperationBusy(opState)) return;
      const path = exportPathInput.value.trim();
      if (!path) {
        opStatus.textContent = "Enter a destination path ending in .step or .stp to export.";
        return;
      }
      const old = exportOpBtn.textContent;
      exportOpBtn.disabled = true;
      exportOpBtn.textContent = "Exporting…";
      const t0 = performance.now();
      try {
        // The backend writes a real file to disk and returns a byte/path
        // confirmation — no browser Blob download that a WebView could drop.
        const confirmation = await invoke<string>("export_geometry_operation", {
          approved: {
            plan_id: plan.plan_id,
            request: plan.request,
            operation: plan.operation,
            approval_token: plan.approval_token,
          },
          path,
        });
        const ms = performance.now() - t0;
        opStatus.textContent = confirmation;
        log("export_geometry", confirmation, "ok", ms);
        opTiming.textContent = `Exported in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: STEP export · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
      } catch (e) {
        const ms = performance.now() - t0;
        const msg = String(e);
        opStatus.textContent = `Export failed: ${msg}`;
        log("export_geometry", msg, "err", ms);
        activateTab("logs");
      } finally {
        exportOpBtn.textContent = old;
        exportOpBtn.disabled = isOperationBusy(opState) || exportableOperation(opState) === null;
        exportIgesBtn.disabled = isOperationBusy(opState) || exportableOperation(opState) === null;
      }
    }

    function discardOperation(): void {
      dispatchOp({ type: "reset" });
      opStatus.textContent = "";
      // The request text is left in place so the user can tweak and re-plan.
    }

    function onPlanOpClick() {
      void planOperation();
    }
    function onApproveOpClick() {
      approveOperation();
    }
    function onDiscardOpClick() {
      discardOperation();
    }
    function onExportOpClick() {
      void exportOperation();
    }

    // Export the active body as IGES (B-Rep topology, not a mesh). Reuses the
    // same destination path input; the backend derives the shape from the body's
    // STEP payload and writes a .igs/.iges file. See interop_export_iges_file.
    async function exportIgesOperation(): Promise<void> {
      if (isOperationBusy(opState)) return;
      const path = exportPathInput.value.trim();
      if (!path) {
        opStatus.textContent = "Enter a destination path ending in .igs or .iges to export IGES.";
        return;
      }
      const old = exportIgesBtn.textContent;
      exportIgesBtn.disabled = true;
      exportIgesBtn.textContent = "Exporting…";
      const t0 = performance.now();
      try {
        const confirmation = await invoke<string>("interop_export_iges_file", { path });
        const ms = performance.now() - t0;
        opStatus.textContent = confirmation;
        log("export_iges", confirmation, "ok", ms);
        opTiming.textContent = `Exported in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: IGES export · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
      } catch (e) {
        const ms = performance.now() - t0;
        const msg = String(e);
        opStatus.textContent = `IGES export failed: ${msg}`;
        log("export_iges", msg, "err", ms);
        activateTab("logs");
      } finally {
        exportIgesBtn.textContent = old;
        exportIgesBtn.disabled = false;
      }
    }

    function onExportIgesClick() {
      void exportIgesOperation();
    }
    function onCreateKeydown(e: KeyboardEvent) {
      if (e.key === "Enter") {
        e.preventDefault();
        void planOperation();
      }
    }
    function onExportKeydown(e: KeyboardEvent) {
      if (e.key === "Enter") {
        e.preventDefault();
        void exportOperation();
      }
    }

    renderOpState();
    renderDfmEmpty();

    // Tabs
    const tabButtons = Array.from(document.querySelectorAll<HTMLButtonElement>(".tab"));

    function activateTab(name: string): void {
      for (const btn of tabButtons) {
        const active = btn.dataset.tab === name;
        btn.setAttribute("aria-selected", String(active));
        btn.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(`tab-${btn.dataset.tab}`);
        if (panel) panel.hidden = !active;
      }
    }

    function onLoadClick() {
      const p = pathInput.value.trim();
      if (p) void loadStep(p);
    }
    function onMeshLoadClick() {
      const p = pathInput.value.trim();
      if (!p) return;
      if (!/\.(stl|obj)$/i.test(p)) {
        geometryBadges.replaceChildren();
        setBadge(geometryBadges, "Mesh intake reads .stl and .obj files", "warn");
        return;
      }
      void loadMesh(p);
    }
    function onLoadSampleClick() {
      void loadSample();
    }
    function onUploadClick() {
      fileInput.click();
    }
    function onFileChange() {
      const file = fileInput.files?.[0];
      // Reset so re-picking the same file fires "change" again.
      fileInput.value = "";
      if (file) void loadUpload(file);
    }
    // Voice/live are gated on real capability (see applyCapabilities). These
    // handlers only run when a control is genuinely enabled; when a modality is
    // unavailable the button is disabled and cannot be clicked, so there is no
    // fake action behind either control.
    function onVoiceClick() {
      log("voice", "voice capture is not available in this build (no speech-to-text provider)", "warn");
    }
    function onLiveClick() {
      log("live", "realtime voice sessions are not available in this build (no streaming provider)", "warn");
    }
    function onPathKeydown(e: KeyboardEvent) {
      if (e.key === "Enter") {
        const p = pathInput.value.trim();
        if (p) void loadStep(p);
      }
    }
    function onParseClick() {
      void parseIntent($<HTMLTextAreaElement>("#nl-prompt").value);
    }
    function onSaveProjectClick() {
      void saveProject(false);
    }
    function onSaveAsProjectClick() {
      void saveProject(true);
    }
    function onOpenProjectClick() {
      void openProject();
    }
    async function onNewProjectRequest(): Promise<void> {
      if (!isTauri) {
        log(
          "new_project",
          "desktop runtime required to reset the engineering session",
          "warn",
        );
        return;
      }

      setNewProjectRequested(true);

      try {
        await invoke("reset_engineering_session");

        // Project identity and source state.
        lastShape = null;
        lastSourcePath = null;
        isNativeProject = false;
        currentProjectId = undefined;
        currentProjectName = undefined;
        currentProjectCreatedAt = undefined;
        currentProjectPath = null;
        lastIntent = null;
        {
          const statusStore = useProjectStatusStore.getState();
          statusStore.setProjectName("Untitled Project");
          void statusStore.refresh();
          notifyEngineeringStateChanged();
        }

        // Deferred project-change state belongs to the previous session.
        pendingChangedSource = null;
        pendingChangedProjectPath = null;
        pendingChangedViewportState = undefined;
        pendingChangedSketch = null;
        pendingChangedProjectId = undefined;
        pendingChangedProjectName = undefined;
        pendingChangedProjectCreatedAt = undefined;

        // Starting a new project dismisses recovery UI but does not delete the
        // recovery snapshot. Explicit discard remains a separate user action.
        pendingRecovery = null;
        recoveryBanner.hidden = true;
        changedProjectBanner.hidden = true;

        // Clear project/source controls.
        pathInput.value = "";
        projectPathInput.value = "";
        saveProjectBtn.disabled = true; saveAsProjectBtn.disabled = true;

        // Clear renderer and shared geometry state.
        viewportRef.current?.clearSelection();
        setViewportState(undefined);
        setCurrentSketch(null);
        setLoadedShape(null);
        publishLoadedShape(null);

        // Clear modelling-operation state from the previous project.
        opState = initialOperationState;
        renderOpState();

        // Clear geometry-derived engineering presentation.
        geometryBadges.replaceChildren();
        geometryOutput.replaceChildren();
        renderDfmEmpty();

        opTiming.textContent = "";
        lastOp.textContent = "Last operation: new project";

        log(
          "new_project",
          "created clean unsaved engineering session",
          "ok",
        );
      } catch (error) {
        log(
          "new_project",
          `could not reset engineering session: ${String(error)}`,
          "err",
        );
      }
    }
    function onRecoverClick() {
      const snapshot = pendingRecovery;
      if (!snapshot) return;
      currentProjectId = snapshot.projectId;
      currentProjectName = snapshot.projectName;
      currentProjectCreatedAt = snapshot.savedAt;
      void loadStep(snapshot.sourcePath, false, true).then((loaded) => {
        if (loaded) {
          recoveryBanner.hidden = true;
          log("recovery", `recovered unsaved work from ${new Date(snapshot.savedAt).toLocaleTimeString()}`, "warn");
        }
      });
    }
    function onDismissRecoveryClick() {
      const snapshot = pendingRecovery;
      if (!snapshot) return;
      void invoke("discard_recovery_snapshot", { projectId: snapshot.projectId })
        .then(() => { pendingRecovery = null; recoveryBanner.hidden = true; log("recovery", "recovery snapshot discarded", "info"); })
        .catch((error) => log("recovery", `discard failed: ${String(error)}`, "err"));
    }
    function onDiscardCorruptRecoveryClick() {
      void invoke("discard_corrupt_recovery_snapshots")
        .then(() => { corruptRecoveryBanner.hidden = true; log("recovery", "corrupt recovery data discarded", "info"); })
        .catch((error) => log("recovery", `could not discard corrupt recovery data: ${String(error)}`, "err"));
    }
    async function onCopyClick() {
      const lines: string[] = ["ZylForge Engineering OS — report", "=".repeat(40), ""];
      if (lastShape) {
        const s = lastShape;
        const [xmin, ymin, zmin, xmax, ymax, zmax] = s.bounding_box_mm;
        lines.push(
          "Geometry (OCCT 8.0.0, isolated-process parse)",
          `  File:       ${s.source_file}`,
          `  Volume:     ${fmt(s.volume_mm3)} mm³`,
          `  Area:       ${fmt(s.area_mm2)} mm²`,
          `  Size:       ${fmt(xmax - xmin, 1)} × ${fmt(ymax - ymin, 1)} × ${fmt(zmax - zmin, 1)} mm`,
          `  Watertight: ${s.is_watertight}`,
          `  Topology:   ${s.face_count} faces, ${s.edge_count} edges`,
          "",
        );
      }
      if (lastIntent) {
        const provenance = lastIntent.metadata?.is_template
          ? "offline template"
          : lastIntent.metadata?.derived_from_model
            ? `model${lastIntent.metadata.generator ? ` (${lastIntent.metadata.generator})` : ""}`
            : "provider response";
        lines.push(
          `AI intent (${provenance}; kernel validation remains authoritative)`,
          `  Name:   ${lastIntent.name}`,
          ...lastIntent.constraints.map((c) => `  [${c.type}] ${c.expression} (validated: ${c.validated})`),
          "",
        );
      }
      lines.push("Generated offline by ZylForge Engineering OS (Phase 1).");
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        const old = copyBtn.textContent;
        copyBtn.textContent = "Copied";
        setTimeout(() => (copyBtn.textContent = old), 1600);
        log("clipboard", "report copied", "ok");
      } catch (e) {
        log("clipboard", `copy failed: ${String(e)}`, "err");
      }
    }

    for (const btn of tabButtons) {
      btn.addEventListener("click", () => activateTab(btn.dataset.tab!));
      btn.addEventListener("keydown", (e) => {
        let idx = tabButtons.indexOf(btn);
        if (e.key === "ArrowRight") idx = (idx + 1) % tabButtons.length;
        else if (e.key === "ArrowLeft") idx = (idx - 1 + tabButtons.length) % tabButtons.length;
        else if (e.key === "Home") idx = 0;
        else if (e.key === "End") idx = tabButtons.length - 1;
        else return;
        e.preventDefault();
        tabButtons[idx].focus();
        activateTab(tabButtons[idx].dataset.tab!);
      });
    }

    loadBtn.addEventListener("click", onLoadClick);
    meshLoadBtn.addEventListener("click", onMeshLoadClick);
    sampleBtn.addEventListener("click", onLoadSampleClick);
    uploadBtn.addEventListener("click", onUploadClick);
    fileInput.addEventListener("change", onFileChange);
    saveAsProjectBtn.addEventListener("click", onSaveAsProjectClick);
    // D0: this mounted surface IS the authoritative save implementation —
    // File→Save, Ctrl+S and the Save button all resolve through
    // saveCurrentProject() in domain/projectSave.ts. Save As asks for a
    // destination through the native dialog, then transfers the active save
    // target on success (subsequent Save writes to the NEW file).
    registerProjectSaveHandler(async (mode) => {
      if (mode === "saveAs") {
        // OWNER-GATE FIX (2026-10-06): gate BEFORE the dialog. When no native
        // model session exists (e.g. right after a restart, where only the
        // bundled sample auto-loads), the old flow opened the dialog, let the
        // user choose a destination, closed it, and THEN refused invisibly —
        // the refusal went to a status element inside the COLLAPSED panel, so
        // the user believed the save succeeded while no file was written.
        // The gate verdict is now a visible notification BEFORE any dialog.
        if (isTauri) {
          let hasSession = isNativeProject;
          try {
            const fingerprint = await invoke<string | null>("get_session_model_fingerprint");
            hasSession = hasSession || Boolean(fingerprint);
          } catch {
            hasSession = false;
          }
          if (!hasSession) {
            const reason =
              "Build or open a model first — a project saves the current model (and its sketch), and the bundled sample is not a project. Build one via Plan → Approve & build (here or in the Modelling Workspace), or open an existing project via File → Open.";
            pushNotification("error", "Save As unavailable", reason);
            log("save_as", `gate refused: ${reason}`, "warn");
            return;
          }
        }
        // D0 root-cause instrumentation: the dialog-plugin failure must be
        // observable (Logs + notification), never silent.
        log("save_as", "dialog save invocation starting", "info");
        const dialog = isTauriRuntime() ? nativeProjectFileDialogService : unavailableProjectFileDialogService;
        const result = await dialog.saveProjectAs();
        log("save_as", `dialog save resolved: status=${result.status}${"message" in result ? ` reason=${result.message}` : ""}`, result.status === "SELECTED" ? "ok" : "warn");
        if (result.status !== "SELECTED") {
          const reason = "message" in result ? result.message : "Save As cancelled";
          pushNotification("error", "Save As failed", reason);
          log("save_as", reason, "warn");
          return;
        }
        log("save_as", `dialog selected ${result.path}`, "ok");
        projectPathInput.value = result.path;
      }
      await saveProject(mode === "saveAs");
    });
    voiceBtn.addEventListener("click", onVoiceClick);
    liveBtn.addEventListener("click", onLiveClick);
    planOpBtn.addEventListener("click", onPlanOpClick);
    approveOpBtn.addEventListener("click", onApproveOpClick);
    discardOpBtn.addEventListener("click", onDiscardOpClick);
    exportOpBtn.addEventListener("click", onExportOpClick);
    exportIgesBtn.addEventListener("click", onExportIgesClick);
    createPrompt.addEventListener("keydown", onCreateKeydown);
    exportPathInput.addEventListener("keydown", onExportKeydown);
    pathInput.addEventListener("keydown", onPathKeydown);
    parseBtn.addEventListener("click", onParseClick);
    saveProjectBtn.addEventListener("click", onSaveProjectClick);
    openProjectBtn.addEventListener("click", onOpenProjectClick);
    window.addEventListener("zylforge:new-project", onNewProjectRequest);
    copyBtn.addEventListener("click", onCopyClick);
    recoverBtn.addEventListener("click", onRecoverClick);
    dismissRecoveryBtn.addEventListener("click", onDismissRecoveryClick);
    discardCorruptRecoveryBtn.addEventListener("click", onDiscardCorruptRecoveryClick);
    loadChangedProjectBtn.addEventListener("click", onLoadChangedProjectClick);
    dismissChangedProjectBtn.addEventListener("click", onDismissChangedProjectClick);

    let unlistenDrag: (() => void) | null = null;
    if (isTauri) {
      void getCurrentWebview()
        .onDragDropEvent((event) => {
          if (event.payload.type === "over" || event.payload.type === "enter") {
            dropZone.classList.add("dragging");
          } else if (event.payload.type === "leave" || event.payload.type === "drop") {
            dropZone.classList.remove("dragging");
          }
          if (event.payload.type === "drop") {
            const project = event.payload.paths.find((p) => /\.zylforge\.json$/i.test(p));
            const step = event.payload.paths.find((p) => /\.(step|stp)$/i.test(p));
            if (project) {
              projectPathInput.value = project;
              void openProject();
            } else if (step) {
              pathInput.value = step;
              void loadStep(step);
            } else {
              log("drop", "no .zylforge.json, .step, or .stp file in drop", "warn");
            }
          }
        })
        .then((unlisten) => {
          unlistenDrag = unlisten;
          log("dragdrop", "native drag-and-drop listener registered", "info");
        });
    }

    // Gate voice/live on REAL runtime capability. `ai_capabilities` reports the
    // live provider registry plus honest speech-to-text / realtime flags; voice
    // additionally needs a working microphone API. Controls are enabled only
    // when genuinely usable, and disabled ones carry the truthful reason.
    async function applyCapabilities(): Promise<void> {
      try {
        const raw = await invoke<string>("ai_capabilities");
        const caps = parseAiCapabilities(raw);
        const micSupported =
          typeof navigator !== "undefined" &&
          !!navigator.mediaDevices &&
          typeof navigator.mediaDevices.getUserMedia === "function";
        // StepViewer has no provider-STT wiring, so its Voice stays honestly
        // disabled until the common voice service is wired here (Phase 2).
        const voice = voiceControlState(caps, {
          mediaRecorder: micSupported,
          webSpeech: isSpeechRecognitionAvailable(),
          providerStt: false,
        });
        const live = liveControlState(caps);
        voiceBtn.disabled = !voice.enabled;
        voiceBtn.title = voice.reason;
        liveBtn.disabled = !live.enabled;
        liveBtn.title = live.reason;
        modalityNote.textContent =
          `Text intent: ${textIntentSummary(caps)} · ` +
          `Voice: ${voice.enabled ? "ready" : "unavailable"} · ` +
          `Live: ${live.enabled ? "ready" : "unavailable"}`;
        log("ai_capabilities", `voice=${voice.enabled} live=${live.enabled} — ${textIntentSummary(caps)}`, "info");
      } catch (e) {
        voiceBtn.disabled = true;
        liveBtn.disabled = true;
        modalityNote.textContent = "Could not read AI input capabilities from the kernel.";
        log("ai_capabilities", `failed: ${String(e)}`, "err");
      }
    }

    if (isTauri) {
      void invoke<string>("get_kernel_status")
        .then((status) => {
          kernelVersion.textContent = `Kernel: ${status}`;
          setKernelBadge(true, "Kernel connected");
          log("init", `kernel ready — ${status}`, "ok");
        })
        .catch((e) => {
          kernelVersion.textContent = "Kernel: init failed";
          setKernelBadge(false, "Kernel unavailable");
          log("init", `kernel status failed: ${String(e)}`, "err");
        });
      void applyCapabilities();
    }

    // Desktop workbench boot: show real geometry immediately by loading the
    // bundled sample — unless a recovery snapshot is offering the user's own
    // last model, which always wins.
    if (isTauri) {
      void invoke<string>("list_recovery_snapshots")
        .then((raw) => {
          const recovery = parseNativeRecoverySnapshots(raw);
          pendingRecovery = recovery.snapshots[0] ?? null;
          if (recovery.corruptCount > 0) {
            corruptRecoveryBanner.hidden = false;
            corruptRecoveryBanner.querySelector<HTMLElement>("[data-corrupt-count]")!.textContent = String(recovery.corruptCount);
          }
          if (pendingRecovery) {
            pathInput.value = pendingRecovery.sourcePath;
            projectPathInput.value = defaultProjectPath(pendingRecovery.sourcePath);
            recoveryBanner.hidden = false;
            recoveryBanner.querySelector<HTMLElement>("[data-recovery-file]")!.textContent = pendingRecovery.sourceFile;
          } else if (autoLoadSample && !newProjectRequested) {
            // OWNER-GATE FIX (2026-10-07): a live backend native session (a
            // model built earlier in this app run) must NOT be replaced by the
            // bundled sample when the workbench remounts after route
            // navigation. Restore the session model through the D0 reopen
            // mechanism (regenerate from the model definition) and only fall
            // back to the sample when there is genuinely no active session.
            void (async () => {
              try {
                const fingerprint = await invoke<string | null>("get_session_model_fingerprint");
                if (fingerprint) {
                  log("init", "live native session detected — restoring the workbench model", "info");
                  const nativeModelJson = await invoke<string>("submission_model_document");
                  const t0 = performance.now();
                  const shapeRaw = await invoke<string>("regenerate_native_model", { nativeModel: nativeModelJson });
                  const shape = parseShapeResult(shapeRaw);
                  lastShape = shape;
                  lastSourcePath = null;
                  isNativeProject = true;
                  setLoadedShape(shape);
                  publishLoadedShape(shape);
                  saveProjectBtn.disabled = false;
                  saveAsProjectBtn.disabled = false;
                  renderShape(shape, performance.now() - t0);
                  opTiming.textContent = `Session restored in ${(performance.now() - t0).toFixed(0)} ms`;
                  log("init", `native session restored — V=${shape.volume_mm3.toFixed(2)} mm³, ${shape.face_count} faces`, "ok");
                  return;
                }
              } catch (restoreError) {
                log("init", `native session restore failed: ${String(restoreError)}`, "warn");
              }
              log("init", "auto-loading bundled sample solid for the workbench", "info");
              void loadSample();
            })();
          }
          setNewProjectRequested(false);
        })
        .catch((error) => {
          log("recovery", `native recovery enumeration failed: ${String(error)}`, "err");
          if (autoLoadSample && !newProjectRequested) void loadSample();
          setNewProjectRequested(false);
        });
    }

    const memTimer = setInterval(() => {
      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      if (mem && typeof mem.usedJSHeapSize === "number") {
        memUsage.textContent = `JS heap: ${(mem.usedJSHeapSize / (1024 * 1024)).toFixed(1)} MB`;
      }
    }, 2000);

    return () => {
      clearInterval(memTimer);
      if (unlistenDrag) unlistenDrag();
      loadBtn.removeEventListener("click", onLoadClick);
      sampleBtn.removeEventListener("click", onLoadSampleClick);
      uploadBtn.removeEventListener("click", onUploadClick);
      fileInput.removeEventListener("change", onFileChange);
      voiceBtn.removeEventListener("click", onVoiceClick);
      liveBtn.removeEventListener("click", onLiveClick);
      planOpBtn.removeEventListener("click", onPlanOpClick);
      approveOpBtn.removeEventListener("click", onApproveOpClick);
      discardOpBtn.removeEventListener("click", onDiscardOpClick);
      exportOpBtn.removeEventListener("click", onExportOpClick);
      exportIgesBtn.removeEventListener("click", onExportIgesClick);
      createPrompt.removeEventListener("keydown", onCreateKeydown);
      exportPathInput.removeEventListener("keydown", onExportKeydown);
      pathInput.removeEventListener("keydown", onPathKeydown);
      parseBtn.removeEventListener("click", onParseClick);
      saveProjectBtn.removeEventListener("click", onSaveProjectClick);
      saveAsProjectBtn.removeEventListener("click", onSaveAsProjectClick);
      registerProjectSaveHandler(null);
      openProjectBtn.removeEventListener("click", onOpenProjectClick);
      window.removeEventListener("zylforge:new-project", onNewProjectRequest);
      copyBtn.removeEventListener("click", onCopyClick);
      recoverBtn.removeEventListener("click", onRecoverClick);
      dismissRecoveryBtn.removeEventListener("click", onDismissRecoveryClick);
      discardCorruptRecoveryBtn.removeEventListener("click", onDiscardCorruptRecoveryClick);
      loadChangedProjectBtn.removeEventListener("click", onLoadChangedProjectClick);
      dismissChangedProjectBtn.removeEventListener("click", onDismissChangedProjectClick);
    };
  }, [autoLoadSample]);

  useEffect(() => {
    if (!recentOpenPath) return;
    const projectPathInput = document.querySelector<HTMLInputElement>("#project-path");
    const openProjectBtn = document.querySelector<HTMLButtonElement>("#open-project-btn");
    if (projectPathInput && openProjectBtn) {
      projectPathInput.value = recentOpenPath;
      openProjectBtn.click();
    }
    setRecentOpenPath(null);
  }, [recentOpenPath]);

  useEffect(() => {
    const action = new URLSearchParams(location.search).get("zf_action");

    if (action === "new") {
      window.dispatchEvent(new Event("zylforge:new-project"));
      navigate(location.pathname, { replace: true });
      return;
    }

    const targets: Record<string, string> = {
      "open-project": "#project-path",
      "save-project": "#save-project-btn",
      "import-step": "#upload-btn",
      "export-step": "#export-path",
    };
    // AI Engineer deep-link: zf_action=plan&prompt=… drops a goal into the
    // create-geometry flow and plans it (when the kernel is available).
    if (action === "plan") {
      const prompt = new URLSearchParams(location.search).get("prompt") ?? "";
      window.requestAnimationFrame(() => {
        const createPrompt = document.querySelector<HTMLInputElement>("#create-prompt");
        if (!createPrompt) return;
        createPrompt.value = prompt;
        createPrompt.focus();
        const planBtn = document.querySelector<HTMLButtonElement>("#plan-op-btn");
        if (planBtn && !planBtn.disabled && prompt.trim()) planBtn.click();
      });
      navigate(location.pathname, { replace: true });
      return;
    }
    // Recent-project deep links stash the target path so the workbench opens
    // the exact project instead of only focusing the path field.
    if (action === "open-project") {
      let pendingPath: string | null = null;
      try {
        pendingPath = localStorage.getItem("zylforge-pending-project-path");
        localStorage.removeItem("zylforge-pending-project-path");
      } catch {
        pendingPath = null;
      }
      if (pendingPath) {
        window.requestAnimationFrame(() => {
          const projectPathInput = document.querySelector<HTMLInputElement>("#project-path");
          const openProjectBtn = document.querySelector<HTMLButtonElement>("#open-project-btn");
          if (projectPathInput && openProjectBtn) {
            projectPathInput.value = pendingPath;
            openProjectBtn.click();
          }
        });
        navigate(location.pathname, { replace: true });
        return;
      }
      // No pending path — open the native file dialog if available
      const dialog = isTauriRuntime() ? nativeProjectFileDialogService : unavailableProjectFileDialogService;
      void dialog.openProject().then((result) => {
        if (result.status === "SELECTED") {
          const projectPathInput = document.querySelector<HTMLInputElement>("#project-path");
          const openProjectBtn = document.querySelector<HTMLButtonElement>("#open-project-btn");
          if (projectPathInput && openProjectBtn) {
            projectPathInput.value = result.path;
            openProjectBtn.click();
          }
        }
      });
      navigate(location.pathname, { replace: true });
      return;
    }
    const selector = action ? targets[action] : undefined;
    if (!selector) return;
    window.requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>(selector);
      if (!target) return;
      // D1.4 journey fix: the target controls live inside the collapsed
      // "Load a model" <details>; focus() on hidden elements is a silent
      // no-op, which made the zf_action deep links dead ends. Open the
      // enclosing panel first, then spotlight the control.
      const details = target.closest("details");
      if (details && !details.open) details.open = true;
      // D0: Save itself routes through saveCurrentProject() (registered by
      // this surface) — the deep link only spotlights the control.
      target.focus();
    });
    navigate(location.pathname, { replace: true });
  }, [location.pathname, location.search, navigate]);

  // Workbench command handlers — the command bus the menus, palette, and
  // shortcuts dispatch into. Every handler queries the live DOM (or the
  // viewport handle) at dispatch time, so it works regardless of mount order.
  useEffect(() => {
    const offs = [
      onCommand("viewport:reset-camera", () => viewportRef.current?.resetCamera()),
      onCommand("viewport:zoom-fit", () => viewportRef.current?.zoomFit()),
      onCommand("viewport:toggle-grid", () => {
        const visible = viewportRef.current?.toggleGrid() ?? true;
        pushNotification("info", `Grid ${visible ? "shown" : "hidden"}`, "Viewport grid toggled.");
      }),
      onCommand("viewport:inspect-selection", () => {
        const inspection = viewportRef.current?.inspectSelection();
        if (inspection) {
          pushNotification("info", `Inspecting ${inspection.kind} ${inspection.id}`, inspection.detail);
        } else {
          pushNotification("info", "Nothing selected", "Click a face or edge in the viewport to inspect it.");
        }
      }),
      onCommand("selection:select-all", () => viewportRef.current?.selectAllFaces()),
      onCommand("selection:clear", () => viewportRef.current?.clearSelection()),
      onCommand("edit:undo", () => {
        const active = document.activeElement;
        if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
          document.execCommand("undo");
        }
      }),
      onCommand("edit:redo", () => {
        const active = document.activeElement;
        if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
          document.execCommand("redo");
        }
      }),
      onCommand("geometry:plan", () => {
        const createPrompt = document.querySelector<HTMLInputElement>("#create-prompt");
        createPrompt?.focus();
      }),
      onCommand("geometry:approve", () => {
        document.querySelector<HTMLButtonElement>("#approve-op-btn")?.click();
      }),
      onCommand("geometry:discard", () => {
        document.querySelector<HTMLButtonElement>("#discard-op-btn")?.click();
      }),
      onCommand("project:new", () => {
        window.dispatchEvent(new Event("zylforge:new-project"));
      }),
      onCommand("project:save", () => {
        // D0: route through the single authoritative save action.
        void saveCurrentProject("current").catch((error: unknown) => {
          pushNotification("error", "Save failed", String(error));
        });
      }),
      onCommand("project:save-as", () => {
        void saveCurrentProject("saveAs").catch((error: unknown) => {
          pushNotification("error", "Save As failed", String(error));
        });
      }),
      onCommand("project:import-step", () => {
        document.querySelector<HTMLButtonElement>("#upload-btn")?.focus();
      }),
      onCommand("project:export-step", () => {
        document.querySelector<HTMLInputElement>("#export-path")?.focus();
      }),
    ];
    return () => offs.forEach((off) => off());
  }, []);

  return (
    <div className="workbench-screen">
      <div className="workbench-head">
        <div>
          <h1>Engineering Workbench</h1>
          <p className="screen-domain">CAD · Geometry · AI Intent</p>
        </div>
        <span id="kernel-badge" className="connection-badge">
          <span className="dot" />
          <span data-kernel-label>Checking kernel…</span>
        </span>
      </div>

      <div id="preview-banner" className="preview-banner" hidden>
        Preview mode &mdash; Tauri kernel commands unavailable. Run <code>npm run tauri dev</code> for the real app.
      </div>

      <div id="recovery-banner" className="recovery-banner" hidden role="status" aria-live="polite">
        <span>Local recovery snapshot found for <strong data-recovery-file>your last model</strong>. The file will be reloaded through OCCT.</span>
        <button id="recover-btn" className="btn primary">Reload model</button>
        <button id="dismiss-recovery-btn" className="btn ghost">Dismiss</button>
      </div>

      <div id="corrupt-recovery-banner" className="recovery-banner changed-project-banner" hidden role="alert">
        <span>ZylForge found <strong data-corrupt-count>0</strong> corrupt recovery snapshot(s). They were not restored.</span>
        <button id="discard-corrupt-recovery-btn" className="btn ghost">Discard corrupt data</button>
      </div>

      <div id="changed-project-banner" className="recovery-banner changed-project-banner" hidden role="alert" aria-live="assertive">
        <span>The source file for <strong id="changed-project-file">this project</strong> <span data-project-warning>could not be verified</span>. Reload it through OCCT?</span>
        <button id="load-changed-project-btn" className="btn primary">Reload changed source</button>
        <button id="dismiss-changed-project-btn" className="btn ghost">Keep unopened</button>
      </div>

      <main className="workspace">
      {tourOpen && (
        <GuidedTour
          steps={WORKBENCH_TOUR_STEPS}
          storageKey={WORKBENCH_TOUR_STORAGE_KEY}
          onFinished={() => setTourOpen(false)}
        />
      )}
        <section className="panel geometry-panel" aria-labelledby="geometry-title">
          <h2 id="geometry-title">
            Geometry
            <span className="panel-tag">OCCT 8.0.0 &middot; millimetres</span>
            <button
              type="button"
              className="tour-restart"
              data-testid="tour-restart"
              onClick={() => setTourOpen(true)}
              title="Replay the guided tour of this workspace"
            >
              ? Tour
            </button>
          </h2>

          {/* The workbench leads with the live model: badges (status) → 3D
              viewport → measured properties. The file-load controls sit below,
              since the workbench opens on a real sample and loading another
              file is the secondary action. */}
          <div id="geometry-badges" className="badges" aria-live="polite"></div>

          <EngineeringViewport
            ref={viewportRef}
            shape={loadedShape}
            initialState={viewportState}
            onStateChange={setViewportState}
            overlay={
              loadedShape && threadPreview ? (
                <HelixPreviewOverlay
                  params={threadPreview}
                  shape={loadedShape}
                  camera={viewportState?.camera ?? INITIAL_CAMERA}
                  invoke={invoke}
                />
              ) : loadedShape && depthTarget ? (
                <ExtrudeDepthHandle
                  shape={loadedShape}
                  camera={viewportState?.camera ?? INITIAL_CAMERA}
                  target={depthTarget}
                  invoke={invoke}
                />
              ) : null
            }
          />

          <div className="metrics" aria-label="Measured properties">
            <div className="metric">
              <span className="metric-label">Volume</span>
              <span id="m-volume" className="metric-value mono">&mdash;</span>
              <span className="metric-unit">mm&sup3;</span>
            </div>
            <div className="metric">
              <span className="metric-label">Surface area</span>
              <span id="m-area" className="metric-value mono">&mdash;</span>
              <span className="metric-unit">mm&sup2;</span>
            </div>
            <div className="metric metric-wide">
              <span className="metric-label">Size (x &times; y &times; z)</span>
              <span id="m-size" className="metric-value mono sm">&mdash;</span>
              <span className="metric-unit">mm</span>
            </div>
            <div className="metric">
              <span className="metric-label">Topology</span>
              <span id="m-topology" className="metric-value mono sm">&mdash;</span>
              <span className="metric-unit">faces / edges</span>
            </div>
          </div>

          <p id="geometry-detail" className="detail-line mono">&nbsp;</p>
          <p id="topology-detail" className="detail-line mono">&nbsp;</p>

          <details className="modelling-panel-section" open>
            <summary className="load-divider" role="separator" style={{ cursor: "pointer" }}>
              Quick Parts — one-click models
            </summary>
            <div style={{ padding: "4px 0" }}>
              <QuickParts invoke={invoke} />
            </div>
          </details>

          <details className="modelling-panel-section">
            <summary className="load-divider" role="separator" style={{ cursor: "pointer" }}>
              Modelling Operations
            </summary>
            <div style={{ padding: "4px 0" }}>
              <ModellingPanel invoke={invoke} viewportShape={loadedShape} onThreadPreview={onThreadPreview} />
            </div>
          </details>

          <details className="modelling-panel-section">
            <summary className="load-divider" role="separator" style={{ cursor: "pointer" }}>
              Proof of Geometry
            </summary>
            <div style={{ padding: "4px 0" }}>
              <ProofPanel />
            </div>
          </details>

          <details className="modelling-panel-section">
            <summary className="load-divider" role="separator" style={{ cursor: "pointer" }}>
              Format Conversion &amp; Drawing DXF
            </summary>
            <div style={{ padding: "4px 0" }}>
              <InteropPanel />
            </div>
          </details>

          <details className="modelling-panel-section">
            <summary className="load-divider" role="separator" style={{ cursor: "pointer" }}>
              Fabrication Passport
            </summary>
            <div style={{ padding: "4px 0" }}>
              <PassportPanel />
            </div>
          </details>

          <details className="file-load-section">
            <summary className="load-divider" role="separator" style={{ cursor: "pointer" }}>
              Load a model
            </summary>

            <div id="drop-zone" className="drop-zone" role="button" tabIndex={0}
                 aria-label="Drop a ZylForge project or STEP file here, or use the path fields below">
              <p className="drop-main">Drop a <code>.zylforge.json</code>, <code>.step</code>, or <code>.stp</code> file here</p>
              <p className="drop-sub">Projects verify their source fingerprint; STEP files are parsed in an isolated process</p>
            </div>

            <div className="path-row">
              <label className="sr-only" htmlFor="step-path">STEP file path</label>
              <input type="text" id="step-path" spellCheck={false} placeholder="C:/parts/client-part.step" />
              <button id="load-btn" className="btn primary">Load STEP</button>
              <button id="mesh-load-btn" className="btn" title="Load an STL or OBJ mesh (verified triangles — renders and measures; no B-rep features)">Load STL/OBJ</button>
              <button id="upload-btn" className="btn" title="Choose a STEP file to open (parsed by the real OCCT kernel)">Open file…</button>
              <button id="sample-btn" className="btn" title="Load the bundled sample solid (real OCCT geometry)">Load sample</button>
              <input type="file" id="file-input" accept=".step,.stp" hidden aria-hidden="true" />
            </div>

            <div className="path-row project-path-row">
              <label className="sr-only" htmlFor="project-path">ZylForge project file path</label>
              <input type="text" id="project-path" spellCheck={false}
                     placeholder="C:/projects/bracket.zylforge.json" />
              <button id="open-project-btn" className="btn" disabled>Open Project</button>
              <button id="save-project-btn" className="btn" disabled>Save Project</button>
              <button id="save-as-project-btn" className="btn" disabled
                      title="Write the project to the path above as a new file; the current project stays intact">Save As…</button>
              <span id="save-status" role="status" aria-live="polite" className="save-status" />
            </div>
            <p className="project-save-note">Saves a local <code>.zylforge.json</code> reference. Updating an existing project preserves its prior document as <code>.bak</code>.</p>
            <RecentProjects
              enabled={"__TAURI_INTERNALS__" in window}
              refreshToken={recentRefreshToken}
              onOpen={setRecentOpenPath}
            />
          </details>
        </section>

        <section className="panel ai-panel" aria-labelledby="feature-history-title">
          <h2 id="feature-history-title">Feature History &amp; Editing</h2>
          <FeatureHistoryPanel
            onLog={(message, level) =>
              pushNotification(level === "error" ? "error" : "info", "Feature history", message)
            }
          />
        </section>

        <section className="panel ai-panel" aria-labelledby="ai-title">
          <h2 id="ai-title">AI &amp; Geometry</h2>

          {/* REAL, kernel-backed geometry creation. The plan is computed
              deterministically by the kernel planner, shown here for approval,
              and only then executed — geometryOperation.ts enforces the gate
              (build is reachable only via Approve from a shown `planned` state).
              This is distinct from the provider-aware intent parser below. */}
          <div className="create-geometry">
            <div className="subhead">
              <h3>Create geometry</h3>
              <span className="panel-tag">real · deterministic · approval-gated</span>
            </div>
            <label className="field-label" htmlFor="create-prompt">Request a primitive by dimensions</label>
            <div className="path-row">
              <input type="text" id="create-prompt" spellCheck={false}
                     placeholder="create a 100 x 50 x 20 mm box" />
              <button id="plan-op-btn" className="btn primary">Plan operation</button>
            </div>

            <div id="op-plan" className="op-plan" hidden>
              <p id="op-summary" className="op-summary"></p>
              <p id="op-provenance" className="note"></p>
              <div className="button-row">
                <button id="approve-op-btn" className="btn primary" disabled>Approve &amp; build</button>
                <button id="discard-op-btn" className="btn" disabled>Discard</button>
              </div>

              <div id="op-export" className="path-row op-export" hidden>
                <label className="field-label sr-only" htmlFor="export-path">STEP export path</label>
                <input type="text" id="export-path" spellCheck={false}
                       placeholder="C:/exports/box_100x50x20mm.step" />
                <button id="export-op-btn" className="btn" disabled>Export STEP</button>
                <button id="export-iges-btn" className="btn" disabled>Export IGES</button>
              </div>
            </div>
            <p id="op-status" className="note" aria-live="polite"></p>
          </div>

          <details className="intent-section">
            <summary className="load-divider" style={{ cursor: "pointer" }}>Natural-language intent</summary>

            <div className="subhead">
              <h3>Intent parser</h3>
              <span className="panel-tag warn">provider-aware &mdash; kernel remains authoritative</span>
            </div>
            <label className="field-label" htmlFor="nl-prompt">Describe the part in plain language</label>
            <textarea id="nl-prompt" rows={3}
                      placeholder="Example: bracket for a 5 kg motor mount, aluminium, 3 mm walls"></textarea>
            <div className="button-row">
              <button id="parse-btn" className="btn primary">Parse intent</button>
              <button id="voice-btn" className="btn" disabled
                      title="Checking voice availability…">🎙 Voice</button>
              <button id="live-btn" className="btn" disabled
                      title="Checking live availability…">● Live</button>
              <button id="refine-btn" className="btn" disabled
                      title="Iterative refinement requires the real local model (Phase 2)">Refine intent</button>
            </div>
            <p id="modality-note" className="note" aria-live="polite">Checking AI input capabilities…</p>

            <div className="confidence-block">
              <div className="confidence-head">
                <span className="field-label">Confidence</span>
                <span id="confidence-value" className="mono">&mdash;</span>
              </div>
              <div className="meter" role="meter" aria-label="Intent confidence" aria-valuemin={0}
                   aria-valuemax={100} aria-valuenow={0} aria-valuetext="No result yet">
                <div id="confidence-fill" className="meter-fill" style={{ width: "0%" }}></div>
              </div>
              <p id="confidence-note" className="note">No result yet.</p>
            </div>

            <div id="intent-badges" className="badges" aria-live="polite"></div>
          </details>
        </section>
      </main>

      <section className="panel output-panel" aria-labelledby="output-title">
        <div className="output-head">
          <h2 id="output-title">Output</h2>
          <div className="output-actions">
            <span id="op-timing" className="mono dim" aria-live="polite"></span>
            <button id="copy-report-btn" className="btn ghost">Copy report</button>
          </div>
        </div>
        <nav className="tabs" role="tablist" aria-label="Output views">
          <button className="tab" role="tab" id="tab-btn-geometry" data-tab="geometry"
                  aria-selected="true" aria-controls="tab-geometry">Geometry</button>
          <button className="tab" role="tab" id="tab-btn-intent" data-tab="intent"
                  aria-selected="false" aria-controls="tab-intent" tabIndex={-1}>Intent</button>
          <button className="tab" role="tab" id="tab-btn-manufacturing" data-tab="manufacturing"
                  aria-selected="false" aria-controls="tab-manufacturing" tabIndex={-1}>Manufacturing</button>
          <button className="tab" role="tab" id="tab-btn-logs" data-tab="logs"
                  aria-selected="false" aria-controls="tab-logs" tabIndex={-1}>Logs</button>
        </nav>
        <div className="tab-content">
          <div className="tab-panel" role="tabpanel" id="tab-geometry" aria-labelledby="tab-btn-geometry">
            <pre id="geometry-output" className="json-view mono"><span className="dim">Ready. Load a STEP file to see kernel measurements.</span></pre>
          </div>
          <div className="tab-panel" role="tabpanel" id="tab-intent" aria-labelledby="tab-btn-intent" hidden>
            <pre id="intent-output" className="json-view mono"><span className="dim">Parsed intent will appear here.</span></pre>
          </div>
          <div className="tab-panel" role="tabpanel" id="tab-manufacturing" aria-labelledby="tab-btn-manufacturing" hidden>
            <div className="dfm-panel">
              <div id="dfm-summary" className="dfm-summary"></div>
              <div id="dfm-checks" className="dfm-checks"></div>
              <p id="dfm-note" className="dfm-note"></p>
            </div>
          </div>
          <div className="tab-panel" role="tabpanel" id="tab-logs" aria-labelledby="tab-btn-logs" hidden>
            <ul id="log-list" className="log-list" aria-live="polite"></ul>
          </div>
        </div>
      </section>

      <footer className="workbench-status">
        <span id="kernel-version" className="mono">Kernel: &mdash;</span>
        <span id="last-op" className="mono">Last operation: none</span>
        <span id="mem-usage" className="mono">JS heap: &mdash;</span>
      </footer>
    </div>
  );
}

export default StepViewer;

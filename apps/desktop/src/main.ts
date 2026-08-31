// ZylForge Engineering OS — Phase 1 frontend.
//
// Every value shown here comes from the deterministic kernel via Tauri IPC
// (load_step_file returns real OCCT measurements). The AI panel is an honest
// mock: it renders the template output the kernel's mock parser produces,
// tagged as such — no fabricated confidence, no fake validation.

import "./styles.css";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";

// ---------------------------------------------------------------------------
// Types (backend contract: load_step_file now returns this JSON shape)
// ---------------------------------------------------------------------------

type ShapeResult = {
    source_file: string;
    volume_mm3: number;
    area_mm2: number;
    center_mm: [number, number, number];
    bounding_box_mm: [number, number, number, number, number, number];
    is_valid: boolean;
    is_watertight: boolean;
    face_count: number;
    edge_count: number;
};

type IntentResult = {
    name: string;
    requirements: { id: string; description: string; priority: string; source: string }[];
    constraints: { type: string; expression: string; validated: boolean }[];
    metadata: { generator: string; confidence: number; phase: string };
};

type LogEntry = { t: string; op: string; detail: string; ms?: number; level: "info" | "ok" | "warn" | "err" };

// ---------------------------------------------------------------------------
// DOM handles
// ---------------------------------------------------------------------------

const $ = <T extends HTMLElement>(sel: string): T => {
    const el = document.querySelector<T>(sel);
    if (!el) throw new Error(`missing element: ${sel}`);
    return el;
};

const pathInput = $<HTMLInputElement>("#step-path");
const loadBtn = $<HTMLButtonElement>("#load-btn");
const parseBtn = $<HTMLButtonElement>("#parse-btn");
const dropZone = $<HTMLDivElement>("#drop-zone");
const geometryBadges = $<HTMLDivElement>("#geometry-badges");
const intentBadges = $<HTMLDivElement>("#intent-badges");
const geometryOutput = $<HTMLPreElement>("#geometry-output");
const intentOutput = $<HTMLPreElement>("#intent-output");
const opTiming = $<HTMLSpanElement>("#op-timing");
const lastOp = $<HTMLSpanElement>("#last-op");
const kernelVersion = $<HTMLSpanElement>("#kernel-version");
const memUsage = $<HTMLSpanElement>("#mem-usage");
const logList = $<HTMLUListElement>("#log-list");
const confidenceFill = $<HTMLDivElement>("#confidence-fill");
const confidenceValue = $<HTMLSpanElement>("#confidence-value");
const confidenceNote = $<HTMLParagraphElement>("#confidence-note");
const meter = $<HTMLDivElement>(".meter");

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------

const isTauri = "__TAURI_INTERNALS__" in window;

if (!isTauri) {
    const banner = $("#preview-banner");
    banner.hidden = false;
    loadBtn.disabled = true;
    parseBtn.disabled = true;
    dropZone.setAttribute("aria-disabled", "true");
    kernelVersion.textContent = "Kernel: preview mode (browser)";
}

// ---------------------------------------------------------------------------
// Logging + timing
// ---------------------------------------------------------------------------

let lastShape: ShapeResult | null = null;
let lastIntent: IntentResult | null = null;

function log(op: string, detail: string, level: LogEntry["level"] = "info", ms?: number): void {
    const li = document.createElement("li");
    li.className = level;
    const t = new Date().toLocaleTimeString("en-GB", { hour12: false });
    const msText = ms !== undefined ? ` (${ms.toFixed(0)} ms)` : "";
    li.innerHTML = `<span class="log-time">${t}</span><span class="log-op">${op}</span>${escapeHtml(detail)}${msText}`;
    logList.prepend(li);
    while (logList.children.length > 200) logList.removeChild(logList.lastChild!);
}

function escapeHtml(s: string): string {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function fmt(n: number, digits = 2): string {
    return n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// ---------------------------------------------------------------------------
// JSON syntax highlighting (escape first, then tokenize — safe by construction)
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Geometry: load + render
// ---------------------------------------------------------------------------

function setBadge(container: HTMLDivElement, text: string, kind: "ok" | "err" | "warn"): void {
    const el = document.createElement("span");
    el.className = `badge ${kind}`;
    el.textContent = text;
    container.append(el);
}

async function loadStep(path: string): Promise<void> {
    const t0 = performance.now();
    geometryBadges.replaceChildren();
    setBadge(geometryBadges, "Parsing…", "warn");
    opTiming.textContent = "";
    try {
        const raw = await invoke<string>("load_step_file", { path });
        const shape = JSON.parse(raw) as ShapeResult;
        lastShape = shape;
        const ms = performance.now() - t0;
        renderShape(shape, ms);
        log("load_step", `${shape.source_file} — V=${fmt(shape.volume_mm3)} mm³, watertight=${shape.is_watertight}`, "ok", ms);
        opTiming.textContent = `Loaded in ${ms.toFixed(0)} ms`;
        lastOp.textContent = `Last operation: STEP load · ${new Date().toLocaleTimeString("en-GB", { hour12: false })}`;
    } catch (e) {
        const ms = performance.now() - t0;
        const msg = String(e);
        geometryBadges.replaceChildren();
        setBadge(geometryBadges, "Load failed — see Geometry tab", "err");
        geometryOutput.innerHTML = `<span class="j-null">${escapeHtml(msg)}</span>`;
        log("load_step", msg, "err", ms);
        opTiming.textContent = `Failed after ${ms.toFixed(0)} ms`;
        lastShape = null;
    }
}

function renderShape(shape: ShapeResult, ms: number): void {
    geometryBadges.replaceChildren();
    if (shape.is_watertight) {
        setBadge(geometryBadges, "Watertight — closed manifold solid", "ok");
    } else {
        setBadge(geometryBadges, "Non-manifold or degenerate — rejected", "err");
    }
    setBadge(geometryBadges, "Wall thickness: not checked (Phase 3)", "warn");

    const [xmin, ymin, zmin, xmax, ymax, zmax] = shape.bounding_box_mm;
    const dx = xmax - xmin;
    const dy = ymax - ymin;
    const dz = zmax - zmin;

    $("#m-volume").textContent = fmt(shape.volume_mm3);
    $("#m-area").textContent = fmt(shape.area_mm2);
    $("#m-size").textContent = `${fmt(dx, 1)} × ${fmt(dy, 1)} × ${fmt(dz, 1)}`;
    $("#m-topology").textContent = `${shape.face_count} / ${shape.edge_count}`;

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
            parser: "zylforge-step-parser (isolated process)",
            time_ms: Math.round(ms),
        },
        null,
        2,
    );
    geometryOutput.innerHTML = highlightJson(pretty);
}

// ---------------------------------------------------------------------------
// AI intent: mock parsing, honestly labeled
// ---------------------------------------------------------------------------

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
        log("nl_to_intent", `template mock output — "${prompt.slice(0, 60)}"`, "ok", ms);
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

    // The kernel's Phase 0a mock emits a fixed template — these badges describe
    // what the template contains, never claims about the user's prompt.
    for (const c of intent.constraints) {
        if (c.type === "manufacturing") {
            setBadge(intentBadges, `Manufacturing constraint — ${c.validated ? "validated" : "not validated"}`, c.validated ? "ok" : "warn");
        } else if (c.type === "material") {
            setBadge(intentBadges, `Material constraint — ${c.validated ? "validated" : "not validated"}`, c.validated ? "ok" : "warn");
        } else {
            setBadge(intentBadges, `${c.type}: ${c.expression}`, "warn");
        }
    }
    setBadge(intentBadges, "Template output — not derived from your prompt", "warn");

    const conf = intent.metadata?.confidence;
    if (typeof conf === "number" && Number.isFinite(conf)) {
        const pct = Math.round(conf * 100);
        confidenceFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
        confidenceValue.textContent = `${pct}%`;
        meter.setAttribute("aria-valuenow", String(pct));
        meter.setAttribute("aria-valuetext", `${pct} percent (template value)`);
        confidenceNote.textContent =
            "Template value — the mock parser hardcodes this number. Real model-derived confidence arrives with Phase 2.";
    } else {
        confidenceFill.style.width = "0%";
        confidenceValue.textContent = "—";
        meter.setAttribute("aria-valuenow", "0");
        confidenceNote.textContent = "No confidence signal in output.";
    }

    const pretty = JSON.stringify(
        {
            ...intent,
            note: "Phase 0a mock parser: fixed template, not derived from the prompt. Kernel validation of these fields arrives in Phase 2.",
            time_ms: Math.round(ms),
        },
        null,
        2,
    );
    intentOutput.innerHTML = highlightJson(pretty);
}

// ---------------------------------------------------------------------------
// Tabs (keyboard-accessible)
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Copy report (what a workshop would paste into a quote or email)
// ---------------------------------------------------------------------------

async function copyReport(): Promise<void> {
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
        lines.push(
            "AI intent (template mock — Phase 2 not started)",
            `  Name:   ${lastIntent.name}`,
            ...lastIntent.constraints.map((c) => `  [${c.type}] ${c.expression} (validated: ${c.validated})`),
            "",
        );
    }
    lines.push("Generated offline by ZylForge Engineering OS (Phase 1).");
    try {
        await navigator.clipboard.writeText(lines.join("\n"));
        const btn = $("#copy-report-btn");
        const old = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => (btn.textContent = old), 1600);
        log("clipboard", "report copied", "ok");
    } catch (e) {
        log("clipboard", `copy failed: ${String(e)}`, "err");
    }
}

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

function applyTheme(theme: "dark" | "light"): void {
    document.documentElement.dataset.theme = theme;
    const scheme = document.querySelector('meta[name="color-scheme"]');
    if (scheme) scheme.setAttribute("content", theme);
    localStorage.setItem("zf-theme", theme);
}

// ---------------------------------------------------------------------------
// Wire-up
// ---------------------------------------------------------------------------

loadBtn.addEventListener("click", () => {
    const p = pathInput.value.trim();
    if (p) void loadStep(p);
});
pathInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        const p = pathInput.value.trim();
        if (p) void loadStep(p);
    }
});
parseBtn.addEventListener("click", () => void parseIntent($<HTMLTextAreaElement>("#nl-prompt").value));
$("#copy-report-btn").addEventListener("click", () => void copyReport());
$("#theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
});

// Drag & drop (Tauri native event — real filesystem paths, no backend change).
if (isTauri) {
    void getCurrentWebview()
        .onDragDropEvent((event) => {
            if (event.payload.type === "over" || event.payload.type === "enter") {
                dropZone.classList.add("dragging");
            } else if (event.payload.type === "leave" || event.payload.type === "drop") {
                dropZone.classList.remove("dragging");
            }
            if (event.payload.type === "drop") {
                const step = event.payload.paths.find((p) => /\.(step|stp)$/i.test(p));
                if (step) {
                    pathInput.value = step;
                    void loadStep(step);
                } else {
                    log("drop", "no .step/.stp file in drop", "warn");
                }
            }
        })
        .then((unlisten) => {
            log("dragdrop", "native drag-and-drop listener registered", "info");
            void unlisten;
        });
}

// Init
applyTheme((localStorage.getItem("zf-theme") as "dark" | "light") ?? "dark");

if (isTauri) {
    void invoke<string>("get_kernel_status")
        .then((status) => {
            kernelVersion.textContent = `Kernel: ${status}`;
            log("init", `kernel ready — ${status}`, "ok");
        })
        .catch((e) => {
            kernelVersion.textContent = "Kernel: init failed";
            log("init", `kernel status failed: ${String(e)}`, "err");
        });
}

setInterval(() => {
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    if (mem && typeof mem.usedJSHeapSize === "number") {
        memUsage.textContent = `JS heap: ${(mem.usedJSHeapSize / (1024 * 1024)).toFixed(1)} MB`;
    }
}, 2000);

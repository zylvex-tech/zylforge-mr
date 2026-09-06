const pptxgen = require("pptxgenjs");

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.author = "Zylvex Technologies Ltd";
pres.title = "ZylForge — Engineering Operating System for Nigeria";

// ─── CONSTANTS ───────────────────────────────────────────────────────
const W = 13.33, H = 7.5, M = 0.6;
const BG_DARK   = "0A1628";
const BG_MID    = "111D32";
const PRIMARY   = "0D9488";   // teal
const ACCENT    = "F59E0B";   // amber
const TEXT_LIGHT = "F8FAFC";
const TEXT_DARK  = "1E293B";
const MUTED     = "94A3B8";
const CARD_BG   = "1E293B";
const CARD_LIGHT = "F1F5F9";

const FONT_TITLE = "Calibri";
const FONT_BODY  = "Calibri";

// ─── HELPERS ─────────────────────────────────────────────────────────
function darkSlide() {
  const s = pres.addSlide();
  s.background = { color: BG_DARK };
  return s;
}
function lightSlide() {
  const s = pres.addSlide();
  s.background = { color: "FFFFFF" };
  return s;
}
function slideNum(s, num) {
  s.addText(String(num), { x: W - 0.8, y: H - 0.5, w: 0.5, h: 0.3, fontSize: 10, fontFace: FONT_BODY, color: MUTED, align: "right" });
}
function sectionTag(s, text, dark = true) {
  s.addText(text.toUpperCase(), { x: M, y: 0.3, w: 4, h: 0.35, fontSize: 11, fontFace: FONT_BODY, charSpacing: 3, color: PRIMARY, bold: true });
}
function titleBlock(s, title, subtitle, dark = true) {
  s.addText(title, { x: M, y: 0.8, w: W - 2 * M, h: 1.2, fontSize: 38, fontFace: FONT_TITLE, color: dark ? TEXT_LIGHT : TEXT_DARK, bold: true });
  if (subtitle) {
    s.addText(subtitle, { x: M, y: 2.1, w: W - 2 * M, h: 0.6, fontSize: 18, fontFace: FONT_BODY, color: dark ? MUTED : "64748B" });
  }
}
function statCard(s, x, y, w, h, number, label, dark = true) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: dark ? CARD_BG : CARD_LIGHT }, rectRadius: 0.08 });
  s.addText(number, { x: x + 0.2, y: y + 0.15, w: w - 0.4, h: 0.7, fontSize: 40, fontFace: FONT_TITLE, color: ACCENT, bold: true });
  s.addText(label, { x: x + 0.2, y: y + 0.85, w: w - 0.4, h: 0.5, fontSize: 13, fontFace: FONT_BODY, color: dark ? MUTED : "64748B" });
}
function iconRow(s, x, y, icon, title, desc, dark = true) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 0.45, h: 0.45, fill: { color: PRIMARY, transparency: 15 }, rectRadius: 0.06 });
  s.addText(icon, { x, y: y + 0.05, w: 0.45, h: 0.4, fontSize: 18, fontFace: FONT_BODY, color: PRIMARY, align: "center", valign: "middle" });
  s.addText(title, { x: x + 0.6, y, w: 3, h: 0.3, fontSize: 14, fontFace: FONT_BODY, color: dark ? TEXT_LIGHT : TEXT_DARK, bold: true });
  s.addText(desc, { x: x + 0.6, y: y + 0.3, w: 3, h: 0.35, fontSize: 11, fontFace: FONT_BODY, color: dark ? MUTED : "64748B" });
}
function hairlineSep(s, x, y, w) {
  s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: MUTED, width: 0.5, transparency: 60 } });
}

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 1 — TITLE
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  // decorative accent shape
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.12, h: H, fill: { color: PRIMARY } });
  s.addText("ZYL FORGE", { x: M + 0.3, y: 1.5, w: 8, h: 1.2, fontSize: 60, fontFace: FONT_TITLE, color: TEXT_LIGHT, bold: true, charSpacing: 8 });
  s.addText("Engineering Operating System for Nigeria's Sovereign Future", { x: M + 0.3, y: 2.8, w: 9, h: 0.8, fontSize: 22, fontFace: FONT_BODY, color: MUTED });
  hairlineSep(s, M + 0.3, 3.8, 5);
  s.addText("Zylvex Technologies Ltd", { x: M + 0.3, y: 4.1, w: 5, h: 0.5, fontSize: 16, fontFace: FONT_BODY, color: PRIMARY, bold: true });
  s.addText("www.zylvex.tech  |  www.zylforge.com", { x: M + 0.3, y: 4.55, w: 5, h: 0.4, fontSize: 13, fontFace: FONT_BODY, color: MUTED });
  s.addText("Confidential  —  Prepared for NARSDA · DRD · Nigerian Military · NUC", { x: M + 0.3, y: 5.5, w: 10, h: 0.4, fontSize: 12, fontFace: FONT_BODY, color: MUTED });
  // bottom bar
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: H - 0.06, w: W, h: 0.06, fill: { color: ACCENT } });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 2 — THE PROBLEM
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "The Challenge");
  titleBlock(s, "Nigeria's Engineering Dependency Crisis", "Every critical engineering tool in use today is foreign-owned, cloud-dependent, and priced beyond reach.");
  slideNum(s, 2);

  const problems = [
    ["95%", "of Nigerian engineers use foreign CAD/CAE tools — SolidWorks, AutoCAD, CATIA — licensed from the US and Europe"],
    ["$4,000+", "annual cost per seat for SolidWorks — prohibitive for universities, SMEs, and government labs"],
    ["Zero", "locally-owned engineering platform exists with geometry kernel, FEA, or manufacturing intelligence"],
    ["Cloud lock-in", "Fusion 360 and Onshape require persistent internet — unreliable across much of Nigeria"],
  ];
  problems.forEach((p, i) => {
    const yy = 3.0 + i * 0.95;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: yy, w: W - 2 * M, h: 0.8, fill: { color: CARD_BG }, rectRadius: 0.06 });
    s.addText(p[0], { x: M + 0.25, y: yy + 0.1, w: 1.4, h: 0.6, fontSize: 22, fontFace: FONT_TITLE, color: ACCENT, bold: true, valign: "middle" });
    s.addText(p[1], { x: M + 1.8, y: yy + 0.1, w: W - 2 * M - 2.2, h: 0.6, fontSize: 13, fontFace: FONT_BODY, color: MUTED, valign: "middle" });
  });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 3 — ZYLVEX TECHNOLOGIES
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = lightSlide();
  sectionTag(s, "About Us", false);
  titleBlock(s, "Zylvex Technologies Ltd", "Building the infrastructure for autonomous engineering from Africa.", false);
  slideNum(s, 3);

  const bullets = [
    ["Pan-African engineering software company", "Headquartered in Bonny Island, Rivers State, Nigeria"],
    ["Mission:", "Demonstrate that world-class physical AI engineering software can originate from Africa"],
    ["Principle:", "Data sovereignty — all products run locally without cloud dependency to protect IP"],
    ["Products:", "ZylForge (engineering OS — CAD and governed release today, FEA/CAM on the roadmap), Eagle Rock (aerothermal propulsion suite), AERI Initiative (university lab equipment)"],
  ];
  bullets.forEach((b, i) => {
    const yy = 2.9 + i * 0.9;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: yy, w: W - 2 * M, h: 0.75, fill: { color: CARD_LIGHT }, rectRadius: 0.06 });
    s.addText(b[0], { x: M + 0.25, y: yy + 0.1, w: 2.5, h: 0.55, fontSize: 13, fontFace: FONT_BODY, color: PRIMARY, bold: true, valign: "middle" });
    s.addText(b[1], { x: M + 2.8, y: yy + 0.1, w: W - 2 * M - 3.2, h: 0.55, fontSize: 13, fontFace: FONT_BODY, color: TEXT_DARK, valign: "middle" });
  });

  s.addText("www.zylvex.tech", { x: M, y: 6.6, w: 4, h: 0.4, fontSize: 12, fontFace: FONT_BODY, color: PRIMARY });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 4 — WHAT IS ZYLFORGE
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "The Product");
  titleBlock(s, "What is ZylForge?", "The world's first AI-orchestrated physical engineering operating system — built in Nigeria.");
  slideNum(s, 4);

  s.addText("From Intent to Verified Engineering Decision — with a governed path to manufacturing", { x: M, y: 2.55, w: W - 2 * M, h: 0.45, fontSize: 15, fontFace: FONT_BODY, color: ACCENT, italic: true });

  // Each card states BUILT or ROADMAP. Overstating a pillar to a technical
  // reviewer costs more than admitting the roadmap.
  const features = [
    ["CAD Kernel — BUILT", "OpenCASCADE 8.0 geometry engine, isolated-process STEP import, watertight validation, face/edge selection, byte-reproducible export"],
    ["Verification & Governance — BUILT", "Constraint evaluation with explicit UNKNOWN handling, HMAC-signed approval bound to geometry, role-gated decision lifecycle, HMAC audit chain"],
    ["FEA & CAM — ROADMAP", "Structural analysis and machine output are the next two phases. Neither ships today; the safety and authorisation envelope for them is already built"],
    ["AI Runtime — BUILT", "Multi-provider (Ollama local, OpenAI, Anthropic) with honest provenance on every reply — AI proposes, the kernel verifies, a human approves"],
  ];
  features.forEach((f, i) => {
    const xx = M + (i % 2) * 5.9;
    const yy = 3.3 + Math.floor(i / 2) * 1.7;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: xx, y: yy, w: 5.5, h: 1.45, fill: { color: CARD_BG }, rectRadius: 0.08 });
    s.addText(f[0], { x: xx + 0.2, y: yy + 0.15, w: 5, h: 0.35, fontSize: 15, fontFace: FONT_BODY, color: PRIMARY, bold: true });
    s.addText(f[1], { x: xx + 0.2, y: yy + 0.55, w: 5, h: 0.7, fontSize: 12, fontFace: FONT_BODY, color: MUTED });
  });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 5 — ARCHITECTURE
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "Architecture");
  titleBlock(s, "Built on Deterministic Foundations", "Rust-powered kernel with physics-first verification at every layer.");
  slideNum(s, 5);

  // Architecture diagram — layered boxes
  const layers = [
    ["Desktop Application", "Tauri 2 + React + TypeScript + WebGL 3D Viewport", "0.8"],
    ["Engineering Intent Model", "Semantic requirements, constraints & physics — independent of CAD format", "1.5"],
    ["Deterministic Kernel", "OCCT 8.0 via Rust FFI · Constraint Evaluator · Decision Authority · Audit Chain", "2.2"],
    ["AI Runtime", "Multi-provider registry · Ollama (offline) · OpenAI · Anthropic · Credential vault", "2.9"],
  ];
  layers.forEach((l, i) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M + 0.5, y: 2.8 + i * 0.95, w: W - 2 * M - 1, h: 0.8, fill: { color: CARD_BG }, rectRadius: 0.06 });
    s.addText(l[0], { x: M + 0.75, y: 2.85 + i * 0.95, w: 3, h: 0.35, fontSize: 13, fontFace: FONT_BODY, color: ACCENT, bold: true });
    s.addText(l[1], { x: M + 0.75, y: 3.2 + i * 0.95, w: W - 2 * M - 2, h: 0.35, fontSize: 11, fontFace: FONT_BODY, color: MUTED });
    if (i < layers.length - 1) {
      s.addText("▼", { x: W / 2 - 0.15, y: 3.55 + i * 0.95, w: 0.3, h: 0.25, fontSize: 10, color: MUTED, align: "center" });
    }
  });

  // Side callout
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: W - 3.8, y: 2.8, w: 3.3, h: 3.5, fill: { color: PRIMARY, transparency: 10 }, rectRadius: 0.08 });
  s.addText("Key Principle", { x: W - 3.6, y: 2.95, w: 2.9, h: 0.35, fontSize: 14, fontFace: FONT_BODY, color: ACCENT, bold: true });
  s.addText("AI proposes — the deterministic kernel verifies.\n\nNo AI output is ever trusted for physics without passing through symbolic validation.", { x: W - 3.6, y: 3.4, w: 2.9, h: 2.5, fontSize: 12, fontFace: FONT_BODY, color: TEXT_LIGHT });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 6 — OFFLINE-FIRST
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = lightSlide();
  sectionTag(s, "Capability", false);
  titleBlock(s, "Offline-First. Air-Gapped Ready.", "Full engineering capability without internet — critical for defence, space, and rural operations.", false);
  slideNum(s, 6);

  const items = [
    ["Geometry Kernel", "Runs entirely on local hardware — OCCT 8.0 statically linked in Rust, no system dependencies"],
    ["Constraint Evaluation", "Physics verification happens on-device with no network calls"],
    ["AI Inference", "Ollama-powered local AI models for natural language to engineering intent conversion"],
    ["Project Persistence", "Atomic .zylforge.json files with SHA-256 fingerprinting — no cloud sync required"],
    ["Credential Storage", "Windows Credential Manager integration — API keys never leave the device"],
  ];
  items.forEach((item, i) => {
    const yy = 2.8 + i * 0.82;
    s.addShape(pres.shapes.RECTANGLE, { x: M, y: yy, w: 0.08, h: 0.65, fill: { color: PRIMARY } });
    s.addText(item[0], { x: M + 0.25, y: yy + 0.02, w: 3, h: 0.3, fontSize: 14, fontFace: FONT_BODY, color: TEXT_DARK, bold: true });
    s.addText(item[1], { x: M + 0.25, y: yy + 0.32, w: W - 2 * M - 0.5, h: 0.35, fontSize: 12, fontFace: FONT_BODY, color: "64748B" });
  });

  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: W - 3.5, y: 2.8, w: 3, h: 1.3, fill: { color: "FEF3C7" }, rectRadius: 0.08 });
  s.addText("No Internet?\nNo Problem.", { x: W - 3.3, y: 2.95, w: 2.6, h: 1, fontSize: 20, fontFace: FONT_TITLE, color: "92400E", bold: true, align: "center", valign: "middle" });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 7 — AI + VERIFICATION
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "AI Architecture");
  titleBlock(s, "AI Proposes. Physics Verifies.", "Every AI-generated design passes through deterministic symbolic validation before the engineer sees it.");
  slideNum(s, 7);

  // Flow diagram
  const steps = [
    ["1", "Natural Language", "Engineer describes intent"],
    ["2", "AI Conversion", "NL → Engineering Intent Model"],
    ["3", "Constraint Eval", "Physics-first verification"],
    ["4", "Kernel Validation", "OCCT geometry check"],
    ["5", "Approved Output", "Certified manufacturable design"],
  ];
  steps.forEach((st, i) => {
    const xx = M + i * 2.4;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: xx, y: 3.0, w: 2.1, h: 1.8, fill: { color: CARD_BG }, rectRadius: 0.08 });
    s.addText(st[0], { x: xx + 0.15, y: 3.1, w: 1.8, h: 0.45, fontSize: 28, fontFace: FONT_TITLE, color: ACCENT, bold: true, align: "center" });
    s.addText(st[1], { x: xx + 0.15, y: 3.55, w: 1.8, h: 0.35, fontSize: 13, fontFace: FONT_BODY, color: TEXT_LIGHT, bold: true, align: "center" });
    s.addText(st[2], { x: xx + 0.15, y: 3.95, w: 1.8, h: 0.6, fontSize: 11, fontFace: FONT_BODY, color: MUTED, align: "center" });
    if (i < steps.length - 1) {
      s.addText("→", { x: xx + 2.1, y: 3.6, w: 0.3, h: 0.4, fontSize: 18, color: PRIMARY, align: "center", valign: "middle" });
    }
  });

  s.addText("Unlike copilot-style tools that generate without verification, ZylForge enforces physics on every AI output.", { x: M, y: 5.2, w: W - 2 * M, h: 0.5, fontSize: 13, fontFace: FONT_BODY, color: MUTED, italic: true });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 8 — DATA SOVEREIGNTY
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "Sovereignty");
  titleBlock(s, "Nigeria's Data Stays in Nigeria", "Zero cloud dependency. Full IP protection. Complete national control.");
  slideNum(s, 8);

  const points = [
    ["No Cloud Uploads", "All geometry, simulation, and AI inference runs locally — designs never leave the device"],
    ["Tamper-Evident Audit Chain", "Every engineering decision is cryptographically signed with HMAC — no silent modifications"],
    ["Role-Based Authority", "Decision records enforce who can approve, release, and supersede — AI cannot approve"],
    ["Source Fingerprinting", "SHA-256 hashing on every project file — detect any unauthorized modification"],
  ];
  points.forEach((p, i) => {
    const yy = 2.8 + i * 0.95;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: yy, w: W - 2 * M, h: 0.8, fill: { color: CARD_BG }, rectRadius: 0.06 });
    s.addText(p[0], { x: M + 0.25, y: yy + 0.08, w: 3, h: 0.3, fontSize: 14, fontFace: FONT_BODY, color: ACCENT, bold: true });
    s.addText(p[1], { x: M + 0.25, y: yy + 0.4, w: W - 2 * M - 0.5, h: 0.3, fontSize: 12, fontFace: FONT_BODY, color: MUTED });
  });

  s.addText("Critical for defence, aerospace, and national security applications.", { x: M, y: 6.5, w: W - 2 * M, h: 0.4, fontSize: 14, fontFace: FONT_BODY, color: PRIMARY, bold: true });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 9 — EDUCATION ENGINE
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = lightSlide();
  sectionTag(s, "Education", false);
  titleBlock(s, "Built-In Engineering Academy", "From classroom to workshop — ZylForge teaches while it designs.", false);
  slideNum(s, 9);

  // BUILT / ROADMAP labelled per line. The tutoring engine is genuinely strong;
  // two of the five items were previously overstated and are now marked honestly.
  const features = [
    ["Socratic AI Tutoring — BUILT", "A deterministic kernel gate asks exactly ONE question at a time and runs entirely offline — guidance, never answers"],
    ["Progress Tracking — BUILT", "kernelTask verifies hands-on work against the real geometry kernel; progressStore records competency and badges natively"],
    ["Project-Based Learning — BUILT", "Students work on real .zylforge.json projects from day one — not toy exercises"],
    ["Instructor AI Controls — BUILT", "Kernel-enforced assist tiers (full autonomy → guided → hint-only → locked); every feature's origin is kernel-witnessed, not self-declared"],
    ["Web CAD Sandbox — ROADMAP", "A zero-install browser environment is planned; today the academy runs inside the desktop application"],
  ];
  features.forEach((f, i) => {
    const yy = 2.8 + i * 0.82;
    s.addShape(pres.shapes.RECTANGLE, { x: M, y: yy, w: 0.08, h: 0.65, fill: { color: ACCENT } });
    s.addText(f[0], { x: M + 0.25, y: yy + 0.02, w: 3, h: 0.3, fontSize: 14, fontFace: FONT_BODY, color: TEXT_DARK, bold: true });
    s.addText(f[1], { x: M + 0.25, y: yy + 0.32, w: W - 2 * M - 0.5, h: 0.35, fontSize: 12, fontFace: FONT_BODY, color: "64748B" });
  });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 10 — FOR NARSDA
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "For NARSDA");
  titleBlock(s, "Sovereign Engineering for Nigeria's Space Programme", "Air-gapped, offline-verifiable CAD for satellite components, launch vehicle structures, and ground systems — with FEA on the roadmap.");
  slideNum(s, 10);

  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 2.8, w: (W - 2 * M - 0.3) / 2, h: 3.5, fill: { color: CARD_BG }, rectRadius: 0.08 });
  s.addText("Capabilities for NARSDA", { x: M + 0.25, y: 2.95, w: 5.5, h: 0.35, fontSize: 15, fontFace: FONT_BODY, color: ACCENT, bold: true });
  const leftItems = [
    "STEP interoperability with existing NARSDA CAD archives (ISO 10303)",
    "Launch vehicle and ground-station component design with authored constraints",
    "Kernel-measured geometry: volume, area, mass properties, watertightness",
    "Reproducible SHA-256 part fingerprints — re-derivable offline for verification",
    "Air-gapped operation with a local model; no telemetry, no phone-home",
    "Structural FEA verification: roadmap phase, not shipped today",
  ];
  leftItems.forEach((item, i) => {
    s.addText(item, { x: M + 0.25, y: 3.45 + i * 0.45, w: 5.5, h: 0.4, fontSize: 12, fontFace: FONT_BODY, color: MUTED, bullet: { code: "25AA", indent: 14, color: PRIMARY } });
  });

  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M + (W - 2 * M) / 2 + 0.15, y: 2.8, w: (W - 2 * M - 0.3) / 2, h: 3.5, fill: { color: PRIMARY, transparency: 10 }, rectRadius: 0.08 });
  s.addText("Why ZylForge?", { x: M + (W - 2 * M) / 2 + 0.4, y: 2.95, w: 5.5, h: 0.35, fontSize: 15, fontFace: FONT_BODY, color: ACCENT, bold: true });
  s.addText("NARSDA's satellite and launch vehicle designs are national security assets. ZylForge ensures:\n\n• Zero data leaves the facility\n• Full audit trail for every design decision\n• No dependency on foreign cloud services\n• Works on existing hardware infrastructure\n• AI assistance without data exposure", { x: M + (W - 2 * M) / 2 + 0.4, y: 3.45, w: 5.2, h: 2.8, fontSize: 12, fontFace: FONT_BODY, color: TEXT_LIGHT });

  s.addText("Eagle Rock — Zylvex's open-source aerothermal propulsion suite — complements ZylForge for propulsion analysis.", { x: M, y: 6.6, w: W - 2 * M, h: 0.4, fontSize: 11, fontFace: FONT_BODY, color: MUTED, italic: true });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 11 — FOR DRD
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "For Defence R&D");
  titleBlock(s, "Classified-Grade Engineering Platform", "Air-gapped, audit-logged, and role-controlled — built for defence research environments.");
  slideNum(s, 11);

  const cards = [
    ["Governed Design Authority", "Every release passes a role-gated lifecycle. AI cannot approve or release; with no human role asserted, every transition is denied"],
    ["Cryptographic Audit Trail", "HMAC-signed, SHA-256-linked records keyed from the OS credential vault — forging one requires the key, not just file access"],
    ["Air-Gapped Operation", "A local model runs the full assistive loop with no network path out of the renderer, enforced by content-security policy"],
    ["Analysis Domains — ROADMAP", "Ballistic/composite FEA and thermal analysis are planned phases. The authorisation envelope for them is built; the solvers are not"],
  ];
  cards.forEach((c, i) => {
    const xx = M + (i % 2) * 5.9;
    const yy = 2.8 + Math.floor(i / 2) * 1.8;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: xx, y: yy, w: 5.5, h: 1.55, fill: { color: CARD_BG }, rectRadius: 0.08 });
    s.addText(c[0], { x: xx + 0.2, y: yy + 0.15, w: 5, h: 0.35, fontSize: 14, fontFace: FONT_BODY, color: PRIMARY, bold: true });
    s.addText(c[1], { x: xx + 0.2, y: yy + 0.55, w: 5, h: 0.8, fontSize: 12, fontFace: FONT_BODY, color: MUTED });
  });

  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 6.3, w: W - 2 * M, h: 0.6, fill: { color: "7F1D1D", transparency: 40 }, rectRadius: 0.06 });
  s.addText("SECURITY: ZylForge runs entirely offline. No telemetry. No phone-home. No external dependencies. Every action is audit-logged.", { x: M + 0.2, y: 6.35, w: W - 2 * M - 0.4, h: 0.5, fontSize: 12, fontFace: FONT_BODY, color: "FCA5A5", bold: true, valign: "middle" });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 12 — FOR MILITARY
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "For Nigerian Military");
  titleBlock(s, "Tactical Engineering at the Point of Need", "Deploy ZylForge on field laptops — design and verify without connectivity, with manufacturing output on the roadmap.");
  slideNum(s, 12);

  // Scenario cards
  const scenarios = [
    ["Forward Operating Base", "Field engineers design and measure structural repairs with a local model — no satellite link required"],
    ["Workshop & Maintenance", "Operators receive STEP geometry with a reproducible fingerprint and an authorisation record they can verify offline"],
    ["R&D Laboratory", "Research teams work with a full audit trail and role-controlled release authority"],
    ["Training Academy", "Cadets learn on the same platform used in operations, with hands-on tasks verified by the real geometry kernel"],
  ];
  scenarios.forEach((sc, i) => {
    const yy = 2.8 + i * 0.95;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: yy, w: W - 2 * M, h: 0.8, fill: { color: CARD_BG }, rectRadius: 0.06 });
    s.addText(sc[0], { x: M + 0.25, y: yy + 0.08, w: 2.8, h: 0.3, fontSize: 14, fontFace: FONT_BODY, color: ACCENT, bold: true });
    s.addText(sc[1], { x: M + 3.2, y: yy + 0.08, w: W - 2 * M - 3.5, h: 0.6, fontSize: 12, fontFace: FONT_BODY, color: MUTED });
  });

  s.addText("ZylForge can be pre-loaded on ruggedized laptops and distributed to engineering units nationwide.", { x: M, y: 6.5, w: W - 2 * M, h: 0.4, fontSize: 13, fontFace: FONT_BODY, color: PRIMARY, bold: true });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 13 — FOR NUC / UNIVERSITIES
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = lightSlide();
  sectionTag(s, "For NUC & Universities", false);
  titleBlock(s, "Transforming Engineering Education Nationwide", "From UNILAG to FUTO, ABU to OAU — ZylForge can equip every engineering faculty.", false);
  slideNum(s, 13);

  // Stats row
  statCard(s, M, 2.8, 3.6, 1.4, "FREE", "Student tier — no cost for enrolled engineering students", false);
  statCard(s, M + 4, 2.8, 3.6, 1.4, "$5/mo", "Hobbyist tier — PPP-adjusted for Nigerian market", false);
  statCard(s, M + 8, 2.8, 3.6, 1.4, "1 Platform", "CAD + AI + governed release today; FEA and CAM on the roadmap", false);

  // Benefits list
  s.addText("What NUC Gains:", { x: M, y: 4.5, w: 4, h: 0.35, fontSize: 15, fontFace: FONT_BODY, color: TEXT_DARK, bold: true });
  const benefits = [
    "Standardize engineering curriculum on one platform across all universities",
    "Hands-on coursework verified against the real geometry kernel, not self-reported",
    "Academic integrity: instructor-set AI assist tiers with kernel-witnessed authorship and signed submission attestations",
    "AERI Initiative can equip university labs with open hardware compute nodes",
    "Students graduate with industry-relevant, locally-built software experience",
  ];
  benefits.forEach((b, i) => {
    s.addText(b, { x: M + 0.15, y: 5.0 + i * 0.38, w: W - 2 * M - 0.3, h: 0.35, fontSize: 12, fontFace: FONT_BODY, color: "64748B", bullet: { code: "25AA", indent: 14, color: ACCENT } });
  });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 14 — MANUFACTURING INTELLIGENCE
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "Manufacturing · Roadmap");
  titleBlock(s, "Manufacturing Capability Graph", "Our roadmap for connecting designs to real Nigerian workshops — not generic DFM rules.");
  slideNum(s, 14);

  s.addText("Shipping today: physics-grounded machining reference data (speeds, feeds, depth and width of cut across 8 material families) plus role-gated safety envelopes that cap RPM and feed before any output is authorised. The capability graph below is the roadmap, not a shipped feature.", { x: M, y: 2.5, w: W - 2 * M, h: 0.75, fontSize: 13, fontFace: FONT_BODY, color: MUTED });

  // Roadmap flow — stages 1 and 2 are built; 3 and 4 are planned.
  const flow = [
    ["Design", "BUILT — CAD model with authored constraints, kernel-verified"],
    ["Govern", "BUILT — role-gated safety envelope authorises the output"],
    ["Match", "PLANNED — query surveyed workshop capabilities"],
    ["Manufacture", "PLANNED — machine-specific output for a matched CNC"],
  ];
  flow.forEach((f, i) => {
    const xx = M + i * 3;
    const built = f[1].startsWith("BUILT");
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: xx, y: 3.4, w: 2.7, h: 2, fill: { color: CARD_BG }, rectRadius: 0.08 });
    s.addText(String(i + 1), { x: xx + 0.15, y: 3.5, w: 0.5, h: 0.4, fontSize: 24, fontFace: FONT_TITLE, color: built ? ACCENT : MUTED, bold: true });
    s.addText(f[0], { x: xx + 0.15, y: 3.95, w: 2.4, h: 0.35, fontSize: 14, fontFace: FONT_BODY, color: TEXT_LIGHT, bold: true });
    s.addText(f[1], { x: xx + 0.15, y: 4.35, w: 2.4, h: 0.9, fontSize: 11, fontFace: FONT_BODY, color: MUTED });
    if (i < flow.length - 1) {
      s.addText("→", { x: xx + 2.7, y: 4.0, w: 0.3, h: 0.4, fontSize: 18, color: PRIMARY, align: "center", valign: "middle" });
    }
  });

  s.addText("Lagos, Abuja and Port Harcourt clusters are the intended first survey and deployment targets. The capability data does not exist yet — building it is field work, and we are explicit about that.", { x: M, y: 5.6, w: W - 2 * M, h: 0.55, fontSize: 12, fontFace: FONT_BODY, color: PRIMARY });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 15 — AUDIT & COMPLIANCE
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "Compliance");
  titleBlock(s, "Tamper-Evident Engineering Audit Trail", "A role-gated decision lifecycle, an HMAC-signed audit chain, and geometry-bound approval tokens — each verifiable offline.");
  slideNum(s, 15);

  // Decision state machine
  s.addText("Engineering Decision Lifecycle:", { x: M, y: 2.8, w: 5, h: 0.35, fontSize: 14, fontFace: FONT_BODY, color: ACCENT, bold: true });
  const states = ["DRAFT", "SUBMITTED", "APPROVED", "RELEASED", "SUPERSEDED"];
  states.forEach((st, i) => {
    const xx = M + i * 2.4;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: xx, y: 3.3, w: 2.1, h: 0.7, fill: { color: i === 2 ? PRIMARY : CARD_BG }, rectRadius: 0.06 });
    s.addText(st, { x: xx, y: 3.3, w: 2.1, h: 0.7, fontSize: 12, fontFace: FONT_BODY, color: TEXT_LIGHT, bold: true, align: "center", valign: "middle" });
    if (i < states.length - 1) {
      s.addText("→", { x: xx + 2.1, y: 3.3, w: 0.3, h: 0.7, fontSize: 14, color: MUTED, align: "center", valign: "middle" });
    }
  });

  // Compliance features. Every line here is backed by a named implementation and
  // a passing test; nothing is stated more strongly than the code supports.
  const features = [
    ["HMAC Audit Chain", "Each audit record is SHA-256 linked to its predecessor AND bound with an HMAC keyed from the OS credential vault — forging one needs the key, not just file access"],
    ["Role-Based Authority", "AI cannot approve or release — with no human role asserted, every transition is denied outright"],
    ["Geometry-Bound Approval", "Approval tokens are HMAC-signed over the plan, source intent, and geometry parameter hashes, so a token cannot be replayed onto different geometry"],
    ["Reproducible Fingerprint", "SHA-256 over the source STEP bytes; exports are byte-reproducible, so an institution can independently re-derive and compare"],
    ["Standards Reference Data", "Ships ISO 2768 and ASME Y14.5 tolerance data and ISO 10303 (STEP) interchange. Standards-conformance checking is roadmap, not shipped"],
  ];
  features.forEach((f, i) => {
    const yy = 4.25 + i * 0.62;
    s.addText(f[0], { x: M + 0.2, y: yy, w: 2.8, h: 0.3, fontSize: 12, fontFace: FONT_BODY, color: TEXT_LIGHT, bold: true });
    s.addText(f[1], { x: M + 3.2, y: yy, w: W - 2 * M - 3.5, h: 0.55, fontSize: 10.5, fontFace: FONT_BODY, color: MUTED });
    if (i < features.length - 1) hairlineSep(s, M + 0.2, yy + 0.5, W - 2 * M - 0.4);
  });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 16 — PRICING
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = lightSlide();
  sectionTag(s, "Pricing", false);
  titleBlock(s, "PPP-Adjusted Pricing for Nigeria", "World-class engineering tools at prices designed for emerging markets.", false);
  slideNum(s, 16);

  const tiers = [
    ["Student", "FREE", "Full CAD and AI access for enrolled students", "No cost barrier to engineering education"],
    ["Hobbyist", "$5–20/mo", "Individual makers, small workshops, startups", "Affordable entry for Nigeria's maker community"],
    ["Professional", "$20–80/mo", "Full-time engineers, manufacturing SMEs", "PPP-adjusted — fraction of SolidWorks cost"],
    ["Enterprise", "Custom", "Government agencies, military, universities", "Volume licensing, deployment support, SLA"],
  ];
  tiers.forEach((t, i) => {
    const yy = 2.8 + i * 1.0;
    const isEnterprise = i === 3;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: yy, w: W - 2 * M, h: 0.85, fill: { color: isEnterprise ? "EFF6FF" : CARD_LIGHT }, rectRadius: 0.06, line: isEnterprise ? { color: "3B82F6", width: 1.5 } : undefined });
    s.addText(t[0], { x: M + 0.25, y: yy + 0.1, w: 1.8, h: 0.3, fontSize: 15, fontFace: FONT_BODY, color: TEXT_DARK, bold: true });
    s.addText(t[1], { x: M + 2.2, y: yy + 0.1, w: 1.5, h: 0.3, fontSize: 15, fontFace: FONT_BODY, color: PRIMARY, bold: true });
    s.addText(t[2], { x: M + 3.8, y: yy + 0.1, w: 3.5, h: 0.3, fontSize: 12, fontFace: FONT_BODY, color: TEXT_DARK });
    s.addText(t[3], { x: M + 3.8, y: yy + 0.42, w: 5, h: 0.3, fontSize: 11, fontFace: FONT_BODY, color: "64748B" });
  });

  s.addText("SolidWorks costs $4,000+/year. ZylForge Professional delivers comparable capability at 80% less.", { x: M, y: 6.7, w: W - 2 * M, h: 0.4, fontSize: 13, fontFace: FONT_BODY, color: TEXT_DARK, bold: true });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 17 — COMPETITIVE ADVANTAGE
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "Comparison");
  titleBlock(s, "ZylForge vs. Global Alternatives", "Why settle for foreign tools when Nigeria can own its engineering infrastructure?");
  slideNum(s, 17);

  // Table header
  const hdr = ["Capability", "ZylForge", "SolidWorks", "Fusion 360", "Onshape"];
  const hdrX = [M, M + 2.8, M + 5.3, M + 7.3, M + 9.3];
  const hdrW = [2.6, 2.3, 1.8, 1.8, 1.8];
  hdr.forEach((h, i) => {
    s.addText(h, { x: hdrX[i], y: 2.7, w: hdrW[i], h: 0.4, fontSize: 12, fontFace: FONT_BODY, color: i === 1 ? ACCENT : MUTED, bold: true, align: "center" });
  });
  hairlineSep(s, M, 3.1, W - 2 * M);

  const rows = [
    ["Offline operation", "Yes", "Partial", "No", "No"],
    ["AI + kernel verification", "Yes", "No", "Basic", "No"],
    ["HMAC audit trail", "Yes", "No", "No", "No"],
    ["Geometry-bound approval", "Yes", "No", "No", "No"],
    ["Nigerian pricing", "Yes", "No", "No", "No"],
    ["Local AI (Ollama)", "Yes", "No", "No", "No"],
    ["Integrated CAM", "Roadmap", "Add-on", "Yes", "Add-on"],
    ["Structural FEA", "Roadmap", "Add-on", "Yes", "Add-on"],
    ["Education platform", "Built-in", "Separate", "Separate", "No"],
    ["Data sovereignty", "Full", "Partial", "None", "None"],
  ];
  rows.forEach((r, i) => {
    const yy = 3.2 + i * 0.4;
    r.forEach((cell, j) => {
      const color =
        j === 0
          ? TEXT_LIGHT
          : cell === "Yes"
            ? PRIMARY
            : cell === "No"
              ? "EF4444"
              : MUTED;
      s.addText(cell, { x: hdrX[j], y: yy, w: hdrW[j], h: 0.36, fontSize: 11, fontFace: FONT_BODY, color, align: "center", valign: "middle" });
    });
    if (i < rows.length - 1) hairlineSep(s, M, yy + 0.35, W - 2 * M);
  });

  s.addText("Competitor capabilities and pricing as published at the time of writing; verify before quoting externally.", { x: M, y: 7.0, w: W - 2 * M, h: 0.3, fontSize: 9, fontFace: FONT_BODY, color: MUTED, italic: true });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 18 — ROADMAP
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "Roadmap");
  titleBlock(s, "Development Roadmap", "From verified vertical slice to full engineering ecosystem.");
  slideNum(s, 18);

  const phases = [
    ["Phase 1", "Geometry Kernel", "OCCT 8.0, STEP, constraints, decisions", "VERIFIED", true],
    ["Phase 2", "AI Runtime", "Provider inference, provenance, local models", "IN PROGRESS", false],
    ["Phase 3", "Manufacturing", "Capability graph, DFM, cost estimation", "PLANNED", false],
    ["Phase 4", "Cross-Platform", "WebAssembly, mobile, MR/XR interfaces", "PLANNED", false],
    ["Phase 5", "Ecosystem", "Marketplace, community, SDK, education", "PLANNED", false],
  ];
  phases.forEach((p, i) => {
    const yy = 2.8 + i * 0.85;
    const isVerified = p[4];
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: yy, w: W - 2 * M, h: 0.7, fill: { color: isVerified ? "064E3B" : CARD_BG }, rectRadius: 0.06 });
    s.addText(p[0], { x: M + 0.2, y: yy + 0.1, w: 1.2, h: 0.5, fontSize: 13, fontFace: FONT_BODY, color: ACCENT, bold: true, valign: "middle" });
    s.addText(p[1], { x: M + 1.5, y: yy + 0.1, w: 2.5, h: 0.5, fontSize: 13, fontFace: FONT_BODY, color: TEXT_LIGHT, bold: true, valign: "middle" });
    s.addText(p[2], { x: M + 4.2, y: yy + 0.1, w: 5, h: 0.5, fontSize: 12, fontFace: FONT_BODY, color: MUTED, valign: "middle" });
    const statusColor = p[3] === "VERIFIED" ? "34D399" : (p[3] === "IN PROGRESS" ? ACCENT : MUTED);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: W - 2.5, y: yy + 0.15, w: 1.8, h: 0.4, fill: { color: statusColor, transparency: 80 }, rectRadius: 0.04 });
    s.addText(p[3], { x: W - 2.5, y: yy + 0.15, w: 1.8, h: 0.4, fontSize: 10, fontFace: FONT_BODY, color: statusColor, bold: true, align: "center", valign: "middle" });
  });

  s.addText("Phase 1 is fully verified: 202 Rust tests + 369 frontend tests passing. Real OCCT geometry, not mocks.", { x: M, y: 6.8, w: W - 2 * M, h: 0.4, fontSize: 12, fontFace: FONT_BODY, color: PRIMARY });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 19 — THE ASK
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  sectionTag(s, "Partnership");
  titleBlock(s, "The Ask: Partner with Zylvex", "Let's build Nigeria's sovereign engineering infrastructure together.");
  slideNum(s, 19);

  const asks = [
    ["NARSDA", "Pilot ZylForge for satellite component design in your engineering division. Co-develop aerospace-specific constraint libraries."],
    ["DRD", "Deploy ZylForge in classified R&D environments. Collaborate on defence-specific material databases and manufacturing workflows."],
    ["Military", "Equip engineering corps with ZylForge on ruggedized laptops. Integrate into military engineering training academies."],
    ["NUC", "Adopt ZylForge as the standard engineering platform across Nigerian universities. Launch the AERI Initiative in 10 universities."],
  ];
  asks.forEach((a, i) => {
    const yy = 2.8 + i * 1.0;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: yy, w: W - 2 * M, h: 0.85, fill: { color: CARD_BG }, rectRadius: 0.06 });
    s.addText(a[0], { x: M + 0.25, y: yy + 0.1, w: 2, h: 0.65, fontSize: 16, fontFace: FONT_BODY, color: ACCENT, bold: true, valign: "middle" });
    s.addText(a[1], { x: M + 2.5, y: yy + 0.1, w: W - 2 * M - 2.8, h: 0.65, fontSize: 13, fontFace: FONT_BODY, color: MUTED, valign: "middle" });
  });

  s.addText("We are seeking pilot partnerships with each institution to demonstrate ZylForge's capabilities in real operational environments.", { x: M, y: 6.5, w: W - 2 * M, h: 0.5, fontSize: 14, fontFace: FONT_BODY, color: TEXT_LIGHT, italic: true });
})();

// ═══════════════════════════════════════════════════════════════════════
// SLIDE 20 — CONTACT / CLOSING
// ═══════════════════════════════════════════════════════════════════════
(() => {
  const s = darkSlide();
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.12, h: H, fill: { color: PRIMARY } });
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: H - 0.06, w: W, h: 0.06, fill: { color: ACCENT } });

  s.addText("Thank You", { x: M + 0.3, y: 1.2, w: 8, h: 1, fontSize: 52, fontFace: FONT_TITLE, color: TEXT_LIGHT, bold: true });
  s.addText("Let's build Nigeria's engineering future — together.", { x: M + 0.3, y: 2.3, w: 8, h: 0.6, fontSize: 20, fontFace: FONT_BODY, color: MUTED });

  hairlineSep(s, M + 0.3, 3.2, 5);

  const contact = [
    ["Zylvex Technologies Ltd", ""],
    ["Website", "www.zylvex.tech"],
    ["ZylForge", "www.zylforge.com"],
    ["Email", "contact@zylvex.tech"],
    ["HQ", "4B5, Bonny Islands, Rivers State, Nigeria"],
  ];
  contact.forEach((c, i) => {
    const yy = 3.5 + i * 0.5;
    if (c[1]) {
      s.addText(c[0], { x: M + 0.3, y: yy, w: 2.2, h: 0.4, fontSize: 14, fontFace: FONT_BODY, color: MUTED });
      s.addText(c[1], { x: M + 2.8, y: yy, w: 5, h: 0.4, fontSize: 14, fontFace: FONT_BODY, color: TEXT_LIGHT });
    } else {
      s.addText(c[0], { x: M + 0.3, y: yy, w: 6, h: 0.4, fontSize: 16, fontFace: FONT_BODY, color: PRIMARY, bold: true });
    }
  });

  s.addText("The Operating System for Physical Creation", { x: M + 0.3, y: 6.2, w: 8, h: 0.5, fontSize: 16, fontFace: FONT_BODY, color: ACCENT, italic: true });
  s.addText("Confidential  —  Zylvex Technologies Ltd © 2026", { x: M + 0.3, y: 6.7, w: 8, h: 0.4, fontSize: 11, fontFace: FONT_BODY, color: MUTED });
})();

// ─── WRITE ───────────────────────────────────────────────────────────
pres.writeFile({ fileName: "C:\\Projects\\zylforge-mr\\ZylForge_Nigeria_Gov_Pitch.pptx" })
  .then(() => console.log("DONE: ZylForge_Nigeria_Gov_Pitch.pptx"))
  .catch(err => console.error("ERROR:", err));

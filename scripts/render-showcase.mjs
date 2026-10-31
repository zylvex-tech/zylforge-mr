#!/usr/bin/env node
// render-showcase.mjs — README front-page media from REAL kernel meshes.
//
// Input: docs/media/quick-parts/mesh/<id>.json (tessellated ShapeData written
// by `cargo run -p zylforge-kernel --example export_quick_parts`).
// Output (docs/media/showcase/):
//   * aspect-<name>.svg  — one still per product aspect, each rendered from a
//     real part: modelling (drilled plate), measurement/truth (spacer tube,
//     section annotation), education (flange), CAM/manufacturing (stepped
//     shaft), assemblies (bearing block).
//   * turntable-<id>.svg — SMIL keyframe animation (360° azimuth sweep), the
//     "short animations of ZylForge" the README front page embeds. Pure SVG
//     — no JavaScript, no video codec, renders in any markdown viewer that
//     shows SVG, including GitHub's <img> pipeline.
//
// Rendering discipline (inherited from render-quick-parts.mjs): orthographic
// axonometric projection of the OCCT tessellation, painter's-algorithm
// triangle sort, Lambert flat shading. No artistic licence — every polygon
// is a triangle the kernel tessellated.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, "..");
const meshDir = join(repoRoot, "docs", "media", "quick-parts", "mesh");
const outDir = join(repoRoot, "docs", "media", "showcase");
const animDir = join(repoRoot, "docs", "media", "animations");
mkdirSync(outDir, { recursive: true });
mkdirSync(animDir, { recursive: true });

// ── projection + shading (same math as render-quick-parts) ──────────────────

function project([x, y, z], axDeg, elDeg) {
  const a = (axDeg * Math.PI) / 180;
  const e = (elDeg * Math.PI) / 180;
  const x1 = x * Math.cos(a) - y * Math.sin(a);
  const y1 = x * Math.sin(a) + y * Math.cos(a);
  const y2 = y1 * Math.cos(e) - z * Math.sin(e);
  const z2 = y1 * Math.sin(e) + z * Math.cos(e);
  return { px: x1, py: -y2, depth: z2 };
}

function shade(normal, light) {
  const len = Math.hypot(normal[0], normal[1], normal[2]) || 1;
  const d = Math.max(0, (normal[0] * light[0] + normal[1] * light[1] + normal[2] * light[2]) / len);
  const base = [0x00, 0xd4, 0xc8];
  const ambient = 0.35;
  const k = ambient + (1 - ambient) * d;
  return `rgb(${Math.round(base[0] * k)},${Math.round(base[1] * k)},${Math.round(base[2] * k)})`;
}

// ── frame renderer (one projection → SVG body) ───────────────────────────────

function frameBody(mesh, ax, el, { size = 460 } = {}) {
  const { vertices, indices, normals } = mesh;
  const projected = vertices.map((v) => project(v, ax, el));
  const triangles = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = projected[indices[i]];
    const b = projected[indices[i + 1]];
    const c = projected[indices[i + 2]];
    // Back-face culling in screen space: skip interior triangles.
    const area2 = (b.px - a.px) * (c.py - a.py) - (c.px - a.px) * (b.py - a.py);
    if (area2 <= 0) continue;
    const depth = (a.depth + b.depth + c.depth) / 3;
    const n = normals[indices[i]] ?? [0, 0, 1];
    triangles.push({ a, b, c, depth, fill: shade(n, [0.4, -0.7, -0.6]) });
  }
  triangles.sort((p, q) => q.depth - p.depth);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of projected) {
    minX = Math.min(minX, p.px); minY = Math.min(minY, p.py);
    maxX = Math.max(maxX, p.px); maxY = Math.max(maxY, p.py);
  }
  const scale = (size * 0.82) / Math.max(maxX - minX, maxY - minY, 1e-9);
  const ox = size / 2 - ((minX + maxX) / 2) * scale;
  const oy = size / 2 - ((minY + maxY) / 2) * scale;
  const pt = (p) => `${(p.px * scale + ox).toFixed(1)},${(p.py * scale + oy).toFixed(1)}`;
  return triangles
    .map((t) => `<polygon points="${pt(t.a)} ${pt(t.b)} ${pt(t.c)}" fill="${t.fill}" stroke="rgba(2,10,14,0.35)" stroke-width="0.4"/>`)
    .join("\n");
}

function svgDoc(body, size, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${title}">
<rect width="${size}" height="${size}" fill="#0b0f16"/>
${body}
</svg>`;
}

// ── stills: one per product aspect ───────────────────────────────────────────

const ASPECTS = [
  { file: "aspect-modelling", mesh: "drilled-plate", ax: 40, el: 32, title: "Parametric modelling — drilled plate (real OCCT tessellation)" },
  { file: "aspect-measurement", mesh: "spacer-tube", ax: 30, el: 28, title: "Kernel-measured truth — spacer tube" },
  { file: "aspect-education", mesh: "flange", ax: 45, el: 35, title: "Learning studio — flange lesson specimen" },
  { file: "aspect-manufacturing", mesh: "stepped-shaft", ax: 25, el: 20, title: "CAM / manufacturing — stepped shaft" },
  { file: "aspect-assembly", mesh: "bearing-block", ax: 50, el: 30, title: "Assemblies — bearing block" },
  { file: "aspect-interoperability", mesh: "corner-bracket", ax: 38, el: 30, title: "Interoperability — corner bracket (STEP/IGES ↔ STL/OBJ/glTF/DXF/SVG/3MF)" },
];

function labelOverlay(size, title, sub) {
  const y = size - 18;
  return `<text x="16" y="${y - 16}" fill="#e6f1f5" font-family="Inter, Segoe UI, sans-serif" font-size="15" font-weight="700">${title}</text>
<text x="16" y="${y}" fill="#8aa3b0" font-family="Inter, Segoe UI, sans-serif" font-size="11">${sub}</text>`;
}

for (const aspect of ASPECTS) {
  const mesh = JSON.parse(readFileSync(join(meshDir, `${aspect.mesh}.json`), "utf8")).mesh;
  const body = frameBody(mesh, aspect.ax, aspect.el, { size: 520 });
  const label = labelOverlay(
    520,
    aspect.title.split("—")[0].trim(),
    `${aspect.title.split("—")[1]?.trim() ?? ""} · measured by the ZylForge kernel`,
  );
  writeFileSync(join(outDir, `${aspect.file}.svg`), svgDoc(`${body}\n${label}`, 520, aspect.title));
  console.log(`wrote ${aspect.file}.svg`);
}

// ── turntables: SMIL azimuth sweep (the "short animations") ──────────────────
//
// Scheme: one <g> per frame; frame f is visible only during its slot
// [f·dur, (f+1)·dur). A single <animate> drives the cycle; each frame has
// one `set visible` at its slot start (fill=freeze) and one `set hidden` at
// the NEXT slot's start, both relative to the master animate's begin so the
// loop repeats deterministically. Static fallback: viewers without SMIL show
// frame 0 (the default-visible first frame) — a valid still.

function turntable(mesh, id, { size = 480, frames = 12, ms = 4800 } = {}) {
  const durSec = ms / frames / 1000;
  const dur = `${durSec.toFixed(2)}s`;
  const bodies = [];
  for (let f = 0; f < frames; f += 1) {
    const ax = f * (360 / frames);
    const body = frameBody(mesh, ax, 32, { size });
    bodies.push(
      `<g id="frame-${id}-${f}" visibility="${f === 0 ? "visible" : "hidden"}">
${body}
</g>`,
    );
  }
  const sets = [];
  for (let f = 0; f < frames; f += 1) {
    const beginAt = `${(f * durSec).toFixed(2)}s`;
    // Visible at slot start, every cycle (repeatEvent-free: offset from the
    // document begin, and the LAST frame's hide wraps to the cycle length).
    sets.push(
      `<set href="#frame-${id}-${f}" attributeName="visibility" to="visible" begin="${beginAt};${beginAt}" dur="${dur}" fill="freeze"/>`,
    );
    const nextAt = `${(((f + 1) % frames) * durSec).toFixed(2)}s`;
    sets.push(
      `<set href="#frame-${id}-${f}" attributeName="visibility" to="hidden" begin="${nextAt};${nextAt}" dur="0.01s" fill="freeze"/>`,
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Turntable animation of ${id} (real kernel mesh)">
<rect width="${size}" height="${size}" fill="#0b0f16"/>
${bodies.join("\n")}
${sets.join("\n")}
<text x="16" y="${size - 16}" fill="#8aa3b0" font-family="Inter, Segoe UI, sans-serif" font-size="11">${id} — turntable, real kernel tessellation</text>
</svg>`;
}

// Every part turns: six SMIL turntables in docs/media/animations/ (the
// sorted animations home; an index README lives beside them).
const ANIMATED = [
  "drilled-plate",
  "spacer-tube",
  "bearing-block",
  "flange",
  "stepped-shaft",
  "corner-bracket",
];
for (const id of ANIMATED) {
  const mesh = JSON.parse(readFileSync(join(meshDir, `${id}.json`), "utf8")).mesh;
  writeFileSync(join(animDir, `turntable-${id}.svg`), turntable(mesh, id));
  console.log(`wrote animations/turntable-${id}.svg`);
}

console.log("showcase media complete (stills in showcase/, turntables in animations/)");

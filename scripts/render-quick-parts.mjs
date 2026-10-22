#!/usr/bin/env node
// render-quick-parts.mjs — render the Quick Parts catalogue SVGs from REAL
// kernel meshes. Input: docs/media/quick-parts/mesh/<id>.json files written by
// `cargo run -p zylforge-kernel --example export_quick_parts` (tessellated
// ShapeData). Output: one SVG per part + a combined catalog grid SVG.
//
// Rendering: orthographic axonometric projection of the OCCT tessellation,
// painter's-algorithm triangle sort, Lambert flat shading. No artistic
// licence — every polygon is a triangle the kernel tessellated.

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, "..");
const meshDir = join(repoRoot, "docs", "media", "quick-parts", "mesh");
const outDir = join(repoRoot, "docs", "media", "quick-parts");

const LABELS = {
  "drilled-plate": "Drilled Plate",
  "bearing-block": "Bearing Block",
  flange: "Flange",
  "stepped-shaft": "Stepped Shaft",
  "corner-bracket": "Corner Bracket",
  "spacer-tube": "Spacer Tube",
};

// Camera: rotate +Z up scene into a classic 3/4 view, then project XY.
// ax = azimuth (deg), el = elevation (deg).
function project([x, y, z], ax, el) {
  const a = (ax * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  const x1 = x * Math.cos(a) - y * Math.sin(a);
  const y1 = x * Math.sin(a) + y * Math.cos(a);
  const y2 = y1 * Math.cos(e) - z * Math.sin(e);
  const z2 = y1 * Math.sin(e) + z * Math.cos(e);
  return { px: x1, py: -y2, depth: z2 };
}

function rotateNormal([x, y, z], ax, el) {
  return project([x, y, z], ax, el); // same rotation, projection part is harmless for shading
}

function shade(normal, light) {
  const len = Math.hypot(normal[0], normal[1], normal[2]) || 1;
  const d = Math.max(
    0,
    (normal[0] * light[0] + normal[1] * light[1] + normal[2] * light[2]) / len,
  );
  // Base: ZylForge teal; ambient floor keeps silhouette faces readable.
  const base = [0x00, 0xd4, 0xc8];
  const ambient = 0.35;
  const k = ambient + (1 - ambient) * d;
  return `rgb(${Math.round(base[0] * k)},${Math.round(base[1] * k)},${Math.round(base[2] * k)})`;
}

function renderSvg(mesh, { size = 460, ax = 40, el = 35 } = {}) {
  const { vertices, indices, normals, face_ids } = mesh;
  const projected = vertices.map((v) => project(v, ax, el));

  // Per-triangle world->camera normal (same rotation as the projection).
  const triNormal = [];
  for (let t = 0; t < indices.length; t += 3) {
    const n = normals[indices[t]] ?? [0, 0, 1];
    triNormal.push(rotateNormal(n, ax, el));
  }

  // Backface culling: with outward normals, a triangle faces the camera when
  // its rotated normal points AGAINST the view axis (negative depth half).
  // For closed solids this halves the polygon count and removes interior
  // walls from the depth fight.
  const visible = [];
  for (let t = 0; t < indices.length; t += 3) {
    if (triNormal[t / 3].depth < 1e-9) continue;
    visible.push(t);
  }

  // Group visible triangles by B-rep FACE. Sorting at face granularity is the
  // actual fix for streaking: OCCT tessellates a flat face as long fan
  // triangles whose centroids interleave with other faces' under per-triangle
  // sorting, but a face is a contiguous patch — all its triangles share one
  // depth band and one flat shade.
  const faces = new Map();
  for (const t of visible) {
    const id = face_ids[t] ?? -1;
    if (!faces.has(id)) faces.set(id, []);
    faces.get(id).push(t);
  }

  const lightAx = (ax - 40) * (Math.PI / 180);
  const light = [Math.cos(lightAx), Math.sin(lightAx), 0.9];

  const faceEntries = [...faces.entries()].map(([id, list]) => {
    let sum = 0;
    for (const t of list) {
      const a = projected[indices[t]];
      const b = projected[indices[t + 1]];
      const c = projected[indices[t + 2]];
      sum += (a.depth + b.depth + c.depth) / 3;
    }
    const centroidDepth = sum / list.length;
    const n = normals[indices[list[0]]] ?? [0, 0, 1];
    return { id, list, centroidDepth, fill: shade(n, light) };
  });
  faceEntries.sort((p, q) => p.centroidDepth - q.centroidDepth); // far faces first

  const xs = projected.map((p) => p.px);
  const ys = projected.map((p) => p.py);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const pad = size * 0.12;
  const scale = (size - 2 * pad) / span;
  const toX = (px) => (pad + (px - minX) * scale).toFixed(2);
  const toY = (py) => (pad + (py - minY) * scale).toFixed(2);

  const body = faceEntries
    .map((face) =>
      face.list
        .map((t) => {
          const a = projected[indices[t]];
          const b = projected[indices[t + 1]];
          const c = projected[indices[t + 2]];
          const area2 = (b.px - a.px) * (c.py - a.py) - (c.px - a.px) * (b.py - a.py);
          if (Math.abs(area2) < 1e-9) return null;
          // One polygon PER TRIANGLE (a face's triangles joined into a single
          // path self-intersect and the fill rule shreds it), all sharing the
          // face's uniform fill so a flat face renders as one clean shade.
          // Stroke in the fill colour closes hairline seams.
          return `<polygon points="${toX(a.px)},${toY(a.py)} ${toX(b.px)},${toY(b.py)} ${toX(c.px)},${toY(c.py)}" fill="${face.fill}" stroke="${face.fill}" stroke-width="0.5" stroke-linejoin="round"/>`;
        })
        .filter(Boolean)
        .join("\n  "),
    )
    .filter(Boolean)
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img">
  ${body}
</svg>
`;
}

function labelled(svg, label) {
  return svg.replace(
    "</svg>",
    `  <text x="230" y="440" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="17" font-weight="600" fill="#1f2937">${label}</text>
</svg>
`,
  );
}

function card(svg, label, x, y) {
  const inner = svg.replace(/^<svg[^>]*>/, "").replace("</svg>", "");
  return `<g transform="translate(${x},${y})">
  <rect x="0" y="0" width="460" height="460" rx="14" fill="#f6f8fa"/>
  ${inner}
  <text x="230" y="437" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="17" font-weight="600" fill="#1f2937">${label}</text>
</g>`;
}

const files = readdirSync(meshDir).filter((f) => f.endsWith(".json"));
if (files.length === 0) {
  console.error("no mesh JSON files found — run export_quick_parts first");
  process.exit(1);
}

const cards = [];
for (const file of files.sort()) {
  const id = file.replace(/\.json$/, "");
  const shape = JSON.parse(readFileSync(join(meshDir, file), "utf8"));
  if (!shape.mesh || !Array.isArray(shape.mesh.vertices) || shape.mesh.vertices.length === 0) {
    console.error(`${id}: mesh missing or empty — skipping`);
    continue;
  }
  const svg = renderSvg(shape.mesh);
  writeFileSync(join(outDir, `${id}.svg`), labelled(svg, LABELS[id] ?? id));
  cards.push([id, svg]);
  console.log(`${id}: ${shape.mesh.indices.length / 3} triangles, volume ${shape.volume_mm3.toFixed(1)} mm^3 -> ${id}.svg`);
}

// Combined 3×2 catalogue grid.
const cols = 3;
const cardW = 460;
const rows = Math.ceil(cards.length / cols);
const grid = cards
  .map(([id, svg], index) => {
    const x = (index % cols) * cardW;
    const y = Math.floor(index / cols) * cardW;
    return card(svg, LABELS[id] ?? id, x, y);
  })
  .join("\n");
const catalog = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols * cardW} ${rows * cardW}" width="${cols * cardW}" height="${rows * cardW}" role="img">
${grid}
</svg>
`;
writeFileSync(join(outDir, "catalog.svg"), catalog);
console.log(`catalog.svg: ${cards.length} parts in a ${cols}x${rows} grid`);

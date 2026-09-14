// pbrMaterials — PBR materials, procedural IBL, and stage helpers for the
// ZylForge real-time viewport.
//
// Every physically-based-rendering decision lives here (renderer tone mapping,
// image-based lighting, the metal/roughness material set, the shadow-catching
// stage, and the teal selection glow) so the scene lifecycle hook stays focused
// on lifecycle.
//
// OFFLINE BY DESIGN: nothing here fetches an external asset. The environment
// map is generated procedurally at runtime from three's bundled
// `RoomEnvironment` via `PMREMGenerator`, so reflections work with no HDR/EXR
// files present.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** ZylForge viewport palette — cool graphite/steel with a teal accent. */
export const VIEWPORT_BRAND = {
  /** Background graphite tones (also mirrored in ThreeViewport.css). */
  graphite: 0x06090f,
  graphiteAlt: 0x09090b,
  /** Neutral steel/aluminium base colour for shaded solids. */
  steel: 0x8f9bad,
  /** Crisp edge line colour drawn over the shaded mesh. */
  edge: 0x0d1420,
  /** Selection accent — brand teal. */
  teal: 0x00d4c8,
} as const;

/** Teal used for selection glow overlays. */
export const SELECTION_TEAL = VIEWPORT_BRAND.teal;

/**
 * Engineering material family → PBR appearance. This is the single seam where a
 * chosen engineering material would later drive the shaded look: extend or swap
 * the table and the renderer picks it up with no other changes.
 */
export type MaterialFamily =
  | "default"
  | "steel"
  | "stainless"
  | "aluminium"
  | "titanium"
  | "brass"
  | "copper"
  | "plastic";

export type PbrParams = {
  /** Base colour as a 0xRRGGBB hex integer. */
  color: number;
  metalness: number;
  roughness: number;
};

const FAMILY_PARAMS: Record<MaterialFamily, PbrParams> = {
  default: { color: VIEWPORT_BRAND.steel, metalness: 0.65, roughness: 0.35 },
  steel: { color: 0x8b93a1, metalness: 0.78, roughness: 0.33 },
  stainless: { color: 0xaab2bd, metalness: 0.82, roughness: 0.28 },
  aluminium: { color: 0xbcc3cc, metalness: 0.7, roughness: 0.38 },
  titanium: { color: 0x9a9ba1, metalness: 0.72, roughness: 0.42 },
  brass: { color: 0xc9a24b, metalness: 0.85, roughness: 0.3 },
  copper: { color: 0xc07b52, metalness: 0.9, roughness: 0.28 },
  plastic: { color: 0x9fb3c8, metalness: 0.05, roughness: 0.55 },
};

/** Look up the PBR params for a material family (falls back to `default`). */
export function pbrParamsForFamily(family: MaterialFamily = "default"): PbrParams {
  return FAMILY_PARAMS[family] ?? FAMILY_PARAMS.default;
}

/** Apply the ZylForge PBR render pipeline settings to a renderer. */
export function configureRendererPBR(renderer: THREE.WebGLRenderer): void {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

export type ViewportEnvironment = { texture: THREE.Texture; dispose: () => void };

/**
 * Bake a procedural image-based-lighting environment from three's bundled
 * `RoomEnvironment`. No files are fetched — the map is generated on the GPU at
 * runtime. Assign `.texture` to `scene.environment`; call `.dispose()` on
 * teardown to free the render target.
 */
export function createViewportEnvironment(renderer: THREE.WebGLRenderer): ViewportEnvironment {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const renderTarget = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  return { texture: renderTarget.texture, dispose: () => renderTarget.dispose() };
}

export type ViewportLightRig = {
  hemi: THREE.HemisphereLight;
  key: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  rim: THREE.DirectionalLight;
};

/**
 * Studio rig tuned so a metal part reads as metal against the procedural IBL:
 *   * hemisphere — subtle cool-sky/graphite-ground ambient term,
 *   * key — the single shadow caster (crisp specular + contact shadow),
 *   * fill — soft cool bounce to open the shadow side,
 *   * rim — teal back light for edge definition.
 * Directions are set by the caller; the key light is re-framed per model via
 * `frameKeyLight` so its shadow frustum tracks the geometry.
 */
export function createLightRig(): ViewportLightRig {
  const hemi = new THREE.HemisphereLight(0xdce8ff, 0x0a0d13, 0.35);

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;

  const fill = new THREE.DirectionalLight(0x9ec5ff, 0.55);
  const rim = new THREE.DirectionalLight(VIEWPORT_BRAND.teal, 0.7);

  return { hemi, key, fill, rim };
}

/** Get the postprocessing environment intensity for a material family. */
export function envIntensityForFamily(family: MaterialFamily = "default"): number {
  // Metals get stronger reflections; plastics get diffuse.
  switch (family) {
    case "steel":
    case "stainless":
      return 1.2;
    case "aluminium":
    case "titanium":
      return 1.1;
    case "brass":
    case "copper":
      return 1.3;
    case "plastic":
      return 0.6;
    default:
      return 1.0;
  }
}

/** Position the key light + its shadow frustum to enclose the framed model. */
export function frameKeyLight(
  key: THREE.DirectionalLight,
  center: readonly [number, number, number],
  radius: number,
): void {
  const d = Math.max(radius, 1);
  key.position.set(center[0] + d * 1.4, center[1] - d * 1.2, center[2] + d * 2.4);
  key.target.position.set(center[0], center[1], center[2]);
  key.target.updateMatrixWorld();

  const cam = key.shadow.camera;
  cam.near = d * 0.05;
  cam.far = d * 8;
  cam.left = -d * 1.8;
  cam.right = d * 1.8;
  cam.top = d * 1.8;
  cam.bottom = -d * 1.8;
  cam.updateProjectionMatrix();
  key.shadow.normalBias = d * 0.02;
}

/**
 * Shadow-catching ground stage. Uses `ShadowMaterial` so the plane is invisible
 * except where the model's shadow falls, keeping the graphite background clean.
 * The `PlaneGeometry` lies in XY with a +Z normal — already the Z-up ground.
 */
export function createGroundPlane(): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.34 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.name = "zf-ground";
  mesh.visible = false;
  return mesh;
}

/** Scale + drop the ground plane just beneath the framed model. */
export function frameGroundPlane(
  ground: THREE.Mesh,
  center: readonly [number, number, number],
  radius: number,
  minZ: number,
): void {
  const s = Math.max(radius * 10, 20);
  ground.scale.set(s, s, 1);
  ground.position.set(center[0], center[1], minZ - Math.max(radius * 0.002, 0.02));
  ground.visible = true;
}

/** Configure a PBR solid material for kernel geometry (family-driven). */
export function createSolidMaterial(params?: Partial<PbrParams>): THREE.MeshPhysicalMaterial {
  const base = { ...pbrParamsForFamily("default"), ...params };
  return new THREE.MeshPhysicalMaterial({
    color: base.color,
    metalness: base.metalness,
    roughness: base.roughness,
    // Per-vertex tint channel drives the albedo cue on a picked face; base
    // vertex colours are white so the material colour shows unchanged.
    vertexColors: true,
    envMapIntensity: 1.0,
    side: THREE.DoubleSide,
    flatShading: false,
    // Clearcoat for metallic surfaces: a thin glossy layer that catches the
    // procedural IBL highlights and sells the "machined metal" read.
    clearcoat: 0.3,
    clearcoatRoughness: 0.2,
  });
}

/**
 * Build an additive teal overlay covering just the selected face's triangles.
 * Positions are copied out of the solid geometry (the overlay owns its buffers,
 * so disposing it never touches the solid). Returns null when nothing matches.
 */
export function buildFaceHighlight(
  position: THREE.BufferAttribute,
  index: THREE.BufferAttribute,
  triangleFaceIds: readonly string[],
  selectedId: string,
): THREE.Mesh | null {
  const coords: number[] = [];
  for (let tri = 0; tri < triangleFaceIds.length; tri += 1) {
    if (triangleFaceIds[tri] !== selectedId) continue;
    for (let corner = 0; corner < 3; corner += 1) {
      const vi = index.getX(tri * 3 + corner);
      coords.push(position.getX(vi), position.getY(vi), position.getZ(vi));
    }
  }
  if (coords.length === 0) return null;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(coords, 3));
  const material = new THREE.MeshBasicMaterial({
    color: SELECTION_TEAL,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "zf-face-highlight";
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Build a bright teal line overlay for the selected edge's segments. Positions
 * are copied out of the edge buffer so the overlay owns its buffers. Returns
 * null when nothing matches.
 */
export function buildEdgeHighlight(
  edgePositions: Float32Array,
  segmentEdgeIds: readonly string[],
  selectedId: string,
): THREE.LineSegments | null {
  const coords: number[] = [];
  for (let seg = 0; seg < segmentEdgeIds.length; seg += 1) {
    if (segmentEdgeIds[seg] !== selectedId) continue;
    const o = seg * 6;
    for (let k = 0; k < 6; k += 1) coords.push(edgePositions[o + k]);
  }
  if (coords.length === 0) return null;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(coords, 3));
  const material = new THREE.LineBasicMaterial({
    color: SELECTION_TEAL,
    transparent: true,
    opacity: 0.95,
    depthTest: false,
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.name = "zf-edge-highlight";
  lines.renderOrder = 3;
  return lines;
}

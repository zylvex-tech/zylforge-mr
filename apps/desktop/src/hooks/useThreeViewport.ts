// useThreeViewport — the Three.js scene lifecycle for ZylForge.
//
// Responsibilities:
//   * Own the renderer/scene/camera/controls and tear them down completely.
//   * Rebuild GPU resources when kernel geometry changes, disposing the old
//     BufferGeometry/Material every time (no WebGL leaks across reloads).
//   * Render on demand: the loop is driven by control changes and explicit
//     invalidations, and it parks itself when the canvas is hidden or idle.
//   * Raycast faces/edges back to real kernel entity ids.
//
// It renders only what the kernel measured (plus an explicitly-labelled ghost
// for proposals). It never smooths, fills, or invents geometry.

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { MeshData } from "../components/engineering/geometry-contract";
import {
  buildEdgeHighlight,
  buildFaceHighlight,
  configureRendererPBR,
  createGroundPlane,
  createLightRig,
  createViewportEnvironment,
  VIEWPORT_BRAND,
  type ViewportEnvironment,
} from "../components/viewport/pbrMaterials";
import {
  adaptiveGrid,
  boundsSummary,
  framingCamera,
  ghostBoxBuffers,
  toEdgeBuffers,
  toMeshBuffers,
} from "../utils/meshConverters";

export type ViewportPick =
  | { kind: "face"; id: string }
  | { kind: "edge"; id: string }
  | null;

export type ThreeViewportOptions = {
  /** Real kernel tessellation to render as a shaded solid. */
  mesh: MeshData | null;
  /** Proposal preview (origin-anchored box, mm) drawn as a translucent ghost. */
  ghost: { dxMm: number; dyMm: number; dzMm: number } | null;
  /** Highlight this entity (from external selection state). */
  selection: ViewportPick;
  onPick?: (pick: ViewportPick) => void;
  showGrid?: boolean;
};

export type ThreeViewportHandle = {
  containerRef: (node: HTMLDivElement | null) => void;
  resetCamera: () => void;
  zoomToFit: () => void;
  toggleGrid: () => void;
  gridVisible: boolean;
  /** Opt-in idle auto-orbit (off by default, forced off under reduced motion). */
  autoRotate: boolean;
  toggleAutoRotate: () => void;
  /** True when the OS requests reduced motion; auto-orbit is unavailable. */
  reducedMotion: boolean;
  ready: boolean;
  /** Diagnostics surfaced in the UI status strip. */
  stats: { triangles: number; edgeSegments: number; drawCalls: number };
};

const SOLID_COLOR = VIEWPORT_BRAND.steel;
const EDGE_COLOR = VIEWPORT_BRAND.edge;
const GHOST_COLOR = VIEWPORT_BRAND.teal;

export function useThreeViewport(options: ThreeViewportOptions): ThreeViewportHandle {
  const { mesh, ghost, selection, onPick, showGrid = true } = options;

  const containerElement = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number | null>(null);
  const needsRenderRef = useRef(true);
  const visibleRef = useRef(true);

  // Disposable GPU resources, tracked so every rebuild frees the previous set.
  const solidRef = useRef<THREE.Mesh | null>(null);
  const edgesRef = useRef<THREE.LineSegments | null>(null);
  const ghostGroupRef = useRef<THREE.Group | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const groundRef = useRef<THREE.Mesh | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const environmentRef = useRef<ViewportEnvironment | null>(null);
  const faceHighlightRef = useRef<THREE.Mesh | null>(null);
  const edgeHighlightRef = useRef<THREE.LineSegments | null>(null);
  const triangleFaceIdsRef = useRef<string[]>([]);
  const segmentEdgeIdsRef = useRef<string[]>([]);
  const edgePositionsRef = useRef<Float32Array | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  const [ready, setReady] = useState(false);
  const [gridVisible, setGridVisible] = useState(showGrid);
  const [autoRotate, setAutoRotate] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [stats, setStats] = useState({ triangles: 0, edgeSegments: 0, drawCalls: 0 });

  const invalidate = useCallback(() => {
    needsRenderRef.current = true;
  }, []);

  /** Free a mesh/lines object and its GPU buffers. */
  const disposeObject = useCallback((object: THREE.Object3D | null) => {
    if (!object) return;
    object.traverse((child) => {
      const withGeometry = child as Partial<THREE.Mesh>;
      if (withGeometry.geometry) withGeometry.geometry.dispose();
      const material = (child as Partial<THREE.Mesh>).material;
      if (Array.isArray(material)) material.forEach((m) => m.dispose());
      else if (material) material.dispose();
    });
    object.removeFromParent();
  }, []);

  const containerRef = useCallback((node: HTMLDivElement | null) => {
    containerElement.current = node;
    setReady(Boolean(node));
  }, []);

  // ---- Scene bootstrap / teardown ----------------------------------------
  useEffect(() => {
    const container = containerElement.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = null; // Graphite radial vignette lives in CSS behind the canvas.

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 10000);
    camera.up.set(0, 0, 1); // Z-up: CAD convention, matches kernel millimetre space.
    camera.position.set(200, 200, 200);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0); // Transparent — the CSS vignette shows through.
    renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
    configureRendererPBR(renderer);
    container.appendChild(renderer.domElement);

    // Procedural IBL: reflections baked on the GPU from three's bundled
    // RoomEnvironment — no external HDR/EXR files, works fully offline.
    const environment = createViewportEnvironment(renderer);
    scene.environment = environment.texture;
    environmentRef.current = environment;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false;
    controls.autoRotateSpeed = 0.8;
    controls.addEventListener("change", invalidate);

    // PBR light rig: hemisphere ambient + key (shadow caster) + fill + teal rim.
    const lights = createLightRig();
    lights.key.position.set(1, 1, 1.4);
    lights.fill.position.set(-1.4, -0.8, 0.6);
    lights.rim.position.set(-0.5, 1.4, -1.2);
    scene.add(lights.hemi, lights.key, lights.key.target, lights.fill, lights.rim);
    keyLightRef.current = lights.key;

    // Shadow-catching ground stage (invisible until a solid is framed).
    const ground = createGroundPlane();
    scene.add(ground);
    groundRef.current = ground;

    // Coordinate triad (X red, Y green, Z blue) — CAD orientation reference.
    const triad = new THREE.AxesHelper(1);
    triad.name = "zf-triad";
    scene.add(triad);

    rendererRef.current = renderer;
    sceneRef.current = scene;
    cameraRef.current = camera;
    controlsRef.current = controls;
    invalidate();

    const resize = () => {
      const el = containerElement.current;
      if (!el || !rendererRef.current || !cameraRef.current) return;
      const width = el.clientWidth || 1;
      const height = el.clientHeight || 1;
      rendererRef.current.setSize(width, height, false);
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      invalidate();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    // Pause the loop when the canvas is scrolled out of view or the tab hides.
    const intersection = new IntersectionObserver((entries) => {
      visibleRef.current = entries.some((entry) => entry.isIntersecting);
      invalidate();
    });
    intersection.observe(container);
    const onVisibility = () => {
      visibleRef.current = !document.hidden;
      invalidate();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const loop = () => {
      frameRef.current = requestAnimationFrame(loop);
      if (!visibleRef.current) return;
      // Only run controls.update() when auto-rotate is active or the scene
      // has been explicitly invalidated (control events, geometry changes, etc.).
      // Unnecessary updates cause floating-point drift via spherical round-trips.
      const autoRotating = controlsRef.current?.autoRotate ?? false;
      if (!needsRenderRef.current && !autoRotating) return;
      controlsRef.current?.update();
      needsRenderRef.current = false;
      const r = rendererRef.current;
      const s = sceneRef.current;
      const c = cameraRef.current;
      if (!r || !s || !c) return;
      r.render(s, c);
    };
    loop();

    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      observer.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      controls.removeEventListener("change", invalidate);
      controls.dispose();
      disposeObject(solidRef.current);
      disposeObject(edgesRef.current);
      disposeObject(ghostGroupRef.current);
      disposeObject(faceHighlightRef.current);
      disposeObject(edgeHighlightRef.current);
      gridRef.current?.geometry.dispose();
      (gridRef.current?.material as THREE.Material | undefined)?.dispose();
      groundRef.current?.geometry.dispose();
      (groundRef.current?.material as THREE.Material | undefined)?.dispose();
      environmentRef.current?.dispose();
      environmentRef.current = null;
      scene.environment = null;
      triad.dispose();
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      solidRef.current = null;
      edgesRef.current = null;
      ghostGroupRef.current = null;
      gridRef.current = null;
      groundRef.current = null;
      keyLightRef.current = null;
      faceHighlightRef.current = null;
      edgeHighlightRef.current = null;
    };
  }, [ready, invalidate, disposeObject]);

  // ---- Real kernel geometry ------------------------------------------------
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !ready) return;

    disposeObject(solidRef.current);
    disposeObject(edgesRef.current);
    disposeObject(faceHighlightRef.current);
    disposeObject(edgeHighlightRef.current);
    solidRef.current = null;
    edgesRef.current = null;
    faceHighlightRef.current = null;
    edgeHighlightRef.current = null;
    triangleFaceIdsRef.current = [];
    segmentEdgeIdsRef.current = [];
    edgePositionsRef.current = null;

    if (!mesh) {
      if (groundRef.current) groundRef.current.visible = false;
      if (gridRef.current) {
        gridRef.current.geometry.dispose();
        (gridRef.current.material as THREE.Material).dispose();
        gridRef.current.removeFromParent();
        gridRef.current = null;
      }
      setStats((prev) => ({ ...prev, triangles: 0, edgeSegments: 0 }));
      invalidate();
      return;
    }

    const buffers = toMeshBuffers(mesh);
    const edgeBuffers = toEdgeBuffers(mesh);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(buffers.positions, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(buffers.normals, 3));
    geometry.setIndex(new THREE.BufferAttribute(buffers.indices, 1));
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();

    // Per-triangle vertex colours let a picked face highlight without a second
    // draw call or a duplicated geometry.
    const colors = new Float32Array(buffers.vertexCount * 3);
    colors.fill(1);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const material = new THREE.MeshStandardMaterial({
      color: SOLID_COLOR,
      metalness: 0.25,
      roughness: 0.55,
      vertexColors: true,
      flatShading: false,
      side: THREE.DoubleSide,
    });

    const solid = new THREE.Mesh(geometry, material);
    solid.name = "zf-solid";
    solid.castShadow = true;
    scene.add(solid);
    solidRef.current = solid;
    triangleFaceIdsRef.current = buffers.triangleFaceIds;

    if (edgeBuffers.segmentCount > 0) {
      const edgeGeometry = new THREE.BufferGeometry();
      edgeGeometry.setAttribute("position", new THREE.BufferAttribute(edgeBuffers.positions, 3));
      const edgeMaterial = new THREE.LineBasicMaterial({ color: EDGE_COLOR });
      const lines = new THREE.LineSegments(edgeGeometry, edgeMaterial);
      lines.name = "zf-edges";
      scene.add(lines);
      edgesRef.current = lines;
      segmentEdgeIdsRef.current = edgeBuffers.segmentEdgeIds;
      edgePositionsRef.current = edgeBuffers.positions;
    }

    // Grid + triad scaled to the model.
    const summary = boundsSummary(mesh.bounds_mm);
    const grid = adaptiveGrid(summary);
    if (gridRef.current) {
      gridRef.current.geometry.dispose();
      (gridRef.current.material as THREE.Material).dispose();
      gridRef.current.removeFromParent();
      gridRef.current = null;
    }
    const gridHelper = new THREE.GridHelper(grid.extent, grid.divisions, 0x24384d, 0x16202c);
    gridHelper.rotateX(Math.PI / 2); // XY ground plane for Z-up.
    gridHelper.position.set(summary.center[0], summary.center[1], summary.min[2]);
    gridHelper.visible = gridVisible;
    scene.add(gridHelper);
    gridRef.current = gridHelper;

    const triad = scene.getObjectByName("zf-triad");
    if (triad) triad.scale.setScalar(Math.max(summary.radius * 0.35, 1));

    setStats((prev) => ({ ...prev, triangles: buffers.triangleCount, edgeSegments: edgeBuffers.segmentCount }));

    // Show the ground plane when we have a solid model.
    if (groundRef.current) groundRef.current.visible = true;

    // Frame the new model.
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (camera && controls) {
      const aspect = camera.aspect || 1;
      const framing = framingCamera(summary, camera.fov, aspect);
      camera.position.set(...framing.position);
      camera.near = framing.near;
      camera.far = framing.far;
      camera.updateProjectionMatrix();
      controls.target.set(...framing.target);
    }
    invalidate();
  }, [mesh, ready, invalidate, disposeObject]);

  // ---- Socratic proposal ghost --------------------------------------------
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    disposeObject(ghostGroupRef.current);
    ghostGroupRef.current = null;

    if (!ghost) {
      invalidate();
      return;
    }

    let buffers: ReturnType<typeof ghostBoxBuffers>;
    try {
      buffers = ghostBoxBuffers(ghost.dxMm, ghost.dyMm, ghost.dzMm);
    } catch {
      invalidate();
      return;
    }

    const group = new THREE.Group();
    group.name = "zf-ghost";

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(buffers.positions, 3));
    geometry.setIndex(new THREE.BufferAttribute(buffers.indices, 1));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({
      color: GHOST_COLOR,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      metalness: 0,
      roughness: 1,
      side: THREE.DoubleSide,
    });
    group.add(new THREE.Mesh(geometry, material));

    const edgeGeometry = new THREE.BufferGeometry();
    edgeGeometry.setAttribute("position", new THREE.BufferAttribute(buffers.edgePositions, 3));
    const edgeMaterial = new THREE.LineDashedMaterial({
      color: GHOST_COLOR,
      dashSize: Math.max(ghost.dxMm, ghost.dyMm, ghost.dzMm) / 24,
      gapSize: Math.max(ghost.dxMm, ghost.dyMm, ghost.dzMm) / 48,
      transparent: true,
      opacity: 0.9,
    });
    const wire = new THREE.LineSegments(edgeGeometry, edgeMaterial);
    wire.computeLineDistances();
    group.add(wire);

    scene.add(group);
    ghostGroupRef.current = group;

    // Frame the ghost only when there is no real model competing for the view.
    if (!solidRef.current) {
      const summary = boundsSummary(buffers.bounds);
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (camera && controls) {
        const framing = framingCamera(summary, camera.fov, camera.aspect || 1);
        camera.position.set(...framing.position);
        camera.near = framing.near;
        camera.far = framing.far;
        camera.updateProjectionMatrix();
        controls.target.set(...framing.target);
      }
    }
    invalidate();
  }, [ghost, ready, invalidate, disposeObject]);

  // ---- Selection highlight -------------------------------------------------
  useEffect(() => {
    const scene = sceneRef.current;
    const solid = solidRef.current;
    if (!scene) return;

    // Dispose previous highlights.
    disposeObject(faceHighlightRef.current);
    disposeObject(edgeHighlightRef.current);
    faceHighlightRef.current = null;
    edgeHighlightRef.current = null;

    if (!solid || !selection) {
      invalidate();
      return;
    }

    const geometry = solid.geometry;
    const position = geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    const index = geometry.getIndex();
    if (!position || !index) return;

    if (selection.kind === "face") {
      const highlight = buildFaceHighlight(
        position,
        index,
        triangleFaceIdsRef.current,
        selection.id,
      );
      if (highlight) {
        scene.add(highlight);
        faceHighlightRef.current = highlight;
      }
    } else if (selection.kind === "edge") {
      const edgePositions = edgePositionsRef.current;
      if (edgePositions) {
        const highlight = buildEdgeHighlight(
          edgePositions,
          segmentEdgeIdsRef.current,
          selection.id,
        );
        if (highlight) {
          scene.add(highlight);
          edgeHighlightRef.current = highlight;
        }
      }
    }

    invalidate();
  }, [selection, mesh, ready, invalidate, disposeObject]);

  // ---- Raycast picking -----------------------------------------------------
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const dom = renderer.domElement;

    let downX = 0;
    let downY = 0;
    const onPointerDown = (event: PointerEvent) => {
      downX = event.clientX;
      downY = event.clientY;
    };
    const onPointerUp = (event: PointerEvent) => {
      // Ignore orbit drags — only treat a near-stationary click as a pick.
      if (Math.hypot(event.clientX - downX, event.clientY - downY) > 4) return;
      const camera = cameraRef.current;
      const solid = solidRef.current;
      if (!camera) return;

      const rect = dom.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(pointer, camera);
      // Edge picking needs a pixel-ish threshold in world units.
      const scale = camera.position.distanceTo(controlsRef.current?.target ?? new THREE.Vector3()) / 200;
      raycaster.params.Line = { threshold: Math.max(scale, 0.01) };

      const edges = edgesRef.current;
      const edgeHit = edges ? raycaster.intersectObject(edges, false)[0] : undefined;
      const faceHit = solid ? raycaster.intersectObject(solid, false)[0] : undefined;

      // Prefer an edge when it is at least as close as the face hit.
      if (edgeHit && (!faceHit || edgeHit.distance <= faceHit.distance + 1e-6)) {
        const segment = edgeHit.index ?? 0;
        const id = segmentEdgeIdsRef.current[Math.floor(segment / 2)] ?? segmentEdgeIdsRef.current[segment];
        if (id) {
          onPickRef.current?.({ kind: "edge", id });
          return;
        }
      }
      const faceIndex = faceHit?.faceIndex;
      if (typeof faceIndex === "number") {
        const id = triangleFaceIdsRef.current[faceIndex];
        if (id) {
          onPickRef.current?.({ kind: "face", id });
          return;
        }
      }
      onPickRef.current?.(null);
    };

    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointerup", onPointerUp);
    return () => {
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointerup", onPointerUp);
    };
  }, [ready, mesh]);

  // ---- Imperative camera/grid commands ------------------------------------
  const zoomToFit = useCallback(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const bounds = mesh ? boundsSummary(mesh.bounds_mm) : null;
    const summary = bounds ?? (ghost ? boundsSummary([0, 0, 0, ghost.dxMm, ghost.dyMm, ghost.dzMm]) : null);
    if (!summary) return;
    const framing = framingCamera(summary, camera.fov, camera.aspect || 1);
    camera.position.set(...framing.position);
    camera.near = framing.near;
    camera.far = framing.far;
    camera.updateProjectionMatrix();
    controls.target.set(...framing.target);
    invalidate();
  }, [mesh, ghost, invalidate]);

  const resetCamera = useCallback(() => zoomToFit(), [zoomToFit]);

  const toggleGrid = useCallback(() => {
    setGridVisible((visible) => {
      const next = !visible;
      if (gridRef.current) gridRef.current.visible = next;
      return next;
    });
  }, []);

  const toggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => {
      if (reducedMotion) return false;
      const next = !prev;
      if (controlsRef.current) controlsRef.current.autoRotate = next;
      invalidate();
      return next;
    });
  }, [reducedMotion, invalidate]);

  // ---- Reduced motion listener -----------------------------------------------
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = () => {
      const matches = media.matches;
      setReducedMotion(matches);
      if (matches) {
        setAutoRotate(false);
        if (controlsRef.current) controlsRef.current.autoRotate = false;
        invalidate();
      }
    };
    handler();
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }, [invalidate]);

  return {
    containerRef,
    resetCamera,
    zoomToFit,
    toggleGrid,
    gridVisible,
    autoRotate,
    toggleAutoRotate,
    reducedMotion,
    ready,
    stats,
  };
}

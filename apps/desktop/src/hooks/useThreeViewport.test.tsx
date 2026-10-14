// @vitest-environment jsdom
import { StrictMode } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import type { MeshData } from "../components/engineering/geometry-contract";
import { useThreeViewport, type ThreeViewportHandle, type ThreeViewportOptions } from "./useThreeViewport";

const gpu = vi.hoisted(() => ({ renderers: [] as Array<{
  scene?: THREE.Scene;
  camera?: THREE.PerspectiveCamera;
  disposed: boolean;
}> }));

// The hook uses EffectComposer for postprocessing. In tests we need the mock
// composer to delegate .render() back to the mock WebGLRenderer so the test
// can observe scene/camera. We also need to store scene/camera from RenderPass
// construction so the mock composer can forward them.
const composerState = vi.hoisted(() => ({
  renderer: null as null | { render(scene: THREE.Scene, camera: THREE.Camera): void },
  scene: null as null | THREE.Scene,
  camera: null as null | THREE.Camera,
}));

vi.mock("three/examples/jsm/postprocessing/EffectComposer.js", () => ({
  EffectComposer: class {
    constructor(renderer: unknown) { composerState.renderer = renderer as typeof composerState.renderer; }
    addPass() {}
    render() {
      if (composerState.renderer && composerState.scene && composerState.camera) {
        composerState.renderer.render(composerState.scene, composerState.camera);
      }
    }
    setSize() {}
    dispose() {}
    passes: unknown[] = [];
  },
}));

vi.mock("three/examples/jsm/postprocessing/RenderPass.js", () => ({
  RenderPass: class {
    constructor(scene: THREE.Scene, camera: THREE.Camera) {
      composerState.scene = scene;
      composerState.camera = camera;
    }
  },
}));

vi.mock("three/examples/jsm/postprocessing/SSAOPass.js", () => ({
  SSAOPass: class { kernelRadius = 0; minDistance = 0; maxDistance = 0; constructor() {} },
}));

vi.mock("three/examples/jsm/postprocessing/UnrealBloomPass.js", () => ({
  UnrealBloomPass: class { constructor() {} },
}));

vi.mock("three/examples/jsm/postprocessing/OutputPass.js", () => ({
  OutputPass: class { constructor() {} },
}));

// Keep real scene, geometry, materials, and OrbitControls. Only replace the GPU
// boundary: jsdom does not provide a WebGL context.
vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal<typeof THREE>();
  return {
    ...actual,
    WebGLRenderer: class {
      domElement = document.createElement("canvas");
      shadowMap = { enabled: false, type: 0 };
      info = { render: { calls: 8, triangles: 200 } };
      disposed = false;
      scene?: THREE.Scene;
      camera?: THREE.PerspectiveCamera;
      constructor() { gpu.renderers.push(this); }
      setPixelRatio() {}
      getPixelRatio() { return 1; }
      setClearColor() {}
      getClearColor() { return new actual.Color(0); }
      getClearAlpha() { return 0; }
      setClearAlpha() {}
      setSize() {}
      getSize() { return { width: 800, height: 600 }; }
      getRenderTarget() { return null; }
      setRenderTarget() {}
      clear() {}
      render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
        this.scene = scene;
        this.camera = camera;
        scene.updateMatrixWorld();
      }
      dispose() { this.disposed = true; }
      forceContextLoss() {}
    },
  };
});

vi.mock("../components/viewport/pbrMaterials", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../components/viewport/pbrMaterials")>();
  return { ...actual, createViewportEnvironment: () => ({ texture: new THREE.Texture(), dispose() {} }) };
});

const mesh: MeshData = {
  schema_version: 1,
  vertices: [[0, 0, 0], [10, 0, 0], [0, 10, 0], [0, 0, 10]],
  normals: [[0, 0, 1], [0, 0, 1], [0, 0, 1], [1, 0, 0]],
  indices: [0, 1, 2, 0, 2, 3],
  face_ids: ["face-a", "face-b"],
  edges: [{ id: "edge-a", points_mm: [[0, 0, 0], [10, 0, 0]] }],
  bounds_mm: [0, 0, 0, 10, 10, 10],
};
const defaults: ThreeViewportOptions = { mesh, ghost: null, selection: null };
let viewport: ThreeViewportHandle;
let frames: Map<number, FrameRequestCallback>;
let motion: EventTarget & { matches: boolean };
let intersectionChanged: (entries: Array<{ isIntersecting: boolean }>) => void;

function Host(props: ThreeViewportOptions) {
  viewport = useThreeViewport(props);
  return <div ref={viewport.containerRef} />;
}
function frame() {
  act(() => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((callback) => callback(16));
  });
}
function current() {
  const renderer = gpu.renderers[gpu.renderers.length - 1];
  if (!renderer) throw new Error("No renderer instance found");
  if (!renderer.scene || !renderer.camera) throw new Error("Viewport has not rendered");
  return { renderer, scene: renderer.scene, camera: renderer.camera };
}

beforeEach(() => {
  gpu.renderers.length = 0;
  frames = new Map();
  let nextFrame = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: typeof intersectionChanged) { intersectionChanged = callback; }
    observe() {} disconnect() {}
  });
  motion = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", () => motion);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Three viewport lifecycle", () => {
  it("retains preloaded kernel geometry after mounting, including StrictMode", () => {
    render(<StrictMode><Host {...defaults} /></StrictMode>);
    frame();
    const { scene } = current();
    const solid = scene.getObjectByName("zf-solid") as THREE.Mesh;
    expect(solid).toBeDefined();
    expect(Array.from(solid.geometry.index!.array)).toEqual(mesh.indices);
    expect(solid.castShadow).toBe(true);
    expect(scene.getObjectByName("zf-ground")?.visible).toBe(true);
    expect(viewport.stats.triangles).toBe(2);
  });

  it("retains a preloaded proposal while reporting zero kernel triangles", () => {
    render(<Host {...defaults} mesh={null} ghost={{ dxMm: 10, dyMm: 20, dzMm: 30 }} />);
    frame();
    expect(current().scene.getObjectByName("zf-ghost")).toBeDefined();
    expect(viewport.stats.triangles).toBe(0);
  });

  it("changes grid visibility without replacing geometry or moving the camera", () => {
    render(<Host {...defaults} />);
    frame();
    const { scene, camera } = current();
    const solid = scene.getObjectByName("zf-solid");
    const grid = scene.children.find((child: THREE.Object3D) => child instanceof THREE.GridHelper)!;
    camera.position.set(70, 40, 30);
    act(() => viewport.toggleGrid());
    frame();
    expect(grid.visible).toBe(false);
    expect(scene.getObjectByName("zf-solid")).toBe(solid);
    expect(camera.position.toArray()).toEqual([70, 40, 30]);
  });

  it("highlights only selected triangles and supports selected edges", () => {
    const host = render(<Host {...defaults} selection={{ kind: "face", id: "face-a" }} />);
    frame();
    const { scene } = current();
    const highlight = scene.getObjectByName("zf-face-highlight") as THREE.Mesh;
    expect(highlight).toBeDefined();
    expect(Array.from(highlight.geometry.getAttribute("position").array)).toEqual([0, 0, 0, 10, 0, 0, 0, 10, 0]);
    host.rerender(<Host {...defaults} selection={{ kind: "edge", id: "edge-a" }} />);
    frame();
    expect(scene.getObjectByName("zf-face-highlight")).toBeUndefined();
    expect(scene.getObjectByName("zf-edge-highlight")).toBeDefined();
    host.rerender(<Host {...defaults} selection={null} />);
    expect(scene.getObjectByName("zf-edge-highlight")).toBeUndefined();
  });

  it("stops opted-in orbit when reduced motion changes and requires a new opt-in", () => {
    render(<Host {...defaults} />);
    frame();
    const camera = current().camera;
    const before = camera.position.clone();
    expect(viewport.autoRotate).toBe(false);
    act(() => viewport.toggleAutoRotate());
    frame();
    expect(camera.position.equals(before)).toBe(false);
    act(() => { motion.matches = true; motion.dispatchEvent(new Event("change")); });
    frame();
    const stopped = camera.position.clone();
    act(() => viewport.toggleAutoRotate());
    frame();
    expect(viewport.reducedMotion).toBe(true);
    expect(viewport.autoRotate).toBe(false);
    expect(camera.position.equals(stopped)).toBe(true);
    act(() => { motion.matches = false; motion.dispatchEvent(new Event("change")); });
    expect(viewport.autoRotate).toBe(false);
  });

  it("removes the model, highlights, and ground stage on clearing geometry", () => {
    const host = render(<Host {...defaults} selection={{ kind: "face", id: "face-a" }} />);
    frame();
    const { scene } = current();
    host.rerender(<Host {...defaults} mesh={null} selection={null} />);
    frame();
    expect(scene.getObjectByName("zf-solid")).toBeUndefined();
    expect(scene.getObjectByName("zf-face-highlight")).toBeUndefined();
    expect(scene.getObjectByName("zf-ground")?.visible).toBe(false);
    expect(scene.children.some((child: THREE.Object3D) => child instanceof THREE.GridHelper)).toBe(false);
    expect(viewport.stats.triangles).toBe(0);
    host.unmount();
    expect(gpu.renderers.every((renderer) => renderer.disposed)).toBe(true);
    expect(frames.size).toBe(0);
  });
});

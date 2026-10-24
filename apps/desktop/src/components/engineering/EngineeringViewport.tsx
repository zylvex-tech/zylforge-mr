import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { selectEntity, type SelectedEntity } from "./selection";
import { computeFaceGeometricKey, type FaceData, type ShapeResult } from "./geometry-contract";
import { buildModelTree } from "./model-tree";
import { INITIAL_CAMERA, intersectRaySegment, intersectRayTriangle, project, rayFromScreen, type Camera } from "./viewport-math";
import { useViewportStore } from "../../store/useViewportStore";
import "./EngineeringViewport.css";

export type ViewportSelection = { kind: "face" | "edge"; id: string; faceKey?: string } | null;
export type ViewportState = { camera: Camera; selection: ViewportSelection };
type Props = { shape: ShapeResult | null; initialState?: ViewportState; onStateChange?: (state: ViewportState) => void; /** Optional overlay rendered inside the viewport section (e.g. the extrude-depth drag handle). */ overlay?: ReactNode };
type Hit = { kind: "face" | "edge"; id: string; depth: number };

/** Imperative API the workbench uses to honour viewport/selection commands
 *  (reset camera, zoom fit, toggle grid, select all, clear, inspect). */
export type ViewportHandle = {
  resetCamera: () => void;
  zoomFit: () => void;
  toggleGrid: () => boolean;
  gridVisible: () => boolean;
  clearSelection: () => void;
  selectAllFaces: () => void;
  inspectSelection: () => { kind: "face" | "edge"; id: string; detail: string } | null;
};

function createProgram(gl: WebGLRenderingContext): WebGLProgram {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("WebGL shader allocation failed");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "WebGL shader compilation failed");
    return shader;
  };
  const program = gl.createProgram();
  if (!program) throw new Error("WebGL program allocation failed");
  gl.attachShader(program, compile(gl.VERTEX_SHADER, "attribute vec3 position; attribute vec4 color; varying vec4 vColor; void main(){gl_Position=vec4(position,1.0);vColor=color;}"));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, "precision mediump float; varying vec4 vColor; void main(){gl_FragColor=vColor;}"));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("WebGL program link failed");
  return program;
}

export default forwardRef<ViewportHandle, Props>(function EngineeringViewport({ shape, initialState, onStateChange, overlay }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<Camera>(initialState?.camera ?? { ...INITIAL_CAMERA });
  const dragRef = useRef<{ x: number; y: number; moved: boolean; mode: "orbit" | "pan" } | null>(null);
  const redrawRef = useRef<(() => void) | null>(null);
  const gridVisibleRef = useRef(true);
  const [selected, setSelected] = useState<SelectedEntity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [treeOpen, setTreeOpen] = useState(true);
  const tree = useMemo(() => (shape ? buildModelTree(shape) : null), [shape]);

  useImperativeHandle(ref, () => ({
    resetCamera: () => setCamera("fit"),
    zoomFit: () => setCamera("fit"),
    toggleGrid: () => {
      gridVisibleRef.current = !gridVisibleRef.current;
      redrawRef.current?.();
      return gridVisibleRef.current;
    },
    gridVisible: () => gridVisibleRef.current,
    clearSelection: () => setSelected(null),
    selectAllFaces: () => {
      const firstFace = shape?.faces[0];
      if (firstFace) {
        void applySelection("face", String(firstFace.id));
      } else {
        setError("Select all: no faces in the loaded model.");
      }
    },
    inspectSelection: () => {
      if (!selected) return null;
      const detail =
        selected.kind === "face"
          ? `${selected.entity.edge_ids.length} boundary edges`
          : `length ${selected.entity.length_mm.toFixed(3)} mm${selected.entity.is_closed ? " · closed curve" : ""}`;
      return { kind: selected.kind, id: selected.id, detail };
    },
  }));

  useEffect(() => {
    cameraRef.current = initialState?.camera ?? { ...INITIAL_CAMERA, target: [0, 0, 0] };
    setSelected(null);
  }, [shape]);

  useEffect(() => {
    const savedSelection = initialState?.selection;
    if (!shape || !savedSelection) return;
    // Fast path: try the saved TShape ID directly.
    void selectEntity(savedSelection.kind, savedSelection.id)
      .then((entity) => {
        if (entity.kind === "face") {
          const faceKey = computeFaceGeometricKey(entity.entity) ?? undefined;
          setSelected({ kind: "face", entity: entity.entity, id: entity.id, faceKey });
        } else {
          setSelected(entity);
        }
      })
      .catch(() => {
        // Fallback: if a geometric key was persisted, search the current
        // topology for a face with a matching key. This handles the case where
        // OCCT assigned different TShape pointers on reload.
        if (savedSelection.kind === "face" && savedSelection.faceKey && shape) {
          const match = shape.faces.find((f) => computeFaceGeometricKey(f) === savedSelection.faceKey);
          if (match) {
            void selectEntity("face", String(match.id))
              .then((entity) => {
                if (entity.kind === "face") {
                  setSelected({ kind: "face", entity: entity.entity, id: entity.id, faceKey: savedSelection.faceKey });
                }
              })
              .catch(() => setError(`Saved face is not present in the reopened model.`));
            return;
          }
        }
        setError(`Saved ${savedSelection.kind} ${savedSelection.id} is not present in the reopened model.`);
      });
  }, [shape, initialState?.selection?.kind, initialState?.selection?.id, initialState?.selection?.faceKey]);

  useEffect(() => {
    // Publish every selection change into the shared viewport store so
    // surfaces outside this component — the AI context sidebar's "Selection"
    // row (P1-2) — read the SAME truth instead of a hard-coded "None
    // selected". ThreeViewport (the other viewport) writes this same slot.
    useViewportStore.getState().setSelection(selected ? { kind: selected.kind, id: selected.id } : null);
    onStateChange?.({ camera: { ...cameraRef.current, target: [...cameraRef.current.target] }, selection: selected ? { kind: selected.kind, id: selected.id, faceKey: selected.faceKey } : null });
  }, [selected, onStateChange]);

  // No mounted viewport means no selection: clear the shared slot on unmount
  // so downstream screens never read a stale pick from an unmounted canvas.
  useEffect(() => () => useViewportStore.getState().setSelection(null), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!shape) {
      // Session geometry is gone (New Project, failed load). Reset the
      // drawing buffer so the last presented frame of the previous model
      // cannot stay on screen behind the "Viewport ready" overlay. Assigning
      // canvas.width alone is NOT sufficient: Chromium skips buffer
      // reallocation when the assigned size is unchanged, so clear the
      // buffer explicitly through the context.
      const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
      if (gl) {
        const ratio = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
        canvas.height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0.027, 0.04, 0.055, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      }
      return;
    }
    const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
    if (!gl) {
      setError("WebGL is unavailable in this environment");
      return;
    }
    const program = createProgram(gl);
    const positionLocation = gl.getAttribLocation(program, "position");
    const colorLocation = gl.getAttribLocation(program, "color");
    const positionBuffer = gl.createBuffer();
    const colorBuffer = gl.createBuffer();
    if (!positionBuffer || !colorBuffer) throw new Error("WebGL buffer allocation failed");
    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
      canvas.height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const draw = () => {
      resize();
      const positions: number[] = [];
      const colors: number[] = [];
      const selectedFace = selected?.kind === "face" ? selected.id : null;
      for (let triangle = 0; triangle < shape.mesh.indices.length / 3; triangle += 1) {
        const color = selectedFace === String(shape.mesh.face_ids[triangle]) ? [0.96, 0.65, 0.18, 1] : [0.16, 0.62, 0.78, 1];
        for (let offset = 0; offset < 3; offset += 1) {
          const point = shape.mesh.vertices[shape.mesh.indices[triangle * 3 + offset]];
          const projected = project(point, cameraRef.current, shape.mesh.bounds_mm, canvas.width, canvas.height);
          positions.push((projected.x / canvas.width) * 2 - 1, 1 - (projected.y / canvas.height) * 2, Math.min(1, projected.depth / 5));
          colors.push(...color);
        }
      }
      const triangleVertexCount = shape.mesh.indices.length;
      // Ground grid (model-space floor at z-min) — toggled via the viewport:grid command.
      if (gridVisibleRef.current) {
        const [xmin, ymin, zmin, xmax, ymax] = shape.mesh.bounds_mm;
        const span = Math.max(xmax - xmin, ymax - ymin, 1e-9);
        const spacing = span / 12;
        const gridColor = [0.11, 0.18, 0.26, 1];
        const pushSegment = (ax: number, ay: number, bx: number, by: number) => {
          for (const [px, py] of [[ax, ay], [bx, by]] as const) {
            const projected = project([px, py, zmin], cameraRef.current, shape.mesh.bounds_mm, canvas.width, canvas.height);
            positions.push((projected.x / canvas.width) * 2 - 1, 1 - (projected.y / canvas.height) * 2, Math.min(1, projected.depth / 5));
            colors.push(...gridColor);
          }
        };
        for (let x = xmin; x <= xmax + spacing * 0.5; x += spacing) pushSegment(x, ymin, x, ymax);
        for (let y = ymin; y <= ymax + spacing * 0.5; y += spacing) pushSegment(xmin, y, xmax, y);
      }
      const selectedEdge = selected?.kind === "edge" ? selected.id : null;
      for (const edge of shape.mesh.edges) {
        const color = selectedEdge === String(edge.id) ? [1, 0.78, 0.26, 1] : [0.04, 0.12, 0.17, 1];
        for (let index = 1; index < edge.points_mm.length; index += 1) {
          for (const point of [edge.points_mm[index - 1], edge.points_mm[index]]) {
            const projected = project(point, cameraRef.current, shape.mesh.bounds_mm, canvas.width, canvas.height);
            positions.push((projected.x / canvas.width) * 2 - 1, 1 - (projected.y / canvas.height) * 2, Math.min(1, projected.depth / 5));
            colors.push(...color);
          }
        }
      }
      gl.clearColor(0.027, 0.04, 0.055, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(colorLocation);
      gl.vertexAttribPointer(colorLocation, 4, gl.FLOAT, false, 0, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, triangleVertexCount);
      gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.LINES, triangleVertexCount, positions.length / 3 - triangleVertexCount);
    };
    redrawRef.current = draw;
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    draw();
    return () => {
      observer.disconnect();
      redrawRef.current = null;
      gl.deleteBuffer(positionBuffer);
      gl.deleteBuffer(colorBuffer);
      gl.deleteProgram(program);
    };
  }, [shape, selected]);

  function setCamera(preset: "fit" | "front" | "top" | "right") {
    if (preset === "fit") cameraRef.current = { ...INITIAL_CAMERA, target: [0, 0, 0] };
    if (preset === "front") cameraRef.current = { ...cameraRef.current, yaw: 0, pitch: 0, distance: 3.2 };
    if (preset === "top") cameraRef.current = { ...cameraRef.current, yaw: 0, pitch: Math.PI / 2 - 0.02, distance: 3.2 };
    if (preset === "right") cameraRef.current = { ...cameraRef.current, yaw: Math.PI / 2, pitch: 0, distance: 3.2 };
    redrawRef.current?.();
    onStateChange?.({ camera: { ...cameraRef.current, target: [...cameraRef.current.target] }, selection: selected ? { kind: selected.kind, id: selected.id, faceKey: selected.faceKey } : null });
  }

  function onPointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, moved: false, mode: event.shiftKey ? "pan" : "orbit" };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (drag.mode === "orbit") {
      cameraRef.current.yaw += dx * 0.008;
      cameraRef.current.pitch = Math.max(-1.45, Math.min(1.45, cameraRef.current.pitch + dy * 0.008));
    } else {
      cameraRef.current.target = [cameraRef.current.target[0] - dx / 500, cameraRef.current.target[1] + dy / 500, cameraRef.current.target[2]];
    }
    redrawRef.current?.();
    onStateChange?.({ camera: { ...cameraRef.current, target: [...cameraRef.current.target] }, selection: selected ? { kind: selected.kind, id: selected.id, faceKey: selected.faceKey } : null });
  }

  function onWheel(event: React.WheelEvent<HTMLCanvasElement>) {
    event.preventDefault();
    cameraRef.current.distance = Math.max(1.1, Math.min(12, cameraRef.current.distance * (event.deltaY > 0 ? 1.08 : 0.92)));
    redrawRef.current?.();
    onStateChange?.({ camera: { ...cameraRef.current, target: [...cameraRef.current.target] }, selection: selected ? { kind: selected.kind, id: selected.id, faceKey: selected.faceKey } : null });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLCanvasElement>) {
    const step = event.shiftKey ? 0.16 : 0.06;
    if (event.key === "ArrowLeft") cameraRef.current.yaw -= step;
    else if (event.key === "ArrowRight") cameraRef.current.yaw += step;
    else if (event.key === "ArrowUp") cameraRef.current.pitch = Math.max(-1.45, cameraRef.current.pitch - step);
    else if (event.key === "ArrowDown") cameraRef.current.pitch = Math.min(1.45, cameraRef.current.pitch + step);
    else if (event.key === "+" || event.key === "=") cameraRef.current.distance = Math.max(1.1, cameraRef.current.distance * 0.92);
    else if (event.key === "-") cameraRef.current.distance = Math.min(12, cameraRef.current.distance * 1.08);
    else return;
    event.preventDefault();
    redrawRef.current?.();
    onStateChange?.({ camera: { ...cameraRef.current, target: [...cameraRef.current.target] }, selection: selected ? { kind: selected.kind, id: selected.id, faceKey: selected.faceKey } : null });
  }

  async function applySelection(kind: "face" | "edge", id: string) {
    try {
      setError(null);
      const entity = await selectEntity(kind, id);
      // Compute the stable geometric key for faces — used for persistent
      // selection across save/reload/reconstruction.
      if (kind === "face") {
        const faceKey = computeFaceGeometricKey(entity.entity as FaceData) ?? undefined;
        setSelected({ kind: "face", entity: entity.entity as FaceData, id: entity.id, faceKey });
      } else {
        setSelected(entity);
      }
    } catch (selectionError) {
      setError(String(selectionError));
    }
  }

  async function pick(clientX: number, clientY: number) {
    if (!shape || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ratio = canvas.width / rect.width;
    const x = (clientX - rect.left) * ratio;
    const y = (clientY - rect.top) * (canvas.height / rect.height);
    const ray = rayFromScreen(x, y, canvas.width, canvas.height, cameraRef.current);
    const center = [(shape.mesh.bounds_mm[0] + shape.mesh.bounds_mm[3]) / 2, (shape.mesh.bounds_mm[1] + shape.mesh.bounds_mm[4]) / 2, (shape.mesh.bounds_mm[2] + shape.mesh.bounds_mm[5]) / 2] as const;
    const extent = Math.max(shape.mesh.bounds_mm[3] - shape.mesh.bounds_mm[0], shape.mesh.bounds_mm[4] - shape.mesh.bounds_mm[1], shape.mesh.bounds_mm[5] - shape.mesh.bounds_mm[2], 1e-9);
    const toModel = (point: readonly [number, number, number]): [number, number, number] => [(point[0] - center[0]) / extent, (point[1] - center[1]) / extent, (point[2] - center[2]) / extent];
    const hits: Hit[] = [];
    for (let triangle = 0; triangle < shape.mesh.indices.length / 3; triangle += 1) {
      const points = [0, 1, 2].map((offset) => toModel(shape.mesh.vertices[shape.mesh.indices[triangle * 3 + offset]]));
      const depth = intersectRayTriangle(ray, points[0], points[1], points[2]);
      if (depth !== null) hits.push({ kind: "face", id: String(shape.mesh.face_ids[triangle]), depth });
    }
    for (const edge of shape.mesh.edges) {
      for (let index = 1; index < edge.points_mm.length; index += 1) {
        const depth = intersectRaySegment(ray, toModel(edge.points_mm[index - 1]), toModel(edge.points_mm[index]), 9 * ratio, canvas.height);
        if (depth !== null) hits.push({ kind: "edge", id: String(edge.id), depth });
      }
    }
    const nearest = hits.sort((a, b) => Math.abs(a.depth - b.depth) > 1e-6 ? a.depth - b.depth : a.kind === b.kind ? a.id.localeCompare(b.id, undefined, { numeric: true }) : a.kind === "edge" ? -1 : 1)[0];
    if (!nearest) return;
    await applySelection(nearest.kind, nearest.id);
  }

  return <section className="engineering-viewport" aria-label="Engineering viewport">
    <div className="viewport-toolbar" role="toolbar" aria-label="Viewport controls">
      <button type="button" className="viewport-toggle" onClick={() => setTreeOpen((open) => !open)} disabled={!shape} aria-pressed={treeOpen && !!shape} title="Toggle the model tree">Tree</button>
      <span className="viewport-toolbar-sep" aria-hidden="true" />
      <button type="button" onClick={() => setCamera("fit")} title="Fit model in viewport">Fit</button>
      <button type="button" onClick={() => setCamera("front")} title="Front orthographic orientation">Front</button>
      <button type="button" onClick={() => setCamera("top")} title="Top orthographic orientation">Top</button>
      <button type="button" onClick={() => setCamera("right")} title="Right orthographic orientation">Right</button>
      <span className="viewport-stats">{shape ? `${shape.mesh.indices.length / 3} triangles · ${shape.mesh.edges.length} edges` : "No model"}</span>
      {selected && <button type="button" className="viewport-clear" onClick={() => setSelected(null)}>Clear selection</button>}
    </div>
    <canvas ref={canvasRef} tabIndex={0} onKeyDown={onKeyDown} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={(event) => { const drag = dragRef.current; dragRef.current = null; if (drag && !drag.moved) void pick(event.clientX, event.clientY); }} onPointerCancel={() => { dragRef.current = null; }} onWheel={onWheel} aria-label="OCCT tessellated model. Click a face or edge to inspect it." />
    {!shape && <div className="viewport-empty" role="status"><strong>Viewport ready</strong><span>Load a STEP file to render its measured tessellation.</span></div>}
    {error && <div className="viewport-error" role="alert">{error}</div>}
    {tree && treeOpen && <aside className="viewport-tree" aria-label="Model tree">
      <div className="tree-heading"><div><span>Model tree</span><strong title={tree.sourceName}>{tree.sourceName}</strong></div><button type="button" onClick={() => setTreeOpen(false)} aria-label="Collapse model tree">x</button></div>
      <div className="tree-summary"><span>{tree.summary.faceCount} faces</span><span>{tree.summary.edgeCount} edges</span><span className={tree.summary.is_watertight ? "ok" : "warn"}>{tree.summary.is_watertight ? "watertight" : "open shell"}</span></div>
      <div className="tree-scroll">
        {tree.faces.length > 0 && <div className="tree-group"><div className="tree-group-label">Faces</div><ul>{tree.faces.map((node) => { const active = selected?.kind === "face" && selected.id === node.id; return <li key={`face-${node.id}`}><button type="button" className={active ? "tree-node selected" : "tree-node"} aria-current={active} onClick={() => void applySelection("face", node.id)}><span className="tree-node-label">{node.label}</span><span className="tree-node-detail">{node.detail}</span></button></li>; })}</ul></div>}
        {tree.edges.length > 0 && <div className="tree-group"><div className="tree-group-label">Edges</div><ul>{tree.edges.map((node) => { const active = selected?.kind === "edge" && selected.id === node.id; return <li key={`edge-${node.id}`}><button type="button" className={active ? "tree-node selected" : "tree-node"} aria-current={active} onClick={() => void applySelection("edge", node.id)}><span className="tree-node-label">{node.label}</span><span className="tree-node-detail">{node.detail}</span></button></li>; })}</ul></div>}
        {tree.faces.length === 0 && tree.edges.length === 0 && <div className="tree-empty">No face or edge topology was reported by the kernel for this model.</div>}
      </div>
    </aside>}
    {selected && <aside className="viewport-inspector" aria-live="polite">
      <div className="inspector-heading"><div><span>Selection</span><strong>{selected.kind}</strong></div><button type="button" onClick={() => setSelected(null)} aria-label="Close selection inspector">x</button></div>
      <dl>
        <div><dt>Kernel ID</dt><dd><code>{selected.id}</code></dd></div>
        {selected.kind === "face" ? <div><dt>Boundary edges</dt><dd>{selected.entity.edge_ids.length}</dd></div> : <><div><dt>Length</dt><dd>{selected.entity.length_mm.toFixed(3)} mm</dd></div><div><dt>Closed curve</dt><dd>{selected.entity.is_closed ? "Yes" : "No"}</dd></div></>}
      </dl>
    </aside>}
    {overlay}
  </section>;
});

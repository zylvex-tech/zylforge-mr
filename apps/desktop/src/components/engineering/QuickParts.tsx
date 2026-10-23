import { useState } from "react";
import { Link } from "react-router-dom";
import {
  QUICK_PART_RECIPES,
  buildQuickPart,
  type InvokeFn,
  type QuickPartProgress,
  type QuickPartRecipe,
  type QuickPartResult,
} from "../../domain/quickParts";
import QuickPartsParamEditor from "./QuickPartsParamEditor";
import { publishLoadedShape } from "../../domain/loadedShapeStore";
import { viewportActions } from "../../store/useViewportStore";
import {
  notifyEngineeringStateChanged,
  useProjectStatusStore,
} from "../../domain/projectStatus";
import "./QuickParts.css";

// Quick Parts — one-click parametric part builders.
//
// Each button authors the recipe's features into the session model (the same
// records the feature history, the integrity evaluation and save/reopen read)
// and then has the KERNEL replay the model into real OCCT geometry. There is
// no side-channel geometry: the shape on screen is the model regenerated, so
// the part can be saved, reopened, edited feature-by-feature, and undone as
// one unit.

function progressLabel(progress: QuickPartProgress): string {
  switch (progress.phase) {
    case "capturing":
      return "Opening an undo frame…";
    case "authoring":
      return `Authoring feature ${progress.step}/${progress.total} — ${progress.feature}…`;
    case "regenerating":
      return "Replaying the model through the kernel…";
    case "done":
      return "Built.";
  }
}

export default function QuickParts({ invoke }: { invoke: InvokeFn }) {
  const [buildingId, setBuildingId] = useState<string | null>(null);
  const [progress, setProgress] = useState<QuickPartProgress | null>(null);
  const [result, setResult] = useState<QuickPartResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function build(recipe: QuickPartRecipe): Promise<void> {
    setBuildingId(recipe.id);
    setResult(null);
    setError(null);
    try {
      const outcome = await buildQuickPart(invoke, recipe, setProgress);
      // The regenerated result becomes THE loaded model everywhere: the
      // workbench inspector, the 3D viewport and the immersive view all read
      // the same slot. Provenance stays null — a model replay has no single
      // approval token, and inventing one would lie.
      publishLoadedShape(outcome.shape);
      viewportActions.confirm(outcome.shape, null);
      notifyEngineeringStateChanged();
      void useProjectStatusStore.getState().refresh();
      setResult(outcome);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBuildingId(null);
      setProgress(null);
    }
  }

  const busy = buildingId !== null;

  async function handleBuildFromParams(recipe: QuickPartRecipe): Promise<void> {
    setBuildingId(recipe.id);
    setResult(null);
    setError(null);
    try {
      const outcome = await buildQuickPart(invoke, recipe, setProgress);
      publishLoadedShape(outcome.shape);
      viewportActions.confirm(outcome.shape, null);
      notifyEngineeringStateChanged();
      void useProjectStatusStore.getState().refresh();
      setResult(outcome);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBuildingId(null);
      setProgress(null);
    }
  }

  return (
    <section className="qp-section" aria-label="Quick Parts">
      <div className="section-block-head">
        <h2 className="section-title">Quick Parts</h2>
        <p className="qp-subtitle">
          One click builds a complete parametric part — every feature recorded, real OCCT geometry on screen.
        </p>
      </div>

      <QuickPartsParamEditor
        onSelectRecipe={() => {
          // When a recipe is selected from the param editor, update the UI to show
          // the default recipe's name/desc, but don't build yet
          setResult(null);
          setError(null);
        }}
        onBuild={handleBuildFromParams}
      />

      <div className="qp-grid">
        {QUICK_PART_RECIPES.map((recipe) => (
          <button
            key={recipe.id}
            type="button"
            data-testid={`qp-${recipe.id}`}
            className="qp-card"
            disabled={busy}
            aria-busy={buildingId === recipe.id}
            onClick={() => void build(recipe)}
          >
            <span className="qp-name">{recipe.name}</span>
            <span className="qp-desc">{recipe.description}</span>
            <span className="qp-meta">
              {recipe.steps.length} {recipe.steps.length === 1 ? "feature" : "features"}
              {buildingId === recipe.id && progress ? ` · ${progressLabel(progress)}` : ""}
            </span>
          </button>
        ))}
      </div>

      {result && (
        <div className="qp-result" role="status" data-testid="qp-result">
          <strong>{result.recipeId}</strong> built in {(result.totalMs / 1000).toFixed(1)}s — kernel-measured
          volume {result.volumeMm3.toLocaleString(undefined, { maximumFractionDigits: 2 })} mm³,{" "}
          {result.featureIds.length} features in the history.{" "}
          <Link to="/app/engineering/viewport">Open the 3D viewport</Link>
        </div>
      )}

      {error && (
        <div className="qp-error" role="alert" data-testid="qp-error">
          <div>{error.endsWith(".") || error.endsWith("—") ? error : `${error}.`}</div>
          <div>The build rolled back — the model is exactly as it was before the click.</div>
        </div>
      )}

      <p className="governance-note">
        Building a part records its features in the parametric model and regenerates the scene from that model —
        it is one undo unit, and it saves and reopens like any native project.
      </p>
    </section>
  );
}

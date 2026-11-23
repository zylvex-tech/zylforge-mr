import { Link, useParams } from "react-router-dom";
import NotFoundPage from "../NotFoundPage";

export const LEARNING_PATHS: Record<string, { title: string; summary: string; steps: string[]; status: string }> = {
  "getting-started": {
    title: "Getting Started with ZylForge",
    summary: "Learn the local-first engineering workflow from launch to a saved project.",
    steps: ["Open the Engineering Workbench", "Load the bundled sample or choose a STEP file", "Inspect measured geometry and topology", "Save a project reference and reopen it later"],
    status: "The workbench is connected to the local parser and kernel-backed geometry services. Installed-runtime interaction remains separately unverified.",
  },
  engineering: {
    title: "Engineering Fundamentals",
    summary: "Understand solids, faces, edges, tessellation, and kernel-backed evidence.",
    steps: ["Read the model tree", "Use Fit and orthographic camera controls", "Select a face or edge", "Compare inspector values with validation evidence"],
    status: "Source-level engineering services and native tests are real; installed GUI behavior remains unverified.",
  },
  ai: {
    title: "AI Engineering",
    summary: "Understand the boundary between AI interpretation and authoritative kernel results.",
    steps: ["Review provider status", "Enter an engineering intent", "Inspect provenance and confidence", "Treat kernel validation as authoritative"],
    status: "Provider architecture and offline template behavior exist; a live cloud Copilot workflow is not claimed.",
  },
  education: {
    title: "Education Platform",
    summary: "Explore the planned learner and instructor workflow while the education backend is being built.",
    steps: ["Choose an engineering learning path", "Open the live workbench for geometry practice", "Record observations in your own notes", "Watch for institution-backed assignments in a future release"],
    status: "Education screens are scaffolding around the shared engineering model; hosted course and assessment workflows are planned.",
  },
  advanced: {
    title: "Advanced Topics",
    summary: "A reference for advanced engineering workflows that are still being connected.",
    steps: ["Use the command palette", "Review project recovery behavior", "Inspect export and report evidence", "Check lifecycle labels before relying on a capability"],
    status: "Review each capability's lifecycle label. Contracts and tests do not imply an installed user journey.",
  },
  projects: {
    title: "Projects",
    summary: "Understand project identity, source fingerprints, recent projects, and recovery boundaries.",
    steps: ["Load a STEP source", "Save a versioned project reference", "Reopen and verify the source fingerprint", "Review recent and recoverable projects"],
    status: "Native save/open/recovery services and tests exist. Save As and native dialogs remain environment-blocked.",
  },
  aerospace: {
    title: "Aerospace: Airfoils & Wings",
    summary: "Generate, inspect and export NACA sections, then loft a two-station wing — entirely offline.",
    steps: [
      "Choose Airfoil (four-digit) or Airfoil 5 in the Modelling panel",
      "Preview & inspect the section (thickness, camber, LE radius, area)",
      "Export the section as .dat, or parse a .dat file and extrude it",
      "Build a two-station wing with different root and tip chords",
      "Edit the airfoil parameters in Feature history and regenerate",
    ],
    status: "The kernel generators, inspection, .dat parsing and wing loft are covered by native tests. The full tutorial text is in docs/aerospace/TUTORIALS.md; the installed GUI journey was not clicked through in this build.",
  },
  "step-import": {
    title: "STEP Import",
    summary: "Follow the real import path from a STEP source to isolated parsing and OCCT topology.",
    steps: ["Choose a STEP source", "Parse it in the isolated parser process", "Inspect measured geometry and topology", "Treat parser failures as actionable errors"],
    status: "The isolated parser and OCCT path are covered by native tests; installed GUI import remains unverified.",
  },
  viewport: {
    title: "Viewport",
    summary: "Use camera controls, rendering, and topology-aware selection in the engineering workbench.",
    steps: ["Fit the model", "Use camera presets", "Select a face or edge", "Read the selected entity in the inspector"],
    status: "Viewport and topology mapping exist in source; installed interaction and visual quality remain unverified.",
  },
  selection: {
    title: "Selection",
    summary: "Understand how visible picks map to stable kernel topology IDs.",
    steps: ["Select a rendered face", "Select a rendered edge", "Inspect the stable entity ID", "Clear or replace the selection"],
    status: "Selection contracts and native topology IDs are tested; installed GUI selection remains unverified.",
  },
  measurements: {
    title: "Measurements",
    summary: "Read volume, area, bounds, topology counts, and evidence associated with kernel results.",
    steps: ["Load a model", "Review the measurement panel", "Check the evidence source and fingerprint", "Treat unresolved results as unavailable"],
    status: "Kernel-backed measurements exist for the verified geometry path. Interactive measurement breadth remains partial.",
  },
  validation: {
    title: "Validation",
    summary: "Interpret deterministic geometry and source-integrity checks without confusing them with visual heuristics.",
    steps: ["Run available validation checks", "Review PASS, WARNING, FAIL, or UNAVAILABLE", "Inspect entity references and evidence", "Revalidate after the source changes"],
    status: "Validation evidence is structured and kernel-backed where implemented; the full subsystem remains partial.",
  },
  saving: {
    title: "Saving Projects",
    summary: "Understand authoritative project writes, backups, and the current Save As boundary.",
    steps: ["Save an existing project reference", "Confirm atomic replacement and backup behavior", "Review recovery state", "Do not treat Save As as available until native dialogs are restored"],
    status: "Save/open and recovery are source-level partial. Native dialogs and production Save As are environment-blocked.",
  },
  recovery: {
    title: "Recovery",
    summary: "Recover bounded native snapshots without overwriting the authoritative project.",
    steps: ["Detect a recoverable snapshot", "Review its source and timestamp", "Restore or discard it explicitly", "Handle corrupt snapshots as errors"],
    status: "Native recovery validation and tests exist. Installed recovery behavior remains unverified.",
  },
  settings: {
    title: "Settings",
    summary: "Review application, workspace, provider, and appearance settings with honest lifecycle labels.",
    steps: ["Open settings", "Review enabled capabilities", "Keep secrets outside projects and renderer persistence", "Use diagnostics for unavailable services"],
    status: "Settings surfaces are partial and do not establish hosted identity or provider availability.",
  },
};

export default function LearningPathPage() {
  const { topic = "getting-started" } = useParams();
  const path = LEARNING_PATHS[topic];
  if (!path) return <NotFoundPage />;
  const topics = Object.keys(LEARNING_PATHS);
  const currentIndex = Math.max(0, topics.findIndex((key) => key === topic));
  const previous = topics[currentIndex - 1];
  const next = topics[currentIndex + 1];
  return (
    <div className="help-page">
      <div className="help-header">
        <h1>{path.title}</h1>
        <p className="help-subtitle">{path.summary}</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Learning steps</h2>
          <ol className="help-list">{path.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        </section>
        <section className="help-section">
          <h2>Current capability status</h2>
          <p>{path.status}</p>
        </section>
        <nav aria-label="Learning path" className="help-nav">
          <Link to="/help/learning">Learning Center</Link>
          {previous && <Link to={`/help/learning/${previous}`}>Previous: {LEARNING_PATHS[previous].title}</Link>}
          {next && <Link to={`/help/learning/${next}`}>Next: {LEARNING_PATHS[next].title}</Link>}
          <Link to="/app/engineering/workbench">Open Engineering Workbench</Link>
        </nav>
      </div>
    </div>
  );
}

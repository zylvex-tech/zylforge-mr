import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";
import { appDataDir } from "@tauri-apps/api/path";
import ModuleLibrary from "../education/ModuleLibrary";
import WorkspaceSwitcher from "../WorkspaceSwitcher";
import EngineeringViewport from "../engineering/EngineeringViewport";
import { useWorkspace } from "../../contexts/WorkspaceContext";
import { parseRecentProjects, type RecentProject } from "../../domain/recentProjects";
import { parseShapeResult } from "../engineering/geometry-contract";
import { parseAiCapabilities, type AiCapabilities } from "../../domain/aiCapabilities";
import { useInstitutionAdmin, assignmentStatusLabel, type AssignmentStatus } from "../../domain/institutionAdmin";
import { useTeamSpaces } from "../../domain/teamSpaces";
import { useLoadedShape, publishLoadedShape } from "../../domain/loadedShapeStore";
import { pushNotification } from "../../domain/notifications";
import { useAppVersion } from "../../hooks/useAppVersion";

// ZylForge domain screens — real, local-first surfaces. No "coming soon"
// strings: every screen performs real work against local state, the native
// kernel (guarded), or localStorage-backed stores. Native commands are always
// wrapped so a not-yet-registered command renders an honest state instead of
// throwing.

const PENDING_PROJECT_PATH_KEY = "zylforge-pending-project-path";

function useRecentProjects(): { projects: RecentProject[]; loading: boolean; error: string | null } {
  const [projects, setProjects] = useState<RecentProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!("__TAURI_INTERNALS__" in window)) {
      setProjects([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const raw = await invoke<string>("list_recent_projects");
      setProjects(parseRecentProjects(raw));
    } catch (reason) {
      setError(`Could not read recent projects. ${String(reason)}`);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { projects, loading, error };
}

function openRecentProject(path: string, navigate: ReturnType<typeof useNavigate>): void {
  try {
    localStorage.setItem(PENDING_PROJECT_PATH_KEY, path);
  } catch {
    // ignore storage failures; the workbench still opens
  }
  navigate("/app/engineering/workbench?zf_action=open-project");
}

// ── Workspace ─────────────────────────────────────────────────────────────
export function WorkspaceScreen() {
  const { workspace, setCurrentWorkspace, createWorkspace, getWorkspaceRole } = useWorkspace();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const navigate = useNavigate();
  const { projects, loading, error } = useRecentProjects();

  const current =
    workspace.availableWorkspaces.find((w) => w.id === workspace.currentWorkspaceId) ?? null;

  function onCreateWorkspace(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!newWorkspaceName.trim()) return;
    const created = createWorkspace(newWorkspaceName, "personal");
    setNewWorkspaceName("");
    pushNotification("info", `Workspace created: ${created.name}`, "Stored locally on this device.");
  }

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">🗂️</span>
          <div>
            <h1 className="screen-title">Workspace</h1>
            <p className="screen-domain">Personal · Institutional · Collaborative</p>
          </div>
        </div>
        <span className="connection-badge connected">
          <span className="dot" />
          {workspace.availableWorkspaces.length} workspace{workspace.availableWorkspaces.length === 1 ? "" : "s"} · local
        </span>
      </header>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Current workspace</span>
          <span className="kpi-value">{current?.name ?? "None"}</span>
          <span className="kpi-sub">{current ? `${current.type} · ${getWorkspaceRole(current.id) ?? "member"} · ${current.plan} plan` : "Switch or create below"}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Recent projects</span>
          <span className="kpi-value accent">{projects.length}</span>
          <span className="kpi-sub">{loading ? "loading…" : error ? "unavailable" : "on this device"}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Storage</span>
          <span className="kpi-value accent">local</span>
          <span className="kpi-sub">no cloud dependency</span>
        </div>
      </div>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">All workspaces</h2>
          <button type="button" className="table-action-btn" onClick={() => setSwitcherOpen(true)}>Switch workspace</button>
        </div>
        <div className="section-block-body">
          {workspace.availableWorkspaces.length === 0 ? (
            <div className="empty-state">
              <strong>No workspaces yet</strong>
              <span>Create one below to scope your projects, roles, and capabilities.</span>
            </div>
          ) : (
            <div className="domain-card-grid">
              {workspace.availableWorkspaces.map((ws) => {
                const active = ws.id === workspace.currentWorkspaceId;
                return (
                  <div key={ws.id} className="domain-card" style={active ? { borderColor: "var(--ind-accent-dim)" } : undefined}>
                    <span className="domain-card-icon" aria-hidden="true">
                      {ws.type === "personal" ? "👤" : ws.type === "institutional" ? "🏛️" : "👥"}
                    </span>
                    <h3 className="domain-card-title">{ws.name}{active ? " · active" : ""}</h3>
                    <p className="domain-card-meta">
                      {ws.type} · {getWorkspaceRole(ws.id) ?? "member"} · {ws.plan} plan · created {new Date(ws.createdAt).toLocaleDateString()}
                    </p>
                    <div className="domain-card-actions">
                      {!active && (
                        <button type="button" className="table-action-btn" onClick={() => setCurrentWorkspace(ws.id)}>
                          Switch
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <form className="inline-form" onSubmit={onCreateWorkspace} style={{ marginTop: 14 }}>
            <input
              type="text"
              value={newWorkspaceName}
              onChange={(event) => setNewWorkspaceName(event.target.value)}
              placeholder="New workspace name (e.g. Drive-link Housing Team)"
              aria-label="New workspace name"
            />
            <button type="submit" className="btn primary" disabled={!newWorkspaceName.trim()}>Create workspace</button>
          </form>
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Recent projects</h2>
          <Link to="/app/projects" className="table-action-btn">Open project explorer →</Link>
        </div>
        <div className="section-block-body">
          {loading && <p className="section-block-sub">Loading recent projects…</p>}
          {!loading && error && <p className="section-block-sub" style={{ color: "var(--ind-err)" }}>{error}</p>}
          {!loading && !error && projects.length === 0 && (
            <div className="empty-state">
              <strong>No recent projects</strong>
              <span>Load a STEP file or save a project in the workbench to build history.</span>
              <Link to="/app/engineering/workbench" className="primary-cta" style={{ marginTop: 10 }}>Open workbench</Link>
            </div>
          )}
          {!loading && projects.length > 0 && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr><th>Project</th><th>Path</th><th>Last opened</th><th></th></tr>
                </thead>
                <tbody>
                  {projects.map((project) => (
                    <tr key={`${project.projectId}:${project.path}`}>
                      <td className="row-title">{project.displayName}</td>
                      <td className="mono-cell" title={project.path}>{project.path}</td>
                      <td className="mono-cell">{new Date(project.lastOpenedUnixMs).toLocaleString()}</td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="table-action-btn" onClick={() => openRecentProject(project.path, navigate)}>Open</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {switcherOpen && <WorkspaceSwitcher onClose={() => setSwitcherOpen(false)} />}
    </div>
  );
}

// ── Projects ──────────────────────────────────────────────────────────────
export function ProjectsScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { projects, loading, error } = useRecentProjects();
  const [showNewHint, setShowNewHint] = useState(false);

  useEffect(() => {
    const action = new URLSearchParams(location.search).get("zf_action");
    if (action === "new") {
      setShowNewHint(true);
      navigate(location.pathname, { replace: true });
    }
  }, [location.pathname, location.search, navigate]);

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">📁</span>
          <div>
            <h1 className="screen-title">Projects</h1>
            <p className="screen-domain">Engineering project explorer</p>
          </div>
        </div>
        <button type="button" className="primary-cta" onClick={() => navigate("/app/engineering/workbench?zf_action=open-project")}>
          + New project
        </button>
      </header>

      {showNewHint && (
        <div className="section-block" style={{ borderColor: "rgba(34, 211, 238, 0.4)" }}>
          <div className="section-block-body">
            <p className="section-block-sub" style={{ color: "var(--ind-text-1)" }}>
              A project is created in the workbench: load or build geometry, then save it as a
              local <code className="mono" style={{ color: "var(--ind-accent)" }}>.zylforge.json</code> file.
            </p>
            <Link to="/app/engineering/workbench?zf_action=open-project" className="btn primary" style={{ marginTop: 10, display: "inline-block" }}>
              Start in the workbench
            </Link>
          </div>
        </div>
      )}

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Recent projects</h2>
          <span className="section-block-sub">{loading ? "reading native history…" : `${projects.length} on this device`}</span>
        </div>
        <div className="section-block-body">
          {loading && <p className="section-block-sub">Loading recent projects…</p>}
          {!loading && error && <p className="section-block-sub" style={{ color: "var(--ind-err)" }}>{error}</p>}
          {!loading && !error && projects.length === 0 && (
            <div className="empty-state">
              <strong>No recent projects</strong>
              <span>Projects you open or save in the workbench appear here.</span>
            </div>
          )}
          {!loading && projects.length > 0 && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr><th>Project</th><th>Path</th><th>Last opened</th><th>Schema</th><th></th></tr>
                </thead>
                <tbody>
                  {projects.map((project) => (
                    <tr key={`${project.projectId}:${project.path}`}>
                      <td className="row-title">{project.displayName}</td>
                      <td className="mono-cell" title={project.path}>{project.path}</td>
                      <td className="mono-cell">{new Date(project.lastOpenedUnixMs).toLocaleString()}</td>
                      <td className="mono-cell">v{project.schemaVersion}</td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="table-action-btn" onClick={() => openRecentProject(project.path, navigate)}>Open</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <p className="screen-footnote" style={{ fontSize: 10.5, color: "var(--ind-text-3)" }}>
        Project files are local <code className="mono">.zylforge.json</code> documents referencing a verified STEP source. Native history requires the desktop app.
      </p>
    </div>
  );
}

// ── Education landing (module library) ────────────────────────────────────
export function EducationScreen() {
  return <ModuleLibrary />;
}

// ── Institution administration ────────────────────────────────────────────
export function InstitutionScreen() {
  const { learners, assignments, addLearner, removeLearner, addAssignment, removeAssignment, setAssignmentStatus } = useInstitutionAdmin();
  const [learnerName, setLearnerName] = useState("");
  const [learnerEmail, setLearnerEmail] = useState("");
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDue, setAssignmentDue] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return date.toISOString().slice(0, 10);
  });

  function onAddLearner(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!learnerName.trim()) return;
    addLearner(learnerName, learnerEmail);
    setLearnerName("");
    setLearnerEmail("");
    pushNotification("info", `Learner added: ${learnerName.trim()}`, "Stored locally.");
  }

  function onAddAssignment(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!assignmentTitle.trim()) return;
    addAssignment(assignmentTitle, new Date(`${assignmentDue}T12:00:00`).getTime());
    setAssignmentTitle("");
    pushNotification("info", `Assignment created: ${assignmentTitle.trim()}`, "Assigned learners appear on the status board.");
  }

  function nextStatus(current: AssignmentStatus | undefined): AssignmentStatus {
    if (current === undefined || current === "graded") return "assigned";
    if (current === "assigned") return "submitted";
    return "graded";
  }

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">🏛️</span>
          <div>
            <h1 className="screen-title">Institution</h1>
            <p className="screen-domain">Local administration · learners &amp; assignments</p>
          </div>
        </div>
        <span className="connection-badge connected">
          <span className="dot" />
          {learners.length} learners · {assignments.length} assignments · local
        </span>
      </header>

      <p className="screen-intro">
        Real local administration: add and remove learners, create assignments, and track
        per-learner status. Everything is stored on this device — no server, no fabricated claims.
      </p>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Learners</span>
          <span className="kpi-value accent">{learners.length}</span>
          <span className="kpi-sub">local roster</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Assignments</span>
          <span className="kpi-value">{assignments.length}</span>
          <span className="kpi-sub">tracked locally</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Graded</span>
          <span className="kpi-value">
            {assignments.reduce((count, a) => count + Object.values(a.statuses).filter((s) => s === "graded").length, 0)}
          </span>
          <span className="kpi-sub">across all assignments</span>
        </div>
      </div>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Learners</h2>
        </div>
        <div className="section-block-body">
          <form className="inline-form" onSubmit={onAddLearner} style={{ marginBottom: 12 }}>
            <input type="text" value={learnerName} onChange={(event) => setLearnerName(event.target.value)} placeholder="Learner name" aria-label="Learner name" />
            <input type="text" value={learnerEmail} onChange={(event) => setLearnerEmail(event.target.value)} placeholder="email (local)" aria-label="Learner email" />
            <button type="submit" className="btn primary" disabled={!learnerName.trim()}>Add learner</button>
          </form>
          {learners.length === 0 ? (
            <div className="empty-state">
              <strong>No learners yet</strong>
              <span>Add a learner to build the local roster.</span>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Added</th><th></th></tr>
                </thead>
                <tbody>
                  {learners.map((learner) => (
                    <tr key={learner.id}>
                      <td className="row-title">{learner.name}</td>
                      <td className="mono-cell">{learner.email}</td>
                      <td className="mono-cell">{new Date(learner.addedAt).toLocaleDateString()}</td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="table-action-btn" onClick={() => removeLearner(learner.id)}>Remove</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Assignments</h2>
        </div>
        <div className="section-block-body">
          <form className="inline-form" onSubmit={onAddAssignment} style={{ marginBottom: 12 }}>
            <input type="text" value={assignmentTitle} onChange={(event) => setAssignmentTitle(event.target.value)} placeholder="Assignment title" aria-label="Assignment title" />
            <input type="date" value={assignmentDue} onChange={(event) => setAssignmentDue(event.target.value)} aria-label="Due date" />
            <button type="submit" className="btn primary" disabled={!assignmentTitle.trim()}>Create assignment</button>
          </form>
          {assignments.length === 0 ? (
            <div className="empty-state">
              <strong>No assignments yet</strong>
              <span>Create an assignment, then click a status cell to advance it (assigned → submitted → graded).</span>
            </div>
          ) : (
            assignments.map((assignment) => (
              <div key={assignment.id} style={{ marginBottom: 16 }}>
                <div className="section-block-head" style={{ padding: "8px 10px" }}>
                  <h3 className="section-block-title">{assignment.title}</h3>
                  <div className="table-actions">
                    <span className="section-block-sub">due {new Date(assignment.dueUnixMs).toLocaleDateString()}</span>
                    <button type="button" className="table-action-btn" onClick={() => removeAssignment(assignment.id)}>Remove</button>
                  </div>
                </div>
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr><th>Learner</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {learners.map((learner) => {
                        const status = assignment.statuses[learner.id];
                        const pillClass = status === "graded" ? "ok" : status === "submitted" ? "info" : status === "assigned" ? "warn" : "";
                        return (
                          <tr key={learner.id}>
                            <td className="row-title">{learner.name}</td>
                            <td>
                              <button
                                type="button"
                                className={`status-pill ${pillClass}`}
                                onClick={() => setAssignmentStatus(assignment.id, learner.id, nextStatus(status))}
                                title="Click to advance: assigned → submitted → graded"
                              >
                                {status ? assignmentStatusLabel(status) : "Not assigned — click to assign"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

// ── Collaboration ─────────────────────────────────────────────────────────
export function CollaborationScreen() {
  const { teams, createTeam, removeTeam, addMember, removeMember } = useTeamSpaces();
  const { projects } = useRecentProjects();
  const [teamName, setTeamName] = useState("");
  const [memberNames, setMemberNames] = useState<Record<string, string>>({});
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  function onCreateTeam(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!teamName.trim()) return;
    createTeam(teamName);
    setTeamName("");
    pushNotification("info", `Team created: ${teamName.trim()}`, "Local team space.");
  }

  function onAddMember(teamId: string, event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const name = (memberNames[teamId] ?? "").trim();
    if (!name) return;
    addMember(teamId, name);
    setMemberNames((prev) => ({ ...prev, [teamId]: "" }));
  }

  async function copyPath(path: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(path);
      setCopiedPath(path);
      pushNotification("info", "Project bundle path copied", "Share the .zylforge.json path with a teammate on this device.");
      window.setTimeout(() => setCopiedPath(null), 2000);
    } catch {
      pushNotification("error", "Clipboard unavailable", "Copy the path manually from the table.");
    }
  }

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">👥</span>
          <div>
            <h1 className="screen-title">Collaboration</h1>
            <p className="screen-domain">Local team spaces · project bundles</p>
          </div>
        </div>
        <span className="connection-badge connected">
          <span className="dot" />
          {teams.length} teams · local
        </span>
      </header>

      <p className="screen-intro">
        Teams live on this device. Sharing a project means exporting the local{" "}
        <code className="mono" style={{ color: "var(--ind-accent)" }}>.zylforge.json</code> bundle and copying its
        path to a teammate on the same machine — honest local collaboration, no cloud.
      </p>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Team spaces</h2>
        </div>
        <div className="section-block-body">
          <form className="inline-form" onSubmit={onCreateTeam} style={{ marginBottom: 12 }}>
            <input type="text" value={teamName} onChange={(event) => setTeamName(event.target.value)} placeholder="Team name (e.g. Drive-link Housing)" aria-label="Team name" />
            <button type="submit" className="btn primary" disabled={!teamName.trim()}>Create team</button>
          </form>
          {teams.length === 0 ? (
            <div className="empty-state">
              <strong>No team spaces yet</strong>
              <span>Create a team and add members by name.</span>
            </div>
          ) : (
            <div className="team-card" style={{ display: "grid", gap: 12 }}>
              {teams.map((team) => (
                <div key={team.id} className="team-card">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <h3>{team.name}</h3>
                    <button type="button" className="table-action-btn" onClick={() => removeTeam(team.id)}>Delete team</button>
                  </div>
                  <div className="member-list">
                    {team.members.map((member) => (
                      <span key={member.id} className="member-chip">
                        {member.name}
                        <button type="button" onClick={() => removeMember(team.id, member.id)} aria-label={`Remove ${member.name}`}>✕</button>
                      </span>
                    ))}
                    {team.members.length === 0 && <span className="section-block-sub">No members yet.</span>}
                  </div>
                  <form className="inline-form" onSubmit={(event) => onAddMember(team.id, event)}>
                    <input
                      type="text"
                      value={memberNames[team.id] ?? ""}
                      onChange={(event) => setMemberNames((prev) => ({ ...prev, [team.id]: event.target.value }))}
                      placeholder="Add member by name"
                      aria-label={`Add member to ${team.name}`}
                    />
                    <button type="submit" className="btn" disabled={!(memberNames[team.id] ?? "").trim()}>Add</button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Export a project bundle</h2>
          <span className="section-block-sub">the .zylforge.json file is the shareable bundle</span>
        </div>
        <div className="section-block-body">
          {projects.length === 0 ? (
            <div className="empty-state">
              <strong>No saved projects to share</strong>
              <span>Save a project in the workbench first — its .zylforge.json is the bundle.</span>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr><th>Project</th><th>Bundle path</th><th></th></tr>
                </thead>
                <tbody>
                  {projects.map((project) => (
                    <tr key={`${project.projectId}:${project.path}`}>
                      <td className="row-title">{project.displayName}</td>
                      <td className="mono-cell" title={project.path}>{project.path}</td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="table-action-btn" onClick={() => void copyPath(project.path)}>
                            {copiedPath === project.path ? "Copied ✓" : "Copy path"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="section-block-sub" style={{ marginTop: 10 }}>
            The bundle references its verified STEP source; copy both files to share the project.
          </p>
        </div>
      </section>
    </div>
  );
}

// ── XR / immersive ────────────────────────────────────────────────────────
export function XrScreen() {
  const shape = useLoadedShape((state) => state.shape);
  const navigate = useNavigate();
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);

  async function loadSample(): Promise<void> {
    if (!("__TAURI_INTERNALS__" in window)) {
      setLoadState("error");
      setLoadError("The kernel is only available in the ZylForge desktop app.");
      return;
    }
    setLoadState("loading");
    setLoadError(null);
    try {
      const raw = await invoke<string>("load_sample_model");
      const parsed = parseShapeResult(raw);
      publishLoadedShape(parsed);
      setLoadState("idle");
      pushNotification("step-loaded", "Sample model loaded for immersive view", `${parsed.face_count} faces measured by OCCT.`);
    } catch (reason) {
      setLoadState("error");
      setLoadError(String(reason));
    }
  }

  function toggleFullscreen(): void {
    const element = document.querySelector<HTMLElement>(".xr-viewport-frame");
    if (!element) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void element.requestFullscreen().catch(() => pushNotification("error", "Fullscreen unavailable", "The runtime rejected the fullscreen request."));
    }
  }

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">🥽</span>
          <div>
            <h1 className="screen-title">Immersive / XR</h1>
            <p className="screen-domain">Fullscreen WebGL model view · local only</p>
          </div>
        </div>
        <span className="connection-badge connected">
          <span className="dot" />
          {shape ? "model loaded" : "no model"}
        </span>
      </header>

      <p className="screen-intro">
        A fullscreen viewport of the model currently loaded in the app — the same OCCT-measured
        geometry as the workbench. This is a real WebGL render, honestly local-only: there is no
        VR/AR hardware integration in this build.
      </p>

      <div className="xr-stage">
        <div className="xr-viewport-frame">
          {shape ? (
            <EngineeringViewport shape={shape} />
          ) : (
            <div className="empty-state" style={{ minHeight: 460, justifyContent: "center" }}>
              <strong>No model loaded</strong>
              <span>Load a model in the workbench, or load the bundled sample here.</span>
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <button type="button" className="primary-cta" disabled={loadState === "loading"} onClick={() => void loadSample()}>
                  {loadState === "loading" ? "Loading sample…" : "Load sample model"}
                </button>
                <button type="button" className="btn" onClick={() => navigate("/app/engineering/workbench")}>Open workbench</button>
              </div>
              {loadState === "error" && <p className="section-block-sub" style={{ color: "var(--ind-err)" }}>{loadError}</p>}
            </div>
          )}
        </div>
        <div className="xr-hint">
          <span>Orbit: drag · Pan: Shift+drag · Zoom: scroll · Fit: toolbar button</span>
          <button type="button" className="btn" style={{ marginLeft: "auto" }} onClick={toggleFullscreen} disabled={!shape}>
            {document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Integrations ──────────────────────────────────────────────────────────
export function IntegrationsScreen() {
  const [capabilities, setCapabilities] = useState<AiCapabilities | null>(null);
  const [capsError, setCapsError] = useState<string | null>(null);

  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) {
      setCapsError("AI provider registry requires the desktop app.");
      return;
    }
    let active = true;
    invoke<string>("ai_capabilities")
      .then((raw) => active && setCapabilities(parseAiCapabilities(raw)))
      .catch((reason) => active && setCapsError(String(reason)));
    return () => {
      active = false;
    };
  }, []);

  const providers = capabilities?.textIntent.providers ?? [];

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">🔌</span>
          <div>
            <h1 className="screen-title">Integrations</h1>
            <p className="screen-domain">AI providers · Ollama · MCP · connectors</p>
          </div>
        </div>
        <span className="connection-badge connected">
          <span className="dot" />
          {providers.filter((p) => p.ready).length} provider{providers.filter((p) => p.ready).length === 1 ? "" : "s"} ready
        </span>
      </header>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">AI providers</span>
          <span className="kpi-value accent">{providers.length || "—"}</span>
          <span className="kpi-sub">{capsError ? "registry unavailable" : "from the live registry"}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Ollama</span>
          <span className="kpi-value">{providers.find((p) => p.id === "local-ollama")?.ready ? "ready" : "off"}</span>
          <span className="kpi-sub">local runtime probe</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">MCP servers</span>
          <span className="kpi-value">0</span>
          <span className="kpi-sub">none connected</span>
        </div>
      </div>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">AI providers</h2>
          <span className="section-block-sub">live registry from ai_capabilities</span>
        </div>
        <div className="section-block-body">
          {capsError ? (
            <div className="empty-state">
              <strong>Registry unavailable</strong>
              <span>{capsError} Configure providers in the AI Engineer screen.</span>
            </div>
          ) : capabilities === null ? (
            <p className="section-block-sub">Reading provider registry…</p>
          ) : (
            providers.map((provider) => (
              <div key={provider.id} className="provider-row">
                <div>
                  <div className="provider-row-name">{provider.name}</div>
                  <div className="provider-row-meta">{provider.id} · {provider.kind}{provider.model ? ` · ${provider.model}` : ""}</div>
                </div>
                <span className={`status-pill ${provider.ready ? "ok" : "warn"}`}>{provider.availability.replaceAll("_", " ")}</span>
              </div>
            ))
          )}
          <p className="section-block-sub" style={{ marginTop: 10 }}>
            Ollama status comes from the same registry probe; run a local Ollama server and test it in
            the AI Engineer's provider management panel.
          </p>
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">MCP</h2>
          <span className="status-pill warn">no MCP server connected</span>
        </div>
        <div className="section-block-body">
          <p className="section-block-sub" style={{ lineHeight: 1.6 }}>
            No Model Context Protocol server is connected in this build. MCP would let external tools
            (Stitch, Playwright, GitHub) act inside ZylForge; nothing is connected yet, so no MCP tool
            is exposed and nothing claims otherwise.
          </p>
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Connectors</h2>
        </div>
        <div className="section-block-body">
          <div className="domain-card-grid">
            <div className="domain-card">
              <span className="domain-card-title">STEP geometry</span>
              <p className="domain-card-meta">ISO 10303 AP203/AP214 import/export through the OCCT kernel — live.</p>
              <span className="status-pill ok">live</span>
            </div>
            <div className="domain-card">
              <span className="domain-card-title">Materials catalog</span>
              <p className="domain-card-meta">24 cited engineering materials in the Material Library — local.</p>
              <span className="status-pill ok">live</span>
            </div>
            <div className="domain-card">
              <span className="domain-card-title">Project files</span>
              <p className="domain-card-meta">.zylforge.json documents with source verification — live.</p>
              <span className="status-pill ok">live</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

// ── Administration ────────────────────────────────────────────────────────
const LOCAL_STORAGE_KEYS = [
  "zylforge-workspace",
  "zylforge-notifications",
  "zylforge-ai-chat",
  "zylforge-institution-admin",
  "zylforge-team-spaces",
  "zf-local-settings",
  "zf-theme",
  "zylforge-intent",
  "zylforge-local-recovery",
];

export function AdministrationScreen() {
  const [kernelStatus, setKernelStatus] = useState<string>("checking…");
  const [dataDir, setDataDir] = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<string | null>(null);
  const appVersion = useAppVersion();

  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) {
      setKernelStatus("preview mode (browser) — kernel unavailable");
      return;
    }
    invoke<string>("get_kernel_status")
      .then(setKernelStatus)
      .catch((reason) => setKernelStatus(`kernel init failed: ${String(reason)}`));
    void appDataDir()
      .then(setDataDir)
      .catch(() => setDataDir(null));
  }, []);

  function resetLocalData(): void {
    const confirmed = window.confirm(
      "Reset ALL local ZylForge data?\n\nThis clears workspaces, notifications, AI chat history, institution rosters, team spaces, settings, and intent/theme data on this device. Native recent-project history and recovery snapshots are cleared separately (they live in the app data folder).",
    );
    if (!confirmed) return;
    for (const key of LOCAL_STORAGE_KEYS) {
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore individual failures
      }
    }
    setResetResult("Local data cleared. The application will reload with a fresh personal workspace.");
    pushNotification("info", "Local data reset", "Workspaces, chat, rosters, teams, and settings were cleared.");
    window.setTimeout(() => window.location.reload(), 900);
  }

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">🛠️</span>
          <div>
            <h1 className="screen-title">Administration</h1>
            <p className="screen-domain">System diagnostics · local license · data</p>
          </div>
        </div>
        <span className="connection-badge connected">
          <span className="dot" />
          {kernelStatus.includes("preview") ? "preview" : kernelStatus.includes("failed") ? "kernel error" : "kernel connected"}
        </span>
      </header>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Runtime</h2>
        </div>
        <div className="section-block-body">
          <div className="diagnostics-grid">
            <div className="diagnostic-row"><span className="diagnostic-label">Kernel</span><span className="diagnostic-value">{kernelStatus}</span></div>
            <div className="diagnostic-row"><span className="diagnostic-label">Geometry engine</span><span className="diagnostic-value">OCCT 8.0.0 · millimetres</span></div>
            <div className="diagnostic-row"><span className="diagnostic-label">Application</span><span className="diagnostic-value">ZylForge desktop v{appVersion}</span></div>
            <div className="diagnostic-row"><span className="diagnostic-label">Runtime</span><span className="diagnostic-value">{("__TAURI_INTERNALS__" in window) ? "Tauri 2 (WebView2)" : "browser preview"}</span></div>
            <div className="diagnostic-row"><span className="diagnostic-label">App data directory</span><span className="diagnostic-value">{dataDir ?? "not available in this runtime"}</span></div>
          </div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">License</h2>
        </div>
        <div className="section-block-body">
          <div className="diagnostics-grid">
            <div className="diagnostic-row"><span className="diagnostic-label">Tier</span><span className="diagnostic-value">Local free tier</span></div>
            <div className="diagnostic-row"><span className="diagnostic-label">Entitlements</span><span className="diagnostic-value">All local capabilities: STEP, AI intent, materials, machining, education, teams</span></div>
            <div className="diagnostic-row"><span className="diagnostic-label">Validation</span><span className="diagnostic-value">None required — no server component</span></div>
          </div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-block-head">
          <h2 className="section-block-title">Local data</h2>
        </div>
        <div className="section-block-body">
          <div className="reset-zone">
            <p>
              Reset every localStorage-backed store on this device: workspaces, notifications, AI chat
              history, institution rosters, team spaces, settings, intent and theme. Native recent-project
              history and recovery snapshots stay in the app-data folder.
            </p>
            <button type="button" onClick={resetLocalData}>Reset local data</button>
          </div>
          {resetResult && <p className="section-block-sub" style={{ color: "var(--ind-ok)", marginTop: 10 }}>{resetResult}</p>}
        </div>
      </section>
    </div>
  );
}

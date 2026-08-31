import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { parseRecentProjects, type RecentProject } from "../domain/recentProjects";

type RecentProjectsProps = {
  enabled: boolean;
  refreshToken?: number;
  onOpen: (path: string) => void;
};

function RecentProjects({ enabled, refreshToken = 0, onOpen }: RecentProjectsProps) {
  const [projects, setProjects] = useState<RecentProject[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      setProjects([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const raw = await invoke<string>("list_recent_projects");
      setProjects(parseRecentProjects(raw));
    } catch (reason) {
      setError(`Could not load recent projects. ${String(reason)}`);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => { void load(); }, [load, refreshToken]);

  async function remove(project: RecentProject) {
    try {
      await invoke("remove_recent_project", { projectId: project.projectId });
      setProjects((items) => items.filter((item) => item.projectId !== project.projectId));
    } catch (reason) {
      setError(`Could not remove recent-project metadata. ${String(reason)}`);
    }
  }

  async function clear() {
    try {
      await invoke("clear_recent_projects");
      setProjects([]);
    } catch (reason) {
      setError(`Could not clear recent-project history. ${String(reason)}`);
    }
  }

  return (
    <section className="recent-projects" aria-labelledby="recent-projects-title">
      <div className="recent-projects-head">
        <h3 id="recent-projects-title">Recent projects</h3>
        {projects.length > 0 && (
          <button className="btn ghost" type="button" onClick={() => void clear()} aria-label="Clear recent project history">
            Clear history
          </button>
        )}
      </div>
      {loading && <p className="project-save-note" role="status">Loading recent projects…</p>}
      {!loading && error && <p className="recent-projects-error" role="alert">{error}</p>}
      {!loading && !error && projects.length === 0 && <p className="project-save-note">No recent projects</p>}
      {!loading && projects.length > 0 && (
        <ul className="recent-project-list">
          {projects.map((project) => (
            <li key={`${project.projectId}:${project.path}`} className="recent-project-item">
              <button className="recent-project-open" type="button" onClick={() => onOpen(project.path)} aria-label={`Open recent project ${project.displayName}`}>
                <strong>{project.displayName}</strong>
                <span title={project.path}>{project.path}</span>
              </button>
              <button className="recent-project-remove" type="button" onClick={() => void remove(project)} aria-label={`Remove ${project.displayName} from recent projects`} title="Remove from recent projects only">
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default RecentProjects;

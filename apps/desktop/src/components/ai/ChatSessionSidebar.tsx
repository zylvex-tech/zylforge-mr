import { useEffect, useState } from "react";
import { useSessionStore, type ChatSessionMeta } from "../../domain/ai/sessionStore";
import { useChatStore } from "../../domain/ai/chatStore";
import "./ChatSessionSidebar.css";

interface ChatSessionSidebarProps {
  onExportSession?: (sessionId: string, format: "markdown" | "json") => void;
}

export default function ChatSessionSidebar({ onExportSession }: ChatSessionSidebarProps) {
  const { sessions, activeSessionId, createSession, deleteSession, renameSession, setActiveSession } =
    useSessionStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  // D-03: the index lives in localStorage; without this hydrate the sidebar
  // always opened on "No chats yet" while a real thread was on screen.
  // (loadSessions keeps a still-valid active id, so re-opening is safe.)
  useEffect(() => {
    useSessionStore.getState().loadSessions();
  }, []);

  /** Highlight the row AND switch the displayed thread — never one without the other. */
  function openSession(id: string) {
    setActiveSession(id);
    useChatStore.getState().switchSession(id);
  }

  function handleNewChat() {
    // Don't stack empty "New chat" rows: if the current session was never
    // written to, reusing it keeps the list meaningful.
    const sessionsState = useSessionStore.getState();
    const current = sessionsState.activeSessionId
      ? sessionsState.sessions.find((s) => s.id === sessionsState.activeSessionId)
      : undefined;
    const threadEmpty = useChatStore.getState().messages.length === 0;
    if (current && current.messageCount === 0 && threadEmpty) {
      openSession(current.id);
      return;
    }
    const id = createSession();
    openSession(id);
  }

  function handleRename(session: ChatSessionMeta) {
    setEditingId(session.id);
    setEditTitle(session.title);
    setMenuOpen(null);
  }

  function commitRename(id: string) {
    if (editTitle.trim()) renameSession(id, editTitle.trim());
    setEditingId(null);
  }

  function handleDelete(id: string) {
    const chat = useChatStore.getState();
    const deletingDisplayedThread = chat.activeSessionId === id;
    deleteSession(id);
    if (deletingDisplayedThread) {
      // Keep list == highlight == thread: move to the next surviving session,
      // or clear to an honest empty thread when none remain.
      const remaining = useSessionStore.getState();
      if (
        remaining.activeSessionId &&
        remaining.sessions.some((s) => s.id === remaining.activeSessionId)
      ) {
        chat.switchSession(remaining.activeSessionId);
      } else {
        chat.detachSession();
      }
    }
    setMenuOpen(null);
  }

  function handleExport(id: string, format: "markdown" | "json") {
    if (onExportSession) {
      onExportSession(id, format);
    } else {
      // Fallback: download as file
      const { exportSession } = useSessionStore.getState();
      const content = exportSession(id, format);
      const ext = format === "json" ? "json" : "md";
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `zylforge-chat-${id}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setMenuOpen(null);
  }

  function formatTime(ts: number): string {
    const d = new Date(ts);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  }

  return (
    <aside className="chat-session-sidebar" data-testid="session-sidebar">
      <div className="session-sidebar-header">
        <h3>Chats</h3>
        <button
          type="button"
          className="session-new-btn"
          data-testid="new-chat"
          onClick={handleNewChat}
          title="New chat"
        >
          + New
        </button>
      </div>

      <ul className="session-list">
        {sessions.length === 0 && (
          <li className="session-empty">No chats yet. Start a new conversation.</li>
        )}
        {sessions.map((s) => (
          <li
            key={s.id}
            className={`session-item ${s.id === activeSessionId ? "active" : ""}`}
            onClick={() => openSession(s.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter") openSession(s.id);
            }}
            role="button"
            tabIndex={0}
            aria-current={s.id === activeSessionId ? "true" : undefined}
          >
            <div className="session-item-main">
              {editingId === s.id ? (
                <input
                  className="session-rename-input"
                  data-testid="session-rename-input"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onBlur={() => commitRename(s.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitRename(s.id);
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="session-title">{s.title}</span>
              )}
              {s.preview && <span className="session-preview">{s.preview}</span>}
              <span className="session-meta">
                {s.messageCount > 0 && <span>{s.messageCount} msgs</span>}
                <span>{formatTime(s.updatedAt)}</span>
              </span>
            </div>
            <button
              type="button"
              className="session-menu-btn"
              data-testid={`session-menu-${s.id}`}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(menuOpen === s.id ? null : s.id);
              }}
              title="Session options"
            >
              ⋯
            </button>
            {menuOpen === s.id && (
              <div className="session-menu" data-testid={`session-menu-dropdown-${s.id}`}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRename(s);
                  }}
                >
                  Rename
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleExport(s.id, "markdown");
                  }}
                >
                  Export as Markdown
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleExport(s.id, "json");
                  }}
                >
                  Export as JSON
                </button>
                <button
                  type="button"
                  className="session-menu-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(s.id);
                  }}
                >
                  Delete
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}

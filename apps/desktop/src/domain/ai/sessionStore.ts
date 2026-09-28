// AI chat session management — multi-session support with persistence.
//
// Each session is an independent conversation thread with its own message
// history, title, and metadata. Sessions persist to localStorage under
// `zylforge-ai-sessions` (index) and `zylforge-ai-chat-{id}` (messages).

import { create } from "zustand";

const SESSIONS_KEY = "zylforge-ai-sessions";
const SESSION_MSG_PREFIX = "zylforge-ai-chat-";
const MAX_SESSIONS = 100;
const MAX_MESSAGES_PER_SESSION = 200;

export interface ChatSessionMeta {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
  preview: string;
}

export interface SessionStoreState {
  sessions: ChatSessionMeta[];
  activeSessionId: string | null;

  // CRUD
  createSession: () => string;
  deleteSession: (id: string) => void;
  renameSession: (id: string, title: string) => void;
  setActiveSession: (id: string) => void;
  /**
   * Refresh one session's count/preview/updatedAt after its thread changes.
   * `titleSeed` (the thread's FIRST user message) names an untitled session;
   * without it the last message would be used, which is usually assistant prose.
   */
  refreshSessionMeta: (
    id: string,
    messageCount: number,
    lastMessage: string,
    titleSeed?: string,
  ) => void;

  // Export
  exportSession: (id: string, format: "markdown" | "json") => string;
  exportAllSessions: (format: "markdown" | "json") => string;

  // Persistence
  loadSessions: () => void;
  persistSessions: () => void;
}

function newSessionId(): string {
  return `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadSessionIndex(): ChatSessionMeta[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is ChatSessionMeta =>
        !!s && typeof s === "object" && typeof (s as ChatSessionMeta).id === "string",
    );
  } catch {
    return [];
  }
}

function persistSessionIndex(sessions: ChatSessionMeta[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    /* quota exceeded */
  }
}

export function loadSessionMessages(sessionId: string): unknown[] {
  try {
    const raw = localStorage.getItem(`${SESSION_MSG_PREFIX}${sessionId}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSessionMessages(sessionId: string, messages: unknown[]): void {
  const bounded = messages.slice(-MAX_MESSAGES_PER_SESSION);
  try {
    localStorage.setItem(`${SESSION_MSG_PREFIX}${sessionId}`, JSON.stringify(bounded));
  } catch {
    /* quota exceeded */
  }
}

function generateTitle(firstMessage: string): string {
  const trimmed = firstMessage.trim();
  if (trimmed.length <= 60) return trimmed;
  return trimmed.slice(0, 57) + "…";
}

function generatePreview(lastMessage: string): string {
  const trimmed = lastMessage.trim();
  if (trimmed.length <= 100) return trimmed;
  return trimmed.slice(0, 97) + "…";
}

export const useSessionStore = create<SessionStoreState>((set, get) => ({
  sessions: [],
  activeSessionId: null,

  createSession: () => {
    const id = newSessionId();
    const now = Date.now();
    const meta: ChatSessionMeta = {
      id,
      title: "New chat",
      createdAt: now,
      updatedAt: now,
      messageCount: 0,
      preview: "",
    };
    const sessions = [meta, ...get().sessions].slice(0, MAX_SESSIONS);
    set({ sessions, activeSessionId: id });
    persistSessionIndex(sessions);
    return id;
  },

  deleteSession: (id) => {
    const { sessions, activeSessionId } = get();
    const filtered = sessions.filter((s) => s.id !== id);
    set({
      sessions: filtered,
      activeSessionId: activeSessionId === id ? (filtered[0]?.id ?? null) : activeSessionId,
    });
    persistSessionIndex(filtered);
    try {
      localStorage.removeItem(`${SESSION_MSG_PREFIX}${id}`);
    } catch {
      /* ignore */
    }
  },

  renameSession: (id, title) => {
    const sessions = get().sessions.map((s) => (s.id === id ? { ...s, title } : s));
    set({ sessions });
    persistSessionIndex(sessions);
  },

  setActiveSession: (id) => {
    set({ activeSessionId: id });
  },

  refreshSessionMeta: (id, messageCount, lastMessage, titleSeed) => {
    const now = Date.now();
    const sessions = get().sessions.map((s) =>
      s.id === id
        ? {
            ...s,
            updatedAt: now,
            messageCount,
            preview: generatePreview(lastMessage),
            title:
              s.title === "New chat" && messageCount > 0
                ? generateTitle(titleSeed ?? lastMessage)
                : s.title,
          }
        : s,
    );
    set({ sessions });
    persistSessionIndex(sessions);
  },

  exportSession: (id, format) => {
    const meta = get().sessions.find((s) => s.id === id);
    const messages = loadSessionMessages(id) as Array<{
      role?: string;
      content?: string;
      timestamp?: number;
    }>;
    const title = meta?.title ?? "Untitled chat";
    const date = meta ? new Date(meta.updatedAt).toISOString() : new Date().toISOString();

    if (format === "json") {
      return JSON.stringify({ version: 1, session: meta, messages }, null, 2);
    }

    // Markdown
    let md = `# ZylForge AI Chat — ${title}\n\n`;
    md += `**Date:** ${date}\n`;
    md += `**Messages:** ${messages.length}\n\n---\n\n`;
    for (const msg of messages) {
      const role = msg.role === "user" ? "You" : msg.role === "assistant" ? "Assistant" : "System";
      md += `## ${role}\n\n${msg.content ?? ""}\n\n`;
    }
    md += "---\n\n*Exported from ZylForge*\n";
    return md;
  },

  exportAllSessions: (format) => {
    const { sessions } = get();
    if (format === "json") {
      const data = sessions.map((s) => ({
        session: s,
        messages: loadSessionMessages(s.id),
      }));
      return JSON.stringify({ version: 1, sessions: data }, null, 2);
    }
    let md = "# ZylForge AI Chat Export\n\n";
    for (const s of sessions) {
      md += `---\n\n## ${s.title}\n\n`;
      const messages = loadSessionMessages(s.id) as Array<{
        role?: string;
        content?: string;
      }>;
      for (const msg of messages) {
        const role = msg.role === "user" ? "You" : "Assistant";
        md += `**${role}:** ${msg.content ?? ""}\n\n`;
      }
    }
    md += "---\n\n*Exported from ZylForge*\n";
    return md;
  },

  loadSessions: () => {
    // Rehydration must not move the user's highlight: keep the current active
    // session when it still exists in the index (D-03 — the old code clobbered
    // it to sessions[0] on every hydrate, and was never called anyway).
    const sessions = loadSessionIndex();
    const current = get().activeSessionId;
    const activeSessionId =
      current && sessions.some((s) => s.id === current)
        ? current
        : sessions[0]?.id ?? null;
    set({ sessions, activeSessionId });
  },

  persistSessions: () => {
    persistSessionIndex(get().sessions);
  },
}));

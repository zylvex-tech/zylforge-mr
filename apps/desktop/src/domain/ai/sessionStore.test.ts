// Session index behavior (defect D-03 slice): hydration that PRESERVES a
// still-valid active session, meaningful title seeding from the first user
// message, rename persistence, and message-key roundtrips.
//
// The old code never called loadSessions() from any component and clobbered
// activeSessionId to sessions[0] whenever it did run — hence "No chats yet"
// over a live thread and "New chat 16:40" rows that could never be renamed
// into anything meaningful after a restart.

import { beforeEach, describe, expect, it } from "vitest";
import {
  loadSessionMessages,
  persistSessionMessages,
  useSessionStore,
  type ChatSessionMeta,
} from "./sessionStore";

const SESSIONS_KEY = "zylforge-ai-sessions";

function meta(id: string, over: Partial<ChatSessionMeta> = {}): ChatSessionMeta {
  return {
    id,
    title: "New chat",
    createdAt: 1,
    updatedAt: 1,
    messageCount: 0,
    preview: "",
    ...over,
  };
}

beforeEach(() => {
  localStorage.clear();
  useSessionStore.setState({ sessions: [], activeSessionId: null });
});

describe("session index hydration", () => {
  it("loadSessions hydrates the persisted index", () => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([meta("a", { title: "Bracket" }), meta("b")]));
    useSessionStore.getState().loadSessions();
    const { sessions, activeSessionId } = useSessionStore.getState();
    expect(sessions.map((s) => s.id)).toEqual(["a", "b"]);
    expect(sessions[0].title).toBe("Bracket");
    expect(activeSessionId).toBe("a");
  });

  it("keeps a still-valid active session across re-hydration", () => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([meta("a"), meta("b")]));
    useSessionStore.setState({ sessions: [], activeSessionId: "b" });
    useSessionStore.getState().loadSessions();
    expect(useSessionStore.getState().activeSessionId).toBe("b");
  });

  it("falls back to the first session when the active one is gone", () => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([meta("a"), meta("b")]));
    useSessionStore.setState({ sessions: [], activeSessionId: "deleted-id" });
    useSessionStore.getState().loadSessions();
    expect(useSessionStore.getState().activeSessionId).toBe("a");
  });

  it("clears the active id when the index is empty", () => {
    useSessionStore.setState({ activeSessionId: "stale" });
    useSessionStore.getState().loadSessions();
    expect(useSessionStore.getState().activeSessionId).toBeNull();
  });

  it("survives a corrupt index instead of throwing", () => {
    localStorage.setItem(SESSIONS_KEY, "not json");
    useSessionStore.getState().loadSessions();
    expect(useSessionStore.getState().sessions).toEqual([]);
  });
});

describe("titles and rename", () => {
  it("createSession seeds 'New chat', persists, and becomes active", () => {
    const id = useSessionStore.getState().createSession();
    const state = useSessionStore.getState();
    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].title).toBe("New chat");
    expect(state.activeSessionId).toBe(id);
    const stored = JSON.parse(localStorage.getItem(SESSIONS_KEY) ?? "[]") as ChatSessionMeta[];
    expect(stored).toHaveLength(1);
  });

  it("names an untitled session from the FIRST user message, not the last reply", () => {
    const id = useSessionStore.getState().createSession();
    useSessionStore
      .getState()
      .refreshSessionMeta(id, 4, "Here is my long assistant answer about tolerances…", "Draw a 40×20 bracket");
    const session = useSessionStore.getState().sessions[0];
    expect(session.title).toBe("Draw a 40×20 bracket");
    expect(session.messageCount).toBe(4);
    expect(session.preview).toContain("Here is my long assistant answer");
  });

  it("keeps a custom rename when new messages arrive", () => {
    const id = useSessionStore.getState().createSession();
    useSessionStore.getState().renameSession(id, "Bracket study");
    useSessionStore.getState().refreshSessionMeta(id, 9, "later reply", "first message");
    expect(useSessionStore.getState().sessions[0].title).toBe("Bracket study");
  });

  it("does not title a session that never received a message", () => {
    const id = useSessionStore.getState().createSession();
    useSessionStore.getState().refreshSessionMeta(id, 0, "", undefined);
    expect(useSessionStore.getState().sessions[0].title).toBe("New chat");
  });

  it("truncates a long first message into a compact title", () => {
    const id = useSessionStore.getState().createSession();
    useSessionStore.getState().refreshSessionMeta(id, 1, "reply", "x".repeat(120));
    const title = useSessionStore.getState().sessions[0].title;
    expect(title.length).toBeLessThanOrEqual(58);
    expect(title.endsWith("…")).toBe(true);
  });

  it("renames survive a hydrate (rename → clear state → loadSessions)", () => {
    const id = useSessionStore.getState().createSession();
    useSessionStore.getState().renameSession(id, "Meaningful name");
    useSessionStore.setState({ sessions: [], activeSessionId: null });
    useSessionStore.getState().loadSessions();
    expect(useSessionStore.getState().sessions[0].title).toBe("Meaningful name");
  });
});

describe("session message keys and deletion", () => {
  it("persistSessionMessages roundtrips and bounds at 200 messages", () => {
    const many = Array.from({ length: 205 }, (_, i) => ({ role: "user", content: `m${i}` }));
    persistSessionMessages("s1", many);
    expect(loadSessionMessages("s1")).toHaveLength(200);
    expect(loadSessionMessages("missing")).toEqual([]);
  });

  it("deleteSession removes the meta row and the message key", () => {
    const id = useSessionStore.getState().createSession();
    persistSessionMessages(id, [{ role: "user", content: "hi" }]);
    useSessionStore.getState().deleteSession(id);
    expect(useSessionStore.getState().sessions).toHaveLength(0);
    expect(useSessionStore.getState().activeSessionId).toBeNull();
    expect(localStorage.getItem(`zylforge-ai-chat-${id}`)).toBeNull();
  });
});

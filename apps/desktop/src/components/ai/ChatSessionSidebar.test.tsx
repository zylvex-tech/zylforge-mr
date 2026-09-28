// Sidebar ↔ thread coherence (defect D-03): hydration from localStorage,
// opening a row switches the DISPLAYED thread (not just the highlight),
// "+ New" reuses an untouched empty session instead of stacking "New chat"
// rows, rename persists, and deleting the displayed session keeps the three
// views consistent (next session, or an honest empty thread).

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  switchSession: vi.fn(),
  detachSession: vi.fn(),
  chatMessages: [] as unknown[],
  chatActiveSessionId: null as string | null,
}));

vi.mock("../../domain/ai/chatStore", () => {
  const useChatStore = () => mocks.chatMessages;
  (useChatStore as unknown as { getState: () => unknown }).getState = () => ({
    messages: mocks.chatMessages,
    activeSessionId: mocks.chatActiveSessionId,
    switchSession: mocks.switchSession,
    detachSession: mocks.detachSession,
  });
  return { useChatStore };
});

import ChatSessionSidebar from "./ChatSessionSidebar";
import { useSessionStore, type ChatSessionMeta } from "../../domain/ai/sessionStore";

const SESSIONS_KEY = "zylforge-ai-sessions";

function meta(id: string, over: Partial<ChatSessionMeta> = {}): ChatSessionMeta {
  return {
    id,
    title: `Chat ${id}`,
    createdAt: 1,
    updatedAt: Date.now(),
    messageCount: 1,
    preview: "…",
    ...over,
  };
}

function storedIndex(): ChatSessionMeta[] {
  return JSON.parse(localStorage.getItem(SESSIONS_KEY) ?? "[]") as ChatSessionMeta[];
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mocks.chatMessages = [];
  mocks.chatActiveSessionId = null;
  useSessionStore.setState({ sessions: [], activeSessionId: null });
});

afterEach(cleanup);

describe("ChatSessionSidebar hydration and opening", () => {
  it("hydrates the persisted index on mount instead of saying 'No chats yet'", async () => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([meta("s1", { title: "Bracket study" })]));
    render(<ChatSessionSidebar />);
    expect(await screen.findByText("Bracket study")).toBeTruthy();
    expect(screen.queryByText(/No chats yet/)).toBeNull();
  });

  it("clicking a row switches the displayed thread, not only the highlight", async () => {
    localStorage.setItem(
      SESSIONS_KEY,
      JSON.stringify([meta("s1"), meta("s2", { title: "Second chat" })]),
    );
    render(<ChatSessionSidebar />);
    fireEvent.click(await screen.findByText("Second chat"));
    expect(mocks.switchSession).toHaveBeenCalledWith("s2");
    expect(useSessionStore.getState().activeSessionId).toBe("s2");
  });

  it("Enter on a focused row switches the thread (keyboard parity)", async () => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([meta("s1", { title: "First" })]));
    render(<ChatSessionSidebar />);
    const row = (await screen.findByText("First")).closest("li") as HTMLElement;
    fireEvent.keyDown(row, { key: "Enter" });
    expect(mocks.switchSession).toHaveBeenCalledWith("s1");
  });
});

describe("ChatSessionSidebar + New", () => {
  it("reuses an untouched empty session instead of stacking 'New chat' rows", async () => {
    localStorage.setItem(
      SESSIONS_KEY,
      JSON.stringify([meta("s1", { title: "New chat", messageCount: 0, preview: "" })]),
    );
    render(<ChatSessionSidebar />);
    await screen.findByText("New chat");
    fireEvent.click(screen.getByTestId("new-chat"));
    expect(storedIndex()).toHaveLength(1);
    expect(mocks.switchSession).toHaveBeenCalledWith("s1");
  });

  it("starts a fresh session when the current thread has content", async () => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([meta("s1")]));
    mocks.chatActiveSessionId = "s1";
    mocks.chatMessages = [{ id: "m", role: "user", content: "existing thread" }];
    render(<ChatSessionSidebar />);
    await screen.findByText("Chat s1");
    fireEvent.click(screen.getByTestId("new-chat"));
    await waitFor(() => expect(storedIndex()).toHaveLength(2));
    expect(storedIndex()[0].title).toBe("New chat");
    // The displayed thread follows the new session id.
    const newId = useSessionStore.getState().activeSessionId as string;
    expect(newId).not.toBe("s1");
    expect(mocks.switchSession).toHaveBeenCalledWith(newId);
  });
});

describe("ChatSessionSidebar rename and delete", () => {
  it("rename commits on Enter and persists across a reload", async () => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([meta("s1", { title: "New chat" })]));
    render(<ChatSessionSidebar />);
    await screen.findByText("New chat");
    fireEvent.click(screen.getByTestId("session-menu-s1"));
    fireEvent.click(await screen.findByText("Rename"));
    const input = screen.getByTestId("session-rename-input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Bracket study" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(storedIndex()[0].title).toBe("Bracket study");
  });

  it("deleting the displayed session moves the thread to the next one", async () => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([meta("s1"), meta("s2")]));
    mocks.chatActiveSessionId = "s1";
    render(<ChatSessionSidebar />);
    await screen.findByText("Chat s1");
    fireEvent.click(screen.getByTestId("session-menu-s1"));
    fireEvent.click(await screen.findByText("Delete"));
    expect(storedIndex().map((s) => s.id)).toEqual(["s2"]);
    expect(mocks.switchSession).toHaveBeenCalledWith("s2");
    expect(mocks.detachSession).not.toHaveBeenCalled();
  });

  it("deleting the last session clears to an honest empty thread", async () => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([meta("s1")]));
    mocks.chatActiveSessionId = "s1";
    render(<ChatSessionSidebar />);
    await screen.findByText("Chat s1");
    fireEvent.click(screen.getByTestId("session-menu-s1"));
    fireEvent.click(await screen.findByText("Delete"));
    expect(storedIndex()).toHaveLength(0);
    expect(mocks.detachSession).toHaveBeenCalledTimes(1);
    expect(mocks.switchSession).not.toHaveBeenCalled();
  });

  it("deleting a NON-displayed session leaves the thread alone", async () => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([meta("s1"), meta("s2")]));
    mocks.chatActiveSessionId = "s1";
    render(<ChatSessionSidebar />);
    await screen.findByText("Chat s2");
    fireEvent.click(screen.getByTestId("session-menu-s2"));
    fireEvent.click(await screen.findByText("Delete"));
    expect(storedIndex().map((s) => s.id)).toEqual(["s1"]);
    expect(mocks.switchSession).not.toHaveBeenCalled();
    expect(mocks.detachSession).not.toHaveBeenCalled();
  });
});

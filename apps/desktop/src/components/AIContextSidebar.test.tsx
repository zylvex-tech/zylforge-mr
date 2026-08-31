import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-router-dom", () => ({ useLocation: () => ({ pathname: "/app/engineering/workbench" }) }));
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(() => Promise.reject(new Error("preview"))) }));
// Mock the AI store modules so the component renders without native deps.
vi.mock("../domain/ai/chatStore", () => ({
  useChatStore: vi.fn(() => ({
    messages: [],
    streaming: false,
    provider: null,
    model: null,
    lastSendError: null,
    sendStreaming: vi.fn(),
    setProvider: vi.fn(),
    setModel: vi.fn(),
  })),
}));
vi.mock("../domain/ai/providerConfig", () => ({
  useProviderConfigStore: vi.fn(() => ({
    configs: [],
    report: null,
    reportStatus: "checking",
    credentialStatuses: {},
    refresh: vi.fn(),
  })),
  credentialStatusLabel: (s: string) => s,
}));
vi.mock("../domain/ai/markdown", () => ({ renderMarkdownSafe: vi.fn((s: string) => s) }));

import AIContextSidebar from "./AIContextSidebar";

describe("AIContextSidebar", () => {
  afterEach(cleanup);
  it("shows the copilot heading and a collapsed-accessible control", async () => {
    render(<AIContextSidebar collapsed={false} onToggle={() => undefined} />);
    expect(screen.getByText("Engineering Copilot")).toBeTruthy();
    expect(screen.getByText("NOT_CONFIGURED")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Ask about this" }) as HTMLButtonElement).disabled).toBe(false);
  });
  it("disables the Send button when no provider is configured", () => {
    render(<AIContextSidebar collapsed={false} onToggle={() => undefined} />);
    const composer = screen.getByRole("textbox", { name: "Message ZylForge AI" });
    fireEvent.change(composer, { target: { value: "What is selected?" } });
    const sendBtn = screen.getByRole("button", { name: "Send" });
    // Send is disabled because no provider is active (active = null).
    expect((sendBtn as HTMLButtonElement).disabled).toBe(true);
  });
  it("can render as a compact collapsed control", () => {
    render(<AIContextSidebar collapsed onToggle={() => undefined} />);
    expect(screen.getByRole("button", { name: "Open AI context sidebar" })).toBeTruthy();
  });
});
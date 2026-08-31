import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const topicState = vi.hoisted(() => ({ activeTopic: "getting-started" }));

vi.mock("react-router-dom", () => ({
  useParams: () => ({ topic: topicState.activeTopic }),
  useLocation: () => ({ pathname: `/help/learning/${topicState.activeTopic}`, search: "", hash: "" }),
  Link: ({ children, to }: { children: ReactNode; to: unknown }) => <a href={String(to)}>{children}</a>,
}));

import LearningPathPage from "./LearningPathPage";

describe("LearningPathPage", () => {
  afterEach(cleanup);

  it("renders dedicated getting-started content with a workbench path", () => {
    render(<LearningPathPage />);
    expect(screen.getByRole("heading", { name: "Getting Started with ZylForge" })).toBeTruthy();
    expect(screen.getByText("Current capability status")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Learning path" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open Engineering Workbench" }).getAttribute("href")).toBe("/app/engineering/workbench");
  });

  it("does not silently fall back for an unknown topic", async () => {
    topicState.activeTopic = "missing-topic";
    render(<LearningPathPage />);
    expect(screen.getByRole("heading", { name: "Destination unavailable" })).toBeTruthy();
    topicState.activeTopic = "getting-started";
  });
});

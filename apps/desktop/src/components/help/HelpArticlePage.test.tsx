import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const paramState = vi.hoisted(() => ({ activeTopic: "engineering-constraints" }));

vi.mock("react-router-dom", () => ({
  useParams: () => ({ topic: paramState.activeTopic }),
  useLocation: () => ({ pathname: `/help/concepts/${paramState.activeTopic}` }),
  Link: ({ children, to }: { children: ReactNode; to: unknown }) => <a href={String(to)}>{children}</a>,
}));

import HelpArticlePage from "./HelpArticlePage";

describe("HelpArticlePage", () => {
  afterEach(cleanup);

  it("renders a real published article when one exists for the topic", async () => {
    paramState.activeTopic = "engineering-constraints";
    render(<HelpArticlePage category="concepts" />);
    // MarkdownHelpPanel loads the bundled .md asynchronously.
    expect(await screen.findByRole("heading", { name: /Engineering Constraints/i })).toBeTruthy();
    expect(screen.getByText(/typed, machine-checkable limits/i)).toBeTruthy();
  });

  it("falls back to the honest unavailable state when no article exists", async () => {
    paramState.activeTopic = "no-such-article";
    render(<HelpArticlePage category="concepts" />);
    expect(
      await screen.findByRole("heading", { name: "This help article is not available yet" }),
    ).toBeTruthy();
  });
});

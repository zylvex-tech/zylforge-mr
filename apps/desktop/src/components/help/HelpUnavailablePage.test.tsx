import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-router-dom", () => ({
  useLocation: () => ({ pathname: "/help/tutorials/first-project" }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

import HelpUnavailablePage from "./HelpUnavailablePage";

describe("HelpUnavailablePage", () => {
  afterEach(cleanup);

  it("reports unavailable documentation without pretending it is live", () => {
    render(<HelpUnavailablePage />);
    expect(screen.getByRole("heading", { name: "This help article is not available yet" })).toBeTruthy();
    expect(screen.getByText("/help/tutorials/first-project")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open Learning Center" }).getAttribute("href")).toBe("/help/learning");
  });
});

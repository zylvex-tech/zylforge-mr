import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const authState = { current: false };
vi.mock("react-router-dom", () => ({
  Navigate: (props: { to: string }) => <div data-testid="redirect">{props.to}</div>,
  Outlet: () => <div data-testid="protected-content">protected</div>,
  useLocation: () => ({ pathname: "/app/workspace" }),
}));
vi.mock("../contexts/AuthenticationContext", () => ({
  useAuthentication: () => ({ authentication: { isAuthenticated: authState.current } }),
}));

import RequireAuthentication from "./RequireAuthentication";

describe("RequireAuthentication", () => {
  afterEach(() => { cleanup(); authState.current = false; });
  it("redirects unauthenticated users to sign-in", () => {
    render(<RequireAuthentication />);
    expect(screen.getByTestId("redirect").textContent).toContain("/auth/signin");
  });
  it("renders protected app content for an authenticated session", () => {
    authState.current = true;
    render(<RequireAuthentication />);
    expect(screen.getByTestId("protected-content").textContent).toContain("protected");
  });
});

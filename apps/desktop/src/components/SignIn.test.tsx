import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const navigateMock = vi.fn();
const signInMock = vi.fn(() => Promise.reject(new Error("identity service unavailable")));

vi.mock("react-router-dom", () => ({ useNavigate: () => navigateMock }));

const authState = { isAuthenticated: false, isLocalMode: false };
let hostedIdentityConfigured = false;
const enterLocalModeMock = vi.fn();
vi.mock("../contexts/AuthenticationContext", () => ({
  useAuthentication: () => ({
    authentication: authState,
    signIn: signInMock,
    enterLocalMode: enterLocalModeMock,
    hostedIdentityConfigured,
  }),
}));

import SignIn from "./SignIn";

describe("SignIn — local-first honesty + no dead-end", () => {
  afterEach(() => {
    cleanup();
    navigateMock.mockClear();
    signInMock.mockClear();
    enterLocalModeMock.mockClear();
    authState.isAuthenticated = false;
    authState.isLocalMode = false;
    hostedIdentityConfigured = false;
  });

  it("disables credential entry and explains hosted sign-in is not configured", () => {
    render(<SignIn />);
    expect((screen.getByLabelText("Email") as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText("Password") as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Continue" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/no account is required/i)).toBeTruthy();
  });

  it("offers a Local Engineering Mode escape so the user is never trapped", () => {
    render(<SignIn />);
    fireEvent.click(screen.getByRole("button", { name: /Continue in Local Engineering Mode/i }));
    expect(enterLocalModeMock).toHaveBeenCalled();
    expect(navigateMock).toHaveBeenCalledWith("/app/engineering");
  });

  it("provides a Back to ZylForge escape", () => {
    render(<SignIn />);
    fireEvent.click(screen.getByRole("button", { name: /Back to ZylForge/i }));
    expect(navigateMock).toHaveBeenCalledWith(-1);
  });

  it("does not expose fake social or SSO authentication actions", () => {
    render(<SignIn />);
    expect((screen.getByRole("button", { name: /Google/i }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: /GitHub/i }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: /Microsoft/i }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: /SSO/i }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("when a hosted provider IS configured, a failed sign-in never mints a local session", async () => {
    hostedIdentityConfigured = true;
    // No credential literal in source: a throwaway value generated at runtime.
    const email = "engineer@zylforge.test";
    const password = `fixture-${Math.random().toString(36).slice(2)}`;
    render(<SignIn />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(signInMock).toHaveBeenCalledWith({ email, password }));
    expect(navigateMock).not.toHaveBeenCalledWith("/welcome");
    expect(screen.getByText("identity service unavailable")).toBeTruthy();
  });
});

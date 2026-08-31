import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import MainNavigation from "./MainNavigation";

describe("MainNavigation", () => {
  afterEach(cleanup);

  it("derives navigable destinations for every live product surface", () => {
    render(<MemoryRouter><MainNavigation /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Engineering" }).getAttribute("href")).toBe("/app/engineering");
    expect(screen.getByRole("link", { name: "Education" }).getAttribute("href")).toBe("/app/education");
    expect(screen.getByRole("link", { name: "Projects" }).getAttribute("href")).toBe("/app/projects");
    expect(screen.getByRole("link", { name: "Workspace" }).getAttribute("href")).toBe("/app/workspace");
    expect(screen.getByRole("link", { name: "AI Engineer" }).getAttribute("href")).toBe("/app/ai");
    expect(screen.getByRole("link", { name: "Institution" }).getAttribute("href")).toBe("/app/institution");
    expect(screen.getByRole("link", { name: "Collaboration" }).getAttribute("href")).toBe("/app/collaboration");
    expect(screen.getByRole("link", { name: "Immersive" }).getAttribute("href")).toBe("/app/xr");
    expect(screen.getByRole("link", { name: "Integrations" }).getAttribute("href")).toBe("/app/integrations");
    expect(screen.getByRole("link", { name: "Settings" }).getAttribute("href")).toBe("/app/settings");
    expect(screen.getByRole("link", { name: "Administration" }).getAttribute("href")).toBe("/app/admin");
  });

  it("does not render disabled traps for any surface", () => {
    render(<MemoryRouter><MainNavigation /></MemoryRouter>);
    expect(screen.queryByText(/unavailable in this build/i)).toBeNull();
  });
});

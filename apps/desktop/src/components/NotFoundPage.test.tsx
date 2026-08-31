import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";

import NotFoundPage from "./NotFoundPage";

describe("NotFoundPage", () => {
  afterEach(cleanup);

  it("identifies the missing route instead of silently redirecting to Workspace", () => {
    render(
      <MemoryRouter initialEntries={["/help/missing-topic"]}>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Destination unavailable" })).toBeTruthy();
    expect(screen.getByText("/help/missing-topic")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open Learning Center" }).getAttribute("href")).toBe("/help/learning");
  });
});

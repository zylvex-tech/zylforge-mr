import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";

import LearningCenter from "./LearningCenter";

describe("LearningCenter", () => {
  afterEach(cleanup);

  it("uses hash-router-safe deep links for every learning path", () => {
    render(<MemoryRouter><LearningCenter /></MemoryRouter>);

    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(/^\/help\/learning\//);
    }
  });
});

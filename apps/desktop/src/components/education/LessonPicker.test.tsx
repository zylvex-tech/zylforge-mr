// LessonPicker + StudioLessonRoute contract tests (Wave I-2.1): the picker
// lists every catalog lesson with honest progress, the per-lesson route
// resolves each catalog id, and an unknown id is an honest not-found.

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { LessonPicker } from "./LessonPicker";
import StudioLessonRoute from "../../screens/education/StudioLessonRoute";
import { STUDIO_LESSONS } from "../../domain/learn/lessonCatalog";

afterEach(cleanup);

describe("LessonPicker", () => {
  it("lists every catalog lesson with a route link", () => {
    render(
      <MemoryRouter>
        <LessonPicker />
      </MemoryRouter>,
    );
    for (const lesson of STUDIO_LESSONS) {
      expect(screen.getByText(lesson.title)).toBeTruthy();
    }
    const links = screen
      .getAllByRole("link")
      .filter((a) => a.getAttribute("href")?.includes("/app/education/lesson/"));
    expect(links.length).toBeGreaterThanOrEqual(STUDIO_LESSONS.length * 2);
  });

  it("shows honest start states", () => {
    render(
      <MemoryRouter>
        <LessonPicker />
      </MemoryRouter>,
    );
    const starts = screen.getAllByText(/Not started/);
    expect(starts.length).toBe(STUDIO_LESSONS.length);
  });
});

function routeAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/education" element={<div>catalog</div>} />
        <Route path="/app/education/lesson/:lessonId" element={<StudioLessonRoute />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("StudioLessonRoute", () => {
  it("resolves every catalog id to its studio", () => {
    for (const lesson of STUDIO_LESSONS) {
      cleanup();
      routeAt(`/app/education/lesson/${lesson.id}`);
      expect(screen.getAllByText("Learning Studio").length).toBeGreaterThan(0);
      expect(screen.getAllByText(lesson.title).length).toBeGreaterThan(0);
    }
  });

  it("renders an honest not-found for an unknown id — never another lesson", () => {
    routeAt("/app/education/lesson/edu-999-does-not-exist");
    expect(screen.getByText("Lesson not found")).toBeTruthy();
    expect(screen.getByText("edu-999-does-not-exist")).toBeTruthy();
  });
});

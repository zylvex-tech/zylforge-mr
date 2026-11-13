/**
 * Help hub drift test (Step 5): render every section hub page and assert that
 * every /help/… link it renders points at an article that is actually bundled
 * by the build-time markdown glob. A link to a missing article is exactly the
 * "advertises content that does not exist" failure mode this pack forbids.
 */

import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import Tutorials from "./Tutorials";
import LearningCenter from "./LearningCenter";
import UserGuide from "./UserGuide";
import EngineeringManuals from "./EngineeringManuals";
import Documentation from "./Documentation";
import EngineeringConcepts from "./EngineeringConcepts";
import CommandReference from "./CommandReference";
import ApiDocs from "./ApiDocs";
import AiGuide from "./AiGuide";
import Troubleshooting from "./Troubleshooting";
import WhatsNew from "./WhatsNew";
import ReleaseNotes from "./ReleaseNotes";
import ReportProblem from "./ReportProblem";
import KeyboardShortcuts from "./KeyboardShortcuts";
import Diagnostics from "./Diagnostics";

// Same glob the article renderer uses — the build-time ground truth.
const articleModules = import.meta.glob("../../docs/help/**/*.md") as Record<string, unknown>;
const bundled = new Set(
  Object.keys(articleModules).map((key) => key.replace("../../docs/help/", "").replace(/\.md$/, "")),
);

// `/help/learning/:topic` is served by LearningPathPage's in-app path data,
// not the markdown glob — its topics must exist in LEARNING_PATHS instead.
import { LEARNING_PATHS } from "./LearningPathPage";
const PAGE_SERVED_CATEGORIES = new Set(["learning"]);

const HUBS: Array<{ name: string; element: React.ReactElement }> = [
  { name: "Tutorials", element: <Tutorials /> },
  { name: "LearningCenter", element: <LearningCenter /> },
  { name: "UserGuide", element: <UserGuide /> },
  { name: "EngineeringManuals", element: <EngineeringManuals /> },
  { name: "Documentation", element: <Documentation /> },
  { name: "EngineeringConcepts", element: <EngineeringConcepts /> },
  { name: "CommandReference", element: <CommandReference /> },
  { name: "ApiDocs", element: <ApiDocs /> },
  { name: "AiGuide", element: <AiGuide /> },
  { name: "Troubleshooting", element: <Troubleshooting /> },
  { name: "WhatsNew", element: <WhatsNew /> },
  { name: "ReleaseNotes", element: <ReleaseNotes /> },
  { name: "ReportProblem", element: <ReportProblem /> },
  { name: "KeyboardShortcuts", element: <KeyboardShortcuts /> },
  { name: "Diagnostics", element: <Diagnostics /> },
];

afterEach(cleanup);

describe("help hub links resolve to bundled articles", () => {
  it("renders section banners on every hub page (Step 4 wiring)", () => {
    for (const { name, element } of HUBS) {
      const { container, unmount } = render(<MemoryRouter>{element}</MemoryRouter>);
      const banner = container.querySelector(".zf-section-banner");
      expect(banner, `${name} has no section banner`).not.toBeNull();
      unmount();
    }
  });

  it("every /help/<category>/<topic> link points at a bundled markdown article", () => {
    const checked = new Set<string>();
    for (const { name, element } of HUBS) {
      const { container, unmount } = render(<MemoryRouter>{element}</MemoryRouter>);
      const anchors = Array.from(container.querySelectorAll("a[href]"));
      for (const a of anchors) {
        const href = a.getAttribute("href") ?? "";
        const match = href.match(/^\/help\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
        if (!match) continue;
        const [category, topic] = [match[1], match[2]];
        checked.add(`${category}/${topic}`);
        if (PAGE_SERVED_CATEGORIES.has(category)) {
          expect(
            topic in LEARNING_PATHS,
            `${name} links to /help/${category}/${topic} but LearningPathPage has no such path`,
          ).toBe(true);
          continue;
        }
        expect(
          bundled.has(`${category}/${topic}`),
          `${name} links to /help/${category}/${topic} but no article is bundled`,
        ).toBe(true);
      }
      unmount();
    }
    // The hubs collectively link somewhere real (guards against the test
    // silently passing on a page with zero links).
    expect(checked.size).toBeGreaterThan(40);
  });
});

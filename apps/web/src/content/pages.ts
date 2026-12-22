import type { PageContent } from "./types";
import { productPages } from "./products";
import { informationPages } from "./information";
import { rc2Pages } from "./rc2Pages";
import { PUBLISHED_DOC_ARTICLES } from "./docs-articles";
import { learningPages } from "./learningPages";
import { depthPages } from "./depth";

/**
 * The generated stub entries. Most of these came out of the RC2 page matrix as
 * three-section scaffolds; the depth modules replace them where content has
 * been authored.
 */
const stubPages: PageContent[] = [
  {
    path: "/",
    title: "Build software. Engineer the physical world.",
    eyebrow: "ZylForge · Engineering OS",
    description:
      "A connected direction for engineering design, software development, manufacturing preparation and technical learning—with evidence at every stage.",
    sections: [],
  },
  ...productPages,
  ...informationPages,
  ...rc2Pages,
  ...PUBLISHED_DOC_ARTICLES.map((article) => ({
    path: article.slug,
    title: article.title,
    eyebrow: `Guide · ${article.family}`,
    description: article.summary,
    sections: [],
  })),
  ...learningPages,
  {
    path: "/assistant/",
    title: "Find a source, then make a decision.",
    eyebrow: "AI assistant · provider not connected",
    description:
      "A transparent local source finder for product, service and documentation pages. No model or engineering calculation runs here.",
    sections: [
      {
        heading: "What this assistant can do",
        body: "Find public pages by topic and point to their current status, evidence and limitations.",
      },
      {
        heading: "What it cannot do",
        body: "It cannot certify a design, solve engineering analysis, open a private project or accept confidential files. Network AI activation requires reviewed privacy, source, rate and outage controls.",
      },
    ],
    action: "/contact/",
  },
];

/**
 * Depth content wins over the stub for the same path.
 *
 * A depth entry with no stub counterpart is appended, so a module can introduce
 * a route as well as deepen one. Order is preserved from the stubs so that
 * existing route ordering, and therefore the sitemap, does not shift.
 */
const depthByPath = new Map(depthPages.map((page) => [page.path, page]));
const stubPaths = new Set(stubPages.map((page) => page.path));

export const pages: PageContent[] = [
  ...stubPages.map((page) => depthByPath.get(page.path) ?? page),
  ...depthPages.filter((page) => !stubPaths.has(page.path)),
];

export function pageFor(path: string) {
  return (
    pages.find((p) => p.path === path) ?? pages.find((p) => p.path === "/404/")!
  );
}

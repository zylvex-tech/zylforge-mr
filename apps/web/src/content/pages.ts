import type { PageContent } from "./types";
import { productPages } from "./products";
import { informationPages } from "./information";
import { rc2Pages } from "./rc2Pages";
import { documentationPages } from "./documentationPages";
import { learningPages } from "./learningPages";
export const pages: PageContent[] = [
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
  ...documentationPages,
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
export function pageFor(path: string) {
  return (
    pages.find((p) => p.path === path) ?? pages.find((p) => p.path === "/404/")!
  );
}

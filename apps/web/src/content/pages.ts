import type { PageContent } from "./types";
import { productPages } from "./products";
import { informationPages } from "./information";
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
];
export function pageFor(path: string) {
  return pages.find((p) => p.path === path) ?? pages[pages.length - 1];
}

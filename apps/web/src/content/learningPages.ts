import type { PageContent } from "./types";

export const learningPages: PageContent[] = [
  {
    path: "/learn/foundations/units-and-estimation/",
    title: "Units, volume and a first mass estimate.",
    eyebrow: "Learn · Foundations · Worked example",
    description:
      "Work through a simple rectangular stock estimate, convert units explicitly, and see why the result is only a starting point.",
    sections: [],
    action: "/learn/paths/",
  },
  {
    path: "/learn/foundations/coordinates-and-clearance/",
    title: "Read coordinates and check edge distance.",
    eyebrow: "Learn · Foundations · Worked example",
    description:
      "Locate a hole on a rectangular plate, calculate the material between its edge and each plate edge, and test a second position.",
    sections: [],
    action: "/learn/paths/",
  },
  {
    path: "/learn/foundations/mass-and-weight/",
    title: "Mass and weight are different quantities.",
    eyebrow: "Learn · Foundations · Worked example",
    description:
      "Convert a stated mass into an approximate gravitational force, keep kilograms and newtons distinct, and check how the answer scales.",
    sections: [],
    action: "/learn/paths/",
  },
  {
    path: "/learn/foundations/tolerance-range/",
    title: "Read a tolerance range.",
    eyebrow: "Learn · Foundations · Worked example",
    description:
      "Turn a nominal dimension with a plus-or-minus tolerance into an allowed range, compare two measurements, and keep arithmetic separate from inspection approval.",
    sections: [],
    action: "/learn/paths/",
  },
];

// ZylForge Learning Studio — lesson 3 (Education overhaul).
//
// Booleans taught with a guided demonstration and the real workbench; the
// lesson does not fake validation it cannot perform (see lesson 2 note).

import type { Lesson } from "../lessonEngine";

export const BOOLEAN_LESSON_ID = "edu-003-boolean-cut";

export const BOOLEAN_LESSON: Lesson = {
  id: BOOLEAN_LESSON_ID,
  title: "Boolean Operations: Cut, Join, Intersect",
  description: "Combine solids the way machinists do — add material, remove material, keep the overlap.",
  objectives: [
    "Understand the three fundamental boolean operations",
    "Recognize cut (subtract) as the machining mindset",
    "Know that ZylForge verifies every boolean result is a real watertight solid",
  ],
  prerequisites: ["edu-002-extrude-basics"],
  estimatedMinutes: 7,
  steps: [
    {
      id: "welcome",
      kind: "explanation",
      title: "Welcome",
      instruction:
        "Solid modelling has three fundamental ways to combine two solids: JOIN (union) merges " +
        "them, CUT (subtract) removes the tool from the base, and INTERSECT keeps only the overlap. " +
        "They are called boolean operations after the logic of sets — and they are how CAD thinks " +
        "about machining: a drilled hole is just the part minus a cylinder.",
      narration:
        "Solid modelling has three ways to combine two solids. Join merges them. Cut removes the " +
        "tool from the base. Intersect keeps only the overlap. They are called boolean operations, " +
        "after the logic of sets. A drilled hole is just the part minus a cylinder.",
      hints: [],
    },
    {
      id: "demo",
      kind: "demonstration",
      title: "Watch: a tool cutting a base",
      instruction:
        "The demonstration shows a base block, an overlapping tool block, the tool passing through, " +
        "and the notch it leaves behind. The dashed outline is the tool; the dark cavity is the " +
        "result. In ZylForge this is one approved operation — and the kernel re-measures the " +
        "result to prove it is a real, watertight solid before it enters your document.",
      narration:
        "Watch the base block. The tool block descends and passes through. The cavity it leaves " +
        "is the cut result. The kernel re-measures the result to prove it is a real watertight " +
        "solid before it enters your document.",
      demonstration: "boolean-cut",
      hints: [],
    },
    {
      id: "base-and-tool",
      kind: "explanation",
      title: "Base and tool — order matters",
      instruction:
        "Every boolean has a base (the body you keep) and a tool (the body that acts). Base − tool " +
        "is a hole; tool − base is a different part entirely. ZylForge's capability graph makes " +
        "this explicit: an operation on the wrong active body is refused, not silently executed. " +
        "This ordering discipline is what keeps feature history meaningful when you edit " +
        "parameters later.",
      narration:
        "Every boolean has a base, the body you keep, and a tool, the body that acts. Base minus " +
        "tool is a hole. Tool minus base is a different part. The capability graph refuses an " +
        "operation on the wrong active body.",
      hints: [],
    },
    {
      id: "open-workbench",
      kind: "explanation",
      title: "Try it in the real Modelling workbench",
      instruction:
        "Open the Modelling workbench, build a Box, then cut a Cylinder from it (build the cylinder " +
        "and run Boolean Cut with it as the tool). The kernel reports the resulting volume — watch " +
        "it drop by roughly the cylinder's volume, and note the result is verified watertight.",
      narration:
        "Open the modelling workbench. Build a box, then cut a cylinder from it. The kernel " +
        "reports the resulting volume. Watch it drop by roughly the cylinder's volume.",
      workbenchHref: "/app/engineering/modelling",
      hints: [],
    },
    {
      id: "recap",
      kind: "explanation",
      title: "Recap",
      instruction:
        "Join, cut, intersect — three set operations on solids. The base/tool order defines the " +
        "result, ZylForge refuses wrong-body operations, and every boolean result is kernel-verified " +
        "watertight. You now think the way the kernel thinks.",
      narration:
        "Join, cut, intersect. Three set operations on solids. Base and tool order defines the " +
        "result, and every result is kernel verified watertight.",
      hints: [],
    },
  ],
};

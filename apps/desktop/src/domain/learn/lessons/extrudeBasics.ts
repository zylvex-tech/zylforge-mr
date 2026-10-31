// ZylForge Learning Studio — lesson 2 (Education overhaul).
//
// Every claim maps to a VERIFIED real capability: the modelling workbench's
// real extrude operation and the kernel's measured volumes. The lesson cannot
// yet validate a modelling operation automatically (the engine validates real
// SKETCH state only), so it teaches with a guided demonstration and hands the
// learner to the real workbench — it never pretends to check work it cannot
// see.

import type { Lesson } from "../lessonEngine";

export const EXTRUDE_LESSON_ID = "edu-002-extrude-basics";

export const EXTRUDE_LESSON: Lesson = {
  id: EXTRUDE_LESSON_ID,
  title: "From Sketch to Solid: Extrusion",
  description: "Turn a flat closed profile into a real 3D solid by giving it depth.",
  objectives: [
    "Understand what a closed profile is",
    "Understand how extrusion gives a profile depth",
    "Explain the volume relationship: area × depth",
  ],
  prerequisites: ["edu-001-concentric-circles"],
  estimatedMinutes: 6,
  steps: [
    {
      id: "welcome",
      kind: "explanation",
      title: "Welcome",
      instruction:
        "You drew your first sketch — flat shapes on a plane. Now comes the step where 2D becomes " +
        "3D: extrusion. An extrusion takes a closed profile and pushes it a set distance along one " +
        "direction, creating side walls and closing the top with a cap. Almost every mechanical " +
        "part you will ever model starts with exactly this operation.",
      narration:
        "You drew your first sketch. Flat shapes on a plane. Now two D becomes three D. Extrusion " +
        "takes a closed profile, and pushes it a set distance along one direction. Side walls rise, " +
        "the top closes with a cap. Almost every mechanical part starts with this operation.",
      hints: [],
    },
    {
      id: "demo",
      kind: "demonstration",
      title: "Watch: profile → depth → solid",
      instruction:
        "The demonstration shows a closed profile on the sketch plane, an extrusion arrow for the " +
        "depth, side walls rising, and the top cap closing the solid. Notice the label at the end: " +
        "the solid's volume is exactly the profile's area multiplied by the depth — ZylForge's " +
        "kernel measures this volume to verify every extrude you run.",
      narration:
        "Watch the closed profile on the plane. The arrow sets the depth. Walls rise, the top cap " +
        "closes. The volume is the profile area times the depth. The kernel measures this volume " +
        "to verify every extrude you run.",
      demonstration: "extrude-basics",
      hints: [],
    },
    {
      id: "closed-profile",
      kind: "explanation",
      title: "Why the profile must be closed",
      instruction:
        "An open chain of lines has no inside — the kernel refuses to extrude it and tells you so. " +
        "A closed profile (every endpoint shared with the next segment) defines a real area, and " +
        "that area is what gets depth. This is not a software quirk: it is how solid geometry " +
        "works, and ZylForge fails closed rather than guessing.",
      narration:
        "An open chain of lines has no inside. The kernel refuses to extrude it. A closed profile " +
        "defines a real area, and that area gets depth. ZylForge fails closed rather than guessing.",
      hints: [],
    },
    {
      id: "open-workbench",
      kind: "explanation",
      title: "Try it in the real Modelling workbench",
      instruction:
        "Open the Modelling workbench and run an extrude on your sketch, or build the Box primitive " +
        "which is a ready-made extrusion. The kernel will report the measured volume — check it " +
        "against area × depth yourself. Then come back and finish the lesson.",
      narration:
        "Open the modelling workbench. Run an extrude on your sketch, or build the box primitive. " +
        "The kernel reports the measured volume. Check it against area times depth yourself.",
      workbenchHref: "/app/engineering/modelling",
      hints: [],
    },
    {
      id: "recap",
      kind: "explanation",
      title: "Recap",
      instruction:
        "Extrusion = closed profile + depth. The kernel measures volume = area × depth and refuses " +
        "open profiles. You now understand the operation that turns every 2D sketch into a 3D body.",
      narration:
        "Extrusion is a closed profile plus a depth. The kernel measures the volume and refuses " +
        "open profiles. You now understand the operation that turns every sketch into a solid.",
      hints: [],
    },
  ],
};

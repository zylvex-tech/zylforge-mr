// ZylForge Learning Studio — first lesson content (PART: Education overhaul).
//
// Every step maps to a VERIFIED real capability: the sketch workbench's Circle
// tool, the real SketchDocument, and the kernel-validated sketch state. Nothing
// in this lesson fabricates a CAD operation.

import type { Lesson } from "../lessonEngine";
import { allChecks, allCirclesConcentric, atLeastNCircles, minCircleRadius } from "../lessonEngine";

export const FIRST_LESSON_ID = "edu-001-concentric-circles";

export const FIRST_LESSON: Lesson = {
  id: FIRST_LESSON_ID,
  title: "Your First Sketch: Two Concentric Circles",
  description: "Create two circles that share one centre point — your first real sketch.",
  objectives: [
    "Understand what a sketch is",
    "Draw circles with the real Circle tool",
    "Make two circles concentric (the same centre point)",
  ],
  prerequisites: [],
  estimatedMinutes: 5,
  steps: [
    {
      id: "welcome",
      kind: "explanation",
      title: "Welcome",
      instruction:
        "Let's create your first engineering sketch. In ZylForge, almost every part begins as a " +
        "2D sketch: flat shapes drawn on a plane that later become 3D features. Today you will " +
        "draw two circles that share the same centre point — a concentric pair, like a washer.",
      narration:
        "Welcome to your first engineering sketch. In ZylForge, almost every part begins as a " +
        "two D sketch: flat shapes drawn on a plane, that later become three D features. " +
        "Today you will draw two circles that share the same centre point. That is called a concentric pair.",
      hints: [],
    },
    {
      id: "demo",
      kind: "demonstration",
      title: "Watch: the plane, the centre point, the circles",
      instruction:
        "The demonstration shows the drawing plane, a centre point, the first circle, and a " +
        "second circle sharing that centre. This is a guided animation — your real sketch is " +
        "checked in the steps that follow.",
      narration:
        "Watch the drawing plane. First the centre point appears. Then the first circle is drawn " +
        "around it. A second, larger circle is drawn around the same centre. Two circles, one centre: concentric.",
      demonstration: "concentric-circles",
      hints: [],
    },
    {
      id: "open-workbench",
      kind: "explanation",
      title: "Open the real Sketch workbench",
      instruction:
        "Open the Sketch workbench with the button below. Everything you draw there is your real " +
        "engineering sketch — this lesson reads it live and checks your work. Come back to this " +
        "tab after selecting the Circle tool.",
      narration:
        "Open the sketch workbench. Everything you draw there is your real engineering sketch. " +
        "This lesson reads it live, and checks your work.",
      workbenchHref: "/app/engineering/sketch",
      hints: [],
    },
    {
      id: "pick-tool",
      kind: "action",
      title: "Select the Circle tool",
      instruction:
        "In the sketch toolbar, select the Circle tool. The studio checks the real tool selection.",
      narration: "In the sketch toolbar, select the circle tool.",
      requiresTool: "circle",
      hints: ["The Circle tool icon is a ring — look for the circle glyph in the sketch toolbar."],
    },
    {
      id: "draw-first",
      kind: "action",
      title: "Draw the first circle",
      instruction:
        "In the workbench, click to place the circle's centre, drag outward, and release. " +
        "Any size is fine — this lesson checks the shape, not the size.",
      narration: "Click to place the centre, drag outward, and release. Any size is fine.",
      validate: { sketchCheck: atLeastNCircles(1) },
      hints: ["Click once for the centre, drag outward, release to set the radius."],
    },
    {
      id: "concentric-demo",
      kind: "demonstration",
      title: "What concentric means",
      instruction:
        "Concentric circles share the SAME centre point. Watch the centre marker stay fixed while " +
        "the second circle grows around it.",
      narration:
        "Concentric circles share the same centre point. Watch the centre marker stay fixed, " +
        "while the second circle grows around it.",
      demonstration: "concentric-circles",
      hints: [],
    },
    {
      id: "draw-second",
      kind: "action",
      title: "Draw the second circle from the same centre",
      instruction:
        "Start the second circle at the SAME centre point as the first. Keep both radii at " +
        "least 1 mm so they are visible.",
      narration: "Start the second circle at the same centre point as the first.",
      validate: {
        sketchCheck: allChecks(atLeastNCircles(2), allCirclesConcentric(0.5), minCircleRadius(1)),
      },
      hints: [
        "Start the second circle exactly where the first one started — same centre point.",
        "Concentric means the two centre points coincide (within 0.5 mm).",
        "Draw the second circle larger or smaller than the first — concentric does not mean equal.",
      ],
    },
    {
      id: "validate",
      kind: "validation",
      title: "Inspect your sketch",
      instruction:
        "Both circles share one centre: that is a concentric pair — the foundation of a washer, " +
        "a hole with a boss, or a bearing seat.",
      narration:
        "Both circles share one centre. That is a concentric pair: the foundation of a washer, " +
        "a hole with a boss, or a bearing seat.",
      validate: {
        sketchCheck: allChecks(atLeastNCircles(2), allCirclesConcentric(0.5), minCircleRadius(1)),
      },
      hints: [],
    },
    {
      id: "next-steps",
      kind: "explanation",
      title: "Where this goes next",
      instruction:
        "You drew your first real sketch. Next lessons: dimensioning these circles, constraining " +
        "them concentric in the kernel, and extruding the ring into your first 3D body. The " +
        "Engineering Workbench is open for practice whenever you are ready.",
      narration:
        "You drew your first real sketch. Next lessons: dimensioning these circles, constraining " +
        "them concentric in the kernel, and extruding the ring into your first three D body.",
      hints: [],
    },
  ],
};

// ZylForge Learning Studio — lesson 4 (Education overhaul).
//
// Revolve taught with a guided demonstration and the real workbench; the
// lesson does not fake validation it cannot perform (see lesson 2 note).

import type { Lesson } from "../lessonEngine";

export const REVOLVE_LESSON_ID = "edu-004-revolve-basics";

export const REVOLVE_LESSON: Lesson = {
  id: REVOLVE_LESSON_ID,
  title: "Revolve: Solids of Rotation",
  description: "Spin a closed half-section around an axis to create every round part — shafts, cups, pulleys.",
  objectives: [
    "Understand what a half-section profile is",
    "Understand how revolving a profile about an axis makes a solid",
    "Recognize revolve as the natural operation for round parts",
  ],
  prerequisites: ["edu-002-extrude-basics"],
  estimatedMinutes: 6,
  steps: [
    {
      id: "welcome",
      kind: "explanation",
      title: "Welcome",
      instruction:
        "Some shapes are awkward to extrude. A drinking cup, a stepped shaft, a pulley — these are " +
        "solids of rotation: take half of the cross-section (a closed profile touching the axis), " +
        "and spin it 360°. One sketch, one revolve, and the round part is done. Lathes work exactly " +
        "this way, which is why revolve is the most 'real world' of all CAD operations.",
      narration:
        "Some shapes are awkward to extrude. A drinking cup, a stepped shaft, a pulley. These are " +
        "solids of rotation. Take half of the cross section, and spin it three hundred sixty " +
        "degrees. One sketch, one revolve. Lathes work exactly this way.",
      hints: [],
    },
    {
      id: "demo",
      kind: "demonstration",
      title: "Watch: a half-section sweeping 360°",
      instruction:
        "The demonstration shows the axis, the closed half-section profile, ghost copies of the " +
        "profile sweeping around, and the finished solid of rotation — a stepped shaft. The " +
        "profile's widest point sets each band's radius; the kernel measures the resulting " +
        "volume exactly as it does for every other operation.",
      narration:
        "Watch the axis. The closed half section appears. Ghost copies sweep around it. The " +
        "finished solid is a stepped shaft. The kernel measures the resulting volume exactly.",
      demonstration: "revolve-basics",
      hints: [],
    },
    {
      id: "half-section",
      kind: "explanation",
      title: "The half-section rule",
      instruction:
        "The profile must be closed, and it lives on ONE side of the axis, touching it. Leave a " +
        "gap from the axis and you revolve a ring (also useful!); cross the axis and the operation " +
        "is refused because the geometry would overlap itself. ZylForge's revolve checks the " +
        "profile against the axis before executing — honest geometry, no silent surprises.",
      narration:
        "The profile must be closed, on one side of the axis, touching it. A gap from the axis " +
        "makes a ring. Crossing the axis is refused, because the geometry would overlap itself.",
      hints: [],
    },
    {
      id: "open-workbench",
      kind: "explanation",
      title: "Try it in the real Modelling workbench",
      instruction:
        "Open the Modelling workbench and run a Revolve: a closed profile, an axis, and an angle " +
        "(360° for a full solid). Compare the kernel's measured volume with π × (outer radius)² × " +
        "height for a simple cylinder-by-revolve — they should agree, because both are exact math.",
      narration:
        "Open the modelling workbench and run a revolve. A closed profile, an axis, and an angle. " +
        "Compare the kernel's measured volume with the exact cylinder formula.",
      workbenchHref: "/app/engineering/modelling",
      hints: [],
    },
    {
      id: "recap",
      kind: "explanation",
      title: "Recap",
      instruction:
        "Revolve = closed half-section + axis + angle. Round parts are natural revolves, the " +
        "half-section rule keeps geometry honest, and the kernel verifies every result. You have " +
        "now met the three foundational solid operations: extrude, boolean, revolve.",
      narration:
        "Revolve is a closed half section, an axis, and an angle. Round parts are natural " +
        "revolves. You have now met the three foundational solid operations: extrude, boolean, " +
        "and revolve.",
      hints: [],
    },
  ],
};

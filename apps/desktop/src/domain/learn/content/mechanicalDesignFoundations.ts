// ZylForge Learn — Mechanical Design Foundations learning path content.
//
// This is the FIRST FLAGSHIP PATH. It exercises the strongest current
// ZylForge capability (OCCT CAD/kernel) without depending on unresolved
// FEA/CAM solver paths.
//
// Content is typed, versioned, and structured for the Learn renderer.
// Every lesson section is a typed entity — no raw HTML, no freeform markup.

import type {
  Course,
  LearningPath,
  Lesson,
  Module,
  Skill,
} from "../learnModel";

// ---------------------------------------------------------------------------
// Skills
// ---------------------------------------------------------------------------

export const MDF_SKILLS: Skill[] = [
  { id: "sketching", label: "2D Sketching", description: "Create and constrain 2D profiles on planes", category: "CAD" },
  { id: "cad-modeling", label: "Parametric Modelling", description: "Build 3D solids from sketches using extrude, revolve, and boolean operations", category: "CAD" },
  { id: "step-io", label: "STEP Import/Export", description: "Import and export STEP geometry with validation", category: "Interoperability" },
  { id: "dimensions", label: "Dimensions & Tolerances", description: "Apply and interpret engineering dimensions", category: "Drawing" },
  { id: "materials", label: "Materials Selection", description: "Select engineering materials based on properties and requirements", category: "Engineering" },
  { id: "assemblies", label: "Assembly Basics", description: "Position and constrain multiple components", category: "CAD" },
  { id: "manufacturing-awareness", label: "Manufacturing Awareness", description: "Understand design-for-manufacturing principles", category: "Manufacturing" },
];

// ---------------------------------------------------------------------------
// Learning Path
// ---------------------------------------------------------------------------

export const MECHANICAL_DESIGN_FOUNDATIONS_PATH: LearningPath = {
  id: "path-mdf",
  slug: "mechanical-design-foundations",
  title: "Mechanical Design Foundations",
  description:
    "Master the fundamentals of mechanical CAD design — from 2D sketches to 3D parametric models, assemblies, and manufacturing-aware design. Built on the real ZylForge OCCT kernel.",
  icon: "⚙️",
  courseIds: [
    "course-design-fundamentals",
    "course-sketching-constraints",
    "course-parametric-modelling",
    "course-assemblies-intro",
    "course-manufacturing-awareness",
  ],
  estimatedMinutes: 360,
  prerequisites: [],
  version: 1,
};

// ---------------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------------

export const MDF_COURSES: Course[] = [
  {
    id: "course-design-fundamentals",
    slug: "engineering-design-fundamentals",
    title: "Engineering Design Fundamentals",
    description: "Understand the engineering design process, from problem definition to manufactured part.",
    pathId: "path-mdf",
    moduleIds: ["mod-design-process", "mod-coordinate-systems", "mod-units-conventions"],
    estimatedMinutes: 60,
    level: "beginner",
    version: 1,
  },
  {
    id: "course-sketching-constraints",
    slug: "sketching-and-constraints",
    title: "Sketching & Constraints",
    description: "Create 2D profiles, apply geometric constraints, and build fully-defined sketches.",
    pathId: "path-mdf",
    moduleIds: ["mod-sketch-planes", "mod-sketch-primitives", "mod-constraints", "mod-closed-profiles"],
    estimatedMinutes: 90,
    level: "beginner",
    version: 1,
  },
  {
    id: "course-parametric-modelling",
    slug: "parametric-modelling",
    title: "Parametric Modelling",
    description: "Transform sketches into 3D solids with extrusion, boolean operations, and feature history.",
    pathId: "path-mdf",
    moduleIds: ["mod-extrusion", "mod-booleans", "mod-step-import"],
    estimatedMinutes: 90,
    level: "beginner",
    version: 1,
  },
  {
    id: "course-assemblies-intro",
    slug: "assemblies-introduction",
    title: "Assemblies Introduction",
    description: "Position multiple components and apply mate constraints.",
    pathId: "path-mdf",
    moduleIds: ["mod-assembly-basics"],
    estimatedMinutes: 60,
    level: "intermediate",
    version: 1,
  },
  {
    id: "course-manufacturing-awareness",
    slug: "manufacturing-awareness",
    title: "Manufacturing Awareness",
    description: "Design for manufacturing: materials, tolerances, and production considerations.",
    pathId: "path-mdf",
    moduleIds: ["mod-materials-intro", "mod-dimensions-tolerances"],
    estimatedMinutes: 60,
    level: "beginner",
    version: 1,
  },
];

// ---------------------------------------------------------------------------
// Modules
// ---------------------------------------------------------------------------

export const MDF_MODULES: Module[] = [
  // Course 1: Design Fundamentals
  {
    id: "mod-design-process",
    slug: "design-process",
    title: "The Engineering Design Process",
    description: "How engineers move from a problem to a manufactured solution.",
    courseId: "course-design-fundamentals",
    lessonIds: ["lesson-design-process"],
    estimatedMinutes: 20,
    level: "beginner",
    version: 1,
  },
  {
    id: "mod-coordinate-systems",
    slug: "coordinate-systems",
    title: "Coordinate Systems",
    description: "World, local, and sketch coordinate systems in CAD.",
    courseId: "course-design-fundamentals",
    lessonIds: ["lesson-coordinate-systems"],
    estimatedMinutes: 20,
    level: "beginner",
    version: 1,
  },
  {
    id: "mod-units-conventions",
    slug: "units-and-conventions",
    title: "Units & Engineering Conventions",
    description: "SI vs Imperial, common engineering units, and ZylForge conventions.",
    courseId: "course-design-fundamentals",
    lessonIds: ["lesson-units-conventions"],
    estimatedMinutes: 20,
    level: "beginner",
    version: 1,
  },

  // Course 2: Sketching & Constraints
  {
    id: "mod-sketch-planes",
    slug: "sketch-planes",
    title: "Sketching Planes",
    description: "How 2D sketches live on planes in 3D space.",
    courseId: "course-sketching-constraints",
    lessonIds: ["lesson-sketch-planes"],
    estimatedMinutes: 20,
    level: "beginner",
    version: 1,
  },
  {
    id: "mod-sketch-primitives",
    slug: "sketch-primitives",
    title: "Line, Arc & Circle Primitives",
    description: "The building blocks of every sketch.",
    courseId: "course-sketching-constraints",
    lessonIds: ["lesson-sketch-primitives"],
    estimatedMinutes: 25,
    level: "beginner",
    version: 1,
  },
  {
    id: "mod-constraints",
    slug: "constraints",
    title: "Geometric Constraints & Dimensions",
    description: "Lock down sketches with constraints and dimensions.",
    courseId: "course-sketching-constraints",
    lessonIds: ["lesson-constraints"],
    estimatedMinutes: 25,
    level: "beginner",
    version: 1,
  },
  {
    id: "mod-closed-profiles",
    slug: "closed-profiles",
    title: "Closed Profiles",
    description: "Why profiles must close before they can become solids.",
    courseId: "course-sketching-constraints",
    lessonIds: ["lesson-closed-profiles"],
    estimatedMinutes: 20,
    level: "beginner",
    version: 1,
  },

  // Course 3: Parametric Modelling
  {
    id: "mod-extrusion",
    slug: "extrusion",
    title: "From Sketch to Solid: Extrusion",
    description: "Turn 2D profiles into 3D geometry.",
    courseId: "course-parametric-modelling",
    lessonIds: ["lesson-extrusion"],
    estimatedMinutes: 30,
    level: "beginner",
    version: 1,
  },
  {
    id: "mod-booleans",
    slug: "boolean-operations",
    title: "Boolean Operations",
    description: "Union, subtract, and intersect solids.",
    courseId: "course-parametric-modelling",
    lessonIds: ["lesson-booleans"],
    estimatedMinutes: 30,
    level: "intermediate",
    version: 1,
  },
  {
    id: "mod-step-import",
    slug: "step-import",
    title: "STEP Import & Inspection",
    description: "Bring external CAD data into ZylForge and validate it.",
    courseId: "course-parametric-modelling",
    lessonIds: ["lesson-step-import"],
    estimatedMinutes: 30,
    level: "beginner",
    version: 1,
  },

  // Course 4: Assemblies
  {
    id: "mod-assembly-basics",
    slug: "assembly-basics",
    title: "Assembly Basics",
    description: "Position components and apply mate constraints.",
    courseId: "course-assemblies-intro",
    lessonIds: ["lesson-assembly-basics"],
    estimatedMinutes: 60,
    level: "intermediate",
    version: 1,
  },

  // Course 5: Manufacturing Awareness
  {
    id: "mod-materials-intro",
    slug: "materials-introduction",
    title: "Engineering Materials",
    description: "Common engineering materials and their properties.",
    courseId: "course-manufacturing-awareness",
    lessonIds: ["lesson-materials-intro"],
    estimatedMinutes: 30,
    level: "beginner",
    version: 1,
  },
  {
    id: "mod-dimensions-tolerances",
    slug: "dimensions-and-tolerances",
    title: "Dimensions & Tolerances",
    description: "How to dimension parts and apply tolerances.",
    courseId: "course-manufacturing-awareness",
    lessonIds: ["lesson-dimensions-tolerances"],
    estimatedMinutes: 30,
    level: "beginner",
    version: 1,
  },
];

// ---------------------------------------------------------------------------
// Lessons (SLICE L2 — first rich module: Sketching Planes)
// ---------------------------------------------------------------------------

export const MDF_LESSONS: Lesson[] = [
  // ── Design Process ──────────────────────────────────────────────────
  {
    id: "lesson-design-process",
    slug: "design-process",
    title: "The Engineering Design Process",
    moduleId: "mod-design-process",
    estimatedMinutes: 20,
    version: 1,
    sections: [
      { type: "introduction", content: "Every engineered product — from a simple bracket to a jet engine — follows a design process. Understanding this process is the foundation of all engineering work." },
      { type: "learning-objectives", objectives: [
        "Describe the six stages of the engineering design process",
        "Explain why iteration is essential in engineering",
        "Identify where CAD fits in the design workflow",
      ]},
      { type: "theory", content: "The engineering design process is an iterative cycle:\n\n1. **Define the Problem** — What needs to be solved? What are the constraints?\n2. **Research** — What solutions exist? What standards apply?\n3. **Generate Concepts** — Sketch multiple approaches.\n4. **Evaluate & Select** — Compare concepts against requirements.\n5. **Detailed Design** — Create precise CAD models and drawings.\n6. **Build & Test** — Manufacture a prototype and validate.\n\nEach stage may reveal issues that send you back to an earlier stage. This is not failure — it is engineering.", subsections: [
        { title: "Why Iteration Matters", content: "No complex design is correct on the first attempt. The cost of changes increases exponentially as you move downstream. A sketch change costs minutes; a manufacturing change costs weeks. This is why engineers invest heavily in up-front design." },
      ]},
      { type: "engineering-note", content: "In ZylForge, you can iterate rapidly: sketch → extrude → measure → modify → re-measure. The kernel validates every change against real geometry.", variant: "tip" },
      { type: "knowledge-check", questions: [
        { id: "kc-dp-1", prompt: "Why do engineers invest heavily in up-front design?", kind: "single-choice", options: ["Downstream changes cost exponentially more", "It is required by ISO standards", "CAD software cannot edit later stages"], correctIndices: [0], explanation: "The lesson states a sketch change costs minutes while a manufacturing change costs weeks - change cost grows downstream." },
        { id: "kc-dp-2", prompt: "Discovering a flaw during Build & Test that sends you back to Detailed Design is a failure of the process.", kind: "true-false", options: ["True", "False"], correctIndices: [1], explanation: "Iteration is the process working as designed - each stage may reveal issues that send you back." },
      ]},
      { type: "summary", content: "The engineering design process is a structured, iterative cycle that moves from problem definition to validated solution. CAD is the primary tool for the detailed design stage.", takeaways: [
        "Design is iterative, not linear",
        "Early decisions have the highest leverage",
        "CAD enables rapid iteration and validation",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-coordinate-systems" },
    ],
  },

  // ── Coordinate Systems ─────────────────────────────────────────────
  {
    id: "lesson-coordinate-systems",
    slug: "coordinate-systems",
    title: "Coordinate Systems",
    moduleId: "mod-coordinate-systems",
    estimatedMinutes: 20,
    version: 1,
    sections: [
      { type: "introduction", content: "Every point in a CAD model needs a precise location. Coordinate systems provide the mathematical framework for placing geometry in space." },
      { type: "learning-objectives", objectives: [
        "Distinguish between world and local coordinate systems",
        "Identify the three primary reference planes (XY, XZ, YZ)",
        "Explain how sketch coordinates map to 3D space",
      ]},
      { type: "equation", latex: "\\vec{P}_{world} = \\mathbf{T} \\cdot \\vec{P}_{local}", description: "A point in local coordinates is transformed to world coordinates by the transformation matrix T.", variables: [
        { symbol: "\\vec{P}_{world}", meaning: "Point position in world coordinates" },
        { symbol: "\\mathbf{T}", meaning: "4×4 transformation matrix (rotation + translation)" },
        { symbol: "\\vec{P}_{local}", meaning: "Point position in local/sketch coordinates" },
      ]},
      { type: "theory", content: "ZylForge uses a right-handed coordinate system with the origin at (0, 0, 0):\n\n- **XY plane** (Z-up): the default sketch plane, like a table surface\n- **XZ plane** (Y-up): the front view\n- **YZ plane** (X-up): the side view\n\nWhen you create a sketch on the XY plane, a point sketched at (50, 25) becomes the 3D point (50, 25, 0)." },
      { type: "common-mistake", mistake: "Assuming all CAD systems use the same up-axis convention. Some use Y-up, others use Z-up.", correction: "ZylForge uses Z-up (right-handed). Always check the coordinate display in the viewport." },
      { type: "knowledge-check", questions: [
        { id: "kc-cs-1", prompt: "ZylForge's model space is best described as:", kind: "single-choice", options: ["Right-handed, Z-up", "Left-handed, Y-up", "Right-handed, Y-up", "Cylindrical"], correctIndices: [0], explanation: "ZylForge uses a right-handed Z-up system - stated in this lesson's theory." },
        { id: "kc-cs-2", prompt: "The origin is the point where all three coordinate axes meet, with coordinates (0, 0, 0).", kind: "true-false", options: ["True", "False"], correctIndices: [0], explanation: "The origin is the fixed reference point of the coordinate system." },
      ]},
      { type: "summary", content: "Coordinate systems provide the mathematical framework for all geometry. ZylForge uses a right-handed Z-up system with three primary reference planes.", takeaways: [
        "World coordinates define absolute position",
        "Local/sketch coordinates are relative to the active plane",
        "ZylForge uses Z-up, right-handed convention",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-units-conventions" },
    ],
  },

  // ── Units & Conventions ────────────────────────────────────────────
  {
    id: "lesson-units-conventions",
    slug: "units-and-conventions",
    title: "Units & Engineering Conventions",
    moduleId: "mod-units-conventions",
    estimatedMinutes: 20,
    version: 1,
    sections: [
      { type: "introduction", content: "Engineering is a global discipline. Understanding units and conventions prevents costly errors." },
      { type: "learning-objectives", objectives: [
        "State the SI base units used in mechanical engineering",
        "Convert between common unit systems",
        "Explain why ZylForge uses millimetres internally",
      ]},
      { type: "theory", content: "ZylForge uses **millimetres (mm)** as the internal unit for all geometry. This is the standard convention in mechanical CAD:\n\n| Quantity | SI Unit | Common CAD Unit |\n|----------|---------|------------------|\n| Length | metre (m) | millimetre (mm) |\n| Force | newton (N) | newton (N) |\n| Pressure | pascal (Pa) | megapascal (MPa) |\n| Mass | kilogram (kg) | kilogram (kg) |\n\nAll kernel measurements (volume, area, bounding box) are in mm, mm², and mm³." },
      { type: "engineering-note", content: "Always verify the unit system of imported STEP files. Mismatched units are a common source of engineering errors.", variant: "warning" },
      { type: "numeric-exercise", problem: "A rod is 1.5 metres long. What is its length in millimetres?", expectedValue: 1500, tolerance: 0.1, unit: "mm", hint: "1 metre = 1000 millimetres", explanation: "1.5 m × 1000 mm/m = 1500 mm" },
      { type: "knowledge-check", questions: [
        { id: "kc-uc-1", prompt: "A STEP file authored in inches imports into ZylForge. What must you verify?", kind: "single-choice", options: ["Unit consistency - ZylForge works in millimetres internally", "Nothing - units convert automatically and reliably", "Only the file extension"], correctIndices: [0], explanation: "The lesson's rule: always verify unit consistency when importing external data." },
        { id: "kc-uc-2", prompt: "Mixing millimetres and inches in one calculation can move a decimal point a factor of 25.4.", kind: "true-false", options: ["True", "False"], correctIndices: [0], explanation: "One inch is 25.4 mm - a unit mix-up scales every dimension by that factor." },
      ]},
      { type: "summary", content: "ZylForge uses millimetres internally. Always verify unit consistency when importing external data.", takeaways: [
        "ZylForge internal unit: millimetre (mm)",
        "All kernel measurements are in mm-based units",
        "Verify units when importing STEP files",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-sketch-planes" },
    ],
  },

  // ── Sketch Planes ──────────────────────────────────────────────────
  {
    id: "lesson-sketch-planes",
    slug: "sketch-planes",
    title: "Sketching Planes",
    moduleId: "mod-sketch-planes",
    estimatedMinutes: 20,
    version: 1,
    sections: [
      { type: "introduction", content: "Every 3D sketch lives on a flat plane. Picking the right plane is the first design decision in every CAD model." },
      { type: "learning-objectives", objectives: [
        "Identify the three default reference planes",
        "Explain how sketch orientation affects the final part",
        "Select an appropriate sketch plane for a given part",
      ]},
      { type: "theory", content: "ZylForge provides three default reference planes:\n\n- **XY plane** (Top): like looking down at a table. The default for new sketches.\n- **XZ plane** (Front): like looking at the front face of a building.\n- **YZ plane** (Side): like looking at the side of a building.\n\nThe plane you choose determines the orientation of your part in 3D space. A bracket sketched on the XY plane will stand upright; the same bracket on the XZ plane will lie flat." },
      { type: "engineering-note", content: "Choose the plane that represents the most natural orientation of the part in its assembled position. This simplifies downstream assembly and drawing.", variant: "tip" },
      { type: "interactive-3d", instruction: "ZylForge displays the three reference planes in the viewport. The XY plane is highlighted as the default sketch plane. Click 'Fit' to see the full model.", cameraPreset: "fit" },
      { type: "knowledge-check", questions: [
        { id: "kc-sp-1", prompt: "The three default sketch planes in ZylForge are:", kind: "single-choice", options: ["XY, XZ and YZ", "Top, Front and Isometric view", "Red, Green and Blue workplanes"], correctIndices: [0], explanation: "The XY, XZ and YZ planes are the default homes for 2D sketches." },
        { id: "kc-sp-2", prompt: "Your choice of initial sketch plane affects part orientation and downstream workflow.", kind: "true-false", options: ["True", "False"], correctIndices: [0], explanation: "Plane selection affects orientation and downstream workflow - the lesson's summary." },
      ]},
      { type: "summary", content: "The three default planes (XY, XZ, YZ) provide homes for 2D sketches in 3D space. Plane selection affects part orientation and downstream workflow.", takeaways: [
        "XY plane is the default sketch plane",
        "Plane choice determines part orientation",
        "Choose the plane that matches the part's assembled position",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-sketch-primitives" },
    ],
  },

  // ── Sketch Primitives ──────────────────────────────────────────────
  {
    id: "lesson-sketch-primitives",
    slug: "sketch-primitives",
    title: "Line, Arc & Circle Primitives",
    moduleId: "mod-sketch-primitives",
    estimatedMinutes: 25,
    version: 1,
    sections: [
      { type: "introduction", content: "Primitives are the building blocks of every sketch. Lines, arcs, and circles combine to form any manufactured profile." },
      { type: "learning-objectives", objectives: [
        "Define lines, arcs, and circles by their geometric parameters",
        "Explain how rectangles and slots are convenience combinations",
        "Recognise primitives in real engineering profiles",
      ]},
      { type: "theory", content: "Every sketch decomposes into three primitives:\n\n**Line** — defined by two endpoints. A line segment is the simplest geometric entity.\n\n**Circle** — defined by a center point and a radius (or diameter). A bolt hole is a circle.\n\n**Arc** — defined by a center, radius, and start/end angles. A fillet is an arc.\n\nRectangles, slots, and polygons are convenience commands that combine lines and arcs automatically. Under the hood, a rectangle is four lines connected at their endpoints." },
      { type: "worked-example", title: "Identifying Primitives in a Bracket Profile", steps: [
        { step: 1, content: "Look at the bracket's outline. The straight edges are lines." },
        { step: 2, content: "The rounded corners are arcs (90° arcs connecting two lines)." },
        { step: 3, content: "The bolt holes are circles." },
        { step: 4, content: "The entire profile is: 4 lines (outer rectangle) + 4 arcs (fillet corners) + 2 circles (holes)." },
      ], answer: "The bracket profile uses all three primitive types: lines for straight edges, arcs for fillets, and circles for holes." },
      { type: "knowledge-check", questions: [
        { id: "q-primitives-1", prompt: "How many geometric parameters define a circle?", kind: "single-choice", options: ["1 (radius only)", "2 (center + radius)", "3 (center + radius + rotation)", "4 (two endpoints)"], correctIndices: [1], explanation: "A circle is defined by its center point (2 coordinates in 2D) and a radius (1 value). In CAD, this is typically expressed as center + radius." },
        { id: "q-primitives-2", prompt: "A rectangle in a CAD sketch is technically composed of:", kind: "single-choice", options: ["One polyline entity", "Four line entities connected at endpoints", "Two dimension constraints", "A single closed-loop entity"], correctIndices: [1], explanation: "Under the hood, a rectangle is four lines connected at their endpoints. The 'rectangle' tool is a convenience that creates these four lines automatically." },
      ]},
      { type: "knowledge-check", questions: [
        { id: "kc-spr-1", prompt: "The three fundamental sketch primitives are:", kind: "single-choice", options: ["Lines, arcs and circles", "Rectangles, slots and polygons", "Splines, ellipses and points"], correctIndices: [0], explanation: "Complex profiles decompose into lines, arcs and circles." },
        { id: "kc-spr-2", prompt: "A rectangle drawn with the rectangle tool is stored as four independent line entities - it cannot be edited as constraints later.", kind: "true-false", options: ["True", "False"], correctIndices: [1], explanation: "A rectangle is a shortcut for constrained lines - horizontal/vertical relations and dimensions still apply." },
      ]},
      { type: "summary", content: "Lines, arcs, and circles are the three fundamental sketch primitives. All complex profiles decompose into combinations of these three.", takeaways: [
        "Line: two endpoints",
        "Circle: center + radius",
        "Arc: center + radius + start/end angles",
        "Complex shapes are combinations of these primitives",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-constraints" },
    ],
  },

  // ── Constraints ────────────────────────────────────────────────────
  {
    id: "lesson-constraints",
    slug: "constraints",
    title: "Geometric Constraints & Dimensions",
    moduleId: "mod-constraints",
    estimatedMinutes: 25,
    version: 1,
    sections: [
      { type: "introduction", content: "A sketch without constraints is like a drawing without a ruler — it looks right but has no defined size or position. Constraints and dimensions lock down geometry." },
      { type: "learning-objectives", objectives: [
        "Distinguish between geometric constraints and dimensional constraints",
        "Identify common constraint types (horizontal, vertical, coincident, tangent, parallel, perpendicular)",
        "Explain what a fully-defined sketch means",
      ]},
      { type: "theory", content: "There are two categories of constraints:\n\n**Geometric constraints** fix relationships without numbers:\n- Horizontal / Vertical — a line is perfectly aligned to an axis\n- Coincident — two points occupy the same location\n- Tangent — a line touches a circle/arc at exactly one point\n- Parallel — two lines never intersect\n- Perpendicular — two lines meet at 90°\n\n**Dimensional constraints** fix numeric size:\n- A line that must be 50 mm long\n- A circle with diameter 12 mm\n- An angle of 45° between two lines\n\nA **fully defined** sketch has exactly enough constraints to lock every degree of freedom. The shape cannot wiggle or resize. In ZylForge, fully-defined geometry is indicated by a color change." },
      { type: "engineering-note", content: "Over-constraining creates contradictions the solver cannot resolve. Under-constraining leaves geometry that can drift unexpectedly. Aim for exactly fully constrained.", variant: "important" },
      { type: "numeric-exercise", problem: "A rectangle is defined by two lines (width and height). Each line has 2 endpoints (4 points total, 8 DOF in 2D). How many constraints are needed to fully define the rectangle?", expectedValue: 6, tolerance: 0, unit: "constraints", hint: "4 corner coincident constraints + 1 horizontal + 1 vertical = 6 constraints for a rectangle", explanation: "4 points × 2 DOF = 8 DOF. But we can fix 2 DOF by pinning one corner to the origin. That leaves 6 DOF, requiring 6 constraints: 4 coincident (corners) + 1 horizontal (top/bottom edge) + 1 vertical (side edge)." },
      { type: "knowledge-check", questions: [
        { id: "kc-con-1", prompt: "What does 'fully defined' mean for a sketch?", kind: "single-choice", options: ["No remaining degrees of freedom - the solver has nothing free to move", "Every line is horizontal or vertical", "The sketch has at least one dimension"], correctIndices: [0], explanation: "A fully defined sketch has zero remaining DOF - it regenerates identically every time." },
        { id: "kc-con-2", prompt: "Geometric constraints fix RELATIONSHIPS (e.g. parallel, tangent) while dimensional constraints fix SIZES.", kind: "true-false", options: ["True", "False"], correctIndices: [0], explanation: "That division is the lesson's core distinction." },
      ]},
      { type: "summary", content: "Constraints lock geometry to exact size and position. Geometric constraints fix relationships; dimensional constraints fix sizes. A fully defined sketch has no remaining degrees of freedom.", takeaways: [
        "Geometric constraints: horizontal, vertical, coincident, tangent, parallel, perpendicular",
        "Dimensional constraints: length, diameter, angle",
        "Fully defined = no remaining degrees of freedom",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-closed-profiles" },
    ],
  },

  // ── Closed Profiles ────────────────────────────────────────────────
  {
    id: "lesson-closed-profiles",
    slug: "closed-profiles",
    title: "Closed Profiles",
    moduleId: "mod-closed-profiles",
    estimatedMinutes: 20,
    version: 1,
    sections: [
      { type: "introduction", content: "Before a sketch can become solid geometry, it must form a closed loop — a continuous boundary with no gaps and no dangling ends." },
      { type: "learning-objectives", objectives: [
        "Explain why profiles must be closed for extrusion",
        "Identify open vs closed profiles",
        "Describe how ZylForge checks profile closure",
      ]},
      { type: "theory", content: "A **closed profile** is a continuous loop of sketch entities where every endpoint connects to exactly one other endpoint, forming an unbroken boundary.\n\n**Closed:** A rectangle (4 lines meeting at 4 corners) — the interior defines material.\n\n**Open:** A single line or an L-shape — no enclosed area, cannot be extruded.\n\nThe interior of the closed loop defines what material an extrusion will create. If the profile is open, the extrusion direction is undefined." },
      { type: "engineering-note", content: "ZylForge checks profile closure automatically when you attempt to extrude. If the profile is open, the system highlights the gap.", variant: "info" },
      { type: "knowledge-check", questions: [
        { id: "q-closed-1", prompt: "Which of these is a closed profile?", kind: "single-choice", options: ["A single line", "A U-shape (3 connected lines)", "A triangle (3 connected lines forming a loop)", "Two separate circles"], correctIndices: [2], explanation: "A triangle is a closed loop — every endpoint connects to another, forming an unbroken boundary. A U-shape has two open endpoints." },
      ]},
      { type: "knowledge-check", questions: [
        { id: "kc-cp-1", prompt: "What makes a profile valid for solid extrusion?", kind: "single-choice", options: ["A continuous loop with no gaps", "At least four line segments", "Exactly one circle"], correctIndices: [0], explanation: "A closed profile is a continuous loop with no gaps - the extruder needs an inside and an outside." },
        { id: "kc-cp-2", prompt: "A profile with two line endpoints 0.001 mm apart is effectively closed and safe to extrude.", kind: "true-false", options: ["True", "False"], correctIndices: [1], explanation: "A gap is a gap - the kernel refuses it rather than guessing; close the loop explicitly." },
      ]},
      { type: "summary", content: "Closed profiles are required for solid extrusion. A closed profile is a continuous loop with no gaps.", takeaways: [
        "Closed profiles form unbroken loops",
        "Open profiles cannot be extruded to solids",
        "ZylForge validates closure automatically",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-extrusion" },
    ],
  },

  // ── Extrusion ──────────────────────────────────────────────────────
  {
    id: "lesson-extrusion",
    slug: "extrusion",
    title: "From Sketch to Solid: Extrusion",
    moduleId: "mod-extrusion",
    estimatedMinutes: 30,
    version: 1,
    sections: [
      { type: "introduction", content: "Extrusion is the most fundamental 3D operation in CAD. It takes a 2D closed profile and sweeps it along a straight path to create a solid." },
      { type: "learning-objectives", objectives: [
        "Explain how extrusion transforms a 2D profile into a 3D solid",
        "Distinguish between symmetric and asymmetric extrusion",
        "Calculate the volume of an extruded shape",
      ]},
      { type: "equation", latex: "V = A \\times d", description: "Volume of a simple extrusion equals cross-sectional area times extrusion depth.", variables: [
        { symbol: "V", meaning: "Volume", unit: "mm³" },
        { symbol: "A", meaning: "Cross-sectional area of the profile", unit: "mm²" },
        { symbol: "d", meaning: "Extrusion depth", unit: "mm" },
      ]},
      { type: "theory", content: "Extrusion takes every point in the 2D profile and sweeps it along a straight line perpendicular to the sketch plane. The result is a solid body.\n\n**Parameters:**\n- **Direction**: perpendicular to the sketch plane (or a custom direction)\n- **Depth**: how far to sweep (can be symmetric — equal in both directions)\n- **Taper angle**: optional draft angle for mold release\n\nThe volume of a simple extrusion is cross-section area × depth. For a rectangle 50 mm × 30 mm extruded 20 mm: V = 50 × 30 × 20 = 30,000 mm³." },
      { type: "worked-example", title: "Extruding a Box", steps: [
        { step: 1, content: "Create a 50 × 30 mm rectangle on the XY plane." },
        { step: 2, content: "Apply dimensions: width = 50 mm, height = 30 mm." },
        { step: 3, content: "The profile area is 50 × 30 = 1,500 mm²." },
        { step: 4, content: "Extrude to a depth of 20 mm." },
        { step: 5, content: "The resulting box has volume = 1,500 × 20 = 30,000 mm³." },
      ], answer: "The extruded box has volume 30,000 mm³, surface area 6,200 mm², 6 faces, and 12 edges." },
      { type: "workbench-task", instruction: "Create a rectangular box 50 × 30 × 20 mm in the ZylForge Engineering workbench. Verify the volume matches 30,000 mm³.", kernelValidated: true, expectations: [
        { kind: "volume", value: 30000, tolerance: 1 },
      ]},
      { type: "knowledge-check", questions: [
        { id: "kc-ex-1", prompt: "A 50 mm x 40 mm rectangle extruded 10 mm produces a volume of:", kind: "single-choice", options: ["20,000 mm3 (area x depth)", "2,000 mm3", "50 x 10 = 500 mm3"], correctIndices: [0], explanation: "Volume = area x depth = (50x40) x 10 = 20,000 mm3 - the lesson's formula." },
        { id: "kc-ex-2", prompt: "Extruding the same profile to a NEGATIVE depth mirrors the solid to the other side of the sketch plane rather than failing.", kind: "true-false", options: ["True", "False"], correctIndices: [0], explanation: "The extrusion vector's direction (sign) determines the side; the kernel extrudes along the given vector." },
      ]},
      { type: "summary", content: "Extrusion sweeps a 2D profile along a straight path to create a 3D solid. Volume = area × depth for simple extrusions.", takeaways: [
        "Extrusion creates solids from 2D profiles",
        "Volume = cross-section area × depth",
        "ZylForge kernel validates the real geometry",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-booleans" },
    ],
  },

  // ── Booleans ───────────────────────────────────────────────────────
  {
    id: "lesson-booleans",
    slug: "boolean-operations",
    title: "Boolean Operations",
    moduleId: "mod-booleans",
    estimatedMinutes: 30,
    version: 1,
    sections: [
      { type: "introduction", content: "Boolean operations combine, subtract, or intersect solid bodies. They are the primary way to create complex geometry from simple shapes." },
      { type: "learning-objectives", objectives: [
        "Define union, subtract, and intersect operations",
        "Explain the active body vs tool body distinction",
        "Predict the result of a boolean operation",
      ]},
      { type: "theory", content: "Three boolean operations:\n\n**Union** — combines two bodies into one. The result contains all material from both.\n\n**Subtract** — removes the tool body from the active body. The result is the active body with the tool's shape cut out.\n\n**Intersect** — keeps only the overlapping volume. The result is the shared material between both bodies.\n\nIn ZylForge, the **active body** is the target being modified. The **tool body** is the one doing the modifying." },
      { type: "worked-example", title: "Creating a Pocket with Boolean Subtract", steps: [
        { step: 1, content: "Start with a solid box (50 × 30 × 20 mm)." },
        { step: 2, content: "Create a smaller box (20 × 10 × 15 mm) positioned inside the first." },
        { step: 3, content: "Apply Boolean Subtract: Active = large box, Tool = small box." },
        { step: 4, content: "The result is the large box with a pocket cut into it." },
        { step: 5, content: "Verify: the volume decreases by the tool body's volume." },
      ], answer: "The pocket reduces the volume by 20 × 10 × 15 = 3,000 mm³." },
      { type: "knowledge-check", questions: [
        { id: "q-bool-1", prompt: "If Body A has volume 50,000 mm³ and Body B has volume 10,000 mm³, what is the volume after Boolean Subtract (A minus B)?", kind: "single-choice", options: ["60,000 mm³", "50,000 mm³", "40,000 mm³", "10,000 mm³"], correctIndices: [2], explanation: "Subtract removes Body B's material from Body A: 50,000 − 10,000 = 40,000 mm³. This assumes the bodies overlap (B is inside A)." },
      ]},
      { type: "knowledge-check", questions: [
        { id: "kc-bool-1", prompt: "In a ZylForge boolean, which body is the TARGET?", kind: "single-choice", options: ["The active body", "The tool body", "The newer body", "The larger body"], correctIndices: [0], explanation: "The active body is the target; the tool body modifies it." },
        { id: "kc-bool-2", prompt: "Subtracting the tool from the target can legitimately produce NO solid - for example when the cut removes all material.", kind: "true-false", options: ["True", "False"], correctIndices: [0], explanation: "The boolean layer refuses such results as typed failures - they are real geometric outcomes, not crashes." },
      ]},
      { type: "summary", content: "Boolean operations (union, subtract, intersect) combine or modify solid bodies. The active body is the target; the tool body modifies it.", takeaways: [
        "Union: combine two bodies",
        "Subtract: remove tool from active",
        "Intersect: keep only overlap",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-step-import" },
    ],
  },

  // ── STEP Import ────────────────────────────────────────────────────
  {
    id: "lesson-step-import",
    slug: "step-import",
    title: "STEP Import & Inspection",
    moduleId: "mod-step-import",
    estimatedMinutes: 30,
    version: 1,
    sections: [
      { type: "introduction", content: "STEP (ISO 10303) is the universal file format for exchanging 3D CAD data between different systems. ZylForge can import, validate, and inspect STEP files." },
      { type: "learning-objectives", objectives: [
        "Explain what a STEP file contains",
        "Describe ZylForge's isolated parsing architecture",
        "Interpret geometry validation results",
      ]},
      { type: "theory", content: "A STEP file contains:\n- **Geometry**: B-rep (boundary representation) of solid models\n- **Topology**: faces, edges, vertices and their connectivity\n- **Units and tolerances**: the measurement framework\n- **Product structure**: assembly hierarchy\n\nZylForge parses STEP files in an **isolated sidecar process** (`zylforge-step-parser.exe`). This isolation ensures that any OCCT parsing failure cannot crash the main application. The parser returns structured data (ShapeResult) that the kernel validates independently." },
      { type: "engineering-note", content: "Always check the validation panel after importing a STEP file. Key metrics: watertight (closed shell), face count, edge count, and validity.", variant: "important" },
      { type: "workbench-task", instruction: "Load the bundled box_10x20x30.step file in the ZylForge Engineering workbench. Verify it reports 6 faces, 12 edges, and watertight geometry.", kernelValidated: true, expectations: [
        { kind: "face-count", value: 6, tolerance: 0 },
        { kind: "edge-count", value: 12, tolerance: 0 },
      ]},
      { type: "knowledge-check", questions: [
        { id: "kc-step-1", prompt: "Why does ZylForge parse STEP files in an isolated process?", kind: "single-choice", options: ["Safety - a malformed file cannot corrupt the app", "Speed - isolation is always faster", "Licensing"], correctIndices: [0], explanation: "Isolated parsing protects the app from bad files; the kernel then validates the geometry." },
        { id: "kc-step-2", prompt: "After importing a STEP file, ZylForge reports the kernel's own measurements (volume, watertightness) rather than trusting the file's metadata.", kind: "true-false", options: ["True", "False"], correctIndices: [0], explanation: "The kernel measures the real geometry on import - no metadata is trusted." },
      ]},
      { type: "summary", content: "STEP is the universal CAD exchange format. ZylForge uses isolated parsing for safety and validates geometry with the kernel.", takeaways: [
        "STEP files contain B-rep geometry and topology",
        "ZylForge parses in an isolated sidecar process",
        "Always validate after import: watertight, face/edge counts",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-assembly-basics" },
    ],
  },

  // ── Assembly Basics ────────────────────────────────────────────────
  {
    id: "lesson-assembly-basics",
    slug: "assembly-basics",
    title: "Assembly Basics",
    moduleId: "mod-assembly-basics",
    estimatedMinutes: 60,
    version: 1,
    sections: [
      { type: "introduction", content: "Assemblies combine multiple components into a single product. Components are positioned and constrained relative to each other using mate relationships." },
      { type: "learning-objectives", objectives: [
        "Define components and mate constraints",
        "Identify common mate types (coincident, parallel, perpendicular, distance, angle)",
        "Explain the assembly solver's role",
      ]},
      { type: "theory", content: "An **assembly** is a collection of rigid body instances, each positioned in 3D space and constrained by mate relationships.\n\n**Components**: each component references a feature from the model tree and has a 4×4 transform (position + orientation).\n\n**Mate constraints**:\n- **Coincident**: two faces share the same plane\n- **Parallel**: two faces are parallel but not coincident\n- **Perpendicular**: two faces meet at 90°\n- **Distance**: two faces are separated by a fixed distance\n- **Angle**: two faces are at a specific angle\n\nThe **assembly solver** iterates to satisfy all constraints, producing a solved placement for each component." },
      { type: "engineering-note", content: "ZylForge uses stable geometric keys for face references in assemblies, ensuring constraints survive save/reload.", variant: "tip" },
      { type: "knowledge-check", questions: [
        { id: "kc-asm-1", prompt: "How does the assembly solver reach the final component positions?", kind: "single-choice", options: ["It iterates to satisfy all mate constraints", "Components are placed manually and frozen", "Positions come from file order"], correctIndices: [0], explanation: "The solver iterates to satisfy all constraints simultaneously." },
        { id: "kc-asm-2", prompt: "Adding MORE constraints to an assembly can make it over-constrained, just like a sketch.", kind: "true-false", options: ["True", "False"], correctIndices: [0], explanation: "The same DOF logic applies: redundant or conflicting constraints are reported, not silently solved." },
      ]},
      { type: "summary", content: "Assemblies position and constrain multiple components. The solver iterates to satisfy all mate constraints.", takeaways: [
        "Components are rigid body instances with transforms",
        "Mate constraints define geometric relationships",
        "The solver produces a valid placement for all components",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-materials-intro" },
    ],
  },

  // ── Materials Introduction ─────────────────────────────────────────
  {
    id: "lesson-materials-intro",
    slug: "materials-introduction",
    title: "Engineering Materials",
    moduleId: "mod-materials-intro",
    estimatedMinutes: 30,
    version: 1,
    sections: [
      { type: "introduction", content: "Material selection is a fundamental engineering decision. The right material balances strength, weight, cost, and manufacturing requirements." },
      { type: "learning-objectives", objectives: [
        "Identify the key material property families (mechanical, thermal, physical)",
        "Distinguish between stiffness-limited and strength-limited design",
        "Explain specific stiffness and specific strength",
      ]},
      { type: "theory", content: "Key material properties for mechanical design:\n\n| Property | Symbol | Units | What it means |\n|----------|--------|-------|---------------|\n| Young's Modulus | E | GPa | Stiffness — resistance to elastic deformation |\n| Yield Strength | σ_y | MPa | Strength — stress at permanent deformation |\n| Density | ρ | kg/m³ | Weight per unit volume |\n| Specific Stiffness | E/ρ | — | Stiffness per unit weight |\n| Specific Strength | σ_y/ρ | — | Strength per unit weight |\n\n**Stiffness-limited design**: the part must not deflect too much (e.g. a machine tool column).\n\n**Strength-limited design**: the part must not fail under load (e.g. a lifting bracket)." },
      { type: "equation", latex: "\\sigma = \\frac{F}{A}", description: "Normal stress equals force divided by cross-sectional area.", variables: [
        { symbol: "\\sigma", meaning: "Normal stress", unit: "MPa" },
        { symbol: "F", meaning: "Applied force", unit: "N" },
        { symbol: "A", meaning: "Cross-sectional area", unit: "mm²" },
      ]},
      { type: "knowledge-check", questions: [
        { id: "kc-mat-1", prompt: "A design that must not deflect more than 0.1 mm under load is:", kind: "single-choice", options: ["Stiffness-limited", "Strength-limited", "Weight-limited"], correctIndices: [0], explanation: "A deflection limit is a stiffness criterion; a fracture/yield limit is strength." },
        { id: "kc-mat-2", prompt: "A stiffer material is always a stronger material.", kind: "true-false", options: ["True", "False"], correctIndices: [1], explanation: "Stiffness (resisting deflection) and strength (resisting failure) are independent properties - the lesson's core point." },
      ]},
      { type: "summary", content: "Material selection balances stiffness, strength, weight, and cost. The design may be stiffness-limited or strength-limited depending on the application.", takeaways: [
        "Young's Modulus (E) = stiffness",
        "Yield Strength (σ_y) = strength",
        "Specific properties account for weight",
      ]},
      { type: "next-lesson", nextLessonId: "lesson-dimensions-tolerances" },
    ],
  },

  // ── Dimensions & Tolerances ────────────────────────────────────────
  {
    id: "lesson-dimensions-tolerances",
    slug: "dimensions-and-tolerances",
    title: "Dimensions & Tolerances",
    moduleId: "mod-dimensions-tolerances",
    estimatedMinutes: 30,
    version: 1,
    sections: [
      { type: "introduction", content: "No manufactured part is made to exact nominal dimensions. Tolerances define the acceptable range of variation." },
      { type: "learning-objectives", objectives: [
        "Explain the difference between nominal and actual dimensions",
        "Read a basic tolerance specification",
        "Describe how tolerance affects fit and function",
      ]},
      { type: "theory", content: "A **nominal dimension** is the target size (e.g. 50 mm). The **actual dimension** is what is manufactured (e.g. 50.02 mm). The **tolerance** is the allowed variation (e.g. ±0.05 mm).\n\n**Fits and tolerances:**\n- **Clearance fit**: the shaft is always smaller than the hole (parts can move)\n- **Interference fit**: the shaft is always larger than the hole (parts are pressed together)\n- **Transition fit**: the shaft may be larger or smaller (precision assembly)\n\nGeneral tolerances (ISO 2768):\n- ±0.2 mm for lengths up to 30 mm\n- ±0.3 mm for lengths 30–120 mm\n- ±0.5 mm for lengths 120–400 mm" },
      { type: "standards-note", content: "ISO 2768-1 defines general tolerances for linear and angular dimensions. ASME Y14.5 defines GD&T for the US market.", standard: "ISO 2768-1:1989" },
      { type: "knowledge-check", questions: [
        { id: "kc-dt-1", prompt: "The difference between nominal and actual dimension is covered by:", kind: "single-choice", options: ["The tolerance - the allowed variation", "The safety factor", "The surface finish"], correctIndices: [0], explanation: "Tolerance = the allowed variation around the nominal target." },
        { id: "kc-dt-2", prompt: "ISO 2768 general tolerances mean every dimension must carry an explicit tolerance callout on the drawing.", kind: "true-false", options: ["True", "False"], correctIndices: [1], explanation: "General tolerances apply WITHOUT individual callouts - that is their purpose; tighter features still get explicit callouts." },
      ]},
      { type: "summary", content: "Tolerances define the acceptable range of manufacturing variation. General tolerances follow standards like ISO 2768.", takeaways: [
        "Nominal = target, actual = manufactured, tolerance = allowed variation",
        "Clearance, interference, and transition fits",
        "ISO 2768 defines general tolerances",
      ]},
      { type: "next-lesson", nextLessonId: null },
    ],
  },
];

// ---------------------------------------------------------------------------
// Index helper
// ---------------------------------------------------------------------------

export const ALL_MDF_PATHS = [MECHANICAL_DESIGN_FOUNDATIONS_PATH];
export const ALL_MDF_COURSES = MDF_COURSES;
export const ALL_MDF_MODULES = MDF_MODULES;
export const ALL_MDF_LESSONS = MDF_LESSONS;
export const ALL_MDF_SKILLS = MDF_SKILLS;

export function mdfLessonById(id: string): Lesson | undefined {
  return MDF_LESSONS.find((l) => l.id === id);
}

export function mdfModuleById(id: string): Module | undefined {
  return MDF_MODULES.find((m) => m.id === id);
}

export function mdfCourseById(id: string): Course | undefined {
  return MDF_COURSES.find((c) => c.id === id);
}

// ZylForge Education — interactive learning-module content engine.
//
// Pure data + pure lookup helpers. No UI, no side effects: the catalog is a
// static, typed array of real teaching content, and the two checker functions
// answer quiz / verification submissions deterministically.

export type ModuleLevel = "beginner" | "intermediate";

export type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[]; // 3-5 options
  correctIndex: number; // index into options
  explanation: string; // why the correct answer is correct
};

export type VerificationStep = {
  prompt: string; // "Compute the spindle speed for a 12 mm end mill at 300 SFM."
  answer: number; // the exact expected numeric result
  tolerance: number; // absolute tolerance for acceptance, e.g. 1 or 0.01
  unit: string; // "rpm", "mm", "MPa", "kg", "mm³", ...
  hint: string; // the formula or approach, e.g. "RPM = SFM × 12 / (π × D)"
};

// A kernel-backed proof-of-understanding task. Unlike `VerificationStep` (the
// learner types a number we check), a `KernelTask` is only satisfied by a REAL
// measured result from the OCCT kernel — the learner loads or builds geometry
// in the embedded viewport and the step advances only when the kernel's own
// measurement matches. Nothing here fabricates a result: the expectation is
// checked against `MeasuredShape` fields the kernel produced.
export type KernelMetric = "volume_mm3" | "area_mm2" | "face_count" | "edge_count";

export type KernelTaskExpectation = {
  metric: KernelMetric;
  expected: number;
  /** Absolute tolerance; 0 for exact-integer metrics (face/edge counts). */
  tolerance: number;
};

export type KernelTask =
  | {
      // Load the bundled sample solid through the real kernel and confirm a
      // measured property (e.g. the 10×20×30 box has 6 faces / V=6000 mm³).
      kind: "load-sample";
      prompt: string;
      expect: KernelTaskExpectation;
      hint: string;
    }
  | {
      // Guide the learner to build a specific box; the kernel measures the
      // executed solid and the step passes only when it matches.
      kind: "create-box";
      prompt: string;
      dims: { dxMm: number; dyMm: number; dzMm: number };
      expect: KernelTaskExpectation;
      hint: string;
    };

/** Minimal structural view of a kernel-measured shape (matches ShapeResult). */
export type MeasuredShape = {
  volume_mm3: number;
  area_mm2: number;
  face_count: number;
  edge_count: number;
};

export type ModuleStep = {
  id: string;
  title: string;
  concept: string; // 2-4 sentences of real teaching text
  example?: string; // a worked example with REAL numbers (markdown-ish plain text)
  verification?: VerificationStep;
  /** Optional kernel-backed task; when present the step is a hands-on exercise. */
  kernelTask?: KernelTask;
};

export type LearningModule = {
  id: string; // kebab-case unique
  title: string;
  description: string; // 1-2 sentences
  minutes: number; // estimated duration
  level: ModuleLevel;
  steps: ModuleStep[]; // 5-8 numbered steps, each with real concept text
  quiz: QuizQuestion[]; // 3-5 questions with answer keys
};

export const LEARNING_MODULES: readonly LearningModule[] = [
  // ---------------------------------------------------------------------------
  // 1. CAD Sketching & Primitives (beginner)
  // ---------------------------------------------------------------------------
  {
    id: "cad-sketching-primitives",
    title: "CAD Sketching & Primitives",
    description:
      "Learn how 2D sketches live on planes, how coordinates place geometry, and how primitives, constraints, and dimensions turn into extruded solids.",
    minutes: 20,
    level: "beginner",
    steps: [
      {
        id: "sketching-planes",
        title: "Sketching Planes",
        concept:
          "Every 3D sketch lives on a flat plane. CAD systems provide three default reference planes — XY (top), XZ (front), and YZ (side) — plus any planar face you choose later. Picking the right plane is the first design decision: it sets the orientation of the part in space and determines how the sketch will be viewed and extruded. Planes give 2D drawing a home inside a 3D workspace. In ZylForge, the XY plane is the default sketch plane for new projects. When you select a planar face of an existing solid, a new sketch plane is created aligned to that face, allowing you to add features like holes or pockets directly where they belong.",
      },
      {
        id: "coordinate-systems",
        title: "Coordinate Systems",
        concept:
          "A coordinate system assigns a unique position to every point. Sketch coordinates are local to the plane, while world coordinates describe the whole part in 3D space, with the origin (0,0,0) anchoring both. CAD keeps the two systems in sync, so a point sketched at (50, 25) on the XY plane at z = 0 becomes the world point (50, 25, 0). Knowing which system a dimension refers to prevents parts from being placed in the wrong location. ZylForge displays both coordinate systems in the viewport: the local sketch coordinates when editing a sketch, and the global world coordinates when viewing the 3D model. Understanding this duality is critical for placing features precisely where you need them.",
      },
      {
        id: "sketch-primitives",
        title: "Line, Arc & Circle Primitives",
        concept:
          "Primitives are the building blocks of every sketch: lines (straight edges), arcs (portions of circles), and circles (defined by a center plus a radius or diameter). Rectangles, slots, and polygons are convenience commands that simply combine lines and arcs automatically. Nearly every manufactured profile — from a bolt circle to a cam lobe — decomposes into these few primitives. In ZylForge, you can draw primitives using the sketch tools in the engineering panel. Each primitive is defined by its geometric parameters: a line by two endpoints, an arc by center, radius, and start/end angles, and a circle by center and radius. These primitives are the foundation of the sketch constraint solver, which ensures your profile is fully defined before extrusion.",
      },
      {
        id: "constraints-vs-dimensions",
        title: "Constraints vs. Dimensions",
        concept:
          "Dimensions fix numeric size, such as a line that must be 50 mm long; geometric constraints fix relationships without numbers, such as horizontal, coincident, tangent, or parallel. A fully defined sketch has exactly enough dimensions and constraints to lock every degree of freedom so the shape cannot wiggle. Over-constraining makes the sketch rigid and the solver reports an error; under-constraining leaves blue, under-defined geometry that can drift. ZylForge includes a geometric constraint solver that handles horizontal, vertical, coincident, tangent, parallel, and perpendicular constraints. The solver uses Newton-Raphson iteration to find the positions of all points that satisfy all constraints simultaneously. When the solver converges, the sketch is fully defined and ready for extrusion.",
      },
      {
        id: "closed-profiles",
        title: "Closed Profiles",
        concept:
          "Before a sketch can become solid geometry it must be a closed profile: a continuous loop with no gaps and no dangling ends. A rectangle drawn as four lines that meet at their endpoints is closed; a single line or an open arc is not. The interior of the loop defines what material an extrusion will create, so checking closure is the first quality gate in every CAD workflow. ZylForge checks profile closure automatically when you attempt to extrude. If the profile is not closed, the system will highlight the gap and suggest where to add a closing segment. This prevents common modeling errors that would otherwise produce invalid geometry.",
      },
      {
        id: "extrusion",
        title: "From Sketch to Solid: Extrusion",
        concept:
          "Extrusion sweeps a closed profile along a straight path perpendicular to its sketch plane, adding material equal to the profile area times the distance. The result is a prismatic solid whose volume is simply area × depth, which makes it easy to sanity-check by hand. Extrusion is the most common way sketches become parts and the foundation for more advanced operations like revolves and lofts. In ZylForge, extrusion is performed through the modeling panel or via the AI engineer. The kernel builds the real OCCT geometry and returns measurements that you can verify. Extrusion can be symmetric (equal distance both directions) or one-directional, and can be applied to any closed profile on any sketch plane.",
        example:
          "A 100 × 50 mm rectangle has area 100 × 50 = 5,000 mm². Extruded 20 mm, its volume is 5,000 × 20 = 100,000 mm³.",
        verification: {
          prompt:
            "Compute the volume of a Ø40 mm circle extruded 15 mm (radius r = 20 mm).",
          answer: 18849.56,
          tolerance: 1,
          unit: "mm³",
          hint: "V = π × r² × h = π × 20² × 15 ≈ 18,849.56 mm³",
        },
        kernelTask: {
          kind: "create-box",
          prompt:
            "Build a 100 × 50 × 20 mm box in the viewport, then confirm the kernel measures its volume as 100,000 mm³.",
          dims: { dxMm: 100, dyMm: 50, dzMm: 20 },
          expect: { metric: "volume_mm3", expected: 100000, tolerance: 1 },
          hint: "V = 100 × 50 × 20 = 100,000 mm³. The kernel builds the solid in the isolated worker and measures it — you are not typing the answer.",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt:
          "A sketch on the XY plane sits at z = 0. Where does a point drawn at (50, 25) sit in world coordinates?",
        options: ["(50, 25, 0)", "(0, 0, 50)", "(25, 50, 0)", "(50, 0, 25)"],
        correctIndex: 0,
        explanation:
          "Points on the XY plane keep their x and y values and take z from the plane's location — here z = 0, so the world point is (50, 25, 0).",
      },
      {
        id: "q2",
        prompt: "What is the volume of a 100 × 50 mm rectangle extruded 20 mm?",
        options: ["100,000 mm³", "10,000 mm³", "170,000 mm³", "3,500 mm³"],
        correctIndex: 0,
        explanation:
          "Area = 100 × 50 = 5,000 mm²; volume = area × depth = 5,000 × 20 = 100,000 mm³.",
      },
      {
        id: "q3",
        prompt:
          "A line must stay horizontal while its endpoints move. Which tool expresses that rule best?",
        options: [
          "A geometric constraint",
          "A dimension",
          "A primitive",
          "An extrusion",
        ],
        correctIndex: 0,
        explanation:
          "Horizontal is a geometric constraint — a relationship with no numeric value. Dimensions, by contrast, fix measured sizes such as length or angle.",
      },
      {
        id: "q4",
        prompt: "Why must a profile be closed before it can be extruded into a solid?",
        options: [
          "So the interior (material region) is unambiguous",
          "Because open profiles are too fast to compute",
          "Because closed loops always extrude straight",
          "It does not need to be closed",
        ],
        correctIndex: 0,
        explanation:
          "Extrusion adds material inside the profile loop; an open or self-intersecting profile has no well-defined interior, so the solid cannot be built.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 2. STEP Import & Inspection (beginner)
  // ---------------------------------------------------------------------------
  {
    id: "step-import-inspection",
    title: "STEP Import & Inspection",
    description:
      "Understand what STEP files are, how to validate imported solids for watertightness and correct measures, and why parsing must run in isolation.",
    minutes: 10,
    level: "beginner",
    steps: [
      {
        id: "what-is-step",
        title: "What Is a STEP File?",
        concept:
          "STEP is an open, vendor-neutral exchange format standardized as ISO 10303-21 for geometry and product data. Application protocols such as AP203 (mechanical design and configuration control) and AP214 (automotive design) define which entities a file may carry. Because it is a text-based, well-documented standard, STEP lets parts move between CAD systems without losing their BREP (boundary representation) solids.",
      },
      {
        id: "units-and-tolerances",
        title: "Units & Tolerances in STEP",
        concept:
          "STEP files declare their own unit system — millimeters, inches, or microns — and geometric tolerances in the header and entity data, independent of the receiving CAD program. Importing the same file with the wrong unit assumption silently scales every dimension, a classic source of interference fits. Always confirm the declared units before trusting any measurement.",
      },
      {
        id: "watertightness",
        title: "Watertightness",
        concept:
          "A solid is watertight when its faces form a closed, oriented boundary with no gaps, holes, or duplicate edges. Translators that tessellate or approximate geometry can leave slivers that break watertightness, and downstream tools such as meshing, CAM, and FEA will reject or misbehave on such models. Import inspection should always include an automated watertightness check.",
      },
      {
        id: "volume-area-bounding-box",
        title: "Volume, Area & Bounding Box",
        concept:
          "The fastest sanity checks on an imported part are its global measures: volume, surface area, and the axis-aligned bounding box spanning the minimum to maximum coordinates. A large volume shift between the source system and the importer points to a unit or tolerance problem rather than bad geometry. Bounding-box dimensions also tell you whether the part will fit the stock or fixture you have planned.",
        example:
          "A box whose coordinates span [0, 0, 0] to [120, 60, 40] mm has a bounding box of 120 × 60 × 40 mm.",
        verification: {
          prompt:
            "A box has a bounding box from [0, 0, 0] to [120, 60, 40] mm. Compute its volume.",
          answer: 288000,
          tolerance: 1,
          unit: "mm³",
          hint: "V = 120 × 60 × 40 = 288,000 mm³",
        },
        kernelTask: {
          kind: "load-sample",
          prompt:
            "Load the bundled sample solid and read the kernel's measured volume — the 10 × 20 × 30 mm box should measure 6,000 mm³.",
          expect: { metric: "volume_mm3", expected: 6000, tolerance: 1 },
          hint: "The sample is a 10 × 20 × 30 mm box: V = 10 × 20 × 30 = 6,000 mm³, measured by OCCT in the isolated worker — not typed by you.",
        },
      },
      {
        id: "face-edge-topology",
        title: "Face & Edge Topology",
        concept:
          "A BREP solid is a graph of faces, edges, and vertices connected by adjacency — that topology is what makes the model a solid rather than a cloud of surfaces. Inspecting face and edge counts and checking that every edge is shared by exactly two faces validates the model's structure. A face count that disagrees with the source model is an early warning of a translation fault.",
        kernelTask: {
          kind: "load-sample",
          prompt:
            "Load the sample solid and read its edge count from the kernel topology — a rectangular box has exactly 12 edges.",
          expect: { metric: "edge_count", expected: 12, tolerance: 0 },
          hint: "A box has 12 edges (4 per face-pair): 4 bottom + 4 top + 4 vertical. The count is the kernel's real topology, not a guess.",
        },
      },
      {
        id: "isolated-parsing",
        title: "Why Parsing Must Be Isolated",
        concept:
          "STEP parsing is a risky operation: untrusted files can contain malformed records, enormous entity counts, or hostile structures. Running the importer in an isolated process, separate from the main application, means a crash or a malicious file cannot corrupt the app, its memory, or open documents. The isolated process validates and converts the data, and only the clean result crosses back into the application.",
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "Which standard defines the STEP format for exchanging product data?",
        options: ["ISO 10303", "ISO 9001", "ASME Y14.5", "IEEE 754"],
        correctIndex: 0,
        explanation:
          "STEP is defined by ISO 10303 (product data representation and exchange). ISO 9001 is a quality-management standard, ASME Y14.5 covers dimensioning and tolerancing, and IEEE 754 defines floating-point arithmetic.",
      },
      {
        id: "q2",
        prompt:
          "A part imports with every dimension 25.4× larger than expected. The most likely cause is:",
        options: [
          "A unit mismatch (inches read as millimeters)",
          "A watertightness failure",
          "A missing datum reference",
          "Too many faces in the mesh",
        ],
        correctIndex: 0,
        explanation:
          "25.4 is exactly the inch-to-millimeter ratio, so the importer almost certainly treated inch-based data as millimeters.",
      },
      {
        id: "q3",
        prompt: "A solid is watertight when:",
        options: [
          "Its faces form a closed, oriented boundary with no gaps or duplicate edges",
          "Its bounding box matches the source model exactly",
          "Its volume equals its surface area",
          "It was exported by the same CAD system",
        ],
        correctIndex: 0,
        explanation:
          "Watertightness is a topological property: a closed, oriented boundary with no gaps, holes, or duplicate edges. The other conditions are neither sufficient nor necessary.",
      },
      {
        id: "q4",
        prompt: "Why should STEP parsing run in an isolated process?",
        options: [
          "So a malformed or hostile file cannot crash or corrupt the main application",
          "Because parsing is always slower in-process",
          "Because STEP files cannot be parsed in-process",
          "To reduce the file size before import",
        ],
        correctIndex: 0,
        explanation:
          "Untrusted STEP files can carry malformed records or hostile structures; isolating the parser contains crashes and corruption to the worker, and only clean results reach the app.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 3. Dimensioning & GD&T Basics (intermediate)
  // ---------------------------------------------------------------------------
  {
    id: "dimensioning-gdt",
    title: "Dimensioning & GD&T Basics",
    description:
      "Learn why tolerances exist, how to read nominal and basic dimensions, and how feature control frames, datums, and ISO 2768 general tolerances work.",
    minutes: 15,
    level: "intermediate",
    steps: [
      {
        id: "why-tolerances",
        title: "Why Tolerances Exist",
        concept:
          "No manufacturing process produces a dimension exactly: every cut, mold, and grind varies by a small amount. Tolerances declare the acceptable range of that variation so parts still assemble and function. Without them, a shaft and its bearing could both sit at opposite extremes of their sizes and refuse to fit.",
      },
      {
        id: "nominal-vs-basic",
        title: "Nominal vs. Basic Dimensions",
        concept:
          "A nominal dimension is the target size a feature should have, usually shown with a tolerance such as 20 ± 0.1. A basic dimension is a theoretically exact value enclosed in a box; it carries no tolerance of its own and is controlled indirectly by a geometric tolerance. Mixing the two up is the single most common GD&T reading error.",
      },
      {
        id: "standards",
        title: "ASME Y14.5 vs. ISO GPS",
        concept:
          "Two major standards govern tolerancing: ASME Y14.5, widely used in North America, and the ISO GPS (Geometrical Product Specification) suite used across Europe and much of the world. Their symbols largely overlap, but details such as datum modifiers, least-material-condition treatment, and profile tolerances differ. Drawings should state which standard they follow, because the same symbol can mean subtly different things.",
      },
      {
        id: "feature-control-frame",
        title: "The Feature Control Frame",
        concept:
          "A feature control frame is a rectangular box that states a geometric requirement: the symbol (flatness, position, true position, perpendicularity), the tolerance value and zone shape, and any datum references. For example, a position frame of Ø0.5 mm means the true axis must stay inside a cylindrical zone 0.5 mm in diameter centered on the true position. Reading the frame left to right tells you exactly what is controlled and how strictly.",
        example:
          "A position callout of Ø0.5 mm defines a cylindrical tolerance zone 0.5 mm in diameter: the feature's axis may deviate from its true position by at most 0.25 mm radially.",
      },
      {
        id: "datum-references",
        title: "Datum References",
        concept:
          "Datums are theoretically exact reference features — planes, axes, or points — that anchor the measurement of other features. In a feature control frame, the datum letters (A, B, C) identify which features define the reference system, in order of precedence. Tolerances that are not tied to datums can be measured differently by different inspectors, which is why critical callouts always reference them.",
      },
      {
        id: "iso-2768",
        title: "ISO 2768 General Tolerances",
        concept:
          "ISO 2768 supplies general tolerances for linear and angular dimensions when no tolerance is written on the drawing. It defines classes — f (fine), m (medium), c (coarse), and v (very coarse) — so the title block can specify, for example, ISO 2768-m and every un-toleranced dimension inherits a standard range. This keeps drawings clean, but the chosen class must match how the part will actually be made.",
        verification: {
          prompt:
            "A shaft is specified Ø20 ±0.1 mm. Compute its maximum allowable diameter.",
          answer: 20.1,
          tolerance: 0.01,
          unit: "mm",
          hint: "Max diameter = nominal + upper tolerance = 20 + 0.1 = 20.1 mm",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "A shaft specified Ø20 ±0.1 mm has a maximum allowable diameter of:",
        options: ["20.1 mm", "19.9 mm", "20.0 mm", "21.0 mm"],
        correctIndex: 0,
        explanation:
          "The +0.1 upper tolerance is added to the nominal 20 mm, giving 20.1 mm. 19.9 mm is the minimum, 20.0 mm the nominal, and 21.0 mm would require a +1.0 tolerance.",
      },
      {
        id: "q2",
        prompt: "On a drawing, a basic dimension is shown by:",
        options: [
          "Enclosing the value in a box",
          "Adding ±0.01 to the value",
          "An arrow pointing at the feature",
          "Writing the value in italics",
        ],
        correctIndex: 0,
        explanation:
          "Per ASME Y14.5 and ISO GPS, a theoretically exact basic dimension is boxed; it carries no tolerance of its own and is controlled indirectly by geometric tolerances.",
      },
      {
        id: "q3",
        prompt:
          "In the feature control frame '⌖ Ø0.5 A B', the Ø0.5 defines:",
        options: [
          "A cylindrical position tolerance zone 0.5 mm in diameter",
          "A flatness zone 0.5 mm wide",
          "A hole diameter of 0.5 mm",
          "A 0.5 mm clearance to datum A",
        ],
        correctIndex: 0,
        explanation:
          "The Ø prefix before the tolerance value indicates a cylindrical zone; A and B are the datum references that locate the true position the zone is centered on.",
      },
      {
        id: "q4",
        prompt: "An 'ISO 2768-m' note in the title block means:",
        options: [
          "Un-toleranced dimensions follow the medium general-tolerance class",
          "The part must be machined to ±1 µm everywhere",
          "The material is medium-carbon steel",
          "Metric units are mandatory",
        ],
        correctIndex: 0,
        explanation:
          "ISO 2768-m applies the medium (m) class of general tolerances to every dimension without an individual tolerance callout; it says nothing about material or mandatory units.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 4. Materials Selection (intermediate)
  // ---------------------------------------------------------------------------
  {
    id: "materials-selection",
    title: "Materials Selection",
    description:
      "Compare materials by density, stiffness, and strength, screen them with specific-property ratios, and weigh cost and environment before choosing.",
    minutes: 20,
    level: "intermediate",
    steps: [
      {
        id: "property-families",
        title: "Material Property Families",
        concept:
          "Materials are compared by families of properties: density ρ (mass per volume), stiffness E (Young's modulus — resistance to elastic deformation), and strength (yield or ultimate stress at failure). Selecting a material means balancing these properties against cost, manufacturability, and environment. A property that dominates one application may be irrelevant to the next. In ZylForge, the materials database contains 68 materials across 20 categories, each with density, elastic modulus, Poisson's ratio, yield strength, and thermal conductivity. You can browse materials by category or filter by specific property ranges to find candidates for your design.",
      },
      {
        id: "stiffness-vs-strength",
        title: "Stiffness-Limited vs. Strength-Limited Design",
        concept:
          "A stiffness-limited part must not deflect too much under load — think of a precision frame or a bicycle fork — so high modulus per unit cost wins. A strength-limited part must not yield or fracture — think of a pressure vessel or a fastener — so high yield strength wins. The same part can be stiffness-limited in one load mode and strength-limited in another, so always ask which failure mode actually governs. ZylForge's FEA solver reports both displacement (stiffness check) and von Mises stress (strength check), so you can determine which criterion governs your design.",
      },
      {
        id: "specific-stiffness",
        title: "Specific Stiffness E/ρ",
        concept:
          "Specific stiffness divides Young's modulus by density and measures stiffness per unit mass — the number that matters for lightweight, deflection-critical parts. When competing materials have similar specific stiffness, switching between them does not reduce weight for the same deflection. It is a quick screening ratio before you invest in full structural analysis. In ZylForge, you can compute specific stiffness for any material in the database by dividing its elastic modulus by its density. This helps you quickly identify which materials offer the best stiffness-to-weight ratio for your application.",
        example:
          "Steel (E = 200 GPa, ρ = 7.85 g/cm³) gives 200/7.85 ≈ 25.5 GPa·cm³/g; aluminum (E = 69 GPa, ρ = 2.70 g/cm³) gives 69/2.70 ≈ 25.6 GPa·cm³/g — nearly identical, so a stiffness-designed beam made from either weighs about the same.",
      },
      {
        id: "cost-tiers",
        title: "Cost Tiers",
        concept:
          "Material cost spans orders of magnitude: commodity steels and aluminum cost a few dollars per kilogram, engineering alloys and stainless grades cost more, and titanium, nickel superalloys, and carbon fiber cost dramatically more. Raw material price is only part of the story — machinability, finishing, and scrap also drive the landed cost per part. A cheap material that is hard to machine can end up costing more than an expensive one that machines fast. ZylForge's materials database includes cost tier information to help you make informed decisions about material selection.",
      },
      {
        id: "corrosion-environment",
        title: "Corrosion & Environment",
        concept:
          "The service environment can disqualify the cheapest option: salt water, acids, high temperature, or galvanic contact with a dissimilar metal all attack materials differently. Aluminum is light but corrodes in marine service without protection; stainless steel resists corrosion but costs and weighs more. Environmental requirements belong in the design brief from day one, not discovered after field failures. ZylForge's materials database includes corrosion resistance ratings and environmental compatibility information to help you select materials that will survive in your specific operating conditions.",
      },
      {
        id: "specific-strength",
        title: "Specific Strength UTS/ρ",
        concept:
          "Specific strength divides ultimate tensile strength by density and measures load capacity per unit mass — the screening ratio for weight-critical, strength-limited parts. High specific strength is why aerospace parts reach for aluminum and titanium despite higher cost. As with specific stiffness, it ranks candidates quickly before detailed sizing begins. In ZylForge, you can compute specific strength for any material in the database by dividing its ultimate tensile strength by its density. This helps you quickly identify which materials offer the best strength-to-weight ratio for your application.",
        verification: {
          prompt:
            "Compute the specific strength (UTS/ρ) of 6061-T6 aluminum with UTS = 310 MPa and ρ = 2.70 g/cm³.",
          answer: 114.8,
          tolerance: 1,
          unit: "MPa·cm³/g",
          hint: "Specific strength = UTS / ρ = 310 / 2.70 ≈ 114.8 MPa·cm³/g",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "Which property measures resistance to elastic (recoverable) deformation?",
        options: [
          "Young's modulus E",
          "Density ρ",
          "Ultimate tensile strength",
          "Hardness",
        ],
        correctIndex: 0,
        explanation:
          "Stiffness is governed by Young's modulus. Strength describes failure, density describes mass, and hardness describes resistance to surface indentation.",
      },
      {
        id: "q2",
        prompt:
          "Steel (E = 200 GPa, ρ = 7.85 g/cm³) versus aluminum (E = 69 GPa, ρ = 2.70 g/cm³): their specific stiffness values are:",
        options: [
          "Nearly identical (≈25.5 vs. ≈25.6 GPa·cm³/g)",
          "Steel is about 3× higher",
          "Aluminum is about 3× higher",
          "Steel is about 10× higher",
        ],
        correctIndex: 0,
        explanation:
          "200/7.85 ≈ 25.5 and 69/2.70 ≈ 25.6 — within a rounding hair of each other, which is the classic lightweighting surprise.",
      },
      {
        id: "q3",
        prompt: "The specific strength of 6061-T6 (UTS 310 MPa, ρ 2.70 g/cm³) is:",
        options: [
          "114.8 MPa·cm³/g",
          "310 MPa·cm³/g",
          "837 MPa·cm³/g",
          "25.6 MPa·cm³/g",
        ],
        correctIndex: 0,
        explanation:
          "310 / 2.70 = 114.8. 310 ignores density, 837 multiplies instead of dividing, and 25.6 is the specific stiffness of aluminum, not its specific strength.",
      },
      {
        id: "q4",
        prompt:
          "A part will serve in a saltwater marine environment. Which consideration most directly affects the material choice?",
        options: [
          "Corrosion resistance",
          "Specific stiffness only",
          "Raw material cost alone",
          "Machinability only",
        ],
        correctIndex: 0,
        explanation:
          "Salt water attacks most metals; corrosion resistance is the deciding factor, even though stiffness, cost, and machinability all remain relevant once the environment is satisfied.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 5. Machining 101: Feeds & Speeds (intermediate)
  // ---------------------------------------------------------------------------
  {
    id: "machining-feeds-speeds",
    title: "Machining 101: Feeds & Speeds",
    description:
      "Master the core machining numbers: surface speed, spindle RPM, feed rate, depth of cut, material removal rate, and when to choose carbide over HSS.",
    minutes: 16,
    level: "intermediate",
    steps: [
      {
        id: "surface-speed",
        title: "Surface Speed (SFM)",
        concept:
          "Cutting speed is the surface speed at which the cutter tooth travels past the workpiece — in imperial units, surface feet per minute (SFM). Different materials have recommended SFM ranges: aluminum cuts fast, steels slower, and superalloys slower still. SFM is the starting point from which spindle speed is derived, so getting the material's SFM right matters more than any other input.",
      },
      {
        id: "spindle-speed",
        title: "From SFM to Spindle RPM",
        concept:
          "Spindle speed converts surface speed into rotations per minute using the cutter diameter: RPM = SFM × 12 / (π × D). Halving the diameter doubles the RPM for the same SFM, which is why small end mills spin so fast. Always compute RPM from the actual tool diameter rather than guessing, then check the result against the machine's spindle range.",
        example:
          "A 6 mm end mill in aluminum at 500 SFM: RPM = 500 × 12 / (π × 6) ≈ 318.3 rpm.",
      },
      {
        id: "feed-rate",
        title: "Feed per Tooth & Feed Rate",
        concept:
          "Feed per tooth (FPT) is how far each cutting edge advances per revolution, chosen from the tool manufacturer's data. Feed rate multiplies it by spindle speed and tooth count: FR = RPM × teeth × FPT. Too little feed rubs the tool and wears it fast; too much feed overloads the flutes and can break them.",
      },
      {
        id: "depths-of-cut",
        title: "Depth & Width of Cut",
        concept:
          "Axial depth of cut (DOC) is how deep the tool engages along its axis; radial width of cut (WOC) is how much of the tool's diameter engages sideways. Light WOC with heavy DOC and heavy WOC with light DOC are the two classic roughing strategies. Depth and width together set the chip load, the cutting forces, and the risk of chatter.",
      },
      {
        id: "material-removal-rate",
        title: "Material Removal Rate (MRR)",
        concept:
          "MRR measures how fast material is removed: MRR = WOC × DOC × feed rate, giving a volume per minute. Raising MRR shortens cycle time but increases spindle power demand and tool wear, so the machine, holder, and coolant must keep up. Comparing MRR is the standard way to judge whether a new tool or strategy actually cuts faster.",
        verification: {
          prompt:
            "Compute the spindle speed (RPM) for a 12 mm end mill cutting at 300 SFM.",
          answer: 95.49,
          tolerance: 1,
          unit: "rpm",
          hint: "RPM = SFM × 12 / (π × D) = 300 × 12 / (π × 12) ≈ 95.49 rpm",
        },
      },
      {
        id: "tool-materials",
        title: "HSS vs. Carbide",
        concept:
          "High-speed steel (HSS) is tough, cheap, and easy to resharpen, but it softens above roughly 600 °C. Carbide is much harder and holds its edge at far higher cutting temperatures, allowing two to four times higher SFM, at the price of brittleness and cost. The same cutter geometry in carbide can cut aluminum at SFM values HSS cannot survive, which is why carbide dominates production machining.",
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "What does SFM stand for?",
        options: [
          "Surface feet per minute",
          "Spindle feed maximum",
          "Speed of feed motion",
          "Standard feed metric",
        ],
        correctIndex: 0,
        explanation:
          "SFM is surface feet per minute — the linear speed of the cutter tooth past the workpiece. The other options are invented.",
      },
      {
        id: "q2",
        prompt: "For a 6 mm end mill at 500 SFM, the spindle speed is approximately:",
        options: ["318 rpm", "95 rpm", "1,592 rpm", "500 rpm"],
        correctIndex: 0,
        explanation:
          "RPM = 500 × 12 / (π × 6) ≈ 318 rpm. 95 rpm is the value for a 12 mm cutter at 300 SFM, 1,592 rpm comes from using the wrong diameter/constant combination, and 500 is the SFM itself, not an RPM.",
      },
      {
        id: "q3",
        prompt: "Feed rate (mm/min) equals:",
        options: [
          "RPM × number of teeth × feed per tooth",
          "SFM × 12 / (π × D)",
          "WOC × DOC × RPM",
          "MRR / spindle speed",
        ],
        correctIndex: 0,
        explanation:
          "FR = RPM × Z × fz. The other expressions describe spindle speed and material removal rate, not feed rate.",
      },
      {
        id: "q4",
        prompt: "Compared with HSS, carbide tooling generally:",
        options: [
          "Allows higher cutting speeds because it withstands higher temperatures",
          "Is cheaper per cutter",
          "Must always run slower",
          "Cannot cut aluminum",
        ],
        correctIndex: 0,
        explanation:
          "Carbide keeps its hardness at far higher temperatures than HSS, which is exactly why it permits higher SFM. It is more expensive, not cheaper.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 6. Intro to FEA / Static Stress (intermediate)
  // ---------------------------------------------------------------------------
  {
    id: "intro-fea-static-stress",
    title: "Intro to FEA / Static Stress",
    description:
      "Learn what finite element analysis computes, how meshes and boundary conditions drive results, and how to hand-check stress and safety factor.",
    minutes: 18,
    level: "intermediate",
    steps: [
      {
        id: "what-is-fea",
        title: "What FEA Does",
        concept:
          "Finite element analysis (FEA) approximates a continuous part as a mesh of small elements and solves the governing equations on each one, assembling them into a global system. The result is an approximate field — displacement, stress, temperature — everywhere in the part. FEA does not replace engineering judgment: a wrong load, boundary condition, or mesh produces a confident-looking wrong answer.",
      },
      {
        id: "mesh-elements",
        title: "Mesh & Elements",
        concept:
          "The mesh divides geometry into elements — tetrahedra, hexahedra, shells, beams — connected at nodes; finer meshes capture sharper stress gradients but cost more compute time. Stress concentrates at corners, holes, and notches, so those regions need local refinement to get trustworthy peak values. A mesh-convergence study, refining until the answer stops changing, is the minimum quality check.",
      },
      {
        id: "boundary-conditions",
        title: "Boundary Conditions & Loads",
        concept:
          "Boundary conditions fix how the part is held — fixed supports, rollers, symmetry planes — and loads apply the forces, pressures, or torques. The model is only as good as these inputs: an unconstrained part is singular and can float away, and a misapplied load gives a precise answer to the wrong question. Real constraints are never infinitely rigid, so stiff-but-flexible supports model reality better than fully fixed ones.",
      },
      {
        id: "stress-f-over-a",
        title: "Stress = F / A",
        concept:
          "For a simple axial load, engineering stress is force divided by the cross-sectional area: σ = F / A. It is the first hand-check to run against any FEA result, because it catches unit errors and wrong loads in seconds. If the FEA stress disagrees with F/A in a uniform section, trust your hand calculation and find the modeling error.",
        example:
          "A 10 kN axial load on a 100 mm² cross-section gives σ = 10,000 N / 100 mm² = 100 N/mm² = 100 MPa.",
      },
      {
        id: "von-mises",
        title: "Von Mises Stress",
        concept:
          "Real parts see combined normal and shear stresses; von Mises combines all of them into one equivalent scalar that can be compared with the material's yield strength. Yielding is predicted when the von Mises stress reaches the yield point — the distortion-energy criterion. Reporting von Mises stress is the default for ductile metals because it directly answers whether the part will yield.",
      },
      {
        id: "safety-factor",
        title: "Safety Factor",
        concept:
          "The safety factor divides the material's allowable (yield) strength by the working stress: SF = yield / σ_working. A safety factor below 1 means predicted yielding; typical design targets are 1.5–2.5 for static ductile parts and higher under fatigue or uncertain loads. Choosing the factor is a business decision about cost, weight, and the consequence of failure, not just a number.",
        verification: {
          prompt:
            "Compute the safety factor for 6061-T6 aluminum (yield 276 MPa) under a working stress of 92 MPa.",
          answer: 3.0,
          tolerance: 0.05,
          unit: "ratio",
          hint: "SF = yield / σ = 276 / 92 = 3.0",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "A 10 kN axial load on a 100 mm² area produces a stress of:",
        options: ["100 MPa", "10 MPa", "1,000 MPa", "0.1 MPa"],
        correctIndex: 0,
        explanation:
          "10 kN = 10,000 N; 10,000 / 100 = 100 N/mm², and 1 N/mm² = 1 MPa, so the stress is 100 MPa.",
      },
      {
        id: "q2",
        prompt:
          "The safety factor of 6061-T6 (yield 276 MPa) at a 92 MPa working stress is:",
        options: ["3.0", "0.33", "184", "2.0"],
        correctIndex: 0,
        explanation:
          "SF = 276 / 92 = 3.0. 0.33 is the inverted ratio, 184 is the difference 276 − 92, and 2.0 does not match 276/92.",
      },
      {
        id: "q3",
        prompt: "What does the von Mises stress represent?",
        options: [
          "A single equivalent stress combining all stress components, compared to yield",
          "The maximum principal stress only",
          "The arithmetic average of all stresses",
          "The shear stress on the 45° plane",
        ],
        correctIndex: 0,
        explanation:
          "Von Mises reduces a multi-axial stress state to one equivalent scalar for yield comparison; the other options describe different quantities.",
      },
      {
        id: "q4",
        prompt:
          "In a uniform section, an FEA result disagrees with a hand calculation (σ = F/A). The most likely cause is:",
        options: [
          "A unit or load-input error in the model",
          "The mesh being too fine",
          "Too many boundary conditions",
          "The material being anisotropic",
        ],
        correctIndex: 0,
        explanation:
          "In a uniform section FEA must reproduce F/A; disagreement almost always means the force, area, or units entered into the model are wrong.",
      },
    ],
  },
  // ---------------------------------------------------------------------------
  // 7. Boolean Operations & Feature History (intermediate)
  // ---------------------------------------------------------------------------
  {
    id: "boolean-operations",
    title: "Boolean Operations & Feature History",
    description:
      "Understand union, subtract, and intersect booleans, how tool bodies work, and how the feature history tree records every operation for replay.",
    minutes: 14,
    level: "intermediate",
    steps: [
      {
        id: "boolean-concept",
        title: "What Is a Boolean Operation?",
        concept:
          "A boolean operation combines two solids — the active body and a tool body — into one using set theory: union adds the tool's volume, subtract removes it, and intersect keeps only the overlap. The result is a single solid that carries the combined topology of both inputs. Booleans are the primary way to add or remove material from an existing body without sketching new profiles.",
      },
      {
        id: "active-vs-tool",
        title: "Active Body vs. Tool Body",
        concept:
          "Every boolean needs two bodies: the active body (the one you're building) and the tool body (the one being combined with it). The active body stays as the result; the tool body is consumed by the operation. In ZylForge, you name the tool feature and the kernel finds it in the model tree. The order matters — union(A,B) and union(B,A) produce the same shape, but subtract(A,B) and subtract(B,A) are very different.",
      },
      {
        id: "union",
        title: "Boolean Union",
        concept:
          "Union merges two overlapping solids into one, filling any shared volume and keeping all exterior faces. Use union when you want to add material — for example, welding a bracket to a plate or adding a boss to a housing. The result's volume is less than the sum of the two inputs' volumes because the overlapping region is counted only once.",
        example:
          "A 100×50×20 mm box (V = 100,000 mm³) unioned with a Ø30×20 mm cylinder (V ≈ 14,137 mm³) placed on top: if the cylinder sits entirely above the box, total V = 114,137 mm³. If it overlaps by 10 mm, the overlap volume (π × 15² × 10 ≈ 7,069 mm³) is subtracted once, giving V ≈ 107,069 mm³.",
        verification: {
          prompt:
            "A box is 100 × 50 × 20 mm (V = 100,000 mm³). A cylinder Ø30 × 20 mm (V ≈ 14,137 mm³) is unioned with it, overlapping by 10 mm (overlap V ≈ 7,069 mm³). Compute the resulting volume.",
          answer: 107068,
          tolerance: 10,
          unit: "mm³",
          hint: "V = 100,000 + 14,137 − 7,069 = 107,068 mm³",
        },
      },
      {
        id: "subtract",
        title: "Boolean Subtract",
        concept:
          "Subtract removes the tool body's volume from the active body, creating holes, pockets, and cutouts. The tool body does not need to penetrate fully — a partial overlap creates a pocket, while a full penetration creates a through-hole. Subtract is the most common boolean for machining features: drilled holes, milled slots, and counterbores are all subtract operations.",
        example:
          "A 100×50×20 mm box with a Ø10 mm through-hole drilled vertically: the hole removes π × 5² × 20 ≈ 1,571 mm³, leaving V ≈ 98,429 mm³.",
        verification: {
          prompt:
            "A 100 × 50 × 20 mm box has a Ø10 mm through-hole. Compute the remaining volume.",
          answer: 98429,
          tolerance: 1,
          unit: "mm³",
          hint: "V = 100,000 − π × 5² × 20 = 100,000 − 1,571 = 98,429 mm³",
        },
      },
      {
        id: "intersect",
        title: "Boolean Intersect",
        concept:
          "Intersect keeps only the volume shared by both bodies, discarding everything outside the overlap. Use intersect when you want to trim one body to another's shape — for example, cutting a dome to fit inside a cylindrical housing. Intersect is the least common boolean but invaluable for complex trimming operations.",
      },
      {
        id: "feature-history",
        title: "Feature History Tree",
        concept:
          "Every modelling operation — primitive creation, extrusion, boolean, fillet, chamfer — is recorded in the feature history tree as a node with its parameters, inputs, and outputs. The tree is the authoritative record of how the part was built, and replaying it from the start regenerates the final geometry. Changing an early parameter and replaying updates the entire downstream model — this is parametric associativity.",
      },
      {
        id: "replay",
        title: "Replay & Regeneration",
        concept:
          "When you modify a feature's parameters, the kernel replays the history from that point forward, re-executing every downstream operation on the updated geometry. This is why the order matters: a fillet applied before a boolean will be re-applied to the new boolean result during replay. ZylForge stores the complete operation sequence in the document so any saved model can be faithfully regenerated.",
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "In a boolean subtract, which body is consumed?",
        options: [
          "The tool body",
          "The active body",
          "Both bodies",
          "Neither body",
        ],
        correctIndex: 0,
        explanation:
          "The tool body is consumed — its volume is removed from the active body, which remains as the result.",
      },
      {
        id: "q2",
        prompt:
          "A 100,000 mm³ box is unioned with a 14,137 mm³ cylinder that overlaps by 7,069 mm³. The result volume is:",
        options: [
          "107,068 mm³",
          "114,137 mm³",
          "100,000 mm³",
          "92,931 mm³",
        ],
        correctIndex: 0,
        explanation:
          "V = 100,000 + 14,137 − 7,069 = 107,068 mm³. The overlap is counted only once.",
      },
      {
        id: "q3",
        prompt: "What does the feature history tree enable?",
        options: [
          "Parametric replay: changing an early parameter regenerates all downstream features",
          "Faster rendering of the 3D model",
          "Smaller file sizes for saved models",
          "Better AI suggestions",
        ],
        correctIndex: 0,
        explanation:
          "The history tree records every operation so that changing a parameter and replaying updates the entire model — this is parametric associativity.",
      },
      {
        id: "q4",
        prompt: "Boolean intersect keeps:",
        options: [
          "Only the volume shared by both bodies",
          "All volume from both bodies",
          "Only the active body's volume",
          "Only the tool body's volume",
        ],
        correctIndex: 0,
        explanation:
          "Intersect discards everything outside the overlap, keeping only the shared volume.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 8. Export & Collaboration (beginner)
  // ---------------------------------------------------------------------------
  {
    id: "export-collaboration",
    title: "Export & Collaboration",
    description:
      "Export geometry as STEP or STL, share models with collaborators, and understand export formats and their limitations.",
    minutes: 10,
    level: "beginner",
    steps: [
      {
        id: "export-formats",
        title: "Export Formats",
        concept:
          "ZylForge exports geometry as STEP (ISO 10303-21) for full BREP solids that other CAD systems can edit, and as STL for mesh-based workflows like 3D printing and visualization. STEP preserves exact geometry, units, and topology; STL approximates surfaces with triangles and loses exact geometry. Choose STEP for engineering exchange and STL for printing or visualization.",
      },
      {
        id: "step-export",
        title: "STEP Export",
        concept:
          "STEP export writes the kernel's BREP solid to a vendor-neutral text file that any STEP-compliant reader can import. The exported file carries the same volume, face count, and edge count as the in-memory model — ZylForge does not approximate or tessellate during STEP export. The file header declares the application protocol (AP214) and unit system.",
      },
      {
        id: "stl-export",
        title: "STL Export",
        concept:
          "STL export tessellates the BREP surfaces into a mesh of triangles — the standard format for 3D printing and rapid prototyping. The tessellation tolerance controls how finely curved surfaces are approximated: finer tolerances produce more triangles and smoother prints but larger files. Flat faces need no triangles; cylindrical and spherical faces need many.",
      },
      {
        id: "sharing-models",
        title: "Sharing Models",
        concept:
          "Share models by exporting STEP files and sending them to collaborators who use any CAD system. The STEP file is self-contained — it carries geometry, units, and topology without referencing external files. For quick visual review, export STL and share with viewers that don't need CAD software. ZylForge's export is deterministic: the same model always produces the same file.",
      },
      {
        id: "export-evidence",
        title: "Export Evidence",
        concept:
          "Every ZylForge export records the source model fingerprint and the export timestamp in the file's metadata. This lets recipients verify that the file came from a specific model version and was not tampered with. Export evidence is part of ZylForge's provenance chain — every output is traceable to its source.",
        verification: {
          prompt:
            "A STEP file is exported from a model with volume 288,000 mm³. The recipient imports it and measures 288,000 mm³. Does the volume match within a tolerance of 1 mm³?",
          answer: 288000,
          tolerance: 1,
          unit: "mm³",
          hint: "The exported STEP preserves exact BREP geometry — the volume should match exactly (within floating-point tolerance of 1 mm³).",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "Which format preserves exact BREP geometry for CAD exchange?",
        options: ["STEP", "STL", "OBJ", "FBX"],
        correctIndex: 0,
        explanation:
          "STEP (ISO 10303-21) preserves exact BREP solids; STL, OBJ, and FBX are mesh-based and lose exact geometry.",
      },
      {
        id: "q2",
        prompt: "What does STL export do to the geometry?",
        options: [
          "Tessellates surfaces into triangles",
          "Preserves exact BREP solids",
          "Converts to a parametric model",
          "Removes all topology",
        ],
        correctIndex: 0,
        explanation:
          "STL approximates surfaces with a mesh of triangles — the standard for 3D printing but not for exact engineering exchange.",
      },
      {
        id: "q3",
        prompt: "Why is STEP preferred over STL for engineering collaboration?",
        options: [
          "STEP preserves exact geometry that other CAD systems can edit",
          "STL files are always smaller",
          "STEP supports 3D printing directly",
          "STL preserves units and topology",
        ],
        correctIndex: 0,
        explanation:
          "STEP carries exact BREP solids with units and topology; STL is a mesh approximation that loses editability.",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 9. AI-Assisted Engineering (beginner)
  // ---------------------------------------------------------------------------
  {
    id: "ai-assisted-engineering",
    title: "AI-Assisted Engineering",
    description:
      "Use the ZylForge AI engineer to describe geometry intents, get tool-call suggestions, and understand the boundary between AI interpretation and authoritative kernel results.",
    minutes: 12,
    level: "beginner",
    steps: [
      {
        id: "ai-role",
        title: "What the AI Engineer Does",
        concept:
          "The ZylForge AI engineer is a Socratic gatekeeper: it helps you turn an engineering goal into a precise, measurable intent by asking clarifying questions and surfacing missing parameters. It can also request real geometry through kernel-executable tools — but the user always approves the tool call before the kernel builds anything. The AI never claims a shape was built; the kernel does that.",
      },
      {
        id: "provider-setup",
        title: "Provider Setup",
        concept:
          "The AI engineer connects to external providers (OpenAI, Anthropic, etc.) through your own API keys, stored locally in the app's credential vault. You configure which provider and model to use in Settings → AI Provider. The app never sends your keys to ZylForge servers — they stay on your machine. If no provider is configured, the AI operates in offline template mode.",
      },
      {
        id: "tool-calls",
        title: "Kernel Tool Calls",
        concept:
          "When you describe a concrete geometry with all numeric parameters, the AI requests a kernel tool call instead of just describing the shape. For example, 'create a 100×50×20mm box' triggers the create_primitive_box tool. You see the tool call in the chat and approve it — only then does the kernel build the real OCCT geometry. One tool call per request, one approval per build.",
      },
      {
        id: "project-context",
        title: "Project Context in AI",
        concept:
          "The AI engineer receives your current project context — available operations, model fingerprint, and constraints — as part of its system prompt. This means it knows what geometry you've already built and can suggest appropriate next steps. The context is refreshed before each message so the AI always sees the current state.",
      },
      {
        id: "ai-boundary",
        title: "AI vs. Kernel Authority",
        concept:
          "The AI interprets your intent and suggests operations, but the kernel is always authoritative. If the AI suggests a 100mm box but the kernel builds a 99.999mm box due to floating-point precision, the kernel's measurement wins. Never trust the AI's numeric claims — always verify against the kernel's measured results. This boundary is fundamental to ZylForge's integrity model.",
      },
      {
        id: "chat-sessions",
        title: "Chat Sessions",
        concept:
          "The AI engineer supports multiple chat sessions: create a new session for each design conversation, switch between sessions, and export or copy any session's messages. Sessions are persisted locally so you can resume a conversation after restarting the app. Each session carries its own message history and project context.",
        verification: {
          prompt:
            "If you send 3 messages in a chat session (1 user + 1 assistant + 1 user), how many messages are in the session?",
          answer: 3,
          tolerance: 0.5,
          unit: "messages",
          hint: "Each message — whether from you or the assistant — counts as one message in the session. 1 + 1 + 1 = 3 messages total.",
        },
      },
    ],
    quiz: [
      {
        id: "q1",
        prompt: "What is the AI engineer's primary role in ZylForge?",
        options: [
          "A Socratic gatekeeper that clarifies intent and suggests tool calls",
          "An autonomous designer that builds geometry without user input",
          "A file manager for STEP and STL files",
          "A rendering engine for 3D visualization",
        ],
        correctIndex: 0,
        explanation:
          "The AI clarifies intent, asks questions, and suggests tool calls — but the user always approves and the kernel is authoritative.",
      },
      {
        id: "q2",
        prompt: "Where are your AI provider API keys stored?",
        options: [
          "Locally on your machine in the credential vault",
          "On ZylForge's cloud servers",
          "In the project file",
          "In the browser's local storage",
        ],
        correctIndex: 0,
        explanation:
          "Keys stay on your machine in the app's credential vault — ZylForge never sends them to external servers.",
      },
      {
        id: "q3",
        prompt: "If the AI says a box is 100mm but the kernel measures 99.999mm, which is correct?",
        options: [
          "The kernel's measurement (99.999mm)",
          "The AI's claim (100mm)",
          "Neither — both are wrong",
          "The average of both",
        ],
        correctIndex: 0,
        explanation:
          "The kernel is always authoritative. The AI interprets intent; the kernel builds and measures real geometry.",
      },
    ],
  },
] as const satisfies readonly LearningModule[];

const moduleByIdMap: ReadonlyMap<string, LearningModule> = new Map(
  LEARNING_MODULES.map((module) => [module.id, module]),
);

export function moduleById(id: string): LearningModule | undefined {
  return moduleByIdMap.get(id);
}

export function checkQuizAnswer(
  moduleId: string,
  questionId: string,
  selectedIndex: number,
): { correct: boolean; correctIndex: number; explanation: string } | null {
  const module = moduleByIdMap.get(moduleId);
  if (!module) {
    return null;
  }
  const question = module.quiz.find((q) => q.id === questionId);
  if (!question) {
    return null;
  }
  return {
    correct: selectedIndex === question.correctIndex,
    correctIndex: question.correctIndex,
    explanation: question.explanation,
  };
}

export function checkVerification(
  moduleId: string,
  stepId: string,
  value: number,
): { correct: boolean; expected: number; tolerance: number; unit: string } | null {
  const module = moduleByIdMap.get(moduleId);
  if (!module) {
    return null;
  }
  const step = module.steps.find((s) => s.id === stepId);
  const verification = step?.verification;
  if (!verification) {
    return null;
  }
  return {
    correct: Math.abs(value - verification.answer) <= verification.tolerance,
    expected: verification.answer,
    tolerance: verification.tolerance,
    unit: verification.unit,
  };
}

/**
 * Verify a kernel-backed task against a REAL measured shape. Pure and
 * deterministic: it compares only the kernel's own measurement to the step's
 * expectation, so a hands-on step can never be marked passed without genuine
 * geometry. `face_count`/`edge_count` are integer-exact (tolerance 0);
 * `volume_mm3`/`area_mm2` accept the step's absolute tolerance.
 */
export function checkKernelTask(
  task: KernelTask,
  shape: MeasuredShape,
): { passed: boolean; metric: KernelMetric; expected: number; actual: number; tolerance: number } {
  const { metric, expected, tolerance } = task.expect;
  const actual =
    metric === "volume_mm3"
      ? shape.volume_mm3
      : metric === "area_mm2"
        ? shape.area_mm2
        : metric === "face_count"
          ? shape.face_count
          : shape.edge_count;
  return {
    passed: Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    metric,
    expected,
    actual,
    tolerance,
  };
}

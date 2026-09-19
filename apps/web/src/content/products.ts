import { section as s, type PageContent } from "./types";
export const productPages: PageContent[] = [
  {
    path: "/products/zylforge-engineering/",
    status: "UNVERIFIED",
    title: "Engineering, from requirement to review.",
    eyebrow: "ZylForge Engineering · In development",
    description:
      "A workbench for connecting design intent, model preparation and the information a workshop needs. Product availability follows verified release evidence.",
    sections: [
      s(
        "Start with the requirement",
        "For engineers, fabricators and hardware teams, the starting point is a clear brief: function, dimensions, material assumptions, operating conditions and decisions that still need review. A model is one part of that record, not proof that a part is safe.",
      ),
      s(
        "Keep the model connected to the job",
        "The repository contains OCCT geometry integration and development work in analysis, manufacturing and reports. Individual operations need version-specific source, test and runtime evidence before being represented as available.",
        [
          "Requirement and assumptions",
          "Model and drawing review",
          "BOM, cut list and material schedule",
          "Fabrication sequence and inspection plan",
        ],
      ),
      s(
        "Formats and local boundaries",
        "Import and export support must be checked against the selected build and file. No universal STEP, STL or IGES round-trip promise is made. Local workflows and optional provider connections have different data boundaries; review the selected configuration before introducing confidential work.",
      ),
      s(
        "Current access and limitations",
        "No public download is offered here. Analysis accuracy, machine-specific output and end-to-end workflow coverage are not established by this website build. Request controlled access and ask for the relevant release evidence.",
      ),
    ],
    form: "access",
  },
  {
    path: "/products/zylcode/",
    status: "PLANNED",
    title: "Understand. Build. Verify.",
    eyebrow: "ZylCode · Planned workflow",
    description:
      "A software-development direction built around understanding the project, inspecting the result and retaining the evidence behind a change.",
    sections: [
      s(
        "A workflow with a reviewable result",
        "Project → Understand → Plan → Build → Run → Inspect → Repair → Verify → Evidence. The intended audience is developers and engineering teams working across unfamiliar code and technical systems. Each stage should produce something another person can inspect.",
      ),
      s(
        "Verification is part of the work",
        "A proposed change needs an explanation of the problem, affected files, checks performed and what remains uncertain. Agent output is a proposal until its behavior is tested. A passing build alone does not establish a complete user journey.",
      ),
      s(
        "Relationship to ZylForge",
        "ZylCode describes the software-development side of the Engineering OS direction. It must not inherit CAD, manufacturing or security capability claims merely because the products share an identity.",
      ),
      s(
        "Release status",
        "Release readiness is not established. Cross-platform CI must pass and be tied to a reviewed release before availability changes. The website audit did not independently verify a current ZylCode CI run or locate a complete product-specific runtime. No release date or download is promised.",
      ),
    ],
    form: "access",
  },
  {
    path: "/products/platform/",
    status: "PLANNED",
    title: "One platform direction, stated honestly.",
    eyebrow: "Platform & MCP · Planned",
    description:
      "A planned direction for connecting ZylForge surfaces to development and engineering tooling. No integration capability is offered or implied on this page.",
    sections: [
      s(
        "What this page is",
        "This page reserves the Platform & MCP direction inside the product map. It intentionally makes no capability claim: no integration, protocol support, or tool connectivity is available to the public from this website build.",
      ),
      s(
        "Why a reserved page",
        "The Engineering OS direction includes connecting surfaces such as Engineering, ZylCode and Learn. Before any of that is described as a capability, it needs a reviewed claim-matrix row and release evidence, following the same rule as every other product page.",
      ),
      s(
        "Relationship to other products",
        "Platform & MCP must not borrow capability claims from ZylForge Engineering, ZylCode or Learn. Each product page carries its own status and evidence boundaries.",
      ),
    ],
  },
  {
    path: "/products/zylforge-learn/",
    status: "PREVIEW",
    title: "Learn the concepts. Know the boundaries.",
    eyebrow: "ZylForge Learn",
    description:
      "Engineering education across mobile experiences, with a clear distinction between learning previews and validated engineering work.",
    sections: [
      s(
        "Learn and Academy",
        "ZylForge Learn is the product learning workspace. ZylForge Academy is the broader education-platform direction. These names describe related experiences; they do not establish hosted courses, institutional accounts or certification availability.",
      ),
      s(
        "Android learning previews",
        "Android source includes bundled learning content, local preferences and educational geometry previews. These visualizations help explain concepts. They are not a replacement for kernel-validated models, engineering analysis or an approved fabrication drawing.",
      ),
      s(
        "iOS is in development",
        "The iOS source uses a native SwiftUI direction. Signed runtime, device acceptance and distribution evidence remain pending in the reviewed readiness record. There is no App Store or TestFlight download offered here.",
      ),
      s(
        "A learning path with context",
        "Begin with a concept, inspect a worked example, try an exercise and explain the result. AI Tutor behavior depends on configuration. Institution administration, payments and cloud synchronization require separate verification before being offered.",
      ),
    ],
    action: "/learn/android/",
  },
  {
    path: "/learn/android/",
    status: "PREVIEW",
    title: "Engineering concepts, in your hands.",
    eyebrow: "Android · Educational preview",
    description:
      "Explore the Android learning direction without confusing a visual demonstration with a verified engineering result.",
    sections: [
      s(
        "What the source contains",
        "The Android application includes lesson assets, local preferences, educational viewport components and service adapters. Bundled content is a basis for offline learning; it is not evidence that every feature works offline.",
      ),
      s(
        "Geometry is educational",
        "The Three.js viewport illustrates geometric ideas. Some operations approximate or stand in for the named construction. Do not use preview output as a manufacturing model, solver result, tolerance assessment or safety decision.",
      ),
      s(
        "AI and accounts",
        "AI Tutor behavior depends on the selected service. Google and GitHub buttons have empty click handlers in the inspected authentication screen, despite adapter methods existing elsewhere. Production purchases, account flows and provider operation have not been verified by this website audit.",
      ),
      s(
        "Distribution and next steps",
        "No install or store badge is presented as available. Before a mobile release, verify the signed build, real-device journey, persistence, offline behavior and external-service scope. Institutions can describe their learning needs through the contact route.",
      ),
    ],
    action: "/contact/",
  },
  {
    path: "/learn/ios/",
    status: "PLANNED",
    title: "A native learning experience, in development.",
    eyebrow: "iOS · In development",
    description:
      "The iOS direction brings engineering learning to Apple devices. Distribution remains pending verified signed-runtime evidence.",
    sections: [
      s(
        "Native foundations",
        "The repository includes SwiftUI education source, adaptive color definitions and Dynamic Type-oriented typography. These are implementation foundations, not evidence of a completed or distributed application.",
      ),
      s(
        "The acceptance path",
        "A release needs a reproducible signed build, simulator and physical-device checks, accessibility review, persistence checks and an approved distribution record. Screenshots must come from that real runtime with version and capture context.",
      ),
      s(
        "What is not being offered",
        "There is no App Store download, TestFlight invitation, subscription or release-date commitment. Hosted accounts, cloud synchronization and institutional administration require their own implementation and evidence.",
      ),
      s(
        "Keep learning context intact",
        "As with Android, examples should explain assumptions and distinguish educational geometry from engineering-grade computation. Follow release status for evidence-backed availability changes.",
      ),
    ],
    action: "/releases/",
  },
  {
    path: "/services/",
    status: "UNVERIFIED",
    title: "A clearer brief. A more useful job pack.",
    eyebrow: "Human-delivered services",
    description:
      "Describe the work you need prepared. Discuss scope, inputs, deliverables and acceptance before any service commitment.",
    sections: [
      s(
        "A service with an agreed scope",
        "The primary proposed offer is the ZylForge 48-Hour Fabrication Job Pack. The name does not create an unconditional delivery guarantee. Turnaround, capacity and the start of any delivery period must be confirmed with the accepted scope.",
      ),
      s(
        "Possible deliverables",
        "A pack can bring requirements, schedules and workshop instructions together. Which sections are appropriate depends on your project and the available information.",
        [
          "Requirements review and assumptions",
          "BOM, cut list and material schedule",
          "Fabrication sequence and costing worksheet",
          "Inspection notes and revision record",
        ],
      ),
      s(
        "Before work begins",
        "Provide the purpose, available dimensions or drawings, intended material, quantity and target date. Do not include credentials or confidential files in an initial message. Scope review should identify missing inputs and who approves the final engineering decisions.",
      ),
      s(
        "Commercial boundaries",
        "No prices or payment processing are active on this website. Currency preferences may be stated in NGN, USD, GBP or EUR; a preference is not an exchange-rate or price quote.",
      ),
    ],
    action: "/request-quote/",
  },
  {
    path: "/services/fabrication-job-pack/",
    title: "The ZylForge 48-Hour Fabrication Job Pack.",
    eyebrow: "Scope first · Human review",
    description:
      "Turn an initial fabrication brief into an agreed set of project documents. Deliverables and turnaround are subject to review and acceptance.",
    sections: [
      s(
        "What a useful pack contains",
        "Requirements, assumptions, drawings where agreed, a bill of materials, cut list, material schedule, fabrication sequence and costing worksheet can form a client-ready record. Missing engineering inputs must remain explicit.",
      ),
      s(
        "How the request progresses",
        "Submit an initial brief, clarify source information, agree deliverables and timing, then review the resulting pack. The 48-hour period is not automatic on form submission; its start and exclusions need explicit agreement.",
      ),
      s(
        "Your review responsibilities",
        "Confirm units, dimensions, material selection, quantities and intended use. Identify the person authorized to accept the work. Safety-critical assumptions, welding requirements and inspection criteria need appropriate engineering review before fabrication.",
      ),
      s(
        "Example structure, not engineering evidence",
        "The sample outline demonstrates organization only. It contains no validated quantities, costing or certified results. A document pack does not itself authorize machine operation or establish manufacturing readiness.",
      ),
    ],
    action: "/request-quote/",
  },
  {
    path: "/services/bom-cut-list/",
    title: "Know what to order. Know what to cut.",
    eyebrow: "BOM & cut-list request",
    description:
      "Bring part quantities, stock assumptions and workshop notes into one reviewable schedule, subject to project scope and source-data checks.",
    sections: [
      s(
        "Inputs that matter",
        "Provide a drawing or dimensioned brief, unit system, material specification, quantities and available stock sizes. State kerf and finishing allowances where known. Unspecified values must remain questions, not guessed production dimensions.",
      ),
      s(
        "Outputs to agree",
        "A bill of materials identifies required parts; a cut list describes the agreed stock breakdown. A costing worksheet records estimate inputs and assumptions. None is a procurement authorization without review.",
      ),
      s(
        "Review and revision",
        "Confirm the latest drawing revision before ordering or cutting. Check totals against the brief and record waste assumptions. Optimization, tolerance accuracy and suitability for a process need a defined acceptance basis.",
      ),
      s(
        "Request a quote",
        "Scope and turnaround depend on the number of parts and completeness of information. No standard price, guaranteed yield improvement or automated nesting capability is asserted.",
      ),
    ],
    action: "/request-quote/",
  },
];

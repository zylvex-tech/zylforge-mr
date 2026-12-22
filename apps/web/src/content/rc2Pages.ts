// Generated from the owner-reviewed RC2 page matrix. New routes are honest content scaffolds.
import type { PageContent } from "./types";
export const rc2Pages: PageContent[] = [
  {
    path: "/products/",
    title: "Four connected directions, each with its own evidence.",
    eyebrow: "Shared website · Local review",
    description:
      "Explore the ZylForge family: Explore Engineering, ZylCode and Learn as distinct products, with Services as the human-delivered route for preparing a fabrication brief.",
    status: "UNVERIFIED",
    action: "/products/compare/",
    sections: [
      {
        heading: "What this route is for",
        body: "Explore the ZylForge family: Explore Engineering, ZylCode and Learn as distinct products, with Services as the human-delivered route for preparing a fabrication brief.",
        items: [
          "ZylForge Engineering — desktop design and review",
          "ZylCode — project-to-evidence software workflow",
          "ZylForge Learn — educational Android and iOS directions",
          "ZylForge Services — fabrication documentation enquiries",
        ],
      },
      {
        heading: "Choose a direction",
        body: "Engineering is under development. ZylCode is planned. Learn is an educational preview. Services begin with a reviewed scope, not an instant transaction.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Product family directory",
      },
    ],
  },
  {
    path: "/learn/",
    title: "Learn engineering from first principles.",
    eyebrow: "Learn · Local review",
    description:
      "Engineering starts with understanding: Build understanding through original worked examples, practice and clear checks. Educational models do not approve a part for manufacture.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "What this route is for",
        body: "Engineering starts with understanding: Build understanding through original worked examples, practice and clear checks. Educational models do not approve a part for manufacture.",
        items: [
          "Start with a complete worked example",
          "Explore learning paths and course status",
          "Check Android and iOS status",
          "Ask about education access",
        ],
      },
      {
        heading: "Learning directions",
        body: "Android educational preview source exists. iOS distribution is not established. Institution pilots require separate review.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Learning hub",
      },
    ],
  },
  {
    path: "/resources/",
    title: "Published learning resources.",
    eyebrow: "Learning library",
    description:
      "Browse the current collection of lessons, worksheets and guides for measurement, fabrication planning and engineering workflow.",
    sections: [
      {
        heading: "What this route is for",
        body: "Browse the current collection of lessons, worksheets and guides for measurement, fabrication planning and engineering workflow.",
        items: [
          "Documentation",
          "Gallery and videos",
          "Evidence and releases",
          "Support and FAQs",
        ],
      },
      {
        heading: "Resources in context",
        body: "A route or document title does not establish a supported API or product release. Consult the version and status on each source.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Documentation, media, evidence and support directory",
      },
    ],
  },
  {
    path: "/search/",
    title: "Find the right page, then check its status.",
    eyebrow: "Shared website · Local review",
    description:
      "Search: Search the published page titles and descriptions locally; results link to the original source page.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Search: Search the published page titles and descriptions locally; results link to the original source page.",
        items: [
          "Search by product, topic or audience",
          "Open a result to read its current status",
          "Use contact for unanswered questions",
        ],
      },
      {
        heading: "Search scope",
        body: "This is a site-content search. It does not search private projects or attest to the accuracy of product claims.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Site-wide accessible search",
      },
    ],
  },
  {
    path: "/products/zylforge-engineering/cad/",
    title: "CAD and geometry: what a model has to answer for.",
    eyebrow: "Engineering · Geometry and modelling",
    description:
      "The geometry questions a model must resolve, the operations and file formats a release has to state before you rely on them, and the precision and failure limits a reviewer should check.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "A shape is not yet an answer",
        body: "Geometry work exists to settle specific questions: which faces mate, which dimensions are critical, how much tolerance the process can hold, what material and finish are assumed, and how many are needed. A model that looks correct can still leave every one of those undecided. The useful question is not whether a shape was produced, but which decisions it closes and which it leaves open.",
      },
      {
        heading: "Operations a release has to state before you depend on them",
        body: "Common parametric operations include profile sketches, extrude, revolve, boolean union, subtract and intersect, fillet, chamfer, loft between sections, sweep along a path, and patterns. For any of these to be usable in real work, a release must say three things: that the operation is supported, what inputs it requires, and how it fails when the input is unsuitable. This page does not list which operations are available in any build — that comes from the release record, not from a website.",
        items: [
          "Supported operation, and the build it applies to",
          "Required inputs and any missing-field limitation",
          "Behaviour on invalid or degenerate input",
          "What the operation does not guarantee",
        ],
      },
      {
        heading: "File formats are version-specific, not universal",
        body: "Interchange formats such as STEP, IGES and STL carry different geometry representations and lose different things. Import and export coverage varies by release and by the shape being exchanged. A file that opens does not prove the geometry survived intact, and a round trip is not guaranteed to be lossless. Test your exact file, at your exact version, before committing a workflow to it.",
      },
      {
        heading: "Precision and failure limits",
        body: "Kernel operations run against a tolerance. Self-intersecting profiles, zero-thickness walls, tangent faces and near-degenerate edges are the usual sources of failure or of a result that is topologically valid but physically unusable. A completed operation is evidence that the kernel did not error — it is not evidence that the part is manufacturable or fit for purpose.",
      },
      {
        heading: "How to check a geometry claim",
        body: "A defensible geometry claim names the build and platform, states a known input, shows the resulting output, and records what happened in the failure cases too. Reproducing it independently on the same version is the test. Anything weaker — a screenshot, a marketing figure, a model that was described rather than exercised — does not establish that the operation works.",
      },
      {
        heading: "What this page does not establish",
        body: "No operation is certified as available, no file format is certified as compatible, no precision or accuracy is guaranteed, and no manufacturing readiness is implied. This page describes the scope a release must cover and the limits a reviewer should test. Ask for the release record for the exact build you intend to use.",
      },
    ],
  },
  {
    path: "/products/zylforge-engineering/fea/",
    title: "Analysis: the assumptions decide the answer.",
    eyebrow: "Engineering · Analysis",
    description:
      "What an analysis setup has to declare, how mesh and convergence affect trust in a result, what a benchmark can and cannot prove, and the limits of using a solver result responsibly.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "A colour plot is not a result",
        body: "Analysis answers a question about a specific physical situation. Change the load direction, the restraint, the material model or the contact assumption, and the numbers move — often by more than the margin being designed against. A stress picture without its assumptions is a picture. The assumptions are the analysis.",
      },
      {
        heading: "What a setup has to declare",
        body: "Before any solver output means anything, the setup must state the load cases and magnitudes, where they act, and in what direction; the restraints and what they physically represent; the material data with its source and its limits; and the idealisations made — symmetry, rigid bodies, thin-wall assumptions, ignored features.",
        items: [
          "Load case, magnitude, direction and application region",
          "Restraints, and the physical support they stand for",
          "Material model, property source and valid range",
          "Idealisations applied, and what each one excludes",
          "Units, stated explicitly and consistently",
        ],
      },
      {
        heading: "Mesh, convergence and why they matter",
        body: "A finite element result depends on the discretisation. A coarse mesh can understate a peak stress; a distorted element can produce a number that is numerically stable and physically meaningless. The defensible practice is to refine the mesh in the region of interest and show that the quantity being read has stopped changing materially. A single mesh with no convergence check is an unverified number.",
      },
      {
        heading: "What a benchmark proves, and what it does not",
        body: "A benchmark compares a solver against a case with a known analytical or measured answer. It is meaningful when the case, the boundary conditions, the material data and the comparison quantity are all stated, and when the result is reproducible on a named build. A benchmark establishes behaviour on that case. It does not transfer to a different geometry, load path or material, and it does not establish general accuracy.",
      },
      {
        heading: "Interpreting a result responsibly",
        body: "Linear-elastic analysis describes a linear-elastic idealisation. It does not describe yielding, buckling, fatigue, creep, contact nonlinearity or residual stress unless those effects are explicitly modelled and verified. A converged solution to the wrong idealisation is still wrong. Interpretation belongs to a qualified engineer who can state what the model does not represent, and who owns the decision that follows.",
      },
      {
        heading: "What this page does not establish",
        body: "No solver accuracy, benchmark agreement, certification, safety factor or fitness-for-service is claimed here. Analysis capability and its validated scope remain under review. A website cannot carry an accuracy figure: that requires a reproducible benchmark on a named build, with its environment and its limitations recorded.",
      },
    ],
  },
  {
    path: "/products/zylforge-engineering/cam/",
    title: "Manufacturing preparation: the machine is part of the model.",
    eyebrow: "Engineering · Manufacturing preparation",
    description:
      "What stock and setup decisions precede a toolpath, where the post-processing boundary sits, why the target machine must be reviewed before cutting, and who carries the safety responsibility.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "Preparation begins before the toolpath",
        body: "Manufacturing preparation starts with decisions that no toolpath can make on your behalf: what stock size and condition the part comes from, how it will be held, which faces are datums, what the first operation establishes, and how the part is re-fixtured for the second. Getting these wrong produces a program that runs cleanly and a part that is out of tolerance.",
        items: [
          "Stock form, size and allowance for each machined face",
          "Workholding and the datums each setup establishes",
          "Operation sequence and how the part is re-referenced",
          "Tooling available on the actual machine",
          "Inspection points and who performs them",
        ],
      },
      {
        heading: "Toolpath is not machine code",
        body: "A toolpath describes cutter motion in the model's terms. A machine runs its own dialect. The step between them — post-processing — encodes the machine's kinematics, its controller, its work offsets, its tool-change behaviour and its safe-retract conventions. A post written for one controller is not valid for another. Treat the post as a configuration that must match a specific machine, not as a generic exporter.",
      },
      {
        heading: "The target machine has to be reviewed, not assumed",
        body: "Before a program is trusted on a machine, someone has to confirm the machine's travel limits against the part, its spindle and feed capabilities against the material and tooling, its tool-change clearances, and its controller behaviour. Where a simulator is used, the simulation is only as good as the machine model behind it, and a clean simulation is not proof of a correct part.",
      },
      {
        heading: "Safety is a human responsibility",
        body: "A cutting program moves a heavy machine at speed near a person. Verification reduces risk; it does not remove it. First-run proving — single-block execution, reduced feed and rapid overrides, dry runs with the tool clear, and an operator ready at the stop — is a human procedure, not a software feature. Responsibility for a safe run sits with the operator and the workshop, never with the software that generated the file.",
      },
      {
        heading: "How to verify a manufacturing claim",
        body: "A defensible claim names the machine, its controller, the post version, the material and the tooling; states the part that was actually cut; and records the measured result against the drawing, including where it did not conform. Cutting an unverified program in production, on an unproven post, is not a test — it is an incident waiting to happen.",
      },
      {
        heading: "What this page does not establish",
        body: "No toolpath strategy, post-processor, controller compatibility, collision guarantee, machine readiness or shop-floor outcome is claimed. Manufacturing output requires a documented review of the target machine and process. Ask for that record, for your machine, before you cut metal.",
      },
    ],
  },
  {
    path: "/products/zylforge-engineering/drawings/",
    title: "Drawings and schedules: a handoff is a controlled document.",
    eyebrow: "Engineering · Drawings and documents",
    description:
      "Why revision control is the point of a drawing, what a dimensioned view has to carry, how a BOM and cut list relate to the model, and what a reviewer must check before accepting a handoff.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "The revision is the document",
        body: "A drawing without a revision is not a controlled document; it is a picture of a part at an unknown moment. Fabrication depends on everyone working from the same revision, and on a change being traceable from the drawing to the model and back. If two people can hold different files and both believe they are current, the document has failed regardless of how well it is dimensioned.",
        items: [
          "Revision identifier, and the change it records",
          "Who released it, and when",
          "Which model revision it corresponds to",
          "What changed since the previous revision",
        ],
      },
      {
        heading: "What a dimensioned view has to carry",
        body: "A drawing communicates intent through dimensions, tolerances, datums and notes. Critical dimensions need explicit tolerances rather than a blanket title-block default. Datums must match how the part is actually held and measured. Surface finish, material condition, edge treatment and any process requirement belong on the drawing, because a fabricator cannot infer them from geometry.",
      },
      {
        heading: "BOM and cut list are different documents",
        body: "A bill of materials lists what the assembly contains — part numbers, descriptions, materials, quantities. A cut list tells a fabricator what to cut from what stock, including allowance for the process. They serve different readers and they fail in different ways: a BOM error produces a wrong assembly, a cut-list error produces scrap. Both must trace back to the same controlled revision.",
      },
      {
        heading: "Export scope is part-specific",
        body: "Exported drawings, reports and schedules inherit the limitations of their source geometry and of the export format. Dimensions may be recomputed rather than carried, annotations may not survive, and a PDF is a snapshot with no link back to the model. Decide what the recipient needs to do with the file, then verify that the exported version still supports it.",
      },
      {
        heading: "The reviewer's checklist",
        body: "Before a handoff is accepted, a reviewer should confirm the revision is current and identified, that critical dimensions and tolerances are explicit, that the material and finish are stated, that quantities match the requirement, that assumptions and unresolved questions are visible, and that the recipient knows which inspection points are theirs. Anything unresolved should appear on the document, not in someone's memory.",
      },
      {
        heading: "What this page does not establish",
        body: "No drawing, report, BOM or cut list produced by this software is represented here, and no export format is certified. A generated document is not a reviewed one, and a reviewed one is not an approved one. Approval is a human act by a named person, and no document on this site has been approved.",
      },
    ],
  },
  {
    path: "/products/zylforge-engineering/ai/",
    title: "ZylMind: a proposal is not an approval.",
    eyebrow: "Engineering · ZylMind",
    description:
      "The intended role of ZylMind in engineering work, where a local workflow and a connected provider differ, why proposed output and validated output must be kept apart, and who approves what.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What ZylMind is intended to do",
        body: "ZylMind is the assistant direction within ZylForge Engineering: a way to help capture requirements, suggest a modelling approach, explain an unfamiliar operation, draft documentation and organise work. It is aimed at reducing the friction around engineering decisions, not at making them. The intended value is in helping an engineer move faster through the parts of the job that are not the judgement.",
      },
      {
        heading: "Proposed output and validated output are different things",
        body: "Anything the assistant produces is a proposal. It has not been checked against the laws of the specific problem, the material data, the manufacturing process or the drawing standard in use. Validated output is what has been verified by the deterministic kernel and reviewed by a human. Confusing the two is the single most dangerous failure mode in an AI-assisted engineering tool, and it is why the distinction is stated everywhere rather than once.",
        items: [
          "Proposed: generated, unreviewed, carries no authority",
          "Checked: passed the deterministic kernel or a stated rule",
          "Reviewed: examined by a named person against stated criteria",
          "Approved: a human decision that carries responsibility",
        ],
      },
      {
        heading: "Local and connected work have different boundaries",
        body: "A local workflow and a provider-backed workflow are not the same thing with different speeds; they have different data boundaries. When a provider is configured, material may leave the machine. Which provider, what is sent, what is retained and under whose terms are configuration decisions that must be made deliberately and stated plainly. Universal offline behaviour, zero telemetry and never-leaves-the-device are assertions this site does not make, because no egress audit supports them.",
      },
      {
        heading: "Permissions and what the assistant cannot do",
        body: "An assistant that can act can act wrongly. The intended boundary is that ZylMind may propose and organise, and may not approve a design, sign a release, override a constraint verdict or execute an irreversible operation. Those are human acts, bound to a named identity and recorded. A permission model that exists only in documentation is not a control — it has to be enforced by the system that performs the action.",
      },
      {
        heading: "Privacy, and the honest version of it",
        body: "Engineering files are often commercially sensitive. Before connecting any provider, a user needs to know what leaves the machine, where it goes, how long it is kept, who can access it and how to delete it. That information has to come from the actual configuration in use, not from a general statement about privacy. Until a reviewed provider configuration exists for a given deployment, the honest position is that the boundary is not yet established.",
      },
      {
        heading: "What this page does not establish",
        body: "No model, provider, accuracy, offline scope or privacy guarantee is claimed. Approval must be assessed for each workflow, and a visual status indicator does not approve a design. Cryptographic integrity is a separate concern from engineering validation: a signature can show that a record is unchanged and attributable without saying anything about whether the design is sound.",
      },
    ],
  },
  {
    path: "/products/zylcode/workflow/",
    title: "Workflow in the project-to-evidence workflow.",
    eyebrow: "ZylCode · Local review",
    description:
      "Workflow: Understand → Plan → Build → Run → Inspect → Repair → Verify → Evidence The intended sequence is understand, plan, build, run, inspect, repair, verify and retain evidence.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Workflow: Understand → Plan → Build → Run → Inspect → Repair → Verify → Evidence The intended sequence is understand, plan, build, run, inspect, repair, verify and retain evidence.",
        items: [
          "Scope the workflow task",
          "Inspect source and proposed changes",
          "Run a relevant check",
          "Retain reviewable evidence",
        ],
      },
      {
        heading: "Release boundary",
        body: "This page describes a planned software workflow. A verified downloadable product or autonomous correctness guarantee is not established.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Understand → Plan → Build → Run → Inspect → Repair → Verify → Evidence",
      },
    ],
  },
  {
    path: "/products/zylcode/repository-intelligence/",
    title: "Repository intelligence in the project-to-evidence workflow.",
    eyebrow: "ZylCode · Local review",
    description:
      "Repository intelligence: Current and planned repository understanding capabilities The intended sequence is understand, plan, build, run, inspect, repair, verify and retain evidence.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Repository intelligence: Current and planned repository understanding capabilities The intended sequence is understand, plan, build, run, inspect, repair, verify and retain evidence.",
        items: [
          "Scope the repository intelligence task",
          "Inspect source and proposed changes",
          "Run a relevant check",
          "Retain reviewable evidence",
        ],
      },
      {
        heading: "Release boundary",
        body: "This page describes a planned software workflow. A verified downloadable product or autonomous correctness guarantee is not established.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Current and planned repository understanding capabilities",
      },
    ],
  },
  {
    path: "/products/zylcode/agents/",
    title: "Agents in the project-to-evidence workflow.",
    eyebrow: "ZylCode · Local review",
    description:
      "Agents: Agent boundaries, tools, approvals and evidence ledger The intended sequence is understand, plan, build, run, inspect, repair, verify and retain evidence.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Agents: Agent boundaries, tools, approvals and evidence ledger The intended sequence is understand, plan, build, run, inspect, repair, verify and retain evidence.",
        items: [
          "Scope the agents task",
          "Inspect source and proposed changes",
          "Run a relevant check",
          "Retain reviewable evidence",
        ],
      },
      {
        heading: "Release boundary",
        body: "This page describes a planned software workflow. A verified downloadable product or autonomous correctness guarantee is not established.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Agent boundaries, tools, approvals and evidence ledger",
      },
    ],
  },
  {
    path: "/products/compare/",
    title: "Compare the four directions.",
    eyebrow: "Shared website · Local review",
    description:
      "Choose the right starting point: Choose by the task you need to complete, the current maturity of the route and the evidence available.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Choose the right starting point: Choose by the task you need to complete, the current maturity of the route and the evidence available.",
        items: [
          "Engineering — design and review",
          "ZylCode — software project workflow",
          "Learn — educational preview",
          "Services — scoped documentation work",
        ],
      },
      {
        heading: "What differs",
        body: "Engineering, ZylCode and Learn are product directions. Services is a human-delivered scope request. None implies the other is available.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Product and service comparison",
      },
    ],
  },
  {
    path: "/pricing/",
    title: "Scope and commercial terms are agreed directly.",
    eyebrow: "Shared website · Local review",
    description:
      "Scope first. Quote next.: There are no published software prices, checkout or automatic service rates on this site.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Scope first. Quote next.: There are no published software prices, checkout or automatic service rates on this site.",
        items: [
          "No invented plan prices",
          "Timing is agreed after scope review",
          "Request a scoped quotation",
        ],
      },
      {
        heading: "Before a quote",
        body: "State deliverables, quantity, timing, location and review responsibilities. A quote follows human scope review.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Available service prices/quotations and future software plans without invented prices",
      },
    ],
  },
  {
    path: "/solutions/workshops/",
    title: "Workflows for workshops.",
    eyebrow: "Shared website · Local review",
    description:
      "Workshops: For workshops: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Workshops: For workshops: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
        items: [
          "Clarify the workshops task",
          "Identify source drawings or project context",
          "Review product or service status",
          "Agree evidence and acceptance",
        ],
      },
      {
        heading: "From problem to next step",
        body: "A suitable solution depends on actual product version, context and human review; no customer outcome is inferred from this audience page.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/solutions/engineers/",
    title: "Workflows for engineers.",
    eyebrow: "Shared website · Local review",
    description:
      "Engineers: For engineers: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Engineers: For engineers: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
        items: [
          "Clarify the engineers task",
          "Identify source drawings or project context",
          "Review product or service status",
          "Agree evidence and acceptance",
        ],
      },
      {
        heading: "From problem to next step",
        body: "A suitable solution depends on actual product version, context and human review; no customer outcome is inferred from this audience page.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/solutions/manufacturers/",
    title: "Workflows for manufacturers.",
    eyebrow: "Shared website · Local review",
    description:
      "Manufacturers: For manufacturers: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Manufacturers: For manufacturers: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
        items: [
          "Clarify the manufacturers task",
          "Identify source drawings or project context",
          "Review product or service status",
          "Agree evidence and acceptance",
        ],
      },
      {
        heading: "From problem to next step",
        body: "A suitable solution depends on actual product version, context and human review; no customer outcome is inferred from this audience page.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/solutions/software-teams/",
    title: "Workflows for software teams.",
    eyebrow: "Shared website · Local review",
    description:
      "Software teams: For software teams: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Software teams: For software teams: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
        items: [
          "Clarify the software teams task",
          "Identify source drawings or project context",
          "Review product or service status",
          "Agree evidence and acceptance",
        ],
      },
      {
        heading: "From problem to next step",
        body: "A suitable solution depends on actual product version, context and human review; no customer outcome is inferred from this audience page.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/solutions/universities/",
    title: "Workflows for universities.",
    eyebrow: "Shared website · Local review",
    description:
      "Universities: For universities: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Universities: For universities: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
        items: [
          "Clarify the universities task",
          "Identify source drawings or project context",
          "Review product or service status",
          "Agree evidence and acceptance",
        ],
      },
      {
        heading: "From problem to next step",
        body: "A suitable solution depends on actual product version, context and human review; no customer outcome is inferred from this audience page.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/solutions/students/",
    title: "Workflows for students.",
    eyebrow: "Shared website · Local review",
    description:
      "Students: For students: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Students: For students: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
        items: [
          "Clarify the students task",
          "Identify source drawings or project context",
          "Review product or service status",
          "Agree evidence and acceptance",
        ],
      },
      {
        heading: "From problem to next step",
        body: "A suitable solution depends on actual product version, context and human review; no customer outcome is inferred from this audience page.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/solutions/government-programmes/",
    title: "Workflows for government programmes.",
    eyebrow: "Shared website · Local review",
    description:
      "Government programmes: For government programmes: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Government programmes: For government programmes: Find relevant public information and a clear next action Start with the inputs your team has, the decisions still open and a scope appropriate to the selected product or service.",
        items: [
          "Clarify the government programmes task",
          "Identify source drawings or project context",
          "Review product or service status",
          "Agree evidence and acceptance",
        ],
      },
      {
        heading: "From problem to next step",
        body: "A suitable solution depends on actual product version, context and human review; no customer outcome is inferred from this audience page.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/services/fabrication-planning/",
    title: "Fabrication planning starts with agreed inputs.",
    eyebrow: "Services · Local review",
    description:
      "Fabrication planning: Sequence, materials, inspection and production planning The service depends on drawings, units, materials, quantities and a review of what can responsibly be delivered.",
    status: "UNVERIFIED",
    action: "/request-quote/",
    sections: [
      {
        heading: "What this route is for",
        body: "Fabrication planning: Sequence, materials, inspection and production planning The service depends on drawings, units, materials, quantities and a review of what can responsibly be delivered.",
        items: [
          "Provide a fabrication planning brief",
          "List missing dimensions and assumptions",
          "Agree deliverables and review owner",
          "Request a human quotation",
        ],
      },
      {
        heading: "Commercial boundary",
        body: "No price, accepted order, delivery deadline or payment is established by viewing this page. Confirm scope and terms with a human.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Sequence, materials, inspection and production planning",
      },
    ],
  },
  {
    path: "/services/engineering-documentation/",
    title: "Engineering documentation starts with agreed inputs.",
    eyebrow: "Services · Local review",
    description:
      "Engineering documentation: Drawings, reports and controlled documentation The service depends on drawings, units, materials, quantities and a review of what can responsibly be delivered.",
    status: "UNVERIFIED",
    action: "/request-quote/",
    sections: [
      {
        heading: "What this route is for",
        body: "Engineering documentation: Drawings, reports and controlled documentation The service depends on drawings, units, materials, quantities and a review of what can responsibly be delivered.",
        items: [
          "Provide a engineering documentation brief",
          "List missing dimensions and assumptions",
          "Agree deliverables and review owner",
          "Request a human quotation",
        ],
      },
      {
        heading: "Commercial boundary",
        body: "No price, accepted order, delivery deadline or payment is established by viewing this page. Confirm scope and terms with a human.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Drawings, reports and controlled documentation",
      },
    ],
  },
  {
    path: "/services/how-it-works/",
    title: "A practical service begins with a clear brief.",
    eyebrow: "Services · Local review",
    description:
      "How it works: Prepare an enquiry; review inputs and scope with a human; agree quote, payment method and acceptance; then deliver and review the work.",
    status: "UNVERIFIED",
    action: "/request-quote/",
    sections: [
      {
        heading: "What this route is for",
        body: "How it works: Prepare an enquiry; review inputs and scope with a human; agree quote, payment method and acceptance; then deliver and review the work.",
        items: [
          "1. Describe the part or job",
          "2. Confirm drawings and assumptions",
          "3. Agree scope and terms",
          "4. Review revisions and deliverables",
        ],
      },
      {
        heading: "A proposed sequence",
        body: "No payment or job intake backend is active here. A local draft or email launch is not an accepted order.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Enquiry → review → quote → payment → work → client review → delivery",
      },
    ],
  },
  {
    path: "/services/sample-deliverables/",
    title: "See the structure before the numbers.",
    eyebrow: "Services · Local review",
    description:
      "Sample deliverables: Sample document types illustrate how a fabrication job pack may be organised.",
    status: "UNVERIFIED",
    action: "/request-quote/",
    sections: [
      {
        heading: "What this route is for",
        body: "Sample deliverables: Sample document types illustrate how a fabrication job pack may be organised.",
        items: [
          "Requirements and assumptions",
          "BOM and cut-list schedule",
          "Fabrication sequence",
          "Revision and inspection notes",
        ],
      },
      {
        heading: "Example structure",
        body: "No redacted approved customer example is published yet. The examples here are structural descriptions, without fabricated quantities or certification.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Redacted, approved examples labelled by status",
      },
    ],
  },
  {
    path: "/request-job-pack/",
    title: "Turn a rough brief into a reviewable request.",
    eyebrow: "Services · Local review",
    description:
      "Shape your fabrication brief: List the inputs and desired outputs for a fabrication job pack. The form prepares a draft for your review.",
    status: "UNVERIFIED",
    action: "/request-quote/",
    sections: [
      {
        heading: "What this route is for",
        body: "Shape your fabrication brief: List the inputs and desired outputs for a fabrication job pack. The form prepares a draft for your review.",
        items: [
          "Requirements",
          "Drawings and revision",
          "Material and quantities",
          "Inspection expectations",
        ],
      },
      {
        heading: "What to prepare",
        body: "Give units, drawings or dimensions, material, quantities, process and required date. Do not send confidential files through this preview.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Guided Job Pack configurator",
      },
    ],
    form: "quote",
  },
  {
    path: "/learn/paths/",
    title: "Build a habit of checking.",
    eyebrow: "Learn · Local review",
    description:
      "Paths: Explore eight original learning tracks. Foundations has three complete worked web lessons; the other tracks are coming online.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "What this route is for",
        body: "Paths: Explore eight original learning tracks. Foundations has three complete worked web lessons; the other tracks are coming online.",
        items: [
          "Read the units and estimation lesson",
          "Work through coordinates and edge distance",
          "Compare mass and weight",
          "Return as reviewed lessons are published",
        ],
      },
      {
        heading: "Current publication",
        body: "A path grows when its lessons include worked examples, reasoning, checks and reviewed sources. A topic name is not a finished learning module.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Learning-path directory",
      },
    ],
  },
  {
    path: "/learn/courses/",
    title: "Learning paths and published resources.",
    eyebrow: "Learn · Web library",
    description:
      "Start with four worked foundation lessons, then follow published guides for fabrication preparation, engineering reasoning and review. No credential, completion record or certificate is offered.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "What this route is for",
        body: "Courses: No complete course, progress record, assessment or certificate is offered in this local website preview.",
        items: [
          "Use the first foundations lesson",
          "Explore the Learn hub",
          "Check future course status",
        ],
      },
      {
        heading: "Current publication",
        body: "A course needs a coherent lesson sequence, checked examples, exercises and review before it can be described as available.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Course directory",
      },
    ],
  },
  {
    path: "/learn/tools/",
    title: "Learning tools need a verified context.",
    eyebrow: "Learn · Local review",
    description:
      "Tools: Educational web lessons are available independently of app installation; Android and iOS have separate development and distribution boundaries.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "What this route is for",
        body: "Tools: Educational web lessons are available independently of app installation; Android and iOS have separate development and distribution boundaries.",
        items: [
          "Work through a web lesson",
          "Read Android status",
          "Read iOS status",
        ],
      },
      {
        heading: "Current publication",
        body: "No complete interactive web tool library is offered yet. Illustrations and mobile preview geometry are not engineering validation.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Educational calculators, materials and engineering tools",
      },
    ],
  },
  {
    path: "/learn/ai-tutor/",
    title: "The AI Tutor guide is coming online.",
    eyebrow: "Learn · Local review",
    description:
      "Ai tutor: No verified public tutor session or source-grounded answer service is offered from this website.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "What this route is for",
        body: "Ai tutor: No verified public tutor session or source-grounded answer service is offered from this website.",
        items: [
          "Use the independent web lesson",
          "Read product status",
          "Ask an education question",
        ],
      },
      {
        heading: "Current publication",
        body: "A useful tutor guide requires reviewed provider behavior, privacy boundaries, failure handling, citations and worked learning examples.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Tutor scope, privacy, limitations and demo status",
      },
    ],
  },
  {
    path: "/learn/institutions/",
    title: "Institution learning is under review.",
    eyebrow: "Learn · Local review",
    description:
      "Institutions: AERI and ZylForge Learn provide a direction for education discussions; enrolment, administration and partnership delivery are not offered here.",
    status: "PREVIEW",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Institutions: AERI and ZylForge Learn provide a direction for education discussions; enrolment, administration and partnership delivery are not offered here.",
        items: [
          "Explore AERI",
          "Review the first lesson",
          "Describe an institution need",
        ],
      },
      {
        heading: "Current publication",
        body: "An institution pilot needs an agreed audience, accessibility and safeguarding plan, content review, support owner and measurable acceptance conditions.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Institution programme and pilot enquiries",
      },
    ],
  },
  {
    path: "/learn/educators/",
    title: "Educator resources are coming online.",
    eyebrow: "Learn · Local review",
    description:
      "Educators: The first public lesson demonstrates the reasoning and checking pattern. A reviewed teaching pack, classroom dashboard and accreditation route are not available.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "What this route is for",
        body: "Educators: The first public lesson demonstrates the reasoning and checking pattern. A reviewed teaching pack, classroom dashboard and accreditation route are not available.",
        items: [
          "Review the first lesson",
          "Explore the curriculum direction",
          "Share an educator need",
        ],
      },
      {
        heading: "Current publication",
        body: "Teaching resources need objectives, worked answers, accessibility checks, versioned references and feedback from actual educators before publication.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Teaching use cases and resources",
      },
    ],
  },
  {
    path: "/aeri/",
    title: "AERI connects education and opportunity.",
    eyebrow: "Zylvex / AERI · Local review",
    description:
      "AERI — a Zylvex initiative: AERI is a Zylvex Technologies initiative exploring engineering learning, practical training and institutional partnerships.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "AERI — a Zylvex initiative: AERI is a Zylvex Technologies initiative exploring engineering learning, practical training and institutional partnerships.",
        items: [
          "Learning pathways",
          "Institutions and workshops",
          "Partnership discussions",
          "Impact evidence still required",
        ],
      },
      {
        heading: "The programme direction",
        body: "This ZylForge site explains the product and learning connection. Programme operations, participants, partners and impact are not represented as established here.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. ZylForge-facing AERI introduction with clear Zylvex ownership",
        links: [
          ["Programmes within the AERI direction", "/aeri/programmes/"],
          ["Partnership roles and process", "/aeri/partners/"],
          ["How impact would be counted", "/aeri/impact/"],
          ["Express interest in a programme", "/aeri/apply/"],
        ],
      },
    ],
  },
  {
    path: "/aeri/programmes/",
    title: "Programmes within the AERI direction.",
    eyebrow: "Zylvex / AERI · Local review",
    description:
      "Programmes: Programme models for youth, girls, institutions and workshops AERI belongs to Zylvex Technologies and may draw on ZylForge learning tools.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Programmes: Programme models for youth, girls, institutions and workshops AERI belongs to Zylvex Technologies and may draw on ZylForge learning tools.",
        items: [
          "Identify the programmes interest",
          "Share audience and proposed context",
          "Discuss safeguarding and delivery conditions",
          "Request a programme conversation",
        ],
      },
      {
        heading: "Programme boundary",
        body: "No active place, funding decision, partner commitment or participant outcome is claimed without a reviewed record.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Programme models for youth, girls, institutions and workshops",
      },
    ],
  },
  {
    path: "/aeri/partners/",
    title: "Partners within the AERI direction.",
    eyebrow: "Zylvex / AERI · Local review",
    description:
      "Partners: Government, university, industry and NGO partnership routes AERI belongs to Zylvex Technologies and may draw on ZylForge learning tools.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Partners: Government, university, industry and NGO partnership routes AERI belongs to Zylvex Technologies and may draw on ZylForge learning tools.",
        items: [
          "Identify the partners interest",
          "Share audience and proposed context",
          "Discuss safeguarding and delivery conditions",
          "Request a programme conversation",
        ],
      },
      {
        heading: "Programme boundary",
        body: "No active place, funding decision, partner commitment or participant outcome is claimed without a reviewed record.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Government, university, industry and NGO partnership routes",
      },
    ],
  },
  {
    path: "/aeri/impact/",
    title: "Impact must be counted from real participation.",
    eyebrow: "Zylvex / AERI · Local review",
    description:
      "Impact: AERI outcomes will be published with a defined period, method, denominator and approved source.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Impact: AERI outcomes will be published with a defined period, method, denominator and approved source.",
        items: [
          "Participation records",
          "Learner feedback with consent",
          "Verified programme outcomes",
        ],
      },
      {
        heading: "What is pending",
        body: "No learner counts, placement rates, sponsorship totals or completed programme outcomes are claimed by this preview.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Evidence-based results only; no invented impact numbers",
      },
    ],
  },
  {
    path: "/aeri/apply/",
    title: "Apply within the AERI direction.",
    eyebrow: "Zylvex / AERI · Local review",
    description:
      "Apply: Expression of interest for learners/institutions/partners AERI belongs to Zylvex Technologies and may draw on ZylForge learning tools.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Apply: Expression of interest for learners/institutions/partners AERI belongs to Zylvex Technologies and may draw on ZylForge learning tools.",
        items: [
          "Identify the apply interest",
          "Share audience and proposed context",
          "Discuss safeguarding and delivery conditions",
          "Request a programme conversation",
        ],
      },
      {
        heading: "Programme boundary",
        body: "No active place, funding decision, partner commitment or participant outcome is claimed without a reviewed record.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Expression of interest for learners/institutions/partners",
      },
    ],
    form: "contact",
  },
  {
    path: "/videos/",
    title: "One editorial film, and what a product film would require.",
    eyebrow: "Films · Editorial classification",
    description:
      "The Zylvex brand film is the only film published here. It sets positioning and shows no ZylForge product operation. Product footage requires a genuine capture from a running build.",
    status: "UNVERIFIED",
    action: "/evidence/",
    /**
     * The body is owned by `VideosIndex` in App.tsx, which reads the film's
     * classification straight from the media ledger. Only the hero is used
     * from here, so the template sections are intentionally absent.
     */
    sections: [],
  },
  {
    path: "/case-studies/",
    title: "Results require evidence with a clear next step.",
    eyebrow: "Shared website · Local review",
    description:
      "Results require evidence: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Results require evidence: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
        items: [
          "Read the results require evidence context",
          "Review status and evidence",
          "Use a relevant enquiry route",
        ],
      },
      {
        heading: "Current boundary",
        body: "This topic is a local-review scaffold. Operational, legal and release details need an approved source before publication.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/examples/",
    title: "Examples with context with a clear next step.",
    eyebrow: "Shared website · Local review",
    description:
      "Examples with context: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Examples with context: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
        items: [
          "Read the examples with context context",
          "Review status and evidence",
          "Use a relevant enquiry route",
        ],
      },
      {
        heading: "Current boundary",
        body: "This topic is a local-review scaffold. Operational, legal and release details need an approved source before publication.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/downloads/",
    title: "A download starts with a verified release.",
    eyebrow: "Shared website · Local review",
    description:
      "Find a reviewed release: No public desktop, Android or iOS download is offered in this local review site.",
    status: "UNVERIFIED",
    action: "/releases/",
    sections: [
      {
        heading: "What this route is for",
        body: "Find a reviewed release: No public desktop, Android or iOS download is offered in this local review site.",
        items: [
          "Review release status",
          "Ask about controlled access",
          "Do not use old demo links as a production download",
        ],
      },
      {
        heading: "Release requirements",
        body: "Version, platform, install route, known limits and runtime acceptance evidence must accompany a public distribution link.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/status/",
    title: "Know what is available and what is still under review.",
    eyebrow: "Shared website · Local review",
    description:
      "Website and integration status: Read the current website and product boundaries before requesting access.",
    status: "UNVERIFIED",
    action: "/releases/",
    sections: [
      {
        heading: "What this route is for",
        body: "Website and integration status: Read the current website and product boundaries before requesting access.",
        items: [
          "Engineering under development",
          "ZylCode planned",
          "Learn preview",
          "Forms prepare local drafts",
        ],
      },
      {
        heading: "Current state",
        body: "The website is a local review candidate. Product, email, account and payment operations have separate verification gates.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/security/",
    title: "Security claims need a defined boundary.",
    eyebrow: "Shared website · Local review",
    description:
      "Security boundaries and reporting: Review what this website collects, what future provider integrations would send and how to report a concern.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Security boundaries and reporting: Review what this website collects, what future provider integrations would send and how to report a concern.",
        items: [
          "Use minimal information in enquiries",
          "Check the privacy draft",
          "Report a security issue by a controlled contact route",
        ],
      },
      {
        heading: "Data and provider boundaries",
        body: "The website is a static review build. No blanket offline, encryption or certification guarantee follows from this page.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/privacy/",
    title: "Your data and choices with a clear next step.",
    eyebrow: "Shared website · Local review",
    description:
      "Your data and choices: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Your data and choices: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
        items: [
          "Read the your data and choices context",
          "Review status and evidence",
          "Use a relevant enquiry route",
        ],
      },
      {
        heading: "Current boundary",
        body: "This topic is a local-review scaffold. Operational, legal and release details need an approved source before publication.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/support/",
    title: "Support with a clear next step.",
    eyebrow: "Shared website · Local review",
    description:
      "Support: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Support: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
        items: [
          "Read the support context",
          "Review status and evidence",
          "Use a relevant enquiry route",
        ],
      },
      {
        heading: "Current boundary",
        body: "This topic is a local-review scaffold. Operational, legal and release details need an approved source before publication.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/company/team/",
    title: "People and responsibilities with a clear next step.",
    eyebrow: "Shared website · Local review",
    description:
      "People and responsibilities: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "People and responsibilities: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
        items: [
          "Read the people and responsibilities context",
          "Review status and evidence",
          "Use a relevant enquiry route",
        ],
      },
      {
        heading: "Current boundary",
        body: "This topic is a local-review scaffold. Operational, legal and release details need an approved source before publication.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/legal/cookies/",
    title: "Cookies with a clear next step.",
    eyebrow: "Shared website · Local review",
    description:
      "Cookies: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Cookies: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
        items: [
          "Read the cookies context",
          "Review status and evidence",
          "Use a relevant enquiry route",
        ],
      },
      {
        heading: "Current boundary",
        body: "This topic is a local-review scaffold. Operational, legal and release details need an approved source before publication.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/accessibility/",
    title: "Accessibility with a clear next step.",
    eyebrow: "Shared website · Local review",
    description:
      "Accessibility: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this route is for",
        body: "Accessibility: Find relevant public information and a clear next action This page groups the relevant public information and points to a route with a more specific status.",
        items: [
          "Read the accessibility context",
          "Review status and evidence",
          "Use a relevant enquiry route",
        ],
      },
      {
        heading: "Current boundary",
        body: "This topic is a local-review scaffold. Operational, legal and release details need an approved source before publication.",
      },
      {
        heading: "What happens next",
        body: "Review the relevant release or evidence page, then prepare a scoped enquiry if you need access. Find relevant public information and a clear next action.",
      },
    ],
  },
  {
    path: "/docs/",
    title: "Guides for the work ahead.",
    eyebrow: "Documentation",
    description:
      "Start with practical fabrication Job Pack guides, then explore the published engineering, software and learning material.",
    sections: [
      {
        heading: "What this route is for",
        body: "Start with practical fabrication Job Pack guides, then explore the published engineering, software and learning material.",
        items: [
          "Getting started",
          "Engineering concepts",
          "Learn guides",
          "Service input checklist",
        ],
      },
      {
        heading: "Published guides",
        body: "This library includes only the guides that have enough reviewed information to be useful. Product-specific procedures arrive with a corresponding release.",
      },
      {
        heading: "What happens next",
        body: "Choose a guide that fits your work, or start a Job Pack when you need to organise a fabrication request.",
      },
    ],
  },
];

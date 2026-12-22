/**
 * Documentation articles.
 *
 * Every entry carries content specific to its own topic. Shared *shape* is
 * deliberate — the evidence position really is the same for the whole
 * unreleased product — but the wording is not copied between articles.
 *
 * See `docs-taxonomy.ts` for the status vocabulary and the family model.
 */
import type { DocArticle } from "./docs-taxonomy";
import { docsDepthSections } from "./depth/docs";

const R = (a: string, b: string): [string, string] => [a, b];

export const DOC_ARTICLES: DocArticle[] = [
  /* ================= Engineering ================= */
  {
    slug: "/docs/engineering/",
    title: "ZylForge Engineering",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "The engineering product direction: taking a requirement through geometry, analysis, manufacturing preparation and release.",
    concepts: [
      R(
        "What the direction covers",
        "ZylForge Engineering is intended to hold one connected model of a job — the requirement, the geometry, the analysis, the manufacturing preparation and the record of what was reviewed. The purpose is to stop the same intent being re-typed into four unrelated tools.",
      ),
      R(
        "Where it is today",
        "It is under development. No release version has been approved for publication, so nothing on this site should be read as an instruction for using it.",
      ),
    ],
    limitations: [
      "No released build, so no supported version, platform or procedure exists.",
      "Feature scope is not published, because scope without a release is a promise rather than a description.",
    ],
    related: ["/docs/engineering/concepts/", "/docs/evidence/claim-status/"],
  },
  {
    slug: "/docs/engineering/concepts/",
    title: "Core concepts",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "The vocabulary the rest of the documentation depends on: requirement, model, review, release and evidence.",
    concepts: [
      R(
        "Requirement before geometry",
        "A model is an answer to a question. If the question is not written down, the model cannot be reviewed — only admired. The direction treats the requirement as a first-class object, not as a paragraph in an email.",
      ),
      R(
        "Review is a state, not an opinion",
        "Approval is modelled as an explicit state change with a record of who changed it and what they saw. A green tick in a user interface is not the same thing as a reviewed design, and the documentation keeps those two ideas apart.",
      ),
      R(
        "Evidence is separate from output",
        "A file that exists is not evidence that the file is correct. The direction separates the artefact from the record that justifies trusting it.",
      ),
    ],
    limitations: [
      "These are design concepts, not implemented guarantees.",
      "No conformance, certification or standards claim follows from this vocabulary.",
    ],
    related: ["/docs/engineering/", "/docs/evidence/claim-status/"],
  },
  {
    slug: "/docs/engineering/workspaces/",
    title: "Workspaces and projects",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "How a project, a workspace and a session are intended to relate, and why the boundary matters for local work.",
    concepts: [
      R(
        "Local by default",
        "A workspace is intended to be a directory the user controls. Work that does not need a network connection should not require one, and the documentation will state plainly which operations leave the machine.",
      ),
      R(
        "What a published guide must contain",
        "The supported version and platform, where a project is created on disk, what is written where, how to move or back up a workspace, and what happens when a directory is missing or read-only.",
      ),
    ],
    limitations: [
      "No storage layout is documented, because it is not fixed until a release is cut.",
      "No backup, recovery or migration procedure is published.",
    ],
    related: ["/docs/engineering/concepts/", "/docs/security/"],
  },
  {
    slug: "/docs/engineering/geometry/",
    title: "Geometry and modelling",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "What a geometric model has to answer for before anyone should depend on it.",
    concepts: [
      R(
        "A shape is not yet an answer",
        "A solid that looks right on screen may still be unmanufacturable, ambiguous at a joint, or dependent on an operation nobody has verified. Geometry is the beginning of the answer, not the end of it.",
      ),
      R(
        "Operations have to be named",
        "Before a release is relied on, the exact modelling operations it supports should be listed, with the version they were verified against. A general claim of CAD support is not reviewable.",
      ),
      R(
        "Kernel boundary",
        "The repository contains an OpenCASCADE-based geometry integration. The presence of integration code is a statement about source, not about which operations have been exercised or verified.",
      ),
    ],
    limitations: [
      "No list of supported modelling operations is published.",
      "No accuracy, tolerance or robustness figures are claimed.",
      "No certification of any kind applies to the geometry engine.",
    ],
    related: [
      "/docs/engineering/sketching/",
      "/docs/engineering/import-export/",
      "/docs/evidence/claim-status/",
    ],
  },
  {
    slug: "/docs/engineering/sketching/",
    title: "Sketching and constraints",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "Why a fully constrained sketch is a reviewable object, and how constraint state is intended to be read.",
    concepts: [
      R(
        "Degrees of freedom",
        "An under-constrained sketch can still be dragged into a different shape. That is not a stylistic preference — it means the design intent has not been recorded, so two reviewers can look at the same file and reasonably disagree.",
      ),
      R(
        "Constraints as recorded intent",
        "Dimensions and geometric constraints are the written form of intent. The documentation will explain how constraint state is reported and what a conflict means when the solver cannot satisfy every constraint at once.",
      ),
    ],
    limitations: [
      "Solver behaviour, conflict reporting and performance are not documented for any release.",
      "No claim is made about sketch sizes or rebuild times.",
    ],
    related: ["/docs/engineering/geometry/", "/docs/engineering/concepts/"],
  },
  {
    slug: "/docs/engineering/assemblies/",
    title: "Assemblies",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "Relationships between parts, and why interference and fit have to be checked rather than assumed.",
    concepts: [
      R(
        "Mates encode intent",
        "An assembly mate is a claim about how two parts physically relate. A mate that is geometrically satisfied but physically impossible is a defect that no amount of visual inspection will surface reliably.",
      ),
      R(
        "Interference is a measurement",
        "Clearance and interference are quantities, not opinions. A published guide would need to state which checks exist, what tolerance they use, and what they do not catch.",
      ),
    ],
    limitations: [
      "No interference, clearance or mass-property check is documented as available.",
      "Large-assembly performance is not characterised.",
    ],
    related: ["/docs/engineering/geometry/", "/docs/engineering/drawings/"],
  },
  {
    slug: "/docs/engineering/materials/",
    title: "Materials and properties",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "Material data, where it comes from, and why a property without a source is not usable evidence.",
    concepts: [
      R(
        "A property needs a source",
        "Density, yield strength and thermal expansion differ between standards, tempers and suppliers. A material library is only as trustworthy as the source behind each value, so the documentation will record where numbers came from rather than presenting them as facts about a grade.",
      ),
      R(
        "Material versus finish",
        "Two parts can share a grade and behave differently because of heat treatment, surface finish or grain direction. The direction treats finish as part of the manufacturing record, not as a cosmetic note.",
      ),
    ],
    limitations: [
      "No material library is published, and no property value on this site is a specification.",
      "No material certificate or traceability claim is made.",
    ],
    related: [
      "/docs/engineering/fea/",
      "/docs/services/deliverables/",
      "/docs/limitations/",
    ],
  },
  {
    slug: "/docs/engineering/fea/",
    title: "Analysis",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "What simulation can and cannot tell you, and the review questions that sit between a coloured plot and a decision.",
    concepts: [
      R(
        "A result is conditional on its setup",
        "Every analysis answer is conditional on geometry simplification, material model, mesh, boundary conditions and load assumptions. A stress plot without that context is decoration.",
      ),
      R(
        "Convergence before confidence",
        "A mesh refinement study is the minimum evidence that a result is not an artefact of discretisation. The documentation will explain how convergence is intended to be recorded alongside a result.",
      ),
      R(
        "Separation from certification",
        "Software output is not a certification. Where a regulated decision is involved, the qualified signatory and the applicable standard govern, not the solver.",
      ),
    ],
    limitations: [
      "No solver accuracy, benchmark or validation figure is claimed.",
      "No continuous or automatic analysis capability is asserted.",
      "No safety-factor or certification claim applies to any output.",
    ],
    related: [
      "/docs/engineering/materials/",
      "/docs/evidence/test-methods/",
      "/docs/limitations/",
    ],
  },
  {
    slug: "/docs/engineering/cam/",
    title: "Manufacturing preparation",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "Turning a model into machine instructions, and why the target machine is part of the model rather than an afterthought.",
    concepts: [
      R(
        "The machine is a constraint",
        "Available travel, spindle speed, tooling, workholding and controller dialect all change what a correct program looks like. Preparation that ignores the machine produces output that is geometrically right and physically unusable.",
      ),
      R(
        "Toolpath is not machine code",
        "A toolpath describes intent in the model's frame. Post-processing translates it into a controller's dialect. Treating the two as the same step hides the point where most shop-floor surprises originate.",
      ),
      R(
        "Simulation before cutting",
        "Collision and gouge checking exist to catch mistakes before material is removed. The documentation will state which checks are performed, and equally which are not.",
      ),
    ],
    limitations: [
      "No strategy list, post-processor list or verified controller output is published.",
      "No collision, gouge or shop-floor readiness claim is made.",
    ],
    related: ["/docs/engineering/drawings/", "/docs/services/job-pack-guide/"],
  },
  {
    slug: "/docs/engineering/drawings/",
    title: "Drawings and documentation",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "Why a drawing is a contract rather than a picture, and what a drawing set has to state to be reviewable.",
    concepts: [
      R(
        "A drawing carries the requirement",
        "Dimensions, tolerances, datums, surface finish and notes are the instruction to the person making the part. If they are ambiguous, the part is ambiguous, however good the model looks.",
      ),
      R(
        "Views have to be chosen, not dumped",
        "A useful drawing shows the views, sections and detail views needed to manufacture and inspect the part. A drawing that shows everything at once communicates nothing.",
      ),
    ],
    limitations: [
      "No drawing-template, standard or symbol-conformance claim is made.",
      "No automatic-drawing capability is asserted.",
    ],
    related: ["/docs/engineering/cam/", "/docs/engineering/bom-cut-lists/"],
  },
  {
    slug: "/docs/engineering/bom-cut-lists/",
    title: "BOM and cut lists",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "Structured output for procurement and cutting: what belongs in it and what it cannot be trusted to prove.",
    concepts: [
      R(
        "A bill of materials is a claim about completeness",
        "A BOM is only useful if the reader can tell what it covers. Quantities, units, grade, finish and the revision it was generated from all have to be present for it to be reviewable.",
      ),
      R(
        "A cut list is a packing decision",
        "Cut lists depend on stock sizes, kerf, grain direction and nesting strategy. Two valid cut lists for the same part can differ in cost, so the assumptions have to travel with the list.",
      ),
    ],
    limitations: [
      "No precision, optimisation or validated-quantity guarantee is made.",
      "No material-scope or cost claim follows from a generated list.",
    ],
    related: ["/docs/services/deliverables/", "/docs/engineering/drawings/"],
  },
  {
    slug: "/docs/engineering/reports/",
    title: "Reports and records",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "What a decision record needs to contain so that a later reader can reconstruct why it was made.",
    concepts: [
      R(
        "A record answers 'why', not only 'what'",
        "Storing the final answer without the inputs, assumptions and reviewer identity produces a file nobody can defend six months later. The direction treats the record as part of the work product.",
      ),
      R(
        "Integrity is not validity",
        "A cryptographic seal can show that a file has not changed since it was sealed. It says nothing about whether the engineering in it is correct. The documentation keeps those two ideas strictly separate.",
      ),
    ],
    limitations: [
      "No signed-artifact or sealing capability is verified as available.",
      "No audit or compliance meaning attaches to any report format.",
    ],
    related: ["/docs/evidence/claim-status/", "/docs/security/"],
  },
  {
    slug: "/docs/engineering/import-export/",
    title: "Import, export and file formats",
    family: "engineering",
    status: "CONCEPT",
    summary:
      "Interoperability boundaries: what a format guarantees, and why version-specific behaviour matters.",
    concepts: [
      R(
        "Formats are lossy in different places",
        "STEP, IGES, STL and native formats preserve different things. A round trip that changes topology, tessellation or units can silently invalidate downstream work, so the format's own limitations matter more than the file opening successfully.",
      ),
      R(
        "Version-specific behaviour",
        "Exporter and importer behaviour changes between releases. The documentation will state supported formats against a named version, because a format claim without a version cannot be checked.",
      ),
    ],
    limitations: [
      "No blanket format-compatibility or round-trip guarantee is made.",
      "No parser accuracy or tolerance claim is published.",
    ],
    related: ["/docs/engineering/geometry/", "/docs/developers/file-formats/"],
  },
  {
    slug: "/docs/engineering/ai-assistant/",
    title: "ZylMind and assistant behaviour",
    family: "engineering",
    status: "PLANNED",
    summary:
      "How an assistant is intended to help with engineering work, and the boundary that keeps it from becoming an approver.",
    concepts: [
      R(
        "A proposal is not an approval",
        "An assistant can suggest a dimension, a material or a constraint strategy. It cannot approve a design, because approval is a human accountability, not a computation.",
      ),
      R(
        "Different data boundaries",
        "A model that runs locally and a model reached over a network have different exposure. The documentation will state which path a given assistant uses, and what leaves the machine on each.",
      ),
    ],
    limitations: [
      "No assistant is connected on this website. The site's own assistant is a local source finder with no model behind it.",
      "No provider, model or accuracy claim is made.",
      "Do not describe any assistant output as a validated engineering result.",
    ],
    related: ["/docs/engineering/concepts/", "/docs/security/", "/assistant/"],
  },
  {
    slug: "/docs/engineering/troubleshooting/",
    title: "Engineering troubleshooting",
    family: "engineering",
    status: "SCAFFOLD",
    summary:
      "Where to look when a model, an analysis or an export does not behave as expected.",
    concepts: [
      R(
        "Start with the input, not the output",
        "Most surprising results trace back to units, material assignment or a boundary condition rather than to the solver. Recording the inputs at the moment of the run is what makes a problem reproducible.",
      ),
      R(
        "What a published guide needs",
        "The exact version and platform, the smallest failing case, the operation sequence, the expected and observed result, and any log or diagnostic the build produces.",
      ),
    ],
    limitations: [
      "No known-issue list is published, because there is no release to have issues.",
      "No error-code reference exists.",
    ],
    related: ["/docs/support/report-a-bug/", "/docs/support/troubleshooting/"],
  },

  /* ================= ZylCode ================= */
  {
    slug: "/docs/zylcode/",
    title: "ZylCode",
    family: "zylcode",
    status: "PLANNED",
    summary:
      "A separate software-engineering product direction: project understanding through verification and evidence.",
    concepts: [
      R(
        "A different product, not a feature",
        "ZylCode addresses software engineering rather than physical engineering. It shares a house style with ZylForge but not a release schedule, and the documentation keeps the two product lines distinct.",
      ),
      R(
        "Release readiness is not established",
        "The project reports failing cross-platform continuous integration. That report has not been independently verified on this site, so no release claim is made.",
      ),
    ],
    limitations: [
      "No release, version or download is available.",
      "Public-media evidence for ZylCode remains at zero.",
      "Nothing in this section should be read as a capability claim.",
    ],
    related: ["/docs/zylcode/getting-started/", "/products/zylcode/"],
  },
  {
    slug: "/docs/zylcode/getting-started/",
    title: "ZylCode — getting started",
    family: "zylcode",
    status: "SCAFFOLD",
    summary:
      "Reserved for the ZylCode onboarding guide once a release is approved for publication.",
    concepts: [
      R(
        "Why this is empty",
        "A getting-started guide describes a specific version of a specific build. Writing one before that build exists would produce instructions nobody can follow, so the topic is reserved instead.",
      ),
      R(
        "What it will contain",
        "Supported platforms, prerequisites, installation, a first project, the expected result of each step, and the failure cases a new user is most likely to hit.",
      ),
    ],
    limitations: [
      "No installation instructions exist.",
      "No supported platform is published.",
    ],
    related: ["/docs/zylcode/", "/docs/releases/"],
  },
  {
    slug: "/docs/zylcode/projects/",
    title: "ZylCode — projects",
    family: "zylcode",
    status: "CONCEPT",
    summary:
      "How a codebase is intended to be understood before it is changed.",
    concepts: [
      R(
        "Understanding precedes editing",
        "The direction starts from building an explicit model of what a project does and how its parts depend on each other. Editing without that model is how regressions are introduced.",
      ),
      R(
        "Scope boundaries",
        "The documentation will state which languages, build systems and repository layouts are in scope, because a tool that claims everything supports nothing reliably.",
      ),
    ],
    limitations: [
      "No language, framework or repository-layout support list is published.",
      "No performance claim is made.",
    ],
    related: ["/docs/zylcode/", "/docs/zylcode/memory-evidence/"],
  },
  {
    slug: "/docs/zylcode/agents/",
    title: "ZylCode — agents",
    family: "zylcode",
    status: "CONCEPT",
    summary:
      "How autonomous work is intended to be bounded, and why a boundary is a safety property.",
    concepts: [
      R(
        "Bounded authority",
        "An agent that can change anything has no way to be reviewed. The direction treats the set of permitted actions as an explicit, inspectable property of a task rather than an implicit consequence of what the tool can technically reach.",
      ),
      R(
        "Reviewable steps",
        "Work that cannot be explained after the fact cannot be reviewed. The documentation will describe how a task's steps and their outcomes are recorded.",
      ),
    ],
    limitations: [
      "No agent runtime exists in any released form.",
      "No safety, correctness or autonomy-level claim is made.",
    ],
    related: ["/docs/zylcode/projects/", "/docs/zylcode/security/"],
  },
  {
    slug: "/docs/zylcode/tools/",
    title: "ZylCode — tools",
    family: "zylcode",
    status: "SCAFFOLD",
    summary:
      "Reserved for the tool-integration reference: what a tool is allowed to do and how it is invoked.",
    concepts: [
      R(
        "A tool is an authority boundary",
        "Granting a tool to an agent grants whatever that tool can reach. The reference will document each tool's scope, its inputs and its side effects.",
      ),
      R(
        "What it will contain",
        "Tool names, parameters, return shapes, failure modes and the permissions each requires.",
      ),
    ],
    limitations: [
      "No tool catalogue is published.",
      "No integration is verified as working.",
    ],
    related: ["/docs/zylcode/agents/", "/docs/developers/mcp/"],
  },
  {
    slug: "/docs/zylcode/memory-evidence/",
    title: "ZylCode — memory and evidence",
    family: "zylcode",
    status: "CONCEPT",
    summary:
      "What is retained between sessions, and why retained context is a correctness question rather than a convenience.",
    concepts: [
      R(
        "Stale memory produces confident mistakes",
        "Remembering an earlier assumption after the code has changed is worse than remembering nothing. The direction treats what is retained, and when it is invalidated, as part of the design.",
      ),
      R(
        "Evidence over recollection",
        "A claim about a codebase should be checkable against the codebase. The documentation will describe how a conclusion is tied to the revision it was drawn from.",
      ),
    ],
    limitations: [
      "No memory model, retention period or storage location is documented.",
      "No data-handling guarantee is made for any ZylCode component.",
    ],
    related: ["/docs/zylcode/projects/", "/docs/security/"],
  },
  {
    slug: "/docs/zylcode/providers/",
    title: "ZylCode — model providers",
    family: "zylcode",
    status: "CONCEPT",
    summary:
      "Which external services a ZylCode workflow may contact, and what that means for source code.",
    concepts: [
      R(
        "Sending code is a disclosure",
        "Routing a repository to a hosted model sends that code to a third party. The documentation will state plainly which operations do this and which do not, so the decision is made deliberately.",
      ),
      R(
        "Configuration, not assumption",
        "Provider choice, credentials and endpoint are configuration. The documentation will describe where that configuration lives and what happens when it is absent.",
      ),
    ],
    limitations: [
      "No provider is configured or verified.",
      "No egress audit has been performed.",
      "No claim is made that any workflow is fully offline.",
    ],
    related: ["/docs/zylcode/security/", "/docs/security/"],
  },
  {
    slug: "/docs/zylcode/security/",
    title: "ZylCode — security",
    family: "zylcode",
    status: "CONCEPT",
    summary:
      "Trust boundaries for a tool that reads source code and may execute commands.",
    concepts: [
      R(
        "Execution is the sharp edge",
        "Reading a repository is low-risk; running a build script from it is not. The documentation will distinguish operations that only read from operations that execute.",
      ),
      R(
        "Credentials are not content",
        "A tool that can read a working tree can usually read whatever secrets sit in it. The documentation will state how secret material is excluded from context.",
      ),
    ],
    limitations: [
      "No threat model, penetration test or audit has been published.",
      "No claim is made that secrets are protected in any current build.",
    ],
    related: ["/docs/privacy/", "/docs/security/"],
  },

  /* ================= Learn ================= */
  {
    slug: "/docs/learn/",
    title: "Learn",
    family: "learn",
    status: "CONCEPT",
    summary:
      "Engineering education across a web direction, an Android preview and an iOS direction.",
    concepts: [
      R(
        "Education, not certification",
        "Learn is intended to teach engineering concepts. Completing a lesson does not confer a qualification, and nothing in Learn should be read as an accredited course.",
      ),
      R(
        "Concept previews are visual",
        "Interactive geometry previews illustrate an idea. They are not validated engineering results and should not be used as the basis of a design decision.",
      ),
    ],
    limitations: [
      "No lesson count, curriculum scope or device-verification claim is published.",
      "The Android build is a preview, not a public release.",
      "The iOS direction is planned; no signed build is available.",
    ],
    related: [
      "/docs/learn/android/",
      "/learn/",
      "/docs/evidence/claim-status/",
    ],
  },
  {
    slug: "/docs/learn/android/",
    title: "Learn on Android",
    family: "learn",
    status: "CONCEPT",
    summary:
      "The Android learning preview: bundled content, local preferences and the boundary of what is verified.",
    concepts: [
      R(
        "Bundled content",
        "Some learning material ships inside the application rather than being fetched, which is what allows parts of it to work without a connection.",
      ),
      R(
        "Sign-in is not a working path",
        "The inspected authentication screen contains Google and GitHub controls with empty handlers. Adapter code for authentication exists in the source; that is not the same as a working end-to-end sign-in.",
      ),
    ],
    limitations: [
      "No device or emulator run has been performed in this release cycle.",
      "No offline guarantee is made for every feature — only for bundled content.",
      "Production purchases and entitlement verification are not established.",
    ],
    related: ["/docs/learn/", "/docs/learn/ai-tutor/", "/limitations/"],
  },
  {
    slug: "/docs/learn/ios/",
    title: "Learn on iOS",
    family: "learn",
    status: "PLANNED",
    summary:
      "The iOS direction for engineering education. In development; no release is asserted.",
    concepts: [
      R(
        "Where it is today",
        "The iOS direction exists as an in-development target. No signed build, simulator run or distribution artefact has been verified.",
      ),
      R(
        "What a published guide needs",
        "The minimum iOS version, device support, the signed-build evidence and the distribution channel.",
      ),
    ],
    limitations: [
      "No TestFlight, App Store or distribution availability.",
      "No signed-runtime verification has been performed.",
    ],
    related: ["/docs/learn/", "/docs/releases/ios/"],
  },
  {
    slug: "/docs/learn/content-model/",
    title: "Learn content model",
    family: "learn",
    status: "CONCEPT",
    summary:
      "How a lesson, a concept and a preview are intended to relate to one another.",
    concepts: [
      R(
        "Concepts are the unit, not pages",
        "A lesson that is a wall of text is not teaching. The model treats a concept as the unit that can be explained, practised and revisited.",
      ),
      R(
        "Prerequisites are explicit",
        "A lesson that assumes an unexplained idea fails the learner who arrives without it. Prerequisites are intended to be declared rather than implied.",
      ),
    ],
    limitations: [
      "No curriculum, syllabus or assessment model is published.",
      "No learning-outcome claim is made.",
    ],
    related: ["/docs/learn/", "/docs/learn/ai-tutor/"],
  },
  {
    slug: "/docs/learn/ai-tutor/",
    title: "Learn AI tutor",
    family: "learn",
    status: "PLANNED",
    summary:
      "A tutor direction whose behaviour depends entirely on which service is configured.",
    concepts: [
      R(
        "Behaviour follows configuration",
        "The source selects between a hosted tutoring service and a local implementation. Which one runs changes what the tutor can do, and the documentation will say which is active rather than implying a single behaviour.",
      ),
      R(
        "A tutor is not an authority",
        "Tutoring output is explanation, not validation. Nothing a tutor produces should be treated as a checked engineering result.",
      ),
    ],
    limitations: [
      "No tutor is connected in any verified build.",
      "No accuracy, coverage or offline claim is made.",
      "No unlimited-service claim is made.",
    ],
    related: ["/docs/learn/", "/docs/engineering/ai-assistant/"],
  },
  {
    slug: "/docs/learn/accessibility/",
    title: "Learn accessibility",
    family: "learn",
    status: "SCAFFOLD",
    summary:
      "Reserved for the accessibility statement covering the learning applications.",
    concepts: [
      R(
        "What it will contain",
        "Target conformance level, the assistive technologies tested, known gaps with dates, and a route to report a barrier.",
      ),
      R(
        "Why it is not written yet",
        "An accessibility statement is a claim about tested behaviour. No device or assistive-technology test has been run against a released build, so the statement cannot honestly exist yet.",
      ),
    ],
    limitations: [
      "No conformance level is claimed for any learning application.",
      "No assistive-technology test results are published.",
    ],
    related: ["/docs/learn/", "/accessibility/"],
  },

  /* ================= Services ================= */
  {
    slug: "/docs/services/",
    title: "Fabrication services",
    family: "services",
    status: "CONCEPT",
    summary:
      "The commercial service direction: preparing a brief, receiving a pack and accepting scope.",
    concepts: [
      R(
        "The Job Pack is the offer",
        "Fabrication Job Packs are the part of this website that is commercially actionable today. Everything else on the site describes a direction rather than something you can buy.",
      ),
      R(
        "Scope is agreed, not assumed",
        "Turnaround and price are reviewed per job. The published name is the owner's proposed offer, not an unconditional service level, and this website does not quote or take payment.",
      ),
    ],
    limitations: [
      "No price, lead-time guarantee or instant checkout exists.",
      "No service delivery or intake record has been verified.",
      "No sample pack has been reviewed for publication.",
    ],
    related: [
      "/docs/services/job-pack-guide/",
      "/services/fabrication-job-pack/",
      "/request-quote/",
    ],
  },
  {
    slug: "/docs/services/job-pack-guide/",
    title: "Preparing a Job Pack brief",
    family: "services",
    status: "CONCEPT",
    summary:
      "What to include in a brief so a fabricator can quote it without a round of questions.",
    concepts: [
      R(
        "The five things that matter",
        "What the part does, the material, the largest dimension and the tolerance that actually matters, the quantity, and the date. Everything else improves the answer; these five make it possible.",
      ),
      R(
        "Say what is undecided",
        "An honest 'not decided yet' is more useful than a guess, because it tells the reviewer where to advise rather than where to comply.",
      ),
      R(
        "Confidentiality",
        "This website does not upload files. A brief prepared here contains only what you type into it, and drawings or models should be sent only through a channel the services owner has approved.",
      ),
    ],
    limitations: [
      "No automated quotation is produced.",
      "No turnaround is promised by this guide.",
    ],
    related: [
      "/docs/services/input-checklist/",
      "/services/fabrication-job-pack/",
    ],
  },
  {
    slug: "/docs/services/input-checklist/",
    title: "Job Pack input checklist",
    family: "services",
    status: "CONCEPT",
    summary:
      "A field-by-field list of what a complete brief contains, and why each field changes the answer.",
    concepts: [
      R(
        "Part and function",
        "Job type, what the part does, and what would constitute failure. Function is what turns a shape into a specification.",
      ),
      R(
        "Geometry and tolerance",
        "Envelope, critical dimensions, fits and the tolerance that genuinely matters. Over-tolerancing raises cost without improving function.",
      ),
      R(
        "Production and delivery",
        "Quantity, material, finish, inspection expectations and the required date. Inspection expectations in particular change how the part is made, not just how it is checked.",
      ),
    ],
    limitations: [
      "The checklist is guidance, not a contract or a scope definition.",
      "No field is a commitment to accept a job.",
    ],
    related: ["/docs/services/job-pack-guide/", "/docs/services/deliverables/"],
  },
  {
    slug: "/docs/services/deliverables/",
    title: "Job Pack deliverables",
    family: "services",
    status: "CONCEPT",
    summary:
      "The document families a pack can contain, and what each one is for.",
    concepts: [
      R(
        "Drawing set",
        "The manufacturing and inspection instruction: views, dimensions, tolerances, datums, finish and notes.",
      ),
      R(
        "Bill of materials and cut list",
        "Procurement and cutting output: quantities, grades, finishes, stock assumptions and nesting decisions.",
      ),
      R(
        "Inspection and documentation plan",
        "What will be measured, to what tolerance, with what record kept. This is what makes a delivered part defensible later.",
      ),
    ],
    limitations: [
      "The document standard describes possible sections; it is not a verified deliverable.",
      "No pack has been produced, reviewed and published as a sample.",
    ],
    related: [
      "/docs/services/review-acceptance/",
      "/docs/engineering/bom-cut-lists/",
    ],
  },
  {
    slug: "/docs/services/review-acceptance/",
    title: "Review and acceptance",
    family: "services",
    status: "CONCEPT",
    summary:
      "How a brief becomes an accepted scope, and what acceptance does not mean.",
    concepts: [
      R(
        "Review is a gate, not a formality",
        "A brief is reviewed for feasibility, capacity and clarity before it becomes a scope. A brief that cannot be reviewed is returned with questions rather than guessed at.",
      ),
      R(
        "Acceptance is not delivery",
        "Acceptance means the scope was agreed. It does not mean work has started, a date is guaranteed or a price is fixed.",
      ),
    ],
    limitations: [
      "No intake, review or acceptance process is verified as operational.",
      "No service level, remedy or dispute process is published.",
    ],
    related: ["/docs/services/", "/trust/", "/limitations/"],
  },

  /* ================= AERI ================= */
  {
    slug: "/docs/aeri/",
    title: "AERI",
    family: "aeri",
    status: "PLANNED",
    summary:
      "An engineering-research and learning initiative direction, distinct from the product lines.",
    concepts: [
      R(
        "An initiative, not a product",
        "AERI is a programme direction rather than something to install. It is grouped with engineering education and access, not with ZylForge Engineering or ZylCode.",
      ),
      R(
        "No programme is commissioned",
        "No site, cohort, partner or participant record exists. Imagery associated with AERI on this site is editorial illustration and is labelled as such.",
      ),
    ],
    limitations: [
      "No programme is running, funded or scheduled.",
      "No partnership, accreditation or outcome claim is made.",
      "No participant data is held.",
    ],
    related: ["/aeri/", "/docs/learn/", "/limitations/"],
  },

  /* ================= Developers ================= */
  {
    slug: "/docs/developers/",
    title: "Developer documentation",
    family: "developers",
    status: "CONCEPT",
    summary:
      "The integration surface: MCP, a local API, inter-process communication, formats and schemas.",
    concepts: [
      R(
        "A contract needs a version",
        "An integration surface is only usable if its shape is stable and named. The reference will state interfaces against a specific version, because an unversioned interface is not a contract.",
      ),
      R(
        "Local first",
        "The integration direction is built around a local process that a client talks to on the same machine, rather than a hosted service that requires an account.",
      ),
    ],
    limitations: [
      "No API is published, stable or supported.",
      "No schema, endpoint or version is finalised.",
      "Nothing here may be relied on to build against.",
    ],
    related: ["/docs/developers/mcp/", "/docs/developers/local-api/"],
  },
  {
    slug: "/docs/developers/mcp/",
    title: "Model Context Protocol",
    family: "developers",
    status: "PLANNED",
    summary:
      "The intended MCP direction: exposing engineering operations as tools a client can call.",
    concepts: [
      R(
        "Tools are authority",
        "Each exposed tool grants whatever it can reach. The reference will document each tool's scope, inputs, side effects and the permissions it requires.",
      ),
      R(
        "Transport and trust",
        "Whether a server runs locally over a pipe or remotely over a network changes the threat model completely. The documentation will state which is intended and what authenticates the caller.",
      ),
    ],
    limitations: [
      "No MCP server is published or verified.",
      "No tool catalogue exists.",
      "No authentication or authorisation design is finalised.",
    ],
    related: ["/docs/developers/", "/docs/developers/local-api/"],
  },
  {
    slug: "/docs/developers/daemon/",
    title: "Background service",
    family: "developers",
    status: "CONCEPT",
    summary:
      "The intended long-running local process that holds engineering state for clients.",
    concepts: [
      R(
        "Why a separate process",
        "Keeping the kernel in a long-running process lets more than one client share one model without duplicating it, and keeps a crash in a client from taking the model with it.",
      ),
      R(
        "Lifecycle questions a guide must answer",
        "How it starts, how a client finds it, what happens when two clients disagree, and how it shuts down without losing work.",
      ),
    ],
    limitations: [
      "No daemon is released, installable or supported.",
      "No protocol, port or socket path is finalised.",
    ],
    related: ["/docs/developers/ipc/", "/docs/developers/local-api/"],
  },
  {
    slug: "/docs/developers/local-api/",
    title: "Local API",
    family: "developers",
    status: "CONCEPT",
    summary: "The intended programmatic surface for local automation.",
    concepts: [
      R(
        "Loopback is not a security boundary by itself",
        "Any process on the machine may be able to reach a loopback port. The documentation will state how a caller is authenticated rather than assuming locality is sufficient.",
      ),
      R(
        "Errors are part of the contract",
        "A usable interface defines what a failure looks like. The reference will document error shapes alongside success shapes.",
      ),
    ],
    limitations: [
      "No endpoint, schema or version is published.",
      "No authentication mechanism is implemented.",
    ],
    related: ["/docs/developers/daemon/", "/docs/developers/schemas/"],
  },
  {
    slug: "/docs/developers/ipc/",
    title: "Inter-process communication",
    family: "developers",
    status: "CONCEPT",
    summary:
      "How the desktop application and the kernel process are intended to exchange work.",
    concepts: [
      R(
        "A boundary worth having",
        "Keeping the user interface and the geometry kernel in separate processes means a failure in one does not silently corrupt the other, and it makes the boundary testable.",
      ),
      R(
        "What the reference will cover",
        "Message shapes, ordering, cancellation, error propagation and what happens when one side dies mid-operation.",
      ),
    ],
    limitations: [
      "No message format or protocol version is published.",
      "No interoperability guarantee is made.",
    ],
    related: ["/docs/developers/daemon/", "/docs/developers/schemas/"],
  },
  {
    slug: "/docs/developers/file-formats/",
    title: "File formats",
    family: "developers",
    status: "CONCEPT",
    summary:
      "Format support as a versioned property rather than a marketing bullet.",
    concepts: [
      R(
        "Support is a versioned claim",
        "Saying a format is supported without naming the version makes the claim unfalsifiable. The reference will list formats against the release that verified them.",
      ),
      R(
        "Read and write differ",
        "Reading a format and writing it faithfully are different problems with different failure modes. The documentation will state which direction is supported for each format.",
      ),
    ],
    limitations: [
      "No supported-format list is published.",
      "No round-trip fidelity guarantee is made.",
    ],
    related: ["/docs/engineering/import-export/", "/docs/developers/schemas/"],
  },
  {
    slug: "/docs/developers/schemas/",
    title: "Schemas",
    family: "developers",
    status: "SCAFFOLD",
    summary:
      "Reserved for the published schema definitions behind the interfaces.",
    concepts: [
      R(
        "What it will contain",
        "Field names, types, required and optional status, units, defaults, and the version in which each field appeared.",
      ),
      R(
        "Why units belong in a schema",
        "A field called 'length' without a unit is an invitation to a silent factor-of-25.4 error. Units are intended to be part of the definition, not a convention.",
      ),
    ],
    limitations: [
      "No schema is published.",
      "No compatibility or migration policy is defined.",
    ],
    related: ["/docs/developers/local-api/", "/docs/developers/ipc/"],
  },
  {
    slug: "/docs/developers/examples/",
    title: "Examples",
    family: "developers",
    status: "SCAFFOLD",
    summary: "Reserved for worked examples against a released interface.",
    concepts: [
      R(
        "Why examples wait",
        "An example that cannot be run is documentation debt. Examples will be published against a specific release so that a reader can reproduce them.",
      ),
      R(
        "What it will contain",
        "Complete, runnable snippets with the version they target and the output they produce.",
      ),
    ],
    limitations: [
      "No example code is published.",
      "No sample output is available.",
    ],
    related: ["/docs/developers/", "/docs/developers/changelog/"],
  },
  {
    slug: "/docs/developers/changelog/",
    title: "Changelog",
    family: "developers",
    status: "SCAFFOLD",
    summary:
      "Reserved for the interface change history, starting from the first published release.",
    concepts: [
      R(
        "A changelog starts at the first release",
        "There is nothing to change yet, so there is nothing to log. The section will begin with the first published interface version.",
      ),
      R(
        "Breaking changes first",
        "The entry format will lead with what breaks, because that is what a reader needs to find quickly.",
      ),
    ],
    limitations: ["No release exists, so no changelog entry exists."],
    related: ["/docs/releases/", "/docs/developers/"],
  },

  /* ================= Platform ================= */
  {
    slug: "/docs/start/",
    title: "Start here",
    family: "platform",
    status: "SCAFFOLD",
    summary:
      "The entry point to the documentation, and an honest statement of why the guides are not written yet.",
    concepts: [
      R(
        "Why the guides are reserved",
        "Installation and first-project guides describe a specific build. ZylForge Engineering is under development with no published release, so writing those guides now would produce instructions nobody can follow.",
      ),
      R(
        "Where to go instead",
        "The conceptual articles explain the domain and the evidence position. The services documentation is the part that is actionable today, because the fabrication service does not depend on a software release.",
      ),
    ],
    limitations: [
      "No installation guide exists.",
      "No supported platform or version is published.",
    ],
    related: ["/docs/engineering/", "/docs/services/", "/releases/"],
  },
  {
    slug: "/docs/start/what-is-zylforge/",
    title: "What is ZylForge?",
    family: "platform",
    status: "CONCEPT",
    summary:
      "The relationship between ZylForge, its product lines and Zylvex Technologies Limited.",
    concepts: [
      R(
        "One company, several directions",
        "ZylForge is the engineering product direction of Zylvex Technologies Limited. ZylCode is a separate software-engineering direction, Learn covers education, and AERI is an initiative direction.",
      ),
      R(
        "Status differs by direction",
        "Engineering is in development, ZylCode is planned, Learn has an Android preview and a planned iOS direction, AERI is an initiative direction, and the fabrication service is the commercially actionable offer.",
      ),
    ],
    limitations: [
      "No direction is released for public download.",
      "ZylForge is not a separate corporation from Zylvex Technologies Limited.",
    ],
    related: ["/docs/start/", "/company/zylvex-technologies/", "/products/"],
  },
  {
    slug: "/docs/start/system-requirements/",
    title: "System requirements",
    family: "platform",
    status: "BLOCKED",
    summary:
      "Reserved until a release is approved, because requirements are a property of a specific build.",
    concepts: [
      R(
        "Requirements are version-specific",
        "A minimum operating system, memory figure or graphics capability is a statement about one build. Publishing it before that build exists would be inventing a number.",
      ),
      R(
        "What it will contain",
        "Supported operating-system versions, architecture, memory and storage minima, graphics requirements, and the exact build each figure was measured against.",
      ),
    ],
    limitations: [
      "No requirement of any kind is published.",
      "No hardware compatibility is claimed.",
    ],
    related: ["/docs/start/install-desktop/", "/docs/releases/"],
  },
  {
    slug: "/docs/start/install-desktop/",
    title: "Install the desktop application",
    family: "platform",
    status: "BLOCKED",
    summary: "Reserved until there is a signed build to install.",
    concepts: [
      R(
        "Why this page is deliberately empty",
        "An installation guide is a set of verified steps against a signed artefact. There is no published artefact, so any steps here would be fiction.",
      ),
      R(
        "What it will contain",
        "The download source, checksum, signature verification, platform-specific steps, first-run behaviour and the uninstall path.",
      ),
    ],
    limitations: [
      "No download is available.",
      "No signed build has been published.",
    ],
    related: ["/docs/start/system-requirements/", "/docs/releases/desktop/"],
  },
  {
    slug: "/docs/start/first-project/",
    title: "Your first project",
    family: "platform",
    status: "BLOCKED",
    summary:
      "Reserved for the first-run walkthrough, which requires a running build.",
    concepts: [
      R(
        "What it will contain",
        "A complete worked example from an empty project to a reviewed drawing, with the expected result of every step and the mistakes a new user is most likely to make.",
      ),
      R(
        "Why it waits",
        "A walkthrough that cannot be followed is worse than no walkthrough, because it teaches the reader to distrust the documentation.",
      ),
    ],
    limitations: [
      "No walkthrough exists.",
      "No screenshot on this site depicts a running ZylForge Engineering build.",
    ],
    related: ["/docs/start/", "/docs/engineering/concepts/"],
  },
  {
    slug: "/docs/releases/",
    title: "Releases",
    family: "platform",
    status: "BLOCKED",
    summary:
      "What a release record will contain, and why none is published yet.",
    concepts: [
      R(
        "What a release record contains",
        "A version identifier, the commit it was built from, the artefacts with their checksums, the platforms tested, the evidence produced and the known limitations.",
      ),
      R(
        "Why none is published",
        "Source work exists, but a release requires a signed artefact and verification evidence. Neither has been produced for publication.",
      ),
    ],
    limitations: [
      "No release, version or download exists for any product direction.",
      "No verification evidence has been published.",
    ],
    related: ["/docs/releases/desktop/", "/releases/", "/docs/evidence/"],
  },
  {
    slug: "/docs/releases/desktop/",
    title: "Desktop releases",
    family: "platform",
    status: "BLOCKED",
    summary: "Reserved for the desktop release history.",
    concepts: [
      R(
        "What it will contain",
        "Per-version artefact lists, checksums, signature status, supported platforms and the changes in each version.",
      ),
      R(
        "The current position",
        "Desktop work exists in the repository. Repository work is not a release, and no desktop artefact has been published.",
      ),
    ],
    limitations: [
      "No desktop release exists.",
      "No installer or checksum is available.",
    ],
    related: ["/docs/releases/", "/docs/start/install-desktop/"],
  },
  {
    slug: "/docs/releases/android/",
    title: "Android releases",
    family: "platform",
    status: "BLOCKED",
    summary: "Reserved for the Android release history.",
    concepts: [
      R(
        "What it will contain",
        "Version, minimum Android API level, device support, signing information and distribution channel.",
      ),
      R(
        "The current position",
        "An Android learning preview exists in source. No public distribution has been verified, and no store listing is claimed.",
      ),
    ],
    limitations: [
      "No Android release or store listing exists.",
      "No device verification has been performed.",
    ],
    related: ["/docs/learn/android/", "/docs/releases/"],
  },
  {
    slug: "/docs/releases/ios/",
    title: "iOS releases",
    family: "platform",
    status: "BLOCKED",
    summary: "Reserved for the iOS release history.",
    concepts: [
      R(
        "What it will contain",
        "Minimum iOS version, device support, signing and provisioning status, and the distribution channel.",
      ),
      R(
        "The current position",
        "The iOS direction is in development. No signed build has been verified, and no TestFlight or App Store availability is claimed.",
      ),
    ],
    limitations: [
      "No iOS release exists.",
      "No signed-runtime verification has been performed.",
    ],
    related: ["/docs/learn/ios/", "/docs/releases/"],
  },
  {
    slug: "/docs/evidence/",
    title: "Evidence",
    family: "platform",
    status: "CONCEPT",
    summary:
      "What counts as evidence on this website, and why a screenshot is usually not evidence.",
    concepts: [
      R(
        "Four kinds of claim, kept apart",
        "Source exists. A test passes. A runtime behaviour was observed. A product is available. These are four different statements, and moving between them requires different evidence each time.",
      ),
      R(
        "What does not count",
        "A passing website build is evidence about the website. A template is not a deliverable. A decorative render is not a capture. A slogan is not a specification.",
      ),
    ],
    limitations: [
      "No product claim on this site has reached runtime-verified status.",
      "Historical reports are dated leads, not current runtime artefacts.",
    ],
    related: [
      "/docs/evidence/claim-status/",
      "/evidence/",
      "/docs/evidence/known-limitations/",
    ],
  },
  {
    slug: "/docs/evidence/claim-status/",
    title: "Claim status",
    family: "platform",
    status: "CONCEPT",
    summary:
      "The vocabulary used to describe how far a claim has been established.",
    concepts: [
      R(
        "The eight publication statuses",
        "AVAILABLE_SERVICE, VERIFIED_DEVELOPMENT, BETA, PREVIEW, PLANNED, RESEARCH, RETIRED and UNVERIFIED. They describe publication position, not internal progress.",
      ),
      R(
        "Why most rows read UNVERIFIED",
        "UNVERIFIED means withhold the positive assertion, not that the work is absent. It is the honest position while a runtime artefact and its evidence are missing.",
      ),
      R(
        "PREVIEW and PLANNED",
        "PREVIEW describes educational or demonstration scope and never grants download availability. PLANNED describes intended work, not a delivery commitment.",
      ),
    ],
    limitations: [
      "No tracked claim has reached AVAILABLE_SERVICE, VERIFIED_DEVELOPMENT or BETA.",
      "Runtime-verified remains at zero.",
    ],
    related: ["/docs/evidence/", "/evidence/", "/docs/evidence/test-methods/"],
  },
  {
    slug: "/docs/evidence/test-methods/",
    title: "Test methods",
    family: "platform",
    status: "CONCEPT",
    summary:
      "What a reproducible test result has to include to be usable as evidence.",
    concepts: [
      R(
        "A result without a command is an anecdote",
        "A number is only evidence if someone else can produce it. The record needs the revision, the command, the environment and the raw output.",
      ),
      R(
        "A test file is not a passing test",
        "The existence of a test in a repository says nothing about whether it passes today. The distinction matters because test counts are the most commonly overstated claim in engineering marketing.",
      ),
    ],
    limitations: [
      "No test run is published as evidence for any product claim.",
      "No benchmark figure on this site is a measured result.",
    ],
    related: ["/docs/evidence/claim-status/", "/docs/evidence/"],
  },
  {
    slug: "/docs/evidence/known-limitations/",
    title: "Known limitations",
    family: "platform",
    status: "CONCEPT",
    summary:
      "The consolidated list of what this website does not claim and cannot yet show.",
    concepts: [
      R(
        "No product is available",
        "No desktop, Android or iOS product is released for public download, and no hosted account, cloud synchronisation or marketplace service is available.",
      ),
      R(
        "No verified capability figures",
        "No module count, test count, accuracy percentage, performance gain or benchmark result is published, because none has been verified for publication.",
      ),
      R(
        "Media is not evidence",
        "Illustrations on this site are generated concept or editorial media. They are not captures of a running product and are labelled accordingly.",
      ),
    ],
    limitations: [
      "This list is the limitation, not a caveat to it.",
      "Absence of a limitation here does not imply a verified claim elsewhere.",
    ],
    related: ["/limitations/", "/docs/evidence/", "/trust/"],
  },

  /* ================= Governance ================= */
  {
    slug: "/docs/security/",
    title: "Security",
    family: "governance",
    status: "CONCEPT",
    summary:
      "Trust boundaries for local work, optional connections and future hosted services.",
    concepts: [
      R(
        "Local and connected are different",
        "Work that runs on your machine and work that contacts a service have different exposure. The documentation will state which operations leave the device rather than describing the product as a whole.",
      ),
      R(
        "Claims that are not made",
        "No universal air-gapped operation, zero-telemetry guarantee or never-leaves-device assertion is made. Those are strong claims and they require a specific implementation review that has not been performed.",
      ),
      R(
        "Integrity versus approval",
        "A cryptographic seal can demonstrate that a file is unchanged. It does not approve a design and is not a certification.",
      ),
    ],
    limitations: [
      "No egress audit has been performed.",
      "No threat model or penetration test has been published.",
      "No security certification of any kind is claimed.",
    ],
    related: ["/docs/privacy/", "/trust/", "/docs/evidence/"],
  },
  {
    slug: "/docs/privacy/",
    title: "Privacy and data handling",
    family: "governance",
    status: "CONCEPT",
    summary:
      "What this website does with what you type, and what it does not do.",
    concepts: [
      R(
        "This website does not upload",
        "Forms on this site prepare a draft in your browser and, if you choose, open your mail client. No file upload path is commissioned, so nothing is transmitted by the page itself.",
      ),
      R(
        "Third-party requests",
        "The location map is not loaded until you ask for it, because loading it would disclose your IP address to a third party. The same reasoning governs any future embed.",
      ),
      R(
        "Retention",
        "A draft lives only in the browser tab until you copy, download or send it. The site sets a theme preference and a motion preference in local storage; nothing else is persisted.",
      ),
    ],
    limitations: [
      "Mailbox existence, routing and receipt handling are unverified.",
      "Retention and deletion policy for any received message is not published.",
      "No data-protection certification is claimed.",
    ],
    related: ["/legal/privacy/", "/docs/security/", "/contact/"],
  },
  {
    slug: "/docs/support/",
    title: "Support",
    family: "governance",
    status: "CONCEPT",
    summary:
      "How to get help, and what information makes a question answerable.",
    concepts: [
      R(
        "Lead with the version",
        "Almost every support question is version-specific. A question without a version, platform and expected-versus-observed result usually costs a round trip before it can be answered.",
      ),
      R(
        "What support cannot do",
        "Support cannot certify a design, approve a drawing or validate an analysis result. Those are engineering accountabilities, not service requests.",
      ),
    ],
    limitations: [
      "No support service level is published.",
      "No ticketing system or response-time commitment exists.",
    ],
    related: ["/docs/support/faq/", "/docs/support/report-a-bug/"],
  },
  {
    slug: "/docs/support/faq/",
    title: "Support FAQ",
    family: "governance",
    status: "CONCEPT",
    summary:
      "Short answers to the questions the documentation raises most often.",
    concepts: [
      R(
        "Is anything downloadable?",
        "No. No product direction has a published release. The fabrication service is the only commercially actionable offer on this site.",
      ),
      R(
        "Can I use the website images as product evidence?",
        "No. Illustrations and motion clips are generated concept or editorial media. They are not captures of a running build.",
      ),
      R(
        "Does the AI assistant connect to a model?",
        "No. It is a local source finder over published pages, with no provider commissioned behind it.",
      ),
    ],
    limitations: [
      "These answers describe the current candidate, not a future release.",
    ],
    related: ["/faq/", "/docs/support/"],
  },
  {
    slug: "/docs/support/troubleshooting/",
    title: "Troubleshooting",
    family: "governance",
    status: "SCAFFOLD",
    summary: "Reserved for the consolidated troubleshooting reference.",
    concepts: [
      R(
        "Why it is not written",
        "A troubleshooting reference is a list of observed failures with their causes. Without a released build there are no observed failures to document.",
      ),
      R(
        "What it will contain",
        "Symptom, likely cause, diagnostic step, resolution, and the version each entry was observed in.",
      ),
    ],
    limitations: [
      "No known-issue list exists.",
      "No error-code reference exists.",
    ],
    related: [
      "/docs/support/report-a-bug/",
      "/docs/engineering/troubleshooting/",
    ],
  },
  {
    slug: "/docs/support/report-a-bug/",
    title: "Report a problem",
    family: "governance",
    status: "CONCEPT",
    summary: "What to include in a report so it can actually be reproduced.",
    concepts: [
      R(
        "The minimum useful report",
        "Version and platform, the smallest case that fails, the exact steps, the expected result, the observed result, and any diagnostic output the build produces.",
      ),
      R(
        "Do not send confidential material",
        "There is no upload path on this website and no approved secure channel for drawings or models. A report should describe the problem, not attach the customer's geometry.",
      ),
    ],
    limitations: [
      "No bug tracker is published.",
      "No acknowledgement or response time is committed.",
    ],
    related: ["/docs/support/", "/contact/"],
  },
  {
    slug: "/docs/glossary/",
    title: "Glossary",
    family: "governance",
    status: "CONCEPT",
    summary:
      "The terms this documentation uses precisely, and what each one deliberately excludes.",
    concepts: [
      R(
        "Approval",
        "A recorded human decision that a specific artefact is acceptable for a stated purpose. It is not a green indicator in a user interface, and it is not software output.",
      ),
      R(
        "Evidence",
        "A reproducible artefact tying a claim to a revision, a command and an observed result. A screenshot is generally not evidence; a log with a command is.",
      ),
      R(
        "Release",
        "A named version built from a known revision, published as a signed artefact with its verification evidence. Source in a repository is not a release.",
      ),
      R(
        "Runtime-verified",
        "Observed on an installed build on a stated platform, with the observation recorded. Nothing on this site currently meets this bar.",
      ),
    ],
    limitations: [
      "Definitions describe intended usage, not implemented guarantees.",
    ],
    related: ["/docs/evidence/claim-status/", "/docs/engineering/concepts/"],
  },
];

export const DOC_BY_SLUG: Record<string, DocArticle> = Object.fromEntries(
  DOC_ARTICLES.map((a) => [a.slug, a]),
);

/**
 * Customer-facing guides.
 *
 * Publication is decided by `status`, not by whether prose exists:
 *
 *   CONCEPT / PLANNED — published. The article explains a domain and states
 *     what a published guide would have to contain. It asserts no product
 *     capability, so it can be published while the product is unreleased.
 *   SCAFFOLD — not published. The topic is reserved and the guide is unwritten.
 *   BLOCKED  — not published. The source or release version is not approved.
 *
 * The unpublished records remain in `DOC_ARTICLES` as the documentation
 * backlog. They are not routed, indexed or searchable, and every one of them is
 * a topic whose guide would have to describe a release, an install, a platform
 * requirement or a version history — none of which exists yet.
 *
 * Adding a slug here is only half the edit: `depth/docs.ts` must also carry
 * prose for it, or the route renders with no article body.
 */
const PUBLISHED_DOC_SLUGS = new Set([
  /* Services — the one family describable in the present tense */
  "/docs/services/",
  "/docs/services/job-pack-guide/",
  "/docs/services/input-checklist/",
  "/docs/services/deliverables/",
  "/docs/services/review-acceptance/",
  /* Engineering — concept articles */
  "/docs/engineering/",
  "/docs/engineering/concepts/",
  "/docs/engineering/workspaces/",
  "/docs/engineering/geometry/",
  "/docs/engineering/sketching/",
  "/docs/engineering/assemblies/",
  "/docs/engineering/materials/",
  "/docs/engineering/fea/",
  "/docs/engineering/cam/",
  "/docs/engineering/drawings/",
  "/docs/engineering/bom-cut-lists/",
  "/docs/engineering/reports/",
  "/docs/engineering/import-export/",
  "/docs/engineering/ai-assistant/",
  /* ZylCode */
  "/docs/zylcode/",
  "/docs/zylcode/projects/",
  "/docs/zylcode/agents/",
  "/docs/zylcode/memory-evidence/",
  "/docs/zylcode/providers/",
  "/docs/zylcode/security/",
  /* Learn */
  "/docs/learn/",
  "/docs/learn/android/",
  "/docs/learn/ios/",
  "/docs/learn/content-model/",
  "/docs/learn/ai-tutor/",
  /* AERI */
  "/docs/aeri/",
  /* Developers */
  "/docs/developers/",
  "/docs/developers/mcp/",
  "/docs/developers/daemon/",
  "/docs/developers/local-api/",
  "/docs/developers/ipc/",
  "/docs/developers/file-formats/",
  /* Platform: orientation and the evidence position */
  "/docs/start/what-is-zylforge/",
  "/docs/evidence/",
  "/docs/evidence/claim-status/",
  "/docs/evidence/test-methods/",
  "/docs/evidence/known-limitations/",
  /* Governance */
  "/docs/security/",
  "/docs/privacy/",
  "/docs/support/",
  "/docs/support/faq/",
  "/docs/support/report-a-bug/",
  "/docs/glossary/",
]);
export const PUBLISHED_DOC_ARTICLES = DOC_ARTICLES.filter((article) =>
  PUBLISHED_DOC_SLUGS.has(article.slug),
).map((article) => {
  // Depth prose lives with the rest of the depth content, keyed by slug, so
  // this file stays the record of each article's topic, family and status.
  const sections = docsDepthSections[article.slug];
  return sections ? { ...article, sections } : article;
});

/** The documentation landing page, which is not itself an article. */
export const DOCS_HOME = "/docs/";

export function articleFor(slug: string): DocArticle | undefined {
  return DOC_BY_SLUG[slug];
}
export function publishedArticleFor(slug: string): DocArticle | undefined {
  return PUBLISHED_DOC_ARTICLES.find((article) => article.slug === slug);
}

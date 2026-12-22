/**
 * Depth content for the ZylForge platform story and the capability inventory.
 *
 * This file carries the site's strongest differentiator and its most dangerous
 * material at the same time. The differentiator is the architecture: an AI
 * proposes, a typed operation describes, an approval gate decides, a
 * deterministic kernel executes, the result is measured, and the whole chain is
 * recorded. Almost nothing else in this category works that way, and it is
 * worth explaining properly.
 *
 * The danger is that architecture reads as capability. A diagram of a
 * verification stage implies that verification happens; a description of a
 * deterministic kernel implies that the kernel is finished. So every claim in
 * this file is attached to the state the engineering repository actually
 * records for it, and the states differ sharply between neighbouring items.
 *
 * The three states used, and their public meaning:
 *   - exercised on an installed build and measured: described as a capability
 *   - implemented and tested but not confirmed on an installed runtime:
 *     described as under active development, never as working
 *   - designed and intended: described as a direction
 *
 * Two specific prohibitions apply to this file and are honoured throughout:
 * no test count is published, because a count tracks a working tree rather
 * than a release and two dated records disagree; and the workplane system is
 * never described as production-ready, because its installed-runtime
 * verification did not complete and planar-face attachment is not implemented.
 */
import type { PageContent } from "../types";

export const platformDepth: PageContent[] = [
  {
    path: "/platform/",
    title:
      "The ZylForge platform: intent, approval, deterministic execution, evidence.",
    eyebrow: "Platform · Architecture and engineering method",
    description:
      "How ZylForge separates engineering intent from execution: a typed operation, an approval gate, a deterministic kernel, a measurement, and a provenance record of the whole chain.",
    action: "/capabilities/",
    sections: [
      {
        heading: "What the word platform means here",
        body: "ZylForge is not a single application with a feature list. It is a method for moving an engineering intention to a verified result, with a deterministic core and a recorded trail, and the parts of it exist to different degrees of completeness.",
        paragraphs: [
          "The method is what gives the platform its shape. An engineer states an intention. Something proposes an operation that would satisfy it. That operation is expressed in a typed, inspectable form rather than as free text. A person approves it. A kernel that does not improvise executes it. The result is measured. The measurement and the chain that produced it are recorded. The record is what a later reader can check.",
          "Each link in that chain exists because the previous one cannot be trusted alone. An intention without a proposed operation is a wish. A proposed operation without approval is an unowned decision. An approval without a deterministic execution is a promise. An execution without a measurement is an assertion. And a measurement without a record is an anecdote.",
          "The platform is also deliberately partial. Some of those links have been exercised end to end on a build that can be installed and the result measured; others are implemented and tested but have not been confirmed that way; others are designed and not built. This page describes the architecture, and the capability pages state which part is in which condition.",
          "It is worth saying what the platform is not, because the surrounding language is crowded. It is not a chatbot that draws things. It is not a cloud service. It is not a replacement for an engineer, and it does not attempt to make engineering decisions. It is an environment in which an engineering decision can be made, executed deterministically and recorded, so that the decision can be reviewed afterwards.",
        ],
      },
      {
        heading: "The chain, stage by stage",
        body: "Nine stages connect an engineering intention to an engineering artefact. The diagram below is the architecture; the sections that follow explain why each stage is where it is.",
        paragraphs: [
          "The chain runs from human intent, through an AI engineer that proposes rather than decides, into a typed engineering operation, past an approval gate, into a deterministic kernel, out as geometry and measurement, through a verification step, into an evidence record, and finally to an artefact that carries its own history.",
          "The order is not arbitrary. Approval sits before execution because an unapproved execution cannot be withdrawn. Execution sits before measurement because a measurement of nothing is meaningless. Measurement sits before verification because verification is the judgement that the measurement met the intention. And evidence sits last because it describes everything before it.",
          "The two stages that most distinguish the architecture from conventional tooling are the typed operation and the approval gate. A typed operation is inspectable before it runs, which means a person can read exactly what is about to happen. An approval gate is a real decision point rather than a confirmation dialog, which means a person is accountable for it.",
          "Read the diagram as a description of intent rather than of delivery. It is what the platform is built to do. Where a stage has been exercised on an installed build, the capability pages say so, and where it has not, they say that instead.",
        ],
      },
      {
        heading: "Why a deterministic kernel is the foundation",
        body: "Everything above the kernel is a proposal. The kernel is where a proposal becomes geometry, and it does so by the same rules every time, which is the property that makes the rest of the chain worth building.",
        paragraphs: [
          "A deterministic kernel produces the same result from the same input, on any machine, at any time. That is a modest-sounding property with large consequences. It means a model can be regenerated from its recorded features rather than stored as an opaque blob. It means a result can be reproduced by a reviewer who was not present. It means a failure is a property of the input rather than of the moment.",
          "The alternative is a system whose results depend on accumulated state. A model that only exists as a snapshot cannot be regenerated, so a change means rebuilding rather than re-running, and a reviewer has nothing to reproduce. The snapshot still works, but it works as a picture rather than as a record of reasoning.",
          "The kernel used here is built on Open CASCADE, the long-established open-source geometry kernel, and it runs in an isolated worker rather than in the interface process. The isolation matters: a geometry operation that fails or crashes takes down the worker rather than the session, and a failed operation cannot corrupt the document it was operating on.",
          "Determinism is also what makes the failure cases informative. When the kernel rejects a profile, it rejects it for a stated geometric reason, and that reason is recorded. A rejection that can be explained is a design constraint the user can work around; a rejection that cannot is a support ticket.",
        ],
        links: [
          ["Current engineering capability", "/capabilities/"],
          ["CAD and geometry", "/products/zylforge-engineering/cad/"],
        ],
      },
      {
        heading: "The AI engineer proposes; it does not decide",
        body: "The AI engineer exists to close the gap between how an engineer describes a task and how a kernel needs it expressed. It is an interpreter of intent, not an authority on engineering.",
        paragraphs: [
          "The work it does is translation. An engineer says what they want in the language of the task, and the AI engineer proposes the operation that would achieve it: which operation, against which target, with which profile and which parameters. The proposal is expressed as a typed operation, which means it can be read before it runs and rejected without consequence.",
          "That boundary is the point. A model that decides is a model whose mistakes are engineering decisions, and a model whose proposals are typed and approved is a model whose mistakes are visible before they matter. The second is useful in engineering; the first is not, however capable it becomes.",
          "The AI engineer is also given project context rather than being asked to work blind. It can see the document it is proposing against, which is what allows it to name a target feature rather than asking the user to type an identifier. Context is what turns a plausible proposal into an applicable one.",
          "What it does not do is execute anything. It has no path to the kernel that does not pass through the approval gate, and that is an architectural property rather than a policy. A proposal that has not been approved is data, not a command, and the distinction is enforced by the shape of the system rather than by a rule someone could forget.",
        ],
        links: [
          ["AI-assisted engineering", "/products/zylforge-engineering/ai/"],
          ["Data boundaries", "/trust/"],
        ],
      },
      {
        heading: "The typed operation, and why it is inspectable",
        body: "An operation in ZylForge is a data structure with named fields and a defined meaning, not a sentence and not a script. That is what makes it possible to review a proposed change before it happens.",
        paragraphs: [
          "A typed operation names what it will do and what it needs. For a cut, that means the target body, the profile that defines the cut, and the depth vector. Each field is validated before the operation is planned, so an operation with a missing target or a non-finite depth is rejected before it reaches the kernel rather than failing inside it.",
          "Inspectability has a second benefit: the operation can be recorded. Because it is structured data, it can be written into the document and replayed later. That is how a model is regenerated from its features, and it is why reopening a saved document reproduces geometry rather than loading a picture of it.",
          "It also makes the operation reviewable by someone other than the person who proposed it. A reviewer can read the fields, see what the operation would do, and disagree with a specific value rather than with the whole idea. That is a materially different review from one conducted over a rendered result.",
          "The constraint this creates is real and worth stating. Operations that have not been typed cannot be approved in this way, so the platform's coverage of modelling operations is exactly the set of operations it has defined. That set is smaller than a mature CAD package's, and the capability pages list where it currently stands.",
        ],
      },
      {
        heading: "The approval gate",
        body: "Approval is a stage in the architecture rather than a courtesy. It is where an engineering decision acquires an owner, and it is placed before execution because execution is the point after which the decision cannot be undone.",
        paragraphs: [
          "A proposed operation is shown, not performed. The person reviewing it sees what will happen, what the expected result is, and what the operation will act on. Approving it is a decision to proceed; rejecting it is a decision not to, and a rejection is recorded as a rejection rather than discarded.",
          "The gate is also where the expected result is stated in advance. A cut that is expected to remove a known volume is proposed with that volume named, so that the approval is of a predicted outcome rather than of a command. When the operation runs, the measured result is compared against the expectation, and a divergence is visible rather than absorbed.",
          "This is the stage that most clearly separates the platform from a tool that executes whatever it is asked. A tool with no gate can be faster, and it can also produce a change nobody decided to make. In engineering the second is not a trade worth making, because the cost of an unowned change is paid much later than the cost of a confirmation.",
          "The approval gate is implemented and exercised in the work that has been recorded, and it is described on the capability pages as under active development rather than as a finished feature. The architecture places it centrally; the current coverage of it is narrower than the architecture implies, and the capability pages are where that is stated.",
        ],
      },
      {
        heading: "Measurement, and why a result is not an answer",
        body: "An operation completing is evidence that the kernel did not error. It is not evidence that the result is what was intended. Measurement is the stage that closes that gap, and it is deliberately separate from execution.",
        paragraphs: [
          "The measured quantities are the ones that answer the question that was asked. For a material-removal operation that is usually volume, because volume is what the intention was about: remove this much material from this body. Measuring it and comparing it against the expectation is what turns a completed operation into a checked one.",
          "Measurement also exposes the difference between what the kernel produced and what the interface is showing. Those can diverge, and when they do it is a defect rather than a subtlety. A platform that measures independently of the display can detect that divergence; one that reads its own display cannot.",
          "The measurement is recorded with the operation that produced it, which is what makes the chain auditable. A later reader can see the input, the operation, the predicted result and the measured result together, rather than inferring any of them from a final shape.",
          "What measurement does not do is decide whether the result is acceptable. Acceptability is a judgement about the engineering requirement, and it belongs to a person. Measurement supplies the number that the judgement is made against, and conflating the two would be exactly the kind of substitution this platform is built to avoid.",
        ],
      },
      {
        heading: "Provenance and evidence",
        body: "The platform records what happened at the boundaries of an operation. The record is local, structured and deliberately narrow, and its purpose is to make a later question answerable.",
        paragraphs: [
          "The events recorded are the ones that describe a decision chain: an intention received, an operation approved or rejected, an operation executed, a measurement produced, an artefact saved, an artefact reopened, a verification started and its result. Each carries the session and build it belongs to, so that a record made today can be told apart from one made against a different build.",
          "The sink is a local structured log rather than a network service. That is a design choice rather than a limitation: engineering records belong with the engineering work, and sending them elsewhere would create a data boundary the platform does not need. It also means the record is inspectable by the person who made it, without an account and without a service being available.",
          "One property is worth stating precisely because it is easy to overstate. The telemetry emitter will not record a verification as passed for work that was skipped, mocked or simulated. That is a property of the emitter, and it is a narrow property: it says the record does not claim a pass for work that did not run. It is not a general guarantee about every code path in the product.",
          "What is deliberately absent is equally important. No provider credential, API key or authentication token is written into an event, and the telemetry path cannot corrupt the engineering document it is describing. A record that damaged the work it was recording would be worse than no record, so the write is best-effort by design.",
        ],
        links: [
          ["Evidence and provenance", "/evidence/"],
          ["What each status label means", "/evidence/"],
        ],
      },
      {
        heading: "What is exercised today, and what is not",
        body: "The architecture above is the whole platform. The part of it that has been exercised on an installed build and measured is much narrower, and this section states the difference without dressing it up.",
        paragraphs: [
          "A cut-extrude operation has been carried out end to end on an installed build and its result measured. A plate was modelled, material was removed by a boolean subtraction, the predicted volume was stated before execution, and the measured volume matched. The model was then saved, reopened and regenerated from its recorded features, and the geometry came back. Undo and redo were exercised against the saved document and the feature count changed as expected.",
          "The same work produced an honest failure worth recording. A second cut, attempted with a profile anchored at the origin, was rejected by the kernel for a stated geometric reason. The rejection was recorded rather than retried, and it identifies a real limitation: profiles that sit flush with a boundary produce a degenerate boolean, and the current profile definition has no origin offset.",
          "The sketch tool and the workplane architecture are implemented and tested in the repository, and their installed-runtime confirmation has not been completed. The workplane work covers base and offset planes with sketch attachment and deterministic regeneration; attachment to a planar face is not implemented. Neither should be read as a working feature on this site.",
          "Everything beyond that is direction. Revolve, hole, shell, patterns, mirror, sweep and loft are roadmap items, and a roadmap item is not a feature however much code surrounds it. The capability page is where each of these is listed with the state it is actually in.",
        ],
        links: [
          ["Capability inventory", "/capabilities/"],
          ["Release status", "/releases/"],
          ["Known limitations", "/limitations/"],
        ],
      },
      {
        heading: "What this page does not establish",
        body: "A closing statement of what the architecture described above does not prove about the product.",
        paragraphs: [
          "It does not establish that the platform is available. There is no installer, no account and no release, and nothing on this page should be read as an invitation to download something. The platform is described because it is being built, and a description of an architecture is not a distribution.",
          "It does not establish that a stage described in the architecture is implemented. The chain is the design. Two of its stages have been exercised on an installed build, several are implemented and awaiting that confirmation, and some are planned. The architecture is uniform and the state is not, and treating the diagram as a status report would be the central misreading of this page.",
          "It does not establish a performance figure, a benchmark, a test count or a comparison against any other tool. None is published anywhere on this site, because a number measured against a working tree is not a statement about a release, and the site would rather state a state than a figure it cannot defend.",
          "It does not establish that the approach is correct. The argument for a deterministic kernel, a typed operation and an approval gate is made here on engineering grounds, and it is an argument rather than a result. A reader is entitled to weigh it against a different approach, and the pages that state what has been measured are the ones that should inform that weighing.",
        ],
        links: [
          ["Capability inventory", "/capabilities/"],
          ["Roadmap direction", "/roadmap/"],
          ["Contact", "/contact/"],
        ],
      },
    ],
  },
  {
    path: "/capabilities/",
    title:
      "Capability inventory: what is exercised, what is developing, what is planned.",
    eyebrow: "Platform · Capability and state",
    description:
      "An honest inventory of ZylForge engineering capability, separated into what has been exercised on an installed build, what is implemented and awaiting that confirmation, and what is direction only.",
    action: "/platform/",
    sections: [
      {
        heading: "How to read this page",
        body: "This page lists engineering capabilities against the state each one is actually in. The states are not a ranking and they are not a schedule. They answer one question: what has been shown, and how.",
        paragraphs: [
          "Three states appear. A capability that has been carried out on an installed build, with its result measured and recorded, is described as exercised. A capability that is implemented and tested in the repository, but has not been confirmed that way, is described as under development. A capability that is designed and intended but not built to a standard that could be shown is described as a direction.",
          "The distinction between the first two is the one that matters most, and it is the one most often collapsed. Code existing, a test passing and a control rendering in an interface are all facts about a repository. None of them is a fact about a product a user could install. Where a capability is in the second state, this page says under development rather than working, and it does so on purpose.",
          "No count of tests, operations or features appears on this page. A count is itself a claim, it tracks a working tree rather than a release, and two dated records of the same suite can disagree without either being wrong. A reader who wants to weigh the engineering should weigh the described behaviour and its stated evidence, not a number.",
          "Read the page as an inventory rather than a prospectus. It is written for someone deciding whether the direction is credible, and the useful thing it offers is a clear boundary between the part that has been demonstrated and the part that has not.",
        ],
      },
      {
        heading: "Exercised on an installed build",
        body: "Two capabilities have been carried out end to end on a build that can be installed, with the results measured rather than described. These are the only two the site presents as behaviour rather than as direction.",
        paragraphs: [
          "The first is deterministic material removal. A plate was modelled, a profile was defined, and a cut was executed as a boolean subtraction in the geometry kernel. The expected volume was stated before the operation ran and the measured volume matched it. The operation was then authored as a feature, saved, and the document reopened, at which point the model was regenerated from its recorded features and the geometry returned.",
          "The same work continued through undo and redo, exercised against the saved document rather than against the interface, and the feature set changed as expected at each step. A second save and reopen confirmed that the state after the redo was the state that persisted. That sequence is the reason this capability is described as exercised: the whole chain ran, and each link produced a recorded result.",
          "The second is provenance recording. Structured events were emitted at the boundaries of the operations above, carrying the session, the build and the outcome. The record was flushed to a local structured log and inspected. A verification event is not emitted for work that was skipped, mocked or simulated, which is the property that makes the record worth keeping.",
          "Both of these are narrow. Material removal covers the operations that have been defined and exercised, not every geometry operation a CAD user might expect. Provenance records the boundaries that have been instrumented, and the log is flushed on an explicit call rather than continuously. Narrow and measured is the position this page describes; broad and unverified is the position it avoids.",
        ],
      },
      {
        heading: "Under active development",
        body: "These capabilities are implemented and tested in the repository. None of them has been confirmed on an installed build, and none of them is described anywhere on this site as a working feature.",
        paragraphs: [
          "The 2D sketch tool produces constrained line geometry: a rectangle becomes four line entities with the coincident and horizontal or vertical constraints that make it a rectangle rather than four unrelated lines. It is implemented and exercised by automated tests in the repository. Its confirmation on an installed build has not been completed, and sketch-level undo and redo within the canvas is not implemented at all.",
          "The sketch solver resolves lines and circles against the common constraint set: horizontal, vertical, coincident, parallel, perpendicular, distance, equal length, fixed point, angle, radius and diameter. Circle support was completed in the interface layer that carries a sketch to the solver. Arcs and splines are a documented gap: the canvas can draw them and the kernel cannot solve them, and the difference is recorded rather than hidden. Tangency in the kernel is simplified, and it should not be presented as full line-to-circle tangency.",
          "The workplane architecture provides geometric base and offset planes with sketch attachment and deterministic regeneration. A profile attached to a plane is baked to plane-local coordinates when the operation is planned, and the attachment is re-checked during regeneration so that a tampered document is rejected rather than silently rebuilt. Planar-face attachment, which is what most users mean by a workplane, is not implemented; only base and offset planes exist.",
          "The AI engineer interprets an engineering intention and proposes a typed operation against the current document. It is implemented and commissioned to a point, and it remains dependent on provider configuration. Multimodal or image understanding is not confirmed: it is untested without a real multimodal provider journey, and it is therefore not advertised anywhere on this site.",
        ],
        items: [
          "2D sketch tool: constrained line geometry, implemented and tested, installed-build confirmation outstanding",
          "Sketch solver: lines, circles and the common constraint set; arcs and splines are a documented kernel gap",
          "Workplanes: base and offset planes with sketch attachment and deterministic regeneration; planar-face attachment not implemented",
          "AI engineer: interprets intent and proposes a typed operation; provider-dependent, multimodal not confirmed",
        ],
      },
      {
        heading: "Planned direction",
        body: "These are directions rather than features. They are listed so that a reader can see the shape of the intended coverage, and they are listed without dates because no date on this site would be a commitment anyone could hold.",
        paragraphs: [
          "The modelling operations that are planned include revolve, hole, shell, patterns, mirror, sweep and loft. Each is a standard operation in parametric modelling and each requires the same treatment as the cut that has been exercised: a typed definition, validation before planning, an approval step, a deterministic execution and a measurement.",
          "An expanded sketch solver is also direction. The specific items are arc support in the kernel, spline handling, tangency that reflects real line-to-circle geometry rather than a simplified parallel-at-endpoint approximation, and solver diagnostics that report whether a sketch is under-, well- or over-constrained. The interface already reports constraint state; the kernel does not yet return the same analysis.",
          "Beyond geometry, the directions include expanded persistence, broader import and export coverage with per-format caveats, and the propagation of the provenance record to more of the operation boundaries than are currently instrumented. Each of these is an extension of something that exists rather than a new architecture.",
          "The honest framing for all of it is that a planned operation is not a partially available one. There is no sense in which a user can revolve something today, and a page that listed these alongside exercised capabilities without separating them would be the kind of document this site exists to avoid producing.",
        ],
      },
      {
        heading: "Persistence: what survives, and what does not",
        body: "Persistence is where a model stops being a session and becomes a document. The behaviour here has been exercised, and it has limits that are documented rather than smoothed over.",
        paragraphs: [
          "A document saves its features rather than its geometry. On reopen, the model is regenerated from the recorded features by the kernel, which is why a reopened document shows real geometry rather than a stored picture, and why the regeneration takes measurable time rather than none.",
          "The exercised sequence covered save, reopen, regenerate, mutate, undo, redo, save again and reopen again. The feature count changed as expected at each stage and the persisted state matched the state that was displayed. That is a strong result for the operations involved, and it is bounded by them.",
          "Two limits are worth stating. Undo history does not survive a reopen, because regeneration resets the undo stack; that is a design consequence rather than a defect, and it constrains what can be verified after a document is closed. And selection state does not fully survive regeneration, because face identifiers are regenerated rather than preserved, so a saved selection can refer to a face that no longer exists under that identifier.",
          "A further limit is user-visible and worth knowing. Bodies created through a primitive path do not become features, so they are not replayed on reopen; only authored features are. The behaviour is intended and it is also undiscoverable from the interface, which is why it is written down here rather than left for a user to find.",
        ],
      },
      {
        heading: "Import and export",
        body: "Interchange is the capability that decides whether the platform can sit inside an existing workflow, and it is also the one where the gap between a file opening and a model surviving is widest.",
        paragraphs: [
          "STEP is the interchange format the platform is built around for solid geometry, and the modelling work described on this page operates on geometry that originates in that representation. A file opening successfully is the first requirement rather than the standard, because translation can lose small features, merge faces or alter topology in ways that are invisible at a glance and consequential later.",
          "The honest position on interchange coverage is that it is version-specific and format-specific, and that a website is the wrong place to state it. What a release supports is a property of that release, and the release record is where the statement belongs, because that is the only place it can stay true across versions.",
          "The practical test for any interchange workflow is a fixture: a small set of known files, exported and re-imported on the version in use, with the results compared against the source. That set is what tells a team the real coverage of its tool rather than the advertised coverage, and it is worth building before a workflow depends on it.",
          "Export for downstream use, whether that is drawing generation, analysis preparation or manufacturing output, carries the same caveat. The geometry travelling out is the geometry that was present, and what a downstream consumer does with it depends on what the format preserves rather than on what the source model contained.",
        ],
        links: [
          [
            "Import and export documentation",
            "/docs/engineering/import-export/",
          ],
          ["CAD and geometry", "/products/zylforge-engineering/cad/"],
        ],
      },
      {
        heading: "Verification and evidence, as capabilities",
        body: "Verification and evidence are described in the architecture as stages. On this page they are listed as capabilities, with the state each is actually in.",
        paragraphs: [
          "Verification, in the sense the platform uses it, is the comparison of a measured result against a stated expectation. It is exercised for the operations that have been measured: an expected volume is named before the operation, the operation runs, the measured volume is compared, and the comparison is recorded. It is not a general verification framework that covers every operation, and it should not be read as one.",
          "Evidence, in the sense of a retained record of a chain, is exercised at the boundaries that have been instrumented: intention, approval or rejection, execution, measurement, save, reopen and verification. The record is local and structured, and it carries the session and build it belongs to so that records from different builds can be told apart.",
          "What is not yet a capability is the broad application of either. Most modelling operations have no verification step because they have not been implemented, and most boundaries have no event because they have not been instrumented. The parts that exist are real and narrow, and the page states the narrowness rather than generalising from it.",
          "There is a reason to describe these as capabilities rather than features. A capability can be partial and still be useful, whereas a feature is either present or absent. The verification and evidence work here is partial and useful: it covers the operations it covers, and it makes those operations reviewable in a way that nothing else on the platform does.",
        ],
        links: [
          ["Evidence and provenance", "/evidence/"],
          ["Test methods documentation", "/docs/evidence/test-methods/"],
        ],
      },
      {
        heading: "What is not claimed anywhere on this site",
        body: "A list of the things this site does not claim, kept here because the boundary is easier to check when it is written down in one place.",
        paragraphs: [
          "No released product. There is no installer, no download, no account and no trial, and no capability on this page is offered as something a visitor can use today. The engineering direction is in development, and the site says so on its first page rather than in a footnote.",
          "No certified or accredited engineering result. Nothing here establishes that a calculation is correct in general, that a model is manufacturable, that a design is safe or that any output conforms to any standard. A kernel operation completing is evidence that the kernel did not error, and that is the whole of what it establishes.",
          "No benchmark, performance figure, accuracy percentage or comparison against another tool. Claims of that kind require a reproducible measurement against a named build, and this site does not publish one because it does not hold one it could defend.",
          "No autonomous engineering. The AI engineer proposes and a person approves, and nothing in the architecture is designed to remove the person from the decision. Where a future release changes that balance, the change would have to be described here before it could be relied on.",
        ],
        links: [
          ["Known limitations", "/limitations/"],
          ["Release status", "/releases/"],
          ["Evidence standard", "/evidence/"],
        ],
      },
      {
        heading: "What this page does not establish",
        body: "A closing statement of what this inventory does not prove.",
        paragraphs: [
          "It does not establish a schedule. Nothing on this page implies when a capability in development would be confirmed or when a planned direction would be built. Directions move when the work moves, and a page that named a date would be making a promise on behalf of work that has not been done.",
          "It does not establish that a capability described as under development will behave as described when it is exercised on an installed build. Implemented and tested is a real state and it is not the same as confirmed. Some of the work currently in that state will behave as expected and some of it will not, and the second category is the reason the first is not described as working.",
          "It does not establish the completeness of the list. The inventory covers the capabilities that have been described on this site and the state each is in. It is not a complete specification of the platform, and the absence of an item from this page should not be read as a statement that the item does not exist.",
          "It does not establish that the states are permanent. A capability moves between states when evidence moves, and the movement is the point of keeping the states separate. What will not change is the habit of stating the state, whatever it reads.",
        ],
        links: [
          ["The platform architecture", "/platform/"],
          ["Roadmap direction", "/roadmap/"],
          ["Contact", "/contact/"],
        ],
      },
    ],
  },
];

/**
 * Depth content for the /products/ cluster.
 *
 * Eleven routes: the family directory, the Platform & MCP direction, the
 * comparison, the five Engineering capability pages and the three ZylCode
 * directions. The five capability pages already carried six substantive
 * sections each; those are preserved verbatim here and extended with new
 * sections rather than replaced, and each keeps its closing statement of what
 * the page does not establish.
 *
 * The claim discipline is the same as the rest of the site and it is tighter
 * here, because product pages are where overclaiming happens by default.
 * Engineering is in development, ZylCode is planned, Learn is an educational
 * preview and Services are human-delivered. Nothing below promises a release,
 * a download, a price, a date, a benchmark, a certification, a machine support
 * list or a live integration, and no example presents invented output as a
 * measured result.
 */
import type { PageContent } from "../types";

export const productsDepth: PageContent[] = [
  {
    path: "/products/",
    title: "Four connected directions, each with its own evidence.",
    eyebrow: "Products · Family directory",
    description:
      "The ZylForge family in one place: Engineering, ZylCode, Learn and the Platform direction, each with its own audience, its own current state and its own honest next step.",
    status: "UNVERIFIED",
    action: "/products/compare/",
    sections: [
      {
        heading: "What a product directory has to do",
        body: "A product directory exists to answer three questions quickly: what each direction is for, who it is for, and what state it is actually in. It is a map rather than a brochure, and its usefulness depends on it refusing to blur the difference between a plan and a product.",
        paragraphs: [
          "Most software directories fail in a specific way. They present every item with the same visual confidence, so a shipped feature and a sketched intention look identical at a glance. The visitor reads the layout as a statement about availability, and the directory has misled them without writing a single false sentence.",
          "This directory is built the other way around. Each direction carries its status next to its name, and the status vocabulary is deliberately small. Engineering is in development. ZylCode is planned. Learn is an educational preview. The Platform direction is planned and carries no published capability at all. Those four sentences are the most important content on this page.",
          "The sections below expand each one. Every direction ends with a next step that is honest about what that step can produce today, and several of them end with reading rather than doing, because there is nothing yet to do.",
        ],
        items: [
          "What each direction is intended to do, in one paragraph",
          "Who each direction is written for",
          "The current state of each direction, stated plainly",
          "A next step that does not imply availability",
        ],
      },
      {
        heading: "The four directions and the state each one is in",
        body: "Four directions are described on this site, and they sit at four different points. Treating them as one product with one status would be the single most misleading thing this page could do.",
        paragraphs: [
          "ZylForge Engineering is a desktop design and review direction, and it is in development. There is no download, no release date and no published build. Its capability pages describe the scope a release would have to cover rather than a feature set that exists.",
          "ZylCode is a planned software-development direction built around understanding a project, inspecting a change and retaining evidence. Planned means exactly that: no build is offered, and its pages describe an intended sequence rather than an observed one.",
          "ZylForge Learn is an educational preview. A small set of web lessons is published and can be read now; they are teaching material and not an engineering authority. The Platform direction is planned and currently makes no capability claim of any kind.",
          "Services are different in kind again. They are human-delivered work that begins with a scope review, and they are the only part of this family a visitor can engage with today.",
        ],
      },
      {
        heading: "How to read a status label on a product page",
        body: "A status label is a claim about maturity, and it deserves the same care as any other claim on the site. The vocabulary is small on purpose, and each label describes one surface only.",
        paragraphs: [
          "Unverified means the direction exists as work but no route has passed the evidence review needed to raise it. Planned means it is described as an intention and nothing is offered. Preview means a limited, labelled educational surface is published and nothing beyond it should be inferred.",
          "The labels do not travel. A preview status on a lesson does not make the surrounding product a preview release, and a planned direction does not inherit credibility from an in-development one. Each label is attached to one surface and describes only that surface.",
          "The most common misreading is to treat a label as a stage in a countdown. A status describes the present rather than promising a future. Nothing in the vocabulary implies that a direction is close to release, or that a release is even being prepared.",
        ],
      },
      {
        heading: "ZylForge Engineering: a direction in development",
        body: "ZylForge Engineering is the design and review direction: geometry, analysis, manufacturing preparation, drawings and an assistant, organised around the record a workshop needs.",
        paragraphs: [
          "The organising idea is that a model is one part of a chain running from a requirement to a reviewed handoff. A shape on its own settles very little. The chain matters because the expensive failures in engineering work usually happen between the stages rather than inside them.",
          "Its five capability pages cover geometry, analysis, manufacturing preparation, drawings and ZylMind. Each describes the scope a release would have to cover and the limits a reviewer would have to test. None describes a shipped operation, and none carries an accuracy figure, a format guarantee or a machine support list.",
          "Engineering is in development. There is no download, no version to name and no release date. The honest next step is to read the capability pages for the limits they state, or to use the human Services route if you have fabrication documentation work today.",
        ],
      },
      {
        heading: "ZylCode: a planned software direction",
        body: "ZylCode is the software-development side of the family, described as a workflow rather than a feature list: understand, plan, build, run, inspect, repair, verify and retain evidence.",
        paragraphs: [
          "The emphasis is on a reviewable result. A change that compiles is not the same as a change that is understood, and a passing check is not the same as a complete journey. The workflow pages make that distinction repeatedly because it is the one that matters most in software work.",
          "ZylCode is planned. No build is available, no installer exists and no integration is offered. Its three pages, covering the workflow, repository intelligence and agents, describe intended behaviour and the boundaries that behaviour would need rather than behaviour that has been observed.",
          "A visitor reading ZylCode should treat every sentence as a design intention. That is not a weaker form of writing; it is the accurate one for a direction at this stage.",
        ],
      },
      {
        heading: "ZylForge Learn: an educational preview",
        body: "ZylForge Learn is the educational direction, and it is the only product surface on this site where something can actually be read today: a small set of worked web lessons.",
        paragraphs: [
          "The lessons are written to be checkable. Each states its units, works an example, offers practice and explains what the material cannot establish. They are deliberately not an engineering authority, and no lesson approves a part for manufacture.",
          "The mobile directions are separate. Android and iOS have their own development and distribution boundaries, and nothing in the web lessons implies that a mobile build is available. There is no store listing, no invitation and no release date.",
          "Learn is an educational preview, and its next step is to read a lesson rather than to install anything.",
        ],
      },
      {
        heading: "The Platform direction, and why it has no capability claim",
        body: "The Platform direction covers how ZylForge surfaces might connect to development and engineering tooling, including a possible MCP relationship. It is planned and makes no capability claim today.",
        paragraphs: [
          "That restraint is deliberate rather than merely cautious. Platform and integration claims are the easiest to make and the hardest to verify. A published protocol endpoint, a live integration and an agreed API contract are all things a reader can check; a diagram is not.",
          "No MCP server is published. No integration is live. No API contract has been agreed, and no daemon, local API or cloud boundary has been specified. The Platform page describes a direction and lists the questions that would have to be answered before any of those statements changed.",
          "Until then, the honest description is that the platform is an intention, and the developer-facing material on this site is a statement of scope rather than a specification.",
        ],
      },
      {
        heading: "Services sit beside the products rather than inside them",
        body: "ZylForge Services are human-delivered. They are not a product tier, a support plan or a licence, and they do not become available because a product direction exists.",
        paragraphs: [
          "The current offer is fabrication documentation work that begins with a scope review. A person reviews the inputs, agrees what will be produced and confirms timing after scope rather than before it. That review is the service, not a formality in front of it.",
          "Keeping Services separate from the product family matters for honesty. A visitor who needs a bill of materials today should not be told to wait for a product that has no release date, and a visitor reading about a planned product should not be sold a service as though it were the product.",
          "The next step for Services is an enquiry that describes a specific job. The next step for a product is to read its status and limits. Those are different actions, and this site keeps them apart.",
        ],
      },
      {
        heading: "Choosing a starting point without a feature table",
        body: "There is no feature comparison on this page, and that is a decision rather than an omission. A feature table would imply that the features are comparable, and for most of this family they are not established yet.",
        paragraphs: [
          "What can be compared honestly is intended purpose and current state. A geometry direction is for settling design questions. A software direction is for changing a codebase with evidence. An educational preview is for learning a concept. Human services are for producing a document about a real job.",
          "Those are different jobs, and a visitor usually knows which one they have. The comparison page takes the same position: it compares purpose and status, and it says plainly that it does not compare capabilities.",
          "If you are unsure which direction matches your work, the useful question is what you need to end up holding: a model, a change with evidence, an understanding, or a document. The answer usually names the direction on its own.",
        ],
      },
      {
        heading: "What a product page can and cannot tell you",
        body: "A product page on this site can tell you what a direction is for, who it is for and what state it is in. It cannot tell you whether a specific operation works, because that is a question for a release record.",
        paragraphs: [
          "That division is deliberate. Capability claims need a named build, a source, a test and a runtime observation. A website is not a release record, and a page that stated an accuracy figure or a format guarantee without that evidence would be the exact failure this site is built to avoid.",
          "So when a capability page describes an operation, read it as a description of scope: what the operation would have to declare, how it could fail, and what a reviewer should test. That is useful information, and it is honestly labelled.",
          "The moment a real release exists, the evidence belongs in a release record and the page can point at it. Until then, the absence of a claim is the accurate content.",
        ],
      },
      {
        heading: "How the four directions relate to each other",
        body: "The four directions are not four products competing for the same job. They address different stages of engineering and software work, and understanding how they relate is more useful than comparing them.",
        paragraphs: [
          "Engineering is the physical-design side: a requirement becomes a model, the model is analysed and prepared for manufacture, and the result is handed to a workshop as documents. ZylCode is the software side: a change is understood, made, checked and evidenced. Learn sits underneath both, teaching the reasoning that either kind of work depends on.",
          "The Platform direction is different in kind. It is not a fourth product but a question about how the others connect, to each other and to external tooling. That is why it carries no capability claim: a connection has nothing to connect until the surfaces exist.",
          "Services are the human path through the same territory. Where a product direction is in development, a person can still prepare fabrication documentation, which is why Services sit beside the family rather than at the end of it.",
          "None of this establishes that any direction is available. It describes how the parts of the family are meant to fit, which is useful for orientation and is not a claim about readiness.",
        ],
        items: [
          "Engineering: design and review of physical parts",
          "ZylCode: change with evidence in software",
          "Learn: the reasoning both depend on",
          "Platform: how the surfaces would connect",
          "Services: the human path available today",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page is a directory. It describes directions and their current states; it does not describe a released capability, and it makes no claim about what any direction will do when it is built.",
        paragraphs: [
          "It does not establish that ZylForge Engineering, ZylCode or the Platform direction is available, downloadable or installed, or that any of them will be released on any date. It does not establish a price, a benchmark, a certification, a machine support list or a live integration.",
          "It does not establish that any operation, format or workflow described on the linked capability pages works. Those pages describe scope and limits, and the evidence for any of them would have to come from a release record.",
          "It does not establish that Learn is an engineering authority. The published lessons are teaching material, and no lesson approves a part for manufacture.",
        ],
        links: [
          [
            "Compare the directions by purpose and status",
            "/products/compare/",
          ],
          [
            "Read the Platform direction and its open questions",
            "/products/platform/",
          ],
          [
            "Read the geometry capability scope",
            "/products/zylforge-engineering/cad/",
          ],
          ["Check what is actually released", "/releases/"],
        ],
      },
    ],
  },
  {
    path: "/products/platform/",
    title: "One platform direction, stated honestly.",
    eyebrow: "Products · Platform and MCP direction",
    description:
      "The planned direction for connecting ZylForge surfaces to development and engineering tooling, described as intent: no MCP server is published, no integration is live and no API contract is agreed.",
    status: "PLANNED",
    action: "/developers/",
    sections: [
      {
        heading: "What a platform direction means before a platform exists",
        body: "A platform is what lets separate tools work together. Describing one before it exists is useful only if the description is about boundaries and questions rather than about features.",
        paragraphs: [
          "The ZylForge platform direction concerns how the product surfaces, Engineering, ZylCode and Learn, might connect to each other and to external development and engineering tooling. That is a statement of intent about integration, not a description of an integration.",
          "The value of writing it down now is that it makes the open questions visible. A platform involves decisions about process lifecycle, data boundaries, protocol and permissions, and those decisions are better made deliberately than by default.",
          "This page is planned. It makes no capability claim, and a reader should treat every sentence as a statement of scope rather than a specification of something that can be used.",
        ],
        items: [
          "What the platform direction covers",
          "The local and remote split it would involve",
          "The protocol question and why it is open",
          "What no one should assume today",
        ],
      },
      {
        heading: "The local and remote split, described as intent",
        body: "The central design question for a platform is what runs locally and what runs remotely. The split decides where data lives, what leaves a machine and what fails when a network is unavailable.",
        paragraphs: [
          "A local process runs on the user's machine and can access local files without sending them anywhere. A remote service runs elsewhere and requires a connection. These are not merely different speeds; they have different privacy properties and different failure modes.",
          "The intended direction is that a local component does the work that needs local data, and that any remote component is a deliberate choice rather than a default. Which tasks fall on which side is one of the questions the platform direction has to answer.",
          "No split has been specified. There is no daemon, no local API and no cloud service to describe, and this page does not invent one. What it states is that the split is the decision that matters, and that it is not yet made.",
          "It also determines where failure is visible. A local process that stops is noticed immediately by the person using it; a remote service that stops may fail quietly or return a stale result. A platform has to decide how each kind of failure is surfaced.",
          "The split is not permanent. A design that begins local can add a remote component later, and one that begins remote can be pulled back, but each move changes the data boundary and therefore the review that the change requires.",
        ],
      },
      {
        heading: "The daemon: what a local process would be for",
        body: "A daemon is a background process that runs on a machine and offers services to other local programs. In a platform direction it is one way to give tools a common local interface.",
        paragraphs: [
          "A local process would have the advantage of proximity: it can read local files, hold local state and operate without a network. It would also carry the usual costs of a background process, including installation, lifecycle, configuration, logging and recovery when it stops.",
          "Those costs are the reason a daemon is a design decision rather than an obvious choice. A background process that fails silently, or that survives an uninstall, is a support burden and a security surface. A platform direction has to account for both.",
          "None of this has been built. There is no process to install, no configuration to set and no logs to read, and this page does not claim otherwise.",
        ],
      },
      {
        heading: "MCP as a direction, not a published server",
        body: "MCP is a protocol for connecting models and tools to data sources through defined interfaces. It appears in the platform direction because it is a plausible way to expose local capabilities to an assistant.",
        paragraphs: [
          "A protocol is only useful once there is a server that implements it and a client that connects to it, with an agreed contract between them. Neither exists here. There is no published MCP server, no tool contract and no connection a developer could make today.",
          "The reason to name the direction anyway is that it frames the questions. A protocol relationship requires decisions about what is exposed, what permissions are required, how failures are reported and how versions are managed.",
          "A reader should take away that MCP is a direction this platform may pursue, and that nothing about it is available. The distinction between a direction and an implementation is the whole point of this section.",
        ],
      },
      {
        heading: "What an API contract would have to specify",
        body: "An API contract is the agreement that lets one program call another reliably. Before it exists, an integration is a hope rather than a plan.",
        paragraphs: [
          "A contract has to specify the operations available, the shape of the inputs and outputs, the authentication and permissions, the error behaviour, the versioning policy and what happens when the other side is unavailable. Each of these is a decision, and an integration that skips one is fragile in a way that shows up later.",
          "It also has to specify the boundary of the data. What is sent, what is retained and what is never touched are part of the contract rather than an implementation detail, because they determine whether a user can safely connect the two systems.",
          "No API contract has been agreed for any ZylForge surface. No endpoints, schemas or authentication methods are defined. A developer looking for something to build against would find nothing, and this page says so rather than implying otherwise.",
        ],
      },
      {
        heading: "Cloud boundaries and what would leave a machine",
        body: "Any remote component raises the question of what data leaves the user's machine. That question is not incidental to a platform; it is the platform's most consequential property.",
        paragraphs: [
          "Engineering files, source code and project data are often commercially sensitive. A platform that moves them off a machine has to justify that movement and describe it precisely: what is transmitted, to where, under whose terms, for how long and accessible to whom.",
          "The intended direction is that remote involvement is explicit and optional, and that a user can tell what a given configuration does without reading a specification. That is an intention about design rather than a description of behaviour, because no remote component exists.",
          "Until a reviewed configuration exists, the honest statement is that the cloud boundary is undefined. A reader should not assume that data stays local, and should not assume that it does not. The accurate position is that the question is open.",
        ],
      },
      {
        heading: "Why no integration is live today",
        body: "The simplest way to describe the state of this direction is to list what does not exist. None of the following is available, and nothing on this site should be read as implying otherwise.",
        items: [
          "No MCP server is published",
          "No integration with any external tool is live",
          "No API contract has been agreed",
          "No daemon or local API can be installed",
          "No cloud service is operating",
          "No developer credentials or endpoints exist",
        ],
        paragraphs: [
          "The reason for stating this so plainly is that platform pages attract a particular kind of overreading. A diagram of boxes and arrows is easy to mistake for an architecture, and an architecture is easy to mistake for something running. None of the boxes on this page represents a live component.",
          "The intended direction is real in the sense that it is being considered. It is not real in the sense that a developer can connect to it, and those two senses are worth keeping apart.",
          "When any of these changes, the change will be recorded with a version, a scope and evidence. Until then, the list above is the accurate status.",
        ],
      },
      {
        heading: "Questions a developer should ask before building on it",
        body: "A developer evaluating a platform direction should be able to get answers to a small set of questions. At present none of them can be answered, and that is itself the useful information.",
        paragraphs: [
          "What runs locally and what runs remotely. What protocol is used and whether it is stable. What permissions are required and how they are enforced. What data leaves the machine and under what terms. What the failure behaviour is when a component is unavailable. How versions are managed and what happens on a breaking change.",
          "A platform that cannot answer these is not ready to build on, however clear its direction. The questions are also a reasonable checklist for any integration a developer is considering, whether or not ZylForge is involved.",
          "The honest guidance is to wait for a contract. Building against a direction means building against something that may change without notice, and the cost of that falls on the developer.",
        ],
      },
      {
        heading: "How a platform claim would become verifiable",
        body: "A platform claim becomes verifiable when it can be reproduced by someone outside the team that made it. That is a higher bar than publishing a description.",
        paragraphs: [
          "For a protocol server, verification means a published contract, a runnable implementation and a record of a connection that works. For a daemon it means installation instructions, a configuration reference and logs from a real run. For a cloud boundary it means a documented data path and terms that can be read.",
          "Each of those is evidence rather than assertion, and each can be checked by a third party. A diagram cannot be checked; a running endpoint can.",
          "This page offers none of that evidence, and it does not pretend to. It describes a direction and states the conditions under which the direction could become a claim, which is the most a planned page can honestly do.",
        ],
      },
      {
        heading:
          "What a developer entrypoint can offer before a platform exists",
        body: "A developer entrypoint usually leads to documentation, an SDK and a set of runnable examples. Before any of those exist, its honest job is to describe the boundary and point at what is not available.",
        paragraphs: [
          "That is a legitimate role. A developer who arrives looking for an integration is better served by a clear statement that none exists than by a page that describes an architecture as though it were something to build against. The first costs a few minutes; the second can cost a project.",
          "The useful content at this stage is a list of what would have to exist before integration work could begin: a contract, a versioning policy, credentials, a sandbox and failure documentation. Naming them lets a developer judge how far away the direction is without being told a date nobody can honour.",
          "It also lets a developer register interest in a specific problem rather than a general product. A description of the integration a team actually needs is more useful to whoever eventually builds the platform than a vote for a feature name.",
          "What the entrypoint cannot offer is anything to run. There is no SDK, no endpoint, no sample project and no sandbox, and a page that implied otherwise would be the clearest possible breach of the discipline this site is built around.",
        ],
      },
      {
        heading: "The difference between a direction and a roadmap",
        body: "A direction says what something is for and which way it is pointing. A roadmap says what will happen, in what order and roughly when. This site publishes the first and not the second.",
        paragraphs: [
          "The distinction matters because a roadmap is a commitment, and a commitment without a dependency review is a guess with a date attached. A platform depends on decisions about protocol, data boundaries and permissions, and none of those has been made. A roadmap would have to pretend they had.",
          "A direction, by contrast, can be stated honestly at any stage. It says that the platform is intended to connect the surfaces, that a local and remote split is the central question, and that no integration exists. Every one of those statements is true today and will remain checkable.",
          "Where a reader wants to know when something will happen, the honest answer is that the site does not publish dates for unbuilt directions. That is not evasiveness; it is the recognition that a date would be invented, and an invented date is a claim like any other.",
          "What the site will do when a decision is made is record it with the scope and the evidence. Until then, the direction is the whole of what can be said.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a planned direction. It establishes no platform, no protocol support and no integration of any kind.",
        paragraphs: [
          "It does not establish that an MCP server exists or will exist, that any tool is connected, that an API contract is agreed, that a daemon or local API can be installed, or that a cloud service is running. It does not establish any data path, any permission model or any versioning policy.",
          "It does not establish a release date, a supported platform, a supported protocol version or a cost. It does not establish that any developer-facing material on this site is a specification, because none of it is.",
          "Where a developer needs something to build against, the honest position is that no such thing exists yet, and the developer entrypoint describes the same boundary from the integration side.",
        ],
        links: [
          ["The developer integration entrypoint", "/developers/"],
          ["Read the site limitations", "/limitations/"],
          ["Review the trust and data boundaries", "/trust/"],
          ["Check release status", "/releases/"],
        ],
      },
    ],
  },
  {
    path: "/products/compare/",
    title: "Compare the four directions.",
    eyebrow: "Products · Purpose and status comparison",
    description:
      "A comparison of what each ZylForge direction is for and what state it is in. It does not compare capabilities, because capability differences between these directions are not established.",
    status: "UNVERIFIED",
    action: "/products/",
    sections: [
      {
        heading: "Why this comparison is about purpose and status",
        body: "A comparison usually sets features side by side. This one does not, and the reason is that most of the features are not established. What can be compared honestly is what each direction is for and what state it is in.",
        paragraphs: [
          "Comparing capabilities requires that the capabilities exist. Where they do not, a feature table does not compare anything; it compares descriptions, and a reader will naturally treat the fuller description as the more capable product. That is misleading even when every cell is technically true.",
          "Purpose and status, by contrast, are established facts about each direction. Engineering is for design and review, and it is in development. ZylCode is for software work with evidence, and it is planned. Learn is educational, and it is a preview. Services are human-delivered work that begins with a review.",
          "Those statements are checkable and comparable. They are also the information a visitor actually needs in order to decide where to start.",
        ],
        items: [
          "What each direction is for",
          "Who each direction is written for",
          "What state each direction is in",
          "What the honest next step is for each",
        ],
      },
      {
        heading: "How to read a comparison without reading parity",
        body: "A comparison table invites a particular misreading: that the items compared are alternatives at the same stage. Here they are not, and the table should be read accordingly.",
        paragraphs: [
          "Engineering and ZylCode are both product directions, but they are at different stages and they address different work. Learn is a published educational surface rather than a product in the same sense. Services are human work rather than software.",
          "A row that lists what a direction is for is not a claim that the direction can do it. It is a statement of purpose. The status beside it is what says whether the purpose has been realised.",
          "The practical rule for reading this page is to take each row as two separate facts: a purpose and a state. A purpose without a state is a plan; a state without a purpose is a puzzle. Together they describe where the direction actually stands.",
          "It also helps to notice what is absent. A table that lists four directions and says nothing about what none of them can do is telling the reader only half of the story. The absent column is often the most informative one.",
          "The strongest comparison is one a reader can act on without further interpretation. If a reader finishes the table and still does not know which direction matches their work, the comparison has organised information without using it.",
        ],
      },
      {
        heading: "ZylForge Engineering: purpose and current state",
        body: "Engineering is the desktop design and review direction. Its purpose is to carry a job from a requirement through geometry, analysis, manufacturing preparation and drawings to a reviewed handoff.",
        paragraphs: [
          "The audience is engineers, fabricators and hardware teams who need the decisions behind a part to be visible rather than assumed. The organising idea is that a model is one part of a chain, and that the failures which matter usually happen between the stages rather than inside them.",
          "Its state is in development. There is no download, no release date and no published build. Its five capability pages describe the scope a release would have to cover and the limits a reviewer would have to test, rather than a set of shipped operations.",
          "The next step is to read the capability pages for the limits they state, or to use the human Services route if you have fabrication documentation work today. There is no third option that involves installing something, because there is nothing to install.",
        ],
      },
      {
        heading: "ZylCode: purpose and current state",
        body: "ZylCode is the software-development direction. Its purpose is to make a code change reviewable: to understand the project, plan the change, run and inspect it, repair what fails and retain evidence.",
        paragraphs: [
          "The audience is developers and engineering teams working in codebases they did not write, where the risk is a change that works in isolation and breaks something nobody was looking at. The emphasis is on a reviewable result rather than on speed.",
          "Its state is planned. No build is available, no installer exists and no integration is offered. The workflow, repository intelligence and agent pages describe intended behaviour and the boundaries that behaviour would need.",
          "The next step is to read those pages as design intentions. That is not a lesser form of documentation; it is the accurate form for a direction with no build.",
        ],
      },
      {
        heading: "ZylForge Learn: purpose and current state",
        body: "Learn is the educational direction. Its purpose is to build understanding of engineering fundamentals through worked examples, practice and checks, on the web and eventually on mobile.",
        paragraphs: [
          "The audience is students, educators and working engineers who want a concept explained carefully. The published web lessons state their units, work an example, offer practice and say what the material cannot establish.",
          "Its state is an educational preview. Some lessons can be read now; the mobile directions have their own development and distribution boundaries, and nothing implies that a mobile build is available.",
          "The next step is to read a lesson. Learn is the only product surface on this site where the next step involves reading something that exists rather than reading about something planned.",
        ],
      },
      {
        heading: "Services: purpose and current state",
        body: "Services are human-delivered fabrication documentation work. Their purpose is to turn a brief into an agreed set of documents a workshop can act on, beginning with a scope review.",
        paragraphs: [
          "The audience is job shops, maintenance teams and anyone with a real part to make who needs the paperwork around it. The work is done by a person, and the scope review is where the assumptions get tested rather than a formality in front of the work.",
          "Their state is available as a scoped engagement, which is a different kind of availability from a product. There is no price list and no checkout, because scope determines both the work and the terms.",
          "The next step is an enquiry that describes a specific job. That is the one place on this site where a visitor can engage with something that exists today.",
        ],
      },
      {
        heading: "What a capability comparison would require",
        body: "A capability comparison is a reasonable thing to want, and it is worth stating what it would take to produce one honestly.",
        paragraphs: [
          "Each capability would have to exist in a named build, on a named platform, with a defined scope. Each would have to be tested against a stated case, with the result recorded. The comparison would then rest on evidence rather than on descriptions, and a reader could check it.",
          "Until that exists, a feature table would compare intentions. The risk is not that such a table would be false; it is that it would be true and still misleading, because readers supply the missing context themselves.",
          "This page therefore compares what can be compared and says plainly that it does not compare capabilities. Where a capability comparison becomes possible, it belongs in a release record with its evidence rather than on a page like this one.",
        ],
      },
      {
        heading: "Matching a question to a direction",
        body: "The most useful way to choose between these directions is to start from the question you need answered rather than from the products on offer.",
        paragraphs: [
          "If the question is whether a design will work, that is a geometry and analysis direction. If it is how to change a system safely and show that the change is sound, that is a software direction. If it is how a concept works at all, that is a learning question. If it is what to make and what to order, that is a documentation question.",
          "Those categories overlap less than they appear to. A design question is not answered by a software tool, and a documentation question is not answered by a model. Naming the question usually names the direction without further analysis.",
          "Where the question does not map cleanly, the honest answer is that the direction may not be established yet, and the useful next step is a conversation rather than a purchase.",
          "It also helps to name the artefact you need to end up holding: a model, a change with a recorded check, an understanding, or a document. The artefact is usually more specific than the product name, and it narrows the field quickly.",
          "Where two directions seem to match, the tie is usually broken by what happens after the artefact exists. A model that will be manufactured points at a documentation path; a model that exists to answer a design question does not.",
        ],
      },
      {
        heading: "The next action for each direction",
        body: "Each direction has a next step that does not overstate what is available. The steps differ because the directions are at different stages.",
        items: [
          "Engineering: read the capability scope and its stated limits",
          "ZylCode: read the workflow as a design intention",
          "Learn: read a published worked lesson",
          "Services: describe a specific job in an enquiry",
          "Platform: read the direction and its open questions",
        ],
        paragraphs: [
          "None of these steps involves a download, a price or a release date, because none of those exists for any direction described here.",
          "The steps are also reversible and low in cost, which is appropriate for a comparison page. The point of a comparison is to help someone decide where to look next, not to close a transaction.",
          "Where a visitor wants to go further than reading, the human Services route is the only path that leads to work being done. Everything else leads to more reading, and this page is honest about that.",
        ],
      },
      {
        heading: "What the status vocabulary means side by side",
        body: "Read side by side, the status labels say something the individual pages cannot: they show that this family is at several different stages at once, and that the stages are not a queue.",
        paragraphs: [
          "Engineering is in development and Learn is a preview. Those are not two points on one path; they are different kinds of state. A preview surface can be read while the product around it is unbuilt, and a product can be in development while nothing about it is published.",
          "ZylCode is planned, which is a statement about intention rather than progress. The Platform direction is also planned and it is further back again, because it depends on surfaces that do not exist. Reading these as a sequence would be a mistake.",
          "Services are the one entry available today, and they are available in a different sense: not as software to install but as human work to commission. Placing them in the same list as the products is useful for orientation and misleading if it implies they are a product tier.",
          "The practical value of the side-by-side view is that it prevents a specific error: assuming that because one direction is being worked on, the others are close behind. They are separate efforts with separate dependencies, and the labels are the honest record of that.",
        ],
      },
      {
        heading: "Questions a reader should ask of any product comparison",
        body: "A comparison is only as good as the questions it answers. These are the ones worth asking, whether the comparison is this page or one produced by someone else.",
        items: [
          "What exactly is being compared: capabilities, purpose or status",
          "Whether each item compared exists, and in which build",
          "What evidence supports each cell, and who produced it",
          "What the comparison leaves out, and why",
          "Whether the items are at comparable stages",
          "What the reader is expected to do with the result",
        ],
        paragraphs: [
          "The first question catches most misleading tables. A comparison of capabilities and a comparison of intentions look similar and mean entirely different things. If the table does not say which it is, the reader has to guess, and the guess will usually be the flattering one.",
          "The second and third questions are about evidence. A cell that states a capability without a build, a platform and a test is a description rather than a comparison, and a comparison of descriptions measures the writing rather than the product.",
          "The last question is about intent. A comparison that exists to help someone choose has a different obligation from one that exists to make a product look good, and the difference shows in what it admits.",
          "Applied to this page, the answers are that it compares purpose and status, that it does not compare capabilities, that the evidence for each status is on the linked page, and that it is written to help a reader decide where to look next.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page compares intended purpose and current status. It does not compare capabilities, and it makes no claim that any direction is better, faster or more capable than another.",
        paragraphs: [
          "It does not establish that any capability exists in any direction, that any two directions are comparable in feature terms, or that any direction is closer to release than another. It does not establish a price, a date, a benchmark or a support commitment.",
          "It does not establish that Services will accept a particular job, or that a scope review will result in an engagement. Those are decisions made in a review, for a specific job.",
          "It does not establish that a reader should choose one direction over another. The comparison exists to make the purpose and the state of each direction visible, and the choice belongs to the reader.",
        ],
        links: [
          ["Read the product family directory", "/products/"],
          [
            "Read the analysis capability scope",
            "/products/zylforge-engineering/fea/",
          ],
          [
            "Read the ZylCode workflow direction",
            "/products/zylcode/workflow/",
          ],
          ["Explore human-delivered services", "/services/"],
        ],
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
        paragraphs: [
          "It is worth distinguishing a model that is complete from one that is useful. Completeness is a property of the model: every feature is present and every dimension defined. Usefulness is a property of the relationship between the model and a question. A complete model can be useless if it answers nothing, and an incomplete one can be decisive if it settles the question at hand.",
          "The same distinction explains why two engineers can disagree about a model without either being wrong. They are asking different questions of it, and the model settles one and not the other. Making the question explicit is how that disagreement gets resolved.",
        ],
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
        paragraphs: [
          "The reason a website cannot answer this is not modesty. Support for an operation is a property of a build, and a build changes. A statement on a page would be true for one version and false for the next, and a reader would have no way to tell which they had. The release record is the only place the statement can live and stay true.",
          "It is also worth noting that support is not the same as suitability. An operation may be implemented and still be the wrong choice for a feature, because of how it handles tangency, thin walls or the tolerance it works to. Support tells you the operation exists; it does not tell you the result will be usable.",
        ],
      },
      {
        heading: "File formats are version-specific, not universal",
        body: "Interchange formats such as STEP, IGES and STL carry different geometry representations and lose different things. Import and export coverage varies by release and by the shape being exchanged. A file that opens does not prove the geometry survived intact, and a round trip is not guaranteed to be lossless. Test your exact file, at your exact version, before committing a workflow to it.",
        paragraphs: [
          "The failure is usually quiet. A translated solid that is missing a small fillet, or whose faces have been merged, will open and look correct at a glance. The defect surfaces later, when a downstream operation behaves oddly or a drawing dimension lands in the wrong place, and by then the file has travelled.",
          "The practical defence is a fixture: a small set of known files, exported and re-imported on the version in use, with the results compared against the source. A team that keeps such a set learns the real coverage of its tool rather than the advertised one.",
        ],
      },
      {
        heading: "Precision and failure limits",
        body: "Kernel operations run against a tolerance. Self-intersecting profiles, zero-thickness walls, tangent faces and near-degenerate edges are the usual sources of failure or of a result that is topologically valid but physically unusable. A completed operation is evidence that the kernel did not error — it is not evidence that the part is manufacturable or fit for purpose.",
        paragraphs: [
          "Tolerance is not a single number either. A kernel tolerance controls whether geometry is considered valid, a modelling tolerance controls how closely a curve is approximated, and a manufacturing tolerance controls whether the part is acceptable. Confusing them is easy, because all three are called tolerance, and only the last one is a statement about the part.",
          "Near-degenerate geometry is the other recurring source of trouble. A face that is almost zero-width, or an edge where two faces meet at a very shallow angle, can produce a result that passes a validity check and still causes problems downstream: a shell that will not offset, a mesh that will not generate, or a drawing that will not dimension cleanly.",
        ],
      },
      {
        heading: "How to check a geometry claim",
        body: "A defensible geometry claim names the build and platform, states a known input, shows the resulting output, and records what happened in the failure cases too. Reproducing it independently on the same version is the test. Anything weaker — a screenshot, a marketing figure, a model that was described rather than exercised — does not establish that the operation works.",
        paragraphs: [
          "It also helps to test the failure cases deliberately. Feeding a self-intersecting profile, a zero-length edge or an over-constrained sketch to an operation and recording what happens is more informative than confirming that a clean input works, because the failure behaviour is what a user meets when something goes wrong.",
          "The strongest evidence is a reproducible case: a specific input, a named build and a recorded output that someone else can regenerate. Without reproducibility, a claim about geometry behaviour is an anecdote, and anecdotes are how misunderstandings about a tool's limits spread.",
        ],
      },
      {
        heading: "The questions a geometry model is asked to settle",
        body: "A model is built to answer something. Naming that something before the first sketch is what separates geometry work from drawing for its own sake, and it is the step most often skipped when a part looks simple.",
        paragraphs: [
          "The questions are usually small and concrete. Does this bracket clear the housing at full travel. Is there enough material around the hole to carry the bolt load. Can the tool reach the inner face without fouling the wall. Each has a yes or no, and each is cheaper to answer in a model than in metal.",
          "A model that answers those questions does not need to be beautiful or complete. It needs to represent the features the question depends on and to leave the rest deliberately simple. Adding detail that no question depends on costs time and creates failure modes without improving the answer.",
          "The discipline is to write the questions down. A model built against a written list of questions can be reviewed against the same list, and a reviewer can see which questions the model actually settled rather than assuming it settled all of them.",
        ],
        items: [
          "What the part has to do, in functional terms",
          "Which interfaces it has to meet, and at what clearance",
          "Which dimensions are critical and which are nominal",
          "What the model deliberately does not represent",
        ],
      },
      {
        heading: "Sketching, constraints and design intent",
        body: "A sketch is not a drawing of a shape; it is a set of constraints that resolves to a shape. The difference matters because constraints, not coordinates, are what survive an edit.",
        paragraphs: [
          "A profile defined by a length and a width can be resized by changing two numbers. A profile defined by a set of arbitrary coordinates has to be rebuilt when anything moves. The first carries intent; the second carries only a result.",
          "Constraints also make intent reviewable. If two edges are constrained parallel, the model says so, and a reviewer can see that the parallelism was deliberate. If they merely happen to be parallel at the current dimensions, nothing in the model records the intention, and a later edit can quietly remove it.",
          "This is a design-quality argument rather than a claim about any particular tool. Whether a given release offers a specific constraint type, and how it behaves on an over-constrained sketch, is a question for that release's record rather than for a page like this one.",
        ],
      },
      {
        heading: "Assemblies, mates and the assumptions they hide",
        body: "Most real parts exist inside an assembly, and an assembly introduces assumptions that a single-part model never has to state. Where two components meet, something has to define how they are held together.",
        paragraphs: [
          "A mate or interface between two parts encodes a decision about degrees of freedom: which translations and rotations are fixed, and which are left free. Get that wrong and the assembly will look correct in one position and be impossible in another, which is exactly the kind of failure a single static view hides.",
          "Assemblies also multiply the places where an assumption can hide. A clearance that is adequate on nominal dimensions can disappear once tolerances stack, and an interference that looks alarming can be a designed press fit. Neither is visible from geometry alone; both need the intent behind the numbers.",
          "The honest position is that an assembly model represents one interpretation of how parts fit. It does not establish that they will fit in production, because that depends on the tolerance stack, the process and the material, none of which the geometry carries by itself.",
        ],
      },
      {
        heading: "Units, datums and coordinate conventions",
        body: "Units are the cheapest thing to get wrong and the most expensive to discover. A model has a unit system whether or not anyone has thought about it, and the model does not warn you when the assumption is wrong.",
        paragraphs: [
          "The same applies to the origin and to any datum a model is built against. A part modelled from an arbitrary corner is hard to place in an assembly and hard to measure after manufacture. A part modelled from a datum that matches how it is held and inspected is easier to work with at every later stage.",
          "Coordinate conventions matter for the same reason. A part modelled with its axes aligned to how it will be machined is easier to set up than one whose axes were chosen for convenience during sketching. These are small decisions with long consequences.",
          "None of this is specific to a particular product, and none of it substitutes for a documented convention. A workshop that records its unit system and its datum convention once saves the same argument on every job.",
        ],
      },
      {
        heading: "Where a model stops and the workshop begins",
        body: "A model describes geometry. A workshop needs more than geometry: it needs material, tolerances, finish, quantity and a sequence. The boundary between the two is where most handoff problems start.",
        paragraphs: [
          "A model cannot carry a tolerance in the sense a fabricator needs. It can carry a nominal dimension, and it can carry a note, but the tolerance that decides whether a part is acceptable is a manufacturing decision expressed on a drawing or in a schedule. Treating a nominal model as if it were a toleranced drawing is a common and costly misreading.",
          "The same is true of finish, material condition and edge treatment. Geometry can show that a face exists; it cannot say that the face must be ground, or that the material is a specific grade in a specific condition. Those belong in the documents that travel with the model.",
          "The practical conclusion is that a model is an input to a handoff rather than the handoff itself. A reviewer should ask what else travels with it, and whether the recipient can act on the geometry alone.",
        ],
      },
      {
        heading: "An illustrative modelling task, and its limits",
        body: "The task below is illustrative. It is not a customer job, not a released operation and not a benchmark. It exists to show the level of reasoning a modelling decision needs, and its dimensions are chosen to make the arithmetic checkable rather than to describe a real part.",
        paragraphs: [
          "Suppose a bracket must hold a 12 mm shaft at a fixed height above a base plate, with the shaft axis 40 mm from the plate edge. The functional question is whether the bracket clears a neighbouring component at full shaft rotation. The critical dimensions are the axis height and the edge distance; the rest are nominal.",
          "A model for that question needs the bore, the axis position and the envelope the rotating component sweeps. It does not need fillets, surface finish or a full set of bolt details, because none of those affects the clearance question. Adding them would make the model heavier without changing the answer.",
          "What the model does not establish is whether the bracket is strong enough, whether the bore can be machined to the required tolerance, or whether the material is available. Those are separate questions, and each needs its own evidence rather than an inference from a shape that looks right.",
        ],
      },
      {
        heading: "Importing geometry you did not create",
        body: "Imported geometry is the normal case in real work. A part arrives from a supplier, a customer or an older project, and the first task is to work out what the model actually contains rather than what the file name suggests.",
        paragraphs: [
          "An imported solid may carry a history tree or may arrive as a single lump of faces. The first case is editable in the way the original was; the second is not, and any change means rebuilding features rather than editing them. Knowing which one you have changes how you plan the work.",
          "Import also brings the risk of silent damage. A translation can merge coincident faces, drop small features or leave a body that is topologically valid but not the shape that was intended. The only reliable check is to inspect the imported geometry against the source, feature by feature, before building on it.",
          "None of this establishes that any particular format is supported or that a round trip is lossless. Format coverage is a per-release question, and the honest practice is to test the exact file at the exact version before committing a workflow to it.",
        ],
      },
      {
        heading: "What a reviewer checks before trusting a model",
        body: "A model review is a short, specific examination rather than a general inspection. The reviewer is not asking whether the model is good; they are asking whether it answers the questions it was built for.",
        paragraphs: [
          "The first check is that the questions are written down and that the model addresses each one. The second is that units, datum and coordinate convention are stated. The third is that the critical dimensions match the requirement and that the nominal ones are recognisably nominal.",
          "Then the reviewer looks for the failure modes: geometry that is topologically valid but physically impossible, features that depend on an unstated assumption, and interfaces whose fit has never been checked against anything. These are the defects that survive a visual inspection and surface at the machine.",
          "Finally, the reviewer records what the model does not cover. A review that ends with a list of settled questions and a list of open ones is more useful than one that ends with an opinion, because the open list is what the next stage has to resolve.",
        ],
      },
      {
        heading:
          "Engineering you can verify: one measured operation, end to end",
        body: "Most pages on this site describe a direction. This one describes something that was actually run, and it is worth reading as a worked example of what a supportable geometry claim looks like rather than as a feature announcement.",
        paragraphs: [
          "A plate was modelled, a profile was drawn, and material was removed by a boolean subtraction in the geometry kernel. Before the operation ran, the expected result was stated as a number: the operation was proposed with a predicted volume, and that prediction was part of what was approved. After it ran, the kernel measured the result and the two were compared. A plate extruded to 80 by 60 by 10 millimetres measured 48,000 cubic millimetres; a cut removing a 40 by 20 by 10 millimetre pocket left 40,000.",
          "The operation was then authored as a feature in the document rather than left as a session result, and the document was saved. Reopening it regenerated the model from its recorded features, and the geometry came back at the measured volume rather than as a stored picture. The regeneration was timed, and it completed in a fraction of a second.",
          "The sequence continued through a change and back again. A second extrusion was added, taking the model to a smaller volume; undo removed it and the saved document returned to the previous feature count; redo restored it with the same feature identity; and a final reopen confirmed that the redone state was the state that persisted. Undo and redo were exercised against the document rather than against the display, which is why they can be described as verified rather than observed.",
          "The same work produced a failure that is more informative than the successes. A second cut was attempted with a rectangle profile anchored at the origin, sitting flush with the boundary of the target body. The kernel rejected it for a stated geometric reason: the subtraction produced a non-manifold result with boundary and non-manifold edges. The rejection was recorded rather than retried with different inputs, and it identifies a real limitation. Profiles are currently defined without an origin offset, so a profile placed against a face produces a degenerate boolean.",
        ],
        items: [
          "Profile defined on the plate, with the constraints that make it a rectangle",
          "Cut extrude proposed with the expected volume stated before execution",
          "Kernel executes the subtraction in an isolated worker",
          "Measured volume compared against the prediction",
          "Operation authored as a feature and saved into the document",
          "Document reopened and the model regenerated from its features",
          "Undo and redo exercised against the saved document",
          "Result and the genuine kernel rejection both recorded",
        ],
        links: [
          ["The platform architecture", "/platform/"],
          ["Capability inventory", "/capabilities/"],
          ["Evidence and provenance", "/evidence/"],
        ],
      },
      {
        heading: "Workplanes: what exists, and what does not yet",
        body: "ZylForge's parametric foundation now includes geometric base and offset workplane architecture with sketch attachment and deterministic regeneration under active verification. That sentence is deliberately careful, and the reason is worth setting out.",
        paragraphs: [
          "A workplane is a plane in space that a sketch is drawn on. The base planes are the three coordinate planes the model starts from. An offset plane is derived from a support plane by displacing it along its normal, which is what allows a sketch to be positioned at a known height rather than at the origin. A profile attached to a plane is baked to that plane's local coordinates when the operation is planned, so the geometry knows where it lives.",
          "The attachment is re-checked during regeneration rather than trusted. If a saved document is modified so that an offset or an attachment no longer matches what was authored, the regeneration rejects it instead of silently rebuilding something different. That is the property that makes a plane attachment part of the document rather than a session setting, and it is the part of this work that is most fully realised.",
          "What is not implemented is attachment to a planar face. A user who wants to sketch on the top face of an existing body cannot do it, because the current architecture supports base planes and planes offset from them, and a face-derived plane is a different construction. This is the most significant gap in the workplane direction, and it is the one most likely to be assumed present by someone reading the word workplane without qualification.",
          "The installed-runtime confirmation of the workplane work did not complete, so this is described as under active development rather than as a capability. The kernel tests and the interface tests exist and pass; what does not exist is the record of the behaviour running on a build that could be installed and used.",
        ],
        links: [
          ["Capability inventory", "/capabilities/"],
          ["Sketching documentation", "/docs/engineering/sketching/"],
        ],
      },
      {
        heading: "What this page does not establish",
        body: "No operation is certified as available, no file format is certified as compatible, no precision or accuracy is guaranteed, and no manufacturing readiness is implied. This page describes the scope a release must cover and the limits a reviewer should test. Ask for the release record for the exact build you intend to use.",
        paragraphs: [
          "It does not establish that any build exists, that any operation is implemented, or that any format can be exchanged without loss. It does not establish a precision, a tolerance or a level of geometric robustness, and it does not establish that a model produced with this direction would be manufacturable.",
          "What the page does establish is the set of questions a release would have to answer and a reviewer would have to test. That is a description of scope, and it is offered as exactly that.",
        ],
        links: [
          [
            "Read the analysis capability scope",
            "/products/zylforge-engineering/fea/",
          ],
          [
            "Read the manufacturing preparation scope",
            "/products/zylforge-engineering/cam/",
          ],
          [
            "Read the drawings and schedules scope",
            "/products/zylforge-engineering/drawings/",
          ],
          ["Check what is actually released", "/releases/"],
        ],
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
        paragraphs: [
          "The same picture can be produced by very different models. Two analysts can generate visually similar stress plots from the same geometry and disagree about the answer by a factor, because one restrained the base rigidly and the other allowed it to flex. The picture does not carry that difference; the setup does.",
          "This is why the useful artefact of an analysis is the record of its assumptions rather than its output image. The image is a rendering of one quantity under one set of conditions, and without the conditions it cannot be interpreted at all.",
        ],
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
        paragraphs: [
          "The list is not a formality to be satisfied. Each item changes the result in a way that can be predicted in direction if not in magnitude. Fixing a support that should have been free stiffens the model; using a modulus that is too high reduces predicted deflection. Knowing the direction of the error is often enough to judge whether a result is safe to use.",
          "It also helps to declare what was deliberately simplified and why. A symmetry assumption, a rigid region or an ignored bolt hole are choices, and recording the reason for each turns a model from an opaque artefact into a reviewable one.",
        ],
      },
      {
        heading: "Mesh, convergence and why they matter",
        body: "A finite element result depends on the discretisation. A coarse mesh can understate a peak stress; a distorted element can produce a number that is numerically stable and physically meaningless. The defensible practice is to refine the mesh in the region of interest and show that the quantity being read has stopped changing materially. A single mesh with no convergence check is an unverified number.",
        paragraphs: [
          "Element quality matters as much as element size. A badly shaped element can produce a stress value that is numerically stable and physically meaningless, and a mesh that looks fine in a global view can contain poor elements in the region the result depends on. Checking element quality in the region of interest is part of the work, not a preliminary.",
          "Convergence also needs a target. Refining indefinitely is not the goal; the goal is to show that the quantity being read has stabilised within a margin that matters for the decision. A quantity that changes by a fraction of a percent between refinements is converged for most purposes, and one that is still moving is not.",
        ],
      },
      {
        heading: "What a benchmark proves, and what it does not",
        body: "A benchmark compares a solver against a case with a known analytical or measured answer. It is meaningful when the case, the boundary conditions, the material data and the comparison quantity are all stated, and when the result is reproducible on a named build. A benchmark establishes behaviour on that case. It does not transfer to a different geometry, load path or material, and it does not establish general accuracy.",
        paragraphs: [
          "The value of a benchmark is therefore bounded and specific. It answers the question of whether a solver reproduces a known result on a defined case, under a defined setup, on a named build. That is a real and useful thing to know, and it is much less than a general statement about accuracy.",
          "A benchmark set is more informative than a single case, because it shows where agreement holds and where it breaks down. A solver that matches closely on one case and diverges on a related one has told you something about the boundary of its validity, which is exactly what a single favourable case hides.",
        ],
      },
      {
        heading: "Interpreting a result responsibly",
        body: "Linear-elastic analysis describes a linear-elastic idealisation. It does not describe yielding, buckling, fatigue, creep, contact nonlinearity or residual stress unless those effects are explicitly modelled and verified. A converged solution to the wrong idealisation is still wrong. Interpretation belongs to a qualified engineer who can state what the model does not represent, and who owns the decision that follows.",
        paragraphs: [
          "It also helps to separate the model from the thing it represents. The model is an idealisation with a stated scope; the physical part has material variability, residual stress, surface condition and a service environment the model may not include. A result that is accurate for the idealisation can still be a poor description of the part.",
          "The most useful habit is to write down what the result would have to be for the decision to change, before looking at the numbers. That turns the analysis into a test of a stated expectation rather than a search for a reassuring figure, and it makes an inconvenient result much harder to rationalise away.",
        ],
      },
      {
        heading: "Load paths and how an analysis question is framed",
        body: "An analysis begins with a question about a physical situation, and the way that question is framed decides what the answer can mean. A load path is the route a force takes through a structure, and if the model does not represent it, the result describes a different problem.",
        paragraphs: [
          "Framing means deciding what is being asked. Is the question whether a component will yield under a single extreme load, whether it will survive a repeated load without cracking, or whether it will deflect too far to function. Those three questions need different material data, different idealisations and different acceptance criteria.",
          "It also means deciding what is outside the model. A bracket analysed on its own ignores the flexibility of the structure it bolts to, and that flexibility can change the load it sees. Stating what was excluded is part of the question rather than a footnote to it.",
          "A well-framed question is answerable and falsifiable. A badly framed one is neither, and no amount of mesh refinement will rescue it, because the solver will produce a confident number for the wrong problem.",
        ],
      },
      {
        heading: "Material data and the source behind it",
        body: "Every analysis depends on material data, and material data is almost never as certain as it looks. A modulus and a yield strength are numbers with a source, a condition and a range, and using them without those is a hidden assumption.",
        paragraphs: [
          "The same grade can behave differently depending on condition, temperature and direction. A handbook value for a room-temperature, as-rolled sample may be a poor description of a welded joint in service. The analysis can only be as specific as the data it is given.",
          "The source matters as much as the value. A figure from a standard, a supplier datasheet and a measured test are three different levels of evidence, and they support different strengths of conclusion. Recording the source alongside the number is what makes the result reviewable.",
          "Where the data is uncertain, the honest approach is to analyse a range rather than a point. A conclusion that holds across the plausible range is far stronger than one that holds only at a single assumed value.",
        ],
      },
      {
        heading: "Restraints, and what a support really represents",
        body: "A restraint is a statement about how a part is held. It is one of the most powerful inputs in an analysis and one of the most commonly misused, because it is easy to type and hard to justify.",
        paragraphs: [
          "Fixing every degree of freedom at a face is a strong statement: it says the part cannot move or rotate there at all. Real supports are rarely that stiff. A bolted joint can slip, a weld can flex and a bearing allows rotation. Each of those is a different boundary condition with a different result.",
          "Over-restraining a model usually makes it look stiffer and reduces predicted stress, which is the unsafe direction. Under-restraining it can do the opposite. Neither error announces itself, and a result that looks reasonable can rest on a boundary condition nobody has checked.",
          "The defensible practice is to state what each restraint stands for physically, and to test the sensitivity of the result to it. If the answer changes materially when a support is softened, the support assumption is part of the answer.",
        ],
      },
      {
        heading: "Units, consistency and the quiet source of error",
        body: "Units are the least interesting input in an analysis and the most reliable way to produce a wrong answer. A model is internally consistent by construction; the numbers fed into it are not.",
        paragraphs: [
          "Mixed units are easy to introduce. A geometry imported in millimetres, a load entered in kilonewtons, a density in kilograms per cubic metre and a modulus in gigapascals can coexist in one model and produce a result with no obvious sign of the mismatch. The number that comes out will look like a stress, and it will be wrong by orders of magnitude.",
          "The defence is procedural rather than clever. Choose one unit system, state it once, and check the derived quantities against an estimate before trusting the result. A hand calculation of the order of magnitude catches the majority of unit errors.",
          "This is also why units belong in the analysis report. A result without its units and its unit system is not a result; it is a number that happens to have come out of a solver.",
        ],
      },
      {
        heading: "Contact, nonlinearity and the limits of a linear model",
        body: "A linear-elastic analysis assumes that stiffness does not change with load and that materials do not yield. Real assemblies often violate both, and the gap between the assumption and the behaviour is where over-trust begins.",
        paragraphs: [
          "Contact is the clearest example. Two parts that touch and separate as load is applied have a stiffness that changes during the analysis. A linear model either assumes they are bonded or ignores one of them, and both choices change the load path. Where contact carries the load, the linear answer may be qualitatively different.",
          "Yielding, large deflection, buckling and plasticity are similar. Each means the relationship between load and response is not proportional, so scaling a result linearly is invalid once the response becomes nonlinear. A linear result beyond the yield point is not a conservative estimate of a nonlinear one; it is a different problem.",
          "The honest use of a linear model is to state that it is a linear idealisation and to identify which effects it excludes. Where those effects are central to the question, the analysis needs a different formulation and the result needs a different level of review.",
        ],
      },
      {
        heading:
          "An illustrative analysis question, and why it is not a result",
        body: "The example below is illustrative. It is not a solved case, not a benchmark and not a validated result. It exists to show how a question is set up, and it deliberately stops before any number that could be mistaken for output.",
        paragraphs: [
          "Suppose a cantilever bracket is loaded at its free end and the question is whether it deflects more than a stated allowance under a stated load. The setup needs the load magnitude and direction, the fixed end and what it stands for, the material modulus with its source, and the units. It also needs a decision about whether the load is static or repeated.",
          "The question does not need a stress contour, because the acceptance criterion is deflection rather than strength. Reading peak stress from such a model and treating it as a strength check would answer a question nobody asked, with a quantity the model was not set up to represent well.",
          "What the setup does not establish is that the bracket is safe. Deflection is one criterion among several, and passing it says nothing about yielding, fatigue, buckling or the behaviour of the joint at the fixed end. Each of those needs its own question.",
        ],
      },
      {
        heading: "What an analysis report would have to contain",
        body: "An analysis that cannot be reviewed is not much use to anyone but its author. A report is what turns a session into something another engineer can check, and its structure is largely about making assumptions visible.",
        paragraphs: [
          "At minimum it states the question, the geometry and its source, the material data and its provenance, the load cases with magnitudes and directions, the restraints and what they represent, the idealisations applied, the mesh and any convergence study, and the quantity being read against its acceptance criterion.",
          "It also states the limitations: which effects were excluded, where the result is sensitive to an assumption, and what would change the conclusion. A report that lists only its conclusions is harder to trust than one that lists the places it could be wrong.",
          "None of this requires a released product to be meaningful. It is the standard any analysis would have to meet to be worth relying on, and it applies whether the analysis was run by hand, by a general solver or by a purpose-built tool.",
        ],
      },
      {
        heading: "Where analysis stops and engineering judgement begins",
        body: "An analysis produces information. A decision is a separate act, made by a person who is accountable for it, and the boundary between the two is where responsibility sits.",
        paragraphs: [
          "A converged solution to a well-posed question is a strong input. It is still an input. The decision to proceed, to accept a margin, to waive an inspection or to change a design is a judgement that weighs the analysis alongside cost, schedule, manufacturability, service conditions and the consequences of being wrong.",
          "That judgement cannot be delegated to a solver, and it should not be disguised as one. Presenting an analysis result as though it were a decision is a way of moving responsibility onto a tool that cannot carry it.",
          "The practical rule is that the person who signs off should be able to state, in their own words, what the analysis did and did not cover. If they cannot, the analysis has not been communicated, however good it is.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "No solver accuracy, benchmark agreement, certification, safety factor or fitness-for-service is claimed here. Analysis capability and its validated scope remain under review. A website cannot carry an accuracy figure: that requires a reproducible benchmark on a named build, with its environment and its limitations recorded.",
        paragraphs: [
          "It does not establish that any analysis can be set up, solved or interpreted with this direction, because no build exists. It does not establish mesh quality, solver stability, convergence behaviour or agreement with any analytical or measured case.",
          "What the page does establish is the standard an analysis would have to meet to be worth relying on, and the limits a reviewer should test. Those are statements about method rather than about a product.",
        ],
        links: [
          [
            "Read the geometry and modelling scope",
            "/products/zylforge-engineering/cad/",
          ],
          [
            "Read the manufacturing preparation scope",
            "/products/zylforge-engineering/cam/",
          ],
          [
            "Read the ZylMind assistant direction",
            "/products/zylforge-engineering/ai/",
          ],
          ["Explore the evidence standard", "/evidence/"],
        ],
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
        paragraphs: [
          "It is worth separating preparation from programming explicitly, because the two are often treated as one activity. Programming produces motion; preparation produces the conditions under which the motion is meaningful. A program is only as good as the stock, the workholding and the datums it assumes.",
          "The order matters. Deciding the datums after the toolpath is written means the toolpath may reference geometry that no setup actually establishes. The sequence runs from stock to setup to toolpath, and reversing it is how a clean program produces a wrong part.",
        ],
      },
      {
        heading: "Toolpath is not machine code",
        body: "A toolpath describes cutter motion in the model's terms. A machine runs its own dialect. The step between them — post-processing — encodes the machine's kinematics, its controller, its work offsets, its tool-change behaviour and its safe-retract conventions. A post written for one controller is not valid for another. Treat the post as a configuration that must match a specific machine, not as a generic exporter.",
        paragraphs: [
          "The boundary is easy to underestimate because the output looks like machine code. It is machine code for one machine, under one controller configuration, and treating it as portable is the same error as treating a drawing as a universal file. The post is a translation, and translations have a source and a target.",
          "It also means that a change to the machine or its controller can invalidate a program that was correct before. A controller firmware update, a different work-offset convention or a changed tool-change position are all reasons to re-verify a post rather than assume it still matches.",
        ],
      },
      {
        heading: "The target machine has to be reviewed, not assumed",
        body: "Before a program is trusted on a machine, someone has to confirm the machine's travel limits against the part, its spindle and feed capabilities against the material and tooling, its tool-change clearances, and its controller behaviour. Where a simulator is used, the simulation is only as good as the machine model behind it, and a clean simulation is not proof of a correct part.",
        paragraphs: [
          "Travel limits are the obvious check and the least often forgotten. The less obvious ones are the clearances around a tool change, the behaviour of the machine at the end of a rapid, and whether the controller interprets a feed rate along the path or per axis. Each of those can turn a program that looks correct into an unexpected motion.",
          "A machine also changes over time. Backlash, wear and a re-ground tool all move the relationship between the program and the part. A machine review is therefore not a one-off check but something that belongs alongside the machine's maintenance record.",
        ],
      },
      {
        heading: "Safety is a human responsibility",
        body: "A cutting program moves a heavy machine at speed near a person. Verification reduces risk; it does not remove it. First-run proving — single-block execution, reduced feed and rapid overrides, dry runs with the tool clear, and an operator ready at the stop — is a human procedure, not a software feature. Responsibility for a safe run sits with the operator and the workshop, never with the software that generated the file.",
        paragraphs: [
          "The first run of any new program is the moment the assumptions meet the machine. Single-block execution, a reduced feed override and a rapid override let an operator stop a motion before it becomes a collision. None of these is a substitute for a correct program; they are the last line of defence for the errors a program review did not catch.",
          "It is also worth naming who is responsible for what. The person who wrote the program, the person who set up the machine and the person who presses start are often three different people, and a safe run depends on each of them knowing which decisions are theirs.",
        ],
      },
      {
        heading: "How to verify a manufacturing claim",
        body: "A defensible claim names the machine, its controller, the post version, the material and the tooling; states the part that was actually cut; and records the measured result against the drawing, including where it did not conform. Cutting an unverified program in production, on an unproven post, is not a test — it is an incident waiting to happen.",
        paragraphs: [
          "The reason the measured result matters is that it closes the loop between the program and the part. A program that runs without error has told you about the controller; a measured part has told you about the machine, the tooling, the material and the setup. Only the second supports a claim about manufacturing.",
          "It also matters to record where the part did not conform. A record that lists only the successful features is not a verification; it is a summary. The non-conformances are the evidence that the check was real.",
        ],
      },
      {
        heading: "Stock, allowance and what the first cut establishes",
        body: "Manufacturing preparation starts with stock: the raw material a part comes from. Its form, size and condition decide the first operation and set the allowance every later cut has to work within.",
        paragraphs: [
          "Stock arrives as plate, bar, casting or near-net shape, and each brings different problems. A casting may need a first cut to establish a datum before anything else is meaningful. A plate may need facing on both sides to control thickness. A bar may need its ends squared before it can be held.",
          "Allowance is the material left for those operations and for distortion. Too little and a face cannot be cleaned up; too much and the part moves as material is removed. Neither is a toolpath decision, because both are made before a toolpath exists.",
          "The consequence is that a program built on the nominal finished size, with no allowance for a first operation, can run perfectly and still produce a part that cannot be finished. The stock decision is upstream of the toolpath and has to be made first.",
        ],
      },
      {
        heading: "Workholding and the datums a setup creates",
        body: "A setup is a decision about how a part is held, and it establishes a datum whether or not anyone has named one. The datum a setup creates is the reference every dimension in that operation is measured from.",
        paragraphs: [
          "Different workholding creates different datums. A part held in a vice on two faces is referenced to those faces. A part held on a fixture plate is referenced to the fixture. A part held in a chuck is referenced to the spindle axis. Each is valid, and each must match how the part is dimensioned if the operation is to produce the right result.",
          "The number of setups follows from the part. Every re-fixturing introduces a new opportunity for the datum to shift, so a design that can be made in fewer setups is generally easier to hold to tolerance. Where multiple setups are unavoidable, the sequence has to be planned so that each one references something already established.",
          "None of this is specific to any software. It is the physical logic of machining, and a program that ignores it will produce a part that is wrong in a way no simulation would show, because the simulation models the toolpath and not the fixture.",
        ],
      },
      {
        heading: "Tool selection and the material it has to cut",
        body: "A toolpath is only as good as the tool it assumes. Tool selection depends on the material, the feature being cut, the reach required and the rigidity of the setup, and it is a decision made with the machine in mind.",
        paragraphs: [
          "A long tool reaches into a deep pocket but deflects under load, which shows up as chatter, poor finish or an out-of-tolerance wall. A short tool is rigid but may not reach. The compromise is a function of the feature and the machine rather than of the model.",
          "The material constrains the choice further. Different materials respond differently to cutting speed, feed and cooling, and a strategy that works well in one can be unsuitable in another. The tool and the strategy travel together.",
          "Recording which tools were assumed is part of making a program reviewable. A program that assumes a tool the shop does not own, or one that has been ground back to a different length, is not the program the shop can run.",
        ],
      },
      {
        heading: "Feeds and speeds against the machine's real limits",
        body: "Feeds and speeds are where a nominal program meets the actual machine. The numbers that matter are the ones the machine can achieve and hold, not the ones a table suggests.",
        paragraphs: [
          "A machine has limits on spindle speed, feed rate, acceleration and power. A strategy that assumes a rapid acceleration the machine cannot deliver will produce a cycle time that is wrong and a surface finish that is worse than expected. The program may run, and the result will differ from the plan.",
          "The controller also matters. Different controllers handle look-ahead, tool compensation and feed overrides differently, so the same nominal motion can be executed in materially different ways. That is one reason a post-processor has to match a specific controller rather than a machine class.",
          "The honest position is that feeds and speeds are a starting point requiring proving on the actual machine, in the actual material, with the actual tool. No table and no simulation replaces that first run.",
        ],
      },
      {
        heading: "Simulation, and what it does not prove",
        body: "Simulation is useful and it is bounded. It shows what the model of the machine and the toolpath do together; it does not show what the real machine will do.",
        paragraphs: [
          "A simulation can catch gross errors: a rapid that passes through the part, a tool that gouges a face, a move that exceeds travel. Those are worth catching, and catching them in software is cheaper than catching them in metal.",
          "What simulation cannot catch is everything the model does not represent: the actual stock condition, the deflection of the tool and the part, the thermal behaviour, the state of the fixture, or a controller behaviour that differs from the model. A clean simulation is a necessary check and not a sufficient one.",
          "The dangerous reading is to treat a clean simulation as proof of a correct part. It is proof that the toolpath and the machine model are consistent with each other, which is a much smaller claim than it feels like.",
        ],
      },
      {
        heading: "An illustrative setup, and why it is not a program",
        body: "The setup below is illustrative. It is not a posted program, not a tested process and not a claim about any machine. It exists to show what a preparation decision has to record, and it deliberately omits the numbers a real program would need.",
        paragraphs: [
          "Suppose a plate part is machined from stock in two operations. The first establishes a face datum and cuts the profile; the second flips the part and cuts the features on the reverse side. The plan has to say which faces are datums, how the part is held in each operation, and how the second operation references what the first established.",
          "It also has to record the stock allowance, the tools assumed, the inspection points and who checks the part between operations. Those are the items that decide whether the two setups agree, and none of them is visible in the toolpath itself.",
          "What the plan does not establish is that the part can be made to tolerance. That depends on the machine, the tooling, the material and the operator, and it is established by cutting a part and measuring it rather than by planning one.",
        ],
      },
      {
        heading: "Inspection planning for a machined part",
        body: "Inspection is part of manufacturing preparation rather than an afterthought. Deciding what will be measured, where and by whom is what turns a program into a process that can be judged.",
        paragraphs: [
          "The first decision is which dimensions matter. A part has more dimensions than any shop measures routinely, and the ones that decide fit or function are the ones that need a plan. Naming them in advance avoids the situation where a part is measured everywhere except where it counts.",
          "The second is where in the sequence measurement happens. Some features cannot be measured after a later operation, and some dimensions are best checked while the part is still on the machine. Planning the order avoids a part that cannot be verified once it is finished.",
          "The third is who is responsible. Inspection that is assumed rather than assigned tends not to happen, and a first-article check on a new process is worth more than a routine check that confirms only that the machine is still running.",
        ],
      },
      {
        heading: "How a manufacturing workflow is handed to a shop",
        body: "A manufacturing workflow ends in a handoff, and the handoff is a set of documents and decisions rather than a file. What travels with the program decides whether the shop can act on it.",
        paragraphs: [
          "At minimum the shop needs the program, the post-processor it was produced with, the stock specification, the setup sheets, the tool list and the inspection plan. It also needs to know which revision of the model the program was built against, because a program and a model that disagree produce a part nobody can explain.",
          "It helps to know what was assumed and what was left open. A program that assumes a specific fixture is not interchangeable with one that assumes a vice, and a shop that is not told will substitute what it has and get a different result.",
          "The final item is responsibility. Someone at the shop accepts the handoff, and someone owns the first run. Naming those people is not bureaucracy; it is the difference between a process that is proved and one that is assumed.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "No toolpath strategy, post-processor, controller compatibility, collision guarantee, machine readiness or shop-floor outcome is claimed. Manufacturing output requires a documented review of the target machine and process. Ask for that record, for your machine, before you cut metal.",
        paragraphs: [
          "It does not establish that any post-processor exists, that any controller is supported, that any simulation is accurate, or that any program could be safely run. It does not establish a machine support list, a tooling library or a shop-floor outcome.",
          "What the page does establish is the sequence of decisions a manufacturing preparation would have to make and the reviews it would have to pass. Responsibility for a safe run remains with the operator and the workshop.",
        ],
        links: [
          [
            "Read the geometry and modelling scope",
            "/products/zylforge-engineering/cad/",
          ],
          [
            "Read the drawings and schedules scope",
            "/products/zylforge-engineering/drawings/",
          ],
          [
            "Request a fabrication planning review",
            "/services/fabrication-planning/",
          ],
          ["Read the site limitations", "/limitations/"],
        ],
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
        paragraphs: [
          "The failure this prevents is specific. A shop builds from revision B while the designer has released revision C; the parts are made correctly and are wrong. Nothing in the process was careless; the information simply diverged, and the drawing's lack of a controlled identity allowed it.",
          "It also matters that a revision is not the same as a version of a file. Two files can carry the same revision identifier and different content if the control is informal. The revision is meaningful only when it is managed, which is a process question rather than a file-naming one.",
        ],
      },
      {
        heading: "What a dimensioned view has to carry",
        body: "A drawing communicates intent through dimensions, tolerances, datums and notes. Critical dimensions need explicit tolerances rather than a blanket title-block default. Datums must match how the part is actually held and measured. Surface finish, material condition, edge treatment and any process requirement belong on the drawing, because a fabricator cannot infer them from geometry.",
        paragraphs: [
          "Dimensioning also has a strategy. Dimensions chained from feature to feature accumulate tolerance, while dimensions taken from a common datum do not. Which approach is appropriate depends on how the part is made and measured, and the choice should be visible rather than accidental.",
          "It helps to dimension the part the way it is inspected. If a dimension is difficult or impossible to measure with the equipment available, it will either be estimated or ignored, and either outcome undermines the drawing.",
        ],
      },
      {
        heading: "BOM and cut list are different documents",
        body: "A bill of materials lists what the assembly contains — part numbers, descriptions, materials, quantities. A cut list tells a fabricator what to cut from what stock, including allowance for the process. They serve different readers and they fail in different ways: a BOM error produces a wrong assembly, a cut-list error produces scrap. Both must trace back to the same controlled revision.",
        paragraphs: [
          "The distinction is worth keeping because the two documents are checked differently. A bill of materials is checked against the design: does the assembly contain what it should. A cut list is checked against the stock and the process: can these parts be cut from what is available, with what allowance. Different questions, different reviewers.",
          "Where a single document tries to serve both readers it usually serves neither well. The parts a designer needs to see and the instructions a saw operator needs are not the same list, and merging them hides the information each reader depends on.",
        ],
      },
      {
        heading: "Export scope is part-specific",
        body: "Exported drawings, reports and schedules inherit the limitations of their source geometry and of the export format. Dimensions may be recomputed rather than carried, annotations may not survive, and a PDF is a snapshot with no link back to the model. Decide what the recipient needs to do with the file, then verify that the exported version still supports it.",
        paragraphs: [
          "The recipient matters too. A drawing exported for a fabricator who will read it on paper is different from one exported for a supplier who will import it into their own system. The first needs to be legible and complete; the second needs to carry its data in a form that survives translation.",
          "A snapshot is not a revision. A PDF has no way to know it is out of date, so a handoff that relies on a snapshot needs another mechanism — a revision register, a controlled location — to keep recipients aligned.",
        ],
      },
      {
        heading: "The reviewer's checklist",
        body: "Before a handoff is accepted, a reviewer should confirm the revision is current and identified, that critical dimensions and tolerances are explicit, that the material and finish are stated, that quantities match the requirement, that assumptions and unresolved questions are visible, and that the recipient knows which inspection points are theirs. Anything unresolved should appear on the document, not in someone's memory.",
        paragraphs: [
          "The checklist is not a substitute for reading the document. Its value is that it catches the omissions a reader tends to fill in from expectation: a tolerance that seems obvious, a material that was mentioned in conversation, an inspection point that everyone assumed was someone else's.",
          "It also helps to record the review itself. A note of who checked the document, when and against what requirement turns a handoff into something traceable, and traceability is what makes a later question answerable.",
        ],
      },
      {
        heading: "Views, sections and how a drawing communicates intent",
        body: "A drawing communicates a part through views, and the choice of views is itself a communication decision. A view that is omitted leaves a feature unexplained; a view that is included without purpose adds noise.",
        paragraphs: [
          "Orthographic views show the part from fixed directions, and their value is that they are unambiguous about projection. A section view cuts through the part to show internal features that would otherwise be hidden. A detail view enlarges a region that carries information too fine for the main scale.",
          "The set of views has to be sufficient to describe the part without being exhaustive. A fabricator needs to understand the shape, the critical features and how the part is measured. Redundant views that do not add information make the drawing harder to read rather than easier.",
          "This is a communication standard rather than a product feature. Whatever produces the drawing, the test is whether a reader who was not in the design conversation can make the part from it and know which dimensions matter.",
        ],
      },
      {
        heading: "Tolerances, datums and the title block",
        body: "Tolerances are where a drawing stops being a picture and becomes an instruction. A dimension without a tolerance is incomplete, and a title-block default that applies to everything is often a way of avoiding the decision.",
        paragraphs: [
          "Critical dimensions need explicit tolerances, chosen to match what the function requires and what the process can hold. A blanket default applied to a critical fit is a guess, and it usually produces either an expensive part or a rejected one.",
          "Datums define the reference frame for those tolerances. A datum that does not match how the part is held and measured produces a tolerance that is met on the drawing and violated in the inspection room. Datums and tolerances are one decision rather than two.",
          "The title block carries the information that applies to the whole drawing: material, finish, scale, units and revision. It is the least glamorous part of the document and the one that most often causes a part to be made from the wrong material.",
        ],
      },
      {
        heading: "Notes, finishes and process requirements",
        body: "Geometry shows where material is. Notes say what to do with it. Finish, heat treatment, edge treatment and process requirements cannot be inferred from a shape and must be stated.",
        paragraphs: [
          "A surface finish is a requirement about how a face is produced, and it is invisible in geometry. A face that must be ground and a face that may be left as-machined are identical in a model and different in a workshop. If the note is missing, the shop will choose, and its choice may not be the one the design needed.",
          "Heat treatment and material condition belong in the same category. A part that is to be hardened after rough machining has a different sequence from one machined to final size, and the note is what tells the shop which sequence to follow.",
          "Edge treatment is the third. A chamfer that exists to remove a sharp edge and one that exists to guide assembly are different requirements with the same geometry. The note is what distinguishes them.",
        ],
      },
      {
        heading: "Revision history and how a change is traced",
        body: "A revision history is what makes a drawing a controlled document. Without it, two people can hold two versions of the same drawing and both believe they are current.",
        paragraphs: [
          "A useful history records what changed, why, who released it and when. A change described only as a new revision number tells a reader that something moved without saying what, which is almost useless at the point where it matters.",
          "The history also has to connect to the model. If the drawing corresponds to a specific model revision, that link has to be recorded, because a drawing regenerated from a later model may silently carry dimensions the released drawing did not.",
          "The practical value of this is traceability. When a part does not fit, the first question is which revision was made, and the answer has to be available from the documents rather than from memory.",
        ],
      },
      {
        heading: "Reports, and the difference between a record and a decision",
        body: "A report records information. A decision is a separate act. Reports that blur the two create the impression that a document has authority it does not have.",
        paragraphs: [
          "A calculation report records inputs, assumptions and results. A review report records what was examined and what was found. An inspection report records measurements against a specification. Each is a record of what happened, and each is only as good as the evidence behind it.",
          "A decision is a person choosing to proceed, accept, reject or change. It carries responsibility and it should be attributable. A report can inform a decision and cannot make one, however complete it is.",
          "Keeping the two apart matters for the same reason it matters everywhere on this site. A generated document is not a reviewed one, and a reviewed one is not an approved one, and treating a report as an approval moves responsibility onto a document that cannot carry it.",
        ],
      },
      {
        heading: "An illustrative drawing set, and what it omits",
        body: "The set described below is illustrative. It is not a customer drawing, not a released output and not an approved document. It exists to show the structure a handoff needs, and it deliberately stops short of any dimension that could be mistaken for a real part.",
        paragraphs: [
          "Suppose a small welded assembly is to be made. A useful set might contain an assembly drawing showing the components and their relationships, a detail drawing for each fabricated part, a bill of materials listing quantities and materials, and a note stating the welding and inspection requirements.",
          "Each document answers a different question. The assembly drawing answers how the parts go together; the detail drawings answer how each part is made; the bill of materials answers what to order; the notes answer what standard the work must meet. A set missing any of these leaves a question to the workshop.",
          "What the set does not establish is that the assembly will function. A drawing set that is complete and internally consistent can still describe a design that does not work, and no amount of documentation resolves that. The documents record the design; they do not validate it.",
        ],
      },
      {
        heading: "Handoff to fabrication and the questions it raises",
        body: "A handoff is where a document leaves engineering and becomes a job in a workshop. The questions the workshop will ask are predictable, and a good handoff answers them before they are asked.",
        paragraphs: [
          "The first is which revision is current. The second is what the tolerances mean in practice, and whether the shop can hold them with the equipment it has. The third is what material is available and whether a substitute is acceptable, which is a question only the designer can answer.",
          "Then come the process questions: whether the part can be made in the sequence the drawing implies, whether the specified finish is achievable, and how the part will be inspected. Each of these is a place where a missing note becomes a conversation, and a conversation at the machine is more expensive than one at the desk.",
          "The handoff is complete when the shop can answer all of these from the documents. That is a testable standard, and it is more useful than a general impression that the drawing looks clear.",
        ],
      },
      {
        heading: "Who approves a document, and what approval means",
        body: "Approval is a human act with a named person behind it. It is not a property of a file, and it is not something a system can confer.",
        paragraphs: [
          "Approving a drawing means accepting responsibility for what it says: that the dimensions are correct for the function, that the tolerances are achievable and appropriate, and that the document is the one the work should be done from. That is a judgement, and it belongs to someone who can answer for it.",
          "It follows that approval has a scope. A drawing approved for one purpose may not be approved for another, and a document approved for a prototype is not thereby approved for production. The scope of an approval is part of the approval.",
          "It also follows that no document on this site has been approved. Nothing here represents a released drawing, and nothing here should be treated as one. When a real document exists, its approval is recorded with the name and the scope, and that record is the evidence.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "No drawing, report, BOM or cut list produced by this software is represented here, and no export format is certified. A generated document is not a reviewed one, and a reviewed one is not an approved one. Approval is a human act by a named person, and no document on this site has been approved.",
        paragraphs: [
          "It does not establish that any drawing, schedule or report can be produced, exported or exchanged, because no build exists to produce one. It does not establish that a generated document would be complete, legible or acceptable to a fabricator.",
          "What the page does establish is what a controlled document has to carry and what a reviewer has to check. Approval remains a human act, and no document described here has been approved.",
        ],
        links: [
          [
            "Request a bill of materials or cut list",
            "/services/bom-cut-list/",
          ],
          [
            "Read the engineering documentation service",
            "/services/engineering-documentation/",
          ],
          [
            "Read the geometry and modelling scope",
            "/products/zylforge-engineering/cad/",
          ],
          ["Read the site limitations", "/limitations/"],
        ],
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
        paragraphs: [
          "It is worth being precise about the word intended. It describes a direction rather than a capability: what the assistant is for, not what it does. No build exists, so there is no behaviour to describe, and a page that described behaviour would be inventing it.",
          "The scope is deliberately limited to the parts of engineering work that are not the judgement. Requirements capture, explanation and organisation are tasks where a proposal helps and where the cost of a wrong suggestion is a little time. Analysis, approval and release are tasks where the cost is higher, and they are outside the intended role.",
        ],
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
        paragraphs: [
          "The distinction is not a technicality about confidence levels. It is a difference in kind. Proposed output has not been checked against anything; validated output has been checked against a stated standard and, where it matters, by a person. Treating the first as the second is how a plausible suggestion becomes an unexamined decision.",
          "It also means that the strength of a claim depends on which category it falls into. A statement that a solid is valid is a checked claim about a specific property. A statement that a design is good is a proposal, and no amount of fluent phrasing changes that.",
        ],
      },
      {
        heading: "Local and connected work have different boundaries",
        body: "A local workflow and a provider-backed workflow are not the same thing with different speeds; they have different data boundaries. When a provider is configured, material may leave the machine. Which provider, what is sent, what is retained and under whose terms are configuration decisions that must be made deliberately and stated plainly. Universal offline behaviour, zero telemetry and never-leaves-the-device are assertions this site does not make, because no egress audit supports them.",
        paragraphs: [
          "The distinction also affects what can be promised. A local mode can be described in terms of what it does not send; a connected mode cannot, because what leaves the machine depends on the provider and the configuration. Treating the two as one product with one privacy story would be inaccurate for both.",
          "It helps to think of the boundary as a decision the user makes rather than a feature the product has. A user who chooses a provider has chosen a data path; a user who stays local has chosen a different one. The role of the product is to make that choice visible and reversible.",
        ],
      },
      {
        heading: "Permissions and what the assistant cannot do",
        body: "An assistant that can act can act wrongly. The intended boundary is that ZylMind may propose and organise, and may not approve a design, sign a release, override a constraint verdict or execute an irreversible operation. Those are human acts, bound to a named identity and recorded. A permission model that exists only in documentation is not a control — it has to be enforced by the system that performs the action.",
        paragraphs: [
          "The boundary is also easier to trust when it is narrow. An assistant that can propose but not apply, or that can read but not write, has fewer ways to be wrong. Restricting what the assistant can do is not a limitation to be apologised for; it is the design that makes the rest of it usable.",
          "It matters too that a refusal is legible. When the assistant declines to approve a design, the user should be able to see that this is a boundary rather than a failure, and to understand where the decision does belong.",
        ],
      },
      {
        heading: "Privacy, and the honest version of it",
        body: "Engineering files are often commercially sensitive. Before connecting any provider, a user needs to know what leaves the machine, where it goes, how long it is kept, who can access it and how to delete it. That information has to come from the actual configuration in use, not from a general statement about privacy. Until a reviewed provider configuration exists for a given deployment, the honest position is that the boundary is not yet established.",
        paragraphs: [
          "The honest version of a privacy statement is therefore specific rather than general. It names the configuration, the data path and the retention, and it changes when the configuration changes. A general assurance that data is handled responsibly is not checkable and does not help a user decide whether to connect a provider.",
          "It also helps to be clear about what is not yet known. Saying that the boundary is not established is more useful than offering an assurance that has not been verified, because it tells the reader to treat the question as open rather than settled.",
        ],
      },
      {
        heading: "Why an engineering assistant is not a general chatbot",
        body: "An engineering assistant sits inside a workflow where a wrong answer has consequences. That context changes what it should do, what it should refuse, and how its output should be treated.",
        paragraphs: [
          "A general assistant is optimised to be helpful and fluent. An engineering assistant has to be optimised to be honest about what it does not know, because a fluent wrong answer about a load path or a tolerance is worse than no answer at all. The failure modes are different in kind rather than only in degree.",
          "The intended role is narrow: help capture requirements, suggest an approach, explain an unfamiliar operation, organise work and draft documentation. Each of those is a task where a proposal is useful and where the human remains the decision-maker.",
          "That narrowness is a feature. An assistant that stays inside it can be genuinely useful, and an assistant that wanders outside it becomes a source of confident errors in the place where they are most expensive.",
        ],
      },
      {
        heading: "Prompting, context and what the assistant is shown",
        body: "What an assistant can say depends on what it is shown. Context is the material the assistant has access to when it answers, and the boundary of that context is a decision rather than an accident.",
        paragraphs: [
          "If the assistant sees the model, the requirements and the material data, it can reason about the specific job. If it sees only the text of a question, it can offer only general guidance. Those are different products, and the difference should be visible to the user rather than assumed.",
          "Context also raises the question of what is included and what is left out. A model without its tolerances, a requirement without its operating conditions, or a material without its condition are all partial inputs, and an answer built on them inherits the gap.",
          "The honest practice is to show the user what the assistant was given. An answer whose context is visible can be judged; an answer whose context is hidden can only be trusted or not, and trust is not a good basis for an engineering decision.",
        ],
      },
      {
        heading: "Hallucination, and the engineering version of it",
        body: "The general risk of a generated answer being plausible and wrong is well known. In engineering the version of that risk is specific and worth naming.",
        paragraphs: [
          "The dangerous output is not an obviously absurd number. It is a reasonable-looking recommendation that cites a standard incorrectly, applies a material property outside its valid range, or describes an operation that does not exist in the tool being used. Each of those is fluent, specific and wrong.",
          "The reason this matters more than in a general context is that engineering answers are often acted on. A wrong suggestion in a conversation can be dismissed; a wrong suggestion that becomes a cut is a scrapped part or a safety issue.",
          "The only defensible response is to treat every assistant output as a proposal and to check it against something that is not the assistant. That is the whole point of the distinction between proposed and validated output, and it is why the distinction is stated on every page that touches this capability.",
        ],
      },
      {
        heading: "Deterministic checks and where they stop",
        body: "A deterministic check is one that gives the same answer for the same input and can be explained. A geometry kernel, a units converter and a rule that verifies a drawing standard are all deterministic; a generated suggestion is not.",
        paragraphs: [
          "Deterministic checks are the trustworthy part of an assisted workflow. If a kernel says a solid is valid, that is a statement about a specific property under a specific tolerance, and it can be reproduced. If a units check says a dimension is inconsistent, that is a fact about the input.",
          "What deterministic checks cannot do is decide whether a design is good. A valid solid can be an unusable part; a consistent set of dimensions can describe the wrong shape. Determinism establishes internal consistency rather than fitness for purpose.",
          "The useful architecture, then, is to let deterministic checks do what they can and to be explicit about the boundary. An assistant that proposes and a kernel that checks is a reasonable division; an assistant that proposes and is treated as if it had checked is not.",
        ],
      },
      {
        heading: "Provider selection and the terms it depends on",
        body: "When a connected provider is used, the assistant's behaviour depends on that provider: its model, its terms, its data handling and its availability. Those are configuration decisions rather than defaults.",
        paragraphs: [
          "Different providers have different terms about what happens to submitted content, how long it is retained and who can access it. For engineering files that is commercially sensitive information, and the terms are part of whether a provider is usable at all for a given job.",
          "Availability is the second dependency. A connected workflow stops working when the connection does, and that is a different kind of failure from a local one. A workflow that assumes connectivity needs a plan for when it is absent.",
          "The honest position is that the boundary is not yet established for any specific deployment. Until a reviewed provider configuration exists, with its terms and its data path documented, the safe description is that the assistant direction depends on decisions that have not been made.",
        ],
      },
      {
        heading: "An illustrative assistant interaction, and its limits",
        body: "The interaction below is illustrative. It is not a captured session, not a demonstration of a working product and not a transcript of anything that has happened. It exists to show where the human review belongs.",
        paragraphs: [
          "Suppose a user asks the assistant to suggest a modelling approach for a bracket with a bore that must be machined after welding. A plausible response might outline a sequence: model the bracket without the bore, allow material for post-weld machining, and add the bore as a separate operation referenced to the welded datum.",
          "That is a reasonable proposal. It is also unverified: it assumes the weld distortion is manageable, that the bore tolerance can be held after welding, and that the datum chosen is accessible. None of those assumptions has been checked by the assistant, and each could be wrong for a specific job.",
          "What the interaction does not establish is that the approach will work. It establishes that the assistant can produce a plausible starting point, which a human then has to test against the material, the process and the tolerance requirement.",
        ],
      },
      {
        heading: "Human approval and the record it creates",
        body: "The final step in any assisted workflow is a human decision. That decision should leave a record, because a decision without a record cannot be reviewed later.",
        paragraphs: [
          "Approval means a named person accepted a specific proposal at a specific time, having checked it against stated criteria. The record of that approval is what allows someone else to understand, later, why the design is the way it is.",
          "The record also protects the approver. If a decision is challenged, the record shows what was known and what was checked at the time. That is a fairer basis for reviewing a decision than reconstructing it from memory.",
          "None of this is a product feature being claimed. It is a description of what responsible use would require, and it applies whether the assistant is involved or not. The assistant changes what is proposed, not who is accountable.",
        ],
      },
      {
        heading: "What would have to be true before ZylMind is trusted",
        body: "Trust in an engineering assistant is not a feeling; it is a set of conditions. Naming them is the honest way to describe where this direction stands.",
        paragraphs: [
          "A specific configuration would have to exist: a named provider or a defined local mode, with its data path documented and its terms reviewed. The assistant's context would have to be visible to the user, and its outputs would have to be clearly marked as proposals.",
          "Deterministic checks would have to cover the claims that matter, and the boundary of those checks would have to be stated. Approval would have to be attributable and the record of it retained. Failure modes would have to be known, including what happens when the provider is unavailable or the context is incomplete.",
          "Until those conditions hold, the accurate description of ZylMind is that it is an intended direction with a stated purpose and an unverified boundary. This page does not claim more than that, and no reader should infer more from it.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "No model, provider, accuracy, offline scope or privacy guarantee is claimed. Approval must be assessed for each workflow, and a visual status indicator does not approve a design. Cryptographic integrity is a separate concern from engineering validation: a signature can show that a record is unchanged and attributable without saying anything about whether the design is sound.",
        paragraphs: [
          "It does not establish that ZylMind exists, that any provider is configured, that any context is available to an assistant, or that any output would be accurate, private or safe to act on. It does not establish an offline scope, an approval workflow or a permission model.",
          "What the page does establish is the boundary between proposed and validated output, and the conditions that would have to hold before the direction could be trusted. Those conditions are stated so that they can be checked rather than assumed.",
        ],
        links: [
          [
            "Read the geometry and modelling scope",
            "/products/zylforge-engineering/cad/",
          ],
          [
            "Read the analysis capability scope",
            "/products/zylforge-engineering/fea/",
          ],
          ["Review the trust and data boundaries", "/trust/"],
          ["Read the privacy summary", "/privacy/"],
        ],
      },
    ],
  },
  {
    path: "/products/zylcode/workflow/",
    title: "Workflow in the project-to-evidence workflow.",
    eyebrow: "ZylCode · Project-to-evidence workflow",
    description:
      "The intended ZylCode sequence: understand, plan, build, run, inspect, repair, verify and retain evidence. ZylCode is planned, so this describes a design intention rather than observed behaviour.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "Why a workflow is described before a product exists",
        body: "ZylCode is planned, and a planned product can still be described usefully if the description is about the workflow rather than the features. A workflow can be argued about, reviewed and improved before any code exists.",
        paragraphs: [
          "The sequence this direction is built around is understand, plan, build, run, inspect, repair, verify and retain evidence. Each stage produces something the next stage depends on, and the value of writing it down is that it makes those dependencies visible.",
          "Describing a workflow also sets expectations honestly. A reader can see that the direction is about producing a reviewable result rather than about producing code quickly. Those are different goals with different measures of success.",
          "What this page is not is a feature list. It does not say what ZylCode will do, because no build exists and no behaviour has been observed. It says what the workflow is for and what each stage would have to establish.",
        ],
        items: [
          "Understand the project before changing it",
          "Plan a change and state what it should achieve",
          "Run a check and read the result honestly",
          "Retain evidence a second person can inspect",
        ],
      },
      {
        heading: "Understand: the context a change starts from",
        body: "The first stage is understanding, and it is the one most often skipped. A change made without understanding the project it lands in is a guess that happens to compile.",
        paragraphs: [
          "Understanding means knowing what the code does, what depends on it, what conventions it follows and what has already been tried. It also means knowing what is not known, because the gaps are where a change is most likely to break something.",
          "In a large or unfamiliar repository this stage is where most of the effort sits. The intended direction is that the understanding is captured rather than held in one person's head, so that it can be reviewed and reused.",
          "The limit is that understanding is always partial. A workflow can make the known part explicit and the unknown part visible, and it cannot make either complete. A change is always made on an incomplete picture.",
          "It also helps to write the understanding down where a reviewer can reach it. A summary of what a subsystem does, what depends on it and what is uncertain turns a private mental model into something another person can challenge, which is the point.",
          "The cost of this stage is real, and it is the reason it is often skipped. The argument for spending it is that the same information is needed by whoever reviews the change, so producing it early is not overhead but deferred necessity.",
        ],
      },
      {
        heading: "Plan: proposing a change before writing one",
        body: "Planning turns understanding into a proposal. The output of this stage is a description of what will change, why, and how it will be checked, before any code is written.",
        paragraphs: [
          "A plan is useful because it is cheap to disagree with. Reviewing a described change takes minutes; reviewing a written one takes hours. Moving the review earlier is one of the few reliable ways to reduce the cost of being wrong.",
          "A plan should state its assumptions and its risks as well as its steps. A plan that lists only the intended edits hides the places where it might not work, which are exactly the places a reviewer needs to see.",
          "This stage does not establish that the plan is correct. It establishes that the plan is explicit, which is what makes it reviewable.",
        ],
      },
      {
        heading: "Build: what a change is made against",
        body: "Building is the act of making the change. What matters for reviewability is that the change is made against a known state and that the relationship between the plan and the result is visible.",
        paragraphs: [
          "A change made against an unidentified revision cannot be reviewed, because a reviewer cannot tell what it was built on. Recording the starting point is what makes the difference meaningful.",
          "It also helps if the change is scoped. A large change that touches many concerns is hard to review and hard to reverse. A smaller change that does one thing can be inspected, tested and undone independently.",
          "The honest limit is that building produces a change rather than a correct one. The change is a proposal until it has been run, inspected and verified, and the later stages exist precisely because building does not settle the question.",
        ],
      },
      {
        heading: "Run: executing code and capturing what happened",
        body: "Running is how a change meets reality. The value of this stage is not that the code runs, but that the run produces a record of what happened.",
        paragraphs: [
          "A run that succeeds and leaves no trace is nearly useless for review. A run that records its inputs, its environment, its output and any errors is something a second person can examine and, if possible, repeat.",
          "Running also includes the cases that fail. A test that fails is information, and a workflow that hides failures or retries until they pass is producing a misleading record rather than a useful one.",
          "This stage does not establish correctness. It establishes that the code did something under specific conditions, and the conditions are part of what it establishes.",
        ],
      },
      {
        heading: "Inspect: reading a result instead of trusting it",
        body: "Inspection is the deliberate reading of what the run produced. It is distinct from running, because a run can be observed without being understood.",
        paragraphs: [
          "Inspection asks whether the output matches what the plan expected, and where it does not, why. It also asks what the run did not cover: which paths were not exercised, which inputs were not tried, which environment was not tested.",
          "The habit this stage is meant to build is scepticism about a passing result. A green check that exercises the wrong thing is worse than a red one, because it produces confidence without evidence.",
          "Inspection cannot be automated away entirely. A tool can report what happened; deciding whether it matters is a judgement about the system, and it belongs to someone who understands the system.",
          "It helps to inspect against the plan rather than against a feeling. The plan said what the change should achieve and how it would be checked, so inspection becomes a comparison of expectation with observation rather than a general impression that the result looks fine.",
          "Where a result is surprising, the useful response is to treat the surprise as information. A result that is better or worse than expected usually means the model of the system is incomplete, and that is worth knowing before the change is accepted.",
        ],
      },
      {
        heading: "Repair: what happens when a check fails",
        body: "Repair is the stage that most workflows leave implicit. A failed check is normal, and what matters is that the response to it is recorded rather than lost.",
        paragraphs: [
          "A repair should say what was wrong, what was changed in response and what was re-checked afterwards. A fix applied without that record leaves no way to know whether the original problem was understood or merely suppressed.",
          "It also matters that a repair does not silently widen its scope. A failed check that leads to a rewrite of a larger area has changed more than the problem required, and the review burden grows accordingly.",
          "The limit is that a repair addresses a symptom until it is shown to address the cause. A check that passes after a change is evidence about the check, not proof that the underlying problem is gone.",
        ],
      },
      {
        heading: "Verify: what a check can and cannot establish",
        body: "Verification is the stage that decides whether a change is acceptable, and its scope is narrower than it usually feels. A check establishes what it tests and nothing more.",
        paragraphs: [
          "A passing unit test establishes that a specific behaviour holds for specific inputs. It does not establish that the feature works end to end, that it performs adequately, or that it is safe to deploy. Those are different claims requiring different checks.",
          "Verification is strongest when its limits are stated. A workflow that says which checks ran, which did not and what remains uncertain produces a more trustworthy result than one that reports a single pass or fail.",
          "It also helps to distinguish verification from validation. Verification asks whether the change was built correctly; validation asks whether the right thing was built. A workflow can succeed at the first and fail at the second, and the difference is easy to lose.",
        ],
      },
      {
        heading: "Evidence: what would be retained, and for whom",
        body: "The final stage is evidence, which is what makes the whole sequence reviewable after the fact. Evidence is not a log dump; it is the material a second person needs in order to reach the same conclusion.",
        paragraphs: [
          "Useful evidence includes the plan, the change, the inputs and environment of each run, the results including failures, and the record of what was checked and by whom. It is what allows a decision to be reviewed rather than taken on trust.",
          "Retention raises its own questions: how long evidence is kept, who can see it, and what is removed when it contains sensitive material. Those are policy decisions a workflow has to accommodate rather than assume.",
          "The honest limit is that evidence records what was done and cannot guarantee that what was done was right. It makes review possible; it does not replace it.",
        ],
      },
      {
        heading: "Human checkpoints across the sequence",
        body: "The sequence only works if a person is present at the points where a decision matters. Naming those points is part of describing the workflow honestly.",
        paragraphs: [
          "Understanding a system, approving a plan, judging whether a result is meaningful and accepting a verified change are all human acts. A workflow that automates the steps between them is useful; one that automates the checkpoints has removed the accountability that makes the output trustworthy.",
          "The checkpoints also define where a change can stop. A plan that is rejected ends the sequence cheaply; a change that is deployed before its checkpoints are reached is expensive to unwind.",
          "This page describes where those checkpoints would sit. It does not claim that any of them has been implemented, because no build exists to implement them in.",
        ],
      },
      {
        heading: "Where the sequence can break down",
        body: "A workflow is useful in part because it makes failure points visible. Each stage of the sequence has a characteristic way of going wrong, and naming them is more useful than pretending the sequence is smooth.",
        paragraphs: [
          "Understanding fails when it stops early. A change is made on a partial picture and the gap is only discovered when something else breaks. The symptom is a fix that works and a system that does not.",
          "Planning fails when it is skipped or when it is written after the work. A plan produced retrospectively describes what happened rather than what was intended, and it cannot be reviewed as a proposal.",
          "Running and inspecting fail together when a passing result is accepted without asking what it covered. The dangerous outcome is not a red check but a green one that exercised the wrong thing.",
          "Verification fails when its scope is overstated. A check that establishes one behaviour is reported as though it established the feature, and the gap between the two is where defects survive.",
          "Evidence fails when it is incomplete or unusable. A record that a second person cannot read is not evidence, however much of it there is.",
        ],
      },
      {
        heading: "What a reader should take from an intended workflow",
        body: "This page describes a sequence that does not yet exist in a build. What a reader can take from it is a way of thinking about software work rather than a set of features.",
        paragraphs: [
          "The transferable idea is that a change should be reviewable at every stage, not only at the end. A change with a written plan, a recorded run and a stated verification scope is easier to trust than one that arrives fully formed, regardless of what tooling produced it.",
          "The second idea is that human checkpoints are part of the design rather than an admission of weakness. A workflow that automates the mechanical steps and leaves the decisions to people is more useful than one that blurs the two.",
          "The third is that honesty about scope is a feature. A result that says what it checked and what it did not is more valuable than one that reports a single verdict, because it lets the reader judge how much of the question has actually been answered.",
          "None of this requires ZylCode to exist. It is a description of how careful software work proceeds, and it is offered as such rather than as a product promise.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a planned software workflow. No verified downloadable product, no autonomous correctness guarantee and no observed behaviour is established here.",
        paragraphs: [
          "It does not establish that ZylCode exists in any build, that any stage of the sequence has been implemented, or that the workflow produces a correct or complete result. It does not establish that a check verifies more than the specific behaviour it exercises.",
          "It does not establish a release date, a supported platform, an integration or a cost. It does not establish that evidence would be retained in any particular form or for any particular period.",
          "Where a reader needs a working tool, the honest position is that none is offered, and the accurate description of this page is that it states an intended sequence and its boundaries.",
        ],
        links: [
          [
            "Read the repository intelligence direction",
            "/products/zylcode/repository-intelligence/",
          ],
          ["Read the agent boundaries direction", "/products/zylcode/agents/"],
          ["ZylCode documentation direction", "/docs/zylcode/"],
          ["Check what is actually released", "/releases/"],
        ],
      },
    ],
  },
  {
    path: "/products/zylcode/repository-intelligence/",
    title: "Repository intelligence in the project-to-evidence workflow.",
    eyebrow: "ZylCode · Repository context direction",
    description:
      "The intended repository-understanding direction for ZylCode: what a codebase contains as context, where an answer would have to come from, and the privacy and scope boundaries it would need.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "What repository intelligence would be for",
        body: "Repository intelligence is the part of the ZylCode direction concerned with understanding a codebase: what it contains, how it is structured, and where a question can be answered from.",
        paragraphs: [
          "The problem it addresses is familiar to anyone who has joined an unfamiliar project. The information needed to make a safe change is spread across files, conventions, history and the heads of people who have been there longer. Gathering it is slow, and doing it badly is how a change breaks something nobody was looking at.",
          "The intended value is to make that context retrievable and, importantly, attributable. An answer that says where it came from can be checked; an answer that does not is a claim without a source.",
          "This is a planned direction. Nothing described here has been implemented, and no repository has been analysed by a ZylCode build, because no such build is offered.",
        ],
        items: [
          "Understand structure, conventions and history",
          "Trace where a value or behaviour comes from",
          "State the scope that was examined",
          "Admit what could not be determined",
        ],
      },
      {
        heading: "What a repository actually contains as context",
        body: "A repository is more than its files. It carries structure, conventions, history, configuration, dependencies and tests, and each of those is a different kind of context with a different reliability.",
        paragraphs: [
          "The files describe what the code is. The history describes how it got that way, including changes that were tried and reverted. The tests describe what the project believes about its own behaviour, which is not always the same as what it does.",
          "Conventions are the least explicit and often the most important. Naming, structure and error handling follow patterns that may never be written down, and a change that ignores them can be functionally correct and still wrong for the project.",
          "A useful intelligence layer would have to distinguish these kinds of context, because they support different strengths of conclusion. History is evidence about intent; a test is evidence about behaviour; a convention is a pattern that may have exceptions.",
        ],
      },
      {
        heading: "Provenance: where an answer would have to come from",
        body: "Provenance is the record of where a statement came from. In a codebase that means pointing at the file, the line, the commit or the test that supports an answer.",
        paragraphs: [
          "An answer with provenance can be checked in minutes, and it can be wrong in a way the reader can see. An answer without provenance has to be taken on trust, which is a poor basis for changing a system.",
          "Provenance also makes staleness visible. A statement tied to a specific commit is clearly a statement about that commit; a statement with no anchor drifts out of date without anyone noticing.",
          "The honest design goal is that every substantive claim carries its source. Where a claim cannot be sourced, the useful behaviour is to say so rather than to phrase it confidently.",
          "Provenance is also what makes disagreement possible. Two people can only resolve a dispute about what a codebase does if both can point at the source they relied on. Without that, the disagreement is about memory rather than about the code.",
          "It is worth being precise about the level of provenance. A file reference is weaker than a line reference, which is weaker than a commit-pinned line reference, because each successive anchor narrows the window in which the statement was true.",
        ],
      },
      {
        heading: "Scope: what would be read and what would be ignored",
        body: "Scope defines the boundary of what an intelligence layer examines. A repository has more content than any analysis needs, and the boundary has to be chosen deliberately.",
        paragraphs: [
          "Some of that content is irrelevant: generated files, vendored dependencies, build output and binary assets. Including them adds noise and can mislead an answer. Excluding them means the boundary is a judgement that should be stated.",
          "Other content is sensitive. Configuration may contain secrets, and history may contain material that was removed but is still present in older commits. A layer that reads a repository has to contend with both.",
          "The scope decision also interacts with freshness. A layer that reads the working tree sees uncommitted work; one that reads a commit sees a stable state. Those are different questions and they answer differently.",
        ],
      },
      {
        heading: "Privacy and the boundary of a project",
        body: "A codebase is often the most sensitive asset a team has. Any tool that reads one has to be explicit about where the content goes and what is retained.",
        paragraphs: [
          "A local analysis keeps content on the machine. A provider-backed analysis sends it somewhere. Those are different data boundaries, and the difference should be a deliberate choice made by the user rather than a property of a default.",
          "The questions to answer are concrete: what is read, where it is sent, who can access it, how long it is kept and how it is deleted. For commercial source code, those questions are part of whether the tool is usable at all.",
          "No reviewed configuration exists for this direction, so the honest position is that the boundary is not yet established. That is a limit of the current state rather than a claim about a future one.",
        ],
      },
      {
        heading: "Example questions, and the answers they would need",
        body: "The clearest way to describe an intelligence direction is through the questions it is meant to help with, and what a good answer to each would have to contain.",
        paragraphs: [
          "A question such as where a value is computed needs an answer that names the file and the function, and that distinguishes the place the value is defined from the places it is used. A question about why a change was made needs an answer anchored to a commit and its message, with the caveat that commit messages are often incomplete.",
          "A question about what would break if a function changed needs an answer that traces the callers, and it needs to state what it could not trace, because dynamic dispatch and reflection create dependencies that static reading can miss.",
          "In each case the answer is useful because it is specific and bounded. An answer that is broad and confident is less useful than one that is narrow and sourced.",
        ],
      },
      {
        heading: "Staleness, and why context goes out of date",
        body: "Any understanding of a codebase has a shelf life. Code changes, and an answer that was correct at one commit may be wrong at the next.",
        paragraphs: [
          "Staleness is not a bug to be eliminated; it is a property to be managed. The useful response is to anchor answers to a revision and to be clear when an answer predates a change.",
          "It also helps to distinguish stable context from volatile context. The overall architecture of a project changes slowly; the details of a function change often. Treating both with the same confidence is a mistake.",
          "The honest behaviour is to say when an answer was formed and what it was formed against, so that the reader can judge how much it is likely to have moved.",
          "It also helps to record what triggered the answer. An answer formed while investigating a specific problem carries the assumptions of that investigation, and those assumptions are part of understanding what the answer does and does not cover.",
          "Where a codebase changes quickly, the useful posture is to treat every answer as provisional and to re-check the ones a decision depends on. That is slower than trusting the answer, and it is the only posture that stays accurate.",
        ],
      },
      {
        heading: "Unsupported claims about repository understanding",
        body: "This direction is easy to overclaim, so it is worth stating plainly what it does not do. The following are not established by anything on this page.",
        items: [
          "That any repository has been analysed by a ZylCode build",
          "That an answer would be complete or correct",
          "That all dependencies or callers would be traced",
          "That generated or vendored content would be handled correctly",
          "That sensitive material would be detected and excluded",
          "That an analysis would stay current as the code changes",
        ],
        paragraphs: [
          "Each of those is a question a real implementation would have to answer with evidence. Until then, the accurate description is that repository intelligence is an intended capability with a stated purpose and no verified behaviour.",
          "The list is deliberately specific. A vague disclaimer is easy to ignore; a list of concrete unestablished claims is harder to misread.",
          "Where a reader needs one of these properties, the honest next step is to ask whether a build exists that demonstrates it, and to treat the absence of an answer as the answer.",
        ],
      },
      {
        heading: "How a repository answer would be checked",
        body: "A repository answer is checked the way any claim is checked: by following it back to its source and confirming that the source says what the answer claims.",
        paragraphs: [
          "For a statement about code that means opening the file and reading it. For a statement about history it means finding the commit and reading the change. For a statement about behaviour it means running the test or the program and observing the result.",
          "The check is cheap when provenance is present and expensive when it is not, which is the practical argument for provenance in the first place. A claim that cannot be checked in a reasonable time is not really usable.",
          "What a check cannot do is confirm that the answer was complete. Confirming a cited source says that the source supports the claim; it says nothing about the sources that were not cited.",
          "It helps to check the answer against the code rather than against another answer. Two generated answers can agree and both be wrong, and agreement between them is not evidence about the codebase.",
          "The check also has a stopping point. Once the specific claim is confirmed against its source, the check is complete; verifying the whole codebase is a different activity with a different purpose.",
        ],
      },
      {
        heading: "The inputs a repository question depends on",
        body: "A repository question is only answerable if certain things are known about the repository it concerns. The inputs are unglamorous, and they decide whether an answer can be trusted.",
        items: [
          "Which revision, branch or working state is being examined",
          "Which directories are in scope and which are excluded",
          "Whether generated and vendored content is included",
          "Which language versions, build tools and dependencies are assumed",
          "Whether history is available or only the current tree",
          "What the question is actually asking for",
        ],
        paragraphs: [
          "The revision matters because a codebase is not one thing. An answer about the working tree describes uncommitted work; an answer about a commit describes a stable state; an answer about a branch describes something that may never be merged. Each is a different question.",
          "The scope matters because a repository contains more than its source. Build output, vendored dependencies and generated files can dominate a search while carrying no useful information, and a scope that includes them produces noise rather than context.",
          "The last input is the question itself. A vague question produces a vague answer, and the useful discipline is to ask for something specific: where a value is computed, why a change was made, what would break if a function changed. Those are answerable; whether the code is good is not.",
        ],
      },
      {
        heading: "Where a repository answer stops being useful",
        body: "An answer about a codebase has a natural limit, and knowing where it sits is part of using the answer well. Beyond that limit, more detail does not add confidence.",
        paragraphs: [
          "An answer stops being useful when it describes intent rather than behaviour. What the code was meant to do is recorded in comments, names and commit messages, and none of those is authoritative about what it does. Behaviour is established by running the code, not by reading it.",
          "It also stops being useful when the question depends on runtime context the repository does not contain. Configuration, environment variables, feature flags and data can all change behaviour, and a static answer cannot see them. Where those matter, the repository is only part of the picture.",
          "A third limit is scale. An answer that summarises a large subsystem necessarily compresses, and compression loses the exceptions that matter. A summary is a starting point for reading, not a replacement for it.",
          "The honest use of a repository answer is to treat it as a pointer with a source. It tells you where to look and what someone believed; confirming what is true remains a separate step, and it is the step that cannot be skipped.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a planned capability. No repository has been analysed, no answer has been produced, and no understanding of any codebase is claimed.",
        paragraphs: [
          "It does not establish that ZylCode exists in any build, that repository intelligence has been implemented, or that an answer would be correct, complete or current. It does not establish that dependencies, callers or generated content would be handled correctly.",
          "It does not establish any data boundary, retention period or deletion route, because no reviewed configuration exists. A reader should not assume that project content would stay local, nor that it would leave the machine.",
          "It does not establish a release date, a supported platform or a cost. Where a team needs this capability today, the honest position is that nothing on this site provides it.",
        ],
        links: [
          [
            "Read the project-to-evidence workflow",
            "/products/zylcode/workflow/",
          ],
          ["Read the agent boundaries direction", "/products/zylcode/agents/"],
          [
            "Project boundaries in the documentation direction",
            "/docs/zylcode/projects/",
          ],
          ["Review the trust and data boundaries", "/trust/"],
        ],
      },
    ],
  },
  {
    path: "/products/zylcode/agents/",
    title: "Agents in the project-to-evidence workflow.",
    eyebrow: "ZylCode · Agent boundaries direction",
    description:
      "The intended agent direction for ZylCode: roles, permissions, tool boundaries, failure and rollback, the evidence an agent would leave, and where human review belongs.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "What an agent is meant to be here",
        body: "In the ZylCode direction an agent is a component that can take actions toward a goal rather than only answering a question. That shift from answering to acting is what makes the boundary around it matter.",
        paragraphs: [
          "An assistant that answers can be wrong harmlessly: the reader decides what to do with the answer. An agent that acts can be wrong with consequences, because the action has already happened by the time anyone reads the result.",
          "The intended role is narrow and explicit: perform a defined task within a stated scope, using stated tools, and leave a record of what it did. Anything outside that scope is not the agent's to do.",
          "This is a planned direction. No agent runs in any build offered by this site, and nothing here describes observed behaviour.",
        ],
        items: [
          "A stated task within a stated scope",
          "A defined set of tools and permissions",
          "A record of what was done and what failed",
          "A human checkpoint before irreversible action",
        ],
      },
      {
        heading: "Roles an agent might hold, stated as intent",
        body: "A role is a description of what an agent is for and what it is allowed to touch. Roles exist to make scope visible before anything runs.",
        paragraphs: [
          "A role might be to read a codebase and summarise a subsystem, to propose a change and its tests, to run a check and report the result, or to prepare a change for human review. Each has a different blast radius, and the smaller the radius the easier the role is to make safe.",
          "Roles also have different failure modes. A summarising agent that is wrong wastes time. An agent that edits files and is wrong changes the system. Treating those two with the same permissions would be a design error.",
          "The honest way to describe roles at this stage is as intentions with proposed boundaries rather than as implemented behaviours. What matters is that the boundary is stated, not that the agent exists.",
          "It also helps to define what a role must not do, not only what it may do. A summarising agent that must not edit files, or a proposing agent that must not merge, has a boundary that can be checked rather than inferred from the description of its purpose.",
          "Roles should also be stable. If an agent's permissions change with each task, the boundary is no longer a boundary, and the record of what it was allowed to do becomes impossible to reconstruct after the fact.",
        ],
      },
      {
        heading: "Permissions and the principle of least authority",
        body: "The controlling idea for an acting component is least authority: it should hold the smallest set of permissions that lets it do its job, and no more.",
        paragraphs: [
          "An agent that only needs to read should not be able to write. An agent that only needs to propose should not be able to merge. An agent that only needs to run tests should not be able to deploy. Each restriction removes a class of failure rather than an instance of one.",
          "Least authority is also a design constraint on the system around the agent. Permissions have to be enforceable by the thing that performs the action, not merely documented as a policy, because a policy that is not enforced is not a control.",
          "The intended position is that permissions are attached to roles and recorded, so that it is possible to say what an agent could have done as well as what it did. That record is what makes an incident reviewable.",
        ],
      },
      {
        heading: "Tool boundaries and the side effects they carry",
        body: "An agent acts through tools, and every tool carries side effects. Naming the side effects is part of deciding whether an agent should have the tool at all.",
        paragraphs: [
          "A read tool has almost no side effect. A write tool changes files. A network tool can send data outside the machine. A deployment tool can change a running system. These are qualitatively different, and a permission model that treats them as one class of tool is not describing the risk.",
          "Side effects also accumulate. An agent that makes many small writes can produce a large change that no single step appeared to authorise. The boundary has to account for the aggregate and not only the individual call.",
          "The honest practice is to state, for each tool, what it can change and whether that change is reversible. Tools whose effects cannot be undone deserve a different level of review from tools whose effects can.",
        ],
      },
      {
        heading: "Failure, rollback and what a reversal requires",
        body: "Any acting component will sometimes do the wrong thing. What matters is whether the wrong thing can be undone and whether the failure is visible.",
        paragraphs: [
          "Some actions are reversible: a file edit can be reverted, a branch can be discarded. Others are not: a message sent, a deployment run, a secret exposed. The distinction should determine how much review an action needs before it happens.",
          "Rollback also requires a known starting point. A change that can be reverted is one made against an identified state; a change made against an unknown state can only be undone by guessing.",
          "The limit is that rollback restores a previous state and does not restore everything. Time spent, data exposed and side effects on external systems are not undone by reverting a change. Reversibility reduces the cost of failure; it does not remove it.",
        ],
      },
      {
        heading: "Evidence of what an agent actually did",
        body: "An acting component should leave a record sufficient for a second person to reconstruct what it did. That record is what separates an accountable workflow from an opaque one.",
        paragraphs: [
          "A useful record includes the task, the tools used, the inputs, the outputs, the decisions taken and any errors. It also includes what the agent did not do, where a step was skipped or a check was not run.",
          "The record has a second purpose beyond review: it is the material for improving the agent. Without it, failures can only be described anecdotally, and anecdotes are a poor basis for changing a system.",
          "The honest limit is that a record is a description of what was done and not a guarantee that what was done was right. It makes accountability possible without conferring correctness.",
          "It helps to record the boundary as well as the action. Knowing that an agent had permission to write but chose not to, or that it lacked permission for a step and reported that, is part of understanding what happened.",
          "The record is also only useful if it can be found. A record that exists but cannot be located by the person reviewing the change is functionally absent, which is why retention and retrieval are part of the design rather than an afterthought.",
        ],
      },
      {
        heading: "Human review and where it belongs in the loop",
        body: "The loop between an agent and a person has to have defined checkpoints, or review becomes a formality applied after the fact.",
        paragraphs: [
          "The strongest checkpoint is before an irreversible action. A person approves the action with enough context to judge it, and the approval is recorded. Where the action is reversible, a lighter checkpoint can be justified.",
          "The second checkpoint is at the end of a task, where a person accepts the result. Acceptance is a decision, and it should be made by someone who can state what the agent did and what remains uncertain.",
          "Where a checkpoint sits determines how much authority an agent holds in practice. An agent that can act up to a checkpoint and no further is easier to trust than one whose limits are defined only by instruction.",
        ],
      },
      {
        heading: "An illustrative agent task, and its limits",
        body: "The task below is illustrative. It is not a run, not a captured session and not a description of implemented behaviour. It exists to show where the boundaries would sit.",
        paragraphs: [
          "Suppose an agent is asked to add a validation check to a function and update its tests. A bounded version of that task would let the agent read the relevant files, propose an edit, run the existing tests and report the result. It would not let the agent change the function's public interface, alter unrelated files or merge the change.",
          "The human checkpoint would be the acceptance of the proposal, made after reading the difference and the test result. If a test failed, the agent's next step would be to report the failure rather than to widen the change until something passed.",
          "What the task does not establish is that the added check is correct. A test that passes confirms the behaviour it exercises, and it does not confirm that the validation is complete or that the function is right.",
        ],
      },
      {
        heading: "Why autonomy is not the goal",
        body: "It is tempting to measure an agent by how much it can do without help. That measure points in the wrong direction for engineering and software work.",
        paragraphs: [
          "The goal is a trustworthy result rather than an unattended one. An agent that does less but leaves a clear record and a clean checkpoint is more useful than one that does more and leaves a trail nobody can follow.",
          "Autonomy also shifts risk without shifting responsibility. If an agent acts alone and is wrong, the accountability still lands on the people who chose to run it and on the system that permitted it. Moving the work does not move the responsibility.",
          "The intended position is that agents propose and perform bounded actions while people hold the decisions. That is a smaller ambition than full autonomy, and it is the one that matches the consequences.",
        ],
      },
      {
        heading: "Where an agent boundary would have to be enforced",
        body: "A boundary is only real if something enforces it. For an acting component, the enforcement point is the system that performs the action rather than the instruction that describes it.",
        paragraphs: [
          "If an agent is permitted to write files, the boundary has to be enforced by the file system or the tool that writes, not by a prompt asking it to be careful. A prompt is a suggestion; a permission check is a control. The difference shows up exactly when it matters, which is when the agent is wrong.",
          "Enforcement also has to be visible. A user should be able to see what an agent is permitted to do before it runs, rather than discovering the boundary from a failure. A permission model that exists only in the implementation is a surprise waiting to happen.",
          "The enforcement point determines the granularity of control. An agent that runs as the user can do anything the user can do; one that runs with a restricted identity can do less. Choosing the identity is choosing the boundary, and it is a decision that has to be made deliberately.",
          "None of this is implemented for the ZylCode direction, and none of it is claimed. It is a description of where the boundary would have to sit for the direction to be trustworthy.",
        ],
      },
      {
        heading: "The difference between an agent and an automation script",
        body: "An automation script and an agent can both act without a person pressing a button each time. The difference is what decides the next step, and that difference changes what review is needed.",
        paragraphs: [
          "A script follows a fixed sequence. Its behaviour is determined in advance, and if the situation does not match what it was written for, it fails in a way that is usually visible. Its risk is predictable because its logic is fixed.",
          "An agent decides its next step from the situation. That is what makes it useful on tasks with many possible paths, and it is also what makes it harder to review: the sequence of actions is not known until it runs, so the review has to be of the boundary rather than of the steps.",
          "This is why agent design leans so heavily on permissions and evidence. Where the path cannot be predicted, the constraints and the record are what make the behaviour reviewable. An agent without either is an unconstrained process with an unpredictable sequence.",
          "For the ZylCode direction, the intended position is that agents act inside boundaries that can be enforced and leave records that can be read. Both of those are design intentions, and neither has been built.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a planned direction. No agent exists in any build offered by this site, and no behaviour is claimed.",
        paragraphs: [
          "It does not establish that any agent can read, write, run, deploy or communicate, that any permission model has been implemented, or that any tool boundary is enforced. It does not establish rollback behaviour, evidence retention or review checkpoints.",
          "It does not establish that an agent would produce a correct or safe result, or that its actions would be reversible. It does not establish a release date, a supported platform or a cost.",
          "The illustrative task above is labelled as such precisely so that it cannot be read as a demonstration. Where a team needs an accountable automation workflow today, the honest position is that this direction does not yet provide one.",
        ],
        links: [
          [
            "Read the project-to-evidence workflow",
            "/products/zylcode/workflow/",
          ],
          [
            "Read the repository intelligence direction",
            "/products/zylcode/repository-intelligence/",
          ],
          ["The ZylCode documentation direction", "/docs/zylcode/"],
          ["Review the trust and data boundaries", "/trust/"],
        ],
      },
    ],
  },
];

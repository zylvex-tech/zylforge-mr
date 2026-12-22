/**
 * GENERATED FILE — do not edit.
 *
 * The search index for `/search/`, `/gallery/`, `/faq/`,
 * `/products/compare/` and `/assistant/`.
 *
 * Regenerate with `node scripts/gen-page-index.mjs`. `verify-static.mjs`
 * re-derives it from the same `pages` array the site renders and fails the
 * build if this file differs, so it can never drift from the content.
 *
 * It exists so those five routes do not import `content/pages` — and through
 * it `content/docs-articles` — merely to filter on three strings.
 *
 * Routes: 134
 */
export interface PageIndexEntry {
  path: string;
  title: string;
  eyebrow: string;
  description: string;
  /** Product status, shown in place of the eyebrow when one is set. */
  status: string | null;
}

export const PAGE_INDEX: PageIndexEntry[] = [
  {
    path: "/",
    title:
      "Engineering from intent to execution. Fabrication job packs you can commission today, and an engineering platform in development.",
    eyebrow: "ZylForge · A Zylvex Technologies product",
    description:
      "Fabrication job packs you can commission today, and a deterministic engineering platform in active development: intent, approval, kernel execution, measurement and evidence.",
    status: "UNVERIFIED",
  },
  {
    path: "/products/zylforge-engineering/",
    title: "Engineering, from requirement to review.",
    eyebrow: "ZylForge Engineering · In development",
    description:
      "A workbench for connecting design intent, model preparation and the information a workshop needs. Availability details will be published with a release.",
    status: "UNVERIFIED",
  },
  {
    path: "/products/zylcode/",
    title: "Understand. Build. Verify.",
    eyebrow: "ZylCode · Planned workflow",
    description:
      "A software-development direction built around understanding the project, inspecting the result and retaining the evidence behind a change.",
    status: "PLANNED",
  },
  {
    path: "/products/platform/",
    title: "One platform direction, stated honestly.",
    eyebrow: "Products · Platform and MCP direction",
    description:
      "The planned direction for connecting ZylForge surfaces to development and engineering tooling, described as intent: no MCP server is published, no integration is live and no API contract is agreed.",
    status: "PLANNED",
  },
  {
    path: "/products/zylforge-learn/",
    title:
      "The Learn product direction, stated as a thesis rather than a feature list.",
    eyebrow: "ZylForge Learn · Product direction",
    description:
      "The learning thesis behind ZylForge Learn — first principles, worked examples with units, practice, self-checking and stated boundaries — and the platform directions that carry it, each with its own status.",
    status: "PREVIEW",
  },
  {
    path: "/learn/android/",
    title: "The Android preview, and the learning it is meant to support.",
    eyebrow: "Learn · Android educational preview",
    description:
      "What the Android educational preview is for, what it deliberately leaves out, and why a preview of learning software is not a store listing, a signed public release or a device support commitment.",
    status: "PREVIEW",
  },
  {
    path: "/learn/ios/",
    title: "The iOS direction, and the obligations it has not yet met.",
    eyebrow: "Learn · iOS development status",
    description:
      "What the iOS learning direction is intended to become, the platform obligations that would have to be met before any distribution, and why an in-development direction is not a TestFlight build or a store listing.",
    status: "PLANNED",
  },
  {
    path: "/services/",
    title:
      "The service directory, and the relationship each direction implies.",
    eyebrow: "Services · Directory, scope review and offer boundaries",
    description:
      "What the five service directions are for, what a scoped service relationship involves, what a visitor must bring to a first enquiry, and what this page deliberately does not sell.",
    status: "UNVERIFIED",
  },
  {
    path: "/services/fabrication-job-pack/",
    title: "The Fabrication Job Pack: what it holds and what it cannot.",
    eyebrow: "Job Pack · Contents, revision control and acceptance",
    description:
      "What a Fabrication Job Pack is meant to organise, the inputs it needs, how revision and acceptance are handled, and why scope and turnaround are agreed only after review.",
    status: "UNVERIFIED",
  },
  {
    path: "/services/bom-cut-list/",
    title: "A bill of materials and a cut list, and what each one decides.",
    eyebrow: "BOM · Revision, allowances and procurement boundary",
    description:
      "How a bill of materials and a cut list differ, why revision and units govern both, how quantities and allowances are handled, and why a list is not a purchasing instruction.",
    status: "UNVERIFIED",
  },
  {
    path: "/solutions/",
    title: "Seven audiences, and the path that fits each one.",
    eyebrow: "Solutions · Choosing the right path",
    description:
      "The Solutions hub: how to choose between the seven audience paths on this site, what each one covers, and which parts of ZylForge are human-delivered work rather than a released product.",
    status: "UNVERIFIED",
  },
  {
    path: "/developers/",
    title: "What a developer integration would need first.",
    eyebrow: "Developers · Integration entrypoint",
    description:
      "The versioned contract, documented boundary, reproducible result, error model and deprecation policy an integration would require — and the interfaces that are not published yet.",
    status: "UNVERIFIED",
  },
  {
    path: "/releases/",
    title: "How a release would be recorded, and why none is published.",
    eyebrow: "Releases · Availability and records",
    description:
      "What the word release means here, the current state of each product, and the record that would have to accompany an artifact before any distribution link appeared.",
    status: "UNVERIFIED",
  },
  {
    path: "/roadmap/",
    title: "Direction with the uncertainty left in.",
    eyebrow: "Roadmap · Direction and uncertainty",
    description:
      "What is being worked on and what is merely intended, why a roadmap is not a commitment, and why items move without the direction being wrong.",
    status: "UNVERIFIED",
  },
  {
    path: "/evidence/",
    title: "What would have to be true for a claim to count.",
    eyebrow: "Evidence · Claims, records and provenance",
    description:
      "The four parts of a supportable claim, why a screenshot is not proof, what an engineering provenance record contains, and what a local record can and cannot establish.",
    status: "UNVERIFIED",
  },
  {
    path: "/trust/",
    title: "Where your work goes, and where it does not.",
    eyebrow: "Trust · Data-handling boundary",
    description:
      "What this website does with a visit, what a form does with what you type, and what would have to be in place before any feature could send anything to a server.",
    status: "UNVERIFIED",
  },
  {
    path: "/limitations/",
    title: "The register of what has not been established.",
    eyebrow: "Limitations · The unestablished register",
    description:
      "The limits of this site and its products, organised by area, so that a reader can find the boundary that applies to the part they are using.",
    status: "UNVERIFIED",
  },
  {
    path: "/company/",
    title: "Zylvex Technologies Limited and the ZylForge product line.",
    eyebrow: "Company · The ZylForge product line and its parent",
    description:
      "Zylvex Technologies Limited is the company; ZylForge is the product line it publishes. The company publishes no customer list, no revenue figure, no headcount and no funding detail.",
    status: "UNVERIFIED",
  },
  {
    path: "/company/zylvex-technologies/",
    title: "The parent identity, and what it does not publish.",
    eyebrow: "Zylvex Technologies · The parent identity and its limits",
    description:
      "Zylvex Technologies Limited is the parent identity behind the ZylForge product line. No corporate registry detail, incorporation number, registered address or officer list is published here.",
    status: "UNVERIFIED",
  },
  {
    path: "/contact/",
    title: "An enquiry that prepares a draft, not a message.",
    eyebrow: "Contact · Enquiry preparation",
    description:
      "What an enquiry here can and cannot achieve: it prepares a local draft and opens your own email client, and it does not submit, create an account, issue a reference or start a timer.",
    status: "UNVERIFIED",
  },
  {
    path: "/request-quote/",
    title: "A quote request is a scope conversation.",
    eyebrow: "Request quote · Scope conversation",
    description:
      "What a quote request is and is not: it opens a scope conversation rather than placing an order, and no price, acceptance reference or submission is produced on this page.",
    status: "UNVERIFIED",
  },
  {
    path: "/legal/privacy/",
    title: "A privacy notice for a static site.",
    eyebrow: "Legal · Privacy notice",
    description:
      "The formal privacy notice for this website: a static site with no accounts, no uploads and no server-side submission, and a notice that has not been legally reviewed.",
    status: "UNVERIFIED",
  },
  {
    path: "/legal/terms/",
    title: "Terms for using a site that sells nothing.",
    eyebrow: "Legal · Terms of use",
    description:
      "Terms of use for this website: what the site is, the informational status of its content, the absence of warranty, and a document that has not been legally reviewed.",
    status: "UNVERIFIED",
  },
  {
    path: "/legal/eula/",
    title: "A licence framework for software that is not released.",
    eyebrow: "Legal · Licence framework, unreleased software",
    description:
      "An end-user licence framework for software that is not released: there is no downloadable product, so this describes what a licence would cover, not an agreement to accept.",
    status: "UNVERIFIED",
  },
  {
    path: "/gallery/",
    title: "The collection as it stands, and the capture it does not yet hold.",
    eyebrow: "Gallery · Visual studies, labels and limits",
    description:
      "What this collection of visual studies is, why every item is labelled as concept or editorial, what a genuine product capture would have to record, and why no image here is evidence of a capability.",
    status: "UNVERIFIED",
  },
  {
    path: "/faq/",
    title: "Straight answers, kept current.",
    eyebrow: "FAQ",
    description:
      "Frequently asked questions about availability, evidence and boundaries. Answers restate the public claim position; they do not upgrade it.",
    status: "UNVERIFIED",
  },
  {
    path: "/404/",
    title: "This page is not on the drawing.",
    eyebrow: "404 · Page not found",
    description:
      "The address may have changed or may not be part of this website. Use the navigation below to find a current route.",
    status: null,
  },
  {
    path: "/products/",
    title: "Four connected directions, each with its own evidence.",
    eyebrow: "Products · Family directory",
    description:
      "The ZylForge family in one place: Engineering, ZylCode, Learn and the Platform direction, each with its own audience, its own current state and its own honest next step.",
    status: "UNVERIFIED",
  },
  {
    path: "/learn/",
    title: "How a Learn lesson is built, and how to work through one.",
    eyebrow: "Learn · Method, sequence and checking an answer",
    description:
      "The four-part pattern behind every Learn lesson, why estimation comes before precision, how the four foundation lessons depend on one another, and the checks that catch an arithmetic error.",
    status: "PREVIEW",
  },
  {
    path: "/resources/",
    title: "What earns a place in this directory, and what does not.",
    eyebrow: "Resources · The directory and its publication bar",
    description:
      "How this resource directory is organised, the bar a lesson, guide or worksheet clears before it appears, why no file is offered before it exists, and what the directory does not establish.",
    status: "UNVERIFIED",
  },
  {
    path: "/search/",
    title: "How search works over a static site.",
    eyebrow: "Search · Site content search",
    description:
      "How search on this site works: it searches published pages locally, indexes nothing private, returns nothing for unpublished content, and cannot answer questions or perform engineering calculation.",
    status: "UNVERIFIED",
  },
  {
    path: "/products/zylforge-engineering/cad/",
    title: "CAD and geometry: what a model has to answer for.",
    eyebrow: "Engineering · Geometry and modelling",
    description:
      "The geometry questions a model must resolve, the operations and file formats a release has to state before you rely on them, and the precision and failure limits a reviewer should check.",
    status: "UNVERIFIED",
  },
  {
    path: "/products/zylforge-engineering/fea/",
    title: "Analysis: the assumptions decide the answer.",
    eyebrow: "Engineering · Analysis",
    description:
      "What an analysis setup has to declare, how mesh and convergence affect trust in a result, what a benchmark can and cannot prove, and the limits of using a solver result responsibly.",
    status: "UNVERIFIED",
  },
  {
    path: "/products/zylforge-engineering/cam/",
    title: "Manufacturing preparation: the machine is part of the model.",
    eyebrow: "Engineering · Manufacturing preparation",
    description:
      "What stock and setup decisions precede a toolpath, where the post-processing boundary sits, why the target machine must be reviewed before cutting, and who carries the safety responsibility.",
    status: "UNVERIFIED",
  },
  {
    path: "/products/zylforge-engineering/drawings/",
    title: "Drawings and schedules: a handoff is a controlled document.",
    eyebrow: "Engineering · Drawings and documents",
    description:
      "Why revision control is the point of a drawing, what a dimensioned view has to carry, how a BOM and cut list relate to the model, and what a reviewer must check before accepting a handoff.",
    status: "UNVERIFIED",
  },
  {
    path: "/products/zylforge-engineering/ai/",
    title: "ZylMind: a proposal is not an approval.",
    eyebrow: "Engineering · ZylMind",
    description:
      "The intended role of ZylMind in engineering work, where a local workflow and a connected provider differ, why proposed output and validated output must be kept apart, and who approves what.",
    status: "UNVERIFIED",
  },
  {
    path: "/products/zylcode/workflow/",
    title: "Workflow in the project-to-evidence workflow.",
    eyebrow: "ZylCode · Project-to-evidence workflow",
    description:
      "The intended ZylCode sequence: understand, plan, build, run, inspect, repair, verify and retain evidence. ZylCode is planned, so this describes a design intention rather than observed behaviour.",
    status: "PLANNED",
  },
  {
    path: "/products/zylcode/repository-intelligence/",
    title: "Repository intelligence in the project-to-evidence workflow.",
    eyebrow: "ZylCode · Repository context direction",
    description:
      "The intended repository-understanding direction for ZylCode: what a codebase contains as context, where an answer would have to come from, and the privacy and scope boundaries it would need.",
    status: "PLANNED",
  },
  {
    path: "/products/zylcode/agents/",
    title: "Agents in the project-to-evidence workflow.",
    eyebrow: "ZylCode · Agent boundaries direction",
    description:
      "The intended agent direction for ZylCode: roles, permissions, tool boundaries, failure and rollback, the evidence an agent would leave, and where human review belongs.",
    status: "PLANNED",
  },
  {
    path: "/products/compare/",
    title: "Compare the four directions.",
    eyebrow: "Products · Purpose and status comparison",
    description:
      "A comparison of what each ZylForge direction is for and what state it is in. It does not compare capabilities, because capability differences between these directions are not established.",
    status: "UNVERIFIED",
  },
  {
    path: "/pricing/",
    title: "Why no price list appears here.",
    eyebrow: "Pricing · Commercial position",
    description:
      "Why this site publishes no price for unreleased software or scoped services, how a price would be established for human-delivered work, and what would have to be true first.",
    status: "UNVERIFIED",
  },
  {
    path: "/solutions/workshops/",
    title: "A workshop brief that survives the quote.",
    eyebrow: "Solutions · Small fabrication workshops",
    description:
      "For job shops and maintenance teams that quote from a drawing, order material and cut metal the same week: how to fix the brief before the quote, so the price you give is the job you can build.",
    status: "UNVERIFIED",
  },
  {
    path: "/solutions/engineers/",
    title: "A design that survives the handoff to manufacture.",
    eyebrow: "Solutions · Design engineers",
    description:
      "For engineers who own a design and are accountable for whether it can be made: design intent, tolerance stack-up, drawing revision control, review gates, and the honest limits of what this site offers an engineer today.",
    status: "UNVERIFIED",
  },
  {
    path: "/solutions/manufacturers/",
    title: "A run that behaves like its first article.",
    eyebrow: "Solutions · Production manufacturers",
    description:
      "For production teams preparing a run rather than a one-off: repeatability, setup cost amortisation, process capability, first-article inspection, and the honest limits of what this site offers a manufacturer today.",
    status: "UNVERIFIED",
  },
  {
    path: "/solutions/software-teams/",
    title: "A change you can evidence, not just a green run.",
    eyebrow: "Solutions · Software engineering teams",
    description:
      "For teams changing a codebase they did not write: understanding an existing system, planning a change, retaining verification evidence, and the planned ZylCode direction stated as a plan rather than a released product.",
    status: "PLANNED",
  },
  {
    path: "/solutions/universities/",
    title: "Teaching measurement, not tool operation.",
    eyebrow: "Solutions · Universities and teaching institutions",
    description:
      "For teaching staff and technicians: teaching measurement and estimation as first principles, the difference between a teaching aid and a validated tool, cohort administration, and what an institution pilot would require.",
    status: "PREVIEW",
  },
  {
    path: "/solutions/students/",
    title: "Learn to work it out, not look it up.",
    eyebrow: "Solutions · Students learning engineering",
    description:
      "For students who want to understand engineering rather than borrow an answer: first principles, worked examples, practice and self-checking, and the boundary that an educational model does not approve a part for manufacture.",
    status: "PREVIEW",
  },
  {
    path: "/solutions/government-programmes/",
    title: "What a supplier can honestly commit to.",
    eyebrow: "Solutions · Public-sector programmes",
    description:
      "For programme managers and procurement staff scoping publicly funded work: procurement reality, documentation and audit trails, accessibility and data-handling obligations, and the honest statement that no public-sector programme, framework or certification exists.",
    status: "UNVERIFIED",
  },
  {
    path: "/services/fabrication-planning/",
    title: "Fabrication planning: choosing the route before material is cut.",
    eyebrow: "Planning · Sequence, risk and the scope split",
    description:
      "What fabrication planning decides, why process choice is a trade, how sequence and fit-up risk are considered, and which decisions remain with the customer, the fabricator and the engineer.",
    status: "UNVERIFIED",
  },
  {
    path: "/services/engineering-documentation/",
    title: "Engineering documentation: keeping the rationale with the drawing.",
    eyebrow: "Documentation · Context, revision and review records",
    description:
      "What engineering documentation is for, why context comes before definition, how datum and revision control work, and what a document set cannot substitute for.",
    status: "UNVERIFIED",
  },
  {
    path: "/services/how-it-works/",
    title: "How a service enquiry becomes agreed work, stage by stage.",
    eyebrow: "Process · Enquiry, review, terms and acceptance",
    description:
      "The detailed sequence behind a service enquiry: what a review checks, what a quote contains, when work may begin, how revisions are handled and what acceptance means.",
    status: "UNVERIFIED",
  },
  {
    path: "/services/sample-deliverables/",
    title: "Reading a sample deliverable without mistaking it for a job.",
    eyebrow: "Deliverables · Illustrative samples and how to review them",
    description:
      "What a sample deliverable is on this site, how to read each section, what a sample deliberately omits, and how to compare a sample with the documents your own job would need.",
    status: "UNVERIFIED",
  },
  {
    path: "/request-job-pack/",
    title: "Preparing a Job Pack brief, and what the word draft means here.",
    eyebrow: "Request · Local brief, upload boundary and next step",
    description:
      "What the Job Pack request route does, why it prepares a local draft rather than submitting anything, what each field decides, and what happens after you send the brief yourself.",
    status: "UNVERIFIED",
  },
  {
    path: "/learn/paths/",
    title:
      "Eight tracks, one published foundation, and how to read the difference.",
    eyebrow: "Learn · Tracks, prerequisites and publication status",
    description:
      "How the eight learning tracks relate to one another, what a prerequisite really asserts, how to read a track's publication status, and how to choose a starting point from a goal rather than a title.",
    status: "PREVIEW",
  },
  {
    path: "/learn/courses/",
    title: "Why no course is offered here yet, and what one would require.",
    eyebrow: "Learn · Course status and what a course requires",
    description:
      "What separates a course from a lesson and a learning path, what a course would have to contain before it could be called available, and why no accreditation, progress record or certificate is claimed.",
    status: "PREVIEW",
  },
  {
    path: "/learn/tools/",
    title: "What a trustworthy engineering tool has to say about itself.",
    eyebrow: "Learn · Calculators and reference tools",
    description:
      "The standard a trustworthy engineering calculator or reference tool has to meet — stated units, stated assumptions, visible working, stated limits and a result that can be checked by hand — and the honest position that no tool is released.",
    status: "PREVIEW",
  },
  {
    path: "/learn/ai-tutor/",
    title: "The tutoring direction, and why nothing here runs a model.",
    eyebrow: "Learn · AI tutoring direction",
    description:
      "What an AI tutor would have to get right before it could be trusted for learning — cite sources, admit uncertainty, refuse to certify and never invent a result — and the plain position that no model provider is connected on this site.",
    status: "PLANNED",
  },
  {
    path: "/learn/institutions/",
    title: "What a teaching institution would need before it could adopt this.",
    eyebrow: "Learn · Institutions and teaching organisations",
    description:
      "What a school, college or training provider would need from a learning platform — cohort administration, progress records, data handling, accessibility and licensing — and the honest position that none of it is an established offering.",
    status: "PREVIEW",
  },
  {
    path: "/learn/educators/",
    title: "How an educator can use this material, and where it stops.",
    eyebrow: "Learn · Educators and classroom use",
    description:
      "How a teacher can use the published lessons in a classroom, adapt a worked example, check answers and assess understanding, and the honest position that no teaching product, marking service or curriculum mapping is published.",
    status: "PREVIEW",
  },
  {
    path: "/aeri/",
    title: "AERI is a Zylvex initiative, and not a fifth pillar.",
    eyebrow: "AERI · A Zylvex initiative, not a product pillar",
    description:
      "AERI is an initiative of Zylvex Technologies Limited exploring engineering learning and research in a workshop setting. No programme is commissioned, no event has taken place and no participant has been enrolled.",
    status: "PLANNED",
  },
  {
    path: "/aeri/programmes/",
    title: "What a programme would consist of, if one existed.",
    eyebrow: "AERI · What a programme would consist of",
    description:
      "The curriculum shape, delivery mode, audience and cohort requirements a workshop-based engineering programme would need. No programme is running and none is scheduled.",
    status: "PLANNED",
  },
  {
    path: "/aeri/partners/",
    title: "What a partnership would require, and why none is named.",
    eyebrow: "AERI · What a partnership would require",
    description:
      "The written agreement, scope, named contacts, data handling and consent a partnership would need. No partner is named and no partnership exists.",
    status: "PLANNED",
  },
  {
    path: "/aeri/impact/",
    title: "How impact would be measured, and why no figure exists.",
    eyebrow: "AERI · Measurement methodology, not results",
    description:
      "What would count as impact, what baseline a claim would need, and why a testimonial is not evidence. No impact data exists because nothing has run.",
    status: "PLANNED",
  },
  {
    path: "/aeri/apply/",
    title: "How an expression of interest would work, if one were open.",
    eyebrow: "AERI · How an expression of interest would work",
    description:
      "What to send, what would be assessed and what an applicant would be told. The form prepares a local draft only, no intake is open and no reference is issued.",
    status: "PLANNED",
  },
  {
    path: "/videos/",
    title: "Why this index holds one film, and what a product film would need.",
    eyebrow: "Films · Editorial classification and the missing product film",
    description:
      "What this film index actually holds, why the single clip is editorial rather than product footage, what a published film must carry, and what a genuine product film would have to record.",
    status: "UNVERIFIED",
  },
  {
    path: "/case-studies/",
    title: "No case study is published here, and this page says why.",
    eyebrow:
      "Case studies · The publication standard and why the page is empty",
    description:
      "Why this page carries no client work, what a case study would have to contain, the consent and rights standard it must meet before publication, and what would not qualify as one.",
    status: "UNVERIFIED",
  },
  {
    path: "/examples/",
    title: "Worked examples you can check, labelled as illustrations.",
    eyebrow: "Examples · Illustrative material and verifiable arithmetic",
    description:
      "What an example is on this site, why engineering arithmetic can be checked by hand, three worked illustrations whose numbers were chosen to show the method, and how an example differs from a template or a case study.",
    status: "PREVIEW",
  },
  {
    path: "/downloads/",
    title: "Why there is nothing to download, and what would change that.",
    eyebrow: "Downloads · Distribution prerequisites",
    description:
      "No desktop, Android or iOS download is offered here, and this page states the conditions a build would have to satisfy before a distribution link could appear.",
    status: "UNVERIFIED",
  },
  {
    path: "/status/",
    title: "Every pillar and surface, stated once.",
    eyebrow: "Status · Current availability",
    description:
      "The current availability of each pillar and interactive surface on this site, stated plainly, with the honest note that nothing is deployed, indexed or monitored.",
    status: "UNVERIFIED",
  },
  {
    path: "/security/",
    title: "The posture, without a certificate to point at.",
    eyebrow: "Security · Posture and disclosure",
    description:
      "What is in scope today for a static site with no accounts, uploads or server submission, what is out of scope, and how a concern could be reported once a channel exists.",
    status: "UNVERIFIED",
  },
  {
    path: "/privacy/",
    title: "The plain-language privacy summary.",
    eyebrow: "Privacy · Plain-language summary of a static site",
    description:
      "The short version of how this site handles data: local-only form drafts, nothing submitted, no accounts, and a link to the formal notice that has not yet been legally reviewed.",
    status: "UNVERIFIED",
  },
  {
    path: "/support/",
    title: "What can be answered now, and what cannot.",
    eyebrow: "Support · What can and cannot be answered today",
    description:
      "Which questions this site can answer today, which it cannot, how an enquiry is handled, and the plain statement that no service-level agreement exists.",
    status: "UNVERIFIED",
  },
  {
    path: "/company/team/",
    title: "The roles this work requires, without inventing the people.",
    eyebrow: "Company · Roles and accountability, not biographies",
    description:
      "Which roles this work requires and what each is accountable for, why no named individuals are published yet, and what a future team page would have to state before it could name anyone.",
    status: "UNVERIFIED",
  },
  {
    path: "/legal/cookies/",
    title: "No tracking cookies, no consent banner, and no legal review yet.",
    eyebrow: "Legal · Storage inventory for a static site",
    description:
      "What this site may store in a browser and why, why it sets no tracking cookies and shows no consent banner, and why this policy is a draft that has not been legally reviewed.",
    status: "UNVERIFIED",
  },
  {
    path: "/accessibility/",
    title: "The accessibility approach, and the gaps it has not closed.",
    eyebrow: "Accessibility · Approach, known gaps and defect reporting",
    description:
      "How this site handles keyboard use, focus, motion, zoom and text alternatives, what has been checked in code, what has not been tested with assistive technology, and how to report a defect.",
    status: "UNVERIFIED",
  },
  {
    path: "/docs/",
    title: "The documentation index, and the standard it holds to.",
    eyebrow: "Documentation · Index and standard",
    description:
      "The documentation index: the standard a page must meet, how the families are organised, and the honest statement that most documentation is not yet written to that standard.",
    status: "UNVERIFIED",
  },
  {
    path: "/docs/engineering/",
    title: "ZylForge Engineering",
    eyebrow: "Guide · engineering",
    description:
      "The engineering product direction: taking a requirement through geometry, analysis, manufacturing preparation and release.",
    status: null,
  },
  {
    path: "/docs/engineering/concepts/",
    title: "Core concepts",
    eyebrow: "Guide · engineering",
    description:
      "The vocabulary the rest of the documentation depends on: requirement, model, review, release and evidence.",
    status: null,
  },
  {
    path: "/docs/engineering/workspaces/",
    title: "Workspaces and projects",
    eyebrow: "Guide · engineering",
    description:
      "How a project, a workspace and a session are intended to relate, and why the boundary matters for local work.",
    status: null,
  },
  {
    path: "/docs/engineering/geometry/",
    title: "Geometry and modelling",
    eyebrow: "Guide · engineering",
    description:
      "What a geometric model has to answer for before anyone should depend on it.",
    status: null,
  },
  {
    path: "/docs/engineering/sketching/",
    title: "Sketching and constraints",
    eyebrow: "Guide · engineering",
    description:
      "Why a fully constrained sketch is a reviewable object, and how constraint state is intended to be read.",
    status: null,
  },
  {
    path: "/docs/engineering/assemblies/",
    title: "Assemblies",
    eyebrow: "Guide · engineering",
    description:
      "Relationships between parts, and why interference and fit have to be checked rather than assumed.",
    status: null,
  },
  {
    path: "/docs/engineering/materials/",
    title: "Materials and properties",
    eyebrow: "Guide · engineering",
    description:
      "Material data, where it comes from, and why a property without a source is not usable evidence.",
    status: null,
  },
  {
    path: "/docs/engineering/fea/",
    title: "Analysis",
    eyebrow: "Guide · engineering",
    description:
      "What simulation can and cannot tell you, and the review questions that sit between a coloured plot and a decision.",
    status: null,
  },
  {
    path: "/docs/engineering/cam/",
    title: "Manufacturing preparation",
    eyebrow: "Guide · engineering",
    description:
      "Turning a model into machine instructions, and why the target machine is part of the model rather than an afterthought.",
    status: null,
  },
  {
    path: "/docs/engineering/drawings/",
    title: "Drawings and documentation",
    eyebrow: "Guide · engineering",
    description:
      "Why a drawing is a contract rather than a picture, and what a drawing set has to state to be reviewable.",
    status: null,
  },
  {
    path: "/docs/engineering/bom-cut-lists/",
    title: "BOM and cut lists",
    eyebrow: "Guide · engineering",
    description:
      "Structured output for procurement and cutting: what belongs in it and what it cannot be trusted to prove.",
    status: null,
  },
  {
    path: "/docs/engineering/reports/",
    title: "Reports and records",
    eyebrow: "Guide · engineering",
    description:
      "What a decision record needs to contain so that a later reader can reconstruct why it was made.",
    status: null,
  },
  {
    path: "/docs/engineering/import-export/",
    title: "Import, export and file formats",
    eyebrow: "Guide · engineering",
    description:
      "Interoperability boundaries: what a format guarantees, and why version-specific behaviour matters.",
    status: null,
  },
  {
    path: "/docs/engineering/ai-assistant/",
    title: "ZylMind and assistant behaviour",
    eyebrow: "Guide · engineering",
    description:
      "How an assistant is intended to help with engineering work, and the boundary that keeps it from becoming an approver.",
    status: null,
  },
  {
    path: "/docs/zylcode/",
    title: "ZylCode",
    eyebrow: "Guide · zylcode",
    description:
      "A separate software-engineering product direction: project understanding through verification and evidence.",
    status: null,
  },
  {
    path: "/docs/zylcode/projects/",
    title: "ZylCode — projects",
    eyebrow: "Guide · zylcode",
    description:
      "How a codebase is intended to be understood before it is changed.",
    status: null,
  },
  {
    path: "/docs/zylcode/agents/",
    title: "ZylCode — agents",
    eyebrow: "Guide · zylcode",
    description:
      "How autonomous work is intended to be bounded, and why a boundary is a safety property.",
    status: null,
  },
  {
    path: "/docs/zylcode/memory-evidence/",
    title: "ZylCode — memory and evidence",
    eyebrow: "Guide · zylcode",
    description:
      "What is retained between sessions, and why retained context is a correctness question rather than a convenience.",
    status: null,
  },
  {
    path: "/docs/zylcode/providers/",
    title: "ZylCode — model providers",
    eyebrow: "Guide · zylcode",
    description:
      "Which external services a ZylCode workflow may contact, and what that means for source code.",
    status: null,
  },
  {
    path: "/docs/zylcode/security/",
    title: "ZylCode — security",
    eyebrow: "Guide · zylcode",
    description:
      "Trust boundaries for a tool that reads source code and may execute commands.",
    status: null,
  },
  {
    path: "/docs/learn/",
    title: "Learn",
    eyebrow: "Guide · learn",
    description:
      "Engineering education across a web direction, an Android preview and an iOS direction.",
    status: null,
  },
  {
    path: "/docs/learn/android/",
    title: "Learn on Android",
    eyebrow: "Guide · learn",
    description:
      "The Android learning preview: bundled content, local preferences and the boundary of what is verified.",
    status: null,
  },
  {
    path: "/docs/learn/ios/",
    title: "Learn on iOS",
    eyebrow: "Guide · learn",
    description:
      "The iOS direction for engineering education. In development; no release is asserted.",
    status: null,
  },
  {
    path: "/docs/learn/content-model/",
    title: "Learn content model",
    eyebrow: "Guide · learn",
    description:
      "How a lesson, a concept and a preview are intended to relate to one another.",
    status: null,
  },
  {
    path: "/docs/learn/ai-tutor/",
    title: "Learn AI tutor",
    eyebrow: "Guide · learn",
    description:
      "A tutor direction whose behaviour depends entirely on which service is configured.",
    status: null,
  },
  {
    path: "/docs/services/",
    title: "Fabrication services",
    eyebrow: "Guide · services",
    description:
      "The commercial service direction: preparing a brief, receiving a pack and accepting scope.",
    status: null,
  },
  {
    path: "/docs/services/job-pack-guide/",
    title: "Preparing a Job Pack brief",
    eyebrow: "Guide · services",
    description:
      "What to include in a brief so a fabricator can quote it without a round of questions.",
    status: null,
  },
  {
    path: "/docs/services/input-checklist/",
    title: "Job Pack input checklist",
    eyebrow: "Guide · services",
    description:
      "A field-by-field list of what a complete brief contains, and why each field changes the answer.",
    status: null,
  },
  {
    path: "/docs/services/deliverables/",
    title: "Job Pack deliverables",
    eyebrow: "Guide · services",
    description:
      "The document families a pack can contain, and what each one is for.",
    status: null,
  },
  {
    path: "/docs/services/review-acceptance/",
    title: "Review and acceptance",
    eyebrow: "Guide · services",
    description:
      "How a brief becomes an accepted scope, and what acceptance does not mean.",
    status: null,
  },
  {
    path: "/docs/aeri/",
    title: "AERI",
    eyebrow: "Guide · aeri",
    description:
      "An engineering-research and learning initiative direction, distinct from the product lines.",
    status: null,
  },
  {
    path: "/docs/developers/",
    title: "Developer documentation",
    eyebrow: "Guide · developers",
    description:
      "The integration surface: MCP, a local API, inter-process communication, formats and schemas.",
    status: null,
  },
  {
    path: "/docs/developers/mcp/",
    title: "Model Context Protocol",
    eyebrow: "Guide · developers",
    description:
      "The intended MCP direction: exposing engineering operations as tools a client can call.",
    status: null,
  },
  {
    path: "/docs/developers/daemon/",
    title: "Background service",
    eyebrow: "Guide · developers",
    description:
      "The intended long-running local process that holds engineering state for clients.",
    status: null,
  },
  {
    path: "/docs/developers/local-api/",
    title: "Local API",
    eyebrow: "Guide · developers",
    description: "The intended programmatic surface for local automation.",
    status: null,
  },
  {
    path: "/docs/developers/ipc/",
    title: "Inter-process communication",
    eyebrow: "Guide · developers",
    description:
      "How the desktop application and the kernel process are intended to exchange work.",
    status: null,
  },
  {
    path: "/docs/developers/file-formats/",
    title: "File formats",
    eyebrow: "Guide · developers",
    description:
      "Format support as a versioned property rather than a marketing bullet.",
    status: null,
  },
  {
    path: "/docs/start/what-is-zylforge/",
    title: "What is ZylForge?",
    eyebrow: "Guide · platform",
    description:
      "The relationship between ZylForge, its product lines and Zylvex Technologies Limited.",
    status: null,
  },
  {
    path: "/docs/evidence/",
    title: "Evidence",
    eyebrow: "Guide · platform",
    description:
      "What counts as evidence on this website, and why a screenshot is usually not evidence.",
    status: null,
  },
  {
    path: "/docs/evidence/claim-status/",
    title: "Claim status",
    eyebrow: "Guide · platform",
    description:
      "The vocabulary used to describe how far a claim has been established.",
    status: null,
  },
  {
    path: "/docs/evidence/test-methods/",
    title: "Test methods",
    eyebrow: "Guide · platform",
    description:
      "What a reproducible test result has to include to be usable as evidence.",
    status: null,
  },
  {
    path: "/docs/evidence/known-limitations/",
    title: "Known limitations",
    eyebrow: "Guide · platform",
    description:
      "The consolidated list of what this website does not claim and cannot yet show.",
    status: null,
  },
  {
    path: "/docs/security/",
    title: "Security",
    eyebrow: "Guide · governance",
    description:
      "Trust boundaries for local work, optional connections and future hosted services.",
    status: null,
  },
  {
    path: "/docs/privacy/",
    title: "Privacy and data handling",
    eyebrow: "Guide · governance",
    description:
      "What this website does with what you type, and what it does not do.",
    status: null,
  },
  {
    path: "/docs/support/",
    title: "Support",
    eyebrow: "Guide · governance",
    description:
      "How to get help, and what information makes a question answerable.",
    status: null,
  },
  {
    path: "/docs/support/faq/",
    title: "Support FAQ",
    eyebrow: "Guide · governance",
    description:
      "Short answers to the questions the documentation raises most often.",
    status: null,
  },
  {
    path: "/docs/support/report-a-bug/",
    title: "Report a problem",
    eyebrow: "Guide · governance",
    description:
      "What to include in a report so it can actually be reproduced.",
    status: null,
  },
  {
    path: "/docs/glossary/",
    title: "Glossary",
    eyebrow: "Guide · governance",
    description:
      "The terms this documentation uses precisely, and what each one deliberately excludes.",
    status: null,
  },
  {
    path: "/learn/foundations/units-and-estimation/",
    title: "Units, volume and mass: converting, estimating and checking.",
    eyebrow: "Learn · Foundations · Units, conversion and estimation",
    description:
      "How to convert length, area and volume without losing a factor, how to turn a volume into a mass, and how to check an estimate with rounding, order-of-magnitude anchors and a second worked case.",
    status: "PREVIEW",
  },
  {
    path: "/learn/foundations/coordinates-and-clearance/",
    title: "Coordinate datums, edge distance and minimum clearance.",
    eyebrow: "Learn · Foundations · Datums, edge distance and clearance",
    description:
      "Why a coordinate needs a datum, how to find the material between a hole and a plate edge, how to measure between two holes, and how a position tolerance changes an edge distance.",
    status: "PREVIEW",
  },
  {
    path: "/learn/foundations/mass-and-weight/",
    title: "Mass, weight and the difference between a kilogram and a newton.",
    eyebrow: "Learn · Foundations · Mass, weight and force",
    description:
      "How mass differs from weight, how to get a mass from a volume and a density, how much the value of gravity matters, and why a static weight is not the same thing as a design load.",
    status: "PREVIEW",
  },
  {
    path: "/learn/foundations/tolerance-range/",
    title:
      "Reading a tolerance range, stacking tolerances and clearance arithmetic.",
    eyebrow: "Learn · Foundations · Limits, stack-up and clearance",
    description:
      "How to calculate upper and lower limits, how bilateral and unilateral tolerances differ, how tolerances stack up across several parts, and how to work out the clearance between a hole and a pin.",
    status: "PREVIEW",
  },
  {
    path: "/assistant/",
    title: "A local source finder, with no model provider connected.",
    eyebrow: "Assistant · A local source-finding shell",
    description:
      "The assistant is a local source-finding shell that searches published pages and shows their status. No model provider is connected and no network request is made.",
    status: "PLANNED",
  },
  {
    path: "/fabrication/",
    title: "Fabrication services: from a requirement to a documented job pack.",
    eyebrow: "Fabrication · Job packs and fabrication documentation",
    description:
      "The eight stages between a fabrication requirement and a delivered job pack, what a pack contains, what a person reviews at each stage, and what the service does not promise.",
    status: null,
  },
  {
    path: "/fabrication/material-estimation/",
    title: "Material estimation: turning a cut list into a stock plan.",
    eyebrow: "Fabrication · Material estimation",
    description:
      "What a material estimate needs, how a take-off is built from a cut list, why density and nesting move the number, and what an estimate is not.",
    status: null,
  },
  {
    path: "/fabrication/qa-documentation/",
    title: "Quality and inspection documentation: records, not certificates.",
    eyebrow: "Fabrication · Quality and inspection records",
    description:
      "What inspection documentation records, the difference between a record and a certificate, what a documentation pack can contain, and the limits of what a document can prove.",
    status: null,
  },
  {
    path: "/platform/",
    title:
      "The ZylForge platform: intent, approval, deterministic execution, evidence.",
    eyebrow: "Platform · Architecture and engineering method",
    description:
      "How ZylForge separates engineering intent from execution: a typed operation, an approval gate, a deterministic kernel, a measurement, and a provenance record of the whole chain.",
    status: null,
  },
  {
    path: "/capabilities/",
    title:
      "Capability inventory: what is exercised, what is developing, what is planned.",
    eyebrow: "Platform · Capability and state",
    description:
      "An honest inventory of ZylForge engineering capability, separated into what has been exercised on an installed build, what is implemented and awaiting that confirmation, and what is direction only.",
    status: null,
  },
];

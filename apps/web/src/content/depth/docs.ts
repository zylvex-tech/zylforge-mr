/**
 * Depth sections for published documentation articles.
 *
 * Documentation is the one surface where the depth content does not live in a
 * `PageContent` entry: a `/docs/` route renders through `DocArticlePage`, not
 * through the generic section renderer, so its prose is attached to the article
 * by slug instead. `docs-articles.ts` merges this map into
 * `PUBLISHED_DOC_ARTICLES`, which keeps the article's topic, family and status
 * in one file and the writing in another.
 *
 * These sections render **after** the article's `concepts` and **before** its
 * `Before you rely on this` list. That order matters: a reader gets the
 * explanation first and the limitation last, which is the site's convention.
 *
 * The closing section of every article here carries `links`, because the
 * documentation templates shipped with no next action at all — six routes had
 * nothing but a breadcrumb to home, and that is fixed here rather than in the
 * template.
 *
 * A section may state what a finished guide will contain. It may not state what
 * the product does, because no release version has been approved for
 * publication. See `docs-taxonomy.ts` for the status vocabulary.
 */
import type { PageSection } from "../types";
import { engineeringCoreDocs } from "./docs-engineering-core";
import { engineeringDownstreamDocs } from "./docs-engineering-downstream";
import { developerDocs } from "./docs-developers";
import { platformDocs } from "./docs-platform";
import { zylcodeLearnDocs } from "./docs-zylcode-learn";
import { governanceAeriDocs } from "./docs-governance-aeri";

/**
 * The articles published before the Phase 3 documentation expansion.
 *
 * This binding is kept separate from the aggregate below so the aggregate reads
 * as "these, plus the six family modules", rather than as one undifferentiated
 * map in which the two authoring passes are impossible to tell apart.
 */
const publishedDocSections: Record<string, PageSection[]> = {
  "/docs/services/": [
    {
      heading: "A service that can be described in the present tense",
      body: "The fabrication service is the one part of this site that can be written about in the present tense, because the work is done by people and handed over as documents rather than delivered as software.",
      paragraphs: [
        "A product page has to wait for a release, because it is the release that makes a statement about behaviour true. A service has no such dependency. A brief is read by a person, scoped by a person, and answered with a document a fabricator can act on, so the description can be accurate today and remain accurate as the software work matures.",
        "That does not exempt the service from evidence discipline. It changes what the evidence is. Instead of a test result against a build, the evidence is a written scope, a named reviewer and a deliverable a third party can read without having been in the conversation.",
        "Everything below describes that offer at the level of process. It does not describe a price, a turnaround or a delivery commitment, because those are agreed per job and are not standing terms on a website.",
      ],
      items: [
        "A written scope agreed before any work begins",
        "A named person responsible for each brief",
        "Deliverables written to be read outside the conversation",
        "No statement about software that has not been released",
      ],
    },
    {
      heading: "Why the service does not wait on a release",
      body: "The software direction and the service direction fail in different ways, and that difference is why one can be described today and the other cannot.",
      paragraphs: [
        "A software claim is a claim about a specific build behaving a specific way on a specific platform. Until that build is signed and published, any description of its behaviour is a prediction dressed as a fact. The documentation therefore reserves the topic rather than filling it.",
        "A service claim is a claim about how work is scoped and reviewed. It is true or false today, and it stays true or false independently of whether any software ships. The service can be described because the thing being described is the process, not a capability inside a program.",
        "A reader who wants to understand the difference can look at any reserved topic in this documentation. The topic is named, the reason it is empty is stated, and no attempt is made to guess what the answer will be. The service pages take the opposite approach: they are written fully because they can be.",
      ],
    },
    {
      heading: "What a Job Pack is for",
      body: "A Job Pack exists to close the gap between a drawing that arrives and a part that can be ordered, quoted and built.",
      paragraphs: [
        "That gap is rarely about geometry. It is about the assumptions that sit around the geometry: which revision is current, which tolerance actually matters, what material is available, how many are needed and by when. Those assumptions are cheap to record and expensive to discover late.",
        "The pack is the record of those assumptions, assembled before the material is cut. Its purpose is not to replace the drawing or the fabricator's judgement. It is to make that judgement possible without a round of questions, and to leave a trail that explains why the job was built the way it was.",
        "A pack is therefore a working document rather than a certificate. It says what is known, what is assumed and what remains open, and it is written so the person at the machine can tell the difference between those three states.",
      ],
      items: [
        "Record the revision the job will be built from",
        "Name the tolerances that matter to fit and function",
        "State material and quantity honestly, including undecided",
        "Carry open questions forward instead of hiding them",
        "Give the fabricator a single page to work from",
      ],
    },
    {
      heading: "The enquiry path from first question to agreed scope",
      body: "The path from a question to a scoped job has a small number of stages, and each one exists to reduce the chance of an assumption being made on someone else's behalf.",
      paragraphs: [
        "It begins with an enquiry, which is a description of a job rather than a commitment to buy. The enquiry does not need to be complete. A partial brief with an honest list of unknowns is more useful than a complete-looking brief with guesses in it, because the reviewer can see where to advise.",
        "The enquiry is then reviewed. Review is where feasibility, capacity and clarity are tested, and it is where a brief that cannot be answered is returned with questions rather than guessed at. Nothing is quoted before this step, because a quote built on a guess is not a quote.",
        "Only after review does a scope exist. A scope names the work, the deliverables and the responsibilities, and it is the thing a requester accepts or declines. Acceptance of a scope is not the start of delivery; it is the agreement about what delivery would mean.",
      ],
      items: [
        "Enquiry: a description of the job, complete or not",
        "Review: feasibility, capacity and clarity tested",
        "Scope: work, deliverables and responsibilities named",
        "Acceptance: the requester agrees to a scope, not to a date",
      ],
    },
    {
      heading: "Who reviews a brief, and what that review is checking",
      body: "A review is performed by a person with the authority to return the brief, and it is checking four things before anything else happens.",
      paragraphs: [
        "The first is whether the brief describes a job that can be made. The second is whether the information needed to make it is present or can be obtained. The third is whether the request is within capacity, in the sense that the work can be done properly rather than merely accepted.",
        "The fourth is the one most often skipped: whether the brief is internally consistent. A quantity that does not match the material, a deadline that cannot follow from the stated process, a tolerance that contradicts the function — these are the failures a reviewer catches and a form cannot.",
        "The reviewer is named because a review without an owner is a review nobody performed. Naming the person does not make the review infallible, but it makes it accountable, and accountability is what separates a review from an opinion.",
      ],
      items: [
        "Can the job be made as described?",
        "Is the information present or obtainable?",
        "Is there capacity to do it properly?",
        "Is the brief internally consistent?",
      ],
    },
    {
      heading: "The document standard every pack is written to",
      body: "A deliverable is held to a standard a reader can check without having been present, and that standard is about completeness and traceability rather than length.",
      paragraphs: [
        "Every document names the job it belongs to and the revision it was prepared from. Every quantity carries a unit. Every assumption is written as an assumption rather than embedded silently in a number. Every open question is listed as open. These are not stylistic preferences; they are what allow a document to be used by someone else.",
        "The standard also requires that a document say what it does not establish. A cut list that omits its stock assumption is misleading even when the arithmetic is right. A drawing that does not name its revision invites the wrong part to be built.",
        "The standard is deliberately modest. It does not require a particular template, notation or level of detail. It requires that the document be sufficient for its purpose and honest about its limits, and both of those are judged against the job rather than against a house style.",
      ],
    },
    {
      heading: "What the fabrication service does not include",
      body: "It is as important to state what the service is not, because a service described only by its inclusions invites the wrong expectations.",
      paragraphs: [
        "It is not a manufacturing service. The pack prepares work for a fabricator; it does not cut, weld, machine or finish metal, and it does not guarantee that a third party will accept the job.",
        "It is not a certification. A reviewed brief is not a conformity assessment, and no deliverable should be presented as evidence that a part meets a standard. Where a regulated decision is involved, the qualified signatory and the applicable standard govern.",
        "It is not a software entitlement. Buying a pack does not grant access to any product direction, because none is released. The service and the product are separate offers that happen to share a house style.",
        "It is not an instant transaction. There is no checkout, no automated quote and no price on this site, because a price without a scope would be a guess with a currency symbol attached.",
      ],
    },
    {
      heading: "How the service and the product direction relate",
      body: "The service and the engineering product direction share a vocabulary but not a dependency, and keeping them apart stops the service borrowing credibility it has not earned.",
      paragraphs: [
        "The vocabulary is shared because both address the same problem: a requirement that has to survive contact with a model, a drawing and a machine. Terms such as requirement, revision and review state mean the same thing in both, which is why the service documentation can point at the engineering concepts without contradiction.",
        "The dependency is not shared. The service does not require the product, and the product is not validated by the service. A pack can be prepared today with no software from this site involved, and the existence of a delivered pack says nothing about whether any software works.",
        "When a release is eventually approved, the relationship may change, and this page would be revised to describe it. Until then, the honest description is two parallel offers: one that exists and one that is being built.",
      ],
    },
    {
      heading: "Where to take a fabrication question next",
      body: "The routes below lead to the service offer, the request path and the limitations that bound everything on this page.",
      paragraphs: [
        "Start with the guide if you are preparing a brief, the checklist if you want to know what a complete brief contains, or the request page if you already know what you need. The limitations page states the boundaries that apply across the site and is worth reading before relying on anything here.",
        "No route on this site accepts a drawing or a model. A brief is prepared in the browser, and material is sent only through a channel the service owner has approved. That is a deliberate constraint rather than an oversight.",
        "A reader who wants to know what a finished pack looks like should note that no sample pack has been reviewed for publication. The deliverables article describes the document families and what each is for, but it is a description of a standard rather than a published example.",
      ],
      links: [
        [
          "What the Job Pack service delivers",
          "/services/fabrication-job-pack/",
        ],
        ["How the service works", "/services/how-it-works/"],
        ["Request a fabrication Job Pack", "/request-job-pack/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
    {
      heading: "How a brief is kept confidential",
      body: "Confidentiality in this process is mostly about what is not collected, because a document that never leaves your control cannot be disclosed by anyone else.",
      paragraphs: [
        "A brief prepared on this site is assembled in the browser. The page does not transmit it, and there is no server-side copy to secure, leak or disclose. That is a stronger position than a confidentiality policy over a stored document, because there is nothing stored to protect.",
        "The part that requires care is the handover. When a brief or a drawing is sent, it travels through a channel the service owner has approved, and the confidentiality of that message depends on the channel rather than on the site. A requester should send only what the job needs, and should not include material the job does not require.",
        "Where a drawing is sensitive, a requester can describe the part and keep the drawing until a channel is agreed. That slows the review slightly and removes a risk entirely, which is often the right trade for a one-off job.",
      ],
      items: [
        "The brief is assembled in the browser and not transmitted",
        "There is no server-side copy to protect",
        "Handover uses a channel the service owner has approved",
        "Send only what the job needs",
      ],
    },
    {
      heading: "Reading the service offer before you commit",
      body: "The service offer can be read end to end before any enquiry is sent, and reading it first is the cheapest way to find out whether the service fits a job.",
      paragraphs: [
        "The pages describe what the service does, what it does not do and what it needs from a requester. A reader who works through them will know whether their job is in scope before spending time on a brief, which is the point of publishing the process rather than a sales page.",
        "The limitations are the most useful part for this purpose. They state that no price, turnaround or delivery commitment is published, that no certification follows from a deliverable, and that nothing here describes a released product. A reader who needs any of those things will learn it before, not after, an enquiry.",
        "Reading the offer first also sets the expectation for the review loop. A requester who knows a brief may come back with questions will treat the first response as progress rather than as a setback.",
      ],
      items: [
        "Work through the offer before writing a brief",
        "Read the limitations for the boundaries",
        "Expect a review loop rather than a single pass",
      ],
    },
    {
      heading: "Planning a first enquiry",
      body: "A first enquiry is not a commitment, and planning it as a short description of a job rather than a full brief is the fastest way to find out whether the service fits.",
      paragraphs: [
        "Start by writing down the job in plain language: what the part does, what it is made from if that is known, how many are needed and when. That description is enough for a first conversation, and it does not require a drawing or a finished brief.",
        "Then note the two or three things you are least sure about. Those are the questions the review will focus on, and naming them in advance turns the first response into an answer rather than a request for more information.",
        "Finally, decide what you need from the service: a brief assembled, a deliverable prepared, or simply an opinion on whether a job is worth pursuing. Being clear about that keeps the review aimed at the right outcome.",
      ],
      items: [
        "Describe the job in plain language",
        "Note the things you are least sure about",
        "Say what you need from the service",
      ],
      links: [
        ["Request a fabrication Job Pack", "/request-job-pack/"],
        ["Fabrication Job Packs", "/services/fabrication-job-pack/"],
        ["Contact", "/contact/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],

  "/docs/services/job-pack-guide/": [
    {
      heading: "The shape a Job Pack guide will take",
      body: "This article describes the guide that a requester needs, not a guide that has been written against a released product, because the guide is about a service process rather than a piece of software.",
      paragraphs: [
        "The guide's job is to take someone who has never assembled a fabrication brief and get them to a document a fabricator can act on. That means it has to explain what a brief is for before it explains what a brief contains, and it has to be usable by someone who is holding a drawing rather than sitting at a workstation.",
        "It is written in the order a requester thinks, not the order a database stores. A person starts with a part and a purpose, moves to material and quantity, and only then considers process and deadline. The guide follows that sequence because a guide that fights the reader's thinking is a guide that goes unread.",
        "Because the service is human-delivered, the guide can be complete. It describes a process that exists today. What it cannot do is promise a result, and the sections below are explicit about where a promise would be dishonest.",
      ],
      items: [
        "What the guide is for, stated before what it contains",
        "The order a requester actually thinks in",
        "Why a service guide can be complete when a product guide cannot",
      ],
    },
    {
      heading: "Scope: what a brief can and cannot cover",
      body: "A brief covers a fabrication job: a part or a small assembly that will be made from stock by cutting, forming, machining or joining.",
      paragraphs: [
        "It can cover a one-off replacement, a short production run, a bracket, a plate, a frame or a similar item where the requirement can be described in words and dimensions. It can cover the material, the quantity, the tolerance that matters and the date that matters.",
        "It cannot cover a job whose requirement is genuinely unknown to the requester. If nobody can say what the part has to do, the brief will be a description of a shape, and the reviewer will have to return it. A brief is a way of recording a decision that has already been made, not a way of making one.",
        "It also cannot cover work that requires a qualified signatory to certify. A pack prepares work for manufacture; it does not perform a conformity assessment, and a brief should say so if the job sits near a regulated boundary.",
      ],
    },
    {
      heading: "Accepted inputs, and why format matters",
      body: "A brief accepts a drawing, a model, a sketch, a photograph or a measured part, and the format changes how much interpretation is required.",
      paragraphs: [
        "A dimensioned drawing with a revision identifier is the strongest input, because the reviewer can see what was intended and which version of it. A model without a drawing is usually stronger on geometry and weaker on tolerance, because intent such as fit and finish often lives in notes rather than in the solid.",
        "A photograph of a broken part or a sketch on paper is a legitimate input. It is weaker because the reviewer has to reconstruct dimensions, and the brief should mark every reconstructed dimension as inferred rather than measured.",
        "Format matters because it determines where the uncertainty sits. A brief that names its input type honestly tells the reviewer which questions to ask first, and that is worth more than a tidier-looking document built on an unstated guess.",
      ],
      items: [
        "Dimensioned drawing with a revision identifier",
        "Model file, with or without a drawing",
        "Sketch or marked-up photograph",
        "Measured part, with the measuring method stated",
        "A written description when nothing else exists",
      ],
    },
    {
      heading: "The stages a brief passes through",
      body: "A brief moves through a fixed sequence, and each stage has a question it must answer before the next one can begin.",
      paragraphs: [
        "Capture is the first stage: the requester records what is known and what is open. Review is the second: a person tests whether the job can be made and whether the brief is consistent. Clarification is the third, and it is a loop rather than a stage — questions go back to the requester and answers come forward until the brief is answerable.",
        "Scope is the fourth stage, where the work and the deliverables are named. Acceptance is the fifth, where the requester agrees to that scope. Delivery is the sixth, and it is the stage this guide does not describe in detail because it depends on the specific job.",
        "The guide will present these stages as a sequence with explicit exit conditions, because a stage that can be left without meeting its condition is a stage that will be skipped under time pressure.",
      ],
      items: [
        "Capture: what is known, and what is open",
        "Review: can it be made, is it consistent",
        "Clarification: the loop until the brief is answerable",
        "Scope: work and deliverables named",
        "Acceptance: the requester agrees",
        "Delivery: job-specific, not described here",
      ],
    },
    {
      heading: "What turnaround actually depends on",
      body: "Turnaround is not a property of the service. It is a property of a specific job, and it is determined by a small number of variables that the requester can influence.",
      paragraphs: [
        "The first is the completeness of the brief. A brief that arrives with its assumptions recorded is reviewed faster than one that arrives as a drawing with no context, because the reviewer is not spending the first hour reconstructing intent.",
        "The second is the number of open questions. Each unresolved question costs a round trip, and round trips are the largest single source of delay in a process that runs on human attention. The third is the scope of the deliverables: a brief that needs a drawing set takes longer to answer than one that needs a bill of materials alone.",
        "The fourth is capacity. A reviewer who is already committed to other work cannot review a new brief without displacing something, and no amount of urgency from the requester changes that arithmetic.",
      ],
      items: [
        "How complete the brief is when it arrives",
        "How many open questions remain",
        "Which deliverables the job needs",
        "How much review capacity is available",
      ],
    },
    {
      heading: "Where responsibility sits at each stage",
      body: "Responsibility is assigned explicitly at every stage, because a stage with no owner is a stage that fails quietly.",
      paragraphs: [
        "The requester is responsible for the accuracy of the inputs. The brief records what the requester says; it does not verify it. If a dimension is measured wrongly or a revision is misidentified, that error travels into the pack, and the brief's honesty about its inputs is the only protection against it.",
        "The reviewer is responsible for testing feasibility, capacity and consistency, and for returning a brief rather than guessing. The service owner is responsible for the standard the deliverable is written to and for the conduct of the review.",
        "No stage transfers engineering accountability to the service. The person who signs off that a part is fit for its purpose remains the requester or the named engineer on their side, and that responsibility does not move because a document was prepared by someone else.",
      ],
    },
    {
      heading: "No turnaround figure is published, and why",
      body: "No turnaround figure appears on this site, and the reason is that a published number would be a promise the service cannot make for an arbitrary job.",
      paragraphs: [
        "A turnaround figure is only meaningful against a defined scope. The same nominal job can take a very different amount of time depending on whether the brief is complete, how many questions remain and whether the required deliverables are simple or extensive. A single number covering all of that would be a marketing figure rather than an operational one.",
        "Publishing a figure would also create an expectation that a requester could plan against, and that expectation would be false for some fraction of jobs. The honest position is that turnaround is agreed per job, in writing, as part of the scope.",
        "This is the same discipline the rest of the site applies to product claims. Where a number cannot be supported for the case in front of the reader, the number is withheld rather than averaged into something that looks reassuring.",
      ],
    },
    {
      heading: "What a reviewer needs before the clock starts",
      body: "The clock, such as it is, does not start when a message arrives. It starts when the brief is answerable, and that is a state the requester can reach before sending anything.",
      paragraphs: [
        "An answerable brief names the part and its function, gives a dimension source with its revision, states units once and applies them throughout, records material and quantity including any undecided item, and lists the open questions as open.",
        "It also names the person who will check the fit, because that name is what turns a document into a plan. A brief that reaches this state can be reviewed in a single pass; one that does not will cost at least one round trip before review can even begin.",
        "The guide will treat 'answerable' as a checklist state rather than a judgement call, so a requester can tell whether their own brief is ready without needing the reviewer to tell them.",
      ],
      items: [
        "The part and what it has to do",
        "A dimension source with its revision",
        "Units stated once, applied throughout",
        "Material and quantity, undecided included",
        "Open questions listed as open",
        "The person who checks the fit, named",
      ],
    },
    {
      heading: "Preparing a brief with the guide open",
      body: "The routes below connect this article to the checklist, the deliverables reference and the request path, so a requester can move from reading to preparing without losing their place.",
      paragraphs: [
        "The checklist is the field-by-field companion to this guide and is the most useful page to keep open while assembling a brief. The deliverables article explains what each document family is for, which helps a requester decide what to ask for rather than accepting a default.",
        "When the brief is ready, the request page is the entry point to the enquiry path. Nothing is submitted automatically: a draft is prepared in the browser and sent through a channel the service owner has approved.",
      ],
      links: [
        ["Job Pack input checklist", "/docs/services/input-checklist/"],
        ["Job Pack deliverables", "/docs/services/deliverables/"],
        ["Fabrication Job Packs", "/services/fabrication-job-pack/"],
        ["Request a Job Pack", "/request-job-pack/"],
      ],
    },
    {
      heading: "Common ways a brief loses information",
      body: "A brief loses information in a small number of recurring ways, and naming them makes them easier to catch before a review does.",
      paragraphs: [
        "The first is silent omission: a field left blank because the answer seemed obvious. The obvious answer is exactly the one that is not shared between two people, so a blank field is more dangerous than a stated guess.",
        "The second is compression: several facts collapsed into one phrase, such as a standard bracket or a repeat of the last job. Compression removes the detail a reviewer needs, and the detail cannot be recovered later.",
        "The third is substitution: a dimension or a material recorded from memory rather than from the source. Memory is a reasonable prompt and a poor record, and the brief should distinguish what was read from what was recalled.",
      ],
      items: [
        "Silent omission of the obvious",
        "Compression into shorthand",
        "Substitution of memory for source",
      ],
    },
    {
      heading: "Revising a brief after it has been sent",
      body: "A brief is a living document until a scope is agreed, and revising it is normal provided the revision is visible.",
      paragraphs: [
        "When a brief changes, the change should be recorded rather than folded in silently. A reviewer who cannot see what changed cannot tell which conclusions still hold, and a scope built on the earlier version may no longer match the job.",
        "The practical rule is the same one the review cycle applies to a scope: a revision supersedes rather than edits. Keep the earlier version, note what changed and why, and let the reviewer re-test the affected fields.",
        "A revision is also a good moment to revisit the open questions. A change to material often closes a question about process, and a change to quantity often opens one about yield.",
      ],
      items: [
        "Record the change rather than folding it in",
        "Keep the earlier version and note the difference",
        "Revisit the open questions at the same time",
      ],
    },
    {
      heading: "Using the guide alongside the checklist",
      body: "The guide explains why each stage exists; the checklist is the working form of the same material, and they are most useful read together.",
      paragraphs: [
        "Read the guide once to understand the sequence and the reason each stage is there. Then keep the checklist open while assembling a brief, because a field-by-field form is easier to work from than prose when you are holding a drawing.",
        "Where the guide and the checklist appear to disagree, the guide is explaining and the checklist is prescribing. The checklist is the operative document; the guide is the reasoning behind it.",
        "When the brief is ready, the request page begins the enquiry path. Nothing is submitted by the guide or the checklist, and no drawing or model is uploaded anywhere on this site.",
      ],
      items: [
        "Read the guide once for the sequence",
        "Work from the checklist while assembling",
        "The checklist prescribes; the guide explains",
      ],
      links: [
        ["Job Pack input checklist", "/docs/services/input-checklist/"],
        ["Fabrication Job Packs", "/services/fabrication-job-pack/"],
        ["Request a Job Pack", "/request-job-pack/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],

  "/docs/services/input-checklist/": [
    {
      heading: "Why a checklist beats a blank page",
      body: "A checklist is the difference between a brief that records what the requester happened to remember and one that records what the job actually needs.",
      paragraphs: [
        "A blank page invites the writer to lead with what is easy to describe — usually the shape — and to omit what is hard to state, which is usually the tolerance and the function. The result looks complete and is not.",
        "A checklist inverts that. It asks for the awkward items in a fixed order, so an omitted field is visible as an omission rather than hidden in prose. The value is not in the questions being clever; it is in their being asked at all, every time, in the same order.",
        "This article is the checklist explained field by field. It is the one page in the services family that can be genuinely useful to a requester today, because the fields describe a document rather than a product.",
      ],
      items: [
        "A fixed order makes omissions visible",
        "The awkward fields are asked every time",
        "The checklist describes a document, not a product",
      ],
    },
    {
      heading: "Units, and the trap that hides in a bare number",
      body: "A dimension without a unit is not a dimension. It is a number waiting to be multiplied by the wrong factor.",
      paragraphs: [
        "The trap is not that a requester does not know whether they mean millimetres or inches. It is that the two can coexist in one brief: an overall length given in millimetres and a hole diameter carried over in inches from a supplier catalogue. Neither number is wrong on its own; the pair is.",
        "The checklist therefore asks for units once, at the top of the brief, and expects every dimension to be read against that declaration. If a value genuinely comes from a source in the other system, the brief should say so at the value rather than at the top.",
        "This field is also where an inferred dimension is marked. A dimension read off a photograph or reconstructed from a broken part is not the same as one taken from a drawing, and the difference matters when the reviewer decides which values to question.",
      ],
      items: [
        "State the unit system once, at the top of the brief",
        "Mark any value carried over from the other system",
        "Distinguish measured dimensions from inferred ones",
      ],
    },
    {
      heading: "Drawing revision: naming the version you are building",
      body: "The revision field exists because two copies of the same drawing can describe two different parts, and only one of them is the one the customer wants.",
      paragraphs: [
        "A revision identifier is a name for a state of a drawing. When a brief does not name one, the reviewer cannot tell whether the drawing in hand is the drawing the customer holds, and that ambiguity survives all the way to the machine.",
        "Where a drawing has no revision identifier, the honest entry is to say so, along with the date the drawing was received and any distinguishing feature that would let a later reader identify the same copy. A described copy is better than an assumed current one.",
        "The checklist treats this field as mandatory even when the answer is 'no revision identifier exists', because the field is about recording a fact, not about the drawing having a particular format.",
      ],
      items: [
        "Name the revision identifier if one exists",
        "If none exists, record the date received",
        "Note any feature that identifies this copy",
        "Never assume the copy in hand is current",
      ],
    },
    {
      heading: "Material and grade, including the honest undecided",
      body: "Material is a field where a guess is more dangerous than an admission, because a substituted grade changes strength, weldability, finish and price all at once.",
      paragraphs: [
        "The field asks for the material, the grade or standard it is specified against, and the form it arrives in. Grade matters independently of material: two parts in the same family of steel can behave differently because of temper, coating or how the stock was rolled.",
        "It also accepts 'not yet decided' as a real answer. That is not an incomplete field. It is a decision the requester has not made, and recording it as open tells the reviewer where to advise rather than where to comply.",
        "Where the material is fixed by a customer specification, the brief should say so, because that converts the field from an open choice into a constraint the job has to satisfy.",
      ],
      items: [
        "Material and the standard it is specified against",
        "Form and finish of the stock",
        "Any customer specification that fixes the choice",
        "An explicit 'not yet decided' where true",
      ],
    },
    {
      heading: "Quantity, and the difference between one and a run",
      body: "Quantity is a single number that changes almost everything else about a job, which is why the checklist asks whether the number is a one-off or the first of a run.",
      paragraphs: [
        "One part and fifty parts are different problems. The first can be made directly from a drawing; the second raises nesting, cut lists, material yield and setup cost, and those are decisions that belong in the brief rather than in the workshop.",
        "The field therefore asks for the quantity and for the horizon. If a repeat run is likely, saying so now lets the reviewer treat the job as a run from the start, which changes the cut strategy rather than merely the count.",
        "It also asks whether the quantity is exact or approximate, because an approximate count is useful for a feasibility answer and useless for a material order, and the reviewer needs to know which kind of number they are holding.",
      ],
      items: [
        "The quantity, stated as a number",
        "Whether it is a one-off or the first of a run",
        "Whether the count is exact or approximate",
        "Any likely repeat, named in advance",
      ],
    },
    {
      heading: "Process, and where the choice is already fixed",
      body: "Process is sometimes a free choice and sometimes a constraint, and the checklist asks the requester to say which it is for their job.",
      paragraphs: [
        "If a part must be formed rather than machined because the tooling already exists, or welded rather than bolted because the structure demands it, then the process is fixed and the brief should record it as fixed. A reviewer who treats a constraint as a preference will propose an answer the requester cannot use.",
        "Where the process is genuinely open, the field can be left open, and the brief should say what the requester cares about instead: cost, lead time, finish or repairability. Those priorities are what let a reviewer choose.",
        "The checklist does not ask the requester to select a process they do not understand. It asks them to record whether the choice is theirs, the customer's or nobody's yet, which is a question anyone can answer.",
      ],
      items: [
        "Fixed by tooling or capability, and recorded as fixed",
        "Open, with the priority that would decide it",
        "Owned by the customer rather than the requester",
        "Not yet decided, and stated as such",
      ],
    },
    {
      heading: "Deadline: what the date depends on",
      body: "A deadline field is not a date. It is a date plus the thing the date depends on, and without the second half the first is not actionable.",
      paragraphs: [
        "A part needed by a date because a shutdown begins that week is a hard deadline. A part wanted by a date because it would be convenient is a preference. The two look identical in a date field and lead to different decisions about material and process.",
        "The checklist asks for the date, the reason behind it, and what would happen if the date slipped. That last question is what separates a deadline from a wish, and it is the one a reviewer uses to judge how much to protect the date.",
        "It also asks whether the date is fixed by an external event the requester does not control. A date set by a customer's schedule is a constraint; a date chosen by the requester is negotiable, and the brief should say which one it is.",
      ],
      items: [
        "The date the part is needed",
        "What the date depends on",
        "What happens if the date slips",
        "Whether the date is externally fixed",
      ],
    },
    {
      heading: "Unresolved questions as a field, not a failure",
      body: "The final field is the one most often left blank, and it is the one that most improves a brief: an explicit list of what the requester does not yet know.",
      paragraphs: [
        "A brief with no open questions is either genuinely complete or hiding its uncertainty, and a reviewer cannot tell which without a list. Making the list a field forces the difference into the open.",
        "Open questions are useful because they tell the reviewer where to spend attention. A brief that flags 'hole centres unconfirmed' directs the review to the hole centres, which is exactly where a reviewer's judgement is worth most.",
        "The checklist treats an open question as a recorded state rather than a defect. A brief with five honest open questions is more useful than one with no questions and one hidden assumption, and the field exists to make that preference concrete.",
      ],
      items: [
        "What is not yet known, listed plainly",
        "Why each item is still open",
        "Who could close it",
        "What the brief assumes in the meantime",
      ],
    },
    {
      heading: "Working through the checklist in order",
      body: "The routes below connect the checklist to the guide that explains it, the deliverables it feeds and the request path it ends in.",
      paragraphs: [
        "Work the fields in order on a first pass and then re-read the units and revision fields, because those two are where a brief most often fails. The guide explains why each stage exists; the checklist is the working form of the same material.",
        "When the fields are as complete as they can honestly be, the request page begins the enquiry path. Nothing is submitted by the checklist itself, and no drawing or model is uploaded anywhere on this site.",
      ],
      links: [
        ["Preparing a Job Pack brief", "/docs/services/job-pack-guide/"],
        ["Job Pack deliverables", "/docs/services/deliverables/"],
        ["Request a fabrication Job Pack", "/request-job-pack/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
    {
      heading: "Two fields that catch the most mistakes",
      body: "Of all the fields, units and revision catch the most mistakes, and they catch them because they are the two easiest to assume.",
      paragraphs: [
        "Units are assumed because a number looks self-explanatory. The error appears when two sources meet: a value from a drawing in one system and a value from a catalogue in the other. Stating units once and marking carried-over values is the whole of the protection.",
        "Revision is assumed because the copy in hand feels current. The error appears when a quote is built from one revision and the part from another, and it is only visible at the machine. Naming the revision, or naming its absence, is the protection.",
        "Both fields are cheap to complete and expensive to skip, which is why the checklist places them near the top rather than treating them as metadata.",
      ],
      items: [
        "Units catch the mixed-source error",
        "Revision catches the wrong-version error",
        "Both are cheap to complete and costly to skip",
      ],
    },
    {
      heading: "What the checklist deliberately leaves out",
      body: "The checklist is short on purpose, and the fields it omits are as deliberate as the ones it includes.",
      paragraphs: [
        "It does not ask for a price expectation, a preferred supplier or a delivery method. Those are commercial details that belong in a scope conversation, and asking for them in a brief invites a requester to commit before the job is understood.",
        "It does not ask for a tolerance on every dimension. Asking for all of them produces either a wall of numbers nobody reads or a set of guesses that over-tolerances the job and raises its cost.",
        "It does not ask the requester to specify a process they do not understand. It asks whether the process is fixed, open or owned by someone else, which is a question anyone can answer and the only one the checklist needs.",
      ],
      items: [
        "No price expectation",
        "No tolerance on every dimension",
        "No process the requester cannot judge",
      ],
    },
    {
      heading: "From a completed checklist to an enquiry",
      body: "A completed checklist is not an enquiry, but it is most of one, and the step between them is small.",
      paragraphs: [
        "Review the fields once for honesty rather than completeness. A field marked open is more useful than a field filled with a guess, and the checklist is designed to make that preference easy to follow.",
        "Then decide what you want to happen next: a review of feasibility, a deliverable prepared, or an opinion on scope. The enquiry can say which, and the reviewer will aim the response accordingly.",
        "The request page is the entry point. It prepares a draft in the browser and, if you choose, opens your own mail client; it does not submit anything on its own.",
      ],
      items: [
        "Review the fields for honesty, not completeness",
        "Say what you want to happen next",
        "The request page prepares a draft only",
      ],
      links: [
        ["Preparing a Job Pack brief", "/docs/services/job-pack-guide/"],
        ["Request a Job Pack", "/request-job-pack/"],
        ["Fabrication Job Packs", "/services/fabrication-job-pack/"],
        ["Contact", "/contact/"],
      ],
    },
  ],

  "/docs/services/deliverables/": [
    {
      heading: "Four document families, four different jobs",
      body: "A Job Pack can contain several kinds of document, and they are not interchangeable: each answers a different question for a different reader.",
      paragraphs: [
        "A bill of materials answers what to buy. A cut list answers how to cut it. A drawing set answers how to make and inspect it. A review record answers who decided what, and why. Treating any one of them as a substitute for another is where a pack stops being useful.",
        "The families are described here at the level of purpose and fields rather than as templates, because the exact content depends on the job. What does not depend on the job is the discipline: each document names the revision it was prepared from and states what it does not establish.",
        "This article describes what each family is for, what a complete example would have to contain and who reviews it. It does not publish a sample, because no pack has been produced and reviewed for publication.",
      ],
      items: [
        "Bill of materials: what to buy",
        "Cut list: how to cut it",
        "Drawing set: how to make and inspect it",
        "Review record: who decided what, and why",
      ],
    },
    {
      heading: "The bill of materials: a claim about completeness",
      body: "A bill of materials is only useful if the reader can tell what it covers, which makes completeness the property that matters most.",
      paragraphs: [
        "A complete bill of materials states quantities with units, the grade and finish of each item, whether the item is stock or made, and the revision of the assembly it belongs to. Without the revision it is a list for an unknown version of the job; without units it is a list of numbers.",
        "The document's purpose is procurement, so its fields are chosen for a buyer rather than an engineer. That means it should state what can be substituted and what cannot, because a buyer who substitutes freely will change the job in ways the engineer never saw.",
        "What a bill of materials does not establish is that the listed quantities are sufficient. Sufficiency depends on yield, nesting and scrap, which are cut-list concerns. Presenting a bill of materials as proof that a job is fully covered is a common and expensive misreading.",
      ],
      items: [
        "Quantities with units",
        "Grade and finish for each item",
        "Stock versus made, stated per line",
        "The assembly revision it belongs to",
        "What may be substituted, and what may not",
      ],
    },
    {
      heading: "The cut list: a packing decision with assumptions",
      body: "A cut list is not a property of a part. It is a decision about how that part is packed into stock, and a different decision produces a different list.",
      paragraphs: [
        "Stock size, kerf, grain direction and nesting strategy all change the list, and two valid cut lists for the same part can differ in material yield and therefore in cost. A cut list that does not state its assumptions is not reproducible, because a reader cannot tell which decisions produced it.",
        "Its fields are therefore the stock, the kerf, the orientation constraint, the nesting arrangement and the resulting yield. Those are the things a fabricator needs to cut the job without re-deciding what the list already decided.",
        "What a cut list does not establish is that the yield is achievable on a particular machine, or that the offcut is reusable. Those depend on the shop, not the document, and the list should say so rather than imply a guarantee it cannot support.",
      ],
      items: [
        "Stock sizes and kerf",
        "Orientation and grain constraints",
        "Nesting arrangement and resulting yield",
        "Offcut handling, stated as an assumption",
      ],
    },
    {
      heading: "The drawing set: the instruction to the maker",
      body: "A drawing set is the contract between the design intent and the person making the part, and its value is measured by how little it leaves to interpretation.",
      paragraphs: [
        "The fields are the ones a maker needs: views chosen for manufacture, dimensions with units, tolerances on the features that matter, datums that fix inspection, surface finish and the notes that carry intent no dimension can. A drawing that shows everything at once communicates nothing.",
        "Its purpose is dual: to instruct and to inspect. That is why the tolerances have to be chosen rather than inherited, and why a drawing set is reviewed for the fit it protects rather than for its neatness.",
        "What a drawing set does not establish is that the part will function. A drawing can be internally perfect and describe a part that does not fit its application, which is why the brief records function and the drawing records geometry.",
      ],
      items: [
        "Views chosen for manufacture and inspection",
        "Dimensions with units and selected tolerances",
        "Datums that fix inspection",
        "Surface finish and intent notes",
      ],
    },
    {
      heading: "The review record: why a decision can be defended later",
      body: "The review record is the document that explains a job to someone who arrives after it was built, and it is the one most often omitted.",
      paragraphs: [
        "It records what was reviewed, against which revision, by whom, and what was concluded. Its purpose is not compliance but continuity: six months later, the question is usually not whether the part was made correctly but why it was made that way.",
        "Its fields are therefore the revision, the reviewer, the date, the scope of the review, the open questions that were closed and the assumptions that remained. Those last two are what make a record useful rather than ceremonial.",
        "What a review record does not establish is that the design is correct. It establishes that a specific person reviewed a specific artefact at a specific time. That is a real and limited claim, and the record should not be presented as more.",
      ],
      items: [
        "What was reviewed, and against which revision",
        "Who reviewed it, and when",
        "Which open questions were closed",
        "Which assumptions remained",
      ],
    },
    {
      heading: "What a deliverable does not establish",
      body: "Every document in a pack carries the same limitation, and stating it once here keeps it from being forgotten per document.",
      paragraphs: [
        "A deliverable does not certify anything. It is not a conformity assessment, it does not confer approval for a regulated use, and it does not replace the judgement of a qualified signatory where one is required.",
        "A deliverable does not verify its own inputs. If a dimension was measured wrongly or a revision misidentified, that error travels into the document. The brief's honesty about its inputs is the protection against this, and it is a human protection rather than an automatic one.",
        "A deliverable does not guarantee a manufacturing outcome. A well-prepared pack makes a job easier to make correctly; it does not make the workshop's execution correct, and it should not be read as if it did.",
      ],
      items: [
        "Not a certification or a conformity assessment",
        "Not a verification of its own inputs",
        "Not a guarantee of a manufacturing outcome",
      ],
    },
    {
      heading: "Who reviews each document before it is issued",
      body: "Each document family is reviewed by someone with the competence to judge it, and the reviewer is named rather than implied.",
      paragraphs: [
        "The bill of materials and the cut list are reviewed for procurement and cutting feasibility: whether the quantities, stock and assumptions make sense for a real shop. The drawing set is reviewed for manufacture and inspection: whether the views, tolerances and datums are sufficient and consistent.",
        "The review record is reviewed for completeness rather than correctness, because it is a record of a review that has already happened. Its reviewer is checking that the record captures what was decided, not re-deciding it.",
        "Naming the reviewer per document is what keeps the pack accountable. A pack whose documents are reviewed by nobody in particular is a pack whose errors have no owner, and that is the failure mode this structure is designed to prevent.",
      ],
    },
    {
      heading: "How the documents relate to one another",
      body: "The document families are not a hierarchy. They are a set of views of one job, and they have to agree with each other or the pack is internally inconsistent.",
      paragraphs: [
        "The bill of materials and the cut list both derive from the same geometry, so a change to the geometry has to reach both. The drawing set and the review record both reference a revision, so a revision change has to be reflected in both. A pack where one document has moved and another has not is more dangerous than a pack with only one document.",
        "The brief sits above all of them as the record of intent. When two documents disagree, the brief is where the reviewer looks to decide which one was wrong, which is why the brief records function and priority rather than only dimensions.",
        "This interdependence is why the guide treats the revision as a first-class field throughout. A single revision identifier, applied consistently across the pack, is what keeps the set coherent.",
      ],
    },
    {
      heading: "Deciding which deliverables a job needs",
      body: "Not every job needs every document, and choosing the right set is a decision the requester and reviewer make together.",
      paragraphs: [
        "A simple replacement part may need only a drawing and a short bill of materials. A small production run usually needs a cut list as well, because nesting and yield start to matter. A job with a regulated boundary needs the review record regardless of how simple the part is.",
        "The routes below connect the deliverables reference to the checklist that feeds it, the review cycle that accepts it and the service that produces it. Reading them in that order mirrors the way a job actually moves.",
      ],
      links: [
        ["Job Pack input checklist", "/docs/services/input-checklist/"],
        ["Review and acceptance", "/docs/services/review-acceptance/"],
        ["Sample deliverables", "/services/sample-deliverables/"],
        ["Fabrication Job Packs", "/services/fabrication-job-pack/"],
      ],
    },
    {
      heading: "What makes a deliverable usable on the shop floor",
      body: "A deliverable is usable when someone holding it at a machine can act without asking a question, and that is a higher bar than being correct.",
      paragraphs: [
        "Usability on the shop floor means the document answers the questions that arise in the order they arise: what am I making, from what, to what tolerance, and how do I check it. A document that answers those questions out of order forces the reader to hunt.",
        "It means the units are stated where the numbers are, not only at the top. It means the revision is visible on every page, because pages get separated. It means the assumptions sit next to the decisions they affect rather than in a preamble.",
        "A correct document that is hard to use will be misused, and a misuse caused by layout is still a misuse. That is why the standard treats legibility as part of correctness rather than as a finishing touch.",
      ],
      items: [
        "Answers arise in the order they occur",
        "Units stated where the numbers are",
        "Revision visible on every page",
        "Assumptions next to the decisions they affect",
      ],
    },
    {
      heading: "How a pack is kept consistent when a job changes",
      body: "When a job changes, the documents in a pack can fall out of step, and keeping them consistent is a deliberate act rather than an automatic one.",
      paragraphs: [
        "The risk is a pack where the drawing has moved to a new revision and the bill of materials has not. A reader comparing the two finds a contradiction and cannot tell which document is current, which is worse than a single outdated document.",
        "The discipline is to treat the pack as one artefact with one revision. A change propagates to every document that derives from the changed decision, and the documents that were not affected are marked as unchanged rather than left ambiguous.",
        "This is why the revision field appears in every document family. A shared revision identifier is what makes the set coherent, and its absence is what allows one part of a pack to drift while another stands still.",
      ],
      items: [
        "One pack, one revision",
        "Propagate changes to every affected document",
        "Mark unaffected documents as unchanged",
      ],
    },
    {
      heading: "Reading a deliverable before you use it",
      body: "A deliverable should be read before it is used, and a short set of checks catches most of the ways a document can mislead.",
      paragraphs: [
        "Check the revision first. A document built from a different revision than the job is a document about a different part, and no amount of internal correctness fixes that.",
        "Check the units and the assumptions. A quantity without a unit and a cut list without its stock assumption are both incomplete, even when their arithmetic is right.",
        "Check what the document does not establish. Each family has a limit, and reading the limit before relying on the document is what keeps a deliverable from being asked to prove more than it can.",
      ],
      items: [
        "Is the revision the one you are building?",
        "Are units and assumptions present?",
        "What does the document not establish?",
      ],
      links: [
        ["Job Pack input checklist", "/docs/services/input-checklist/"],
        ["Review and acceptance", "/docs/services/review-acceptance/"],
        ["Sample deliverables", "/services/sample-deliverables/"],
        ["Fabrication Job Packs", "/services/fabrication-job-pack/"],
      ],
    },
  ],

  "/docs/services/review-acceptance/": [
    {
      heading: "The revision cycle, described as a loop",
      body: "Review and revision are not a single pass. They are a loop that runs until the brief and the scope agree, and the loop is the normal case rather than a failure.",
      paragraphs: [
        "A brief arrives, is reviewed, and comes back with questions. The requester answers, the brief changes, and it is reviewed again. Each turn of the loop reduces the number of open questions, and the loop ends when the remaining questions are the ones a scope can carry.",
        "Treating the loop as a failure is what produces rushed briefs and guessed answers. Treating it as the expected path is what allows a reviewer to return a brief without apology, because returning a brief is the mechanism by which the loop advances.",
        "The documentation describes the loop so a requester knows what to expect: an enquiry is not a submission that either passes or fails, but the first turn of a conversation that ends in an agreed scope.",
      ],
      items: [
        "A brief arrives and is reviewed",
        "Open questions return to the requester",
        "Answers close questions and the brief is reviewed again",
        "The loop ends when a scope can carry what remains",
      ],
    },
    {
      heading: "Who holds approval authority on a job",
      body: "Approval authority belongs to a named person on the requester's side, and the service does not hold it.",
      paragraphs: [
        "The service can review, advise and prepare documents. It cannot approve a design for a purpose, because approval is an accountability that attaches to the party who will bear the consequence of the part being wrong. That party is the requester or their named engineer.",
        "This is why the brief asks for the person who checks the fit. That name is where approval authority sits, and recording it converts an assumption about who is responsible into a fact the pack can carry.",
        "The service's own authority is limited to returning a brief it cannot review, and to declining a scope it cannot support. That is a real authority, but it is a negative one: the service can refuse work, and it cannot approve it.",
      ],
    },
    {
      heading: "Acceptance criteria: what 'accepted' has to mean",
      body: "Acceptance is a word that hides a question: accepted against what? The criteria have to be stated before acceptance means anything.",
      paragraphs: [
        "For a brief, acceptance means the brief is answerable: the inputs are present, the units and revision are stated, and the open questions are recorded as open. That is a criterion a reviewer can apply without judgement.",
        "For a scope, acceptance means the work, the deliverables and the responsibilities are named and agreed. It does not mean a date is guaranteed or a price is fixed, because those are separate agreements.",
        "For a deliverable, acceptance means the document meets the standard it was written to: it names its revision, carries its units, states its assumptions and declares its limits. Stating the criteria this plainly is what stops acceptance drifting into a vague expression of satisfaction.",
      ],
      items: [
        "Brief accepted: inputs present, units and revision stated, questions open",
        "Scope accepted: work, deliverables and responsibilities named",
        "Deliverable accepted: standard met and limits declared",
      ],
    },
    {
      heading: "How a change request is handled",
      body: "A change request is treated as a new input rather than a correction, because a change to a brief can change the scope it produced.",
      paragraphs: [
        "When a requester asks for a change after a scope exists, the request re-enters the loop at the review stage. The reviewer tests whether the change is consistent with the rest of the brief, and whether it changes the work or the deliverables enough to require a revised scope.",
        "The reason for this is traceability. A pack prepared from a brief that was later changed in place would carry documents that no longer match the record of intent, and a reader would have no way to tell which version was built.",
        "A change that alters a scope therefore produces a new scope rather than an amendment to an old one. The old scope is not deleted; it is superseded, so the history of what was agreed remains legible.",
      ],
      items: [
        "A change re-enters at the review stage",
        "Consistency with the rest of the brief is tested",
        "A scope-affecting change produces a new scope",
        "The previous scope is superseded, not erased",
      ],
    },
    {
      heading: "Why no sign-off is simulated",
      body: "No sign-off is simulated anywhere in this process, and the reason is that a simulated approval is worse than no approval at all.",
      paragraphs: [
        "A sign-off is a claim that a named person, at a named time, accepted a specific artefact against stated criteria. If a system displayed an approval that no person had given, the record would be false, and a false record is more dangerous than a missing one because it invites reliance.",
        "This is why the site keeps approval separate from any indicator a user interface might show. A green tick is not a sign-off, and the documentation treats the two as different kinds of thing even when they appear side by side.",
        "It is also why no acceptance is recorded automatically. Acceptance happens when a person agrees to a scope, and it is recorded as that person's decision rather than as a state the software reached.",
      ],
      items: [
        "A sign-off names a person, a time and an artefact",
        "A displayed approval is not a sign-off",
        "No acceptance is recorded automatically",
      ],
    },
    {
      heading: "The difference between review and delivery",
      body: "Review and delivery are separated in this documentation because conflating them is how a requester comes to believe work has started when it has not.",
      paragraphs: [
        "Review is a test of whether a brief can be answered. Delivery is the production of the agreed deliverables. A brief can pass review and never reach delivery, because the requester may decline the scope or the service may not have capacity.",
        "Keeping the two apart protects both sides. The requester does not assume that a reviewed brief is a started job, and the service does not assume that an accepted scope is an immediate commitment.",
        "The documentation states this separation explicitly rather than leaving it to be inferred, because the inference a busy requester draws from a reviewed brief is almost always the wrong one.",
      ],
    },
    {
      heading: "What a returned brief tells the requester",
      body: "A returned brief is information, not rejection. It tells the requester exactly which parts of the job are not yet answerable.",
      paragraphs: [
        "The return names the questions that remain, in the order they matter. It does not rewrite the brief or guess at the answers, because a guessed answer would hide the very gap the return exists to surface.",
        "This is where the input checklist pays off. A requester who worked through the fields in order will recognise most returned questions as fields they left open, which turns the return into a short list of specific work rather than a general request to provide more detail.",
        "A returned brief also tells the requester something about the job itself. If the return keeps circling the same field, that field is where the job's real uncertainty lives, and that is worth knowing before any material is ordered.",
      ],
      items: [
        "The remaining questions, in order of importance",
        "No guessed answers substituted for real ones",
        "A short list of specific work for the requester",
        "A signal about where the job's uncertainty sits",
      ],
    },
    {
      heading: "Recording acceptance so it can be revisited",
      body: "Acceptance is recorded so that a later reader can reconstruct what was agreed, which is the same discipline the review record applies to a decision.",
      paragraphs: [
        "The record names the scope, the version of the brief it was based on, the person who accepted it and the date. That is enough for a later reader to tell whether a delivered pack matches what was agreed.",
        "It also records what was not agreed. A scope that silently omits a deliverable invites the assumption that the deliverable is included, and a record that lists exclusions prevents that assumption.",
        "The record is not a contract and should not be presented as one. It is a description of an agreement, written so that the agreement can be understood by someone who was not party to it.",
      ],
      items: [
        "The scope, and the brief version it rests on",
        "The person who accepted it, and the date",
        "What was excluded, stated explicitly",
      ],
    },
    {
      heading: "Where review questions are raised",
      body: "The routes below connect the review cycle to the service that runs it, the deliverables it accepts and the trust position that governs it.",
      paragraphs: [
        "The deliverables article explains what is being accepted, which is useful before a review conversation rather than during one. The trust page states the boundaries the service operates within, and the limitations page states what no part of the site claims.",
        "No review happens on this website. The pages describe a process that is conducted by people, and the request page is the entry point to it.",
      ],
      links: [
        ["Job Pack deliverables", "/docs/services/deliverables/"],
        ["Fabrication Job Packs", "/services/fabrication-job-pack/"],
        ["How the service works", "/services/how-it-works/"],
        ["Trust and boundaries", "/trust/"],
      ],
    },
    {
      heading: "What happens when a brief is declined",
      body: "A brief can be declined, and the documentation treats a decline as a legitimate outcome rather than a failure of the requester.",
      paragraphs: [
        "A decline happens when a job is outside scope, when the information needed cannot be obtained, or when there is no capacity to do it properly. In each case the honest response is to say so rather than to accept work that cannot be done well.",
        "A decline should say why. A requester who is told that a job is out of scope learns where to look instead; a requester who is told only that the answer is no learns nothing and may repeat the enquiry.",
        "Declining is also a form of protection for the service. Accepting a job beyond capacity or competence would produce a deliverable the service cannot stand behind, which harms the requester more than a decline would have.",
      ],
      items: [
        "Out of scope",
        "Information unobtainable",
        "No capacity to do it properly",
        "A decline states its reason",
      ],
    },
    {
      heading: "Keeping the record of a decision legible",
      body: "A decision record is legible when a later reader can reconstruct the decision without asking anyone, and that is a test the record should be written to pass.",
      paragraphs: [
        "Legibility means the record names the artefact, the revision and the person, states what was decided and what was not, and lists the assumptions that remained open at the time. Those are the facts a later reader needs and cannot recover from memory.",
        "It also means the record does not depend on a display. A record that exists only as an indicator in an interface is not legible to anyone who cannot see that interface, which is why the site keeps the decision and its display apart.",
        "The practical test is whether the record could be read aloud to someone unfamiliar with the job and understood. A record that fails that test is a note rather than a record.",
      ],
      items: [
        "Name the artefact, revision and person",
        "State what was decided and what was not",
        "List the assumptions that remained open",
        "Do not depend on a display",
      ],
    },
    {
      heading: "What acceptance changes, and what it does not",
      body: "Acceptance changes what has been agreed. It does not change who is accountable, what has been verified or when work will happen.",
      paragraphs: [
        "After acceptance, the scope is fixed enough to work from and the responsibilities are named. That is a real change: before it, the job was a proposal; after it, it is an agreement.",
        "Acceptance does not transfer engineering accountability. The person who signs off that a part is fit for purpose remains on the requester's side, and that does not move because a document was prepared elsewhere.",
        "Acceptance does not start delivery, guarantee a date or fix a price. Those are separate agreements, and the documentation keeps them separate so that accepting a scope is not mistaken for commissioning work.",
        "A useful test of whether acceptance has been understood is to ask what would change if the scope were declined instead. If the answer is nothing, the scope was not carrying much; if the work, the deliverables and the responsibilities would all lapse, then acceptance is doing real work in the process.",
        "Recording that test alongside the scope gives a later reader a way to judge whether the agreement still holds. An agreement whose consequences were never written down is one that can be reinterpreted after the fact, which is precisely what a record prevents.",
      ],
      items: [
        "Scope fixed and responsibilities named",
        "Accountability stays with the requester",
        "No date, price or start of work",
      ],
      links: [
        ["Job Pack deliverables", "/docs/services/deliverables/"],
        ["Fabrication Job Packs", "/services/fabrication-job-pack/"],
        ["Trust and boundaries", "/trust/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],

  "/docs/engineering/": [
    {
      heading: "A map of the engineering documentation",
      body: "This article is the index for the engineering family: it says what the family covers, how the articles relate, and why one of them is a prerequisite for the rest.",
      paragraphs: [
        "The family is written as a set of concept articles rather than a manual, because there is no released build for a manual to describe. Each article explains a domain — geometry, analysis, preparation, drawings — and states what a published guide on that domain would have to contain.",
        "That shape is deliberate. A reader who arrives looking for instructions will not find them here, and the map says so before the reader spends time looking. What the reader will find is the vocabulary and the decision points that any later instructions would assume.",
        "The map is also the place to understand why the articles are ordered the way they are, because the order reflects the workflow a job follows rather than the order the topics happened to be written.",
      ],
      items: [
        "Concept articles rather than a manual",
        "Domains explained, guides reserved",
        "The workflow order reflected in the reading order",
      ],
    },
    {
      heading: "What the engineering family covers",
      body: "The family covers the path a physical part takes from a stated requirement to a reviewed record, and the topics along that path.",
      paragraphs: [
        "It begins with concepts: the shared vocabulary of requirement, model, revision, review state and evidence. It continues through geometry, which is how a requirement becomes a shape, and analysis, which is how a shape is tested against loads and constraints.",
        "It then covers manufacturing preparation, where a model becomes instructions for a machine, and drawings and documentation, where intent becomes a form a maker can act on. It ends with records, where the reasoning behind a decision is preserved for a later reader.",
        "The family deliberately excludes topics that belong to other families. Installation, releases and platform support sit with the platform documentation; security and privacy sit with governance; the commercial service sits with the services family.",
      ],
      items: [
        "Concepts: the shared vocabulary",
        "Geometry: a requirement becomes a shape",
        "Analysis: a shape tested against loads",
        "Preparation: a model becomes instructions",
        "Drawings and records: intent becomes evidence",
      ],
    },
    {
      heading: "The conceptual workflow, from requirement to record",
      body: "The workflow has six stations, and every one of them exists because a decision has to be recorded before the next station can trust it.",
      paragraphs: [
        "A requirement states what the part has to do. A model is an answer to that requirement. A revision names a state of the model. A review state records whether a person has accepted that revision for a purpose. Evidence is what makes the claim checkable. A record preserves the reasoning for later.",
        "The sequence is not a rule about how work must be done. It is a description of the dependencies between the decisions. A model without a requirement cannot be reviewed, a revision without a model is meaningless, and a review state without a revision is a claim about nothing in particular.",
        "The workflow is presented as stations rather than steps because a real job moves back and forth between them. The point of the map is to make the dependencies visible, not to prescribe an order that a working engineer would be wrong to depart from.",
      ],
      items: [
        "Requirement: what the part has to do",
        "Model: an answer to the requirement",
        "Revision: a named state of the model",
        "Review state: a person's acceptance, recorded",
        "Evidence: what makes the claim checkable",
        "Record: the reasoning, preserved",
      ],
    },
    {
      heading: "Why the workflow is conceptual and not procedural",
      body: "The workflow is conceptual because a procedure requires a version, and no version has been approved for publication.",
      paragraphs: [
        "A procedure says which control to press, in what order, on which build. Every one of those details is a property of a specific release. Writing them before that release exists would produce instructions nobody could follow, which is exactly the failure the documentation is written to avoid.",
        "A concept, by contrast, is true independently of a release. The idea that a model answers a requirement does not change when the software changes, so it can be written now and remain accurate. That is the test the articles apply to themselves.",
        "The distinction also tells a reader how to use the family. Read a concept article to understand a decision; do not read it as a set of steps, because it is not one and was never intended to be one.",
      ],
      items: [
        "A procedure depends on a version",
        "A concept does not",
        "Read concepts for decisions, not steps",
      ],
    },
    {
      heading: "The version selector as a prerequisite",
      body: "A version selector is not a convenience feature for this documentation. It is the mechanism that makes any procedural content honest.",
      paragraphs: [
        "Every procedural statement is true of one build and possibly false of the next. Without a way to say which version a page describes, a reader cannot tell whether the instructions in front of them apply to what they are running, and the documentation cannot be accountable for what it says.",
        "This is why the family reserves procedural topics rather than writing them against an assumed future. The missing piece is not the writing; it is the ability to name the version the writing is about.",
        "A version selector also changes how corrections work. When a page can name its version, a later reader can tell whether a fix applies to them, and an obsolete page can be marked as such rather than silently edited into something that matches no build.",
      ],
      items: [
        "A procedural claim is true of one build",
        "Without a version, the claim is unaccountable",
        "A selector makes correction possible",
      ],
    },
    {
      heading: "How the engineering articles relate to each other",
      body: "The articles are cross-linked by dependency rather than by topic similarity, so a reader can follow the reasoning rather than the alphabet.",
      paragraphs: [
        "Concepts sits beneath all of them, because the vocabulary is what the other articles use. Geometry and analysis are siblings: one builds the shape, the other tests it. Preparation depends on geometry, because a machine needs a shape before it can cut one.",
        "Drawings and records are the outputs of the earlier stations. A drawing carries the requirement forward to a maker; a record carries the reasoning backward to a later reviewer. Both depend on the revision concept, which is why the concepts article treats revision as first-class.",
        "Reading the family in dependency order is more useful than reading it in any other order, and the map states the order so a reader can choose to follow it.",
      ],
      items: [
        "Concepts underpin every other article",
        "Geometry and analysis are siblings",
        "Preparation depends on geometry",
        "Drawings and records are outputs",
      ],
    },
    {
      heading: "Reading a concept article without a build",
      body: "A concept article is useful without a build, provided the reader knows what to take from it and what to leave.",
      paragraphs: [
        "Take the decision points. An article on geometry tells a reader which questions a modelling operation has to answer, and those questions apply whether the answer comes from software or from a machinist's judgement.",
        "Leave the specifics. A concept article does not say which operations exist, what tolerances are achievable or how a particular tool behaves, because those are release-specific. A reader who supplies their own specifics will get value; a reader who assumes the article supplies them will be misled.",
        "The limitations section at the end of each article is the guard against that misreading. It states what the article does not establish, and it is written to be read rather than skimmed.",
      ],
    },
    {
      heading: "What the family will add when a release is approved",
      body: "When a release is approved, the family gains the procedural content it currently reserves, and the concept articles remain.",
      paragraphs: [
        "The additions will be versioned guides: installation, first project, supported operations, known issues and troubleshooting. Each will name the build it describes and carry the evidence that supports it.",
        "The concept articles will not be replaced by those guides. A reader who understands why a revision matters will use a versioned guide better than one who does not, so the two layers are intended to coexist.",
        "Until then, this family is what it says it is: an explanation of the domain and a record of what is not yet established. It is not a preview of a release, and it should not be read as one.",
      ],
      items: [
        "Versioned guides, each naming its build",
        "Concept articles retained beneath them",
        "No preview of an unreleased product",
      ],
    },
    {
      heading: "Starting points in the engineering family",
      body: "The routes below lead to the vocabulary, the two largest domains and the evidence position that bounds the family.",
      paragraphs: [
        "Begin with concepts if the rest of the family reads as unfamiliar language, because the vocabulary is what makes the other articles legible. Geometry and analysis are the natural next reads, in either order, depending on whether the reader's work is about making a shape or testing one.",
        "The evidence position is worth reading alongside any of them, because it explains why the family is written as concepts rather than instructions, and what would have to change for that to change.",
      ],
      links: [
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Analysis", "/docs/engineering/fea/"],
        ["Claim status", "/evidence/"],
      ],
    },
    {
      heading: "Where the engineering documentation stops",
      body: "The engineering family has a boundary, and stating it stops a reader expecting content that belongs elsewhere.",
      paragraphs: [
        "It stops short of installation, releases and platform support, which belong to the platform documentation. It stops short of security and privacy, which belong to governance. It stops short of the commercial service, which belongs to the services family.",
        "It also stops short of procedural instruction, for the reason the family states throughout: a procedure describes a version, and no version is approved for publication. That is a temporary boundary, but it is a boundary rather than a gap.",
        "Knowing where the family stops is useful because it tells a reader where to look next rather than assuming a topic is missing. Most of what is absent here is present elsewhere on the site, under a different family.",
      ],
      items: [
        "Platform topics belong to the platform family",
        "Security and privacy belong to governance",
        "Procedures wait for a version",
        "Most absences are present elsewhere",
      ],
    },
    {
      heading: "How to use this family as a checklist",
      body: "The engineering family can be read as a checklist for any design review, because its stations are the questions a review has to answer.",
      paragraphs: [
        "Ask whether the requirement is stated. Ask whether the model answers it and what the model does not cover. Ask which revision is under review and whether the review state is recorded against that revision rather than against the model in general.",
        "Ask what evidence supports the conclusions and whether it names the method and the result. Ask what record will remain and whether it will be legible to someone who was not present. Those questions are the family's stations turned into an audit.",
        "The checklist is useful independently of any software, which is the point of writing the family as concepts. A reader can apply it to a design reviewed on paper, in a meeting or in a tool, and the questions do not change.",
      ],
      items: [
        "Is the requirement stated?",
        "Does the model answer it, and what is left out?",
        "Which revision is under review?",
        "What evidence supports the conclusions?",
        "Will the record be legible later?",
      ],
    },
    {
      heading: "Following a single requirement through the family",
      body: "The family is easiest to understand by following one requirement through it, because the stations only make sense in sequence.",
      paragraphs: [
        "Take a requirement and state it. Move to geometry and ask what shape answers it and what the shape does not cover. Move to analysis and ask which loads and constraints the answer depends on, and how sensitive it is to them.",
        "Move to preparation and ask what stock and setup the answer assumes, and where the human review begins. Move to drawings and ask whether the intent survives the translation to a maker, and to records and ask whether a later reader could reconstruct the reasoning.",
        "Each step reuses the vocabulary the concepts article defines, which is why that article is the family's foundation. Following one requirement shows the vocabulary doing work rather than sitting in a list.",
      ],
      items: [
        "State the requirement",
        "Ask what the shape does not cover",
        "Ask what the analysis depends on",
        "Ask where human review begins",
      ],
      links: [
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Analysis", "/docs/engineering/fea/"],
        ["Claim status", "/evidence/"],
      ],
    },
  ],

  "/docs/engineering/concepts/": [
    {
      heading: "Extending the vocabulary, not repeating it",
      body: "This article extends the core vocabulary rather than restating it, so it assumes the definitions above and works through how the terms depend on one another.",
      paragraphs: [
        "The concepts page introduces requirement, model, revision, review state and evidence. What it does not do is show how the five behave as a system, and that is what this article adds. A vocabulary is only useful if the relationships between its terms are as clear as the terms themselves.",
        "The relationships matter because most engineering documentation failures are failures of relationship, not of definition. A team that agrees what a revision is can still disagree about which revision a review refers to, and that disagreement is what produces the wrong part.",
        "Each section below takes one term, states what it depends on and what depends on it, and names the confusion it exists to prevent. The article closes with the terms the vocabulary deliberately avoids, because a vocabulary is defined as much by its exclusions as by its contents.",
      ],
      items: [
        "Relationships between terms, not just definitions",
        "Each term's dependencies made explicit",
        "The confusions the vocabulary prevents",
      ],
    },
    {
      heading: "Requirement: the question a model answers",
      body: "A requirement is a statement of what a part has to do, and it is the term everything else depends on because nothing can be reviewed without it.",
      paragraphs: [
        "A requirement is not a shape and not a dimension. It is a purpose: this bracket has to hold a panel at a load, this housing has to keep water out, this plate has to locate a fixture within a tolerance. Those are statements that can be true or false about a finished part, which is what makes them reviewable.",
        "The vocabulary treats a requirement as a first-class object rather than a paragraph in an email because it has to survive the whole workflow. A model is reviewed against it, a drawing carries it forward, and a record preserves it for a later reader.",
        "The most common failure the term prevents is a model that answers a question nobody asked. A shape can be elegant, manufacturable and entirely beside the point, and only a stated requirement makes that visible.",
      ],
      items: [
        "A statement of purpose, not a shape",
        "True or false about a finished part",
        "Carried forward by drawings and records",
        "Prevents a model answering the wrong question",
      ],
    },
    {
      heading: "Model: an answer with a stated scope",
      body: "A model is an answer to a requirement, and it is only reviewable when it states what part of the requirement it covers.",
      paragraphs: [
        "The vocabulary treats a model as an answer rather than as an artefact, because the artefact — a file, a drawing, a physical prototype — is the medium and not the claim. Two models can represent the same answer in different media, and one answer can be represented at different levels of detail.",
        "The scope matters as much as the answer. A model that covers the structural behaviour of a part but not its thermal behaviour is a valid answer to part of a requirement, and it becomes misleading only when that partial coverage is not stated.",
        "This is why the vocabulary pairs model with scope rather than treating a model as complete by default. The pairing is what lets a reviewer ask the useful question: which part of the requirement does this answer, and which part does it not?",
      ],
      items: [
        "An answer, not merely an artefact",
        "Scope stated as part of the answer",
        "Partial coverage is valid when declared",
      ],
    },
    {
      heading: "Revision: which version of the answer",
      body: "A revision names a state of a model, and it exists because an answer changes over time and a claim about an answer must say which state it concerns.",
      paragraphs: [
        "Without revision, every statement about a model is a statement about an ambiguous object. A review that approved a model last week approved a specific state of it, and if that state is not named, the approval cannot be relied on after the model changes.",
        "The vocabulary treats revision as an identifier rather than a number, because what matters is that the identifier is unambiguous, not that it follows a particular scheme. A date, a letter or a name can all serve if they distinguish one state from another.",
        "Revision also carries a warning. A change to a model is not a change until it is given a new revision and the claims that referenced the old one are revisited. An unrecorded change is, for the purposes of review, not a change at all.",
      ],
      items: [
        "A name for a state of a model",
        "An identifier, not necessarily a number",
        "A claim must say which state it concerns",
        "An unrecorded change is not a change",
      ],
    },
    {
      heading: "Review state: recorded, not inferred",
      body: "A review state is a record that a person accepted a specific revision for a stated purpose, and it is never inferred from an indicator.",
      paragraphs: [
        "The vocabulary separates the state from its display. A review state is a fact about a person's decision; a green tick is a rendering. When the two are treated as the same thing, an interface element becomes an approval, and an approval that nobody gave is worse than no approval.",
        "The state also carries a purpose. A revision can be accepted for manufacture and rejected for a different use, so 'reviewed' without a purpose is an incomplete claim. The vocabulary requires the purpose to travel with the state.",
        "Finally, a review state is revisable. When a revision changes, the previous state does not silently apply to the new one. It is either reaffirmed or it lapses, and the vocabulary keeps that distinction explicit.",
      ],
      items: [
        "A person's decision, recorded",
        "A rendering is not the state",
        "A purpose travels with the state",
        "A changed revision does not inherit the old state",
      ],
    },
    {
      heading: "Evidence: what makes a claim checkable",
      body: "Evidence is the term that ties a claim to a revision and an observation, and it is what separates a reviewable statement from an assertion.",
      paragraphs: [
        "A claim without evidence is an opinion, however confident. The vocabulary asks for the four things that make a claim checkable: the revision it concerns, the method by which it was checked, the result observed, and enough context for someone else to repeat the check.",
        "Evidence is deliberately not the same as output. A file that exists is not evidence that the file is correct; a test that exists is not evidence that the test passes. The vocabulary keeps the artefact and the justification for trusting it apart, because conflating them is the most common way a weak claim acquires the appearance of a strong one.",
        "The term also carries a scope. Evidence supports a specific claim about a specific revision and nothing more. Extending it to a neighbouring claim is a step the vocabulary refuses to take without new evidence.",
      ],
      items: [
        "The revision it concerns",
        "The method used to check",
        "The result observed",
        "Enough context to repeat the check",
      ],
    },
    {
      heading: "How the five terms depend on one another",
      body: "The five terms form a chain, and a break anywhere in the chain is what produces an unreviewable claim.",
      paragraphs: [
        "A requirement gives a model something to answer. A model gives a revision something to name. A revision gives a review state something to attach to. A review state gives evidence something to support. Break the first link and the model answers nothing; break the last and the review rests on assertion.",
        "The chain is why the vocabulary resists treating any term in isolation. A revision without a model is a name for nothing. A review state without a revision approves an ambiguous object. Evidence without a claim supports nothing in particular.",
        "Seeing the chain also explains why a missing requirement is the most damaging gap. It is the only term with nothing beneath it, so its absence weakens every link above it at once.",
      ],
      items: [
        "Requirement to model: something to answer",
        "Model to revision: something to name",
        "Revision to review state: something to attach to",
        "Review state to evidence: something to support",
      ],
    },
    {
      heading: "Terms this vocabulary deliberately avoids",
      body: "A vocabulary is defined by what it excludes, and this one avoids several words that look helpful and are not.",
      paragraphs: [
        "It avoids 'approved' as a bare adjective, because approval without a purpose and a revision is not a claim. It avoids 'validated', because validation is a formal term with a standard behind it, and using it loosely borrows that authority. It avoids 'verified' as a synonym for 'checked by a person', because the two are different strengths of claim.",
        "It avoids 'final', because a revision is a state and not an end. A model called final invites the assumption that no further change is possible, which is a statement no one can make.",
        "It avoids 'accurate' as a property of a model, because accuracy is relative to a requirement and a tolerance. A shape is accurate for a purpose or it is not; on its own the word says nothing.",
      ],
      items: [
        "Bare 'approved' without purpose or revision",
        "'Validated' borrowed from a formal standard",
        "'Verified' used loosely for human checking",
        "'Final' applied to a state that can change",
      ],
    },
    {
      heading: "Where the vocabulary is applied",
      body: "The routes below lead to the articles that put these five terms to work, and to the evidence position that bounds them.",
      paragraphs: [
        "Geometry and analysis both rely on the chain from requirement to evidence, and reading them after this article shows the vocabulary doing real work rather than sitting in a list. The engineering map explains how the family is ordered.",
        "The claim-status article states the vocabulary the site itself uses when describing how far a claim has been established, which is a separate but related discipline. Reading the two together shows how a product vocabulary and a publication vocabulary can share a commitment to stating limits.",
      ],
      links: [
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Analysis", "/docs/engineering/fea/"],
        ["ZylForge Engineering", "/docs/engineering/"],
        ["Claim status", "/evidence/"],
      ],
    },
    {
      heading: "Where the vocabulary is likely to be stretched",
      body: "A vocabulary is most useful at the points where it is likely to be stretched, and this one has three that recur.",
      paragraphs: [
        "The first is the boundary between a model and its record. A team that treats a saved file as its own record will lose the reasoning, because the file preserves the answer and not the justification for it.",
        "The second is the boundary between a review state and an approval. A team that lets an indicator stand in for a decision will approve things nobody decided, and the gap only appears when a later reader asks who accepted what.",
        "The third is the boundary between evidence and output. A team that treats a passing build as evidence of correctness has confused an artefact with a justification, which is the confusion the vocabulary exists to prevent.",
      ],
      items: [
        "Model versus record",
        "Review state versus approval",
        "Evidence versus output",
      ],
    },
    {
      heading: "Teaching the vocabulary inside a team",
      body: "A shared vocabulary is only shared if it is taught, and the terms here repay a short introduction rather than an assumption that everyone means the same thing.",
      paragraphs: [
        "A team can introduce the terms by applying them to one real decision: state the requirement, name the model that answers it, mark the revision, record who accepted it and note what evidence supported it. One worked example does more than a glossary.",
        "The introduction should include the exclusions, because the words the vocabulary avoids are the ones a team is most likely to use loosely. Explaining why final and validated are avoided prevents their casual return.",
        "The test of a shared vocabulary is whether two people can disagree productively using it. If a disagreement about a design can be restated as a disagreement about a requirement or a revision, the vocabulary is doing its job.",
      ],
      items: [
        "Apply the terms to one real decision",
        "Explain the words the vocabulary avoids",
        "The test is productive disagreement",
      ],
    },
    {
      heading: "Applying the terms to a live decision",
      body: "The vocabulary proves itself when it is applied to a decision in progress, and a short exercise makes that concrete.",
      paragraphs: [
        "Take a decision your team is about to make and write the requirement in one sentence. If the sentence is hard to write, that difficulty is the finding: the decision is not yet well enough defined to review.",
        "Name the model or artefact that answers the requirement, mark its revision and record who will accept it and for what purpose. If no one can be named, the decision has no owner, which is a more serious gap than a missing dimension.",
        "Finally, state what evidence would make the conclusion checkable and what record would preserve it. The exercise takes minutes and usually surfaces one term the team was using loosely.",
      ],
      items: [
        "Write the requirement in one sentence",
        "Name the model and mark its revision",
        "Name who accepts it, and for what purpose",
        "State the evidence and the record",
      ],
      links: [
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["ZylForge Engineering", "/docs/engineering/"],
        ["Claim status", "/evidence/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],

  "/docs/engineering/geometry/": [
    {
      heading: "Geometry as a topic rather than a toolbar",
      body: "Geometry is treated here as a topic — what a shape has to answer for — rather than as a list of operations a user can perform.",
      paragraphs: [
        "A toolbar is a release-specific artefact: it contains the operations a particular build supports. A topic is durable: it describes the questions any geometric model has to answer, regardless of which tool answers them.",
        "Framing geometry as a topic also puts the hard parts in the right place. The difficulty in geometric work is rarely in creating a shape; it is in knowing when a shape is well-defined, when it is ambiguous and when it is degenerate. Those are questions about the shape rather than about the tool.",
        "This article works through inputs and outputs, precision and tolerance, degenerate cases, and why a failure example teaches more than a success example. It does not list operations, because no operation list can be published before a release.",
      ],
      items: [
        "A topic, not a toolbar",
        "Durable questions rather than release-specific operations",
        "The hard parts located in the shape, not the tool",
      ],
    },
    {
      heading: "Inputs and outputs: what enters a geometric operation",
      body: "A geometric operation takes a stated input and produces a stated output, and the operation is only reviewable when both are named.",
      paragraphs: [
        "The input is not only geometry. It includes units, a coordinate frame, the tolerance the operation is expected to hold and the intent the operation is meant to serve. An operation that produces a shape without those inputs has produced a shape that cannot be checked against anything.",
        "The output is not only geometry either. It includes the resulting topology, any diagnostic the operation produced and the conditions under which the result is considered valid. A result that cannot state its validity conditions cannot be reviewed.",
        "Naming inputs and outputs is what turns a modelling session into a reviewable artefact. Two people who agree on the input and the validity conditions can disagree about the result and still have a productive conversation; two people who have neither can only compare pictures.",
      ],
      items: [
        "Geometry, units and coordinate frame",
        "The tolerance the operation should hold",
        "The intent the operation serves",
        "Resulting topology and validity conditions",
      ],
    },
    {
      heading: "Precision and tolerance as separate ideas",
      body: "Precision and tolerance are often used as synonyms, and separating them is a prerequisite for talking about geometric correctness.",
      paragraphs: [
        "Precision describes how finely a value is represented: the number of digits, the resolution of the underlying arithmetic. Tolerance describes how much variation a design permits while still being acceptable. A high-precision model can carry a loose tolerance, and a coarse model can carry a tight one.",
        "The confusion matters because the two fail differently. A precision problem is a numerical artefact: two values that should be equal are not, and a comparison that should succeed does not. A tolerance problem is a design decision: a feature is within specification or it is not.",
        "Keeping them apart lets a reader ask the right question of a result. Is this shape wrong because the design permits no more variation than that, or because the arithmetic could not represent the intended equality? The two demand different responses.",
      ],
      items: [
        "Precision: how finely a value is represented",
        "Tolerance: how much variation the design permits",
        "A precision failure is numerical",
        "A tolerance failure is a design decision",
      ],
    },
    {
      heading: "Degenerate cases and why they are the hard part",
      body: "Degenerate cases are inputs at the boundary of an operation's validity, and they are where geometric work is actually difficult.",
      paragraphs: [
        "A degenerate case is not a bug. It is a legitimate input that sits on a boundary: two surfaces that touch at a single point, an edge of zero length, a fillet whose radius equals the feature it rounds. The operation's behaviour at that boundary is a property of the operation, not an accident.",
        "These cases are hard because they are rare, so they are rarely tested, and because they are often the ones that matter. A joint that touches tangentially is exactly the kind of feature a real part contains, and exactly the kind of input that a naive operation handles inconsistently.",
        "The documentation's position is that a geometric guide has to state its behaviour at boundaries before it can be trusted elsewhere. A guide that describes only the comfortable middle of its input space has described the easy half of the problem.",
      ],
      items: [
        "Legitimate inputs at a validity boundary",
        "Rare, therefore rarely tested",
        "Often the features that matter most",
        "Behaviour at the boundary is a property, not an accident",
      ],
    },
    {
      heading: "Why a failure example teaches more than a success",
      body: "A success example shows that an operation can work. A failure example shows where it stops, which is the information a reviewer actually needs.",
      paragraphs: [
        "A success case is reassuring and uninformative. It confirms that a well-formed input produces a well-formed output, which is the least surprising thing an operation can do. It tells a reader nothing about the inputs that will cause trouble.",
        "A failure case does the opposite. It names an input, describes what happened, and states whether the outcome is a limitation, a defect or an acceptable refusal. That is the information that lets a reader judge whether their own case is safe.",
        "This is why the documentation's examples are labelled illustrative. An illustrative failure describes a class of input and the kind of outcome it produces; it does not report a result from a running build, because no build has been approved for publication.",
      ],
      items: [
        "A success case is the least surprising outcome",
        "A failure case names an input and an outcome",
        "Illustrative examples describe classes, not results",
      ],
    },
    {
      heading: "What a geometry guide would have to state",
      body: "A published geometry guide would have to state a specific set of things before a reader could rely on it, and none of them can be published yet.",
      paragraphs: [
        "It would name the release and platform it describes. It would list the operations that exist, with the version each was verified against. It would state the tolerance each operation holds and the boundary conditions under which it refuses rather than produces a result.",
        "It would describe failure behaviour in the same detail as success behaviour, because a guide that documents only the happy path is a guide that fails its reader at the first difficulty. It would also state which checks exist and, equally, which do not.",
        "The list is stated here as a standard rather than as a plan. It says what would have to be true of a guide for it to be worth publishing, not when such a guide will exist.",
      ],
      items: [
        "The release and platform described",
        "Operations listed against a verified version",
        "Tolerance and boundary behaviour stated",
        "Failure behaviour documented as fully as success",
        "Which checks exist, and which do not",
      ],
    },
    {
      heading: "The kernel boundary, described without a claim",
      body: "The repository contains an integration with an established geometry kernel, and describing that fact without overreading it is a discipline in itself.",
      paragraphs: [
        "The existence of integration source is a statement about source. It is not a statement about which operations have been exercised, which have been verified, or how they behave under load or at boundaries. Source and behaviour are different kinds of claim, and the documentation keeps them apart.",
        "This is the same distinction the evidence pages make between a test file and a passing test. Code that calls a kernel shows that a call is intended; it does not show that the call produces a correct result for any particular input.",
        "Stating the boundary plainly is what prevents a reader from inferring a capability from a dependency. The kernel is a component; whether the product uses it correctly is a question that a released build and its evidence would have to answer.",
      ],
      items: [
        "Integration source is a claim about source",
        "Not a claim about exercised operations",
        "Not a claim about verified behaviour",
      ],
    },
    {
      heading: "Reading a shape critically before trusting it",
      body: "A reader can apply the topic to their own work even without a released build, by asking a fixed set of questions of any model.",
      paragraphs: [
        "Ask what requirement the shape answers. Ask what it does not cover. Ask which tolerance the design depends on and whether the model represents that tolerance honestly. Ask what happens at the boundaries: the tangent contacts, the zero-length edges, the features that meet at a point.",
        "Ask what would have to change for the shape to be wrong, and whether the model would reveal that change or hide it. A model that cannot show a failure is a model that cannot be reviewed.",
        "These questions are useful regardless of the tool in front of the reader, because they are questions about the shape and the requirement rather than about the software. That is the value of framing geometry as a topic.",
      ],
      items: [
        "What requirement does this shape answer?",
        "What does it not cover?",
        "Which tolerance does the design depend on?",
        "What happens at the boundaries?",
        "Would the model reveal a failure?",
      ],
    },
    {
      heading: "Where geometry leads next",
      body: "The routes below lead from geometry to the two topics it feeds and to the evidence position that governs how it is described.",
      paragraphs: [
        "Analysis takes a shape and tests it against loads and constraints, so it is the natural next read for a structural question. Preparation takes a shape and turns it into machine instructions, which is the next read for a manufacturing question.",
        "The concepts article is worth revisiting alongside geometry, because the chain from requirement to evidence is what makes a geometric result reviewable rather than merely visible.",
      ],
      links: [
        ["Analysis", "/docs/engineering/fea/"],
        ["Manufacturing preparation", "/docs/engineering/cam/"],
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Claim status", "/evidence/"],
      ],
    },
    {
      heading: "Units, coordinate frames and the silent error",
      body: "Units and coordinate frames are the two sources of silent geometric error, because both can be wrong without producing anything that looks wrong.",
      paragraphs: [
        "A unit error does not distort a shape; it scales it. A part modelled in millimetres and interpreted as inches is geometrically valid and physically enormous, and nothing about the model reveals the mistake until it meets the real world.",
        "A coordinate frame error is subtler. A shape can be correct in its own frame and placed wrongly in another, so the part is right and the assembly is wrong. The error lives at the boundary between two frames rather than inside either.",
        "Both errors share a property: they are invisible to inspection and visible only to measurement. That is why the topic treats the frame and the units as part of the input to an operation rather than as a setting around it.",
      ],
      items: [
        "A unit error scales rather than distorts",
        "A frame error is right in one place and wrong in another",
        "Both are invisible to inspection",
      ],
    },
    {
      heading: "What a shape review looks for first",
      body: "A shape review starts with the questions a picture cannot answer, because a shape that looks right can still be unreviewable.",
      paragraphs: [
        "It starts with the requirement: what this shape is for, and whether the model shows that purpose or merely resembles it. It then asks what the shape does not cover, because an unstated gap is the most common way a model misleads.",
        "It asks which dimensions are driving and which are consequences, because a reviewer who cannot tell them apart cannot judge a tolerance. It asks what happens at the boundaries, where a shape meets another or meets itself.",
        "Only after those does it look at the shape as a picture. Starting with the picture is what produces reviews that confirm a model looks finished without establishing that it is.",
      ],
      items: [
        "What is the shape for?",
        "What does it not cover?",
        "Which dimensions drive, and which follow?",
        "What happens at the boundaries?",
      ],
    },
    {
      heading: "Where a geometric decision becomes a manufacturing one",
      body: "Geometry stops being a modelling question and becomes a manufacturing question at a specific point: when a tolerance has to be held by a real process.",
      paragraphs: [
        "A shape can be defined without asking how it will be made. That separation is useful while the design is fluid, and it stops being useful once a dimension has to be achievable.",
        "At that point the geometric decision meets the process: the tolerance the design needs is either within what the process can hold or it is not, and the answer changes the shape rather than only the drawing.",
        "The family keeps geometry and preparation as separate articles because they answer different questions, but the handover between them is where a design is either makeable or is not. Reading them together is more useful than reading either alone.",
      ],
      items: [
        "A shape can be defined before a process is chosen",
        "A tolerance meets the process at the handover",
        "The answer can change the shape, not only the drawing",
      ],
      links: [
        ["Manufacturing preparation", "/docs/engineering/cam/"],
        ["Analysis", "/docs/engineering/fea/"],
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Claim status", "/evidence/"],
      ],
    },
  ],

  "/docs/engineering/fea/": [
    {
      heading: "Analysis as a chain of assumptions",
      body: "An analysis result is not a single number. It is the end of a chain of assumptions, and the result is only as trustworthy as the weakest link.",
      paragraphs: [
        "The chain runs from geometry simplification, through the material model, the mesh, the loads and the constraints, to the interpretation of the output. Each link is a decision, and each decision is a place where the answer can drift from the physical reality it is meant to represent.",
        "The documentation treats analysis as a chain because the common failure is not a wrong solver but a forgotten assumption. A result that is presented without its chain is a result that cannot be checked, however precise the arithmetic behind it.",
        "This article works through the links in order. It does not report accuracy, benchmarks or validation figures, because none has been produced for publication, and a figure without a method is not evidence.",
      ],
      items: [
        "Geometry simplification",
        "Material model",
        "Mesh and discretisation",
        "Loads and constraints",
        "Interpretation of the output",
      ],
    },
    {
      heading: "Model setup: simplification is a decision",
      body: "Every analysis begins by simplifying the real part into something a solver can represent, and that simplification is a decision rather than a preliminary.",
      paragraphs: [
        "Fillets are removed, small holes are ignored, a weld is treated as continuous, a bolted joint becomes a tie. Each simplification is justified by the assumption that the feature does not affect the quantity being asked about, and that assumption is testable only against the requirement.",
        "The documentation's position is that a simplification should be recorded alongside the result. A reader who does not know that a fillet was removed cannot judge whether a stress concentration was missed, and a result without that context is decoration.",
        "Simplification is also where the requirement re-enters the analysis. A part modelled for stiffness and the same part modelled for fatigue are simplified differently, because they answer different questions.",
      ],
      items: [
        "Features removed or idealised",
        "The assumption that justifies each removal",
        "The requirement the model was built to answer",
      ],
    },
    {
      heading: "Mesh: discretisation is an approximation",
      body: "A mesh replaces a continuous shape with a finite set of elements, and the difference between them is an approximation that has to be understood rather than eliminated.",
      paragraphs: [
        "A finer mesh usually produces a different answer, and the difference is the discretisation error. The error is largest where the solution changes quickly: at a notch, a contact, a support. A mesh that is uniform everywhere is a mesh that is too fine somewhere and too coarse somewhere else.",
        "The documentation treats mesh quality as a reportable property rather than a private setting. A reader needs to know how the mesh was refined, where, and whether the result changed when it was refined further.",
        "No mesh size, element count or solver setting is published on this site, because those are properties of a specific build and a specific model. What can be published is the principle that the mesh is part of the claim.",
      ],
      items: [
        "A finite representation of a continuous shape",
        "Discretisation error, largest where the solution changes fast",
        "Mesh quality as a reportable property",
      ],
    },
    {
      heading: "Loads and constraints: the boundary of the problem",
      body: "Loads and constraints define the problem the analysis solves, and getting them wrong produces a confident answer to a question nobody asked.",
      paragraphs: [
        "A load is not only a force. It is a force applied over a region, in a direction, varying in time or not. A constraint is not only a fixed point. It is a statement about how the part is held, and an over-constrained model is as wrong as an under-constrained one.",
        "These are the assumptions most often left implicit, because they seem obvious to the person who wrote them. They are obvious to nobody else. A support modelled as fully fixed and a support modelled as free to rotate produce different stress fields, and only the record of the assumption distinguishes them.",
        "The documentation's position is that loads and constraints belong in the result record, not in the analyst's memory, because a later reviewer cannot reconstruct them from the geometry alone.",
      ],
      items: [
        "Magnitude, region and direction of each load",
        "How the part is held, stated explicitly",
        "Over-constraint treated as an error",
      ],
    },
    {
      heading: "Convergence: evidence the result is not an artefact",
      body: "A mesh refinement study is the minimum evidence that a result reflects the physics rather than the discretisation, and it is a step rather than a formality.",
      paragraphs: [
        "Convergence means that refining the mesh changes the answer by less than some stated amount. Without it, a result may be an artefact of a particular mesh, and a reader has no way to tell an artefact from a finding.",
        "The documentation treats convergence as part of the result rather than as a preliminary check. The record should show the refinement steps and the change in the quantity of interest, so a reader can see how the answer settled.",
        "Convergence is also not the same as correctness. A study can converge on a wrong answer if the setup is wrong, which is why convergence is one link in the chain and not the whole of it.",
      ],
      items: [
        "Refining the mesh and watching the answer settle",
        "Recording the steps, not just the final value",
        "Convergence is not correctness",
      ],
    },
    {
      heading: "A converged result is not a correct one",
      body: "The most important distinction in analysis is between a result that has converged and a result that is right, and the two are independent.",
      paragraphs: [
        "Convergence says the numerical solution is stable under refinement. Correctness says the problem was posed correctly: the right material, the right loads, the right constraints, the right simplifications. A beautifully converged solution to the wrong problem is still wrong, and it is more dangerous because it looks trustworthy.",
        "This is why the documentation separates the numerical evidence from the physical assumptions. The first is a property of the computation; the second is a judgement about the world, and only a person can make it.",
        "The practical consequence is that an analysis result should be reviewed against its assumptions before it is reviewed for its numbers. Checking the arithmetic of a mis-posed problem is wasted effort.",
      ],
      items: [
        "Convergence: stable under refinement",
        "Correctness: posed against the right assumptions",
        "Review the assumptions before the numbers",
      ],
    },
    {
      heading: "Interpreting a plot without overreading it",
      body: "A coloured contour plot is a visualisation of a result, and it invites conclusions the result may not support.",
      paragraphs: [
        "A plot shows a field over a geometry. It does not show the assumptions behind the field, the mesh that produced it or the tolerance within which it is meaningful. Reading a peak value off a plot and treating it as the stress at that point is a common and avoidable error.",
        "Interpreting a result means asking what quantity the plot represents, where that quantity is meaningful, and how the visual scale exaggerates or hides differences. A contour that changes colour across a region may represent a change far below the tolerance that matters.",
        "The documentation's position is that a plot is a communication aid and not the result. The result is the quantity of interest, its uncertainty and the assumptions it rests on, and those are stated in text rather than colour.",
      ],
      items: [
        "What quantity the plot represents",
        "Where the quantity is meaningful",
        "How the visual scale may exaggerate",
        "The result is the quantity, not the picture",
      ],
    },
    {
      heading: "Why no benchmark figure appears here",
      body: "No accuracy figure, benchmark result or validation study is published on this site, and the reason is that such a figure is only meaningful with a method attached.",
      paragraphs: [
        "A benchmark is a comparison between a computed result and a reference result for a stated problem. Without the problem, the reference, the mesh and the version, a percentage is not a claim that can be checked. Publishing one without that context would be a number dressed as evidence.",
        "The site's evidence discipline applies here as everywhere: where a figure cannot be supported for the case in front of the reader, the figure is withheld rather than averaged into something that looks reassuring.",
        "This is also why the analysis article describes method rather than performance. Method is durable and can be explained now; performance is a property of a build that does not yet exist.",
      ],
      items: [
        "A benchmark needs a problem, a reference and a version",
        "A percentage without context is not evidence",
        "Method can be explained now; performance cannot",
      ],
    },
    {
      heading: "Where an analysis question goes next",
      body: "The routes below connect analysis to the geometry it depends on, the materials that feed its assumptions and the evidence position that bounds it.",
      paragraphs: [
        "Geometry is the natural prerequisite, because the analysis model is a simplification of a shape. Materials matter because the material model is one of the assumptions in the chain, and a property without a source is not usable evidence.",
        "The limitations page states what no part of the site claims about analysis, and it is worth reading before relying on anything here. No solver accuracy, benchmark or validation figure is published anywhere on this site.",
      ],
      links: [
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Materials and properties", "/docs/engineering/concepts/"],
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
    {
      heading: "Sensitivity: which assumption moves the answer",
      body: "Not every assumption in an analysis matters equally, and finding the ones that do is more useful than refining the ones that do not.",
      paragraphs: [
        "Sensitivity is the question of how much the answer changes when an assumption changes. If halving the mesh size moves the result by a fraction of a percent but changing a constraint moves it by half, then the constraint is where the uncertainty lives and the mesh is not.",
        "Running a sensitivity check is cheap relative to trusting the wrong assumption. It converts a list of assumptions into a ranking, and a ranking tells a reviewer where to spend attention and where to accept the result.",
        "The documentation treats sensitivity as part of the analysis record rather than as an optional study, because a result without a sense of which assumption drives it is a result whose uncertainty is unknown.",
      ],
      items: [
        "How much does the answer move when an assumption changes?",
        "Rank the assumptions by influence",
        "Spend attention where the uncertainty is",
      ],
    },
    {
      heading: "What an analysis record should preserve",
      body: "An analysis record should preserve the chain, not only the endpoint, because the endpoint alone cannot be reviewed or reused.",
      paragraphs: [
        "It should preserve the geometry as simplified, the material model, the mesh and its refinement, the loads and constraints, and the quantity of interest with its convergence behaviour. Those are the facts a later reader needs to judge whether the result applies to their case.",
        "It should also preserve what was not modelled: the features removed, the effects ignored, the load cases not considered. An unmodelled effect is a limitation, and a record that omits it overstates its own coverage.",
        "The record is what allows an analysis to be reused rather than repeated. A well-kept record lets a later engineer decide whether the earlier result still applies, which is faster and safer than starting again.",
      ],
      items: [
        "Simplified geometry and material model",
        "Mesh, refinement and convergence",
        "Loads, constraints and quantity of interest",
        "What was not modelled",
      ],
    },
    {
      heading: "Deciding whether an analysis is needed at all",
      body: "An analysis is a cost, and the first question is not how to run one but whether the decision in front of you needs one.",
      paragraphs: [
        "An analysis is worth running when the answer is not obvious, when the consequence of being wrong is significant, or when a standard requires evidence. It is not worth running when a hand calculation or an existing precedent settles the question.",
        "Running an analysis on a question that is already answered adds work and produces a result nobody needs, while creating an appearance of rigour that does not change the decision.",
        "The family describes analysis as a chain of assumptions rather than a service to invoke, because the decision to analyse is the first assumption in the chain. Getting that one wrong makes everything after it wasted effort.",
        "The same reasoning applies to the choice of analysis type. A linear study of a problem whose behaviour is not linear produces a confident answer to a different question, and the documentation treats that choice as part of the setup rather than as a detail before it.",
      ],
      items: [
        "The answer is not obvious",
        "Being wrong has significant consequences",
        "A standard requires evidence",
        "No precedent already settles it",
      ],
      links: [
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Materials and properties", "/docs/engineering/concepts/"],
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],

  "/docs/engineering/cam/": [
    {
      heading: "Manufacturing preparation as translation",
      body: "Manufacturing preparation is the translation of a model into instructions a machine can execute, and the translation is where geometry meets physical reality.",
      paragraphs: [
        "The translation has stages: choosing stock and setup, defining a toolpath, translating that toolpath into a controller's dialect, checking the result, and reviewing it against the machine that will run it. Each stage can introduce an error that the geometry never contained.",
        "The documentation treats preparation as translation rather than as an extension of modelling, because the constraints change. A model is answerable only to the requirement; a machine program is answerable to the requirement, the machine, the tooling and the operator.",
        "This article works through the stages in order and ends at the safety boundary, which is the point where preparation stops and human responsibility begins. It does not list strategies, post-processors or verified controller output, because none is published.",
      ],
      items: [
        "Stock and setup",
        "Toolpath",
        "Post-processing",
        "Simulation",
        "Machine review",
      ],
    },
    {
      heading: "Stock and setup: the physical starting point",
      body: "A machine program begins with a piece of stock and a way of holding it, and both are decisions that the model does not make.",
      paragraphs: [
        "Stock size determines what can be cut from one piece and what has to be joined or nested. Setup determines which faces are accessible, how many times the part must be moved and how much accuracy is lost at each move. Neither is visible in the geometry.",
        "The documentation's position is that stock and setup belong in the preparation record, because a program that assumes a setup the shop cannot provide is unusable even when it is geometrically correct.",
        "Recording the setup also makes the program reviewable. A reviewer can ask whether the intended setup is achievable on the intended machine, which is a question the toolpath alone cannot answer.",
      ],
      items: [
        "Stock size and material form",
        "How the part is held for each operation",
        "How many setups, and the accuracy each costs",
      ],
    },
    {
      heading: "Toolpath: intent expressed in the model frame",
      body: "A toolpath is a description of how a tool should move, expressed relative to the model rather than to any particular machine.",
      paragraphs: [
        "It carries intent: which material to remove, in what order, with what approach and retract. That intent is meaningful independently of the controller that will eventually execute it, which is why the documentation separates the toolpath from the machine code.",
        "The separation matters because most shop-floor surprises originate at the boundary between the two. A toolpath that is correct in the model frame can become wrong when translated into a dialect that interprets an arc, a feed or a coordinate differently.",
        "The documentation treats the toolpath as the reviewable object and the machine code as its translation, so that a reviewer can check the intent before checking the dialect.",
      ],
      items: [
        "Material to be removed, in order",
        "Approach and retract behaviour",
        "The toolpath as the reviewable object",
      ],
    },
    {
      heading: "Post-processing: translating to a controller dialect",
      body: "Post-processing converts a toolpath into the specific dialect a controller understands, and the dialect is a property of the machine rather than of the model.",
      paragraphs: [
        "Controllers differ in how they express arcs, how they handle tool changes, what they assume about units and how they react to a command they do not recognise. A post-processor encodes those differences, which is why the same toolpath can produce different programs for different machines.",
        "The documentation's position is that a post-processor is a translation with its own failure modes, not a formatting step. A translation error can produce a program that is syntactically valid and physically wrong, which is the most dangerous kind.",
        "No post-processor, controller list or verified output is published on this site, because a verified output is a claim about a specific machine and a specific build, and neither exists for publication.",
      ],
      items: [
        "Dialect differences between controllers",
        "A post-processor as a translation, not a format",
        "Translation errors can be valid and wrong",
      ],
    },
    {
      heading: "Simulation and what it can catch",
      body: "Simulation exists to catch mistakes before material is removed, and stating what it cannot catch is as important as stating what it can.",
      paragraphs: [
        "A simulation can reveal a collision between tool and stock, a rapid move through material, a gouge that cuts below the intended surface. Those are geometric and kinematic checks, and they are valuable precisely because the alternative is discovering them on the machine.",
        "A simulation cannot reveal that the setup is impossible, that the tool does not exist, that the material will move when it is cut or that the operator cannot reach the part. Those are physical and human conditions that a kinematic check does not model.",
        "The documentation's position is that simulation is a filter and not an approval. Passing a simulation means some classes of error have been excluded; it does not mean the program is safe to run.",
      ],
      items: [
        "Collision, rapid-through-material and gouge checks",
        "Not a check on setup feasibility",
        "Not a check on tooling availability",
        "Not a check on material behaviour",
      ],
    },
    {
      heading: "Machine review and the safety boundary",
      body: "Machine review is the human step between a prepared program and a running machine, and it is a safety boundary rather than a formality.",
      paragraphs: [
        "The reviewer checks the program against the machine, the tooling and the setup, and decides whether it is safe to run. That decision cannot be delegated to the preparation software, because it depends on knowledge the software does not hold: the condition of the machine, the experience of the operator and the consequences of a mistake.",
        "This is the boundary the documentation draws explicitly. Preparation can produce a program; it cannot authorise its execution. Authorising execution is a human responsibility that attaches to the person who runs the machine.",
        "Stating the boundary is not a hedge. It is a description of how manufacturing actually works, and a preparation guide that blurred it would be describing a process that does not exist.",
      ],
      items: [
        "Check the program against the machine and tooling",
        "Decide whether it is safe to run",
        "Authorisation is human and cannot be delegated",
      ],
    },
    {
      heading: "Where responsibility for a program sits",
      body: "Responsibility for a machine program is distributed across the people who prepare, review and run it, and the documentation names each role rather than merging them.",
      paragraphs: [
        "The preparer is responsible for the program matching the intended geometry and setup. The reviewer is responsible for the judgement that it is safe on this machine. The operator is responsible for the conditions under which it is run and for stopping it when something is wrong.",
        "Merging these roles is common in small shops, where one person does all three. That is a practical reality, but it does not remove the distinctions; it means the same person holds all three accountabilities, and the documentation keeps them visible so the person knows which hat they are wearing.",
        "The preparation software holds none of these responsibilities. It is a tool in the hands of the people who do, and describing it as anything more would misplace the accountability.",
      ],
      items: [
        "Preparer: geometry and setup match intent",
        "Reviewer: safe on this machine",
        "Operator: conditions and stopping",
      ],
    },
    {
      heading: "What a preparation guide would have to contain",
      body: "A published preparation guide would have to state a specific set of things, and the list is a standard rather than a plan.",
      paragraphs: [
        "It would name the release and platform. It would list the strategies and post-processors that exist, each against a verified version. It would state the checks performed and, equally, the checks not performed, because a reader needs to know the shape of the safety net.",
        "It would describe failure behaviour: what happens when a toolpath cannot be generated, when a post-processor encounters an unsupported command, when a simulation cannot complete. Those are the moments when a guide is most needed and most often silent.",
        "It would also state the boundary at which responsibility transfers from the software to the person, in the same terms this article uses. That statement is what keeps a guide from implying an approval it cannot give.",
      ],
      items: [
        "The release and platform described",
        "Strategies and post-processors against a version",
        "Checks performed, and checks not performed",
        "Failure behaviour described explicitly",
        "The point where responsibility transfers",
      ],
    },
    {
      heading: "From preparation back to the workshop",
      body: "The routes below connect preparation to the geometry it consumes, the drawings that carry intent and the service that prepares work for a shop.",
      paragraphs: [
        "Geometry is the input to preparation, so it is the natural prerequisite. The service family is the other end of the same path: a Job Pack prepares work for a fabricator, which is the human equivalent of the translation this article describes.",
        "The evidence position governs how all of this is described, and it is worth reading to understand why no strategy list or verified output appears anywhere on this site.",
      ],
      links: [
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Job Pack deliverables", "/docs/services/deliverables/"],
        ["Fabrication Job Packs", "/services/fabrication-job-pack/"],
        ["Claim status", "/evidence/"],
      ],
    },
    {
      heading: "The gap between a correct program and a safe one",
      body: "A program can be geometrically correct and physically unsafe, and the gap between the two is where the human review sits.",
      paragraphs: [
        "Correctness is a property of the program against the model: the toolpath removes the right material and leaves the right shape. Safety is a property of the program against the machine and the shop: the workholding holds, the tool can reach, the rapid moves clear the fixtures.",
        "The gap exists because correctness is checkable from the model and safety is not. A simulation can confirm the geometry; it cannot confirm that the vise is tight or that the operator will hear a problem developing.",
        "The documentation keeps the two apart so that a program is never described as safe on the strength of being correct. The two claims need different evidence, and only one of them can come from software.",
      ],
      items: [
        "Correct against the model",
        "Safe against the machine and the shop",
        "Only one of the two can come from software",
      ],
    },
    {
      heading: "What preparation cannot decide for the shop",
      body: "Preparation can decide a great deal about a program, and it cannot decide the things that belong to the shop that will run it.",
      paragraphs: [
        "It cannot decide which machine is free, which operator is available, whether the tool in the program is actually in the crib, or whether the material behaves as the model assumes. Those are conditions of the moment rather than properties of the part.",
        "It cannot decide whether a job is worth running. A program can be efficient and still be the wrong use of a machine on a given day, and that judgement belongs to the shop rather than to the preparation.",
        "Stating what preparation cannot decide is what keeps it in its place. A tool that appeared to decide those things would be making claims about a shop it cannot see.",
      ],
      items: [
        "Machine availability",
        "Operator availability and tooling",
        "Material behaviour in the moment",
        "Whether the job is worth running today",
      ],
    },
    {
      heading: "Reviewing a prepared program before it runs",
      body: "A prepared program should be reviewed before it runs, and the review is a sequence of checks rather than a single judgement.",
      paragraphs: [
        "Check the program against the part: does the toolpath produce the intended shape, at the intended tolerances, from the intended stock. Check it against the machine: can the tool reach, will the rapid moves clear, is the workholding adequate.",
        "Check it against the shop: is the tooling available, is the setup achievable, is the operator able to see and stop a problem. Those are conditions the preparation cannot know and the review must supply.",
        "Only then is the program authorised to run. Authorising execution is a human responsibility, and the review is where it is exercised rather than a formality that follows the preparation.",
        "The review is also where a program can be sent back. A check that cannot fail the program is not a check, and a review that always passes is a review that is not being performed. Recording what was checked and what was found is what makes the review a step rather than a gesture.",
        "A review that is not recorded is difficult to distinguish from one that did not happen, and the difference matters when a program is later questioned. The record belongs to the process rather than to the paperwork that follows it.",
      ],
      items: [
        "Against the part: shape, tolerances, stock",
        "Against the machine: reach, rapids, workholding",
        "Against the shop: tooling, setup, the operator",
      ],
      links: [
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Job Pack deliverables", "/docs/services/deliverables/"],
        ["Fabrication Job Packs", "/services/fabrication-job-pack/"],
        ["Claim status", "/evidence/"],
      ],
    },
  ],

  "/docs/zylcode/": [
    {
      heading: "A map of the ZylCode documentation",
      body: "This article is the index for ZylCode: it states what the product direction is, why verification evidence is the point, and how to read documentation for something that is planned rather than released.",
      paragraphs: [
        "ZylCode is a separate software-engineering direction, not a feature of ZylForge Engineering. It shares a house style with the rest of the site but not a release schedule, and the documentation keeps the two product lines distinct so a reader does not infer a capability in one from a statement about the other.",
        "The family is small by design. It covers the product direction, project boundaries, and memory and evidence. Topics that would describe how to use a build are reserved rather than written, because there is no approved build to describe.",
        "The map exists so a reader can tell the difference between a concept article, which is durable, and a reserved topic, which is empty for a stated reason. Both are honest; only one contains content.",
      ],
      items: [
        "A separate direction, not a feature",
        "A small family, deliberately",
        "Concept articles distinguished from reserved topics",
      ],
    },
    {
      heading: "What the ZylCode direction is",
      body: "ZylCode addresses software engineering: understanding a codebase, changing it, and retaining evidence that the change was verified.",
      paragraphs: [
        "The direction starts from the observation that editing code without an explicit model of what it does is how regressions are introduced. Understanding precedes editing, and the understanding has to be built rather than assumed from familiarity with a file.",
        "It extends that observation to autonomy. Work that cannot be explained after the fact cannot be reviewed, so the direction treats the record of what was done and what was verified as part of the work product rather than as an audit afterthought.",
        "This article describes the direction rather than a product. It does not claim that any capability exists, and it does not describe a workflow a reader could follow, because the software is planned rather than released.",
      ],
      items: [
        "Understanding a codebase before changing it",
        "Retaining verification evidence as part of the work",
        "A direction, not a released capability",
      ],
    },
    {
      heading: "Why verification evidence is the point",
      body: "The distinguishing idea in ZylCode is that a workflow should retain evidence of verification, not merely produce a change.",
      paragraphs: [
        "A change that has been made is not the same as a change that has been checked. The difference is the evidence: what was run, against which revision, and what the result was. Without it, a later reader has only the code and a claim, and a claim about code is exactly what a reviewer cannot check.",
        "This is the same discipline the evidence pages apply to the whole site, translated into software. Source exists, a test passes, a behaviour was observed — those are different statements, and moving between them requires different evidence each time.",
        "Treating evidence as the point also changes what the product is for. It is not merely a faster way to edit; it is a way to make a change reviewable after the fact, which is a different and harder objective.",
      ],
      items: [
        "A change is not a verified change",
        "Evidence names a revision and a result",
        "A reviewable change is a different objective",
      ],
    },
    {
      heading: "How ZylCode differs from ZylForge Engineering",
      body: "The two directions share a house style and a commitment to evidence, and they address different domains with different failure modes.",
      paragraphs: [
        "ZylForge Engineering concerns physical parts: geometry, analysis, preparation and drawings, where the consequence of an error is a scrapped component or a failed structure. ZylCode concerns software, where the consequence is a defect, an outage or a regression.",
        "The evidence discipline is shared because the underlying problem is shared: a claim that cannot be tied to a revision and a result is not reviewable, whether the artefact is a model or a repository. The vocabulary of revision, review state and evidence transfers, even though the media differ.",
        "What does not transfer is release status. A statement about Engineering is not a statement about ZylCode, and the documentation keeps them apart so that progress in one is not read as progress in the other.",
      ],
      items: [
        "Different domains, different failure modes",
        "A shared evidence discipline",
        "Separate release status, kept distinct",
      ],
    },
    {
      heading: "The evidence position for ZylCode today",
      body: "The evidence position for ZylCode is thin, and stating that plainly is the only honest way to describe it.",
      paragraphs: [
        "No release, version or download is available. The project reports failing cross-platform continuous integration; that report has not been independently verified on this site, so no release claim is made.",
        "Public-media evidence for ZylCode remains at zero. That is not a criticism of the work; it is a statement that the material a reader would need in order to verify anything has not been published.",
        "The documentation's response is to withhold the positive assertion rather than to soften it. A reader who needs something that works today should look elsewhere, and the pages say so rather than leaving the reader to discover it.",
      ],
      items: [
        "No release, version or download",
        "A reported CI failure, not independently verified here",
        "No published media evidence",
      ],
    },
    {
      heading: "What the documentation will cover when it can",
      body: "A published ZylCode documentation set would cover a specific list of topics, each against a named release.",
      paragraphs: [
        "It would include installation and prerequisites, a first project, the scope of languages and repository layouts supported, the tool and agent model, and the security and privacy boundaries. Each would name the version it describes, because an unversioned software guide is a guide to nothing in particular.",
        "It would also include failure behaviour: what happens when a build system is unsupported, when a repository is too large, when a command fails. A guide that documents only the successful path is a guide that abandons its reader at the first difficulty.",
        "The list is stated here as a standard rather than a plan. It says what would have to be true of the documentation for it to be worth publishing, not when it will exist.",
      ],
      items: [
        "Installation and prerequisites",
        "A first project, against a named version",
        "Supported languages and repository layouts",
        "Tool and agent boundaries",
        "Failure behaviour, documented explicitly",
      ],
    },
    {
      heading: "Reading a planned product honestly",
      body: "A planned product is not a product. Reading its documentation honestly means taking the direction as intent and not as a description of anything that exists.",
      paragraphs: [
        "The status vocabulary on this site is designed for exactly this. A planned topic describes intended work; it does not commit to a delivery. A reader who converts a plan into an expectation has added a promise the documentation did not make.",
        "The honest use of a planned page is to understand a direction: what problem it addresses, what it would have to solve and what evidence would be needed to trust it. That understanding is useful even if the product never ships, because the problem it addresses is real.",
        "What the honest use does not include is planning around the product. No reader should make a decision that depends on ZylCode existing, because nothing on this site establishes that it will.",
      ],
      items: [
        "Planned describes intent, not delivery",
        "Use a planned page to understand a direction",
        "Do not plan around an unreleased product",
      ],
    },
    {
      heading: "The relationship to the engineering vocabulary",
      body: "ZylCode borrows the vocabulary of revision, review state and evidence, and the borrowing is deliberate rather than coincidental.",
      paragraphs: [
        "A codebase has revisions in the same sense a model does: a named state that a claim can be tied to. It has review states: recorded human decisions that a change is acceptable for a purpose. It has evidence: what was run and what was observed.",
        "The vocabulary transfers because the underlying problem is the same. A conclusion about code that is not tied to a revision is as unreviewable as a conclusion about a model that is not tied to one.",
        "The engineering concepts article is therefore a useful companion to this family, not because the two products are the same, but because the reasoning about claims is the same. Reading them together shows one discipline applied to two media.",
      ],
      items: [
        "Revisions exist in code as in models",
        "Review states are recorded human decisions",
        "A conclusion must be tied to a revision",
      ],
    },
    {
      heading: "Where to begin in ZylCode",
      body: "The routes below lead to the project-boundary article, the memory-and-evidence article and the evidence position that governs the family.",
      paragraphs: [
        "Projects is the natural next read, because it explains why a boundary that is not declared cannot be enforced — a principle that applies to any tool that reads a codebase. Memory and evidence follows, and it explains what is retained and why an unrecorded change is not a change.",
        "The claim-status article states the site's own vocabulary for how far a claim has been established, which is worth reading alongside any planned product page.",
      ],
      links: [
        ["ZylCode — projects", "/docs/zylcode/projects/"],
        ["ZylCode — memory and evidence", "/docs/zylcode/memory-evidence/"],
        ["Claim status", "/evidence/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
    {
      heading: "What a reader should not infer from this family",
      body: "A planned direction invites inference, and the documentation names the inferences a reader should not draw.",
      paragraphs: [
        "A reader should not infer a release date, a supported platform or a feature list from anything in this family. None of those is published, and a direction does not contain them.",
        "A reader should not infer that the direction is close to completion because it is documented. Documentation exists for planned work as well as shipped work, and its presence says nothing about maturity.",
        "A reader should not infer a relationship between ZylCode and ZylForge Engineering beyond the shared house style and evidence discipline. The two are separate directions with separate statuses, and progress in one is not progress in the other.",
      ],
      items: [
        "No release date or platform",
        "No feature list",
        "Documentation does not imply maturity",
        "No inference across product lines",
      ],
    },
    {
      heading: "How the direction is reviewed for progress",
      body: "A direction that is not released still has a way to be reviewed for progress, and the documentation states what would count.",
      paragraphs: [
        "Progress would be evidenced by a passing build on stated platforms, a release candidate with its checks, and a set of documented behaviours verified against it. Each of those is a claim a reader could check, which is what makes it progress rather than activity.",
        "Activity is not progress. Code being written, issues being closed or a repository growing are signs of work, not evidence that anything is closer to being usable. The documentation keeps the two apart because the difference is easy to blur.",
        "The current position is that the evidence does not exist, and the project reports failing cross-platform continuous integration. That report is not independently verified here, and it is stated as such.",
      ],
      items: [
        "A passing build on stated platforms",
        "A release candidate with checks",
        "Behaviours verified against a candidate",
        "Activity alone is not progress",
      ],
    },
    {
      heading: "Choosing what to read in this family",
      body: "The ZylCode family is small, and the order to read it in depends on whether your question is about scope, about evidence or about the direction as a whole.",
      paragraphs: [
        "If your question is about what a tool may read, start with projects, which explains why a boundary has to be declared before it can be enforced. If your question is about what is retained and how it is tied to a revision, start with memory and evidence.",
        "If your question is about the direction itself, this article is the entry point, and the two others are the detail beneath it. Reading them in any order is fine, because they address different questions.",
        "Whatever the order, the status is the same: nothing in this family describes a released capability, and the claim-status page explains the vocabulary the site uses to say so.",
        "A reader who wants the shortest path to the honest position can read the limitations page first. It states, in one place, what no product direction on this site claims, which makes the rest of the family easier to read without overreading it.",
        "The family is short because the honest material is short. A longer set of pages would not add capability, only the appearance of it, which is the opposite of what the documentation is for.",
      ],
      items: [
        "About scope: start with projects",
        "About evidence: start with memory and evidence",
        "About the direction: start here",
      ],
      links: [
        ["ZylCode — projects", "/docs/zylcode/projects/"],
        ["ZylCode — memory and evidence", "/docs/zylcode/memory-evidence/"],
        ["Claim status", "/evidence/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],

  "/docs/zylcode/projects/": [
    {
      heading: "A project boundary has to be declared",
      body: "A project is defined by what is inside it, and a boundary that is not declared cannot be enforced because there is nothing to enforce.",
      paragraphs: [
        "Every tool that reads a codebase has to decide what counts as part of the project. If that decision is implicit, it is made by whatever the tool happens to reach, which may include generated files, vendored dependencies, build output or a nested repository that belongs to someone else.",
        "Declaring the boundary turns an implicit consequence into an explicit property. It is the difference between 'the tool read these files' and 'the project consists of these files', and only the second can be reviewed.",
        "This article explains what defines a project's scope, why file inclusion is a decision, how context is refreshed and why an undeclared boundary is a correctness problem rather than a tidiness one.",
      ],
      items: [
        "What is inside the project",
        "What is deliberately outside it",
        "Who decided, and against what rule",
      ],
    },
    {
      heading: "What defines a project's scope",
      body: "A project's scope is defined by a set of decisions about inclusion, and those decisions are made against purpose rather than against what happens to be in a directory.",
      paragraphs: [
        "Purpose comes first: what is this project for, and which files are part of that purpose. Source files are usually in scope; generated files usually are not, because they are reproducible from source and including them invites a conclusion drawn from an artefact rather than from the thing that produced it.",
        "Dependencies are a boundary case. A vendored library may be inside the directory and outside the project, because the team does not maintain it. Treating it as in scope produces conclusions about code the team does not own.",
        "The scope is therefore a statement of ownership and intent, not a directory listing. Two projects can share a directory tree and have different scopes, which is why the scope has to be declared rather than inferred from location.",
      ],
      items: [
        "Source in scope, generated files usually out",
        "Vendored dependencies as a boundary case",
        "Scope reflects ownership and intent, not location",
      ],
    },
    {
      heading: "Files, and why inclusion is a decision",
      body: "Including a file in a project's context is a decision with consequences, and treating it as automatic is how a context becomes unreliable.",
      paragraphs: [
        "A file that is included becomes part of the material a conclusion can be drawn from. If the file is stale, generated or from another team, the conclusion inherits that unreliability. The decision to include is therefore a decision about trust.",
        "Exclusion is equally consequential. A file that is excluded and should have been included produces a conclusion with a blind spot, and a blind spot is harder to detect than an error because nothing contradicts it.",
        "The documentation's position is that inclusion and exclusion should both be declared, so that a reader can see the shape of the context and judge what it could and could not have concluded.",
      ],
      items: [
        "Inclusion is a decision about trust",
        "Exclusion creates blind spots",
        "Both directions should be declared",
      ],
    },
    {
      heading: "Context refresh and the staleness problem",
      body: "A context is a snapshot of a codebase at a point in time, and a snapshot that is not refreshed becomes a source of confident mistakes.",
      paragraphs: [
        "Code changes. A conclusion drawn from a context last refreshed before a change describes a codebase that no longer exists. If the conclusion is then used without noting its age, it becomes a confident mistake.",
        "Refreshing the context re-establishes the tie between the conclusion and the code. It also invalidates conclusions that depended on the changed files, which is the part that is easy to forget: a refresh is not merely an update, it is a partial invalidation.",
        "The documentation treats refresh as a correctness operation rather than a maintenance one, because the alternative is reasoning about a codebase that has moved on.",
      ],
      items: [
        "A context is a snapshot at a point in time",
        "Stale context produces confident mistakes",
        "Refresh invalidates conclusions that depended on changed files",
      ],
    },
    {
      heading: "Privacy: what leaves the working tree",
      body: "A project boundary is also a privacy boundary, because whatever is inside it is material a tool may read, summarise or send.",
      paragraphs: [
        "A working tree usually contains more than source. It contains configuration, environment files, credentials, customer data and local notes. A tool that reads the tree can read all of it unless the boundary excludes it.",
        "The documentation's position is that the boundary should be drawn to exclude secret material by default, and that the decision to include anything sensitive should be explicit rather than incidental. A boundary that includes everything because everything is present is not a boundary.",
        "Where a workflow sends material to a hosted service, the boundary determines what is disclosed. Sending code is a disclosure, and the decision to do so should be made deliberately rather than inherited from a default.",
      ],
      items: [
        "A working tree holds more than source",
        "Secrets excluded by default",
        "Disclosure should be a deliberate decision",
      ],
    },
    {
      heading: "Why an undeclared boundary cannot be enforced",
      body: "Enforcement requires a rule, and a boundary that is not declared supplies no rule to enforce.",
      paragraphs: [
        "If a project does not state what is in scope, there is no way to tell whether a given file should have been read, and no way to tell whether a conclusion was drawn from something it should not have been. The question 'was this correct?' has no answer because the standard is missing.",
        "Declaring the boundary also makes it reviewable. A reviewer can check the declaration against the purpose and disagree with it, which is a productive disagreement. A reviewer cannot disagree with a boundary that was never stated.",
        "This is why the documentation treats the declaration as a prerequisite rather than a setting. It is the thing that makes every later claim about the project checkable.",
      ],
      items: [
        "No declaration, no rule to enforce",
        "A declared boundary can be reviewed",
        "The declaration is a prerequisite, not a setting",
      ],
    },
    {
      heading: "What a project guide would have to state",
      body: "A published project guide would have to state a specific set of things, each against a named release.",
      paragraphs: [
        "It would state how a project's scope is declared and where that declaration lives. It would state which files are included and excluded by default, and how to change that. It would state what happens when a project's boundary overlaps another project's.",
        "It would also state the privacy behaviour: what is read locally, what is sent to a service and how secret material is excluded. Those are the questions a reader asks before pointing a tool at a repository, and a guide that omits them is unusable for a real codebase.",
        "The list is a standard rather than a plan. It describes what would have to be true of a guide before a reader could trust it with a working tree.",
      ],
      items: [
        "How scope is declared and where it lives",
        "Default inclusions and exclusions",
        "Overlapping boundaries between projects",
        "What is read locally and what is sent",
        "How secret material is excluded",
      ],
    },
    {
      heading: "Questions a reader should ask before trusting output",
      body: "The boundary concept is useful today, without a released build, because a reader can apply the questions to any tool that reads a codebase.",
      paragraphs: [
        "Ask what the tool read. Ask what it did not read. Ask whether the answer could be different if the boundary were drawn differently. Ask when the context was last refreshed relative to the code it describes.",
        "Ask what left the machine. Ask which parts of the working tree were excluded and why. A tool that cannot answer these questions is a tool whose conclusions cannot be reviewed, regardless of how good the conclusions look.",
        "These questions are the practical form of the article's argument. A boundary that cannot be inspected cannot be enforced, and a conclusion drawn across an uninspectable boundary is a conclusion without a basis.",
      ],
      items: [
        "What did the tool read, and what did it not?",
        "When was the context last refreshed?",
        "What left the machine?",
        "Which files were excluded, and why?",
      ],
    },
    {
      heading: "Where project questions are answered",
      body: "The routes below connect project boundaries to the evidence discipline that depends on them and to the wider ZylCode direction.",
      paragraphs: [
        "Memory and evidence is the natural next read, because a conclusion about a project is only as good as the revision it was drawn from. The ZylCode map explains how the family fits together.",
        "The privacy documentation states what this website does with what you type, which is a smaller question than what a development tool does with a repository, but the same discipline of stating data flows plainly applies.",
      ],
      links: [
        ["ZylCode — memory and evidence", "/docs/zylcode/memory-evidence/"],
        ["ZylCode", "/docs/zylcode/"],
        ["Privacy and data handling", "/docs/privacy/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
    {
      heading: "Monorepos, submodules and shared trees",
      body: "Real codebases rarely sit in one tidy directory, and the awkward layouts are where a project boundary earns its keep.",
      paragraphs: [
        "A monorepo holds many projects in one tree. A boundary that treats the whole tree as one project will draw conclusions across code that different teams own, and those conclusions will be wrong in ways that are hard to trace.",
        "A submodule or a nested repository belongs to another project by construction. Treating it as in scope means reasoning about code the team does not maintain, which is a category error rather than a technical one.",
        "Shared trees are the hardest case, because two projects can occupy overlapping paths. The documentation's position is that the boundary is declared per project and may overlap, because ownership is per project even when the filesystem is shared.",
      ],
      items: [
        "A monorepo is many projects in one tree",
        "A submodule belongs to another project",
        "Overlapping boundaries are allowed",
      ],
    },
    {
      heading: "What a project declaration is not",
      body: "A project declaration is often mistaken for something else, and naming what it is not keeps it useful.",
      paragraphs: [
        "It is not an access control list. Declaring a file in scope says that a tool may reason about it, not that a person may read it. Permissions and boundaries are different mechanisms, and conflating them produces a declaration expected to enforce something it cannot.",
        "It is not a build configuration. The set of files a build consumes and the set a tool reasons about are related but not identical, and a build file is not a substitute for a stated scope.",
        "It is not a permanent decision. Projects change, and a declaration should be revisable as the project does, with the change recorded so that earlier conclusions can be re-examined.",
      ],
      items: [
        "Not an access control list",
        "Not a build configuration",
        "Not a permanent decision",
      ],
    },
    {
      heading: "Declaring a boundary in practice",
      body: "Declaring a boundary is a short exercise, and doing it explicitly is what turns a tool's behaviour from a consequence into a decision.",
      paragraphs: [
        "Write down what the project is for. List the paths that belong to it and the paths that look like they belong but do not, such as vendored code, generated output and nested repositories.",
        "Name the material that must never be included, such as credentials and environment files, and state it as an exclusion rather than relying on a default. A default can change; a declaration is a decision.",
        "Finally, record when the boundary was last reviewed against the project, because a boundary that has not been revisited since the code changed may no longer describe it.",
        "A declared boundary is also a document a teammate can disagree with. That disagreement is useful: it surfaces an assumption about ownership that would otherwise stay implicit until a conclusion drawn across the wrong files turned out to be wrong.",
        "The exercise is worth repeating when the project changes shape, because a boundary written for one layout rarely fits the next. Treating it as a living declaration rather than a one-time setting is what keeps it accurate.",
        "A boundary that is reviewed on a schedule rather than on a change will usually be reviewed at the wrong time. The trigger that matters is the project changing, not the calendar advancing.",
      ],
      items: [
        "Write down what the project is for",
        "List what looks in scope but is not",
        "Name what must never be included",
        "Record when the boundary was reviewed",
      ],
      links: [
        ["ZylCode — memory and evidence", "/docs/zylcode/memory-evidence/"],
        ["ZylCode", "/docs/zylcode/"],
        ["Privacy and data handling", "/docs/privacy/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],

  "/docs/zylcode/memory-evidence/": [
    {
      heading: "Retention and provenance as one problem",
      body: "What is retained and where it came from are the same problem seen from two sides, because a retained claim without a provenance is a claim that cannot be checked.",
      paragraphs: [
        "Retention asks how long something is kept and why. Provenance asks where it came from and which revision it describes. Answering only the first produces a store of material that nobody can trust; answering only the second produces claims that disappear before they can be used.",
        "The documentation treats the two together because the failure modes are intertwined. A stale claim retained too long is worse than one that expired, and a claim with no provenance cannot be judged stale or fresh at all.",
        "This article covers what evidence is in a codebase, how long it should be kept, how it is corrected or deleted, and why an unrecorded change is, for the purposes of review, not a change.",
      ],
      items: [
        "How long material is kept",
        "Which revision it describes",
        "Why the two questions belong together",
      ],
    },
    {
      heading: "What counts as evidence in a codebase",
      body: "In software, evidence is the record that ties a conclusion to a revision and a check, and it is narrower than the set of artefacts a repository contains.",
      paragraphs: [
        "A test file is not evidence; a test result against a named revision is. A build log is not evidence; a build log for a stated commit with its outcome is. The distinction is the same one the site applies everywhere: the artefact is not the justification for trusting it.",
        "Evidence therefore has a shape: the revision, the check performed, the result observed and enough context to repeat it. A record missing any of those four is an assertion with a timestamp.",
        "The documentation's position is that evidence is a first-class object rather than a by-product. Treating it as a by-product is how teams end up able to make a change but unable to explain why it was safe.",
      ],
      items: [
        "The revision the evidence describes",
        "The check that was performed",
        "The result that was observed",
        "Enough context to repeat the check",
      ],
    },
    {
      heading: "How long evidence should be kept",
      body: "Retention is a decision with a cost on both sides, and the decision should be made against a purpose rather than defaulted.",
      paragraphs: [
        "Keeping evidence forever has a cost: storage, and the risk that a stale claim is used after it has stopped being true. Deleting it too soon has a cost too: the inability to answer why a change was made, which is often needed months later.",
        "The documentation's position is that retention should be tied to the purpose the evidence serves. Evidence supporting an active decision should be kept while the decision is live; evidence supporting a superseded decision can be reduced to a summary once the decision is closed.",
        "No retention period is published on this site, because a period is a property of a specific implementation and a specific release. What can be published is the principle that retention is a decision rather than an accumulation.",
      ],
      items: [
        "Retention tied to the purpose evidence serves",
        "Stale evidence is a risk, not a neutral asset",
        "A period is release-specific and not published here",
      ],
    },
    {
      heading: "Correcting a record without erasing history",
      body: "A record sometimes needs correction, and the way the correction is made determines whether the history stays legible.",
      paragraphs: [
        "Overwriting a record to fix it destroys the information that the original was wrong, which is often the most useful part of the history. A later reader cannot tell whether a claim was always right or was corrected, and the difference matters when the claim is being relied on.",
        "The documentation's position is that correction should be additive: a new record that supersedes the old one, with the old one retained and marked as superseded. The current truth is available, and so is the path to it.",
        "This is the same discipline the review cycle applies to a scope, where a change produces a new scope rather than an edit to the old one. Superseding preserves the history; editing destroys it.",
      ],
      items: [
        "Additive correction rather than overwriting",
        "Superseded records retained and marked",
        "History preserved so the path stays legible",
      ],
    },
    {
      heading: "Deleting what should not be retained",
      body: "Some material should not be retained at all, and deletion is a legitimate operation that has to be distinguished from correction.",
      paragraphs: [
        "Secret material, personal data and anything the project has no right to hold should be deleted rather than retained, and the deletion should itself be recorded so that a later reader knows the material existed and was removed rather than never having been captured.",
        "The distinction between correction and deletion is a distinction of kind. Correction says 'this claim was wrong and here is the right one'. Deletion says 'this material should not have been here and has been removed'. Conflating them produces records that are both inaccurate and over-retentive.",
        "The documentation treats deletion as a designed operation rather than an absence, because a system that cannot delete reliably cannot be trusted with material that must not be kept.",
      ],
      items: [
        "Secrets and personal data deleted rather than kept",
        "Deletion recorded as a deletion, not a correction",
        "A system that cannot delete is not trustworthy",
      ],
    },
    {
      heading: "Why an unrecorded change is not a change",
      body: "For the purposes of review, a change that was not recorded did not happen, because there is nothing for a reviewer to consider.",
      paragraphs: [
        "A change may well have occurred in the code. But a claim about the code is a claim about a revision, and if the revision was not recorded, the claim cannot be tied to anything. The record is what makes the change reviewable, not the edit.",
        "This is not a bureaucratic preference. A reviewer who is asked to accept a change needs to see what changed and what was verified. Without the record, the reviewer is being asked to trust a memory, and a memory is not evidence.",
        "The documentation states the principle in this blunt form because the softer version — that recording is good practice — is the version that gets skipped under pressure. The blunt version explains why it cannot be skipped.",
      ],
      items: [
        "A claim is a claim about a revision",
        "Without a record there is nothing to review",
        "A memory is not evidence",
      ],
    },
    {
      heading: "The tie between a conclusion and a revision",
      body: "Every conclusion about a codebase is tied to a revision, and severing that tie is the most common way a correct conclusion becomes misleading.",
      paragraphs: [
        "A conclusion drawn from revision A is true of revision A. After the code moves to revision B, the conclusion is either still true, no longer true or untested — and which of those it is depends on whether the change touched what the conclusion rested on.",
        "The documentation's position is that a conclusion should carry its revision and be re-examined when the code moves, rather than being carried forward by default. Carrying it forward is how stale memory produces confident mistakes.",
        "This is the same problem the engineering vocabulary addresses with revision and review state. A claim about a model lapses when the model changes; a claim about a codebase lapses when the codebase changes.",
      ],
      items: [
        "A conclusion is true of a specific revision",
        "A change may or may not invalidate it",
        "Re-examine rather than carry forward by default",
      ],
    },
    {
      heading: "What a retention policy would have to fix",
      body: "A published retention policy would have to decide a specific set of questions, and each decision would be visible to a reader.",
      paragraphs: [
        "It would state what is retained, for how long and where. It would state who can read it and who can delete it. It would state what happens at the end of the retention period, and whether deletion is immediate or scheduled.",
        "It would also state the exceptions: material that must be deleted immediately, material that must be kept longer for a stated reason. An exception that is not written down is an exception that will be applied inconsistently.",
        "The list is a standard rather than a plan. It describes the decisions a policy would have to make before a reader could rely on it, not the contents of a policy that does not yet exist.",
      ],
      items: [
        "What is retained, for how long, and where",
        "Who may read and who may delete",
        "What happens at the end of the period",
        "The exceptions, written down",
      ],
    },
    {
      heading: "Where memory and evidence questions lead",
      body: "The routes below connect retention and provenance to project boundaries, the wider ZylCode direction and the site's own evidence position.",
      paragraphs: [
        "Projects is the natural companion, because a boundary determines what material exists to be retained. The ZylCode map explains how the two articles relate to the direction as a whole.",
        "The evidence position for this site is a smaller version of the same discipline, and reading it shows the principle applied to a static website rather than a codebase.",
      ],
      links: [
        ["ZylCode — projects", "/docs/zylcode/projects/"],
        ["ZylCode", "/docs/zylcode/"],
        ["Evidence standard", "/evidence/"],
        ["Privacy and data handling", "/docs/privacy/"],
      ],
    },
    {
      heading: "Why provenance survives a rewrite",
      body: "Provenance is what allows a conclusion to survive a rewrite of the code it was drawn from, because it names what the conclusion was about.",
      paragraphs: [
        "A rewrite changes the code but not necessarily the requirement the code served. A conclusion tied to a requirement can be re-tested against the new code; a conclusion tied only to a line of code dies with the line.",
        "This is why the documentation ties evidence to a revision and a claim rather than to a location. A location is a fact about a moment; a claim is a fact about a purpose, and purposes outlast implementations.",
        "The practical consequence is that a record should say what was concluded and why it mattered, not only which file was checked. The file may be gone; the reason for the conclusion usually remains.",
      ],
      items: [
        "Tie evidence to a claim, not only a location",
        "Requirements outlast implementations",
        "Record why a conclusion mattered",
      ],
    },
    {
      heading: "What a reader can check without the product",
      body: "The principles in this family can be checked without a released product, because they are questions a reader can ask of any tool that retains context.",
      paragraphs: [
        "A reader can ask what a tool retains, for how long and where. A reader can ask how a claim is tied to a revision and what happens to the claim when the revision changes. A reader can ask how a record is corrected and whether the correction preserves the earlier state.",
        "A reader can also ask what a tool deletes and whether deletion is recorded. Those questions apply to a code assistant, a note-taking system or a version-control history, which is what makes them durable.",
        "The value of asking them is that a tool which cannot answer is a tool whose conclusions cannot be reviewed. That judgement does not require the product to exist; it requires only the questions.",
      ],
      items: [
        "What is retained, for how long, and where?",
        "How is a claim tied to a revision?",
        "How is a record corrected?",
        "What is deleted, and is deletion recorded?",
      ],
    },
    {
      heading: "Designing retention around a purpose",
      body: "Retention is easiest to design when it starts from a purpose rather than from a storage limit, because the purpose determines what matters.",
      paragraphs: [
        "Ask what decision each record supports. Evidence for a live decision is kept while the decision is live; evidence for a closed decision can be reduced to a summary once the decision is settled.",
        "Ask who will read the record and what they will need. A record written for a future reviewer should carry the claim, the revision and the reason, because those are what a reviewer needs and what memory cannot supply.",
        "Ask what must never be kept, and design deletion as a first-class operation rather than an afterthought. A system that cannot delete reliably cannot be trusted with material that must not be retained.",
        "The same question applies to the record of the deletion itself. Knowing that something was removed, and why, is often as important as knowing it was once there, because it explains a gap that would otherwise look like an omission.",
      ],
      items: [
        "What decision does the record support?",
        "Who will read it, and what will they need?",
        "What must never be kept?",
      ],
      links: [
        ["ZylCode — projects", "/docs/zylcode/projects/"],
        ["ZylCode", "/docs/zylcode/"],
        ["Evidence standard", "/evidence/"],
        ["Privacy and data handling", "/docs/privacy/"],
      ],
    },
  ],

  "/docs/learn/": [
    {
      heading: "The Learn documentation index",
      body: "This article is the index for Learn: it explains the platform separation, the educational boundary and what a lesson has to contain to be worth publishing.",
      paragraphs: [
        "Learn is an educational direction rather than a product in the commercial sense. It exists to teach engineering concepts, and the documentation describes what that teaching has to include rather than what a particular application does.",
        "The family is split by platform because the platforms impose different constraints. A web lesson, an Android preview and a planned iOS direction share a curriculum intent but not a delivery mechanism, and the documentation keeps them apart so a statement about one is not read as a statement about another.",
        "The index states the boundary that governs everything in the family: completing a lesson does not confer a qualification, and nothing here is an accredited course.",
      ],
      items: [
        "An educational direction, not a commercial product",
        "Split by platform, kept distinct",
        "No qualification follows from a lesson",
      ],
    },
    {
      heading: "The Android and iOS separation, and why it exists",
      body: "The two mobile directions are documented separately because they are at different stages and carry different obligations.",
      paragraphs: [
        "The Android direction exists as a preview: some content ships inside the application, and parts of it work without a connection. The iOS direction is planned, with no signed build or simulator run verified. Documenting them together would blur a preview and a plan into a single claim that is true of neither.",
        "The separation also reflects the platform obligations. Distribution, signing, privacy declarations and device coverage differ between the two, and a shared page would either generalise those differences away or bury them.",
        "A reader who needs to know the state of one platform should read its page and not infer anything from the other. The index states this so the inference is not made by accident.",
      ],
      items: [
        "Android: a preview with bundled content",
        "iOS: planned, with no verified build",
        "Platform obligations differ and are documented separately",
      ],
    },
    {
      heading: "The educational boundary: teaching, not certifying",
      body: "Learn teaches. It does not certify, accredit or qualify, and the documentation states the boundary before describing any content.",
      paragraphs: [
        "Teaching and certifying are different activities. Teaching explains an idea and gives a learner a way to practise it. Certifying asserts, on behalf of an institution, that a person has met a standard. Learn does the first and not the second.",
        "The boundary matters because a learner who mistakes a lesson for a qualification may rely on it in a context where a qualification is required. Stating the boundary plainly is the protection against that mistake.",
        "It also shapes what a lesson is allowed to claim. A lesson can say that a method is used in practice; it cannot say that a learner is competent to apply it in a regulated setting, because competence is judged by people, not by a lesson.",
      ],
      items: [
        "Teaching explains and gives practice",
        "Certifying asserts a standard, on behalf of an institution",
        "Learn does the first and not the second",
      ],
    },
    {
      heading: "What a lesson must contain",
      body: "A lesson has to contain a specific set of elements to be worth publishing, and the list is a standard rather than a template.",
      paragraphs: [
        "It must state the concept it teaches and the prerequisite it assumes, because a lesson that assumes an unexplained idea fails the learner who arrives without it. It must explain the idea, show it in use, and give the learner something to do that reveals whether the idea has landed.",
        "It must also state its limits. A lesson that teaches a method without saying where the method stops being valid teaches a habit rather than a concept, and a habit applied outside its range is a mistake.",
        "Finally, it must be honest about what it is. An interactive preview illustrates an idea; it is not a validated engineering result, and a lesson that uses one should say so rather than letting the preview carry authority it does not have.",
      ],
      items: [
        "The concept taught and the prerequisite assumed",
        "An explanation, a demonstration and a practice step",
        "A statement of where the method stops being valid",
        "An honest label on any interactive preview",
      ],
    },
    {
      heading: "Concept previews and their limits",
      body: "An interactive geometry preview is a teaching aid, and its value depends on the learner knowing what it is not.",
      paragraphs: [
        "A preview lets a learner manipulate a shape and watch an idea respond, which is a genuinely useful way to build intuition. The manipulation is the point: it turns an abstract statement into something the learner can see change.",
        "What a preview is not is a validated result. It does not carry the assumptions an engineering calculation would carry, and it should not be used as the basis of a design decision. A learner who takes a preview as an answer has learned the wrong lesson from a good tool.",
        "The documentation's position is that a preview should be labelled in the lesson itself, not only in a site-wide disclaimer, because the moment of confusion is inside the lesson rather than on the limitations page.",
      ],
      items: [
        "A preview builds intuition by manipulation",
        "It is not a validated engineering result",
        "It should not ground a design decision",
        "The label belongs in the lesson, not only on a disclaimer page",
      ],
    },
    {
      heading: "How Learn relates to the engineering product",
      body: "Learn and the engineering product share subject matter but not a dependency, and the documentation keeps the two apart.",
      paragraphs: [
        "A lesson on geometry and the geometry article in the engineering documentation may cover adjacent material, but they serve different purposes. The lesson teaches a concept to a learner; the article explains a domain to a reader evaluating a product direction.",
        "The separation matters because Learn is available in a way the engineering product is not. A learner can use Learn today; a reader cannot use Engineering, because no release exists. Merging the two would imply that Learn runs on a product that is not there.",
        "Where the two do connect is vocabulary. A lesson can use the terms the engineering documentation defines, which is why the concepts article is a useful companion to the Learn family.",
      ],
      items: [
        "Shared subject matter, no shared dependency",
        "Learn is usable today; Engineering is not released",
        "Shared vocabulary, kept consistent",
      ],
    },
    {
      heading: "What the Learn documentation does not yet cover",
      body: "The Learn family states plainly what it does not contain, because a reader needs to know the shape of the gap.",
      paragraphs: [
        "It does not publish a lesson count, a curriculum scope or a device-verification claim. Those would be claims about content and testing that have not been produced for publication, and a count without a verified source is the kind of figure this site withholds.",
        "It does not contain an accessibility statement, because an accessibility statement is a claim about tested behaviour and no assistive-technology test has been run against a released build. The topic is reserved with that reason stated.",
        "It does not describe the iOS direction as available, because no signed build or simulator run has been verified. The iOS page describes a direction and says so.",
      ],
      items: [
        "No lesson count or curriculum scope",
        "No device-verification claim",
        "No accessibility statement, with the reason stated",
        "No iOS availability claim",
      ],
    },
    {
      heading: "Reading a lesson critically",
      body: "A learner can apply the family's standard to any lesson, including lessons from elsewhere, by asking a fixed set of questions.",
      paragraphs: [
        "Ask what concept the lesson teaches and what it assumes the learner already knows. Ask whether the lesson shows where the method stops being valid. Ask whether an interactive element is labelled as illustrative or is presented as a result.",
        "Ask what the lesson does not cover, because a lesson that claims coverage it does not have is more dangerous than one with a stated gap. Ask who wrote it and against what source, because a lesson is only as good as the material behind it.",
        "These questions are the practical form of the article's argument, and they are useful independently of whether the lesson comes from this site.",
      ],
      items: [
        "What concept, and what prerequisite?",
        "Does it state where the method stops being valid?",
        "Is an interactive element labelled as illustrative?",
        "What does it explicitly not cover?",
      ],
    },
    {
      heading: "Choosing a Learn entry point",
      body: "The routes below lead to the Android preview documentation, the wider Learn offer and the limitations that bound the family.",
      paragraphs: [
        "Android is the platform with a preview to describe, so it is the natural next read for a mobile question. The Learn landing page describes the educational offer as a whole, including the web direction and the institution-facing pages.",
        "The limitations page states what no part of the site claims about Learn, including the device-verification and accessibility positions, and it is worth reading before relying on any lesson.",
      ],
      links: [
        ["Learn on Android", "/docs/learn/android/"],
        ["Learn", "/learn/"],
        ["Learning tools", "/learn/tools/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
    {
      heading: "The web direction and the mobile directions",
      body: "Learn is described as one educational direction with several delivery surfaces, and the web surface is the one that carries the material in full.",
      paragraphs: [
        "The web direction can assume a larger screen, a keyboard and a stable connection, which lets a lesson be longer, more detailed and more interactive. It is the natural home for material that does not survive compression onto a phone.",
        "The mobile directions impose different constraints, and the documentation keeps them separate so that a statement about the web material is not read as a statement about a mobile application. The Android preview bundles some content; the iOS direction is planned.",
        "The separation is also a curriculum decision. Material that works on a phone is not a subset of the web material; it is a different treatment of the same concepts, chosen for the conditions the learner is in.",
      ],
      items: [
        "Web: larger screen, longer lessons",
        "Mobile: shorter treatments, different constraints",
        "Not a subset but a different treatment",
      ],
    },
    {
      heading: "What an institution would ask before a pilot",
      body: "An institution considering Learn would ask a set of questions, and the documentation names them so the answers are not implied by silence.",
      paragraphs: [
        "It would ask who owns the progress records, how learner data is handled and whether consent is required. It would ask what accessibility has been tested and against which standard, because accessibility is often a procurement condition rather than a preference.",
        "It would ask what a licence would cover, what support exists and what a pilot would require before it could run. Those are institutional questions rather than learner questions, and the documentation treats them separately for that reason.",
        "None of those questions has a published answer, and the institution-facing pages say so. Naming the questions without answering them is more honest than answering them with intentions.",
      ],
      items: [
        "Who owns the progress records?",
        "How is learner data handled?",
        "What accessibility has been tested?",
        "What would a licence and a pilot require?",
      ],
    },
    {
      heading: "Following a concept across the Learn surfaces",
      body: "A concept in Learn appears on more than one surface, and following it across them shows how the format shapes the teaching.",
      paragraphs: [
        "A concept may be treated at length in the web direction and compressed into an interaction on a phone. The compression is not a reduction in rigour; it is a different route to the same understanding, chosen for the conditions the learner is in.",
        "Following a concept across surfaces also shows where a surface is the wrong tool. A long derivation belongs on a larger screen, and a manipulable shape belongs where a learner can touch it.",
        "The family documents the surfaces separately so that a statement about one is not read as a statement about another, but the curriculum intent is shared across them.",
        "A reader who only ever sees one surface may reasonably conclude that Learn is that surface. The family exists partly to correct that impression, which is why each platform page states its own status rather than inheriting one from the family as a whole.",
        "The family is written so that each surface can be judged on its own terms. A reader deciding whether to trust a lesson should be able to tell which surface produced it and what that surface has verified.",
      ],
      items: [
        "A concept may appear on more than one surface",
        "Compression is a different route, not less rigour",
        "Some concepts suit one surface and not another",
      ],
      links: [
        ["Learn on Android", "/docs/learn/android/"],
        ["Learn", "/learn/"],
        ["Learning paths", "/learn/paths/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],

  "/docs/learn/android/": [
    {
      heading: "The Android learning direction",
      body: "The Android direction is a preview of learning on a phone, and the documentation describes what that preview is for rather than what a released application does.",
      paragraphs: [
        "A phone is a different learning environment from a desktop. It is used in short sessions, in places where a desk is not available, and often without a reliable connection. Those conditions shape what a lesson can be, and they are the reason the Android direction exists at all rather than being a smaller version of the web experience.",
        "The direction is documented as a preview because that is its status. Some content is bundled inside the application, some features depend on a connection, and no device or emulator run has been performed in this release cycle.",
        "This article covers what the preview is for, what is deliberately limited, and why no device matrix or store listing is published. It does not describe a screen, a gesture or a menu, because those are properties of a build that is not verified here.",
      ],
      items: [
        "Learning in short sessions, away from a desk",
        "Bundled content for parts of the experience",
        "A preview, not a verified release",
      ],
    },
    {
      heading: "What the preview is for",
      body: "The preview exists to test a specific question: whether engineering concepts can be taught usefully in the conditions a phone imposes.",
      paragraphs: [
        "Those conditions are small screens, interrupted attention and variable connectivity. A lesson that works on a desktop may fail all three, not because the content is wrong but because the format assumes a learner who is seated and connected.",
        "The preview is therefore a format experiment as much as a content one. It asks what a concept has to become to survive a phone: shorter, more visual, more tolerant of being put down and picked up.",
        "Treating the preview as an experiment is what makes it honest. It is not a product waiting to be marketed; it is a way of finding out whether the format works, and the documentation says so.",
      ],
      items: [
        "Can a concept survive a small screen?",
        "Can it survive interrupted attention?",
        "Can it work with variable connectivity?",
      ],
    },
    {
      heading: "What is deliberately limited",
      body: "The preview limits its scope on purpose, and the limits are stated rather than discovered by a reader.",
      paragraphs: [
        "It does not attempt to cover a full curriculum. It does not offer certification, progress that carries between platforms or an account that a learner can use elsewhere. Those are features of a mature product, and building them into a preview would create expectations the preview cannot meet.",
        "It also does not verify sign-in. The inspected authentication screen contains third-party controls with empty handlers; adapter code for authentication exists in the source, and that is not the same as a working end-to-end sign-in. The documentation states this rather than presenting the screen as a feature.",
        "Stating the limits is the point. A preview whose limits are hidden becomes a product claim, and a product claim requires evidence the preview does not have.",
      ],
      items: [
        "No full curriculum",
        "No certification or portable progress",
        "No verified end-to-end sign-in",
      ],
    },
    {
      heading: "Why no device matrix is published",
      body: "No list of supported devices, Android versions or performance characteristics is published, and the reason is that such a list is a claim about tested behaviour.",
      paragraphs: [
        "A device matrix says which devices have been run and what happened on each. It is only meaningful if the runs actually occurred. No device or emulator run has been performed in this release cycle, so a matrix would be a table of untested assertions.",
        "The temptation to publish one anyway is real, because a device matrix looks like diligence. But a matrix that was not produced by testing is worse than none, because it invites a reader to make a purchasing or planning decision on the basis of a claim nobody verified.",
        "The documentation's position is that the absence of a matrix is itself information: it tells a reader that the preview has not been exercised on real hardware, which is exactly what a reader needs to know.",
      ],
      items: [
        "A matrix is a claim about tested behaviour",
        "No device run has been performed this cycle",
        "An unproduced matrix is worse than none",
      ],
    },
    {
      heading: "Why no store listing exists",
      body: "No store listing is claimed for the Android direction, because a listing is a distribution commitment the preview has not reached.",
      paragraphs: [
        "A store listing is not a page. It is a signed artefact, a set of store requirements, a privacy declaration and a support commitment. Producing a listing is a milestone that involves work beyond the application itself, and none of it has been verified here.",
        "Claiming a listing without one would misrepresent the state of the direction and would mislead a reader looking for something to install. The documentation therefore states that no listing exists rather than describing an intention as though it were a fact.",
        "This is the same discipline the release pages apply across the site. A distribution channel is a claim, and a claim without an artefact behind it is withheld rather than published.",
      ],
      items: [
        "A listing is a signed artefact and a commitment",
        "No listing has been produced or verified",
        "No intention is described as a fact",
      ],
    },
    {
      heading: "Bundled content and the offline question",
      body: "Some learning material ships inside the Android application, which is what allows parts of it to work without a connection.",
      paragraphs: [
        "Bundling content is a design choice with trade-offs. It makes the material available offline and makes the experience predictable, at the cost of shipping updates with the application rather than fetching them.",
        "It is important not to overstate the benefit. Bundled content works offline; the rest of the experience may not. No offline guarantee is made for every feature, only for the material that is bundled.",
        "The documentation states the distinction because the difference between 'some content works offline' and 'the application works offline' is exactly the kind of gap that a reader will otherwise fill with the more generous interpretation.",
      ],
      items: [
        "Bundled content works without a connection",
        "The rest of the experience may not",
        "No offline guarantee covers every feature",
      ],
    },
    {
      heading: "How a reader should treat a preview",
      body: "A preview is material to inspect rather than a product to depend on, and the documentation says so plainly.",
      paragraphs: [
        "A reader can learn from a preview: it shows a direction, a format and a set of trade-offs. What a reader should not do is plan around it, because planning requires a commitment the preview has not made.",
        "The preview also should not be treated as evidence about the engineering product. The two are separate directions with separate statuses, and progress in one says nothing about the other.",
        "The honest use of this page is to understand what the Android direction is trying to find out. That is useful information even though no release exists, because the question it addresses is real.",
      ],
      items: [
        "Learn from the direction, do not plan around it",
        "A preview is not evidence about the product",
        "Use the page to understand the question, not to expect a release",
      ],
    },
    {
      heading: "What would change on this page after a release",
      body: "This page would be substantially rewritten if an Android release were approved, and naming what would change shows what is missing today.",
      paragraphs: [
        "It would gain a device and version matrix produced by real runs. It would gain installation steps against a signed artefact. It would gain a privacy declaration describing the data the application actually handles, and an accessibility statement describing what has been tested.",
        "It would also gain a distribution statement: which channel, which signing, which support route. Each of those is a claim that requires an artefact, and the page currently has none of them.",
        "Until then, the page states the absence of each rather than describing an intention. That is what keeps it honest, and it is what would make the eventual rewrite meaningful rather than a set of promises made early.",
      ],
      items: [
        "A device and version matrix from real runs",
        "Installation against a signed artefact",
        "A privacy declaration and an accessibility statement",
        "A distribution and support statement",
      ],
    },
    {
      heading: "Where Android questions lead",
      body: "The routes below connect the Android preview to the Learn index, the wider learning offer and the limitations that bound the family.",
      paragraphs: [
        "The Learn index explains how the Android and iOS directions relate, which is useful context before reading either platform page. The learning offer pages describe the educational material rather than a specific build.",
        "The limitations page states the device-verification and accessibility positions in full, and it is worth reading before relying on anything the preview describes.",
      ],
      links: [
        ["Learn", "/docs/learn/"],
        ["Learn", "/learn/"],
        ["Learning paths", "/learn/paths/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
    {
      heading: "What a phone cannot teach well",
      body: "A phone is a good learning surface for some things and a poor one for others, and the preview is shaped by that asymmetry.",
      paragraphs: [
        "A phone is good for concepts that can be shown and manipulated: a shape changing under a constraint, a force changing with an angle, a tolerance being consumed by a stack of dimensions. The interaction itself carries the idea.",
        "A phone is poor for work that needs a large reference view, a long derivation or two things side by side. Compressing those onto a small screen either loses the detail or turns the lesson into a scroll, and neither teaches well.",
        "The preview is therefore selective rather than comprehensive. It covers what the format suits and leaves the rest to the web direction, which is a curriculum decision rather than a limitation of the platform.",
      ],
      items: [
        "Good: concepts shown and manipulated",
        "Poor: long derivations and side-by-side comparison",
        "Selective coverage by design",
      ],
    },
    {
      heading: "How the preview handles interrupted sessions",
      body: "A phone session is frequently interrupted, and the preview is designed around that rather than treating it as an edge case.",
      paragraphs: [
        "Interruption means a learner may leave mid-lesson and return later, possibly days later and possibly on a different connection. A lesson that assumes continuity either loses the learner's place or fails when the connection is gone.",
        "The design response is to make lessons short and self-contained, so that an interruption costs little and a return does not require reconstructing a long context. Bundled content supports the return when there is no connection.",
        "This is a design intention rather than a verified behaviour, because no device run has been performed. The documentation describes the intention and states that it has not been tested on hardware.",
      ],
      items: [
        "Lessons short and self-contained",
        "Return does not require rebuilding context",
        "Bundled content covers the offline return",
        "Untested on hardware, and stated as such",
      ],
    },
    {
      heading: "Reading the preview alongside the web material",
      body: "The Android preview is best read alongside the web material rather than on its own, because the two together show what the format changes.",
      paragraphs: [
        "A concept treated in full on the web and compressed into an interaction on a phone shows the trade directly: what is gained in immediacy and what is lost in detail. That comparison is more instructive than either surface alone.",
        "The comparison also shows which concepts suit a phone. A shape that responds to a constraint suits it; a derivation that needs a page of working does not, and the preview leaves that work to the web direction.",
        "Reading the two together keeps the preview in proportion. It is one treatment of a shared curriculum, not a smaller version of the whole, and the documentation says so.",
        "The comparison is also a reminder that a preview is not a promise. What the preview demonstrates about a phone as a learning surface does not establish that any particular application will ship, and the page states that separately.",
        "Reading the web material first gives the preview its context; reading the preview first shows what the web material is protecting. Either order works, provided the two are read as one curriculum.",
        "A reader who wants to know what the preview has actually been tested against will find the answer stated rather than implied: no device run has been performed, and the page says so where the reader will look for it.",
      ],
      items: [
        "Compare what is gained and lost in compression",
        "Some concepts suit a phone, some do not",
        "One treatment, not a smaller whole",
      ],
      links: [
        ["Learn", "/docs/learn/"],
        ["Learn", "/learn/"],
        ["Learning tools", "/learn/tools/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],

  "/docs/privacy/": [
    {
      heading: "Privacy for a site with no accounts",
      body: "The honest starting point for privacy on this site is that it is unusually simple, because there are no accounts, no uploads and no server-side storage of anything a visitor provides.",
      paragraphs: [
        "Most privacy documentation is long because the product is long: it holds an account, it stores content, it shares data with processors. This site does none of those things. It is a static build, and the list of data flows is correspondingly short.",
        "The documentation states that shortness plainly rather than padding it into a policy that looks conventional. A short and accurate list is more useful to a reader than a long list of things that do not happen.",
        "This article covers the data flows that exist, what the browser stores, retention on a static site, the providers that are never contacted and how deletion works when little is held. It also states, without hedging, that no policy here has been legally reviewed.",
      ],
      items: [
        "No accounts",
        "No upload path",
        "No server-side storage of visitor input",
      ],
    },
    {
      heading: "The short list of data flows",
      body: "The data flows on this site can be listed in full, and a complete list is more useful than a comprehensive-sounding policy.",
      paragraphs: [
        "When you visit, the hosting infrastructure that serves the files may record the request in a log, as any web server does. That log is a property of the host rather than of this site's code, and it is not used to build a profile here.",
        "When you type into a form, the text stays in the browser tab. Nothing is transmitted by the page itself. If you choose to send the draft, it opens your own mail client, and the message then travels through whatever mail provider you use.",
        "There is no analytics script, no advertising script and no session recording. The list ends there, and it ends there because the site was built without those things rather than because they are disabled.",
      ],
      items: [
        "Host request logs, a property of the host",
        "Form text, held in the browser tab",
        "An email you choose to send, through your own provider",
      ],
    },
    {
      heading: "What the browser stores, and nothing else",
      body: "The site stores two preferences in your browser and nothing else, and both exist to make the interface behave the way you asked.",
      paragraphs: [
        "A theme preference records whether you chose a light or dark presentation. A motion preference records whether you asked for reduced animation. Neither identifies you, and neither is sent anywhere.",
        "The distinction that matters is between storage and collection. Local storage is a place on your device; collection is the transmission of data to someone else. This site uses the first and not the second.",
        "A reader can verify this in the browser's own storage inspector, which is the standard the site applies to all of its privacy claims: a claim a reader can check is worth more than a claim a reader must take on trust.",
      ],
      items: [
        "A theme preference",
        "A motion preference",
        "No identifier, no tracking value, no transmission",
      ],
    },
    {
      heading: "Retention on a static site",
      body: "Retention is a question about how long data is kept, and on a static site the answer is short because there is little to keep.",
      paragraphs: [
        "A form draft lives only in the browser tab. It persists while the tab is open and disappears when the tab is closed, unless the browser itself restores it, which is a browser behaviour rather than a site one.",
        "The two preferences persist until they are cleared, because that is what makes them useful. A reader who clears browser storage removes them, and the site reverts to its defaults.",
        "Host request logs are retained according to the host's policy, which this site does not control and does not publish. Stating that boundary is more honest than implying a retention period the site cannot set.",
      ],
      items: [
        "A draft lives in the tab and goes with it",
        "Preferences persist until cleared",
        "Host logs follow the host's policy, not this site's",
      ],
    },
    {
      heading: "Providers and the requests that never happen",
      body: "A provider is a third party that receives data, and the clearest way to describe this site's privacy is to name the providers it does not use.",
      paragraphs: [
        "There is no analytics provider, no advertising network, no content delivery network beyond the host that serves the files, and no model provider behind the site's assistant. The assistant is a local source finder over published pages, with no model commissioned behind it.",
        "There is one deliberate exception, and it is opt-in. The location map is not loaded until a visitor asks for it, because loading it would disclose the visitor's IP address to a third party. The request happens only on request.",
        "This is the pattern the documentation recommends for any future embed: a third-party request is a disclosure, so it should be triggered by the visitor rather than by the page.",
      ],
      items: [
        "No analytics provider",
        "No advertising network",
        "No model provider behind the assistant",
        "The map loads only when asked",
      ],
    },
    {
      heading: "How deletion works when little is held",
      body: "Deletion is usually a hard question because data is held elsewhere. Here it is simple, and the simplicity is worth stating precisely.",
      paragraphs: [
        "There is no account to delete, because there is no account. There is no stored draft to remove, because drafts are not stored on a server. Clearing browser storage removes the two preferences, and that is the whole of the site-held data.",
        "The part the site cannot do is delete a message you have already sent. Once a draft leaves through your mail client, it is held by your provider and by the recipient's, and deletion is governed by those parties rather than by this site.",
        "Stating that limit is the honest completion of the deletion answer. A reader who wants a message removed should understand that the request has to go to the parties holding it, and the site can only act on what it holds, which is nothing.",
      ],
      items: [
        "No account to delete",
        "No server-held draft to remove",
        "Clear browser storage to remove the preferences",
        "A sent message is governed by the mail providers",
      ],
    },
    {
      heading: "Why no policy here is legally reviewed",
      body: "No privacy policy on this site has been legally reviewed, and the documentation says so rather than implying a review that has not happened.",
      paragraphs: [
        "A legal review is a determination by a qualified person that a policy meets the requirements that apply to a particular operation in a particular jurisdiction. Those requirements depend on what the site does, where it is operated and who it serves, and several of those determinations have not been made.",
        "Presenting an unreviewed document as a reviewed one would be a misrepresentation. The honest position is that the pages describe the site's actual behaviour, that the behaviour is simple, and that a formal review has not been performed.",
        "This is the same discipline the rest of the site applies. Where a claim cannot be supported, the claim is withheld and the reason is stated, rather than a plausible-looking document being published in its place.",
      ],
      items: [
        "A review is a determination by a qualified person",
        "The requirements depend on operation and jurisdiction",
        "An unreviewed document is not presented as reviewed",
      ],
    },
    {
      heading: "What would change the data flows",
      body: "The data flows would change if the site gained a feature that required them, and naming the triggers makes the current list meaningful.",
      paragraphs: [
        "A form that submitted to a server would change the list immediately: the draft would leave the browser, and the receiving system would need a retention and deletion policy. A hosted account would change it further, adding identity, storage and access questions.",
        "An embedded third-party service would change it too, because each embed is a disclosure to the party behind it. The current design avoids that by making the one embed opt-in, and any future embed would be expected to follow the same pattern.",
        "The documentation states these triggers so that a reader can judge the current list against a plausible future rather than against nothing. The list is short because the site is simple, and it would grow honestly if the site did.",
      ],
      items: [
        "A submitting form adds a receiving system",
        "An account adds identity and storage questions",
        "An embed adds a disclosure to its provider",
      ],
    },
    {
      heading: "Where privacy questions are answered",
      body: "The routes below lead to the security position, the data-handling boundaries and the contact path for a question this page does not answer.",
      paragraphs: [
        "The security article covers trust boundaries for local work and optional connections, which is the companion to the data-flow question. The support pages explain how to raise a question and what information makes it answerable.",
        "If a question is about a message you have already sent, the answer depends on the mail providers involved rather than on this site, and the contact page is the route for anything else.",
      ],
      links: [
        ["Security posture", "/security/"],
        ["Trust and boundaries", "/trust/"],
        ["Contact", "/contact/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
    {
      heading: "What a reader can verify in the browser",
      body: "The claims on this page are checkable by a reader, which is a stronger position than asking a reader to take them on trust.",
      paragraphs: [
        "A reader can open the browser's developer tools and watch the network activity of a page. If the site made a request to an analytics or advertising endpoint, it would appear there. The absence of such a request is the claim, and it is visible.",
        "A reader can inspect local storage and see the two preferences, which are the only values the site writes. A reader can clear them and watch the site return to its defaults.",
        "Making claims checkable is deliberate. A privacy statement that can only be believed is weaker than one that can be tested, and the site is simple enough that testing it is realistic.",
      ],
      items: [
        "Watch the network activity",
        "Inspect local storage",
        "Clear the preferences and see the defaults",
      ],
    },
    {
      heading: "Questions this page deliberately leaves open",
      body: "This page answers the questions it can and leaves open the ones that depend on determinations that have not been made.",
      paragraphs: [
        "It does not answer which jurisdiction's requirements apply, because that depends on where the site is operated and who it serves, and those determinations are not published. It does not claim compliance with a framework it has not been assessed against.",
        "It does not answer what a host's logs contain or how long they are kept, because those are the host's decisions rather than this site's. Stating the boundary is more honest than guessing at the host's behaviour.",
        "It does not answer what happens to a message after it is sent, because that depends on the mail providers involved. A reader with a question about a specific message should direct it to the parties holding it.",
      ],
      items: [
        "Which jurisdiction applies",
        "What the host's logs contain",
        "What happens after a message is sent",
      ],
    },
    {
      heading: "What to do if you have a privacy question",
      body: "A privacy question about this site is usually answerable from the pages themselves, and the route depends on what the question is about.",
      paragraphs: [
        "If the question is about what the site stores, the answer is on this page: two preferences and nothing else, verifiable in the browser. If the question is about a message you have sent, the answer depends on the mail providers involved rather than on this site.",
        "If the question is about a determination the site has not made, such as which jurisdiction applies, the honest answer is that it has not been made, and the page says so rather than guessing.",
        "For anything else, the contact route is the way to ask, and the security article is the companion read for questions about trust boundaries rather than data flows.",
        "A privacy question that turns out to be about trust rather than data flows is better answered by the security article, which describes where work runs and what leaves a device. Keeping the two kinds of question apart makes each easier to answer.",
        "Questions about the site's own behaviour are easiest to answer because the behaviour is simple and visible. Questions about what other parties do with data they hold are harder, and the page names the boundary rather than pretending it does not exist.",
      ],
      items: [
        "About storage: two preferences, verifiable in the browser",
        "About a sent message: the mail providers hold it",
        "About an unmade determination: not answered, and stated",
      ],
      links: [
        ["Security posture", "/security/"],
        ["Trust and boundaries", "/trust/"],
        ["Contact", "/contact/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],

  "/docs/support/faq/": [
    {
      heading: "An answer without a version is a guess",
      body: "Almost every support question is version-specific, and an answer that does not name the version it applies to is a guess dressed as a fact.",
      paragraphs: [
        "Software changes between releases. A behaviour that is true of one build may be false of the next, and a workaround that fixes a problem today may be unnecessary or harmful tomorrow. An answer that omits the version leaves the reader unable to tell which case they are in.",
        "This is why the site's documentation reserves procedural topics rather than writing them against an assumed build. It is also why the FAQ is careful about the kind of answer it can give: it can describe the current state of the site, but it cannot describe how to operate software that is not released.",
        "A reader who receives a version-specific answer from anywhere should check the version before acting on it. That habit is worth more than any single answer in this article.",
      ],
      items: [
        "Behaviour differs between releases",
        "An unversioned answer cannot be checked",
        "Check the version before acting on any answer",
      ],
    },
    {
      heading: "Why FAQ answers link to source procedures",
      body: "An FAQ answer that cannot be traced to a source is an opinion, and the documentation treats traceability as part of an answer rather than an extra.",
      paragraphs: [
        "When the FAQ answers a question, the answer should point to the page or procedure it comes from. That link is what allows a reader to check the answer rather than trust it, and it is what allows the answer to be corrected when the source changes.",
        "The pattern is the same one the evidence pages describe: a claim is worth more when it is tied to something a reader can inspect. An answer in a list is a claim; an answer with a source is a claim a reader can verify.",
        "Where no source exists, the honest answer is that the question is not yet documented, rather than a plausible answer assembled from adjacent material. A plausible answer that cannot be traced is exactly the kind of confident mistake this site is written to avoid.",
      ],
      items: [
        "Point to the page the answer comes from",
        "A linked answer can be checked and corrected",
        "No source means no answer yet, stated honestly",
      ],
    },
    {
      heading: "How a question becomes a documented answer",
      body: "A question travels a short path from a report to a documented answer, and each step exists to keep the answer tied to a source.",
      paragraphs: [
        "It begins as a report, which may arrive through the contact route or the support pages. The report is read for the question it is actually asking, which is not always the question it appears to ask; a reader asking why something is slow may really be asking whether it is safe.",
        "If the question can be answered from a published source, it is answered and linked. If it cannot, the gap is recorded, and the answer waits for the source rather than being invented. A recurring question is a signal that a source page is missing or unclear, which is a documentation task rather than a support one.",
        "When a source is written, the FAQ answer points at it. That ordering matters: the source comes first, and the FAQ entry is a pointer to it rather than the other way around.",
      ],
      items: [
        "A report arrives and the real question is identified",
        "Answerable questions are answered with a link",
        "Unanswerable questions wait for a source",
        "A recurring question triggers documentation work",
      ],
    },
    {
      heading: "What to include when you ask",
      body: "A question is easier to answer when it includes a small set of details, and the list is short enough to use every time.",
      paragraphs: [
        "Include what you were trying to do, what you expected and what happened instead. Those three describe the gap between intent and outcome, which is what an answer has to close.",
        "Include the page or route you were reading, if the question is about documentation, or the version and platform, if the question is about software. Include the smallest case that shows the problem, because a small case is easier to reproduce and to answer.",
        "Do not send confidential material. There is no upload path on this site and no approved secure channel for drawings or models, so a question should describe the problem rather than attach the customer's geometry.",
      ],
      items: [
        "What you were trying to do",
        "What you expected, and what happened",
        "The page or route you were reading",
        "Version and platform, if the question is about software",
        "The smallest case that shows the problem",
      ],
    },
    {
      heading: "Questions the FAQ cannot answer",
      body: "Some questions cannot be answered by a documentation FAQ, and saying which they are prevents a reader waiting for an answer that will not come.",
      paragraphs: [
        "It cannot certify a design, approve a drawing or validate an analysis result. Those are engineering accountabilities that attach to a qualified person, and no documentation can absorb them.",
        "It cannot give a release date, a price or a turnaround, because none of those is published and none can be invented in an answer. It cannot confirm that a product works, because no product is released.",
        "It cannot answer a question about your specific job. A job-specific question belongs in a scope review, where a person can look at the brief, rather than in a general FAQ where the answer would have to be generic to be safe.",
      ],
      items: [
        "No certification, approval or validation",
        "No release date, price or turnaround",
        "No confirmation that an unreleased product works",
        "No answer to a job-specific question",
      ],
    },
    {
      heading: "Keeping answers honest as the site changes",
      body: "An FAQ is only useful while its answers match the site, and keeping them matched is ongoing work rather than a one-time task.",
      paragraphs: [
        "When a source page changes, the FAQ answers that point at it may need to change too. When a claim is withdrawn, an answer that relied on it has to be withdrawn as well, or the FAQ becomes a place where a retracted claim survives.",
        "This is why the FAQ answers link to sources rather than restating them. A linked answer can be checked against its source, and a change to the source is visible. A restated answer drifts silently.",
        "The documentation treats the FAQ as a maintained surface rather than a published one. An answer that is no longer true is worse than a missing answer, because a reader trusts a list of questions more than a page they have to interpret.",
      ],
      items: [
        "Answers follow their sources",
        "A withdrawn claim withdraws its answers",
        "Links make drift visible",
      ],
    },
    {
      heading: "The difference between a workaround and a fix",
      body: "A workaround and a fix are different kinds of answer, and presenting one as the other is a common way support misleads a reader.",
      paragraphs: [
        "A workaround is a way to get a result despite a problem. It does not remove the problem, and it often carries a cost: an extra step, a limitation or a risk. A fix removes the problem, and it is a property of a later version rather than of advice.",
        "The documentation keeps the two apart because they demand different things of a reader. A workaround can be offered immediately, with its cost stated. A fix requires a release, and no release exists, so no fix can be promised.",
        "Where a workaround exists for an unreleased product, that is a contradiction: there is no product to work around. This is why the FAQ does not offer workarounds for software, and why it says so rather than leaving the absence unexplained.",
      ],
      items: [
        "A workaround gets a result despite a problem",
        "A fix removes the problem in a later version",
        "A workaround carries a stated cost",
        "No fix can be promised without a release",
      ],
    },
    {
      heading: "When an answer should be withdrawn",
      body: "An answer should be withdrawn when it stops being true, and the documentation treats withdrawal as a normal operation rather than a failure.",
      paragraphs: [
        "An answer becomes untrue when its source changes, when a claim it relied on is retracted, or when the question itself no longer applies. In each case the honest response is to remove or mark the answer rather than to leave it standing.",
        "Withdrawal is not the same as deletion. A withdrawn answer can be kept as a record that it existed and why it was removed, which is useful to a reader who encountered the earlier version and is now confused by its absence.",
        "This is the same discipline the release pages apply to a withdrawn release and the review cycle applies to a superseded scope. The history is preserved so that a reader can follow the path rather than being left with a gap.",
      ],
      items: [
        "The source changed",
        "A claim it relied on was retracted",
        "The question no longer applies",
        "Withdrawn answers are marked, not silently deleted",
      ],
    },
    {
      heading: "Where to take a question next",
      body: "The routes below lead to the support index, the general FAQ and the contact path for a question the documentation does not answer.",
      paragraphs: [
        "The support index explains how to get help and what information makes a question answerable, which is the fuller version of the guidance in this article. The general FAQ covers questions about the site and the offers rather than about documentation.",
        "If a question remains open after those, the contact page is the route. A question that recurs is a signal that a source page is missing, so asking it is also a way of improving the documentation.",
      ],
      links: [
        ["Support routes", "/support/"],
        ["FAQ", "/faq/"],
        ["Contact", "/contact/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
    {
      heading: "Why some questions are answered with a page, not a sentence",
      body: "Some questions look short and need a page, because a one-sentence answer would omit the condition that makes it true.",
      paragraphs: [
        "A question about whether the site can be used for a real part has a short answer and a long one. The short answer is that nothing on this site is approved for manufacture; the long answer explains what a deliverable does and does not establish, which is what a reader actually needs.",
        "Answering such a question in a sentence would be technically true and practically misleading, because the reader would take the sentence and miss the condition. Pointing at the page keeps the condition attached to the answer.",
        "This is why the FAQ is a pointer rather than a knowledge base. Its job is to route a reader to the page that answers their question properly, not to compress that page into a line.",
      ],
      items: [
        "A short answer can be true and misleading",
        "The condition must travel with the answer",
        "The FAQ routes rather than compresses",
      ],
    },
    {
      heading: "How to tell a documentation gap from a support gap",
      body: "Not every unanswered question is a support failure. Some are documentation gaps, and telling them apart determines what happens next.",
      paragraphs: [
        "A support gap is a question the documentation answers but the reader could not find. The fix is to improve navigation, search or cross-linking, and the content itself is adequate.",
        "A documentation gap is a question no page answers. The fix is to write the missing page, which is a larger task and one that should be prioritised by how often the question recurs.",
        "A third case is a question that cannot be answered yet, because it depends on a release or a determination that does not exist. That is neither a support gap nor a documentation gap, and the honest response is to say so rather than to write a page that guesses.",
      ],
      items: [
        "Support gap: the page exists but was not found",
        "Documentation gap: no page exists",
        "Unanswerable yet: depends on something not published",
      ],
    },
    {
      heading: "Turning a question into a documentation improvement",
      body: "A question that recurs is a signal that a page is missing or unclear, and treating it that way improves the documentation rather than only answering the asker.",
      paragraphs: [
        "When the same question arrives more than once, the useful response is to find the page that should answer it and check whether it does. If the page exists but was not found, the fix is navigation or cross-linking; if it does not exist, the fix is to write it.",
        "The FAQ is where that work becomes visible, because its answers point at sources. A new source appears as a new pointer, and a changed source changes the pointer rather than leaving a stale answer standing.",
        "Asking a question is therefore a contribution to the documentation, not only a request for help. The support pages explain how to phrase it so that it is answerable, and the answerable questions are the ones that improve the site.",
      ],
      items: [
        "A recurring question signals a missing or unclear page",
        "Navigation, cross-linking or a new page",
        "Answers point at sources, so changes stay visible",
      ],
      links: [
        ["Support routes", "/support/"],
        ["FAQ", "/faq/"],
        ["Contact", "/contact/"],
        ["Read the site limitations", "/limitations/"],
      ],
    },
  ],
};

/**
 * Every documentation article's long-form prose, keyed by slug.
 *
 * `docs-articles.ts` merges this into `PUBLISHED_DOC_ARTICLES`, so a slug must
 * be present in *both* places to be routed: here for the prose, and in
 * `PUBLISHED_DOC_SLUGS` there for the routing decision. Authoring prose without
 * publishing the slug leaves the text unreachable, which is why the two edits
 * belong together.
 *
 * The six family modules below were added in Phase 3. They are spread rather
 * than merged by hand so that a family can be reviewed as a unit.
 */
export const docsDepthSections: Record<string, PageSection[]> = {
  ...publishedDocSections,
  ...engineeringCoreDocs,
  ...engineeringDownstreamDocs,
  ...developerDocs,
  ...platformDocs,
  ...zylcodeLearnDocs,
  ...governanceAeriDocs,
};

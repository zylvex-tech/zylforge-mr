/**
 * Depth content for the information, commercial and legal cluster.
 *
 * These eleven routes — /developers/, /contact/, /request-quote/, /pricing/,
 * the three legal notices, /faq/, /gallery/, /search/ and /docs/ — were
 * generated scaffolds. Most carried three short sections copied from a page
 * matrix, which is why several shared a heading signature and none carried
 * enough detail to answer the question its own title asked. Each entry here
 * replaces that stub with structure specific to the route.
 *
 * Two of them already held real editorial work: the FAQ and the documentation
 * index. Those are extended rather than replaced — the existing questions and
 * answers are kept, and further sections are added around them.
 *
 * The claim discipline is unchanged: ZylForge Engineering is in development,
 * ZylCode is planned, Learn is an educational preview, and Services are
 * human-delivered work that begins with a written scope review. The Job Pack
 * builder runs entirely in the browser and submits nothing. Nothing on these
 * pages promises a released capability, a certification, an audit result, a
 * price, a lead time, a release date or a service level, and the three legal
 * pages say plainly that they have not been legally reviewed.
 */
import type { PageContent } from "../types";

export const informationDepth: PageContent[] = [
  {
    path: "/developers/",
    title: "What a developer integration would need first.",
    eyebrow: "Developers · Integration entrypoint",
    description:
      "The versioned contract, documented boundary, reproducible result, error model and deprecation policy an integration would require — and the interfaces that are not published yet.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "The developer support position today",
        body: "There is no public API, no software development kit, no Model Context Protocol server and no developer support channel published by this site. That is the current position, and it is stated first because a developer page that implied otherwise would waste the time of the person reading it.",
        paragraphs: [
          "The engineering repository contains geometry and file-processing work, and this website describes a product direction. Neither of those is an integration surface. A direction is a description of intended work; an interface is a versioned contract with a stated behaviour, and the two are not interchangeable.",
          "Public developer support is still being established. There is no published changelog to follow, no package to install, no token to request and no sandbox to call. A person arriving here with an integration in mind should leave knowing what would have to exist before an integration was possible, rather than with a link that does not work.",
        ],
        items: [
          "No public API endpoint is published",
          "No SDK or client library is published",
          "No MCP server or tool contract is published",
          "No developer support channel is published",
        ],
      },
      {
        heading: "What a versioned contract has to specify",
        body: "An integration is a promise between two pieces of software. For that promise to be keepable, the interface has to state its version, its inputs, its outputs and the conditions under which it behaves differently.",
        paragraphs: [
          "A version identifier is not decoration. It is the thing that lets a caller say which behaviour it was written against, and lets a provider say which behaviour changed. An interface without a version cannot be depended on, because there is no way to describe what a caller relied on when something moves.",
          "Alongside the version, a contract has to name the data types it accepts, the units it expects, the ranges it considers valid and the result it returns. Where a value is optional, the contract must say what the absence means, because 'not supplied' and 'supplied as zero' are different instructions with different consequences.",
          "For engineering data the units question is not pedantic. A millimetre and an inch are both plausible inputs to the same field, and an interface that does not require the unit to be stated is an interface that will eventually be used ambiguously. A contract that leaves that open is not finished.",
        ],
        items: [
          "Interface version, and what it applies to",
          "Accepted input types, units and ranges",
          "Returned result and its stated meaning",
          "Behaviour when a value is absent",
        ],
      },
      {
        heading: "Drawing a boundary you can document",
        body: "A documented boundary says where one system stops and another begins, and what crosses between them. Without it, an integrator cannot tell what they are responsible for and what the interface guarantees.",
        paragraphs: [
          "The boundary has to name the process that runs, the machine it runs on, and what it reads or writes outside itself. A local operation and a network call are different propositions: one keeps data on the machine, the other sends it somewhere. An integrator needs to know which they are calling before they call it.",
          "The boundary also has to state what the interface does not do. An interface that converts geometry does not validate a design. An interface that reports a result does not certify it. Writing those exclusions down is part of documenting the boundary, not a caveat appended afterwards.",
          "Until a boundary is documented and enforced, an integration rests on assumption. The honest position for this site is that no such boundary is published, and therefore no integration should be planned against it.",
        ],
      },
      {
        heading: "Reproducibility as the minimum bar",
        body: "An integration result that cannot be reproduced is not a result an integrator can build on. Reproducibility means the same input, the same version and the same environment produce the same observable outcome.",
        paragraphs: [
          "That requires three things to be recorded: the version of the software, the platform it ran on, and the exact input that was supplied. A screenshot of an output, a description of a workflow, or a figure quoted from a document do not meet the bar, because none of them can be re-run.",
          "Failure cases belong in the same record as successes. An interface documented only where it works is documented incompletely, because the behaviour an integrator most needs to predict is what happens when the input is wrong, the resource is missing or the operation is unsupported.",
          "A reproducible record is what makes a claim about an interface checkable by someone who was not present when it was made. That is the standard this site would have to meet before it described an integration as available.",
        ],
      },
      {
        heading: "An error model is part of the interface",
        body: "How an interface fails is as much a part of its contract as how it succeeds. An error model names the conditions an integrator can expect and the information each one carries.",
        paragraphs: [
          "A useful error model distinguishes a malformed request from an unsupported operation from a resource that was not found. Those are different problems with different remedies, and collapsing them into one generic failure forces the caller to guess. Guessing is how an integration retries something that will never succeed.",
          "The model also has to say what is safe to retry. An operation that has no side effect may be retried; an operation that changes state may not. If the interface does not distinguish them, the caller cannot know, and a transient failure can become a duplicated action.",
          "Error messages should describe the condition rather than the internals of the implementation. A message that leaks a stack trace or a filesystem path is both unhelpful and a disclosure risk. No error model is published today, because there is no interface for it to describe.",
        ],
      },
      {
        heading: "Deprecation policy before adoption",
        body: "A deprecation policy states how a working interface is retired and how much notice a caller receives. It matters before adoption, not after, because it is the term that determines whether an integration is a short-lived experiment or a maintained dependency.",
        paragraphs: [
          "A usable policy names the notice period, the mechanism by which a change is announced, and whether an old version continues to work during the transition. Without those, an integrator is exposed to a silent break, which is the failure mode that costs the most and is hardest to attribute.",
          "Deprecation is also a question of evidence. Saying that a version will be supported for a period is a commitment, and a commitment requires someone accountable for keeping it. That is why a policy cannot be published as an aspiration: it has to be tied to a named owner and a stated date.",
          "Until a product has a release cadence, there is nothing to deprecate. The policy is listed here because an integrator should ask for it before writing code, and because its absence is a reason to wait rather than a reason to proceed carefully.",
        ],
      },
      {
        heading: "What an integration enquiry should contain",
        body: "An enquiry about a future integration is most useful when it describes the problem rather than the proposed solution. The details below are the ones that let a reader judge whether an interface would ever fit.",
        paragraphs: [
          "State the target platform and the language or runtime the integration would run in. State the input the integration would receive and the output it would need to produce, with units. State whether the operation is expected to run locally or to call a remote service, because that distinction changes the data boundary entirely.",
          "Describe the failure the integration would have to survive, and what the correct behaviour would be when it occurs. A request that names only the happy path leaves the most important half of the contract unspecified.",
          "Do not send credentials, private keys, proprietary models or confidential source in an initial message. Describe the shape of the data rather than attaching it. The contact page explains what a first message should and should not carry, and no developer support channel is published yet.",
        ],
      },
      {
        heading: "The interfaces that are not published yet",
        body: "It is worth listing, plainly, the surfaces a developer might look for and will not find here. Naming the absences is more useful than leaving them to be discovered one failed request at a time.",
        items: [
          "HTTP or local API endpoints — not published",
          "Client libraries or SDKs — not published",
          "An MCP server or tool contract — not published",
          "Schema files or migration rules — not published",
          "Package registry entries — not published",
          "Changelog or version history — not published",
          "Sandbox or test credentials — not published",
        ],
        paragraphs: [
          "Each of these would require a versioned contract, a documented boundary and a reproducible result before it could be published honestly. None of them has that today, and this site will not list a surface it cannot describe.",
          "Where a repository contains engineering code, that code is a working record, not a distribution. The presence of source in a repository does not establish a supported interface, a stable schema or a compatibility guarantee.",
        ],
      },
      {
        heading: "Where an integration would sit in the workflow",
        body: "An interface is only useful in relation to the work around it. Before a contract is written, it helps to say which step of a workflow the integration would occupy and what it would receive from the step before it.",
        paragraphs: [
          "Consider a workshop that receives a drawing, extracts the parts it needs, orders material and cuts it. An integration could sit at any of those points: reading the drawing, producing a cut list, checking a revision, or reporting a result back. Each position implies a different input, a different output and a different failure mode.",
          "The position also decides who owns the result. An interface that reads a drawing and proposes a cut list produces a suggestion; an interface that writes a cut list into a purchasing system produces a commitment. The second is a different class of operation, and it needs a different level of permission and review.",
          "Writing the position down is what turns a vague integration idea into a testable one. Without it, the interface has no defined boundary, and a boundary that is not defined cannot be documented or enforced.",
        ],
      },
      {
        heading: "Questions a reviewer would ask about an integration",
        body: "A review of a proposed integration asks the same questions a review of any interface asks. The list below is what a reader should be able to answer before an interface is built.",
        items: [
          "Which step does it occupy, and what does it receive?",
          "What does it produce, and who owns that output?",
          "Where does it run, and what crosses the boundary?",
          "How does it fail, and what is safe to retry?",
          "What version does it target, and how is that version retired?",
          "What does it deliberately not do?",
        ],
        paragraphs: [
          "The last question is often the hardest to answer, and it is the one that prevents the most trouble. An interface that is unclear about its exclusions will be used for something it was never designed to do, and the failure will be attributed to the wrong component.",
          "A reader who can answer all six has a specification. A reader who cannot has an idea, which is a fine place to start but not a fine place to stop.",
        ],
      },
      {
        heading: "What would make an interface worth depending on",
        body: "An interface is worth depending on when the cost of changing it is lower than the cost of working around it. That is a judgement about maintenance, not about features.",
        paragraphs: [
          "A feature-rich interface that changes without notice is worse than a small one that does not. The value comes from stability, documentation and a predictable failure model, which are the unglamorous properties that make an integration survivable over time.",
          "This is why the site states requirements rather than announcing an interface. A published interface without those properties would transfer risk to the integrator, and the integrator would have no way to see it coming.",
          "Until the requirements above are met, the honest position is that no interface here is worth depending on, and none is offered. That is a statement about readiness, not about intent.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes requirements for an integration, not an integration. It makes no claim that any interface exists, and it should not be read as a roadmap with dates attached.",
        paragraphs: [
          "It does not establish that a public API, an SDK, an MCP server, a daemon, a schema or a developer support channel is available, planned for a specific release, or compatible with any particular platform or language.",
          "It does not establish performance, throughput, accuracy, security properties or a service level. Those would each require a reproducible record on a named version before they could be stated at all.",
          "It does not establish a release date or a support commitment. Engineering is in development, ZylCode is planned, and neither has a published integration surface. A reader who needs something to install today will not find it here.",
          "It does not establish that an enquiry will receive a technical response. Public developer support is still being established, and this site does not operate a developer support channel.",
        ],
        links: [
          ["Prepare a technical enquiry", "/contact/"],
          ["What a release record would show", "/releases/"],
          ["How evidence is described here", "/evidence/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/contact/",
    title: "An enquiry that prepares a draft, not a message.",
    eyebrow: "Contact · Enquiry preparation",
    description:
      "What an enquiry here can and cannot achieve: it prepares a local draft and opens your own email client, and it does not submit, create an account, issue a reference or start a timer.",
    status: "UNVERIFIED",
    action: "/faq/",
    form: "contact",
    sections: [
      {
        heading: "What an enquiry here can and cannot achieve",
        body: "An enquiry on this site prepares text. It assembles what you type into a draft you can review, copy or open in your own email client, and that is the whole of it. Nothing is transmitted to a server, because this website has no submission endpoint.",
        paragraphs: [
          "It cannot create an account, because this site has no accounts. It cannot produce a reference number, because there is no system assigning one. It cannot start a response timer, because no one is notified that a draft exists. A draft that has not been sent is invisible to everyone but you.",
          "That is a deliberate limit rather than an unfinished feature. A form that accepted a submission would need a reviewed server contract, a mailbox that is actually monitored, a retention decision and a failure path for when delivery does not happen. Until those exist, a form that quietly discarded a message would be worse than one that never accepted it.",
        ],
        items: [
          "The form prepares a draft in your browser",
          "You copy it, save it, or open it in your email client",
          "Nothing is submitted and no record is created",
          "No reference number and no response timer exists",
        ],
      },
      {
        heading: "The information that makes a reply possible",
        body: "If you do send your draft by email, the reply depends on what the message contains. A short message with the right facts is more useful than a long one without them.",
        paragraphs: [
          "Say who you are and what role you are writing in, because a supplier, a student and a workshop owner need different answers to the same question. Say what you want to happen, in one or two sentences, before explaining the background.",
          "Say what you already have. A drawing with a revision, a part in hand, a rough sketch or nothing at all are four different starting points, and naming which one applies saves a round trip. Say when you need an answer and what that date depends on, even if the date is soft.",
          "Finally, say what you have already tried. If you searched the documentation and did not find a page, that is useful information, because it tells a reader whether the gap is in your understanding or in what the site has published.",
        ],
      },
      {
        heading: "What should not be sent in a first message",
        body: "An initial enquiry should describe a situation, not transfer the material behind it. The list below names the categories to leave out until a channel is agreed with a person.",
        items: [
          "Passwords, API keys or access tokens",
          "Confidential drawings, models or source code",
          "Personal identity documents or financial details",
          "Other people's personal data",
          "Anything you are not free to share",
        ],
        paragraphs: [
          "If a conversation needs a drawing, the drawing is shared later, through a route that both sides have agreed and that has a stated purpose. Sending it in a first message assumes a confidentiality arrangement that does not exist yet, because an email that has been sent cannot be unsent.",
          "The same reasoning applies to personal data. A message that names a customer, a colleague or a student creates a record about someone who did not choose to be in it. Describe the category of person involved rather than identifying them.",
        ],
      },
      {
        heading: "How the draft is prepared and where it goes",
        body: "The form validates the fields it needs, assembles the text and places it where you can see it. Everything happens in the browser tab you already have open.",
        paragraphs: [
          "The text stays in page memory. If you reload the page or close the tab, it is gone, because nothing was written anywhere it could survive. That means the draft is not a saved draft in the way a document editor would understand the term.",
          "If you choose to open an email draft, your own mail application composes a message from that text and hands it to you. You are the one who decides whether to send it, and the message leaves from your account, not from this site. The privacy notice describes the same boundary from the legal side.",
        ],
      },
      {
        heading: "Why there is no reference number or timer",
        body: "A reference number and a response timer are both promises. Each says that something has been received, recorded and accepted into a process. This site can make neither promise.",
        paragraphs: [
          "A reference number implies a queue, a record and someone who will look it up. A timer implies an obligation to respond within it. Both would be fabrications here, because there is no intake system, no monitored mailbox published on this site and no service level to measure against.",
          "This matters more than it might appear. A person who receives a reference number reasonably assumes their request is being handled. If the number was generated by a form with no backend, the assumption is false, and the person may wait for a reply that was never going to arrive.",
        ],
      },
      {
        heading: "Choosing the right route for a question",
        body: "Different questions belong on different pages, and starting in the right place produces a better answer. The list below maps a question to the route that addresses it.",
        items: [
          "A fabrication brief or document request — the Job Pack route",
          "A question about scope, cost or timing — the quote request route",
          "A general or partnership question — this contact route",
          "A question already answered on the site — the FAQ",
          "A question about documentation — the documentation index",
        ],
        paragraphs: [
          "The Job Pack route is the right starting point when the question concerns a specific fabrication job, because it collects the inputs a reviewer would ask for anyway. The quote route is for a scope conversation. Using this page for either is not wrong, but it produces a slower reply.",
          "For anything already answered publicly, the FAQ and the documentation index are faster than a message. If the answer there is unclear, saying which page you read and what remained unclear is genuinely helpful.",
        ],
      },
      {
        heading: "What a useful first message contains",
        body: "The example below is illustrative. It is not a real enquiry and it does not describe a real person or project; it exists to show the level of detail that produces a useful reply.",
        paragraphs: [
          "A workshop writes that it fabricates stainless steel handrails and has been asked to quote for twelve identical units. It has a dimensioned drawing with a revision identifier, but the material grade is not specified and the finish is described only as 'as welded'. It wants to know whether the brief is complete enough to review, and it needs an answer within a fortnight because the main contractor is waiting.",
          "That message takes a minute to write and gives a reader three things: the work, the gap and the constraint. It does not attach the drawing. It does not name the contractor. A reply to it can be specific, because the question is specific.",
        ],
      },
      {
        heading: "What happens after you send your own email",
        body: "Once a message leaves your account, it is an ordinary email. What happens to it depends on arrangements that are not published on this site.",
        paragraphs: [
          "There is no published mailbox that is guaranteed to be monitored, no stated retention period for correspondence and no documented handling process. A delivery arrangement would need to be reviewed and stated before this site could claim any of those things.",
          "Until then, the honest position is that sending an email is a normal human act with the normal uncertainties. If a reply does not arrive, nothing has failed in a system, because no system was involved. That is the limit of what this page can promise, and it is stated rather than implied.",
        ],
      },
      {
        heading: "Who reads a message, and who does not",
        body: "A message sent from this site arrives as ordinary email. Whether it reaches a person who can answer depends on arrangements that are not published here.",
        paragraphs: [
          "There is no published support roster, no stated triage process and no guarantee that a given topic has a reader. A message about a fabrication brief and a message about a partnership reach different people, if they reach anyone at all.",
          "That uncertainty is worth stating because it changes how a sender should write. A message that can be understood without a follow-up question has a better chance of being answered than one that requires a conversation to become legible.",
          "It is also why this site does not claim a support channel. A channel implies a reader, a queue and an obligation. None of those is published, so none should be assumed.",
        ],
      },
      {
        heading: "How to describe a problem without sending it",
        body: "Most enquiries can be made useful without attaching anything. The technique is to describe the problem in terms of its shape rather than its content.",
        paragraphs: [
          "Instead of attaching a drawing, describe what the drawing contains: an overall length, a hole pattern, a bend, a material and a finish. A reader can often tell from that description whether the question is answerable, without ever seeing the file.",
          "Instead of quoting a customer's specification, describe what the specification requires: a tolerance, a standard, a test. The requirement is usually the useful part, and it can be stated without reproducing a document that may not be yours to share.",
          "If the problem genuinely cannot be described without the material, say so and ask how to share it. That is a better first message than an attachment, because it lets both sides agree on a channel before anything sensitive moves.",
        ],
      },
      {
        heading: "Writing in a second language, or from a phone",
        body: "Many useful enquiries are written quickly, on a phone, in a language that is not the writer's first. That is not a problem, and a reply is not withheld for it.",
        paragraphs: [
          "Short sentences are easier to answer than long ones. If a message is hard to compose, three short lines stating who you are, what you need and when you need it will reach a reader more reliably than a paragraph of careful prose.",
          "It is fine to say that a drawing is not available, that a term is unfamiliar, or that you are not sure what to ask. Naming the uncertainty is more useful than guessing at the vocabulary, because a reader can work with a stated gap.",
          "The one thing worth avoiding is a message that is only a greeting. A greeting with no request cannot be answered, and it costs a round trip to establish what was wanted. Say what you need, however briefly.",
        ],
      },
      {
        heading: "What a first reply would try to establish",
        body: "If a message is answered, the first reply is usually about scope rather than about a solution. That is normal, and it is a sign the message was specific enough to raise a real question.",
        paragraphs: [
          "A first reply would typically confirm what was understood, ask about the gaps, and say what would need to be decided before a next step. It is a conversation, not a quotation, and it does not commit either side.",
          "This is the same pattern the quote route describes, applied to a general question. The difference is that a general question may not lead to a scope conversation at all, because the answer may be a page on this site or a statement that the topic is unsettled.",
          "A reader should not read silence as rejection. There is no published support obligation here, and a message that is not answered has not been refused. It simply has not been answered.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes how an enquiry draft is prepared and what a useful message contains. It does not describe a support service, and it does not promise a response.",
        paragraphs: [
          "It does not establish that a message will be received, read or answered, or within any period. It does not establish a support channel, a ticket system or a contact address that is monitored.",
          "It does not establish that this site stores, processes or retains anything you type. The technical position is that it does not, and the privacy notice states the same thing in the form a notice conventionally uses.",
          "It does not establish confidentiality for anything you choose to send. An email is not a secure channel, and a first message should describe a situation rather than transfer the material behind it.",
          "It does not establish that this site is a channel for anything time-sensitive. A message that needs an answer today should not be routed through a form that prepares a draft, because a draft that is not sent reaches no one.",
          "It does not establish that the address you send to will remain the same. No contact address is published here, and a reader who obtained one elsewhere should confirm it rather than assume it is current.",
        ],
        links: [
          ["Prepare a fabrication brief instead", "/request-job-pack/"],
          ["Read questions already answered", "/faq/"],
          ["The plain-language privacy summary", "/privacy/"],
          ["The formal privacy notice", "/legal/privacy/"],
        ],
      },
    ],
  },
  {
    path: "/request-quote/",
    title: "A quote request is a scope conversation.",
    eyebrow: "Request quote · Scope conversation",
    description:
      "What a quote request is and is not: it opens a scope conversation rather than placing an order, and no price, acceptance reference or submission is produced on this page.",
    status: "UNVERIFIED",
    action: "/services/how-it-works/",
    form: "quote",
    sections: [
      {
        heading: "What a quote request is, and is not",
        body: "A quote request is the start of a conversation about scope. It tells a reader what you need, what you already have and what is still undecided, so that a person can judge whether the work is something they can responsibly take on.",
        paragraphs: [
          "It is not an order. Nothing on this page accepts a commission, reserves capacity or creates an obligation on either side. A request that has been prepared is a description, not a commitment, and no work begins because a form was filled in.",
          "It is not a price. This page does not calculate a figure, and it does not present a range as if it were one. A price belongs in a written quotation that follows a scope review, and it is only meaningful once the deliverable, the quantity and the acceptance criteria are fixed.",
          "It is also not a queue position. There is no published capacity, no booking system and no order of precedence. A request prepared today does not reserve anything for tomorrow.",
        ],
      },
      {
        heading: "What a reviewable request contains",
        body: "A request becomes reviewable when a reader can understand the work without asking a follow-up question. The list below is what that takes.",
        items: [
          "The intended use of the part or document",
          "The inputs that exist, and their revision",
          "Units, stated explicitly",
          "Material, quantity and process where they are fixed",
          "The deliverable you want to receive",
          "The date you need it, and what that date depends on",
        ],
        paragraphs: [
          "The intended use matters because it sets the tolerance. A bracket that locates a panel and a bracket that covers a gap can be the same drawing with different requirements, and the requirement is what decides how much care the work needs.",
          "The inputs matter because a reviewer can work with almost anything, including a photograph of a broken part, as long as they know which it is. What a reviewer cannot work with is an input that has been assumed to be something it is not.",
        ],
      },
      {
        heading: "Why no price is generated on this page",
        body: "Prices depend on scope, and scope is not known until a person has read the request. A number produced before that reading would be a guess presented with the authority of a quote.",
        paragraphs: [
          "A published or automatically generated figure would also be a commitment. If a site displays a number, a visitor reasonably treats it as an offer, and an offer that was never intended cannot be honoured or withdrawn cleanly. The pricing page explains this position at length.",
          "The honest alternative is to describe what determines a price without naming one. Scope, quantity, input quality, deliverable type and timing all move a figure, and a request that addresses them makes the eventual conversation shorter.",
        ],
      },
      {
        heading: "Describing the deliverable you need",
        body: "The deliverable is the thing you actually want to receive, and naming it precisely is the single most useful thing a request can do.",
        paragraphs: [
          "A drawing, a bill of materials, a cut list, a fabrication sequence and a review note are different documents for different readers. A request that asks for 'documentation' leaves the most consequential decision open, because each of those deliverables represents a different amount of work and a different review.",
          "If you are not sure which deliverable fits, describe what the recipient has to do with it. A cut list goes to whoever orders material; a fabrication sequence goes to whoever builds the part; a review note goes to whoever signs it off. Working backwards from the reader usually identifies the document.",
        ],
      },
      {
        heading: "Stating the inputs you already have",
        body: "A request should describe its inputs precisely enough that a reviewer can tell what is settled and what is not.",
        paragraphs: [
          "A drawing with a revision identifier, a dimensioned sketch, a measured part and a verbal description are four different inputs, and each carries a different level of confidence. Say which one you have, and if a drawing has no revision, say that too, because an unversioned drawing is workable but a drawing assumed to be current is not.",
          "If the part exists and can be measured, measurements taken from it are often more trustworthy than a drawing that has been copied several times. Saying that a physical part is available changes how a reviewer would approach the job.",
        ],
      },
      {
        heading: "Recording the unknowns honestly",
        body: "Every real request has gaps. A request that names them is stronger than one that fills them with plausible guesses, because a guess written into a brief becomes an assumption nobody questions.",
        paragraphs: [
          "If the material is not yet chosen, write that. If the finish is undecided, write that. If the quantity is a one-off that might become a run, write that too, because the difference between a single part and the first of a run changes the cutting strategy, not just the total.",
          "The reason is not bureaucratic. An unknown that is visible can be resolved by asking. An unknown that has been silently replaced by an assumption is discovered later, usually when the material is already cut.",
        ],
      },
      {
        heading: "What happens after a human reads the request",
        body: "A request is read by a person, and that reading is where scope begins to firm up. The sequence below describes what a scope review would cover; it is a description of a process, not a promise of one.",
        paragraphs: [
          "A reviewer would confirm what the deliverable is, check that the inputs support it, and identify the questions that need answering before any figure is meaningful. Where a request is missing something, that gap is the first thing raised.",
          "Only after scope is agreed would a written quotation follow. That quotation would state the deliverable, the assumptions it rests on, the acceptance criteria and the terms. A request prepared here is the input to that conversation, not a substitute for it.",
        ],
      },
      {
        heading: "Preparing the same brief for a Job Pack",
        body: "If the work is a fabrication job, the Job Pack route collects the same information in a more structured way and produces a brief you can keep.",
        paragraphs: [
          "The builder runs entirely in the browser and submits nothing, exactly as this page does. The difference is shape: the Job Pack produces a single document describing the job, which is useful whether you send it to a reviewer or use it to brief a workshop yourself.",
          "Using one route rather than the other is not a decision with consequences. A request prepared here can be expanded into a Job Pack, and a Job Pack can be sent with a note. Both exist to make the first conversation shorter.",
        ],
      },
      {
        heading: "What a reviewer does with a partial request",
        body: "Most requests are partial. A reviewer's first job is to separate what is missing because it is unknown from what is missing because it was overlooked.",
        paragraphs: [
          "An unknown is a normal part of a job. A material grade that has not been chosen, a finish that is undecided or a quantity that depends on a customer decision are all legitimate states. They are recorded and carried forward.",
          "An omission is different. A missing unit, a drawing with no revision or a deliverable that was never named are gaps that will need to be filled before anything can be priced. A reviewer would raise those first, because they block progress.",
          "Telling the two apart is what makes a request reviewable. A partial request that names its gaps is more useful than a complete-looking one that hides them.",
        ],
      },
      {
        heading: "The difference between a request and a specification",
        body: "A request describes what you want to happen. A specification states what the result must satisfy. They are related, but a request is not a specification, and treating one as the other causes problems.",
        paragraphs: [
          "A specification usually carries tolerances, standards and acceptance criteria that someone has decided. If those exist, include them. If they do not, say that they do not, because a reviewer should not invent them on your behalf.",
          "Where a specification is missing, a reviewer can help identify what needs deciding. That is part of the scope conversation, and it is often the most valuable part, because an undecided requirement is the thing most likely to cause rework later.",
          "A request that asks for a specification is therefore perfectly reasonable. It is a different question from what something costs, and it is often the question that has to be answered first.",
        ],
      },
      {
        heading: "Keeping a copy of what you prepared",
        body: "A prepared request is a document, and it is worth keeping. What you keep depends on what the form gave you.",
        paragraphs: [
          "If you copy the draft or save it as a file, you have a record of what you asked. That record is useful later, because it shows what was known at the time and which questions were still open when the request was made.",
          "If you only open an email draft and send it, your sent mail is the record. That is sufficient, but it is worth noting that the form itself retains nothing, so the copy in your mail client is the only one that exists.",
          "Keeping the request also makes a later revision easier. When a drawing changes or a quantity is confirmed, the previous request shows what moved, which is the same revision discipline the engineering pages describe for drawings themselves.",
        ],
      },
      {
        heading: "Who should be named on a request",
        body: "A request works better when it names the people whose decisions it depends on. That is not bureaucracy; it is what makes the request answerable.",
        paragraphs: [
          "Name the person who can confirm the drawing revision, the person who decides the material or finish, and the person who signs off the result. Where one person holds all three roles, say so, because that is useful information about how quickly a decision can move.",
          "If a decision sits with a customer rather than with you, say that too. A requirement that depends on an external party is a different risk from one that depends on your own team, and a reviewer plans around it differently.",
          "Do not include personal data beyond what the conversation needs. A role and a responsibility are enough; a full name and contact details belong in a channel that has been agreed, not in a first request.",
        ],
      },
      {
        heading: "What makes a request slow to answer",
        body: "Some requests take longer to answer than others, and the reasons are usually structural rather than personal. The list below is what most often delays a response.",
        items: [
          "A deliverable that is described in general terms rather than named",
          "Units that are not stated, or that change between sections",
          "A drawing whose revision is unknown or ambiguous",
          "A date that is fixed without saying what it depends on",
          "A question that mixes several separate jobs into one",
        ],
        paragraphs: [
          "Each of these forces a clarifying exchange before any work can be scoped. That exchange is not wasted, but it does add a round trip, and a request that anticipates it is answered sooner.",
          "The last item is the most common. A message that asks about three parts with different requirements is three requests, and separating them lets each be scoped on its own terms rather than against an average that fits none of them.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes what a quote request is and how to make one reviewable. It does not quote, order, accept or reserve anything.",
        paragraphs: [
          "It does not establish a price, a range, a lead time, a delivery date or a service level. None of those exists before scope is agreed, and none is generated by this page.",
          "It does not establish that a request has been received. The form prepares a draft; nothing is submitted to a server, and no reference number or acceptance confirmation is issued.",
          "It does not establish that any work is available or that capacity exists to perform it. Services are human-delivered work that begins with a written scope review, and that review is where scope, terms and timing would be settled.",
          "It does not establish that the deliverable you describe is one that can be produced, or that the inputs you have are sufficient. Both are questions a scope review would answer, and neither is answered by preparing a request.",
          "It does not establish that a quotation would follow, or how long one would take. There is no published process with stages and timeframes, only a description of the sequence a quotation would belong to.",
          "It does not establish that the terms of any engagement have been reviewed. The terms page states plainly that it has not been legally reviewed, and an engagement would require terms that had been.",
        ],
        links: [
          ["Build a structured fabrication brief", "/request-job-pack/"],
          ["How the service sequence works", "/services/how-it-works/"],
          ["Why no price list is published", "/pricing/"],
          ["Questions already answered", "/faq/"],
        ],
      },
    ],
  },
  {
    path: "/pricing/",
    title: "Why no price list appears here.",
    eyebrow: "Pricing · Commercial position",
    description:
      "Why this site publishes no price for unreleased software or scoped services, how a price would be established for human-delivered work, and what would have to be true first.",
    status: "UNVERIFIED",
    action: "/request-quote/",
    sections: [
      {
        heading: "The commercial position on this site",
        body: "No price appears anywhere on this website. There is no price list, no plan comparison, no checkout and no automatic rate. That is a deliberate position rather than a page that has not been written yet.",
        paragraphs: [
          "The site sells nothing directly. It has no payment processing, no cart and no subscription. The human-delivered services begin with a written scope review, and the software products are not released. Neither of those situations has a number that could be published honestly.",
          "A visitor who arrived expecting a price should leave understanding why there is not one, and what would have to change before there was. That is more useful than a figure that looks authoritative and is not.",
        ],
        items: [
          "No software plan prices are published",
          "No service rate card is published",
          "No checkout or payment processing exists",
          "Timing and terms are agreed after a scope review",
        ],
      },
      {
        heading: "Why a published number would be a fabrication",
        body: "A published price is a statement that a specific thing costs a specific amount. For that statement to be true, the thing has to exist, be scoped and be offered.",
        paragraphs: [
          "For unreleased software, none of those conditions holds. A price would be a commitment about a product whose features, platform support and distribution are all still under review. Publishing one would not be an estimate; it would be an invented term.",
          "For scoped services, a published number would imply that any job matching a broad category costs the same. That is not how this work behaves. Two fabrication briefs of the same apparent size can differ substantially in effort depending on the input quality and the deliverable.",
          "There is a third reason, and it is the simplest: a number on a page is treated as an offer. An offer creates expectations about acceptance, availability and terms. None of that is intended here.",
        ],
      },
      {
        heading: "How pricing would be established for scoped work",
        body: "For human-delivered work, a price would be established in a sequence rather than announced. The steps below describe that sequence; they do not describe a service that is currently accepting orders.",
        paragraphs: [
          "A request would be read and the scope agreed. The deliverable would be named, the inputs confirmed, and the assumptions written down. Then a written quotation would follow, stating the deliverable, the assumptions, the acceptance criteria and the terms.",
          "Only at that point would a figure be meaningful, because only then would there be a defined thing to price. A quotation is specific to a request. It is not a rate card, and it does not transfer to a different job.",
          "Timing follows the same logic. A date would be agreed in the same conversation as the scope, and it would depend on the inputs being complete and the deliverable being fixed. A turnaround published without those conditions would be a promise the work cannot keep.",
        ],
      },
      {
        heading: "What a scope review must fix before a figure exists",
        body: "A figure cannot be established until several things are decided. The list below is what has to be settled first.",
        items: [
          "The deliverable, and the reader it goes to",
          "The inputs, and their revision",
          "Units, material, quantity and process",
          "The acceptance criteria and who reviews",
          "The assumptions the work rests on",
          "The date, and what it depends on",
        ],
        paragraphs: [
          "Each of these changes the work. A deliverable that goes to a fabricator and one that goes to a design authority represent different levels of checking. An input that is a controlled drawing and one that is a photograph represent different levels of reconstruction.",
          "A quotation that omitted any of these would be pricing a different job from the one requested. That is why the sequence is scope first and figure second, and why a figure produced before the sequence is complete would be unreliable.",
        ],
      },
      {
        heading: "Why software entitlements are not priced yet",
        body: "ZylForge Engineering is in development and ZylCode is planned. Learn is an educational preview. None of those states supports a published entitlement price.",
        paragraphs: [
          "A software price implies a product you can obtain, a licence you can accept and support you can rely on. A product in development has none of those in place, and a product that is planned has not begun to. Pricing something that cannot be obtained would describe a transaction that cannot occur.",
          "It also implies a decision about packaging that has not been made. Whether a future product would be licensed, subscribed or provided another way is a question that follows a release, not one that precedes it. Publishing a price now would be inventing the answer.",
        ],
      },
      {
        heading: "What would have to be true before a price appeared",
        body: "The conditions below are the ones that would have to hold before a figure could honestly appear on this page. They are stated as conditions, not as a schedule.",
        paragraphs: [
          "For software: a released, versioned build; a defined licence and its terms; a support position; and an approved commercial decision with a named owner. Until a product can be obtained, there is nothing to price.",
          "For services: agreed scope, a written quotation process, defined acceptance criteria and a reviewed set of terms. Those exist in outline; they are not published, and no service rate is offered on this site.",
          "There is no date attached to either set of conditions, because attaching one would create the commitment this page exists to avoid. When a price appears here, it will appear with the conditions it rests on.",
        ],
      },
      {
        heading: "What a pricing enquiry should describe",
        body: "A request about cost is most useful when it describes the work rather than asking for a number. The quote route collects what a reviewer needs.",
        paragraphs: [
          "Describe the deliverable, the inputs, the quantity and the date. State which parts are fixed and which are still open. If you have a budget constraint, saying so is legitimate and helps a reviewer judge whether a scope is realistic, but it is not the same as asking for a discount.",
          "Do not expect a figure in reply to a first message. The first reply is more likely to be a question, because the gaps in a request are usually what determine the effort. A short exchange about scope produces a better quotation than a long message without one.",
        ],
      },
      {
        heading: "Reading the absence of a price correctly",
        body: "The absence of a price is information, but it should be read precisely. It does not mean the work is free, and it does not mean the work is unavailable.",
        paragraphs: [
          "It means no figure has been established, because no scope has been agreed. That is the same position a workshop would take before seeing a drawing: the job may be straightforward, but the price depends on the drawing.",
          "It also does not mean the terms are negotiable in an unusual way. It means they do not exist yet in a publishable form. The terms page describes what the site does and does not establish, and the limitations page lists the boundaries in one place.",
        ],
      },
      {
        heading: "Why a budget is not the same as a price",
        body: "A budget is what you are able to spend. A price is what a specific scope costs. They are different facts, and a request that states a budget is not asking for that number back.",
        paragraphs: [
          "Stating a budget is useful, because it tells a reviewer whether a proposed scope is realistic. A scope that cannot be delivered within a budget is better identified early than after a quotation has been prepared.",
          "It is not, however, a way to obtain a figure. A budget does not define the work, and a quotation has to price the work rather than the budget. Two jobs with the same budget and different scopes do not cost the same.",
          "Where a budget is tight, the honest response is usually a conversation about scope: which parts of the work are essential, which could be deferred and which could be done by someone else. That is more useful than a discount on a scope that has not been reduced.",
        ],
      },
      {
        heading: "What changes the effort in a scoped job",
        body: "Effort in this kind of work is driven by the inputs and the deliverable more than by the apparent size of the part. The list below is what moves it.",
        items: [
          "Whether a controlled drawing exists or must be reconstructed",
          "Whether units, material and quantity are settled",
          "How many distinct parts and revisions are involved",
          "What the deliverable is, and who reviews it",
          "How many review cycles are expected",
          "Whether the work depends on decisions outside your team",
        ],
        paragraphs: [
          "A single part with a controlled drawing and a named deliverable can be a short job. The same part with no drawing, an undecided material and a deliverable that has not been chosen is a longer one, and the difference is not in the part.",
          "This is why the site describes what determines a price rather than naming one. The determinants are stable; the figures are not, and publishing a figure would hide the variables that actually matter.",
        ],
      },
      {
        heading: "How to compare two quotations honestly",
        body: "A quotation is only comparable to another when both describe the same deliverable, the same inputs and the same assumptions. Comparing totals alone is how a cheaper quote turns out to be the more expensive one.",
        paragraphs: [
          "Two quotations for the same job may differ because one assumes a clean drawing and the other assumes reconstruction, because one includes review and the other does not, or because one names assumptions the other leaves out. The total is the last thing to compare, not the first.",
          "Read the assumptions before the figure. An assumption that the drawing is current, that the material is available or that no revisions are expected is a condition, and a quotation that carries more conditions is not necessarily cheaper once they are priced in.",
          "This site does not publish a rate to compare against, so the guidance here is general. It applies to any quotation you receive, from anyone, including one that might follow a request prepared here.",
        ],
      },
      {
        heading: "What a quotation would have to state",
        body: "A quotation that can be relied on states its scope and its conditions. The list below is what a reader should look for before accepting one, from any source.",
        items: [
          "The deliverable, named precisely",
          "The inputs it assumes, and their revision",
          "The assumptions it rests on",
          "The acceptance criteria and the reviewer",
          "What is excluded",
          "The validity period and the terms",
        ],
        paragraphs: [
          "The exclusions are the part most often skimmed and most often missed. A quotation that does not state what it excludes leaves a reader to assume everything is included, and that assumption is usually wrong.",
          "This site publishes no quotation, so this list is guidance rather than a description of a document that exists. It is included because a reader preparing a request is also preparing to read a reply.",
        ],
      },
      {
        heading: "Why the answer to a cost question is often a question",
        body: "A request that asks what something costs usually receives a question in reply. That is not evasion; it is the shortest path to a figure that means something.",
        paragraphs: [
          "The question is normally about scope: which deliverable, which inputs, which quantity, which date. Those are the variables that determine effort, and without them any figure would be a guess dressed as an answer.",
          "A reader who finds this frustrating is not wrong to find it so. It would be simpler if a number could be given immediately. It would also be a number that could not be honoured, which is worse than a question that leads to one that can.",
          "The quote route is designed to collect those variables in one pass, so that the exchange is short. A request prepared through it gives a reviewer enough to answer with a scope rather than with another question.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page explains why no price is published. It is not itself a price, and it does not hint at one.",
        paragraphs: [
          "It does not establish a price, a range, a discount, a rate, a minimum, a currency or a payment method for any product or service. No figure is implied, and no figure should be inferred from the length or shape of this page.",
          "It does not establish that services are being accepted or that any software will be offered for a fee. Services begin with a written scope review, and the software products are not released.",
          "It does not establish a release date or a date on which a price would appear. The conditions above are conditions, not a schedule.",
          "It does not establish that a price will ever appear on this site. A product may be released and a service may be scoped without either being published with a figure here, and a reader should not wait for one.",
        ],
        links: [
          ["Start a scope conversation", "/request-quote/"],
          ["How the service sequence works", "/services/how-it-works/"],
          ["What the terms page establishes", "/legal/terms/"],
          ["Questions already answered", "/faq/"],
        ],
      },
    ],
  },
  {
    path: "/legal/privacy/",
    title: "A privacy notice for a static site.",
    eyebrow: "Legal · Privacy notice",
    description:
      "The formal privacy notice for this website: a static site with no accounts, no uploads and no server-side submission, and a notice that has not been legally reviewed.",
    status: "UNVERIFIED",
    action: "/privacy/",
    sections: [
      {
        heading: "What this notice covers",
        body: "This notice describes what this website does with information. Its scope is the site itself: the pages, the forms that prepare drafts, and the small amount of state the site keeps in your browser.",
        paragraphs: [
          "It does not cover the products described on this site, because none of them is distributed. It does not cover email you choose to send, because that leaves from your own account and arrives in an ordinary mailbox. And it does not cover any future service that would collect information, because no such service exists.",
          "A notice that claimed to cover those things would be describing arrangements that have not been made. The narrower scope here is the honest one: it describes what is actually implemented, and it says so plainly.",
        ],
        items: [
          "Scope: this website as implemented today",
          "Excluded: product applications, which are not distributed",
          "Excluded: email you send from your own account",
          "Excluded: future services that do not exist yet",
        ],
      },
      {
        heading: "The plain-language summary and this formal notice",
        body: "There are two privacy pages on this site, and they do different jobs. The summary is written for a general reader; this page is the more formal notice.",
        paragraphs: [
          "The summary explains in ordinary language what happens when you use the forms and what is stored in your browser. It is short, and it is intended to be read in a minute. This notice states the same position in the structure a privacy notice conventionally uses.",
          "The two should agree. If they ever disagree, that is a defect in the site and not a choice about interpretation. A reader who finds a discrepancy should treat the more cautious statement as the accurate one and report the difference.",
        ],
      },
      {
        heading: "What this website stores in your browser",
        body: "The site keeps one small piece of state: a theme preference, stored in browser local storage under a short key. Clearing site data removes it.",
        paragraphs: [
          "That value records whether you chose a light or dark appearance. It is not an identifier, it is not linked to a person, and it is not sent anywhere. Its only purpose is to stop the site from asking the same question on every visit.",
          "Beyond that, form fields live in page memory while the page is open and are lost when it is reloaded or closed. Nothing is written to persistent storage on your device by the forms, because there is no draft to save.",
        ],
      },
      {
        heading: "What the forms do with what you type",
        body: "The forms on this site validate the fields they need and assemble text for you to review. That is the entire operation.",
        paragraphs: [
          "No form submits to a server. There is no endpoint, no queue and no database behind them. If you choose to open an email draft, the text is handed to your own mail application, which composes a message that you then decide whether to send.",
          "That means the site never receives the information you type. If you do not send an email, no one sees it. If you do send one, it arrives as ordinary correspondence, and the site's role ended at the moment your mail client opened.",
        ],
      },
      {
        heading: "The third-party services that are absent",
        body: "This site does not load third-party analytics, advertising, tracking pixels or social embeds. Fonts and page assets are bundled with the site rather than fetched from a content network.",
        paragraphs: [
          "The consequence is that visiting these pages does not cause requests to analytics or advertising providers, and there is no profiling of your visit to describe. That is why there is no consent banner: a banner exists to obtain permission for tracking, and there is no tracking to permit.",
          "This is a statement about the current implementation, not a permanent architectural promise. If a third-party service were ever added, this notice would have to change before it was, and the change would be visible here rather than discovered elsewhere.",
        ],
      },
      {
        heading: "Hosting logs and what a launch would change",
        body: "The site is not deployed and not indexed. That means there is no hosting arrangement to describe, and therefore no server logs, retention period or geographic processing location to state.",
        paragraphs: [
          "A deployed site would normally create access logs at the hosting provider, recording requests in the ordinary way. Those logs would need a stated retention period, a legal basis and a provider identified by name before a notice could describe them.",
          "Until then, the honest position is that the technical facts a privacy notice usually reports do not yet exist. Stating a retention period for logs that are not produced would be inventing a fact.",
        ],
      },
      {
        heading: "Choices that exist because nothing is stored",
        body: "Because the site stores almost nothing, the choices available to you are simple, and they are worth stating rather than leaving to be inferred.",
        items: [
          "Clear site data to remove the stored theme preference",
          "Do not fill in a form if you do not want text prepared",
          "Review any email draft before deciding whether to send it",
          "Read both privacy pages and report a discrepancy",
        ],
        paragraphs: [
          "There is no account to delete, no profile to edit and no subscription to cancel, because none of those exists. A request to access, correct or erase information held about you would have nothing to act on, which is itself the clearest statement of what this site collects.",
          "If a future service changed that, this notice would need to name the controller, the categories of data, the purposes, the retention periods, the rights available and a contact for exercising them. None of those is stated here, because none of them applies yet.",
        ],
      },
      {
        heading: "Why this notice has not been legally reviewed",
        body: "This notice has not been reviewed by a lawyer. It describes the technical implementation accurately, and it does not claim to be a compliant privacy policy.",
        paragraphs: [
          "A published privacy notice normally requires an identified controller, a stated legal basis for processing, defined retention periods, a list of processors and a route for exercising rights. Those are legal determinations, and making them without a review would be exactly the kind of unverified claim this site avoids elsewhere.",
          "A legal review is required before publication. Until it happens, this page should be read as a description of what the site does, not as a document that establishes rights or obligations.",
        ],
      },
      {
        heading: "The determinations a legal review would have to make",
        body: "A privacy notice that can be published needs decisions that only a review can make. The list below is what would have to be settled, and none of it is settled here.",
        items: [
          "Who the controller is, and how to contact them",
          "The legal basis for each category of processing",
          "The retention period for each category of data",
          "The processors engaged, and their locations",
          "The rights available, and how to exercise them",
          "The supervisory authority and the complaints route",
        ],
        paragraphs: [
          "Each of these is a determination about a real arrangement. A retention period stated without a system to enforce it is a sentence, not a control. A processor list stated without a contract behind it is a description, not a fact.",
          "That is why this page describes the implementation rather than asserting a policy. The implementation is known and can be described accurately. The determinations above are not known, and describing them as though they were would be the fabrication this site avoids elsewhere.",
        ],
      },
      {
        heading: "How a reader can check this notice against the site",
        body: "A privacy notice should be checkable. The claims on this page can be tested against the site's own behaviour, and a reader who does so is doing the right thing.",
        paragraphs: [
          "The claim that no form submits to a server can be checked by watching network activity while using a form. If nothing leaves the page, the claim holds. The claim that no third-party analytics loads can be checked the same way.",
          "The claim about local storage can be checked in a browser's storage inspector, where a theme key may be present and nothing else should be. Clearing site data should remove it.",
          "Checking a privacy claim rather than trusting it is reasonable, and this site's claims are written so that they can be checked. A claim that could not be verified this way would not belong on the page.",
        ],
      },
      {
        heading: "What would change if a form gained a server",
        body: "The position described here depends on the forms being local. If a form ever gained a server-side endpoint, this notice would have to change substantially before that happened.",
        paragraphs: [
          "A submission endpoint would mean the site received data. That would require a stated purpose, a legal basis, a retention period, a processor and a failure path, and it would make the site a party to the information rather than a bystander to it.",
          "It would also require controls that do not exist today: spam and rate limiting, a notice or consent mechanism, mailbox verification and a documented handling process for the data received.",
          "Until those exist, a form that submitted anything would be a form operating without a policy. The current design avoids that by not submitting, which is why the notice can be short and still accurate.",
        ],
      },
      {
        heading: "Children, and why this notice says nothing about age",
        body: "This notice does not address children's data, because the site does not knowingly collect data from anyone. There is no account, no profile and no submission to restrict.",
        paragraphs: [
          "A notice normally addresses age because a service collects information from users and needs to decide what it will accept. This site has no such collection, so there is no age threshold to state and no verification to perform.",
          "The educational material on this site is written for a general reader and is not directed at children as a service. If a future product or programme were directed at a younger audience, it would need its own notice and its own consent position, reviewed separately.",
          "A reader should not read the absence of an age clause as a statement about suitability. It is a statement about data collection, and it says only that there is none to govern.",
        ],
      },
      {
        heading: "Where consent would become necessary",
        body: "Consent is one basis for processing information. Because this site processes almost nothing, there is nothing for consent to authorise, and therefore no consent request appears.",
        paragraphs: [
          "A consent request exists to obtain permission for something that would otherwise not be permitted. Where nothing is collected, there is no processing to permit, and asking would be theatre rather than practice.",
          "This changes the moment the site collects something. If analytics were added, or a submission endpoint, or an account, a consent or notice position would have to be designed and reviewed before the feature was enabled.",
          "The absence of a consent request is therefore not a claim that consent is unnecessary in general. It is a statement that this particular implementation has no processing for one to cover.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This notice describes the website implementation. It does not assert legal compliance, and it does not cover any product or future service.",
        paragraphs: [
          "It does not establish compliance with any privacy regulation, because no compliance assessment has been performed. Naming a framework here would be a claim the site cannot support.",
          "It does not establish a controller identity, a legal basis, a retention period, a processor list or a rights-request process, because those determinations require the legal review this page says has not happened.",
          "It does not establish that the site collects nothing in every circumstance. A hosting provider, if one were engaged, would produce access logs; this page states that no such arrangement exists yet rather than claiming that logs are never created.",
          "It does not establish that this notice is complete. It describes the implementation as it stands, and an implementation that changes would require the notice to change with it before the change took effect.",
          "It does not establish a position on data that a third party collects independently of this site. A mail provider, an internet service provider or a search engine operates under its own terms, and those are outside the scope of this notice.",
          "It does not establish that no information about you exists anywhere. It establishes that this site does not collect it, which is a narrower and more accurate statement.",
          "It does not establish that a reader has no rights. It establishes that this site holds nothing for those rights to apply to, and that any rights arising from a future service would need to be stated in a reviewed notice for that service.",
          "It does not establish that the notice will not change. Any change to the implementation would require a corresponding change here, and the notice describes the site as it stands rather than as it might become.",
        ],
        links: [
          ["The plain-language privacy summary", "/privacy/"],
          ["The cookie and storage position", "/legal/cookies/"],
          ["What the terms page establishes", "/legal/terms/"],
          ["Prepare an enquiry draft", "/contact/"],
        ],
      },
    ],
  },
  {
    path: "/legal/terms/",
    title: "Terms for using a site that sells nothing.",
    eyebrow: "Legal · Terms of use",
    description:
      "Terms of use for this website: what the site is, the informational status of its content, the absence of warranty, and a document that has not been legally reviewed.",
    status: "UNVERIFIED",
    action: "/limitations/",
    sections: [
      {
        heading: "What this site is, in terms-of-use terms",
        body: "This website is an informational site describing a product direction and a set of human-delivered services. It is not a storefront, a portal or a service that you log into.",
        paragraphs: [
          "There are no accounts, no downloads, no payments and no submissions. Using the site means reading pages and, if you choose, preparing a draft in one of its forms. Nothing you do here creates an obligation on either side.",
          "The site is operated as part of the ZylForge product identity from Zylvex Technologies Limited. This page does not attempt to state corporate terms, jurisdiction or dispute arrangements, because those are determinations that require a legal review.",
        ],
        items: [
          "Informational site, not a storefront",
          "No accounts, downloads, payments or submissions",
          "Product pages describe directions, not obtainable features",
          "No obligation is created by reading or by preparing a draft",
        ],
      },
      {
        heading: "The status of the content on these pages",
        body: "Everything on this site is informational. Product descriptions distinguish a development direction from established availability, and status labels are attached to the claims they qualify.",
        paragraphs: [
          "That means a page describing a capability is describing an intention, not a feature you can obtain. Engineering is in development, ZylCode is planned and Learn is an educational preview. Where a page describes work that a person performs, it describes a process that begins with a written scope review.",
          "Nothing on the site is an offer. A page that describes a service does not offer to perform it, and a page that describes a product does not offer to supply it. Any engagement would follow a separate, explicitly agreed process.",
        ],
      },
      {
        heading: "No warranty and no professional advice",
        body: "The site is provided as it is. No warranty is given about its accuracy, completeness or availability, and nothing on it constitutes professional advice.",
        paragraphs: [
          "The engineering material on this site is educational. It is not design advice, not a specification and not an instruction authorising fabrication. A worked example illustrates a method; it does not approve a part.",
          "A reader who relies on anything here does so on their own judgement and remains responsible for the decision. Where a decision concerns safety, a machine, a structure or a person, it requires review by someone qualified to make it, which this site is not.",
        ],
      },
      {
        heading: "The limits of what this site claims",
        body: "This site deliberately claims less than a marketing site of its kind usually would. The limits are not incidental; they are the position.",
        paragraphs: [
          "No certification is claimed, no audit result is reported, no compliance status is asserted and no accuracy figure is published. No customer is named, no client work is described and no delivered outcome is represented.",
          "No price, lead time, release date or service level appears. Those would each be a commitment, and commitments require a named owner and an agreed scope. The limitations page collects these boundaries in one place so they are not scattered across the site.",
        ],
      },
      {
        heading: "Using the tools and drafts on this site",
        body: "The site includes small tools, including a builder that assembles a fabrication brief. Using them produces a draft you control.",
        paragraphs: [
          "The builder runs entirely in the browser and submits nothing. The draft it produces is your document, and checking it is your responsibility. Nothing about preparing a draft transfers responsibility for its accuracy to this site.",
          "You may copy, save or send a draft as you see fit. If you send it, you are responsible for what it contains, including any confidential or personal information you chose to include. The contact page explains what should be left out.",
        ],
      },
      {
        heading: "Links to pages that are not published",
        body: "Some routes referenced by this site are documentation topics or product pages that are not yet written to a publishable standard. A link does not imply that a page is finished.",
        paragraphs: [
          "The documentation index says plainly that most documentation is not yet written to the standard it describes. A route existing is not a claim that its content is complete, reviewed or approved.",
          "Where a page carries a status label, that label describes the state of the claim rather than the state of the work behind it. Reading a label correctly is part of using the site honestly.",
        ],
      },
      {
        heading: "Changes to these terms and to the site",
        body: "This site changes as content is written and as statuses are reviewed. A change to the site can change what these terms describe.",
        paragraphs: [
          "Because the site is not deployed, there is no version history for these terms to point to. When a page changes materially, the change is made to the page rather than announced through a channel that does not exist.",
          "These terms would need to be reviewed and restated before a public launch, and a published version would carry a date. This draft carries none, because a date on an unreviewed document would suggest a review that has not happened.",
        ],
      },
      {
        heading: "Why these terms have not been legally reviewed",
        body: "These terms have not been reviewed by a lawyer, and they are not a substitute for terms prepared with legal advice.",
        paragraphs: [
          "A reviewable set of terms would address the operating entity, the governing law, liability, indemnity, acceptable use, termination and the process for changes. This page deliberately does not attempt those, because stating them without review would create obligations the site cannot support.",
          "A legal review is required before publication. Until then, these notes describe the boundaries the site operates within, and they do not establish rights, remedies or obligations for any party.",
        ],
      },
      {
        heading: "Acceptable use on a site with no accounts",
        body: "Acceptable-use clauses usually protect a service from abuse by its users. This site has no accounts and no service behind it, so the clause has little to attach to, but the boundary is still worth stating.",
        paragraphs: [
          "You may read these pages, follow their links and prepare drafts in the forms. You may not use the site to misrepresent a relationship with ZylForge, to present its content as your own deliverable, or to imply that it endorses a product or a decision.",
          "You may not attempt to disrupt the site or the systems it depends on. There is no authentication to attack and no data to extract, but that does not make interference acceptable; it makes it pointless and still unwelcome.",
          "This clause is stated in outline because a full acceptable-use policy belongs in reviewed terms. It is here so that a reader can see the intent, not so that it can be enforced as drafted.",
        ],
      },
      {
        heading: "What happens if you disagree with these notes",
        body: "These notes describe boundaries rather than rights. If you disagree with something here, there is no dispute process to invoke, because no agreement has been formed.",
        paragraphs: [
          "A reader who believes a claim on the site is inaccurate should report it through the contact route. That is genuinely useful, because a claim that cannot be supported should be corrected or withdrawn, and the site's whole position depends on that being true.",
          "A reader who believes content has been used incorrectly should also make contact, describing the concern rather than asserting a legal position, because the site cannot respond to a position it has not reviewed.",
          "None of this creates a formal complaints procedure, and none is claimed. It is a description of how a concern would be raised in the absence of one.",
        ],
      },
      {
        heading: "Third-party links and where they lead",
        body: "This site may link to pages outside it. A link is a reference, not an endorsement, and it does not make this site responsible for what a destination contains.",
        paragraphs: [
          "External pages have their own terms, their own privacy practices and their own accuracy. Following a link means leaving this site's boundaries, and a reader should assume that the destination's terms apply once they arrive.",
          "The same applies to links within the site. A link to a page here does not mean the page is complete or reviewed, as the documentation index states plainly. A link is a route, not a guarantee about the destination.",
          "Where a link leads to something that is not published, that is a documentation gap rather than a hidden offer. The gap is worth reporting, and it is not evidence that the missing content exists somewhere else.",
        ],
      },
      {
        heading: "How a reader should cite or reuse this content",
        body: "The content on this site is informational. It is written to be read and referenced, but it is not a standard, a specification or a deliverable.",
        paragraphs: [
          "If you cite a page, cite it as a website page rather than as an authority. A page here describes a position at a moment, and it carries a status label precisely so that a reader does not treat it as settled.",
          "Do not present a worked example from this site as a design, a calculation you have performed, or an approval. The examples are educational and are labelled as illustrative where they contain numbers.",
          "This page does not state a licence for reuse, because licensing is a legal determination that has not been made. A reader who wants to reproduce substantial content should ask rather than assume.",
        ],
      },
      {
        heading: "Why the site states limits so often",
        body: "A reader may notice that this site states what it does not claim more often than most. That is deliberate, and it follows from the state of the work.",
        paragraphs: [
          "When a product is in development and a service begins with a scope review, almost everything a visitor might assume is not yet established. The alternative to stating limits would be to let those assumptions stand, which would be misleading even if no false statement were made.",
          "A limit stated plainly is also a form of respect for the reader. It says what the site can support and leaves the reader to judge, rather than inviting a conclusion the site cannot back.",
          "The limits are collected on the limitations page as well, so that a reader who wants them in one place can find them there rather than assembling them across pages.",
        ],
      },
      {
        heading: "What a public launch would change",
        body: "This site is a local review build. A public launch would change several things that these notes describe, and the notes would have to change with it.",
        paragraphs: [
          "A deployed site would produce hosting logs, would be indexed by search engines, and would need a reviewed privacy notice, reviewed terms and a monitored contact route. None of those exists today.",
          "The forms would also need a decision: either they remain draft-only, or they gain a server contract with notice, retention and failure handling. Either decision would be visible in these notes before it took effect.",
          "Until a launch happens, these notes describe a site that is not public. A reader should not treat a page on an undeployed site as though it were a published policy, which is exactly why the page says it has not been reviewed.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "These are review notes, not published terms. They describe the boundaries of a site that is not deployed, and they should not be relied on as a legal document.",
        paragraphs: [
          "It does not establish a contract, a licence, a warranty, a liability position, a governing law or a dispute process. Those would each require legal review and an identified operating entity.",
          "It does not establish that the site is available, accurate or complete, or that any content on it may be relied on for a decision. The site is provided as it is, and no warranty is given.",
          "It does not establish rights for any party, and it does not create obligations. A reader looking for enforceable terms will not find them here, and that is stated rather than implied.",
          "It does not establish that the site is fit for any particular purpose, or that it will remain available. No warranty is given, and none should be inferred from the length or care of the content.",
          "It does not establish a relationship between a reader and Zylvex Technologies Limited. Reading a page is not an engagement, and it does not create a customer, supplier or employment relationship.",
          "It does not establish a position on matters outside the site, including the products it describes. Those would each require their own terms, and none is published.",
          "It does not establish that the boundaries described here are permanent. They describe a site that is not deployed, and a deployment would change several of them, including what is logged and what is indexed.",
          "It does not establish that a reader has accepted anything by continuing to use the site. There is no acceptance mechanism, and browsing is not agreement to terms that have not been reviewed.",
        ],
        links: [
          ["The formal privacy notice", "/legal/privacy/"],
          ["The licence framework for unreleased software", "/legal/eula/"],
          ["The site limitations in one place", "/limitations/"],
          ["Prepare an enquiry draft", "/contact/"],
        ],
      },
    ],
  },
  {
    path: "/legal/eula/",
    title: "A licence framework for software that is not released.",
    eyebrow: "Legal · Licence framework, unreleased software",
    description:
      "An end-user licence framework for software that is not released: there is no downloadable product, so this describes what a licence would cover, not an agreement to accept.",
    status: "UNVERIFIED",
    action: "/legal/terms/",
    sections: [
      {
        heading: "There is no product to license today",
        body: "No ZylForge software can be downloaded from this site. There is no installer, no package, no store listing and no activation flow. Because there is nothing to obtain, there is nothing to license.",
        paragraphs: [
          "This page therefore cannot be an end-user licence agreement in the ordinary sense, because an agreement requires something to be agreed about and someone who can accept it. There is no product to accept a licence for, and this page does not invite acceptance.",
          "What follows is a framework: a description of the questions a licence would have to answer when a product is released. It is written down now so that the questions are visible, not because the answers have been decided.",
        ],
        items: [
          "No downloadable product exists",
          "No installer, package or store listing exists",
          "No activation or acceptance flow exists",
          "Nothing on this page grants a licence",
        ],
      },
      {
        heading: "What a licence would have to define",
        body: "A software licence defines the relationship between a distributor and a user. The list below names the elements that relationship requires.",
        items: [
          "The licensed product and its version",
          "The grant of rights and its limits",
          "Permitted and prohibited uses",
          "Third-party components and their terms",
          "Updates, support and termination",
          "How a user accepts the terms",
        ],
        paragraphs: [
          "Each of these is a decision rather than a formality. Whether a licence is per-device or per-user, whether redistribution is permitted, and whether the software may be used in a safety-critical context are all choices with consequences.",
          "None of those choices has been made for an unreleased product. This framework lists them so that a reader can see what remains open, rather than mistaking an absence of terms for permission.",
        ],
      },
      {
        heading: "Grant of rights and permitted use",
        body: "A grant clause states what a user is permitted to do with the software. It is the core of a licence, and it is meaningless without a product to apply to.",
        paragraphs: [
          "A typical grant names the number of installations, the machines or users covered, and whether commercial use is included. It also states what is not granted: no right to redistribute, no right to reverse engineer beyond what law allows, and no right to sublicense.",
          "For an engineering tool, the grant would also have to address the outputs. Whether a drawing, a report or a bill of materials generated by the software may be used commercially, and on what terms, is a question that belongs in the licence rather than in a support page.",
        ],
      },
      {
        heading: "Third-party components and attribution",
        body: "Most software includes components written by other people. A licence has to account for them, because their terms are not the distributor's to change.",
        paragraphs: [
          "That means a licence normally includes or references the notices required by the components it uses. Where a component is under a licence that requires attribution or imposes conditions on distribution, those conditions travel with the product.",
          "This framework cannot state which components a future build would include, because no build exists to inventory. The point of naming it here is that the inventory is a prerequisite for publishing a licence, not an afterthought.",
        ],
      },
      {
        heading: "Updates, support and termination",
        body: "A licence describes what happens after the initial grant: whether updates are provided, what support exists and how the licence ends.",
        paragraphs: [
          "Updates raise questions about versioning and about whether an old version remains usable. Support raises the question of what is promised and to whom, which is the same question the rest of this site answers by not promising a service level.",
          "Termination describes the conditions under which the licence stops and what the user must then do. Those conditions are determined by the distribution model, which is not yet chosen. A framework can name them; it cannot settle them.",
        ],
      },
      {
        heading: "The acceptance question: how a user agrees",
        body: "An agreement needs a moment of acceptance. A licence framework has to say what that moment is and what it binds.",
        paragraphs: [
          "Acceptance is usually tied to an action: installing the software, clicking a button, or continuing to use it after notice. The mechanism matters because it determines when the terms take effect and what happens if a user does not agree.",
          "No acceptance mechanism exists on this site. There is no installer to accept during and no activation flow to click through. A reader should not treat browsing a product page as accepting anything, because nothing on this site is offered for acceptance.",
        ],
      },
      {
        heading: "Why this document is a framework, not an agreement",
        body: "The distinction is not a technicality. A framework describes what an agreement would contain; an agreement is a document that binds the parties who accept it.",
        paragraphs: [
          "Because there is no product, no version, no distribution method and no acceptance mechanism, this page can only be the former. Reading it does not grant a licence, and it does not create an entitlement to any software.",
          "It also does not describe a subscription, a trial or a right to future access. Those would each be products with their own terms. This page describes the shape a licence would take, and it says plainly that the shape has not been filled in.",
        ],
      },
      {
        heading: "Why this framework has not been legally reviewed",
        body: "This framework has not been reviewed by a lawyer. It is a description of the questions a licence would need to answer, written without legal advice.",
        paragraphs: [
          "A publishable licence requires review against the distribution model, the components included, the jurisdictions involved and the obligations the distributor intends to accept. None of those is settled for an unreleased product.",
          "A legal review is required before any licence is published or any software is distributed under one. Until then, this page should be read as a statement of what remains open, not as terms of any kind.",
        ],
      },
      {
        heading: "Why an unreleased product has no version to name",
        body: "A licence names the version it applies to, because terms can change between versions. An unreleased product has no version, so there is nothing for a licence to name.",
        paragraphs: [
          "Versioning is what lets a user know which terms govern their copy. Without it, a change to the software and a change to the terms become indistinguishable, and a user cannot tell which agreement they are under.",
          "It also matters for the outputs. If a later version changes how a document is generated, the licence may need to say which version produced a document, because the difference may be material to how that document can be used.",
          "Because no version exists, this framework cannot name one, and a reader should not infer a version number from anything on this site. There is none to infer.",
        ],
      },
      {
        heading: "What a trial or evaluation licence would add",
        body: "Many products are offered under a trial licence before a full one. A trial adds terms of its own, and this framework does not include them because no trial exists.",
        paragraphs: [
          "A trial licence usually states a duration, a scope of permitted use, a restriction on commercial use and what happens when the period ends. It also has to say whether data created during the trial survives into a paid licence.",
          "For an engineering tool, that last question is significant. A model, a drawing or a report produced during a trial is work, and a user needs to know whether they keep access to it. That is a term, not a feature.",
          "None of those terms has been drafted, because there is no trial to govern. A reader should not assume that a trial would be offered, or that its terms would resemble those of any other product.",
        ],
      },
      {
        heading: "Institutional deployment and the terms it would need",
        body: "An institution deploying software across a cohort needs terms that an individual licence does not provide. Those terms do not exist here, and this framework only names them.",
        paragraphs: [
          "Institutional terms typically address the number of seats, the administrator's role, the handling of records created by learners, and the institution's responsibility for its users. Each of those is a decision with privacy and safeguarding implications.",
          "For an educational deployment, the records question is the hard one. Progress records, submissions and feedback are information about learners, and a licence would have to say who controls them and what happens when a cohort ends.",
          "This framework states that these questions exist rather than answering them. An institutional deployment would require a reviewed agreement, and none is offered or described here.",
        ],
      },
      {
        heading: "What this framework cannot decide for a future release",
        body: "A framework can name the questions a licence would answer. It cannot answer them, because the answers depend on decisions that belong to a release and to a legal review.",
        paragraphs: [
          "Whether the software would be licensed, subscribed or provided another way is a commercial decision. Whether it could be used in a regulated context is a decision about evidence and suitability. Whether it could be redistributed is a decision about distribution.",
          "Each of those would change the licence materially. A framework that picked answers in advance would be inventing a commercial position rather than describing one, which is the failure mode this page exists to avoid.",
          "The framework is therefore a checklist for a future release rather than a draft of an agreement. It says what has to be decided, and it says plainly that nothing has been.",
        ],
      },
      {
        heading: "What a signature and an acceptance record would mean",
        body: "Some licences are accepted by a recorded action, and the record matters because it shows when and by whom the terms were accepted.",
        paragraphs: [
          "An acceptance record would typically capture the version of the terms, the moment of acceptance and the identity of the accepting party. Without it, a dispute about which terms applied has no answer.",
          "For an unreleased product there is no acceptance to record and no mechanism to record it. The framework names this because a release would need to decide how acceptance is captured before distribution, not after.",
          "A record of acceptance is not a certificate that the software is suitable. It shows that terms were agreed; it says nothing about engineering accuracy, which is a separate question entirely.",
        ],
      },
      {
        heading: "Why this framework names questions rather than answers",
        body: "The pattern of this page is deliberate: it lists what a licence would have to address and declines to address it. A reader may reasonably ask why it exists at all.",
        paragraphs: [
          "It exists so that the questions are visible. A product page that said nothing about licensing would leave a reader to assume terms, and an assumed term is worse than an open question because it is invisible.",
          "It also exists so that a future release has a checklist. When a build is ready, the items above are what a licence would need to cover, and starting from a list is faster than starting from nothing.",
          "What it does not do is bind anyone. A framework that bound a reader would be an agreement, and an agreement requires a product, a version and an acceptance. None of those exists here.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This is a licence framework for software that does not exist in a distributable form. It grants nothing and binds no one.",
        paragraphs: [
          "It does not establish a licence, an entitlement, a subscription, a trial or a right to future access. Reading this page is not acceptance of anything, and there is no mechanism here by which acceptance could occur.",
          "It does not establish the terms of any future product, because the product, its version, its distribution method and its components are all undecided.",
          "It does not establish that any software will be released or distributed, or on what terms. Engineering is in development and ZylCode is planned, and neither has a published distribution.",
          "It does not establish that a licence would be offered on any particular terms, or that one would be offered at all. A future release would decide that, and this framework does not pre-empt it.",
          "It does not establish anything about the software itself, including its features, its platform support or its accuracy. Those are product questions, and this page is not a product description.",
          "It does not establish a right to support, updates or maintenance. Each of those would be a term in a licence, and no licence exists.",
          "It does not establish that a future licence would resemble this framework in structure or in emphasis. A framework is a starting point for a review, not a template a release must follow.",
          "It does not establish that the software would be suitable for any particular use, including a safety-critical one. Suitability is a question about evidence and context, and neither has been assessed.",
        ],
        links: [
          ["What the terms page establishes", "/legal/terms/"],
          ["What a release record would show", "/releases/"],
          ["Why no download is offered", "/downloads/"],
          ["Prepare an enquiry draft", "/contact/"],
        ],
      },
    ],
  },
  {
    path: "/faq/",
    title: "Straight answers, kept current.",
    eyebrow: "FAQ",
    description:
      "Frequently asked questions about availability, evidence and boundaries. Answers restate the public claim position; they do not upgrade it.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "Can I download ZylForge today?",
        body: "No public download is offered by this website. Availability details will be published on the releases page. No release date is promised.",
        paragraphs: [
          "There is no installer, package or store listing linked from any page here. A product name, a repository entry or a roadmap item is not a download, and this site does not present one as if it were.",
          "If a release is ever offered, the release record would state the version, the supported platforms, the installation route and the known limitations. None of those exists to state today.",
        ],
      },
      {
        heading: "What is actually running?",
        body: "ZylForge Engineering is in development. ZylCode and the iOS learning direction are coming later. The Android learning experience is an educational preview. Human-delivered services are agreed through scope review.",
        paragraphs: [
          "It is worth separating those states, because they are not degrees of the same thing. A product in development is being worked on. A planned product has a direction and no build offered. A preview is something you can look at, with its limits stated. A service is work a person performs.",
          "This website itself is a static local-review build. It is not deployed and not indexed. Nothing on it is monitored, and there is no live service behind any of its pages.",
        ],
      },
      {
        heading: "Are the images on this site real product screenshots?",
        body: "Only where the caption says so and the media ledger classifies them as REAL_PRODUCT. Other images are concept illustrations or editorial media and are labelled accordingly.",
        paragraphs: [
          "In practice, no product screenshot appears on this site today, because no product has been released to capture one from. The images that are placed are generated editorial artwork, labelled as concept, and they show no captured runtime.",
          "A caption is the control. Where a caption states that an image is a concept, it should be read as an illustration of an idea rather than a record of a screen. The gallery page explains this policy in full.",
        ],
      },
      {
        heading: "Do you publish prices or service terms?",
        body: "No prices appear on this site. Scope, deliverables and acceptance criteria belong in an agreed quotation prepared through the enquiry forms.",
        paragraphs: [
          "A published number would be a commitment about a thing that is either unreleased or unscoped, and neither can be priced honestly. The pricing page explains what would have to be true before a figure appeared here.",
          "Terms are in the same position. The terms page states the boundaries the site operates within, and it says plainly that it has not been legally reviewed.",
        ],
      },
      {
        heading: "Is ZylForge Engineering available to try?",
        body: "No. ZylForge Engineering is in development, and no build is offered for trial, download or early access on this site.",
        paragraphs: [
          "The capability pages describe a direction and the questions a release would have to answer. They do not describe features you can operate, because no released build exists to operate.",
          "There is also no waiting list, no access request that grants anything and no beta programme published here. A reader who needs working software today should treat the engineering direction as one to watch rather than one to install.",
        ],
      },
      {
        heading: "What does the Job Pack builder do with my input?",
        body: "It assembles what you enter into a single structured brief, in your browser. It does not submit anything to a server, and it produces no price, reference or date.",
        paragraphs: [
          "The builder runs entirely client-side. The brief it produces stays with you, and you decide whether to copy it, save it or send it. Closing the tab discards it, because nothing was written anywhere it could survive.",
          "What it cannot do is check the brief for correctness. It records what you tell it. Verifying that the brief matches the actual part, drawing or requirement remains your responsibility, and that responsibility does not transfer.",
        ],
      },
      {
        heading: "Will my drawings or models be uploaded anywhere?",
        body: "Not by this website. There is no upload facility here, no storage for files and no server-side submission of any kind.",
        paragraphs: [
          "The forms prepare text drafts. They do not accept file attachments, because there is nowhere for an attachment to go. If you open an email draft, the message leaves from your own account, and any file you attach travels through your own mail provider.",
          "That is why the contact page advises against sending confidential drawings, models or source in a first message. Not because the site would store them, but because an email that has been sent cannot be recalled.",
        ],
      },
      {
        heading: "How accurate would an analysis result be?",
        body: "No accuracy figure is published, and none should be inferred. Analysis capability and its validated scope remain under review.",
        paragraphs: [
          "An accuracy claim requires a reproducible benchmark on a named build, with the case, the boundary conditions, the material data and the comparison quantity all stated. A website cannot carry such a figure; it has to come from a record that can be re-run.",
          "More fundamentally, a solver result depends on the idealisation behind it. Change the loads, the restraints or the material model and the numbers move. A result is only as trustworthy as the assumptions it rests on, and those belong to a qualified engineer.",
        ],
      },
      {
        heading: "When will ZylCode or the mobile apps be released?",
        body: "No release date is published for ZylCode, for the Android preview's distribution, or for the iOS direction. None is promised here.",
        paragraphs: [
          "Dates are withheld because they depend on gates that have not been passed: reproducible builds, real-device runtime journeys, documented data boundaries and reviewed release artifacts. Publishing a date before those are met would create a commitment the work cannot keep.",
          "The releases page is where a date would appear if one were established. Until it appears there, any date encountered elsewhere is not one this site has made.",
        ],
      },
      {
        heading: "Can I use this site to approve a part for manufacture?",
        body: "No. Nothing on this site approves a design, a drawing or a part for manufacture, and no document published here has been approved.",
        paragraphs: [
          "The educational material illustrates methods. A worked example shows how a calculation is checked; it does not authorise fabrication. A generated document is not a reviewed one, and a reviewed one is not an approved one.",
          "Approval is a human act by a named person who carries responsibility for the decision. Where a decision concerns safety, a machine or a structure, it requires review by someone qualified to make it.",
        ],
      },
      {
        heading: "Is there anyone to contact for support?",
        body: "No developer support channel or product support service is published on this site. The contact page prepares an enquiry draft, and that is the limit of what exists.",
        paragraphs: [
          "There is no ticket system, no monitored support mailbox published here and no service level. A form on this site prepares text and does not submit it, so a support queue could not be operating behind it even in principle.",
          "For a question already answered publicly, the FAQ and the documentation index are faster than a message. Public support arrangements would need to be established and stated before this site could claim any.",
        ],
      },
      {
        heading: "How accessible is this site, and what has been tested?",
        body: "The site is built with keyboard operation, visible focus, reduced-motion handling and text reflow in mind. No conformance level is claimed, and manual assistive-technology review is still pending.",
        paragraphs: [
          "Claiming a conformance level requires a structured assessment against that standard, and no such assessment has been completed. Stating a level without one would be exactly the kind of unverified claim this site avoids.",
          "The accessibility page records the approach, the known gaps and the assistive technologies not yet tested. A defect report through the contact route is genuinely useful, because it is one of the few ways the untested surface becomes visible.",
        ],
      },
      {
        heading: "Who owns the ZylForge name and the content here?",
        body: "ZylForge is a product identity from Zylvex Technologies Limited. The parent relationship does not imply that every proposed product or service is released.",
        paragraphs: [
          "This page does not attempt to state trademark, copyright or licensing positions, because those are legal determinations that require review. The terms page describes the boundaries the site operates within.",
          "The content on these pages is written for this site. It is informational, and it is not offered as a specification, a standard or a deliverable.",
        ],
      },
      {
        heading: "How do I report a problem or a security concern?",
        body: "Use the contact route to describe the issue. There is no bug bounty, no disclosure programme and no guaranteed response published here.",
        paragraphs: [
          "A useful report describes what you observed, which page you were on, and what you expected instead. Do not include credentials or personal data. Describe the shape of a security concern rather than demonstrating it against a live system.",
          "The security page explains what this static site does and does not carry. Because the site is not deployed and holds no accounts, most of the surface a security programme would normally cover does not exist here yet.",
        ],
      },
      {
        heading: "Does this site use cookies or track me?",
        body: "The site does not set tracking cookies, does not load third-party analytics and does not profile a visit. It may store a theme preference in browser local storage, and that is the whole of it.",
        paragraphs: [
          "A theme preference records whether you chose light or dark. It is not an identifier and it is not sent anywhere. Clearing site data removes it, and the site works without it.",
          "Because there is no tracking, there is no consent request to answer. A request for permission exists to authorise something, and here there is nothing to authorise. The privacy notice describes the same position in more detail.",
          "A reader who wants to verify this can watch network activity while browsing. If no requests leave for an analytics or advertising host, the claim holds. That kind of check is reasonable, and the site is written to survive it.",
        ],
      },
      {
        heading: "Can I cite or quote this site?",
        body: "You can reference these pages. They are informational, and they are not a standard, a specification or a deliverable.",
        paragraphs: [
          "Cite a page as a website page rather than as an authority. A page here describes a position at a moment, and its status label exists so that a reader does not treat the position as settled.",
          "Do not present a worked example as a design, a calculation you performed or an approval. The examples are educational and are labelled illustrative where they contain numbers.",
          "This page does not grant a licence for reuse, because licensing is a legal determination that has not been made. For substantial reproduction, ask through the contact route rather than assuming.",
        ],
      },
      {
        heading: "What should I read first?",
        body: "Where to start depends on what you came for. The list below maps a few common intentions to a sensible first page.",
        items: [
          "To understand the product direction — the products directory",
          "To see what is actually available — the releases page",
          "To prepare a fabrication request — the Job Pack route",
          "To understand the limits — the limitations page",
          "To learn something — the first foundations lesson",
          "To find a specific page — search",
        ],
        paragraphs: [
          "A reader who is unsure should start with the status page, because it states in one place what exists and what does not. Most confusion on a site like this comes from reading a capability page before knowing the status behind it.",
          "If you are looking for something to install, start with the releases page and expect to find that nothing is offered yet. That is the accurate answer, and it is better found quickly than inferred slowly.",
        ],
      },
      {
        heading: "Is the documentation finished?",
        body: "No. Most of the documentation architecture is not yet written to the standard the documentation index describes.",
        paragraphs: [
          "A documentation page requires a supported version, exact steps, an expected result and a named reviewer. For products that are in development, planned or in preview, those inputs do not all exist, so the pages are held back rather than written in outline.",
          "Some topics are written but not published, and some are correctly withheld because a prerequisite is missing. A held-back page is waiting for the version it documents, not abandoned.",
          "The documentation index states this position plainly. It is included here because it is one of the questions a visitor asks most often, and because the answer is the same whether the question is asked about this page or about any other.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "The FAQ restates the public claim position. It does not add to it, and an answer here is not evidence that a capability exists.",
        paragraphs: [
          "It does not establish availability, a release date, a price, a lead time, a service level, a certification or an accuracy figure. Where an answer says that something does not exist, that is the claim.",
          "It does not establish that every question is answered. A topic absent from this page may be absent because it is unsettled, and an unsettled topic is not one this site will answer as though it were decided.",
          "It does not establish support. There is no support channel published here, and a question that is not answered on this page does not create an obligation to answer it elsewhere.",
        ],
        links: [
          ["Prepare an enquiry draft", "/contact/"],
          ["Read the site limitations", "/limitations/"],
          ["What a release record would show", "/releases/"],
          ["The documentation index", "/docs/"],
        ],
      },
    ],
  },
  {
    path: "/gallery/",
    title: "What the images are, and what they are not.",
    eyebrow: "Gallery · Media policy",
    description:
      "The image policy behind this gallery: what generated editorial artwork is, what a concept image cannot stand in for, and what publishing a real capture would require.",
    status: "UNVERIFIED",
    action: "/evidence/",
    sections: [
      {
        heading: "The image policy this gallery follows",
        body: "Every asset placed on this site carries a classification, a caption and a stated limitation. The gallery collects those assets, and the classification is the part a reader should check before reading anything into an image.",
        paragraphs: [
          "The policy exists because images are persuasive in a way text is not. A polished illustration of a workflow reads as a description of a product even when no product is being described. A caption that says what an image is not is the control that keeps the reading honest.",
          "The classification distinguishes generated editorial artwork from a genuine capture. Only an actual capture of a running build may appear as a product screenshot. Everything else is labelled as concept or editorial, and the label travels with the image.",
        ],
        items: [
          "Every asset has a classification and a caption",
          "Generated artwork is labelled as concept or editorial",
          "Only a genuine capture may appear as a product screenshot",
          "A caption states the limitation, not just the subject",
        ],
      },
      {
        heading: "What generated editorial artwork is",
        body: "Generated editorial artwork is an image made to illustrate an idea. It is composed rather than captured, and it depicts no running software and no delivered result.",
        paragraphs: [
          "It is useful. A page about fabrication planning benefits from an image that suggests planning, and a page about learning benefits from an image that suggests study. The artwork sets a tone and gives a page something to look at.",
          "What it is not is a record. It was not produced by operating a product, measuring a part or photographing a site. That distinction is the whole reason the classification exists, and it is why every such image carries a caption saying so.",
        ],
      },
      {
        heading: "What a concept image cannot stand in for",
        body: "A concept image cannot substitute for evidence of anything. The list below is what it must never be read as, however convincing it looks.",
        items: [
          "A product screenshot or captured runtime",
          "A numerical or solver result",
          "A customer document or delivered service",
          "A photograph of a facility, workshop or event",
          "Proof that a described capability works",
        ],
        paragraphs: [
          "The reason is not that the artwork is deceptive. It is that a reader who is not told otherwise will reasonably assume an image on a product page shows the product. A label removes that assumption, and the label has to be present at the point of viewing rather than buried elsewhere.",
          "This is also why no decorative visual is used as proof. An image may accompany a claim; it never establishes one.",
        ],
      },
      {
        heading: "Why no product screenshot appears yet",
        body: "A product screenshot has to be captured from a running build. No ZylForge product has been released, so there is no build to capture one from.",
        paragraphs: [
          "This is a straightforward consequence of the status position rather than a gap in the media work. Engineering is in development, ZylCode is planned and the mobile learning work is a preview. None of those states produces a capture that could honestly be labelled as product runtime.",
          "The alternative — a rendered mock-up or a composed interface image — is exactly what the classification system exists to prevent from being mistaken for a capture. So the slot stays empty and labelled, rather than filled with something that would mislead.",
        ],
      },
      {
        heading: "What publishing a real capture would require",
        body: "A genuine capture would have to meet several conditions before it could be published as one. The list below is what a governed capture process would record.",
        items: [
          "The product build and version it was taken from",
          "The platform, operating system and device",
          "The date it was captured",
          "The workflow shown, step by step",
          "The limitations visible in the frame",
          "Consent and rights for anything identifiable",
        ],
        paragraphs: [
          "Without the build and platform, a capture cannot be reproduced or placed in context. Without the workflow, a reader cannot tell whether the frame shows a completed operation or a moment before one. Without consent, an image of a person or a site cannot be published at all.",
          "The point of recording these is not administrative tidiness. It is that a capture with provenance can be checked and one without it cannot, and the value of a screenshot as evidence depends entirely on that.",
        ],
      },
      {
        heading: "How captions carry the limitation",
        body: "A caption does two jobs: it describes what the image shows, and it states what the image is not. Both are part of the asset, not commentary added around it.",
        paragraphs: [
          "For a concept image, the caption says that it is generated artwork and that it shows no captured runtime. For a photograph, it would name the location, the date and the rights position. For a capture, it would name the build and the workflow.",
          "The caption is also where an illustration's purpose is stated. A diagram that explains a workflow is labelled as conceptual until it is tied to a verified build, because a diagram of an intended sequence is not a record of one that ran.",
        ],
      },
      {
        heading: "The nineteen items currently placed",
        body: "The gallery currently holds nineteen placed items. Each is generated editorial artwork labelled as concept, and each carries a caption stating that it depicts no running software and no delivered result.",
        paragraphs: [
          "They are distributed across the site to give pages visual context: engineering and geometry, learning and measurement, fabrication planning, and the programme direction. None of them is a capture, and none is presented as one.",
          "The count is stated so that a reader can see what is actually here rather than inferring a larger media library from the variety of images. When a genuine capture is acquired, it will be added with its provenance and its caption will say what it is.",
        ],
      },
      {
        heading: "How to read a caption before trusting an image",
        body: "The caption is the shortest path to knowing what an image can support. Reading it first is a habit worth forming on any product site, including this one.",
        paragraphs: [
          "If a caption says concept, the image illustrates an idea and establishes nothing about a product. If it says editorial, it belongs to narrative rather than to a record. Only a caption that names a build, a platform and a date is describing a capture.",
          "Where a caption is missing or ambiguous, that is a defect. Treat the image as unclassified and therefore unable to support a claim, and report the ambiguity through the contact route so it can be corrected.",
        ],
      },
      {
        heading: "Why a diagram is labelled conceptual",
        body: "Workflow and data-boundary diagrams on this site are labelled conceptual until they are tied to a verified build. A diagram of an intended sequence is not a record of one that ran.",
        paragraphs: [
          "A diagram is useful because it explains a shape of work: what feeds what, where a boundary sits, which step produces which artifact. That explanation does not depend on the diagram having been captured from a running system.",
          "It becomes misleading only if it is read as a record. A reader who assumes a diagram shows an implemented flow will draw conclusions the diagram cannot support, which is why the label is part of the asset rather than a note about it.",
          "A diagram also needs a text alternative, because the information it carries has to be available to a reader who cannot see it. The alternative describes the sequence rather than the picture, so that the explanation survives without the image.",
        ],
      },
      {
        heading: "What a photograph would have to record",
        body: "No photograph of a facility, workshop or event appears on this site. Publishing one would require more than taking it.",
        paragraphs: [
          "A photograph would need a location, a date and a context, so that a reader can tell what it shows and when. A workshop image without a location is a picture of a workshop somewhere, which establishes less than it appears to.",
          "It would also need rights clearance and consent for anything identifiable. A person in a frame, a customer's part on a bench or a readable document in the background all create an obligation that has to be settled before publication.",
          "The site does not relabel a generated scene as a facility, and it does not use a stock image as though it were its own. If a photograph appears here, it will be a real photograph with its context recorded.",
        ],
      },
      {
        heading: "Filtering and what the categories mean",
        body: "A gallery is easier to read when its items can be filtered by classification. The categories below are the ones an item could fall into, and each implies a different kind of evidence.",
        items: [
          "Concept — generated artwork illustrating an idea",
          "Editorial — narrative imagery that is not a record",
          "Diagram — a conceptual explanation with a text alternative",
          "Capture — a genuine runtime image with build and date",
          "Photograph — a real scene with location, date and rights",
        ],
        paragraphs: [
          "Filtering by category lets a reader choose whether to look at illustrations or at evidence. The distinction matters most when a reader is trying to establish something, because only the last two categories can carry any evidentiary weight.",
          "The categories are also a statement about what is missing. A filter that returns no captures is telling a reader, accurately, that no capture has been published yet.",
        ],
      },
      {
        heading: "How a lightbox should behave accessibly",
        body: "Viewing an image larger should not be a barrier. A gallery that opens an image in an overlay has to be operable by keyboard and dismissible in more than one way.",
        paragraphs: [
          "The image should be reachable without a mouse, and the overlay should close on a key as well as on a click. Focus should return to the item that opened it, so that a keyboard user does not lose their place in the page.",
          "The caption and the text alternative should be available in the enlarged view, because that is where a reader is most likely to be looking closely. An enlarged image without its limitation is more misleading, not less.",
          "Motion and transition should respect a reduced-motion preference, and the overlay should not trap a reader who cannot use a pointer. These are implementation requirements, and where they are unmet they are defects worth reporting.",
        ],
      },
      {
        heading: "Why some media slots are deliberately empty",
        body: "Some pages have a place for an image and no image in it. That is a decision rather than an oversight.",
        paragraphs: [
          "A slot stays empty when the only available image would mislead. A rendered interface, a generic stock photo or a decorative visual standing where a capture belongs would each imply something the site cannot support.",
          "An empty slot also keeps the requirement visible. When a genuine capture is acquired, the slot is where it goes, and leaving it empty records that the acquisition is outstanding rather than done.",
          "The media register behind the site lists these outstanding requirements, and the gallery reflects that state. An absence is more honest than a placeholder that looks like a result.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page explains an image policy. It does not present any image as evidence of a capability, and it makes no claim about a product.",
        paragraphs: [
          "It does not establish that any image on this site is a product screenshot, a numerical result, a customer document or a photograph of a real facility. The classifications are the opposite statement, and they apply to every item.",
          "It does not establish that a capture will be acquired, or when. A governed capture process is described here; it is not reported as completed.",
          "It does not establish rights, consents or provenance for anything not yet published. Those would be recorded when an asset is added, and they are absent today because no such asset has been added.",
          "It does not establish that the gallery is complete, or that every page which should carry an image does. Some slots are deliberately empty, and their emptiness is recorded rather than hidden.",
          "It does not establish that an image and the text beside it agree. A caption describes what an image is; it does not validate a claim made elsewhere on the page, and a mismatch is a defect worth reporting.",
          "It does not establish that the classifications are final. A concept image that is later replaced by a genuine capture would change its classification, and the caption would change with it.",
          "It does not establish that a caption is accurate in every detail. A caption is written to the best of the information available when an asset is placed, and a caption that is wrong should be corrected rather than accepted.",
          "It does not establish that the artwork is original to this site in a legal sense. Rights and provenance are recorded per asset, and this page does not assert a position on them.",
        ],
        links: [
          ["How evidence is described here", "/evidence/"],
          ["The film index and its classification", "/videos/"],
          ["Read the site limitations", "/limitations/"],
          ["The resource directory", "/resources/"],
        ],
      },
    ],
  },
  {
    path: "/search/",
    title: "How search works over a static site.",
    eyebrow: "Search · Site content search",
    description:
      "How search on this site works: it searches published pages locally, indexes nothing private, returns nothing for unpublished content, and cannot answer questions or perform engineering calculation.",
    status: "UNVERIFIED",
    action: "/resources/",
    sections: [
      {
        heading: "What this search covers",
        body: "Search on this site looks through the published pages of this website. It matches your query against page titles and descriptions and returns the pages that contain a match.",
        paragraphs: [
          "The scope is deliberately narrow. It searches the site's own published content and nothing else. It is not a web search, it does not reach outside this site, and it does not query any external service.",
          "That narrowness is the point. A search box on a product site usually implies an index of everything the organisation knows. This one covers a set of pages that are published here, and saying so prevents a reader from expecting more than it can do.",
        ],
        items: [
          "Searches published pages on this site",
          "Matches against page titles and descriptions",
          "Links each result back to its source page",
          "Does not reach outside this website",
        ],
      },
      {
        heading: "Where the index comes from",
        body: "The index is built from the same page data that renders the site. A page appears in search because it is part of the site, not because it was separately submitted.",
        paragraphs: [
          "Because the index is derived from the page set, it stays in step with what is published. There is no separate catalogue to fall out of date, and no queue in which a page waits to be indexed.",
          "It also means search cannot return a page that does not exist. If a route has not been written to a publishable standard, it is not in the index, and no query will surface it.",
        ],
      },
      {
        heading: "What search cannot answer",
        body: "Search finds pages. It does not answer questions, and it does not perform any calculation or analysis.",
        paragraphs: [
          "A question typed into a search box returns matching pages, not an answer. That is a different kind of tool from a conversational assistant, and this site does not present its search as one. There is no model generating a response, and no generated text appears in the results.",
          "It also cannot perform engineering calculation. It will not compute a stress, check a tolerance, convert a unit for you or validate a design. Those are not search functions, and no page here offers them.",
        ],
        items: [
          "It does not answer questions in prose",
          "It does not generate or summarise content",
          "It does not perform engineering calculation",
          "It does not validate a design or a dimension",
        ],
      },
      {
        heading: "How to search well",
        body: "A short, specific query works better than a sentence. The list below describes the habits that produce useful results on a page-title index.",
        items: [
          "Use the term you expect to appear in a title",
          "Try a product or pillar name: Engineering, ZylCode, Learn",
          "Try a route topic: pricing, limitations, evidence, releases",
          "Try an audience term: workshops, students, institutions",
          "Narrow with one distinctive word rather than many",
        ],
        paragraphs: [
          "Because the index covers titles and descriptions, a query that matches how a page is named will find it. A long question is more likely to match nothing, because the words in it may not appear together in any title.",
          "If a first query returns nothing, try the single most distinctive noun in it. Searching for a broad concept returns broad results; searching for the specific term a page would use returns that page.",
        ],
      },
      {
        heading: "Why unpublished content returns nothing",
        body: "Search returns no results for content that has not been published. That is a consequence of how the index is built, and it is worth understanding rather than mistaking for a fault.",
        paragraphs: [
          "The documentation index says plainly that most documentation is not yet written to the standard the site describes. Those topics are not in the search index, because they are not published pages. A query for one of them will return nothing, and that emptiness is accurate.",
          "This also means search will not reveal a page that exists as a route but carries only scaffold content. If a topic is unsettled, its absence from results reflects that, rather than hiding an answer that exists somewhere else.",
        ],
      },
      {
        heading: "Reading a result and its status",
        body: "A result is a link to a page, not an endorsement of everything on it. The page carries its own status, and that status is the thing to check.",
        paragraphs: [
          "Where a page has a status label, the label describes the state of the claim on that page. A result appearing in search says only that the page matched your query; it says nothing about whether a described capability exists.",
          "The habit worth forming is to open the result and read its status before relying on it. Search is a way to find a page. It is not a way to establish that what the page describes is available.",
        ],
      },
      {
        heading: "The empty state and what it means",
        body: "An empty result set means no published page matched your query. It can mean three different things, and they are worth telling apart.",
        paragraphs: [
          "It may mean the topic is not covered on this site. It may mean the topic is covered under different words than the ones you used. Or it may mean the topic is one the site has deliberately not answered, because it is unsettled.",
          "The third case is the one worth naming. If a question has no published answer because the answer depends on a decision that has not been made, then an empty search is the correct outcome, and a page that answered anyway would be inventing one.",
        ],
      },
      {
        heading: "Privacy of a local search",
        body: "Search runs against the pages already loaded by the site, in your own browser. It does not send your query anywhere.",
        paragraphs: [
          "There is no search endpoint to receive a query, no analytics recording what was typed and no server-side index that logs a request. The query stays in the page, which is consistent with the rest of the site's position on not collecting anything.",
          "That also means search history is not stored. Nothing you type into the search box survives the page, and no one else can see what you looked for, because there is no system on the other side to see it.",
        ],
      },
      {
        heading: "Why results are not ranked by popularity",
        body: "Search results are ordered by relevance to the query, not by how often a page has been visited or by how prominent a product is.",
        paragraphs: [
          "A popularity ranking would require recording what people search for and what they open. That is a form of tracking, and this site does not track visits, so it has no such signal to rank by.",
          "It is also a better default here. The most useful page is not necessarily the most visited one, and on a site where status matters more than traffic, ordering by relevance to the query is the more honest behaviour.",
          "The absence of popularity ranking means a rarely read page about a limitation can rank as highly as a popular product page if it matches the query. That is the intended behaviour.",
        ],
      },
      {
        heading: "Searching for a status rather than a topic",
        body: "Some searches are really questions about status: whether something is available, planned or released. Search can find the pages that state a status, but it cannot resolve the status itself.",
        paragraphs: [
          "A query for a product name may return several pages with different statuses. Reading them in order of specificity is usually the fastest route: the release page states what exists, and a capability page states what is intended.",
          "It is worth remembering that a page describing a direction and a page describing a release can look similar in a result list. The status label on the page is what distinguishes them, which is why it is attached to the claim rather than to the site as a whole.",
          "Search does not summarise those labels into a single answer, because doing so would require the site to assert a status in a place where it had not been reviewed. The page is the source, and search only points to it.",
        ],
      },
      {
        heading: "What to do when a result is a scaffold",
        body: "A result may lead to a page that is a scaffold rather than a finished article. Recognising that quickly saves a reader from mistaking an outline for an answer.",
        paragraphs: [
          "A scaffold page is short, generic and carries a status label that says the content is not settled. It exists so that a route is reachable, not so that a question is answered.",
          "Where you find one, the more specific page is usually linked from it, and the limitations or documentation index is often a better starting point. Reporting the gap is useful, because it tells the site which topics readers actually want.",
          "A scaffold is not a defect by itself. It becomes one only if it is presented as finished, which is why the status label matters and why a page without one should be treated cautiously.",
        ],
      },
      {
        heading: "Why there is no search for the products themselves",
        body: "Search covers this website. It does not search a product, a repository, a project or any private material, because none of those is connected to the site.",
        paragraphs: [
          "A product search would require a running product, an index of its content and a boundary that decided what could be searched. None of those exists, and the products are not released.",
          "A repository search would require access to code that is not published and a privacy decision about what could be exposed. That is a different kind of tool from a site search, and it is not offered here.",
          "The consequence is simple: if you are looking for something inside a product, this search will not find it, because there is no product to look inside. A query that returns nothing is answering that correctly.",
        ],
      },
      {
        heading: "How the empty state is designed to read",
        body: "An empty result set should tell a reader what happened and what to try next, rather than leaving them to guess whether the tool is broken.",
        paragraphs: [
          "The empty state should say that no published page matched, which is different from saying nothing was found anywhere. The wording matters, because the first is a fact about this site and the second implies a wider search that did not occur.",
          "It should also suggest a next step: a shorter query, a broader term, or a route such as the resource directory or the FAQ. A dead end with no suggestion is a worse experience than an honest negative result.",
          "Where the empty state is caused by unpublished content rather than by a poor query, that is worth stating too. A topic the site has deliberately not answered should not look like a failed search.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes how search behaves. It does not establish that a query will return an answer, and it does not describe a service behind the box.",
        paragraphs: [
          "It does not establish that every topic on the site is indexed or findable, because unpublished content is deliberately outside the index. A topic with no published page returns nothing.",
          "It does not establish that search is complete, accurate or a substitute for reading a page. It matches text and links to results; judging whether a result answers your question remains yours to do.",
          "It does not establish that search performs any analysis, generates any text or validates any engineering value. It finds pages, and that is the whole of its function.",
          "It does not establish that a result is current. A page is indexed as it is published, and a page whose status changes is only as current as its most recent edit.",
          "It does not establish that a topic with no result is unimportant. It may be a topic the site has chosen not to answer, which is a different thing from a topic it has overlooked.",
          "It does not establish that the search box is the only way to find a page. The navigation, the resource directory and the documentation index are all routes to the same content, and often better ones.",
          "It does not establish a ranking policy beyond relevance. No sponsored placement, no promoted result and no paid ordering exists, because the site takes no payment and sells no placement.",
          "It does not establish that the index is complete even for published pages. A page added after a build is indexed when the site is next built, and search reflects the build rather than the source.",
          "It does not establish that a query is understood in the way it was intended. Search matches text; it does not interpret intent, and a query that is ambiguous will return results for whichever meaning the words match.",
        ],
        links: [
          ["The resource directory", "/resources/"],
          ["The documentation index", "/docs/"],
          ["Questions already answered", "/faq/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/docs/",
    title: "The documentation index, and the standard it holds to.",
    eyebrow: "Documentation · Index and standard",
    description:
      "The documentation index: the standard a page must meet, how the families are organised, and the honest statement that most documentation is not yet written to that standard.",
    status: "UNVERIFIED",
    action: "/resources/",
    sections: [
      {
        heading: "What this documentation index covers",
        body: "This index describes a documentation architecture: the families of topics the documentation is intended to cover, and the standard a page has to meet before it is published.",
        paragraphs: [
          "It is an index rather than a library. Most of the topics it names do not yet have a published page, because writing one to the standard below requires a released product, a supported version and a reviewed procedure. Those prerequisites are not all in place.",
          "A reader should therefore treat this page as a map of what documentation is intended to contain, alongside a plain statement of how much of it exists. That is more useful than a list of links, most of which would lead nowhere.",
        ],
        items: [
          "A documentation architecture, not a finished library",
          "Most named topics do not yet have a published page",
          "Publishing requires a release, a version and a review",
          "The index states the standard it is measured against",
        ],
      },
      {
        heading: "The documentation standard a page must meet",
        body: "A documentation page is not finished when it has prose. It is finished when a reader can follow it and know when it will not work. The list below is the standard.",
        items: [
          "The supported product, version and platform",
          "Prerequisites and what must exist first",
          "Exact, ordered steps",
          "The expected result of following them",
          "The failure cases and what they look like",
          "The limitations that still apply",
          "A named reviewer and a review date",
        ],
        paragraphs: [
          "Each element answers a different question. The version tells a reader whether the page applies to them. The prerequisites tell them whether they can begin. The steps and expected result let them check their work. The failure cases tell them what to do when it does not match.",
          "The reviewer and the date are what make the page accountable. A procedure with no owner and no review date is a description, not documentation, and this site does not present one as the other.",
        ],
      },
      {
        heading: "How the documentation families are organised",
        body: "The intended architecture groups documentation by the job a reader is doing rather than by the feature a page describes. The families below are the top level of that structure.",
        items: [
          "Start — orientation, requirements and first use",
          "Engineering — the desktop design and review direction",
          "ZylCode — the planned software workflow",
          "Learn — the educational preview and its platform split",
          "Services — the human-delivered work and its inputs",
          "Developers — integration surfaces, none yet published",
          "Releases and Evidence — version records and review chains",
          "Security, Privacy and Support — boundaries and reporting",
        ],
        paragraphs: [
          "The grouping is deliberate. A reader who wants to install something, a reader who wants to understand a concept and a reader who wants to integrate with an interface are doing different jobs, and documentation that mixed them would serve none of the three well.",
          "Within each family, a page would carry its version, its prerequisites and its limits. A family is a container for that structure, not a promise that every topic inside it is written.",
        ],
      },
      {
        heading: "Start, Engineering and Services families",
        body: "These three families carry the material most readers arrive for: how to begin, how the engineering direction is organised, and how the human-delivered work proceeds.",
        paragraphs: [
          "The Start family would hold orientation, system requirements, installation and a first project. Almost all of it depends on a released build, so almost none of it can be written to the standard yet. A system-requirements page without a supported version has nothing to state.",
          "The Engineering family would cover concepts, geometry, sketching, assemblies, materials, analysis, manufacturing preparation, drawings, reports and import and export. Each page would need captures and test artifacts from the same version as its steps, which is why this family is held back rather than written in outline.",
          "The Services family is the one family whose subject exists today, because the work is human-delivered. Its pages would describe scope, accepted inputs, deliverables and the review cycle. Even here, the published material is limited, because a service sample requires an approved and redacted real example.",
        ],
      },
      {
        heading: "ZylCode, Developers and Releases families",
        body: "These families cover the planned software workflow, the integration surfaces and the version records that would accompany a release.",
        paragraphs: [
          "The ZylCode family would document a project-to-evidence workflow: getting started, project boundaries, agents and permissions, tools, memory and evidence, providers and security. ZylCode is planned, so these pages describe an intended structure rather than an operating product.",
          "The Developers family would hold the integration documentation: an entrypoint, protocol and tool contracts, a local daemon, an API, schemas, file formats, examples and a changelog. As the developers page states, none of those surfaces is published, so none of this documentation can be written to the standard.",
          "The Releases and Evidence families are the ones that would make the rest checkable. A release record names a version, a platform and a date. An evidence record traces a claim to a source, a test and a runtime observation. Both depend on artifacts that do not yet exist, which is why the release page states what a record would contain rather than reporting one.",
        ],
      },
      {
        heading: "Learn, Evidence, Security and Support families",
        body: "These families cover the educational material, the claim-status vocabulary, the security boundary and the support routes.",
        paragraphs: [
          "The Learn family would document the educational preview, its Android and iOS split, the lesson content model, the tutor direction and accessibility testing. Because Learn is a preview, the documentation would describe the preview's actual scope rather than an app that has not been distributed.",
          "The Evidence family explains the vocabulary the rest of the site uses: what a status label means, how a test method is recorded and how a known limitation is listed. This family is unusually important here, because it is what lets a reader tell a claim from an assertion.",
          "The Security and Support families describe a boundary and a route. Security documentation needs a verified architecture to describe, and support documentation needs a support channel to exist. Neither is in place, so both families are held at the level of what they would contain.",
        ],
      },
      {
        heading: "What most documentation does not yet meet",
        body: "The honest position is that most of the architecture above is not written to the standard this page describes. That is a statement about the documentation, not a defect in the index.",
        paragraphs: [
          "A documentation page requires a supported version, exact steps and a reproducible result. For products that are in development, planned or in preview, those inputs do not exist. Writing the page anyway would produce instructions for something a reader cannot obtain.",
          "Some topics are written but not published, and some are correctly held back because a prerequisite is missing. The distinction matters: a held-back page is not a failure, it is a page waiting for the version it documents. Publishing it early would create the false impression that a product exists.",
        ],
      },
      {
        heading: "How to read a documentation page honestly",
        body: "When a documentation page is published here, it will carry the elements the standard requires. Reading those elements first tells you what the page can support.",
        paragraphs: [
          "Check the version and platform before following any step, because a procedure written for one build may not apply to another. Check the prerequisites, because a missing prerequisite is the most common reason a procedure fails.",
          "Read the failure cases and the limitations, not only the steps. A page that describes only the successful path leaves a reader without a route when something does not match, and the failure cases are often the most useful part of a procedure.",
          "If a page is missing one of the standard elements, treat it as incomplete and say so. A documentation gap is worth reporting, and a page without a reviewer or a review date has not been reviewed.",
        ],
      },
      {
        heading: "What a version selector would change",
        body: "Documentation that covers more than one release needs a way to say which release a reader is on. A version selector is that mechanism, and it does not exist here because there is nothing to select.",
        paragraphs: [
          "A selector changes what every page in the documentation says. The same topic can describe different steps, different limitations and different prerequisites depending on the version, and the selector is what keeps a reader on the right set of pages.",
          "It also changes navigation. Previous and next links have to stay within a version, and a search result has to know which version it belongs to. Those are structural requirements, not cosmetic ones.",
          "Because no product version is published, there is no selector and no versioned documentation. When a release exists, the selector would be one of the first things the documentation needed, because without it every page would be ambiguous.",
        ],
      },
      {
        heading: "Feedback, corrections and how a page improves",
        body: "Documentation improves when a reader reports where it failed. A feedback route is part of the standard, and no such route is published here yet.",
        paragraphs: [
          "A useful report says which page, which version, which step and what happened instead of what the page described. That is enough to reproduce the problem and correct the page, and it is far more useful than a general comment that something did not work.",
          "Feedback also identifies gaps. A reader who searched for a topic and found nothing is telling the documentation what is missing, which is information the site cannot obtain any other way while the content is unpublished.",
          "Until a feedback route exists, the contact page is where a documentation concern would be raised. It prepares a draft rather than submitting anything, so the report travels by ordinary email.",
        ],
      },
      {
        heading: "Print, navigation and stable anchors",
        body: "A documentation page has to work beyond a browser tab. The structural requirements below are part of the standard, and none of them can be met before the pages themselves exist.",
        items: [
          "Left navigation that shows where a page sits in its family",
          "A table of contents for the current page",
          "Stable anchors so that a link to a heading keeps working",
          "Previous and next links that stay within a version",
          "Print styles that keep a procedure readable on paper",
          "Search that returns the version a reader is using",
        ],
        paragraphs: [
          "Stable anchors matter more than they appear to. A link to a specific step is often the most useful way to share a procedure, and it breaks silently if the anchor changes when a page is edited.",
          "Print styles matter for the same reason in a different medium. A procedure followed at a machine is often printed, and a page that prints without its steps or its warnings is not usable in the place it is most needed.",
          "None of these can be built for documentation that does not exist. They are listed here as part of the standard, so that the structure is ready when the content is.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This index describes a documentation architecture and the standard it is measured against. It does not establish that the documentation exists.",
        paragraphs: [
          "It does not establish that most of the topics named above are written, reviewed or published. The opposite is stated plainly: most are not yet written to the standard.",
          "It does not establish that a published page applies to your version, platform or workflow. That is what the version field on a documentation page is for, and it is why a page without one is incomplete.",
          "It does not establish that following a procedure will produce a particular result. A procedure is only as reliable as the version it was written for and the review behind it, and no product documentation here has passed that bar yet.",
          "It does not establish that a topic named in the architecture will ever be published. A topic can be withdrawn if its prerequisite never materialises, and an architecture is a plan rather than a commitment.",
          "It does not establish that the standard is met anywhere on this site today. It is a standard the documentation is measured against, and most of it does not yet meet that measure.",
          "It does not establish a date for any of it. Documentation follows a release, and a release has no published date, so neither does the documentation that would accompany it.",
          "It does not establish that the architecture itself is final. A family can be reorganised when a product direction changes, and the index would change with it.",
          "It does not establish that a page named in the architecture has an owner. Naming a topic is not the same as assigning it, and an unowned topic is one that may wait.",
        ],
        links: [
          ["The resource directory", "/resources/"],
          ["How evidence is described here", "/evidence/"],
          ["Current product and service status", "/status/"],
          ["What support can and cannot answer", "/support/"],
        ],
      },
    ],
  },
];

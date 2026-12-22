/**
 * Depth content for the Services cluster.
 *
 * Eight routes carry the human-delivered service: the directory at
 * `/services/`, the two request routes and the five service directions. Their
 * existing components already state the four-step sequence, so the sections
 * here deliberately do not restate it. They extend around it: what a scoped
 * service relationship is, what each direction decides, what the visitor must
 * bring, how revisions and acceptance work, and what none of it establishes.
 *
 * Claim discipline is the same as the rest of the site. Services are
 * human-delivered work beginning with a written scope review. Nothing here
 * claims a price, a turnaround, a lead time, a customer, a delivered job, a
 * certification or a released capability. The proposed offer name is treated
 * as a name whose scope and turnaround are subject to review and acceptance.
 * The website prepares a local draft only; it uploads nothing, orders nothing
 * and takes no payment. Every worked illustration is labelled as illustrative.
 */
import type { PageContent } from "../types";

export const serviceRoutesDepth: PageContent[] = [
  {
    path: "/services/",
    title:
      "The service directory, and the relationship each direction implies.",
    eyebrow: "Services · Directory, scope review and offer boundaries",
    description:
      "What the five service directions are for, what a scoped service relationship involves, what a visitor must bring to a first enquiry, and what this page deliberately does not sell.",
    status: "UNVERIFIED",
    action: "/request-job-pack/",
    sections: [
      {
        heading: "What this directory is for, and what it does not sell",
        body: "This route is a directory of human-delivered work. Each direction below is a subject for a scoped enquiry rather than a product you can buy, configure or download.",
        paragraphs: [
          "A product page describes something that already exists and behaves the same way for everyone who uses it. A service page describes work that has not started, on a job nobody has seen yet. That difference is why this page carries no feature list, no download and no checkout. The thing being described is a conversation and a document set, not a piece of software.",
          "The five directions exist because one underlying need arrives in different shapes. A workshop may have a bracket sketched on paper; an engineer may have a model with no drawing; a fabricator may have a drawing with no material list. Each of those is the same problem — an unclear requirement that has to become reviewable — and each needs a different starting point.",
          "Nothing on this page is priced, scheduled or promised. Price and timing depend on scope, and scope cannot be settled before a person has read the information. A directory entry that carried a number would have to be true for every job that arrives, and no honest number can be true for all of them.",
          "The word service is used here in its ordinary sense: a person does the work and hands over a document set or a review record. It does not mean access to software, a seat in a platform or a subscription. Where this site describes products, they are described elsewhere and with their own status attached.",
          "This directory is also a boundary. A visitor who needs a machine slot, an instant price or a live order will not find one here, and the later sections explain why that is a deliberate limit rather than a gap waiting to be filled.",
        ],
      },
      {
        heading: "The five directions and the question each one answers",
        body: "Read the list as five questions rather than five packages. A single job often needs two of them, and none is a fixed bundle.",
        items: [
          "Fabrication Job Pack — what should the workshop be told before material is cut?",
          "BOM and cut list — what do we order, and what do we cut from it?",
          "Fabrication planning — in what order should the work happen, and what could go wrong?",
          "Engineering documentation — what is the requirement, and how is it controlled and revised?",
          "Sample deliverables — what does the output look like before I commit to anything?",
        ],
        paragraphs: [
          "The Job Pack is the broadest direction, because it can hold the others inside it. A pack may include a bill of materials, a planning note and an inspection record when the job needs them. The narrower directions exist so that a visitor who needs only one document is not required to take the whole set.",
          "The BOM and cut list direction answers a question that is arithmetic before it is commercial. It is about quantities, units, stock and allowances. A list that is wrong by a single revision can send a workshop to buy the wrong thickness, which is why the revision is treated as part of the list rather than as a label stuck onto it.",
          "Fabrication planning answers a question about sequence and risk. It is the direction a visitor chooses when the part is understood but the route to making it is not: which operation comes first, where the part is held, where distortion is likely, and which checks must happen before the next step.",
          "Engineering documentation and sample deliverables sit at opposite ends of the same concern. One is about defining a requirement and keeping its rationale with it; the other is about showing the shape of the output so a reader can judge it before any work is scoped.",
        ],
        links: [
          [
            "Explore the Fabrication Job Pack",
            "/services/fabrication-job-pack/",
          ],
          ["Explore BOM and cut lists", "/services/bom-cut-list/"],
          ["Explore fabrication planning", "/services/fabrication-planning/"],
          [
            "Explore engineering documentation",
            "/services/engineering-documentation/",
          ],
          ["Review sample deliverables", "/services/sample-deliverables/"],
        ],
      },
      {
        heading: "A service relationship is not a product licence",
        body: "The two are often described with the same words, and confusing them leads a visitor to expect the wrong thing.",
        paragraphs: [
          "A product licence grants access to something that runs without further human involvement. A service relationship is close to the opposite: it begins with information, passes through a review, and ends in a handover. The value sits in the judgement applied between those points, not in access to a tool.",
          "That shape has consequences a visitor can feel. There is no login, because there is nothing to log into. There is no instant output, because the output depends on a person reading the inputs. There is no version number on the service, because the deliverable is scoped per job rather than released per build.",
          "It also means the visitor is not a passive user. A service produces something useful only if the person requesting it supplies the information the work depends on: the purpose of the part, the units, the revision of any drawing, and which facts are unknown. Missing inputs do not quietly become assumptions; they become questions.",
          "Where a product would absorb a decision, a service hands it back. If the material is undecided, the honest position is to say so and to treat the choice as open. That is slower than applying a default, and it is the reason the work is described as scoped rather than packaged.",
        ],
      },
      {
        heading: "What you need to bring to a first enquiry",
        body: "A first enquiry does not need to be complete. It needs to be honest about which parts are known and which are not.",
        items: [
          "What the part or assembly has to do, and what it fits against",
          "The units you are working in, and whether any drawing is in different ones",
          "Any drawing, model or sketch, with its revision if it has one",
          "The material, or a statement that the material is undecided",
          "The quantity, and whether the need is a one-off or a repeat",
          "The dimensions, fits or surfaces that genuinely have to be controlled",
          "What would count as a failure of the finished item",
        ],
        paragraphs: [
          "The list is ordered by how much each item changes the work. A statement of purpose is more useful than a fully dimensioned drawing with no context, because purpose tells a reviewer which dimensions are functional and which are merely overall size. A drawing without purpose leaves every dimension looking equally important.",
          "Units are the item most often assumed rather than stated. A mixed enquiry — a metric drawing with an imperial note, or a model in millimetres quoted in inches — costs time at the review stage and, if it survives review, costs more at the machine. Stating the units once, and flagging any that differ, is cheap.",
          "Saying what is unknown is as valuable as saying what is known. An enquiry that marks the material as undecided invites a review of the material; an enquiry that quietly omits it invites a wrong assumption. The second is more expensive to correct, because it is invisible until something is already being made.",
          "Nothing confidential needs to be sent to prepare a first enquiry. The website prepares a local draft, and a draft can describe a part without reproducing a customer's drawing. The request route explains how that works in detail, including what the draft does and does not do with your answers.",
        ],
      },
      {
        heading: "What a scope review settles, and what it leaves open",
        body: "A scope review is where an enquiry becomes a defined piece of work. It settles the boundaries and names the things that remain open.",
        paragraphs: [
          "The review settles four things: what will be produced, what it will not cover, who is responsible for each decision, and what has to be true before the work can be accepted. Those four are written down, because an agreement that lives only in a conversation is not an agreement a workshop can build to.",
          "It also settles the revision the work is based on. A drawing set without a stated revision cannot be reviewed, because a reviewer cannot tell whether they are looking at the current issue. The revision is part of the scope, not a detail to be added at handover.",
          "What it leaves open is everything that depends on a decision the customer has not made. A scope review can record that the finish is undecided and name who will decide it. It cannot invent the decision. Treating an open item as settled is the most common way a scope quietly becomes wrong.",
          "The review is a conversation, and it can end without work beginning. If the inputs are not sufficient to define a responsible scope, the honest outcome is to say what is missing rather than to proceed on assumptions. A review that ends in a list of questions has done its job rather than failed.",
        ],
      },
      {
        heading: "Why no price appears on this page",
        body: "A price on a directory page would have to be true for every job that arrives. No such number exists, and inventing one would mislead the first visitor who relied on it.",
        paragraphs: [
          "Work of this kind is priced against scope, and scope is not known until the information has been read. Two brackets that look identical on a sketch can differ in material, tolerance, quantity, inspection and revision count, and each of those changes the work. A single number on the page would have to be wrong for almost everyone.",
          "The alternative to a page price is a quote, and a quote is a statement about one job. It is produced after review, it names what is included and excluded, and it is tied to a scope both parties can see. That is slower than a published rate, and it is the only form of price that can be accurate.",
          "This is also why the site does not show a price range. A range implies a boundary the work does not have: it invites a visitor to assume the top of the range is a ceiling and the bottom is a floor. Neither would be true, and a reader would reasonably rely on it.",
          "Where price is discussed, it is discussed in the quote and the terms. Those are the places where the number is attached to a scope, a currency and an assumption set. Anywhere else, a number would be decoration rather than information.",
        ],
      },
      {
        heading: "Who is accountable for the work",
        body: "This page describes accountabilities rather than naming people. The useful question for a visitor is not who someone is, but who owns a decision.",
        paragraphs: [
          "Three accountabilities matter in a service of this kind. Someone owns the scope, which means they commit to what can actually be produced. Someone prepares the deliverable. Someone checks it before it is handed over. In a small operation one person may hold all three, and that is a normal arrangement rather than a defect.",
          "The check carries the most weight, because a fabrication document that is prepared but not checked has no owner for its errors. An error in a cut list becomes wasted material; an error in a tolerance becomes a part that does not fit. The check is what stands between a draft and a document a workshop can trust.",
          "Ownership does not transfer to the customer on handover. A customer who accepts a brief accepts the scope, not the correctness of every dimension, unless the scope says otherwise. That distinction is stated in the terms rather than left to be discovered later.",
          "No individual is named on this page, because naming a person is a disclosure about them and a claim about a role that a title alone does not establish. What can be said is that the accountabilities exist as roles, and that an unowned responsibility would be treated as an open item rather than a finished one.",
        ],
      },
      {
        heading: "How documents and revisions move between parties",
        body: "Most of the risk in this kind of work lives in the handovers, not in the drawing. How a revision is named and passed on is part of the deliverable.",
        paragraphs: [
          "A document set moves through at least three hands: the person who provides the inputs, the person who prepares the deliverable, and the person who will build or review from it. Each handover is a place where a revision can be lost. The discipline is to name the revision at every handover rather than once at the start.",
          "A revision is not only a number. It is a statement about what changed, who changed it and why. A drawing that moves from one revision to the next without a note leaves the recipient to compare two files by eye, which is exactly the task that produces missed changes.",
          "Where a deliverable is based on a customer's drawing, the customer's revision is the one that governs. The deliverable states which revision it was built from, so that a later change to the source does not silently invalidate it. A document that does not say what it was based on cannot be maintained.",
          "The boundary matters as much as the transfer. A document prepared for one purpose is not automatically valid for another: a cut list built for a one-off is not a production schedule, and a planning note is not an inspection plan. Saying what a document is for is part of handing it over.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page is a directory and a description of how the work is structured. It does not establish that any work has been performed, priced or delivered.",
        paragraphs: [
          "It does not establish a price, a rate, a range or a currency for any service. No commercial term is stated on this page, and none should be inferred from the description of the process.",
          "It does not establish a turnaround, a lead time, a delivery date or a capacity. Timing depends on scope, and scope is agreed per job after review. The proposed offer name discussed on the Job Pack route is subject to the same condition.",
          "It does not establish a customer, a client, a partner or a delivered job. No relationship and no completed work is described or implied anywhere on this page.",
          "It does not establish that the services are operating as a released offering. They are human-delivered work that begins with a written scope review, and the description here is a statement about how the work is structured rather than about how much of it exists.",
        ],
        links: [
          ["Read the Fabrication Job Pack", "/services/fabrication-job-pack/"],
          ["How the service sequence works", "/services/how-it-works/"],
          ["Prepare a Job Pack brief", "/request-job-pack/"],
          ["Read the site limitations register", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/services/fabrication-job-pack/",
    title: "The Fabrication Job Pack: what it holds and what it cannot.",
    eyebrow: "Job Pack · Contents, revision control and acceptance",
    description:
      "What a Fabrication Job Pack is meant to organise, the inputs it needs, how revision and acceptance are handled, and why scope and turnaround are agreed only after review.",
    status: "UNVERIFIED",
    action: "/request-job-pack/",
    sections: [
      {
        heading: "What a Fabrication Job Pack is",
        body: "A Fabrication Job Pack is an organised set of the information a workshop needs for a defined scope. It is a document set, not a machine slot and not a manufacturing approval.",
        paragraphs: [
          "The pack exists because a job usually arrives as a scatter of facts: a drawing here, a material note there, a quantity in an email and a tolerance in someone's head. The pack collects those into one set with a stated revision, so that a workshop, an engineer and a customer are all looking at the same thing.",
          "It is not a single document. A pack is a collection whose contents depend on the scope. For a simple bracket it may be a drawing and a cut list. For an assembly it may add a bill of materials, a material schedule, fabrication notes and an inspection plan. The scope decides the contents, not a fixed template.",
          "The pack organises manufacturing information; it does not manufacture anything and it does not approve anything. A pack that says a part is to be welded does not certify the weld, and a pack that lists a tolerance does not guarantee the machine will hold it. Those remain with the fabricator and the responsible engineer.",
          "The proposed offer name for this direction is the Fabrication Job Pack. Whether a specific job is accepted, what the pack contains and how long it takes are all matters for the scope review, and none of them is settled by the name alone.",
        ],
      },
      {
        heading: "The offer name and what a conditional turnaround means",
        body: "The proposed offer is described as a 48-Hour Fabrication Job Pack. The name describes an intention, and any mention of it is subject to review and acceptance.",
        paragraphs: [
          "A short name for an offer is useful shorthand, and it is also easy to misread as a promise. The name describes what the offer aims at rather than a service level that applies to every enquiry. Scope and turnaround are agreed per job after the information has been reviewed and accepted.",
          "A turnaround cannot honestly be fixed before the inputs are known. A single drawing of one bracket and a set of drawings for a welded frame are different amounts of work, and both could arrive under the same offer name. Treating them as the same duration would be a claim the work cannot support.",
          "There is a further condition. Any clock, if one is agreed, cannot start before the scope is accepted and the inputs are complete. A pack that is waiting on a missing revision is not being prepared, and counting that time against a stated duration would misrepresent the work.",
          "So the honest reading of the name is this: it is the proposed title of the offer, the scope is confirmed per job, and any turnaround is a matter for the terms of that job. Nothing on this page converts the name into a guarantee.",
        ],
      },
      {
        heading: "Inputs a pack needs before it can be prepared",
        body: "A pack can only organise information that exists. The inputs below are the ones that most often decide whether a pack can be prepared at all.",
        items: [
          "The purpose of the part, and what it fits against",
          "A drawing, model or sketch, with a revision if it has one",
          "The units, and any dimension quoted in different ones",
          "The material, or a statement that the material is undecided",
          "The quantity and whether the need is a one-off or a repeat",
          "The dimensions, fits and surfaces that have to be controlled",
          "Any standard, customer or regulatory requirement that applies",
        ],
        paragraphs: [
          "The first item is not optional. Without a statement of purpose, every dimension in a drawing looks equally important, and the pack cannot say which ones matter. Purpose is what allows a reviewer to separate a functional dimension from an overall size that happens to be convenient.",
          "The revision is the item most often missing and the one that does the most damage when it is guessed. A pack built from an unstated revision may be internally consistent and still be built to the wrong design. Where a source drawing has a revision, the pack carries it; where it has none, that absence is recorded.",
          "The last item is easy to overlook because it is often not on the drawing. A requirement that comes from a standard, a customer specification or a regulation is part of the scope, and a pack that does not mention it is incomplete. The pack can organise the requirement; it does not interpret or certify it.",
          "Where an input is genuinely undecided, the honest course is to record it as open. A pack with a stated open item is more useful than a pack with an invented value, because the open item is visible to everyone who reads it and the invented value is not.",
        ],
      },
      {
        heading: "What a pack may contain, and why the list is not fixed",
        body: "The contents below are the document types a pack may include. Which of them appear depends on the agreed scope, not on a standard template.",
        items: [
          "A dimensioned drawing set for the agreed scope",
          "A bill of materials, with make-or-buy distinguished",
          "A cut list or nesting list for the stated stock",
          "A material and finish schedule",
          "Fabrication, machining or assembly notes",
          "A weld sequence or assembly sequence where relevant",
          "An inspection and documentation plan",
        ],
        paragraphs: [
          "A fixed template would be easier to produce and less useful. A one-off bracket does not need an assembly sequence, and a welded frame does not need a nesting list. Including a document because a template lists it adds pages without adding information, which makes the pack harder to use rather than more complete.",
          "The exception is the drawing set, which is the spine of almost every pack. Even when a customer supplies the geometry, the pack carries the part identification and the revision context so that every other document can point at something. Without that, a bill of materials has no parts to refer to.",
          "The order of the documents matters less than their agreement with each other. A bill of materials that lists a thickness the drawing does not, or a cut list built to a superseded revision, is a defect regardless of how well each document reads on its own. The check is across the set, not within a page.",
          "The pack states which documents it includes and, just as importantly, which it does not. A recipient who knows that no inspection record is included will not look for one, and a recipient who assumes one exists will discover the opposite at the worst possible moment.",
        ],
      },
      {
        heading: "Revision control inside a pack",
        body: "A pack is only as good as its revision control. A document set whose parts disagree about the revision is not a set at all.",
        paragraphs: [
          "Every document in the pack carries the same pack revision and, where it derives from a source, the source revision it was built from. That pairing is what lets a reader reconstruct the state of the pack at a point in time. A pack with a pack revision but no source revision cannot be traced back.",
          "A change to any document is a change to the pack. It is tempting to treat a small note as an edit that does not warrant a revision, and that temptation is how two workshops end up building from two different versions of the same pack. A revision is cheap; a mismatch is not.",
          "Where the customer changes a source drawing after a pack is issued, the pack is not automatically current. The change has to be reviewed against the pack, because a source change can invalidate a cut list, a tolerance or an inspection point. Assuming the pack absorbs the change silently is a common and expensive mistake.",
          "The pack states its revision on the documents themselves rather than only in a covering note, because covering notes are separated from documents the moment they are printed. A revision that exists only in an email is not revision control; it is a memory.",
        ],
      },
      {
        heading: "Acceptance: who approves what, and when",
        body: "Acceptance is the point at which a document becomes something a workshop may build from. It is a specific act, not a general agreement.",
        paragraphs: [
          "Three approvals are usually in play. The customer approves the scope and any functional requirement. The reviewer approves that the pack is internally consistent and complete for that scope. The fabricator confirms that the pack can be built with the equipment and material available. None of the three substitutes for another.",
          "Acceptance is per revision. A pack accepted at one revision is not accepted at the next, because the change may alter a decision the earlier acceptance depended on. Re-opening acceptance after a change is not a formality; it is the step that keeps the acceptance meaningful.",
          "What acceptance does not cover is worth stating. A customer accepting a pack accepts the scope, not the correctness of every dimension, unless the terms say otherwise. The reviewer checks consistency and completeness, not the engineering validity of the customer's own requirement. Those boundaries are part of the agreement.",
          "Where an open item remains, acceptance can be conditional on it. A pack can be accepted with a named open item that must be resolved before a specific operation. Recording the condition is better than either blocking the whole pack or letting the item pass unremarked.",
        ],
      },
      {
        heading: "What a pack cannot supply",
        body: "The value of a pack depends partly on being clear about the decisions it does not make.",
        paragraphs: [
          "A pack does not certify a design. If a bracket has to carry a load, the pack can record the requirement and the material, and it cannot declare the part safe. That judgement belongs to a responsible engineer and, where a standard or a regulation applies, to whoever is competent to apply it.",
          "A pack does not qualify a supplier or a machine. It can state that a feature is to be machined to a tolerance; it cannot guarantee that a given machine will hold it, or that a given supplier will interpret it the same way. Those are questions for the party doing the work.",
          "A pack does not replace statutory obligations. Where a part falls under a regulation, the pack can organise the information the regulation requires, and it cannot discharge the obligation. The obligation stays with the party the regulation places it on.",
          "A pack does not manufacture. Every statement in it is an instruction or a record, and neither of those makes a part. The gap between a document and a finished component is where the fabricator's own judgement and equipment decide the outcome.",
        ],
      },
      {
        heading: "How a pack relates to the local draft on this site",
        body: "The website can help assemble a brief for a pack. It does not produce a pack, and it does not send anything anywhere.",
        paragraphs: [
          "The request route prepares a structured brief in the browser. That brief is the starting point for a review, not a pack. It carries what you typed and nothing else, and it is assembled from the fields you filled rather than from any analysis of a drawing.",
          "Nothing is uploaded from this site. A brief that describes a part does not transmit the drawing, because no upload path exists. Any supporting document is sent through a channel the person handling the work has agreed, which is a separate step from preparing the brief.",
          "The brief does not create a pack, a quote or a reference number. It is a text you can copy, save or open in your mail client. What happens after that is a conversation with a person, which is where scope and terms are settled.",
          "This separation is deliberate. A website that appeared to accept a job would create an expectation the service cannot meet at the moment of typing. The draft-only behaviour is a limit, and it is stated on the page rather than discovered when nothing arrives.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a document set and how it is organised. It does not establish that a pack has been produced, priced, accepted or delivered.",
        paragraphs: [
          "It does not establish a price, a turnaround, a lead time or a delivery date for a pack. The proposed offer name is subject to review and acceptance, and no service level is stated or implied on this page.",
          "It does not establish a customer, a client or a delivered pack. No completed work is described, and no example on this page is drawn from a real job.",
          "It does not establish that a pack is a manufacturing approval, a certification or a conformance statement. It organises information for an agreed scope and does nothing more than that.",
          "It does not establish that the service is operating as a released offering. It is human-delivered work beginning with a written scope review, and the description here is about structure rather than about volume.",
        ],
        links: [
          ["Prepare a Job Pack brief", "/request-job-pack/"],
          ["How the service sequence works", "/services/how-it-works/"],
          ["Review sample deliverables", "/services/sample-deliverables/"],
          ["All services", "/services/"],
        ],
      },
    ],
  },
  {
    path: "/request-job-pack/",
    title: "Preparing a Job Pack brief, and what the word draft means here.",
    eyebrow: "Request · Local brief, upload boundary and next step",
    description:
      "What the Job Pack request route does, why it prepares a local draft rather than submitting anything, what each field decides, and what happens after you send the brief yourself.",
    status: "UNVERIFIED",
    action: "/services/fabrication-job-pack/",
    sections: [
      {
        heading: "What this route does, and why it says draft",
        body: "This route helps you write a structured brief for a fabrication job. The result is a draft you keep and send yourself, not an order and not a submission.",
        paragraphs: [
          "A brief is the first thing a fabricator reads, and a bad one costs time at both ends. It is either too thin to quote from, or it buries the two facts that matter under a page of context. The route exists to give a brief a shape: part, size, quantity, documents, schedule, contact, in that order.",
          "The word draft is doing real work. The text you assemble exists in the browser tab you typed it in, and nowhere else. It has not been sent, stored, queued or acknowledged. Closing the tab discards it unless you have copied or saved it, and that is a property of the page rather than a warning added afterwards.",
          "The route is deliberately a preparation aid rather than an intake form. An intake form implies a queue behind it and a person watching the queue. No such queue exists, so the honest design is a tool that helps you write, followed by an instruction to send the result through a channel that has been agreed.",
          "This section is also a scope statement. Nothing here accepts a job, starts a clock, reserves a slot or creates a reference. Those happen, if they happen at all, in a conversation after a person has read the brief.",
        ],
      },
      {
        heading: "Why nothing is uploaded from this page",
        body: "No drawing, model or document is transmitted by this website. That is a limitation of the current build, stated plainly rather than hidden behind a disabled button.",
        paragraphs: [
          "An upload field that silently fails is worse than no upload field, because a visitor who attaches a drawing and sees no error will believe it arrived. Rather than present a control that cannot work, the route asks you to describe the part in text and to send the files separately, through a channel the person handling the work has agreed.",
          "The practical consequence is that a brief can be prepared without exposing confidential material. A drawing can be summarised as an envelope, a material, a quantity and the dimensions that matter, without reproducing the drawing itself. The brief is then a cover note for the documents you send later.",
          "It also means the brief is not a container for files and cannot be one. It carries your answers as text. If the answer to a question is a drawing, the text field records that a drawing exists and what revision it is, and the drawing travels by another route.",
          "This boundary is not a temporary gap awaiting a feature that is about to appear. It is the current behaviour, and the page is written so that a visitor relies on the behaviour rather than on an intention.",
        ],
      },
      {
        heading: "The fields and the decision behind each",
        body: "Every field on the form corresponds to a question a reviewer would otherwise have to ask. The list below is the reasoning, not a repetition of the labels.",
        items: [
          "Job type — narrows the likely processes before any geometry is discussed",
          "Material — or an explicit statement that it is undecided",
          "Units — the single most common source of a wrong dimension",
          "Quantity — one-off and repeat work are reviewed differently",
          "Envelope — the largest dimension, which decides what can hold the part",
          "Tolerance — the fit that actually matters, not every dimension",
          "Processes — which operations the job is expected to involve",
          "Deliverables — which documents the pack should contain",
          "Inspection — what evidence, if any, is expected at handover",
          "Schedule — the date the work is needed, not a booking",
        ],
        paragraphs: [
          "The fields are grouped so that the decisions a visitor is most likely to have made come first. Job type, material and quantity are almost always known, even when the geometry is not. Answering them first makes the later fields easier, because the brief already has a shape.",
          "Some fields accept uncertainty on purpose. Material and process both offer a way to say that the choice is undecided, because forcing a value would produce a brief that misstates the job. A reviewer would rather see an open question than a guess presented as a decision.",
          "The deliverable and inspection fields are lists rather than single choices, because a job can need several documents and a pack can include more than one kind of evidence. Selecting nothing is a valid answer; it means the brief carries no document request, and a reviewer will ask what output is expected.",
          "No field is a commitment. Filling the form does not agree a scope, a price or a date, and it does not oblige anyone to review the brief. The form is a writing aid, and the fields are prompts rather than terms.",
        ],
      },
      {
        heading: "Describing the part: purpose, interfaces and envelope",
        body: "The most useful paragraph in a brief is usually the one that says what the part does. Geometry describes a shape; purpose describes which parts of the shape matter.",
        paragraphs: [
          "A brief that says a plate is 240 by 80 by 40 millimetres tells a reviewer the size and nothing about the function. A brief that adds that it mounts a motor to a frame and that two of the holes locate the motor tells the reviewer which holes are functional and which are clearance. The two briefs describe the same plate and lead to different reviews.",
          "Interfaces are the second thing worth naming. A part rarely exists alone: it bolts to something, sits inside something or bears on something. Naming the mating parts, even approximately, tells a reviewer where the tolerance stack actually closes and which surfaces cannot simply be machined to a nominal size.",
          "The envelope is the largest overall dimension, and it is asked for because it answers a practical question early. A part larger than a machine's travel changes the plan before any detail is discussed. The envelope does not need to be precise; it needs to be honest about the largest extent.",
          "What the brief should not do is bury the purpose under a description of the drawing. The drawing is evidence; the purpose is the requirement. A reviewer reading a brief wants the requirement first and the evidence second, because the requirement is what everything else is checked against.",
        ],
      },
      {
        heading: "Units, quantity and the tolerance that matters",
        body: "Three fields decide more of the outcome than any others: the units, the quantity and the tolerance. Each has a failure mode that is easy to avoid and expensive to miss.",
        paragraphs: [
          "Units are stated once and applied throughout, and any dimension in a different unit is flagged rather than converted silently. The common error is a metric drawing with an imperial fastener, or a model in millimetres quoted in inches in a note. A single unit statement prevents a class of error that survives a visual check and fails at assembly.",
          "Quantity changes the method, not only the count. A single part is made by hand and checked as it goes; a small batch invites a fixture and a first-article check. A brief that states the quantity lets the review consider which of those applies, and a brief that omits it cannot.",
          "Tolerance is the field most often over-answered. Listing every dimension to three decimal places does not communicate what matters; it communicates that nothing was prioritised. The useful answer names the one or two fits that have to hold — a bore, a locating diameter, a mating face — and leaves the rest to general workshop practice.",
          "Where a tolerance is unknown, saying so is better than inventing one. A reviewer can work with a stated functional requirement, such as a part that must not rock on a surface, more easily than with a tight number that has no reason behind it. The requirement is the input; the tolerance is an outcome of reviewing it.",
        ],
      },
      {
        heading: "Requested documents and inspection",
        body: "The brief can ask for documents, and the answer shapes what the pack becomes. Asking for everything is not the same as asking for what the job needs.",
        paragraphs: [
          "A drawing set is almost always wanted. Beyond that, the useful requests depend on the job: a cut list for material planning, a bill of materials for procurement, fabrication notes for the workshop, an assembly sequence for a multi-part build. Each of those answers a question someone downstream will ask.",
          "Inspection is a separate question from documentation. A document describes the part; an inspection record is evidence about a specific one. A brief can ask for a dimensional check, a fit check or a first-article report, and it can also state that no formal inspection is required. That last answer is legitimate and it changes the work.",
          "Requesting evidence has a cost and a consequence. A recorded check takes time, and it produces a record that someone has to keep. A brief that asks for a record without a reason will produce a document nobody reads; a brief that names the dimension to be checked produces evidence that is actually useful.",
          "The brief cannot promise that a requested document will be supplied. It states the request, and the review decides what is appropriate for the scope. A request that is out of scope is answered as such rather than quietly dropped, which is why the brief keeps the request visible.",
        ],
      },
      {
        heading: "Schedule, and why a target date is not a booking",
        body: "The schedule field records when the work is needed. It does not reserve capacity, and it does not start anything.",
        paragraphs: [
          "A target date is information a reviewer needs, because it changes what is feasible and what is not. A job needed next month can be planned differently from one needed this week, and a reviewer who does not know the date cannot judge which is which. The field exists to capture that fact.",
          "What the field cannot do is hold a slot. No capacity is reserved by filling it in, and no clock starts when the form is completed. A date in a brief is a statement of need, and it becomes a commitment only if it is accepted in the scope and confirmed in the terms.",
          "A brief that states a date without saying whether it is fixed or preferred is ambiguous. A fixed date has consequences if it is missed; a preferred date is a preference. Marking which one applies helps the review judge the job honestly rather than assuming the harder reading.",
          "Where no date is known, the honest answer is that no date is known. A brief that leaves the schedule blank invites a review to ask, and a brief that invents a date invites a plan built around a fiction. Saying that a date is undecided is a complete answer.",
        ],
      },
      {
        heading: "What happens after you send the brief yourself",
        body: "The brief leaves this site only when you send it. What follows is a conversation, and the first step of that conversation is a review.",
        paragraphs: [
          "Once you copy, save or open the brief in your mail client, the next step is yours. There is no automatic handoff, no ticket and no acknowledgement generated by the website. The brief becomes real when a person receives it and reads it.",
          "The first response to a brief is normally a set of questions, because a brief rarely arrives complete. That is expected rather than a sign that the brief was poor. The review's job is to find the missing decisions, and the fastest way to find them is to ask about the ones that are absent.",
          "From there the path is the one described on the service sequence route: review, scope, terms, and only then any work. The brief is the input to that path, not a shortcut past it. Nothing about preparing the brief accelerates the review or guarantees that a review will happen.",
          "If the brief is never sent, nothing happens at all. The draft is inert by design. A visitor who prepares a brief and decides not to send it has lost nothing and disclosed nothing, which is the intended outcome of a route that uploads and submits nothing.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a preparation aid and its limits. It does not establish that a brief is received, reviewed, quoted or acted upon.",
        paragraphs: [
          "It does not establish that anything is submitted. The route prepares a local draft and sends nothing. No server receives the brief, and no reference number is created.",
          "It does not establish a response time, a review time or a turnaround. No clock starts when the brief is prepared, and none is promised by the route.",
          "It does not establish a price, a lead time, a delivery date or an acceptance. Those are matters for a scope review and the terms of a specific job, if a job is agreed at all.",
          "It does not establish that a brief is sufficient to quote from. A brief is a starting point for a review, and a review may find that more information is needed before any scope can be defined.",
        ],
        links: [
          ["Read the Fabrication Job Pack", "/services/fabrication-job-pack/"],
          ["How the service sequence works", "/services/how-it-works/"],
          ["All services", "/services/"],
          ["Read the site limitations register", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/services/how-it-works/",
    title: "How a service enquiry becomes agreed work, stage by stage.",
    eyebrow: "Process · Enquiry, review, terms and acceptance",
    description:
      "The detailed sequence behind a service enquiry: what a review checks, what a quote contains, when work may begin, how revisions are handled and what acceptance means.",
    status: "UNVERIFIED",
    action: "/request-job-pack/",
    sections: [
      {
        heading: "The sequence this page describes",
        body: "This page expands the stages an enquiry passes through, from the first message to the handover. It describes the mechanics of each stage rather than repeating the stage names.",
        paragraphs: [
          "A service is a sequence of decisions before it is a sequence of actions. Someone has to decide whether the job is understood, whether it can be produced, what it will cost and who accepts the result. This page follows those decisions in the order they happen, and names what each one needs.",
          "The sequence exists to prevent the most common failure in this kind of work, which is starting before the scope is settled. Work that begins on an assumption is work that may have to be redone, and the cost of redoing it is usually paid by whoever moved first. The stages are a way of not moving first.",
          "Not every enquiry passes through every stage in full. A small job may clear review in one exchange, and a complex one may take several. The stages are a shape rather than a fixed number of meetings, and a visitor should read them as the order of the questions rather than a timetable.",
          "The sequence also has an exit at each stage. A review can end in questions, a quote can be declined, and an agreement can be left unsigned. None of those is a failure of the process; they are the process working, because each of them prevents work from starting on a false basis.",
        ],
      },
      {
        heading: "The enquiry: what arrives, and what it is not yet",
        body: "An enquiry is information, not a job. At the moment it arrives it has no scope, no price and no date, and treating it as though it had any of those is the first mistake in the sequence.",
        paragraphs: [
          "What arrives is a description: a part, a purpose, some dimensions, a quantity and perhaps a drawing. It is a statement of need. It is not yet a statement of work, because nobody has checked whether the need can be met with the information supplied.",
          "The enquiry does not create an obligation on either side. A visitor who sends one has not ordered anything, and the person who receives it has not agreed to produce anything. The sequence exists precisely because those commitments come later and are made deliberately.",
          "The quality of the enquiry shapes the review but does not determine it. A thorough enquiry still has to be reviewed, because even a complete brief can contain a requirement that cannot be met or a scope that is larger than it appears. A thin enquiry is not rejected; it is answered with questions.",
          "The one thing an enquiry can do is mislead by omission. A brief that leaves out a constraint the part must meet, such as an environment, a regulation or a mating interface, produces a review that is confident and wrong. The sequence cannot detect what was never said, which is why stating unknowns matters.",
        ],
      },
      {
        heading: "Human review: the questions asked of a brief",
        body: "The review is the stage that turns information into a scope. It asks a fixed set of questions, and the answers decide whether the job can be defined at all.",
        paragraphs: [
          "The first question is whether the purpose is clear. Without it, no dimension can be prioritised and no tolerance can be justified. If the purpose is unclear, the review returns to the enquirer rather than proceeding, because everything downstream depends on this answer.",
          "The second question is whether the inputs are complete enough to define the work. That means a stated revision for any drawing, a unit for every dimension, a quantity, and an explicit note of anything undecided. Missing inputs are listed and sent back, rather than filled with assumptions.",
          "The third question is whether the work can be produced responsibly. That is not a capacity question; it is a question about whether the scope can be met with the information available and whether any part of it depends on a decision nobody has made. Where it cannot, the honest outcome is a narrower scope or a decline.",
          "The fourth question is who owns each decision. A review that ends with a scope but no named owner for an open item has not finished, because the open item will reappear at the worst time. Naming the owner is part of defining the scope rather than an administrative afterthought.",
        ],
      },
      {
        heading: "The quote and the terms",
        body: "A quote is a statement about one job, produced after review. The terms around it say what is included, what is excluded and what happens if something changes.",
        paragraphs: [
          "A quote is not a price list and not an estimate of a category. It is a number attached to a specific scope, in a named currency, with a stated assumption set. If the assumptions change, the quote is no longer valid, and saying so is part of the quote rather than a caveat added later.",
          "The terms carry the parts of the agreement that are not the number. They cover what is included, what is excluded, who provides what, how revisions are treated, and what happens if the inputs change after work begins. Those clauses exist because each of them is a place where a job can go wrong.",
          "Revision handling is the clause most worth reading. A job that assumes a fixed number of revisions and a job that absorbs unlimited ones are different jobs. Stating the assumption protects both parties from a disagreement about what was agreed, and it is more useful than a vague promise to be reasonable.",
          "The quote and terms are where commercial reality is stated, and this is the only place in the sequence where it is stated. The website does not quote, and no number appears on a page. A visitor should expect the number to arrive in the terms of their own job rather than from a published rate.",
        ],
      },
      {
        heading: "Agreement: the point at which work may begin",
        body: "Work begins when a scope and its terms have been accepted. Before that point there is a review, and after it there is a job.",
        paragraphs: [
          "Agreement is a specific act. It is the acceptance of a scope, a set of terms and a revision, by someone entitled to accept them. A verbal understanding is not agreement in this sense, because it cannot be checked later and it does not identify which revision was accepted.",
          "The moment of agreement is the boundary the sequence is built around. Everything before it is information and judgement; everything after it is production. Keeping the boundary sharp is what stops a review from quietly becoming work, which is a common way for unpaid effort and unfounded expectations to accumulate.",
          "Agreement does not oblige anyone to proceed faster than the inputs allow. If an input arrives late, the work waits, and the terms say how that is handled. A sequence that pretended late inputs had no effect would be simpler to describe and less honest.",
          "Where a visitor does not accept the terms, the sequence ends without work. That is a normal outcome and it costs the visitor nothing beyond the time spent on the enquiry. The review has still been useful, because it has told them what their job requires.",
        ],
      },
      {
        heading: "When a turnaround clock would start",
        body: "Any duration in this kind of work has a starting condition, and the condition matters more than the number. A clock that starts too early measures the wrong thing.",
        paragraphs: [
          "The honest starting point for any duration is the acceptance of scope and the receipt of complete inputs. Before that point the work cannot proceed, so time spent waiting is not time spent working. A clock that starts at the enquiry would count the review itself, which is not the work being timed.",
          "There is a second condition: the inputs must be complete at the point the clock starts. If a revision is missing, the clock has started but the work has not. The fair arrangement is to define what complete means for the job and to start counting only once those inputs are present.",
          "The proposed offer name associated with the Job Pack direction is subject to exactly this condition. It describes an intention for a defined scope, and it does not apply until the scope is accepted and the inputs are complete. Any statement of it on this site carries that qualification.",
          "This section describes a condition rather than a duration. No number is stated here, because a duration that is honest for one job would be wrong for another, and a reader would reasonably rely on any number they saw.",
        ],
      },
      {
        heading: "Revision handling during the work",
        body: "A job changes while it is being done. How those changes are handled decides whether the scope holds or quietly expands.",
        paragraphs: [
          "A revision during work is either a correction or a change of requirement. A correction fixes something that was wrong in the inputs; a change of requirement alters what the job is. The two are handled differently, and conflating them is how a scope becomes unclear.",
          "A correction is part of getting the job right, and the sequence treats it as such. A change of requirement is a change to the scope, and it may affect the work, the terms and the acceptance criteria. It is recorded as a change rather than absorbed silently.",
          "Every revision is named and dated, and the document it affects is reissued rather than edited in place. Editing in place is faster and it destroys the record, which is the part that matters when two people later disagree about what was agreed. The record is the point of revision control.",
          "The sequence does not assume a fixed number of revisions unless the terms say so. What it does assume is that every revision is visible. A revision that exists only in a conversation is not a revision; it is a misunderstanding waiting to be discovered.",
        ],
      },
      {
        heading: "Acceptance, handover and what closes a job",
        body: "A job closes when the deliverable has been accepted against the agreed scope. Acceptance is a check against the scope, not a general statement that everything is perfect.",
        paragraphs: [
          "Acceptance compares the deliverable with the scope that was agreed. It asks whether the documents promised are present, whether they are at the agreed revision and whether they address the stated requirement. It does not re-open the engineering judgement behind the requirement, which belongs to the customer.",
          "Handover is the point at which the deliverable passes to the recipient. From that point, the recipient can build from it, review it or pass it on. What they cannot do is assume it covers more than the scope states, which is why the scope and the exclusion list travel with the documents.",
          "A job can close with open items recorded. That is not an incomplete job; it is a job whose remaining questions have been named and assigned. A deliverable with a stated open item is more useful than one that has papered over the gap, because the open item is visible to whoever acts on it next.",
          "What closes a job is acceptance, not delivery of a file. A document that has been sent but not accepted has not closed anything, and the sequence keeps that distinction because it is the difference between a draft and an agreed result.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a sequence and the conditions inside it. It does not establish that any enquiry has passed through it or that any job has been agreed.",
        paragraphs: [
          "It does not establish a duration, a turnaround or a lead time. The conditions under which any clock would start are described, and no number is given, because no single number would be honest for every job.",
          "It does not establish a price, a currency or a payment term. Those are matters for a quote and the terms of a specific job, and none of them appears on this page.",
          "It does not establish a customer, a client or a completed job. No real engagement is described, and the sequence here is a description of how work would be structured rather than a record of work done.",
          "It does not establish that a review, a quote or an agreement will follow an enquiry. Each stage has an exit, and the sequence can end at any of them without work beginning.",
        ],
        links: [
          ["Prepare a Job Pack brief", "/request-job-pack/"],
          ["Read the Fabrication Job Pack", "/services/fabrication-job-pack/"],
          ["All services", "/services/"],
          ["How this site describes its claims", "/trust/"],
        ],
      },
    ],
  },
  {
    path: "/services/sample-deliverables/",
    title: "Reading a sample deliverable without mistaking it for a job.",
    eyebrow: "Deliverables · Illustrative samples and how to review them",
    description:
      "What a sample deliverable is on this site, how to read each section, what a sample deliberately omits, and how to compare a sample with the documents your own job would need.",
    status: "UNVERIFIED",
    action: "/request-job-pack/",
    sections: [
      {
        heading: "What a sample is here, and the illustrative label",
        body: "A sample on this site shows the shape of a document, not the contents of a job. Every sample is labelled illustrative, and the label is part of the sample rather than a note beside it.",
        paragraphs: [
          "A sample exists so that a visitor can judge a document before committing to any work. It shows what a drawing set, a material schedule or a cut list looks like when it is organised, and it lets a reader decide whether that shape suits the job in front of them.",
          "The word illustrative is doing real work. It means the figures in a sample were chosen to make the structure visible, not measured from a customer's job and not produced by a product. A sample that looked like a real pack but was invented would be the most misleading page on the site, so the label stays attached to every one.",
          "A sample is also not a template. A template is an empty structure waiting for values; a sample is a filled structure using chosen values. Both are useful, and they answer different questions. A template says what fields a document holds; a sample says how those fields read when they are filled.",
          "The distinction matters most when a sample is quoted. A figure lifted from a sample and repeated without its label becomes a fact by repetition. Keeping the label attached is the whole discipline, and it is the reason samples here describe method and structure rather than results.",
        ],
      },
      {
        heading: "How to read a sample section",
        body: "A sample is read in three passes: what the section contains, what it assumes, and what it leaves to someone else. The third pass is the one most often skipped.",
        paragraphs: [
          "The first pass asks what the document is for. A drawing set defines geometry; a material schedule decides what to buy; a cut list decides what to cut. A reader who knows the purpose can judge whether the content supports it, and a reader who does not will judge it by appearance instead.",
          "The second pass looks for the assumptions. Every document rests on decisions that were made before it was written: a revision, a unit, a material, a quantity, a tolerance basis. Those assumptions are usually stated at the top or in a notes block, and a sample without them is a sample that cannot be checked.",
          "The third pass looks for the boundary. A document that does not say what it excludes invites the reader to assume it covers more than it does. The useful question is not what the sample contains but what it stops short of, because the gap is where a real job would need an extra decision.",
          "Reading in that order prevents the most common misreading, which is to treat a sample as a specification. A sample is evidence of structure. It is not a specification for any part, and no dimension in it is a requirement for anything.",
        ],
      },
      {
        heading: "Drawing and part identification",
        body: "The drawing section of a pack carries the geometry and the identification that lets every other document point at the same part.",
        paragraphs: [
          "Part identification is the quiet part of a drawing set and the part that everything else depends on. A bill of materials, a cut list and an inspection record all refer to parts by name or number. If the identification is inconsistent across documents, the documents disagree even when the geometry matches.",
          "A drawing set carries the revision of the pack and the revision of any source it was built from. That pairing is what lets a reader reconstruct which state of the design the geometry represents. A drawing without a revision cannot be reviewed, because a reviewer cannot tell whether it is current.",
          "Views and dimensions are organised so that a reader can find the functional dimension without searching. A sample shows this by grouping related dimensions rather than scattering them, and by keeping overall sizes separate from fits. The organisation is the deliverable as much as the geometry is.",
          "What a drawing sample deliberately omits is the geometry of a real part. A sample can show a plate with holes and a title block without describing anything that anyone will build. That omission is what makes it safe to publish, and it is stated rather than left for the reader to notice.",
        ],
      },
      {
        heading: "Material and finish schedule",
        body: "A material and finish schedule decides what is ordered and how it is treated. It is short, and an error in it is expensive.",
        paragraphs: [
          "The schedule names the material, its form and its condition. Mild steel plate is not a specification; a plate of a stated thickness in a stated condition is. The difference matters because two materials with the same name can differ in how they machine, weld or finish, and the schedule is where that is pinned down.",
          "Finish is stated as a requirement rather than a preference. A finish that exists to resist corrosion and a finish that exists to look uniform are different requirements, and they lead to different processes. A schedule that names a finish without saying what it is for leaves the choice open to interpretation.",
          "The schedule carries allowances where they are known and marks them where they are not. A machining allowance, a bend allowance or a weld allowance changes the stock that has to be ordered, and a schedule that omits it produces a purchase that is short. Marking an unknown allowance as open is better than assuming a value.",
          "A sample schedule shows the columns and their order without asserting a real material for a real part. The column set is the useful part: material, form, thickness or section, condition, finish, and a note column for anything that needs a decision.",
        ],
      },
      {
        heading: "Bill of materials and cut list",
        body: "These two documents answer different questions and are often confused. One decides what to buy; the other decides what to cut from it.",
        paragraphs: [
          "A bill of materials lists the parts and stock an assembly needs, with quantities and make-or-buy decisions. It answers the question of what has to exist before the assembly can be built. It is a list of items, and it does not describe how any of them is produced.",
          "A cut list takes the made-from-stock items and describes how to obtain them: the stock, the length or area, the quantity and the sequence. It answers the question of what to cut, and it depends on the bill of materials being correct. A cut list built from a wrong bill is wrong no matter how careful the cutting plan is.",
          "The two documents share the part identification, and that shared key is what keeps them in agreement. When the identification drifts between them, a reader has to match parts by description, which is exactly the task that produces a mismatch nobody notices until assembly.",
          "A sample of each shows the relationship between them without describing a real assembly. The useful thing a reader takes away is the key that links the documents and the fact that both carry the same revision, not any figure inside them.",
        ],
        links: [["Explore BOM and cut lists", "/services/bom-cut-list/"]],
      },
      {
        heading: "Fabrication, assembly and inspection notes",
        body: "Notes carry the instructions that do not fit on a drawing. They are the part of a pack most likely to be read by the person making the part, and the part most likely to be written loosely.",
        paragraphs: [
          "A fabrication note states a process requirement: which surfaces are machined, which joints are welded, which edges are deburred. It is written for someone standing at a machine, so it names the operation and the feature rather than the intent behind it. Intent belongs in the requirement, not in the note.",
          "An assembly sequence states the order of operations where order matters. Some assemblies can be built in any order; others cannot, because a fastener becomes inaccessible or a weld distorts a face. Where order matters, the note says so, and where it does not, the note says that too.",
          "An inspection note names the checks and the acceptance basis. A check without an acceptance basis is not a check; it is an observation. The note states what is measured, against what, and what happens if the measurement is outside the range. A sample shows that structure without asserting a real result.",
          "Notes are the section most easily padded and most easily omitted. A sample that shows three well-chosen notes is more useful than one that shows twenty, because the point is the shape of a useful note rather than the volume of them.",
        ],
      },
      {
        heading: "What samples deliberately leave out",
        body: "A sample is defined as much by its omissions as by its contents. The omissions are what keep it honest and what a reader should expect to supply for a real job.",
        paragraphs: [
          "Every sample leaves out real geometry. No dimension in a sample describes a part anyone will build, and no figure was measured from a job. That omission is what allows a sample to be published without disclosing anyone's work, and it is the reason a sample cannot be used as a quotation.",
          "Samples leave out acceptance. A sample is not an accepted document; it is an example of a document type. Acceptance is specific to a revision of a real scope, and a sample has neither a real scope nor an acceptance, so it cannot stand in for either.",
          "Samples leave out results. There is no yield, no measured tolerance and no inspection outcome in a sample, because those are properties of a real job and a sample is not one. A reader looking for a result in a sample is looking for something the sample is designed not to contain.",
          "Samples also leave out the customer. No sample carries a name, a logo, a part number belonging to anyone, or a description of a real problem. That omission is a publication rule rather than a preference, and it applies to every sample on this site without exception.",
        ],
      },
      {
        heading: "Reviewing a sample against your own job",
        body: "A sample is most useful as a checklist. Read it against your own job and note which sections you could fill and which you could not.",
        paragraphs: [
          "The first useful question is which sections your job would need. A one-off bracket may need a drawing and a cut list and nothing else. A welded frame may need a material schedule, a fabrication note, a weld sequence and an inspection plan. Matching sections to the job is the first decision a sample helps with.",
          "The second question is which sections you could fill today. If the material is undecided, the material schedule cannot be completed, and that is a useful finding rather than a failure. A sample makes the missing decision visible by showing where it would sit.",
          "The third question is who would supply the rest. Some sections are the customer's to decide, some are the fabricator's, and some are the reviewer's. A sample shows the sections; the scope review decides who fills them. That division is part of what the sample is meant to prompt.",
          "A sample reviewed this way produces a better brief. A visitor who has walked their own job through the structure knows which fields they can answer and which they must mark as open, and that knowledge is exactly what makes a first brief useful.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes illustrative document types. It does not establish that any sample is a real document, a delivered job or an approved drawing.",
        paragraphs: [
          "It does not establish that a sample represents a client document or a delivered pack. Every sample here is illustrative, and its figures were chosen to show structure rather than measured from work.",
          "It does not establish a certification, an approval or a conformance statement for any document type. A document set organises information for a scope; it does not certify anything about a part.",
          "It does not establish that a real pack would contain the same sections as a sample. The contents of a pack depend on the agreed scope, and a sample is a demonstration of a document type rather than a specification for a pack.",
          "It does not establish that the sample sections are complete for any purpose. Each sample omits real geometry, acceptance and results, and a reader adapting the structure to their own job carries the responsibility for what the sample left out.",
        ],
        links: [
          ["Read the Fabrication Job Pack", "/services/fabrication-job-pack/"],
          ["Explore BOM and cut lists", "/services/bom-cut-list/"],
          ["Prepare a Job Pack brief", "/request-job-pack/"],
          ["All services", "/services/"],
        ],
      },
    ],
  },
  {
    path: "/services/bom-cut-list/",
    title: "A bill of materials and a cut list, and what each one decides.",
    eyebrow: "BOM · Revision, allowances and procurement boundary",
    description:
      "How a bill of materials and a cut list differ, why revision and units govern both, how quantities and allowances are handled, and why a list is not a purchasing instruction.",
    status: "UNVERIFIED",
    action: "/request-job-pack/",
    sections: [
      {
        heading:
          "What a bill of materials and a cut list are, and how they differ",
        body: "A bill of materials lists what an assembly needs. A cut list describes how the made-from-stock items are obtained. They are related and they are not the same document.",
        paragraphs: [
          "A bill of materials answers the question of what has to exist. It lists parts, stock and purchased items with quantities, and it distinguishes what is made from what is bought. It is the document that tells a reader the scope of an assembly before any process is chosen.",
          "A cut list answers the question of what to cut. It takes the items that come from stock and describes the stock, the size, the quantity and the sequence. It depends on the bill of materials being correct, and it adds the detail a saw or a nesting decision needs.",
          "The two share a key: the part identification. When that key is consistent, a reader can move from one document to the other without ambiguity. When it is not, the documents have to be matched by description, and that is the point at which a mismatch goes unnoticed.",
          "A third document, the material and finish schedule, often sits alongside them and decides what is ordered and how it is treated. The three together turn a loose assembly idea into a reviewable set of decisions about quantity, stock and treatment.",
        ],
      },
      {
        heading: "Revision and units: the two things that invalidate a list",
        body: "A list can be internally perfect and still be wrong. The two ways that happens are a revision mismatch and a units mismatch.",
        paragraphs: [
          "A revision mismatch is silent. A cut list built to a superseded drawing may have the right arithmetic and the wrong thickness, and nothing about the document looks incorrect. The revision is the only thing that reveals the problem, which is why it belongs on the list rather than only in the drawing.",
          "A units mismatch is equally silent when it is consistent. A list that is entirely in millimetres and a drawing that is entirely in inches will agree with themselves and disagree with each other. The error only appears when someone converts, and by then material may already have been ordered.",
          "The rule that prevents both is simple and easy to skip: every list states the units once, at the top, and states the source revision it was built from. A dimension that is quoted in a different unit is flagged rather than converted silently, because a silent conversion hides the difference that a reader needs to see.",
          "Where a source has no revision, the list records that absence. A list that says nothing about its basis is not neutral; it invites a reader to assume the basis is current. Stating that the basis is unknown is more useful than leaving the question open by omission.",
        ],
      },
      {
        heading: "Structuring a bill of materials",
        body: "A bill of materials is a structure before it is a list. How it is organised decides whether a reader can find the one item they need.",
        paragraphs: [
          "The first structural decision is the level. A flat list of every component works for a simple assembly and fails for a nested one, because a reader cannot tell which sub-assembly a part belongs to. A level or an indented structure makes the hierarchy visible, and hierarchy is what tells a reader where to look.",
          "The second decision is the make-or-buy flag. An item that is purchased and an item that is made are handled differently downstream: one is ordered, the other is cut. Marking the distinction on every line prevents a reader from treating a purchased bearing as something to be machined.",
          "The third decision is the identification scheme. Part numbers, names or both, applied consistently, let the other documents refer to the same item. A scheme invented per document is not a scheme; it is a set of labels that happen to look alike.",
          "A useful bill of materials also carries a note column. It is where a reader records that a quantity is provisional, that a material is undecided or that an item depends on a decision not yet made. The note column is where the open items live, and a list without one tends to bury them.",
        ],
      },
      {
        heading: "Quantities, yield and allowances",
        body: "Quantities are arithmetic, and the arithmetic has allowances in it. A list that ignores them is a list that orders short.",
        paragraphs: [
          "The quantity of finished parts is the simplest figure and rarely the one that matters. What matters is the stock quantity, which accounts for parts per length, parts per sheet and the offcut that cannot be used. A list that carries finished quantities into a purchase order is a list that will not cover the job.",
          "Allowances are the figures that turn a finished size into a stock size. A machining allowance leaves material for a facing cut. A bend allowance accounts for the material that stretches when a sheet is formed. A weld allowance accounts for contraction and for the preparation that consumes material at a joint.",
          "Yield is the ratio of used area to stock area, and it is a property of a particular nesting and a particular stock size. A yield figure is useful for comparing two layouts of the same parts and misleading when it is quoted as a general property of a material or a machine.",
          "Where an allowance is unknown, the list marks it rather than assuming it. A stated unknown invites a decision; an assumed value invites a purchase that is wrong by exactly the amount that was assumed. Marking it is cheap, and it is the difference between a list that is reviewable and one that is merely tidy.",
        ],
      },
      {
        heading: "Cut list geometry: nesting, kerf and offcuts",
        body: "A cut list is a geometry problem before it is a cutting instruction. How parts sit on stock decides how much of it is used and how much is wasted.",
        paragraphs: [
          "Kerf is the width of material a cutting process removes. It is not zero, and it is not the same for every process. A cut list that ignores kerf will fit one fewer part than it claims, and the shortfall appears at the saw rather than on the page.",
          "Nesting is the arrangement of parts on a sheet or a length. Rotating a part can change the count, and so can the order in which parts are placed. A nesting that is good for one stock size is not automatically good for another, which is why a cut list names the stock it assumes.",
          "Direction matters for some materials. A grain direction, a rolling direction or a surface finish that has to face a particular way constrains how a part may be rotated. A nesting that ignores direction can be optimal in area and useless in practice, because the parts come out with the wrong orientation.",
          "Offcuts are the part of the stock that remains. A cut list that names the remaining stock is more useful than one that does not, because the offcut may be usable for another job. Treating every remainder as waste is a decision, and it belongs in the list rather than in the workshop's habit.",
        ],
      },
      {
        heading: "Checks before a list is used to buy material",
        body: "A list becomes procurement information only after it has been checked against the documents it derives from. Until then it is a draft.",
        paragraphs: [
          "The first check is revision agreement. Every part on the list is compared with the drawing revision the list claims, and any part that does not appear in that revision is investigated rather than removed. A part missing from the list is a shortage; a part added by mistake is an over-purchase.",
          "The second check is units. Every dimension on the list is confirmed against the stated unit, and any dimension that looks like a conversion is treated as suspect. The units check is fast and it catches the error class that survives every other check.",
          "The third check is quantity. Finished quantities are converted to stock quantities with allowances applied, and the conversion is shown rather than implied. A reader who can see the arithmetic can find the mistake; a reader who sees only the total cannot.",
          "The fourth check is the open items. Every provisional quantity, undecided material and unknown allowance is listed so that the reader knows what is not yet settled. A list that hides its open items will be treated as complete, and the hidden ones will surface as shortages.",
        ],
      },
      {
        heading: "Common errors in a bill of materials and a cut list",
        body: "The same mistakes recur across both documents. Naming them is a way of making them easier to catch.",
        items: [
          "A list built to a superseded drawing revision without saying so",
          "Finished quantities carried into a purchase order with no allowance",
          "A kerf of zero assumed in a nesting calculation",
          "Parts matched between documents by description instead of identification",
          "A material stated by a trade name with no thickness or condition",
          "A provisional quantity shown as though it were final",
          "An offcut treated as waste without stating the stock it came from",
          "A list with no note column, so open items have nowhere to sit",
        ],
        paragraphs: [
          "Most of these errors are invisible in the document that contains them. A superseded revision looks like any other revision, and a missing allowance looks like a clean number. What makes them findable is a second document to check against, which is why the checks above compare across documents rather than within one.",
          "The errors also compound. A kerf of zero produces a nesting that is too tight, which produces a purchase that is short, which produces a delay that no single document records as a cause. Following the chain back to the assumption is the part of the review that takes experience.",
          "No list is free of these risks, and the honest response is to make the assumptions visible so that they can be checked. A list that states its kerf, its revision and its allowances can be reviewed; a list that states only its totals cannot.",
        ],
      },
      {
        heading: "The procurement boundary",
        body: "A list prepared for one purpose is not automatically valid for another. This is the boundary that most often surprises a reader.",
        paragraphs: [
          "A bill of materials is not a purchase order. It describes what the job needs; it does not instruct anyone to buy it, and it does not account for stock on hand, minimum order quantities, supplier packaging or delivery. Those are commercial facts that a list cannot know.",
          "A cut list is not a nesting program's output. It describes what to cut from a named stock; it does not guarantee that a particular machine will achieve that nesting, because machine bed size, clamping and edge margins are properties of the machine rather than of the list.",
          "A list is valid for the revision and scope it states and for nothing else. Applied to a later revision, or to a job with a different quantity, it is a different question. The list says which revision it belongs to so that this is checkable rather than assumed.",
          "The boundary is not a disclaimer. It is the reason a list is useful at all: a document that claims to be valid for everything is valid for nothing in particular. A list that says what it is for can be trusted for that purpose and reviewed for any other.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes two document types and how they are checked. It does not establish that a list has been produced, priced, ordered or delivered.",
        paragraphs: [
          "It does not establish a price, a material cost, a supplier, a lead time or an availability for any item. No commercial figure appears on this page, and none should be inferred from the description of a list.",
          "It does not establish that a list is a purchasing instruction or a stock guarantee. A list organises information for a stated scope; it does not authorise a purchase or promise that material is available.",
          "It does not establish a yield, a nesting efficiency or a waste figure for any material or machine. Any such figure is a property of a particular stock, part set and process, and none is stated here.",
          "It does not establish that the service is operating as a released offering. It is human-delivered work beginning with a written scope review, and the description here is about structure rather than about volume.",
        ],
        links: [
          ["Read the Fabrication Job Pack", "/services/fabrication-job-pack/"],
          ["Review sample deliverables", "/services/sample-deliverables/"],
          ["Prepare a Job Pack brief", "/request-job-pack/"],
          ["All services", "/services/"],
        ],
      },
    ],
  },
  {
    path: "/services/engineering-documentation/",
    title: "Engineering documentation: keeping the rationale with the drawing.",
    eyebrow: "Documentation · Context, revision and review records",
    description:
      "What engineering documentation is for, why context comes before definition, how datum and revision control work, and what a document set cannot substitute for.",
    status: "UNVERIFIED",
    action: "/request-job-pack/",
    sections: [
      {
        heading: "What engineering documentation is for",
        body: "Engineering documentation records what a part is required to do and how that requirement is defined, so that a reviewer can follow the reasoning rather than only the geometry.",
        paragraphs: [
          "A drawing alone answers the question of what shape to make. It does not answer why the shape is that shape, which dimension is functional and which is incidental, or which decisions were still open when the drawing was issued. Those questions are what documentation carries alongside the geometry.",
          "The purpose is not administrative. A reviewer who knows the requirement can catch a dimension that contradicts it; a reviewer who sees only geometry cannot. Documentation turns a drawing from a set of instructions into a requirement that can be checked against its own intent.",
          "Documentation also survives the drawing. A part may be re-drawn, re-modelled or re-issued, and the requirement behind it changes more slowly. Keeping the requirement in a separate, dated record means that a later reader can tell whether a change to the geometry also changed what the part must do.",
          "What documentation is not is a substitute for engineering judgement. It records a requirement and the reasoning behind it. It does not certify that the requirement is correct, that the part is safe, or that any standard has been met, and those distinctions are drawn more sharply later on this page.",
        ],
      },
      {
        heading: "Context before definition",
        body: "A document that begins with dimensions begins in the wrong place. Context states what the part must do, where it operates and what it interfaces with, and the definition follows from it.",
        paragraphs: [
          "Context includes the operating environment. A part that lives outdoors is subject to corrosion, thermal movement and ultraviolet exposure; a part inside a machine is subject to vibration, load and wear. Those facts change material, finish and tolerance, and they belong at the front of the record rather than in a note.",
          "Context includes the interfaces. A part rarely exists alone, and the surfaces where it meets other parts are where the tolerance stack closes. Naming those interfaces tells a reviewer which dimensions cannot simply be nominal, because they are the ones another part is measured against.",
          "Context includes the owner of the requirement. A requirement belongs to someone: the customer, an internal engineer, a regulation or a standard. Recording who owns it means that a later question about whether it still applies has somewhere to go, rather than becoming an unanswerable query on an old drawing.",
          "Writing context first is slower than starting with dimensions, and it changes what the dimensions say. A dimension written against a stated requirement is defensible; a dimension written without one is a number that nobody can later explain, and an unexplained dimension is one that cannot safely be changed.",
        ],
      },
      {
        heading: "Defining a part: dimensions, datum and tolerance",
        body: "Definition is the part of documentation most readers expect. It is where datum and tolerance turn a shape into something that can be inspected.",
        paragraphs: [
          "A datum is the reference from which dimensions are taken. A drawing that dimensions from several unrelated references produces a part that cannot be inspected consistently, because two inspectors will measure from different places. A stated datum makes the measurement repeatable.",
          "Tolerance is attached to a dimension, and it carries a reason. A fit tolerance exists because two parts must move or hold relative to each other. A clearance tolerance exists because a fastener must pass. Documenting the reason lets a reviewer judge whether the tolerance is tight enough, loose enough or simply carried over from an old drawing.",
          "The general tolerance block is a convenience and a risk. It saves stating a tolerance on every dimension, and it invites a reader to apply it to a dimension that actually needs something tighter. Where a dimension is functional, it is toleranced explicitly rather than left to the general block.",
          "Definition also covers the features that are easy to leave implicit: thread callouts, hole depths, corner radii, edge breaks and surface finish. A feature that is not defined is a feature that will be decided at the machine, and a decision made at the machine is a decision nobody documented.",
        ],
      },
      {
        heading: "Notes, finishes and process requirements",
        body: "Notes carry the requirements that do not fit on a dimension line. They are short, and an ambiguous note is more dangerous than a missing one.",
        paragraphs: [
          "A process note names an operation and a feature. 'Hardness to be confirmed after welding' is not actionable; a note that names the feature to be treated, the condition to be achieved and the point at which it is checked is. The note is written for the person doing the operation, not for the person who will read the report.",
          "A finish note states what the finish is for. A finish that resists corrosion and a finish that provides a uniform appearance are different requirements with different processes. Documenting the purpose lets a reviewer choose an alternative when a named process is unavailable, which a bare finish name does not.",
          "Notes are also where the boundary of the document is stated. A note can say that a particular feature is outside the scope of the document, or that a supplier is responsible for a process. Those exclusions belong in the notes, because a reader who does not see them will assume the document covers them.",
          "The temptation with notes is to write too many. A document with twenty notes that repeat general workshop practice is harder to use than one with five that carry real information. The test is whether a note changes what someone does; if it does not, it is noise in a place where clarity matters.",
        ],
      },
      {
        heading: "The assumptions and open-questions register",
        body: "Every document rests on decisions that were made in its absence. Recording them is what allows the document to be reviewed rather than merely read.",
        paragraphs: [
          "An assumption is a decision that was made to keep the document moving. It might be a material chosen provisionally, a tolerance taken from a similar part, or a fit judged from experience. An assumption is legitimate as long as it is visible; it becomes a defect when it is buried in a dimension that looks deliberate.",
          "An open question is different. It is a decision that has not been made and cannot be made by the person preparing the document. Recording an open question is not an admission of failure; it is the accurate description of the state of the work, and it tells the reader what still depends on someone else.",
          "The register lists both together, with the item, the assumption or question, and the person who can resolve it. Keeping them in one place prevents the common failure in which assumptions are scattered through the document and open questions are mentioned only in a covering message that is later separated from the drawing.",
          "A document with an empty register is not necessarily complete. It may be genuinely free of assumptions, or it may be a document whose assumptions were never noticed. The register's value is that it forces the question to be asked, and a reviewer can tell which of the two cases applies by reading it.",
        ],
      },
      {
        heading: "Revision control and change records",
        body: "A document is only as useful as its revision control. A drawing without a revision history is a drawing that cannot be safely changed.",
        paragraphs: [
          "Every revision carries a number, a date and a description of what changed. The description is the part most often reduced to a single word, and it is the part a later reader needs most. 'Updated' tells a reader nothing; 'hole diameter changed to suit the purchased bearing' tells them why the revision exists.",
          "A change record links the revision to the reason. Where the reason is an open question that was resolved, or an assumption that was confirmed, the link makes the history readable as a narrative rather than a list of dates. That narrative is what lets a new reader understand the document quickly.",
          "Revision control also covers withdrawal. A document that has been superseded is marked as superseded rather than deleted, because a reader who is holding a printed copy needs to be able to find out that it is no longer current. Deleting a superseded revision removes the evidence that it existed.",
          "Where a document derives from a customer's source, the source revision is recorded alongside the document revision. That pairing is what allows a reader to tell whether a later change to the source has been absorbed. Without it, the document drifts from its own basis without any visible sign.",
        ],
      },
      {
        heading: "Reports and review records",
        body: "Not every document in a set is a drawing. Reports and review records capture what was checked, by whom and against what, and they are the evidence that the check happened.",
        paragraphs: [
          "A report records a finding against a stated basis. It names what was reviewed, the revision it was reviewed at, the criteria applied and the conclusion. A report without a stated basis is an opinion, and an opinion is not reviewable by the person who reads it next.",
          "A review record is narrower. It records that a review took place, what it covered and what it found, without necessarily carrying the detail of a full report. Its value is that it makes the review visible, which matters when a later reader needs to know whether a decision was checked.",
          "Both documents share a requirement: they name the reviewer's role rather than inventing a person. A review record that says a scope was reviewed by the person accountable for the scope is a statement about a process. A record that names an individual is a claim about that individual, and it needs consent and evidence that a role description does not supply.",
          "Reports and records are also where the limits of a review are stated. A review that checked consistency and completeness did not check engineering validity, and saying so in the record prevents a later reader from treating the review as broader than it was.",
          "Where a document set contains a report, the report and the drawing have to agree about the revision. A report written against one revision and filed with a drawing at another is a record of a check that no longer applies, and the mismatch is easy to miss because both documents look complete on their own.",
        ],
      },
      {
        heading: "What documentation cannot substitute for",
        body: "Documentation organises information. It does not perform the judgements that the information depends on, and the boundary is worth stating plainly.",
        paragraphs: [
          "Documentation does not replace responsible engineering review. A well-organised set can still describe a part that will fail, because the organisation is about clarity and the failure is about engineering. The judgement that a design is fit for its purpose belongs to a competent engineer, not to the document.",
          "Documentation does not certify anything. It is not a declaration of conformity, a safety certification or a manufacturing approval. Where a standard or a regulation applies, the document can organise the information required, and it cannot discharge the obligation or interpret the requirement.",
          "Documentation does not qualify a supplier or a process. It can specify a weld, a finish or a tolerance; it cannot establish that a particular supplier can achieve them, or that a particular process will produce them repeatably. Those are questions for the party performing the work.",
          "Documentation also does not replace the drawing. A requirement record and a drawing serve different purposes, and a set that has one without the other is incomplete in a way that is easy to miss. The document says what is required; the drawing says what shape that requirement takes.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a documentation approach. It does not establish that a document set has been produced, reviewed, certified or accepted.",
        paragraphs: [
          "It does not establish conformance with any standard, specification or regulation. No conformance is claimed, and none should be inferred from the description of a documentation method.",
          "It does not establish a certification, an approval or a manufacturing release for any part. Documentation organises information for a scope and does nothing beyond that.",
          "It does not establish a customer, a client or a delivered document set. No completed work is described, and no example on this page is drawn from a real job.",
          "It does not establish that the service is operating as a released offering. It is human-delivered work beginning with a written scope review, and the description here is about structure rather than about volume.",
        ],
        links: [
          ["Read the Fabrication Job Pack", "/services/fabrication-job-pack/"],
          ["Explore fabrication planning", "/services/fabrication-planning/"],
          ["Review sample deliverables", "/services/sample-deliverables/"],
          ["All services", "/services/"],
        ],
      },
    ],
  },
  {
    path: "/services/fabrication-planning/",
    title: "Fabrication planning: choosing the route before material is cut.",
    eyebrow: "Planning · Sequence, risk and the scope split",
    description:
      "What fabrication planning decides, why process choice is a trade, how sequence and fit-up risk are considered, and which decisions remain with the customer, the fabricator and the engineer.",
    status: "UNVERIFIED",
    action: "/request-job-pack/",
    sections: [
      {
        heading: "What planning is, and what it is not",
        body: "Planning connects an intended part to a route through material, process and inspection. It is a set of decisions about how the work will happen, not a promise about the result.",
        paragraphs: [
          "A drawing says what the part is. Planning says how it gets made: which operation comes first, what holds it, where it is measured and what could go wrong. Those decisions exist whether or not they are written down, and writing them down is what makes them reviewable before material is committed.",
          "Planning is not manufacturability assurance. A plan can identify a risk and describe how it will be managed; it cannot guarantee that a part is producible, that a machine will hold a tolerance or that a process will repeat. Those outcomes depend on the equipment and the people doing the work.",
          "Planning is not a schedule either. It orders operations rather than dates. A plan may say that a face is machined before a hole is drilled because the hole references the face, and it does not say when either happens. Order and timing are different questions.",
          "What planning does is make the assumptions visible early. A plan that states the stock size, the setup, the datum and the inspection points allows a reviewer to disagree before anything is cut, which is the cheapest moment to disagree. After the first cut, disagreement costs material.",
        ],
      },
      {
        heading: "Part intent and the dimensions that matter",
        body: "Planning begins with intent. Until the purpose of the part is understood, no process decision can be justified, because every process decision trades one property against another.",
        paragraphs: [
          "Intent separates the dimensions that matter from the ones that merely describe the part. A locating bore, a mounting face and a mating diameter are functional; an overall length is often nominal. A plan that treats all dimensions alike will spend effort controlling the ones that do not need it and may miss the ones that do.",
          "Intent also identifies the load path and the environment. A part that carries a load has a direction of loading, and that direction can suggest which surfaces are machined and how a joint is oriented. A part in a corrosive environment may need a material or a finish decision before any geometry is fixed.",
          "Quantity is part of intent. A single part and a batch of a hundred are planned differently: the single part is checked as it goes, and the batch invites a fixture and a first-article check. A plan that ignores quantity will choose a route that suits neither.",
          "Where intent is unclear, the honest planning move is to ask rather than to assume. A plan built on a guessed purpose is a plan that may be internally consistent and wrong, and the wrongness will only appear when the part is used. Asking is cheap; reworking a misunderstood part is not.",
        ],
      },
      {
        heading: "Process selection is a trade, not a lookup",
        body: "Choosing a process is choosing which properties to protect and which to accept. There is rarely a single correct answer, and the trade belongs in the plan.",
        paragraphs: [
          "Cutting processes differ in kerf, heat input and edge quality. Laser cutting gives a fine kerf and a heat-affected edge; waterjet cutting avoids heat and is slower; plasma cutting is fast and leaves a rougher edge. The plan names the process and, where it matters, the reason it was chosen.",
          "Forming processes differ in how much they stretch or thin the material. A press-brake bend changes the material length, so a flat pattern has to account for the bend allowance. A plan that ignores the allowance produces a part that is short by exactly the amount the material stretched.",
          "Joining processes differ in heat input and distortion. Welding introduces heat that moves the material, and the plan accounts for it in the sequence and in the allowance. A mechanical joint avoids the heat and adds fasteners, access and a different set of tolerances.",
          "Machining processes differ in how the part is held. A part that cannot be held rigidly cannot be machined to a tight tolerance, regardless of the machine's accuracy. The plan considers workholding as part of process selection rather than as a detail to be solved at the machine.",
        ],
      },
      {
        heading: "Sequence, setup and access",
        body: "Sequence is the order of operations, and it is decided by what each operation needs to reference and to reach. A sequence chosen for convenience is often a sequence that has to be undone.",
        paragraphs: [
          "The first rule of sequence is to machine the datum before the features that reference it. A hole drilled from an unmachined face inherits the roughness of that face, and no amount of care at the drill changes that. Machining the datum first gives every later feature a clean reference.",
          "The second rule is to keep access. A feature that is reachable before an assembly is welded may be unreachable afterwards, and a plan that sequences the weld first has created a problem it cannot solve. Where an operation has to happen before another, the plan says so and explains why.",
          "Setup is the third consideration. Each setup introduces a new chance for alignment error, so a plan that minimises setups reduces the opportunity for error. Where a part cannot be finished in one setup, the plan says how the second setup is referenced to the first.",
          "Sequence also affects inspection. A dimension that can be checked before an assembly is easier to check than one that has to be measured on the finished item. Placing the check at the point where the dimension is still accessible is part of planning, not an afterthought.",
        ],
      },
      {
        heading: "Distortion, fit-up and weld considerations",
        body: "Heat and restraint move material. A plan that ignores them is a plan that discovers the movement after the part is welded.",
        paragraphs: [
          "Welding introduces local heat, and the surrounding cooler material restrains it. The result is distortion: the part bends, cups or shrinks in a way that depends on the joint, the material and the sequence. A plan can reduce the effect by balancing the weld sequence, by allowing for it in the allowance, or by adding a straightening step.",
          "Fit-up decides how much of the distortion appears. A joint with a gap welds differently from a joint that is tight, and a joint held in a fixture moves differently from one that is free. The plan states the fit-up expectation, because a welder who does not know it will make the decision at the bench.",
          "Some materials are more prone to movement than others, and a plan that treats all steels alike will be surprised by the one that moves. The plan does not need to predict the movement; it needs to say which joints are likely to move and how that will be handled.",
          "Distortion cannot be eliminated by a document, and a plan that claims to eliminate it would be overclaiming. What a plan can do is name the risk, choose a sequence that reduces it, and state what will be done if it appears. That is a manageable plan rather than a guarantee.",
        ],
      },
      {
        heading: "Inspection points in a plan",
        body: "A plan decides when the work is checked, not only what is checked. Checking at the wrong point produces a measurement that cannot be used.",
        paragraphs: [
          "Some dimensions can only be checked before an assembly. A bore that is enclosed by a welded cover, a face that is covered by a mating part, or an internal clearance that closes on assembly all have to be measured while they are accessible. The plan places the check before the operation that closes the access.",
          "Some checks are process checks rather than dimensional ones. A weld visual check, a fit check on a thread and a check that a surface is prepared before coating are all points where a decision is made about whether to continue. The plan names them so that they are not skipped for speed.",
          "Some checks exist to catch a specific risk. If distortion is the concern, the plan places a check after the operation most likely to cause it. A check placed at the end catches a problem that has already propagated; a check placed at the risk point catches it while it can still be corrected.",
          "The plan does not decide the acceptance criteria; it places the checks. The criteria come from the drawing, the requirement and the scope. A plan that states a check without a basis is an observation, and an observation does not tell anyone whether the work may continue.",
        ],
      },
      {
        heading: "Tooling, fixtures and workholding questions",
        body: "Tooling is often the difference between a plan that works and one that does not, and it is the part most often left out of a first discussion.",
        paragraphs: [
          "Workholding decides what the machine can achieve. A part held in a vice has a different accessible envelope from one held on a fixture, and a thin part held only at its edges will deflect under a cutting load. The plan names the holding method because the tolerance depends on it.",
          "A fixture can make a repeated operation repeatable, and it costs time to design and build. Whether a fixture is justified depends on the quantity and the tolerance: one part may be held and shimmed by hand, and a batch of a hundred may need a fixture to be consistent. The plan states which case applies.",
          "Tooling also includes the consumables and the tool access. A deep pocket may need a long-reach tool that deflects more than a short one; a small internal corner may need a tool that cannot reach it. Those are process facts that a plan records because they change the achievable geometry.",
          "Where tooling is the customer's or the fabricator's responsibility is a scope question. The plan can identify that a fixture is needed and state who provides it. It cannot assume a fixture exists, because assuming is how a plan acquires a dependency that nobody agreed to.",
        ],
      },
      {
        heading: "What remains with whom",
        body: "Planning is useful only if it is clear which decisions the plan makes and which remain with someone else. The scope split is part of the plan.",
        paragraphs: [
          "Some decisions belong to the customer: the purpose, the interfaces, the environment and the acceptance criteria. The plan can record them and cannot make them. A plan that invents a purpose has taken a decision that was not its to take.",
          "Some decisions belong to the fabricator: the machine, the setup, the tooling and the practical order of operations at the bench. The plan can recommend a route and the fabricator may have a better one. Treating the plan as binding on the fabricator removes the judgement that makes the work reliable.",
          "Some decisions belong to the responsible engineer: whether a design is fit for purpose, whether a tolerance is appropriate and whether a standard applies. The plan can record a requirement and cannot validate it. That boundary is what keeps the plan from becoming a safety claim.",
          "Writing the split down prevents the most common planning failure, which is an unassigned decision. A plan that names who owns each open question is a plan that can be executed; a plan that leaves the ownership implicit will find the question answered by whoever is standing nearest the machine.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a planning approach. It does not establish that a plan has been produced, that a part is manufacturable or that any process will achieve a stated result.",
        paragraphs: [
          "It does not establish a promise of manufacturability, safety, availability, capacity or a fixed lead time. Planning is a set of decisions about how work might happen, not a guarantee about its outcome.",
          "It does not establish a yield, a tolerance achievement or a distortion figure for any material or machine. Those are properties of a particular part, process and equipment, and none is stated here.",
          "It does not establish a customer, a client or a planned job. No completed work is described, and no example on this page is drawn from a real job.",
          "It does not establish that the service is operating as a released offering. It is human-delivered work beginning with a written scope review, and the description here is about structure rather than about volume.",
        ],
        links: [
          ["Read the Fabrication Job Pack", "/services/fabrication-job-pack/"],
          [
            "Explore engineering documentation",
            "/services/engineering-documentation/",
          ],
          ["Explore BOM and cut lists", "/services/bom-cut-list/"],
          ["All services", "/services/"],
        ],
      },
    ],
  },
];

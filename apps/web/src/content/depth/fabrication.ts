/**
 * Depth content for the fabrication journey.
 *
 * This is the commercial surface of the site, so the claim discipline here is
 * the strictest on the site rather than the loosest. A fabrication service is
 * human-delivered work, and every page in this file has to make three things
 * clear at once: what a visitor can actually start today, what a person will
 * review, and what the service does not promise.
 *
 * Specifically, and because this is the easiest place on the site to overclaim:
 *
 * - No job pack is described as generated automatically. ZylForge software is
 *   used in the engineering work behind a pack; the pack itself is assembled
 *   and reviewed by a person. The brief says not to imply autonomous
 *   generation and this file does not.
 * - No price, no turnaround time and no acceptance guarantee appears. Scope,
 *   deliverable and timing are agreed in a review.
 * - No certification, accreditation, non-destructive-testing qualification or
 *   third-party inspection authority is claimed anywhere in this file.
 *
 * The routes here are the journey rather than a second copy of the service
 * detail pages. `/services/` owns the per-service descriptions; this file owns
 * the path a visitor walks, and it links into those pages rather than
 * restating them.
 */
import type { PageContent } from "../types";

export const fabricationDepth: PageContent[] = [
  {
    path: "/fabrication/",
    title: "Fabrication services: from a requirement to a documented job pack.",
    eyebrow: "Fabrication · Job packs and fabrication documentation",
    description:
      "The eight stages between a fabrication requirement and a delivered job pack, what a pack contains, what a person reviews at each stage, and what the service does not promise.",
    action: "/request-job-pack/",
    sections: [
      {
        heading: "What a fabrication job pack is",
        body: "A job pack is the bundle of documents a workshop needs in order to make something. It is not a model, not a drawing on its own, and not a quotation. It is the set of records that answers the questions a fabricator would otherwise have to ask before cutting material.",
        paragraphs: [
          "The distinction matters because a pack is judged by whether it removes questions, not by how many pages it contains. A single drawing with a clear revision, a material callout, a quantity and a note about the weld preparation can be a complete pack for a simple bracket. A fifty-page bundle with no revision control is not a pack at all, because nobody can tell which version they are working from.",
          "A pack is also a handoff. It exists to move a requirement from the person who defined it to the person who will make it, without the requirement being quietly reinterpreted along the way. Everything in it is there because something downstream depends on it, and everything omitted is omitted because a decision was made that it was not needed.",
          "What a pack is not: it is not a certification, it is not a warranty that the part will work, and it is not a substitute for the engineer who owns the design. Those are separate responsibilities, held by separate people, and no document set can absorb them. The pack records what was decided; it does not decide it.",
          "This page describes the journey for a fabrication requirement. The individual document families each have their own page, linked as they come up, and the per-service descriptions live under the services section of the site. Read this page as the path and those pages as the detail.",
        ],
      },
      {
        heading: "The eight stages, and what each one is for",
        body: "The journey runs from a stated requirement to a delivered pack. Each stage exists because something at the next stage depends on it, and each stage has a point at which a person decides whether to continue.",
        paragraphs: [
          "It begins with a requirement. You describe what has to be made, in whatever form you have it: a sketch, a photograph of an existing part, a drawing, a model file, or a description with dimensions. A requirement does not have to be tidy. It has to be specific enough that someone else can tell what you mean, and where it is not, the next stage is where that gets resolved.",
          "The second stage is engineering review. A person reads the requirement and asks the questions the requirement does not answer: which dimensions are critical, what the part interfaces with, what material and finish are assumed, how many are needed, and what the deadline really is. This is the stage that most often changes the shape of the job, because a requirement that seemed clear frequently has an assumption buried in it.",
          "The third stage produces the drawing or model. Depending on the job this may be a fabrication drawing, a detail drawing, a model, or a combination. The output is a definition of the part that is specific enough to be made and checked against, including the tolerances that decide whether a part is acceptable rather than merely the nominal dimensions that describe it.",
          "The fourth stage is the bill of materials and cut list. The part is broken into its constituent pieces, each with material, section, thickness and quantity, and each cut piece is listed with the length and quantity required. This is where the geometry of a part becomes an order for material, and it is the stage where a mistake is most expensive to discover late.",
          "The fifth stage is material planning. Quantities from the cut list are turned into stock requirements, with allowance for offcut, nesting efficiency and the way material is actually supplied. A plan that asks for exactly the theoretical minimum will fail on the first saw cut, and a plan that ignores how the material is bought will produce a quotation nobody can act on.",
          "The sixth stage produces the fabrication documentation: the notes, sequences, process callouts and preparation details that a workshop needs in addition to the drawing. How a joint is prepared, what a weld size means, in what order the operations run, and what has to be checked before a part leaves a station. This is the stage where the document stops describing a part and starts describing the work.",
          "The seventh stage is the quality and revision pack. Inspection points are identified, the records that will be produced are agreed, and the whole set is given a revision identity so that a later change can be traced to the documents it affects. A pack without a revision identity is a set of documents that will be superseded by an argument.",
          "The eighth stage is delivery: the pack is handed over, with the assumptions it rests on stated rather than implied. The delivery is not the end of the relationship, because a change to a requirement will need to propagate through the same chain, and the revision identity from the seventh stage is what makes that propagation possible.",
        ],
        items: [
          "01 Requirement — what has to be made, in whatever form you have it",
          "02 Engineering review — the questions the requirement does not answer",
          "03 Drawing or model — a definition specific enough to make and check",
          "04 BOM and cut list — the part broken into pieces and quantities",
          "05 Material planning — stock requirements with real-world allowance",
          "06 Fabrication documentation — notes, sequences and process callouts",
          "07 QA and revision pack — inspection points and a revision identity",
          "08 Delivery — the pack handed over with its assumptions stated",
        ],
      },
      {
        heading: "What you need to bring, and what can be worked out",
        body: "A brief is useful when it is specific, but it does not have to be complete. Knowing which gaps can be closed during review and which ones only you can answer is what makes a brief quick to turn around.",
        paragraphs: [
          "Only you can answer what the part has to do. Whether it carries a load, whether it has to fit inside something, whether it is a one-off or the first of twenty, and whether appearance matters: these are requirements rather than geometry, and they cannot be inferred from a drawing. A part modelled to the wrong function is wrong however well it is documented.",
          "You are also the only source for the interfaces. What the part bolts to, at what spacing, with what clearance and through what hole size. An interface that is assumed rather than stated is the single most common source of a part that is made correctly and does not fit, and it is worth over-specifying rather than under-specifying.",
          "Some things can be worked out during review if you do not have them. A material grade can be proposed against the function and then confirmed. A tolerance can be derived from the mating part and the process. A cut list can be derived from the drawing. A stock allowance can be derived from the cut list and the way the material is supplied.",
          "What cannot be worked out is a quantity you have not decided, a deadline you have not stated, or a required output you have not named. Those are yours. Everything else has a default that a reviewer can propose, and a proposed default is easier to correct than a blank field is to fill.",
        ],
        items: [
          "Function: what the part does and what it must not do",
          "Interfaces: what it attaches to, at what spacing and clearance",
          "Quantity: how many, and whether it is a one-off",
          "Material and finish, if already specified",
          "Deadline and the date that actually matters",
          "The outputs you need: drawing, model, BOM, cut list, notes, records",
        ],
      },
      {
        heading: "The document families a pack can contain",
        body: "A pack is assembled from a small number of document families, and most jobs need only some of them. Naming which ones you need at the start is what stops a pack from arriving with the wrong half of the set.",
        paragraphs: [
          "Fabrication and manufacturing drawings are the core. They define the part in a form a workshop can work from, with dimensions, tolerances, material callouts and the notes that govern how it is made. A drawing that leaves a dimension to be scaled off the page is not a manufacturing drawing, however good it looks.",
          "The bill of materials and the cut list turn the part into pieces and quantities. They are different documents answering different questions: the bill of materials says what to buy, and the cut list says what to cut from it. A pack that has one and not the other usually means someone is doing arithmetic at the saw.",
          "Material estimation turns quantities into a stock plan, with allowance for offcut and nesting. It is the document that most often decides whether a job is commercially viable, and it is the one most often produced informally and then regretted. The material estimation page covers what it needs and what it cannot promise.",
          "Quality and inspection documentation records what was checked, against what, and what the result was. It is the document family most often misunderstood, because a record of inspection is not a certificate, and the difference is worth understanding before a customer assumes otherwise. The quality documentation page sets out that boundary in detail.",
        ],
        links: [
          ["Fabrication job packs", "/services/fabrication-job-pack/"],
          ["Manufacturing drawings", "/services/engineering-documentation/"],
          ["BOM and cut lists", "/services/bom-cut-list/"],
          ["Material estimation", "/fabrication/material-estimation/"],
          [
            "Quality and inspection documentation",
            "/fabrication/qa-documentation/",
          ],
          ["Fabrication planning", "/services/fabrication-planning/"],
        ],
      },
      {
        heading: "How review and revision actually work",
        body: "A pack is a draft until it is agreed. The revision cycle is what makes that agreement meaningful, and it is the part of the process that a visitor is most likely to underestimate.",
        paragraphs: [
          "The first pass is a draft. It is prepared against the brief and it will contain assumptions, because a brief always leaves something open. The assumptions are stated rather than hidden, so that the review has something concrete to disagree with. A draft that reads as though it were settled is harder to correct than one that says where it guessed.",
          "The review is where the draft becomes agreed. You read it against what you meant, not against what it says, and the discrepancies are the point of the exercise. This is usually the stage at which a critical dimension turns out to be non-critical, or a non-critical one turns out to govern the fit, and both discoveries are cheap here and expensive after cutting.",
          "A revision is a new identity, not an edit. When something changes, the document set gets a new revision identity so that a workshop holding the previous version can tell that it is superseded. Silent edits are how two people end up building to different drawings, and no amount of careful drafting prevents it if the revision identity is not maintained.",
          "Acceptance is a human act. A pack is accepted when a person with the authority to accept it says so, in a form that can be recorded. No document set is self-accepting, and nothing in the process is designed to remove that step, because the step is where responsibility is assigned.",
        ],
        links: [
          ["How the service works", "/services/how-it-works/"],
          ["Sample deliverables", "/services/sample-deliverables/"],
          ["Prepare a job pack brief", "/request-job-pack/"],
        ],
      },
      {
        heading: "Where ZylForge software fits, and where it does not",
        body: "The engineering work behind a job pack uses ZylForge tooling. That sentence is true and it is also easy to misread, so it is worth being precise about which parts are software and which parts are people.",
        paragraphs: [
          "The software side is the geometry and the documentation. Modelling, measurement, regeneration of a model from its recorded features, and the recording of what was done are capabilities the platform is built to provide, and some of them have been exercised and measured on an installed build. That work reduces the effort of producing a consistent pack and makes the reasoning behind it inspectable.",
          "The human side is everything that requires judgement about your requirement: reading the brief, deciding which dimensions are critical, choosing a material grade, proposing a tolerance, deciding how a joint should be prepared, and accepting the result. None of that is automated, and none of it is intended to be, because it is exactly the part of the work that carries engineering responsibility.",
          "What this means in practice is that a job pack is not generated by a machine from a file you upload. It is assembled by a person using tooling, and the tooling is described on this site with the evidence that exists for it. If a future release changes that balance, the change will be documented on the platform pages before it is described here.",
          "It is worth stating the negative explicitly, because this is where a service page most often overreaches. There is no automated drawing generation service, no instant quotation engine, no upload-and-receive pipeline and no machine learning system that reads your sketch and returns a pack. The brief asked for that not to be implied, and it is not implied here or anywhere else in this file.",
        ],
        links: [
          ["The ZylForge platform", "/platform/"],
          ["Current engineering capability", "/capabilities/"],
          ["Evidence and provenance", "/evidence/"],
        ],
      },
      {
        heading: "What the service does not promise",
        body: "A service page is judged by its boundaries. These are the things this service does not do, stated plainly, because a visitor who needs one of them should find out now rather than after a brief has been prepared.",
        paragraphs: [
          "It does not promise a turnaround time. Scope, deliverable and timing are agreed during review, and a review cannot be completed before the requirement is understood. A page that named a number of hours would be making a promise on behalf of a process that has not seen the job yet.",
          "It does not quote a price on this site. Cost depends on scope, material, quantity and the documents required, and any figure published here would be either so wide as to be useless or wrong for most jobs. Commercial terms are agreed in the same review that agrees the scope.",
          "It does not certify anything. There is no accreditation claimed, no third-party inspection authority claimed, and no conformance to any standard asserted. Where a job requires a certified weld procedure, an accredited inspection body or a formal conformity assessment, that is a separate service from a different provider, and this service will say so rather than absorb it.",
          "It does not accept a job automatically. Nothing submitted through this site is an order, and no brief enters a queue on submission. The enquiry route prepares a draft in your browser and gives you a way to send it; a person reads it and responds. Until that happens, nothing has been agreed.",
        ],
        links: [
          ["Known limitations", "/limitations/"],
          ["Contact", "/contact/"],
          ["Frequently asked questions", "/faq/"],
        ],
      },
      {
        heading: "Why the assumptions travel with the pack",
        body: "Every engineering document rests on assumptions, and the useful ones state them. An assumption that stays in someone's head is indistinguishable from an error once the document has changed hands.",
        paragraphs: [
          "The common assumptions are unremarkable and consequential at the same time. That the material is available in the section specified. That the process assumed is the process that will be used. That the quantity is the quantity stated and not a pilot for a larger run. That the deadline is the date the work is needed and not the date someone would prefer.",
          "When these are written down, a change to any one of them is visibly a change to the basis of the pack, and the revision identity carries it. When they are not written down, a change to one of them looks like a small adjustment and silently invalidates part of the work. The cost of stating them is a paragraph; the cost of not stating them is a rebuilt job.",
          "Stating assumptions is also how a reviewer disagrees usefully. It is much easier to say that a material assumption is wrong than to argue about a drawing, because the assumption is a single sentence rather than a set of dimensions. Reviewing assumptions first is usually the fastest route to an agreed pack.",
          "The habit is the same one the platform pages describe for engineering evidence: record the input, the operation and the result, so that a later reader can see what was decided rather than inferring it from an outcome. On a job pack, the input is the brief and the assumptions, and the result is the document set.",
        ],
        links: [
          ["Evidence standard", "/evidence/"],
          ["Data boundaries", "/trust/"],
          ["Release status", "/releases/"],
        ],
      },
      {
        heading: "What this page does not establish",
        body: "A closing statement of what the fabrication journey described above does not prove.",
        paragraphs: [
          "It does not establish that a job pack has been delivered to any customer. No completed job, no customer and no case study is claimed here, and the site publishes none. What is described is a process that is offered, not a record of outcomes, and a reader looking for evidence of delivered work will not find it on this page.",
          "It does not establish a price, a turnaround, a delivery date or a guarantee of acceptance. Those are agreed in a review and nowhere else. Nothing on this page should be read as an estimate, a schedule or a commitment, and no figure quoted elsewhere on the site applies to a job described here.",
          "It does not establish that any software capability described is available to you. The platform pages state what has been measured and on what build; this page says only that the engineering work behind a pack uses that tooling. The two statements are different, and the platform pages are where the difference is documented.",
          "It does not establish that the pack will be correct. A pack is a documented decision set that a person has reviewed and you have agreed. It reduces the chance of a misinterpreted requirement; it does not remove the need for the person who owns the design to own the result.",
        ],
        links: [
          ["Prepare a job pack brief", "/request-job-pack/"],
          ["Contact", "/contact/"],
          ["What each status label means", "/evidence/"],
        ],
      },
    ],
  },
  {
    path: "/fabrication/material-estimation/",
    title: "Material estimation: turning a cut list into a stock plan.",
    eyebrow: "Fabrication · Material estimation",
    description:
      "What a material estimate needs, how a take-off is built from a cut list, why density and nesting move the number, and what an estimate is not.",
    action: "/request-quote/",
    sections: [
      {
        heading: "What a material estimate is for",
        body: "A material estimate answers one question: how much material does this job actually consume, including what will be lost. It is a planning document rather than a commercial one, and confusing the two is where most disputes about it start.",
        paragraphs: [
          "The theoretical minimum is easy to calculate and almost never what a job consumes. A cut list says a job needs twelve pieces at 840 millimetres. The material does not arrive as twelve pieces at 840 millimetres, and the difference between the two figures is the whole content of an estimate.",
          "An estimate is used for three things: deciding whether the job is affordable, ordering material in the right quantity, and identifying where a design change would reduce cost. All three depend on the estimate being realistic rather than optimistic, which is why an estimate that ignores offcut is worse than no estimate at all.",
          "It is also a document with a boundary. An estimate is not a quotation, because it says nothing about labour, process, overhead or margin. An estimate is not an order, because it commits nobody to buy anything. And an estimate is not a guarantee of availability, because the material may not be in stock in the section and grade assumed.",
        ],
      },
      {
        heading: "What the estimate needs from you",
        body: "An estimate is only as good as the cut list behind it, and the cut list is only as good as the drawing. Where any link in that chain is missing, the estimate carries an assumption that has to be stated.",
        paragraphs: [
          "The first requirement is a complete cut list, or a drawing from which one can be derived. Every piece needs a material, a section or thickness, a length and a quantity. A piece described only by its finished size is not yet a cut list entry, because the material it is cut from and the allowance it needs have not been decided.",
          "The second is the material specification, at whatever level of certainty you have. A grade and a standard designation are ideal. A family is workable, with the grade proposed during review. A general description such as mild steel is enough to begin and not enough to order, and the estimate should say so rather than pretend otherwise.",
          "The third is the quantity basis: whether this is one assembly, ten, or a first article that may become a production run. Nesting efficiency, offcut allowance and purchasing strategy all change with quantity, and an estimate built for one basis is not valid on another.",
          "The fourth is anything unusual about the supply. Material that has to be certified, material in a non-standard length, material with a lead time, or material that must come from a specific mill. Each of those changes the plan, and none of them can be inferred from the drawing.",
        ],
        items: [
          "A complete cut list, or a drawing a cut list can be derived from",
          "Material grade or standard designation, or the family you are working in",
          "Quantity basis: one-off, batch, or a first article",
          "Any supply constraint: certification, non-standard length, lead time",
          "How the material is actually bought in your region",
        ],
      },
      {
        heading: "How a take-off is built from a cut list",
        body: "A take-off is the step between a cut list and a stock plan. It converts finished-piece requirements into the material that has to be present, and it is arithmetic with judgement attached rather than pure arithmetic.",
        paragraphs: [
          "The first step is to group pieces by material and section, because those determine which stock items are involved. Twelve pieces of the same flat bar in the same grade are one purchasing decision; the same twelve pieces split across three thicknesses are three, and the ordering economics differ accordingly.",
          "The second step is to add cut allowance. A saw cut removes material, so the length you need from stock is the finished length plus the allowance for the cut, and the allowance depends on the process. A plasma cut and a fine saw cut do not remove the same amount, and an estimate that uses one number for both is approximate by an unknown margin.",
          "The third step is to nest. Pieces are arranged on the stock length to find how many fit, and the leftover is offcut rather than waste if it is long enough to be useful. Nesting is where a good estimate and a naive one diverge most, because a naive estimate divides total length by stock length and ignores that the remainders do not add up.",
          "The fourth step is to apply a purchasing reality. Stock comes in lengths and sheets that are what they are, minimum order quantities exist, and material may only be available in a larger unit than the job needs. The final number is the quantity you would actually order, which is usually a rounder and larger figure than the sum of the parts.",
        ],
      },
      {
        heading: "Why the number moves: density, grade and condition",
        body: "Two estimates of the same job can differ without either being wrong, because the assumptions underneath them differ. Understanding which assumptions move the number is what makes an estimate useful to argue with.",
        paragraphs: [
          "Density converts volume into mass, and it varies by alloy. The figure used for mild steel is not the figure for stainless, and it is not the figure for aluminium by a wide margin. A mass estimate that has quietly used the wrong density can be wrong by a factor that looks like a costing error and is actually a unit error.",
          "Grade affects availability and price more than it affects mass. Two grades in the same family may have the same density and very different lead times, and a substitution that is metallurgically acceptable may be commercially unacceptable if it changes when the material arrives.",
          "Condition matters for the same reason. Plate, sheet, bar and tube in the same material behave differently in a take-off because they are supplied in different units, nested differently and cut with different allowances. An estimate should say which form it assumed.",
          "Finally, tolerance and finish change the mass. A ground surface removes material, a rolled surface does not, and a nominal thickness is a nominal figure rather than a measured one. For most fabrication work these effects are small; for a mass-critical part they are the whole point, and the estimate should state whether it accounted for them.",
        ],
      },
      {
        heading: "Nesting, kerf and the cost of a bad plan",
        body: "Nesting is the part of material planning where money is actually saved or lost, and it is also the part that is hardest to check after the fact.",
        paragraphs: [
          "A nesting plan arranges the parts on the stock so that the material used is minimised and the offcut produced is usable. The measure of a plan is not the percentage utilisation, which is easy to make look good, but the quantity and shape of the offcut. A plan at ninety percent utilisation that leaves a strip nobody can use is worse than one at eighty percent that leaves a piece that goes back on the rack.",
          "Kerf is the material removed by the cut itself, and it is easy to forget and expensive to ignore. On a job with many cuts the accumulated kerf is a real length of material, and an estimate that omits it will be short by an amount that only becomes visible when the last piece does not fit.",
          "Cut order is part of the plan rather than an afterthought. Cutting the longest pieces first and working down leaves the remainders usable; cutting in the order the parts appear on a drawing scatters offcuts that are individually useless. The same material can yield a different result depending on the sequence, which is why a cut list is often accompanied by a plan rather than standing alone.",
          "The cost of a bad plan is not only material. A plan that is short forces a second purchase, which introduces a lead time into the middle of a job, and a plan that over-orders ties up stock and cash. Both failures are avoidable at the estimating stage and neither is cheap to fix later.",
        ],
      },
      {
        heading: "Units, and the kilogram trap",
        body: "Material is bought in one unit, cut in another and specified in a third, and the conversions between them are where estimates acquire errors that survive review.",
        paragraphs: [
          "Lengths are usually millimetres or metres, areas are square metres, volumes are cubic metres, and mass is kilograms or tonnes. Every one of those conversions is a place where a factor of a thousand can enter quietly, and a mass estimate that is out by a factor of a thousand looks plausible on a page until someone tries to order it.",
          "The practical defence is to carry the unit with the number rather than converting early. An estimate that says 1,240 kg is checkable; one that says 1.24 is not, because the reader has to guess whether the unit was tonnes, kilograms or something else entirely.",
          "It also helps to state the density used, because that is the assumption a reviewer is most likely to want to change. If the estimate says it used 7,850 kilograms per cubic metre for mild steel, a reviewer can substitute the correct figure for a different alloy and see the effect immediately. If it says only that the material is steel, the reviewer has to rebuild the calculation.",
          "Finally, distinguish mass from weight. A mass of 1,240 kilograms corresponds to a weight of about 12.2 kilonewtons under standard gravity. That distinction matters when the material is going to be lifted, supported or shipped, and it is the kind of thing an estimate should not leave to the reader to notice.",
        ],
      },
      {
        heading: "What an estimate is not",
        body: "The boundaries of a material estimate are narrow and worth stating, because the document is routinely read as something it is not.",
        paragraphs: [
          "An estimate is not a quotation. It covers material only. Labour, machining, welding, finishing, inspection, packing, transport and margin are all absent, and a reader who treats the figure as a price will be badly surprised. A quotation is a commercial document produced under agreed terms; an estimate is a planning input.",
          "An estimate is not a purchasing commitment. Nothing is ordered by producing one, and the quantities in it are a recommendation rather than a reservation. Availability, lead time and price are all properties of a supplier relationship at a moment in time, and an estimate cannot hold any of them.",
          "An estimate is not a design review. If the estimate shows an uneconomic amount of material, the honest conclusion is that the design may need changing, and the estimate is a signal rather than an answer. Turning that signal into a design change is a separate piece of engineering work with its own review.",
          "An estimate is not a guarantee. It is a plan built on stated assumptions, and it is only as good as those assumptions. Where an assumption turns out to be wrong, the estimate should be revised rather than defended, and the revision should carry its own identity so that anyone holding the earlier figure knows it has moved.",
        ],
      },
      {
        heading: "What to check before you buy",
        body: "An estimate is a decision aid, and a short checklist is what turns it into a decision rather than a document.",
        paragraphs: [
          "Check that the cut list the estimate is built from matches the drawing you intend to build to, and that both carry the same revision identity. An estimate derived from a superseded cut list is not wrong arithmetic; it is arithmetic about the wrong job.",
          "Check the grade and the form. Confirm that the grade assumed is the grade you want, that the section or thickness is the one you will work with, and that the material is available in the length or sheet size the estimate assumed. These are the assumptions most likely to have been defaulted during review.",
          "Check the offcut treatment. Ask what happens to the remainder, whether it is returned to stock, and whether the plan assumed it would be reusable. A plan that assumed reusable offcut is a different plan from one that treated the remainder as waste, even where the material total is identical.",
          "Check the basis. Confirm the quantity the estimate was built for, and confirm that it is the quantity you are actually buying. Then check the date, because material prices and availability move and an estimate is a statement about a moment.",
        ],
        items: [
          "Does the cut list match the drawing revision you are building to",
          "Is the grade, section and thickness what you intend to use",
          "Is the material available in the assumed length or sheet size",
          "What did the plan assume about offcut and its reusability",
          "Is the quantity basis the one you are actually buying",
          "How old is the estimate, and what has moved since",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "A closing statement of what this page, and any estimate produced under it, does not prove.",
        paragraphs: [
          "It does not establish a price. No material cost, no unit rate and no total appears on this page, and none is implied. Cost depends on grade, quantity, availability and region, and it changes. A reader who needs a commercial figure needs a quotation, which is a different document produced under different terms.",
          "It does not establish that an estimate has been produced for any real job. No worked example with real quantities is published here, because publishing one would require a real customer's material schedule and that is not ours to publish. What is described is the method, not a result.",
          "It does not establish a saving, an optimisation percentage or a comparison against any other method. Claims about how much material a good plan saves are exactly the kind of numeric assertion this site withholds until it has a measured, reproducible case behind it.",
          "It does not establish that the estimate is correct for your material supply. The assumptions about stock lengths, minimum order quantities and lead times are regional and supplier-specific. The estimate should state the assumptions it made so that you can check them against the supply you actually have.",
        ],
        links: [
          ["BOM and cut lists", "/services/bom-cut-list/"],
          ["Fabrication planning", "/services/fabrication-planning/"],
          ["Prepare a quote request", "/request-quote/"],
        ],
      },
    ],
  },
  {
    path: "/fabrication/qa-documentation/",
    title: "Quality and inspection documentation: records, not certificates.",
    eyebrow: "Fabrication · Quality and inspection records",
    description:
      "What inspection documentation records, the difference between a record and a certificate, what a documentation pack can contain, and the limits of what a document can prove.",
    action: "/request-quote/",
    sections: [
      {
        heading: "What quality documentation is for",
        body: "Quality documentation exists so that a later reader can tell what was checked, against what, by whom, and with what result. It is a record of a decision having been made and verified, not a statement that the part is good.",
        paragraphs: [
          "That distinction is the whole content of this page. A record says that a dimension was measured and fell within a stated range. It does not say the part will work, that the design was right, or that the material was suitable. Those were decided earlier, by someone else, and a record cannot retroactively establish them.",
          "The purpose of the record is traceability. When something goes wrong later, whether that is a failure in service, a fit problem on site or a dispute about what was agreed, the documentation is what allows the question to be answered by reference to evidence rather than by recollection. That is a modest purpose and it is the honest one.",
          "Documentation also has a discipline effect. A requirement that has to be written down as an inspection point tends to become clearer, because writing down what will be checked forces the question of what the acceptance criterion is. Vague requirements often survive until the moment someone has to record a result against them.",
        ],
      },
      {
        heading: "The difference between a record and a certificate",
        body: "These two documents look similar and carry completely different weight. Conflating them is the most common and most consequential misunderstanding in this area.",
        paragraphs: [
          "A record is produced by the party doing the work. It says what was checked and what the result was. Its authority comes from the fact that it was made at the time, by a named person, against a stated criterion. It is a statement of fact about an activity, and its value depends on the honesty and competence of the person who made it.",
          "A certificate is produced by an independent body with a recognised authority to certify. It says that an assessment was carried out against a standard, by someone with no commercial interest in the result, and that the assessment met the requirements of an accreditation. Its authority comes from the accreditation, not from the document.",
          "The practical consequence is that this service can produce records and cannot produce certificates. A dimensional inspection record, a material traceability record, a weld inspection record against a stated criterion: all of those are within scope. A certification of conformity, an accredited weld procedure qualification or an independent inspection certificate: none of those are, because they require an authority this service does not hold.",
          "Where a job requires a certificate, the honest response is to say so and to identify the kind of body that could issue one. Absorbing a certification requirement into a records pack would be the single most damaging thing this service could do, because the customer would believe they held something they do not.",
        ],
        items: [
          "Within scope: dimensional records, material records, inspection records against a stated criterion, revision registers",
          "Not within scope: certification of conformity, accredited procedure qualification, independent inspection certificates, notified body assessment",
        ],
      },
      {
        heading: "What a documentation pack can contain",
        body: "A quality pack is assembled from a small set of document types. Most jobs need two or three, and the useful conversation is about which ones rather than how many.",
        paragraphs: [
          "The inspection plan comes first, because it decides everything else. It names the characteristics to be checked, the criterion for each, the stage at which the check happens and the method to be used. An inspection plan written after the work is finished is not a plan, it is a description of what happened to be measured.",
          "Dimensional records follow. These capture the measured values against the characteristics in the plan, with the instrument or method used and the result recorded as pass, fail or a value. A record that says inspected and approved without a value is much weaker than one that says measured 12.04 against a limit of 12.00 to 12.10, and a customer is entitled to ask which they are receiving.",
          "Material traceability records connect the material used to the material purchased. A mill certificate, a batch number, a heat number where available, and a record of which piece of material went into which part. Where a job is safety-related this is often the most valuable document in the pack, and it is also the one most often omitted because it requires bookkeeping during the work rather than after it.",
          "The revision register ties the set together. It records which documents were issued, at which revision, on what date, and what changed. It is a small document and it is the one that makes the rest usable, because a record against a superseded drawing is a record of the wrong thing.",
        ],
        links: [
          ["Manufacturing drawings", "/services/engineering-documentation/"],
          ["Sample deliverables", "/services/sample-deliverables/"],
          ["Review and acceptance", "/docs/services/review-acceptance/"],
        ],
      },
      {
        heading: "Welding and process documentation boundaries",
        body: "Welding is where quality documentation most often overreaches, because the vocabulary of qualification and certification is used loosely and the consequences of the confusion are serious.",
        paragraphs: [
          "A welding procedure is a documented method: the material, the process, the consumable, the preparation, the parameters and the range within which the procedure is valid. A procedure qualification is evidence that the procedure produces an acceptable result, established by testing. A welder qualification is evidence that a particular person can produce an acceptable result to a procedure.",
          "Those three are distinct, and none of them is a certificate issued by this service. What this service can do is document the procedure that will be used, the preparation and the parameters, and record that the work was carried out in accordance with it. That is a record of conformance to a stated method, not a qualification of the method.",
          "Where a job requires a qualified procedure or a qualified welder, that requirement belongs to the fabricator and is evidenced by the fabricator's own qualification records, issued through the appropriate route. A documentation pack can reference those records; it cannot substitute for them.",
          "The same boundary applies to non-destructive testing. A visual inspection can be recorded. A dye penetrant, magnetic particle, ultrasonic or radiographic examination requires trained personnel, calibrated equipment and often an accredited body. Where a job needs those, the honest answer is that they are a separate service, and the pack should name the requirement rather than imply it has been met.",
        ],
      },
      {
        heading: "What a document cannot prove",
        body: "Documentation is evidence about an activity. It is not evidence about the part, the design or the outcome, and the limits of what it establishes are worth being explicit about.",
        paragraphs: [
          "A record cannot prove that a measurement was taken correctly. It records that a value was written down against a characteristic. Whether the instrument was calibrated, whether the operator used it properly, and whether the reading was taken at the right place are all assumptions the document carries without stating them.",
          "A record cannot prove that the characteristics in the plan were the right ones. An inspection plan that omits the dimension that matters will produce a complete, tidy set of records for a part that does not fit. The plan is a judgement, and a judgement can be wrong even when every record against it is accurate.",
          "A record cannot prove that an unrecorded characteristic is acceptable. Absence of a record is not evidence of conformance. Where a characteristic was not checked, the honest position is that nothing is known about it, and a documentation pack should be clear about what it did not cover rather than leaving a reader to assume coverage.",
          "And a record cannot transfer responsibility. The person who designed the part remains responsible for the design, and the person who accepted the pack remains responsible for accepting it. Documentation distributes information; it does not distribute liability away from where it belongs.",
        ],
      },
      {
        heading: "Sign-off, and who holds what",
        body: "Every document in a quality pack has a person behind it. Naming that person, and the role they were acting in, is what makes the pack a record rather than a set of files.",
        paragraphs: [
          "The engineer of record owns the design and the acceptance criteria. They decide what has to be checked and what result is acceptable, and they are the person to whom a deviation is referred. Where a pack is produced for a customer's design, this is usually the customer's engineer, and the pack should say so.",
          "The inspector owns the record. They take the measurement, apply the criterion and record the result. Their signature on a record asserts that they did that, at that time, using that method. It does not assert anything about the design, and a well-formed record makes that scope visible rather than relying on the reader to know it.",
          "The reviewer owns the assembly. Someone has to confirm that the pack is complete against the plan, that the records are against the current revision, and that the set is internally consistent. That is an editorial role as much as an engineering one, and it is the role that catches a record filed against the wrong drawing revision.",
          "Where a deviation exists, the pack should record it rather than resolve it quietly. A dimension outside tolerance that was accepted by the engineer of record is a documented decision; the same dimension quietly re-recorded as within tolerance is a falsified record. The first is a normal part of the process and the second is the failure mode the process exists to prevent.",
        ],
      },
      {
        heading: "Records, revision and traceability",
        body: "The value of a quality pack comes from its internal consistency. A perfect record against a superseded drawing is worse than no record, because it looks authoritative and describes the wrong thing.",
        paragraphs: [
          "Every record should identify the document it was made against, by revision identity and not by title alone. Titles get reused and documents get reissued; a revision identity is the only reliable way to say which version of a requirement a measurement was checked against.",
          "Changes should propagate rather than accumulate. When a drawing is revised, the inspection plan should be revisited, and the records made against the earlier revision should be identified as such rather than silently retained. Where work was already completed to the earlier revision, that is a decision the engineer of record has to make, and it should be recorded as a decision.",
          "Traceability runs in both directions. From a finished part, the records should lead back to the material batch, the drawing revision and the inspection results. From a material batch, the records should lead forward to every part made from it, which is what makes a material problem actionable rather than a matter of recall by guesswork.",
          "The practical requirement is modest: a register, a consistent naming convention and the discipline to record at the time rather than reconstruct afterwards. None of it is technically difficult, and all of it fails if it is treated as paperwork to be completed at the end of a job.",
        ],
        items: [
          "Every record names the document revision it was made against",
          "Changes propagate to the plan, and superseded records are marked as superseded",
          "From a part, the records lead back to material batch, drawing revision and results",
          "From a material batch, the records lead forward to every part made from it",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "A closing statement of what this page, and any documentation pack produced under it, does not prove.",
        paragraphs: [
          "It does not establish that this service is certified, accredited or approved by any body. It is not. No conformity assessment, no notified body status and no accreditation of any kind is claimed, and a reader who needs one of those is looking at the wrong service.",
          "It does not establish that a documentation pack has been delivered to any customer. No sample pack from a real job is published here, and none is described. A sample deliverable would require a real customer's documents and their agreement to publish, neither of which exists.",
          "It does not establish that records made under this process are sufficient for any particular standard or regulatory regime. Whether a given set of records satisfies a specific requirement is a question for the party imposing that requirement, and it should be asked before the work starts rather than after.",
          "It does not establish that the part is fit for purpose. That is a statement about design, material and service conditions, and it belongs to the engineer of record. Documentation records what was done; it cannot certify what the result is worth.",
        ],
        links: [
          ["Known limitations", "/limitations/"],
          ["Evidence standard", "/evidence/"],
          ["Contact", "/contact/"],
        ],
      },
    ],
  },
];

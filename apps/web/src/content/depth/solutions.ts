/**
 * Depth content for the /solutions/ cluster.
 *
 * These seven routes were one generated template with the audience name
 * substituted, which is why seven of eight shared a heading signature and all
 * sat between 141 and 175 words. Each entry here replaces that stub with
 * structure specific to the audience it names.
 *
 * The claim discipline is the same as the rest of the site: Engineering is in
 * development, ZylCode is planned, Learn is an educational preview, and
 * Services are human-delivered work that begins with a scope review. Nothing
 * on these pages promises a released capability, a customer outcome, a price
 * or a date.
 */
import type { PageContent } from "../types";

export const solutionsDepth: PageContent[] = [
  {
    path: "/solutions/workshops/",
    title: "A workshop brief that survives the quote.",
    eyebrow: "Solutions · Small fabrication workshops",
    description:
      "For job shops and maintenance teams that quote from a drawing, order material and cut metal the same week: how to fix the brief before the quote, so the price you give is the job you can build.",
    status: "UNVERIFIED",
    action: "/request-job-pack/",
    sections: [
      {
        heading: "Who this page is for",
        body: "A workshop of roughly one to thirty people, quoting from customer drawings or from a part in hand, with no dedicated estimator and no document control function. The person reading this is usually the same person who prices the job, orders the material, programs the machine and answers the phone.",
        paragraphs: [
          "That shape of business is not a smaller version of a large manufacturer. It has no engineering department to absorb ambiguity and no change-control process to catch a revision that arrived after the quote. The drawing that arrives is often incomplete, and the information needed to price it accurately lives in the head of the person who will build it.",
          "The consequence is a specific and familiar failure: a job is quoted from one set of assumptions and built from another. The gap between them is discovered at the machine, when the material is already cut.",
          "This page describes what ZylForge can offer that situation today, what it cannot yet offer, and what a brief needs to contain to close that gap. It is an audience page, not a product page, and it does not describe a released capability.",
        ],
        items: [
          "Job shops quoting one-off or low-volume metalwork",
          "Maintenance and repair teams fabricating replacement parts",
          "Small production runs with a cut list and a fixed material order",
          "Fabricators who receive drawings but not a specification",
        ],
      },
      {
        heading: "The problem, stated in a workshop's own terms",
        body: "Ask a workshop owner where money is lost and the answer is rarely the hourly rate. It is the rework caused by an assumption that was never written down.",
        paragraphs: [
          "Four assumptions cause most of it. Which revision of the drawing is being built. Which material grade is actually available and at what thickness tolerance. Whether a dimension is critical or nominal. And who is responsible for checking the fit before the part is committed to a machine.",
          "None of those is an engineering analysis problem. They are documentation problems, and they are cheap to solve at quote time and expensive to solve at the machine. A brief that records them costs an hour. A part cut to the wrong revision costs the material, the machine time, the finishing and the customer's confidence, and it usually costs all four at once.",
          "The workshop does not need a solver to fix this. It needs the assumptions to be visible on one page before the material is ordered, and it needs that page to be the thing the quote was based on.",
        ],
      },
      {
        heading: "What ZylForge can offer a workshop today",
        body: "Two things are available now, and both are human-delivered. The Job Pack is a structured brief assembled from the answers you give; the fabrication services are scoped work reviewed by a person before anything is quoted.",
        paragraphs: [
          "The Job Pack builder on this site runs entirely in your browser. It takes the inputs a fabrication job needs, assembles them into a single brief, and lets you copy that brief or open it in your own email client. It does not submit anything to a server, and it does not produce a price, an acceptance reference or a delivery date. What it produces is a document you control.",
          "The fabrication services are the human half. A brief is reviewed, scope is agreed, and the deliverable is prepared by a person. That review is what turns a description of a part into something a workshop can order material against. The scope review is not a formality: it is where the assumptions get tested.",
          "ZylForge Engineering, the desktop design and review product, is in development. It is not available to a workshop today, and this page makes no claim about what it will do when it is. Nothing here should be read as a promise about a release date.",
        ],
      },
      {
        heading: "The inputs a workshop brief needs",
        body: "A brief that is missing any of these will produce a quote with a hidden assumption in it. The list is deliberately short, because a brief nobody fills in is worse than no brief at all.",
        items: [
          "The drawing or dimension source, with its revision identifier if it has one",
          "Whether dimensions are inches or millimetres, stated once and applied throughout",
          "Material and grade, or an explicit 'material not yet decided'",
          "Quantity, and whether that quantity is a one-off or the first of a run",
          "The fabrication process, where it is already fixed by tooling or capability",
          "Any tolerance that matters to fit or function, named rather than assumed",
          "The date the part is needed, and what that date depends on",
          "Who checks the fit before the part is committed to a machine",
        ],
      },
      {
        heading: "How a workshop brief is assembled",
        body: "The sequence below is the order the Job Pack builder follows, and it is also the order in which the assumptions become visible. Each step exists because skipping it moves an unknown later in the process, where it costs more.",
        paragraphs: [
          "The job type comes first, because a bracket and a mounting plate fail in different ways and need different checks. The dimension source comes next: a drawing with a revision number is a different input from a photograph of a broken part, and the brief should say which one it is.",
          "Units are stated once and applied to every dimension. This is the single most common source of a scrapped part in a mixed-unit workshop, and it is also the cheapest to prevent. Material follows, including the honest answer that the material is not yet decided — that is a real state, not a failure to fill in a field.",
          "Process, quantity and required date follow. Then the deliverables: whether the job needs a bill of materials, a cut list, or neither. Then the notes, which is where the workshop records the thing that is not on the drawing — the interference with an existing weld, the surface finish the customer expects, the fact that the last three of these cracked at the same corner.",
          "The result is a brief that can be read by someone who was not in the conversation. That is the test it has to pass.",
        ],
      },
      {
        heading: "A worked example, and what it is not",
        body: "The example below is illustrative. It is not a customer job, not a delivered result and not a quotation. It exists to show the level of detail a brief needs, and the numbers in it are chosen to make the arithmetic checkable rather than to represent a real part.",
        paragraphs: [
          "A workshop is asked to make twelve brackets from 6 mm mild steel plate. The drawing gives a 240 mm overall length, two 12 mm holes at 40 mm centres from one end, and a 90-degree bend. Material is available in 2000 by 1000 mm sheet. A nested layout of the bracket needs 260 mm by 90 mm per part including a 5 mm gap, so a sheet yields thirty parts with the offcut. Twelve parts need one sheet, and the remaining eighteen positions are the reason to ask whether the customer wants a second run.",
          "The brief records four assumptions that the drawing does not: that the 6 mm plate is a nominal thickness and the bend allowance has not been confirmed against the actual material; that the hole centres are to the bend line rather than to the finished face; that the drawing revision is the one received on a stated date; and that no one has yet confirmed the brackets fit the structure they are welded to.",
          "Writing those four down takes minutes. Discovering the third one after the parts are bent is the expensive version. The example is deliberately unremarkable, because the value of a brief is not in unusual jobs.",
        ],
      },
      {
        heading: "Where workshop work actually goes wrong",
        body: "The failure modes below are the ones a brief can prevent. They are also the reason the builder asks the questions it asks, in the order it asks them.",
        items: [
          "Two revisions of the same drawing in circulation, with the quote priced against the older one",
          "A dimension read in inches and applied in millimetres, or the reverse",
          "Material substituted at the counter because the specified grade was not in stock",
          "A nominal thickness treated as an exact one, so the bend does not close",
          "A cut list that omits the gap between nested parts and yields fewer parts than quoted",
          "A quantity quoted as a one-off that turns out to be the first of a repeat run",
          "The fit checked by whoever is closest to the machine rather than by the named person",
        ],
      },
      {
        heading: "Preparing for a scope review",
        body: "A scope review is a conversation about a specific job, and it moves faster when the workshop has the awkward answers ready. The list below is what a reviewer will ask for, in roughly the order they will ask for it.",
        paragraphs: [
          "Have the drawing, and know which revision it is. If the drawing has no revision identifier, say so rather than guessing: a reviewer can work with an unversioned drawing, but not with a drawing that is assumed to be current when it is not. If the part exists and can be measured, measurements taken from the actual component are usually more trustworthy than a drawing that has been through a photocopier.",
          "Know what the part has to do, not only what shape it is. A bracket that locates a panel and a bracket that merely covers a gap are the same drawing with different tolerances, and the tolerance is what determines whether the job is straightforward or fiddly. Say which dimensions are critical and which are nominal, even if the answer is a judgement call.",
          "Know the material situation. If the grade is fixed by a customer specification, that is a constraint. If it is open, say what is actually on the rack, because a brief written around available stock produces a quote that can be built this week rather than one that waits on a delivery.",
          "Know the quantity and the horizon. One part and fifty parts are different jobs, and the second one is where nesting, cut lists and material yield start to matter. If a repeat run is likely, say so now: the difference between pricing a one-off and pricing the first of a run is a different cut strategy, not a different price list.",
          "Finally, know who signs off the fit. Naming that person in the brief is not bureaucracy. It is the difference between a part that is checked and a part that is assumed to be checked, and it is the assumption that fails most often in a workshop where everyone is busy.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This is an audience page. It describes a situation and what the site offers that situation; it does not describe a product, and it makes no claim about a released capability.",
        paragraphs: [
          "It does not establish that ZylForge Engineering is available, that it performs any particular calculation, or that it will be released on any date. Engineering is in development and its capability pages describe a direction, not a shipped feature set.",
          "It does not establish a price, a lead time, a delivery date or a service level. Those are agreed in a scope review, in writing, for a specific job. Nothing on this page should be read as a standing offer.",
          "It does not establish that any workshop has achieved a particular outcome using ZylForge. No customer result is described or implied here. The worked example is labelled illustrative precisely so that it cannot be mistaken for one.",
          "It does not establish that a brief produced by the builder is complete, correct or approved for manufacture. The brief records what you tell it. Checking it remains your responsibility, and that responsibility does not transfer.",
        ],
        links: [
          ["Assemble a fabrication brief", "/request-job-pack/"],
          [
            "What the Job Pack service delivers",
            "/services/fabrication-job-pack/",
          ],
          [
            "Request a bill of materials or cut list",
            "/services/bom-cut-list/",
          ],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
];

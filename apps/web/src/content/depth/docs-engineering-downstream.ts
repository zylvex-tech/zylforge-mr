/**
 * Depth sections for the downstream half of the engineering family.
 *
 * These four articles — bills of materials and cut lists, reports, import and
 * export, and AI-assisted engineering — cover what happens after a shape and an
 * analysis exist: how quantities are structured, how a decision is recorded, how
 * a model crosses a boundary between systems, and what assistance in an
 * engineering tool would have to answer for.
 *
 * The map is keyed by slug and merged into `PUBLISHED_DOC_ARTICLES` by
 * `docs-articles.ts`, which keeps the article's topic, family and status in one
 * file and the writing in another. Sections render after the article's
 * `concepts` and before its `Before you rely on this` list.
 *
 * Every article here has status CONCEPT or PLANNED. Nothing in this file states
 * that the software performs an operation; a section may state what a finished
 * guide would have to contain, and no more. See `docs-taxonomy.ts` for the
 * status vocabulary and `docs.ts` for the house standard these sections match.
 */
import type { PageSection } from "../types";

export const engineeringDownstreamDocs: Record<string, PageSection[]> = {
  "/docs/engineering/bom-cut-lists/": [
    {
      heading: "The assembly tree as a quantity structure",
      body: "A bill of materials is a view of a structure, so the structure has to be stated before any quantity in the list can be read.",
      paragraphs: [
        "A quantity is meaningless without the thing it counts. A line that reads four of a part means four of that part inside a particular assembly at a particular revision, and outside that context the number describes nothing at all. The structure supplies the context; the list only reports it.",
        "That is why the assembly tree and the bill of materials are not two documents but one document seen twice. Editing the list without editing the structure produces a list that disagrees with the model, and the disagreement stays invisible until someone tries to build from it.",
        "Reading a bill of materials therefore starts above the list, at the structure it was taken from. A reader who cannot see the structure cannot judge whether the quantities are complete, because completeness is a property of the tree rather than of the table.",
      ],
      items: [
        "A quantity needs a structure to mean anything",
        "The tree and the list are one artefact",
        "Editing the list alone hides disagreement",
        "Completeness belongs to the structure",
      ],
    },
    {
      heading: "Part identity, and why a name is not an identity",
      body: "A part name is a label a person reads; a part identity is what a list, a model and a drawing can agree on.",
      paragraphs: [
        "Two parts can share a name and differ in material, finish or tolerance. Two identical parts can carry different names across two projects. A name is convenient for a human and unreliable for a machine, so a list that identifies parts by name alone inherits every ambiguity the names contain.",
        "A durable identity is one that survives being copied, renamed and translated. It is the thing a drawing can point at, a revision can change and a procurement line can reference without the reader having to guess which part was meant. Identity is what makes a list checkable rather than merely readable.",
        "The practical test is whether two readers, given the same list, would order the same parts. If a name allows them to diverge, the list has not identified anything; it has described something in a language that happens to be shared today.",
      ],
      items: [
        "A name is for a reader, an identity for a system",
        "Names collide across projects",
        "Identity survives copying and renaming",
        "The test: would two readers order the same parts?",
      ],
    },
    {
      heading: "Revision: which assembly the list describes",
      body: "A bill of materials without a revision is a list for an unknown version of the job, and an unknown version cannot be ordered against.",
      paragraphs: [
        "A revision names the state of the design at a moment. Quantities change when the design changes, and a list that does not carry the revision it was taken from cannot be reconciled with a later one. The reader has no way to tell whether a difference between two lists is a design change or an error.",
        "Carrying the revision is not a formality. It is what allows a purchase order, a cut list and a drawing set to be checked against each other, because all three can then be traced to the same state of the same assembly rather than to three separately remembered versions.",
        "The awkward cases are the ones a revision scheme has to handle: a list prepared while a change is in progress, a partial order placed against an earlier revision, and a substitution agreed in conversation. A guide would have to say which of these the scheme records and which it leaves to the people involved.",
      ],
      items: [
        "A revision names a state, not a time",
        "Quantities change when the design does",
        "Revision ties list, drawing and order together",
        "Partial and in-progress states need a rule",
      ],
    },
    {
      heading: "What belongs on a line of a bill of materials",
      body: "A line carries more than a quantity, and the fields it carries determine who can act on it.",
      paragraphs: [
        "At minimum a line names the item, the quantity with its unit, whether the item is stock or made, and the material or grade it is expected to be. Those fields answer the buyer's questions, and their absence turns a list into a set of numbers with no purchasing meaning behind them.",
        "Beyond the minimum are the fields that protect the design: finish, tolerance class where it matters, and what may be substituted and what may not. A buyer who substitutes freely will change the job in ways the engineer never reviewed, so the list has to say where that freedom stops.",
        "The list is written for a reader outside the design conversation, which is why its fields are chosen for procurement rather than for modelling. A field that only makes sense inside the modelling tool belongs in the model, not in the list.",
      ],
      items: [
        "Item, quantity and unit",
        "Stock or made, stated per line",
        "Material and grade expected",
        "What may be substituted, and what may not",
      ],
    },
    {
      heading: "Nesting: how parts become sheets",
      body: "A cut list is a packing problem, and packing is where a part's geometry meets the stock it has to come from.",
      paragraphs: [
        "Nesting places the outlines of parts onto sheets of stock so that the sheet is used well. The arrangement depends on the shapes, the stock sizes available and the rules the shop follows, none of which live in the part itself. The same set of parts can nest in many different ways.",
        "Because the arrangement is a decision rather than a property, it has to be recorded as one. A list that gives only the parts and their counts has left the packing decision to the person at the saw, which may be acceptable and is not the same as having made the decision.",
        "The nesting also determines what remains. The offcut is a consequence of the arrangement, so a list that claims a yield without stating the arrangement has claimed a result without its cause, and a reader cannot reproduce it or improve on it.",
      ],
      items: [
        "Packing is a decision, not a property",
        "Arrangement depends on stock and shop rules",
        "The offcut is a consequence of the layout",
        "A yield without an arrangement is unreproducible",
      ],
    },
    {
      heading: "Kerf, offcut and the assumptions that change yield",
      body: "The assumptions behind a cut list — kerf, trim, reusable offcut — are what turn a geometry result into a manufacturing instruction.",
      paragraphs: [
        "Kerf is the material a cut removes, and it changes how many parts fit on a sheet. A list computed without kerf is a list that claims room the saw will not leave. The assumption has to be stated because it is a property of the process rather than of the design.",
        "Trim and edge allowance work the same way. Stock arrives with edges that must be squared, and a first cut removes material before any part is produced. A list that ignores the trim allowance is optimistic in a way that only becomes visible at the machine.",
        "Offcut reuse is the most optimistic assumption of all. Whether a remainder can be used again depends on its size, its condition and the shop's storage, so a list should treat reuse as a stated assumption rather than as a guaranteed saving in material.",
      ],
      items: [
        "Kerf is a property of the process",
        "Trim and edge allowance consume the first cut",
        "Offcut reuse depends on the shop",
        "State the assumption rather than imply the saving",
      ],
    },
    {
      heading: "Grain, orientation and other directional constraints",
      body: "Some materials carry a direction, and a cut list that ignores it can produce parts that are geometrically right and structurally wrong.",
      paragraphs: [
        "A part cut across the grain is a different part from the same shape cut along it, even though the two are identical in the model. Direction is not visible in the outline, so it has to be carried as a constraint on the part rather than left to the person laying it out.",
        "The same applies to any material with a preferred axis: sheet goods with a face, laminates with a pattern, and stock whose strength varies by direction. A constraint that matters in the finished part has to reach the cutting decision, or the list has silently dropped a requirement.",
        "Recording orientation means the list has to say which way each part faces on the sheet, which in turn constrains the nesting. The two decisions are linked, and a guide would have to describe how the linkage is represented rather than assume the reader will remember it.",
      ],
      items: [
        "Direction is invisible in an outline",
        "A cross-grain part is a different part",
        "Orientation constrains the nesting",
        "A dropped constraint is a dropped requirement",
      ],
    },
    {
      heading: "Why two correct cut lists can disagree",
      body: "Two cut lists can both be correct for the same assembly and still differ in material use, because each encodes a different packing decision.",
      paragraphs: [
        "One list may favour a few large sheets and fewer setups; another may favour smaller sheets and more reuse of offcut. Both fit the parts, both respect the constraints, and both consume different material. Neither is wrong, because correctness in cutting is measured against the assumptions that were made.",
        "This is why a cut list cannot be compared with another without comparing their assumptions. A reader who sees a lower yield in one list has not found an error; they have found a different trade between material, machine time and handling.",
        "The documentation's position is that a cut list is a proposal rather than a proof. It proposes an arrangement under stated assumptions, and its value is that those assumptions are visible enough for a fabricator to argue with before the material is cut.",
      ],
      items: [
        "Both lists can fit the same parts",
        "Yield differs because assumptions differ",
        "A lower yield is a trade, not an error",
        "A cut list proposes rather than proves",
      ],
    },
    {
      heading: "What a cut list must state to be actionable at the saw",
      body: "A cut list is actionable only when a person at the saw can act on it without re-deciding what the list already decided.",
      paragraphs: [
        "That means the stock is named with its size and material, the parts are identified with their counts and dimensions in stated units, and the kerf and orientation constraints are present. A list missing any of these hands a decision back to the saw without saying so.",
        "It also means the list carries the revision it was taken from and states what it does not cover. A list that implies it has settled the offcut, the finish or the tolerance has claimed decisions it never made; those claims belong to other documents.",
        "A useful test is whether the saw can work from the list alone, or whether it needs the drawing, the model and a conversation. A guide would have to state which of those the list is meant to replace, because a list that replaces nothing is only a report.",
      ],
      items: [
        "Stock named with size and material",
        "Parts identified with counts and dimensions",
        "Kerf and orientation stated",
        "Revision carried, scope stated",
        "Say what the list replaces, and what it does not",
      ],
    },
    {
      heading: "Quantity is a claim about completeness, not sufficiency",
      body: "A quantity states how many the structure contains; it does not state how many the job needs, because need depends on yield and scrap.",
      paragraphs: [
        "The count of a part in an assembly is a fact about the structure. The count of stock to buy is a decision about the job, and the two differ by everything the structure does not know: the kerf, the trim, the scrap and the mistakes that will happen before the job is finished.",
        "Conflating them is the most expensive misreading of a bill of materials. A reader who treats the structure count as a purchase quantity will under-order, and the shortfall appears only after the material is cut and cannot be recovered from the same sheet.",
        "The honest presentation keeps the two apart: the structure gives the requirement, and a purchasing quantity is derived from it under stated assumptions about yield. A guide would have to show where that derivation happens and which release it was checked against.",
      ],
      items: [
        "A structure count is a fact about the assembly",
        "A purchase quantity is a decision about the job",
        "The two differ by yield and scrap",
        "Under-ordering appears only after cutting",
      ],
    },
    {
      heading: "Where a list stops being engineering and becomes procurement",
      body: "The bill of materials crosses from the engineering record into the commercial world at a defined point, and the crossing changes what the document is for.",
      paragraphs: [
        "Inside engineering, the list answers whether the design is complete. Outside it, the list answers what to buy, from whom and at what price. Those are different questions, and a document that tries to answer both without saying which it serves will be read as the wrong one.",
        "Prices, lead times and supplier choices do not belong in the engineering record, because they change without the design changing. Mixing them into the list makes a document that goes stale for reasons that have nothing to do with the assembly, and hides a design change among commercial ones.",
        "The boundary is worth stating because it explains why a list can be correct as engineering and unusable as procurement. A guide would have to describe where the handover happens, what is added at the moment it does, and which system owns the result afterwards.",
      ],
      items: [
        "Engineering asks whether the design is complete",
        "Procurement asks what to buy and at what price",
        "Commercial fields date without a design change",
        "State which question the document serves",
      ],
    },
    {
      heading: "Where the quantity structure leads next",
      body: "The routes below connect the quantity structure to the documents that describe the parts, the process that cuts them and the evidence that governs every claim about them.",
      paragraphs: [
        "A bill of materials and a cut list describe what the assembly contains and how it is packed. The parts themselves are described by drawings and by the assembly that places them, and the cutting is carried out by a process the manufacturing article covers in its own terms.",
        "The service article describes how these documents appear in a fabrication pack, which is a different question from how they are structured, and the evidence pages describe what may be stated about them before any release is approved for publication.",
        "Reading them together is more useful than reading any one alone, because a quantity that cannot be checked against a drawing and a process is a number without a home. Each route supplies part of what makes the others reviewable.",
      ],
      links: [
        ["Assembly structure", "/docs/engineering/assemblies/"],
        ["Drawings", "/docs/engineering/drawings/"],
        ["Manufacturing preparation", "/docs/engineering/cam/"],
        ["Service deliverables", "/docs/services/deliverables/"],
      ],
    },
  ],

  "/docs/engineering/reports/": [
    {
      heading: "A report is a record of a decision",
      body: "A report exists to let a later reader reconstruct a decision, which makes the decision rather than the result the thing being recorded.",
      paragraphs: [
        "The result of an analysis or a review is a number or a verdict, and a number on its own cannot be defended. What can be defended is the path that produced it: the question that was asked, the inputs that were chosen, the assumptions that were accepted and the person who accepted them.",
        "A report that records only the conclusion is therefore incomplete, not because the conclusion is wrong but because nothing in it can be checked. Six months later the question is rarely what the answer was and almost always why it was that answer rather than another.",
        "Treating the report as part of the work product rather than as a summary of it changes what gets written down. The awkward parts — the assumption that could have gone the other way, the case that was not covered — are exactly the parts that make the record useful.",
      ],
      items: [
        "The decision is what is being recorded",
        "A number alone cannot be defended",
        "The path is what can be checked",
        "The awkward assumptions are the useful ones",
      ],
    },
    {
      heading: "Audience: who the record is written for",
      body: "A report is written for a reader who was not in the room, and the audience determines what the record has to explain.",
      paragraphs: [
        "The first reader is usually the author, weeks later, trying to remember why a choice was made. The second is a colleague who inherits the work. The third is a reviewer asking whether the reasoning holds. A record that serves only the first is a note rather than a report.",
        "Because the audience is absent, the record cannot rely on context that only the participants share. Terms have to be defined, the scope stated and the open questions named, because the reader has no way to ask what was meant at the time.",
        "Writing for an absent reader is a discipline rather than a courtesy. It forces the author to separate what was decided from what was assumed, which is the separation that makes the record reviewable later, when the participants may no longer be available.",
      ],
      items: [
        "The reader was not in the room",
        "Shared context cannot be assumed",
        "Scope and open questions must be named",
        "Separating decision from assumption is the point",
      ],
    },
    {
      heading: "What a report must carry to be reconstructable",
      body: "A report is reconstructable when a reader can follow it from the question to the conclusion without needing the author.",
      paragraphs: [
        "That requires the question, the inputs and their units, the assumptions accepted and rejected, the method used and the conclusion. It also requires the revision of whatever was analysed, because a conclusion about one revision may not hold for the next.",
        "It requires the identity of the reviewer, not for blame but for traceability. A record that says a design was checked but not by whom cannot be queried, and a record that cannot be queried will be trusted or ignored for the wrong reasons.",
        "It requires the things that did not happen as well as the things that did: the case that was out of scope, the load that was not applied, the check that was skipped. Absences are the hardest part of a record to write and the most valuable part to read.",
      ],
      items: [
        "The question and the inputs, with units",
        "Assumptions accepted, and rejected",
        "The revision that was analysed",
        "Who reviewed it, and when",
        "What was out of scope",
      ],
    },
    {
      heading: "The difference between what and why",
      body: "A report that answers what was decided without why has recorded a fact and lost a reason, and the reason is usually the part that matters.",
      paragraphs: [
        "What can be recovered from the artefact: the drawing shows the dimension, the model shows the shape. Why cannot, because the reason lived in a conversation, a constraint or a trade that the artefact does not contain. The report is the only place it can survive.",
        "A later reader who has the what but not the why has two options, and both are bad. They can keep the decision without understanding it, or change it without knowing what it protected. A report exists to remove that choice by making the reason available.",
        "This is why a report is written in terms of requirements rather than of features. A feature records what was built; a requirement records why anything had to be built at all, and it is the requirement that a later change must be tested against.",
      ],
      items: [
        "What is recoverable from the artefact",
        "Why survives only in the record",
        "A decision without a reason cannot be changed safely",
        "Write to requirements, not to features",
      ],
    },
    {
      heading: "Reproducibility: could another reader repeat the work",
      body: "A record is reproducible when another competent reader could repeat the work and reach a comparable conclusion, which is a stricter test than being understandable.",
      paragraphs: [
        "Understandable means a reader can follow the reasoning. Reproducible means the reader could redo it: the same inputs, the same method, the same boundary conditions, and a result that agrees within the tolerance the record states. The second test is the one that catches hidden assumptions.",
        "Reproducibility is demanding because it exposes everything the author knew but did not write down. The simplification that seemed obvious, the default that was left unchanged, the units that were assumed — each of these breaks reproduction without breaking comprehension, and each is invisible until someone else tries.",
        "A guide would have to say how far reproducibility is expected to extend, because a record cannot capture every decision. The honest position is to name the level at which a result is reproducible and to state which inputs are essential to reaching it.",
      ],
      items: [
        "Reproducible is stricter than understandable",
        "Hidden defaults break reproduction",
        "State the tolerance within which it agrees",
        "Name the level at which it reproduces",
      ],
    },
    {
      heading: "Inputs, assumptions and the reviewer",
      body: "Three things turn a result into a record: the inputs it used, the assumptions it accepted and the person who stands behind it.",
      paragraphs: [
        "Inputs are the tangible part, and they are the easiest to record and the most often omitted. A result without its inputs is a result that cannot be re-derived, and a re-derivation that disagrees with it cannot be adjudicated, because there is no common starting point.",
        "Assumptions are harder because they are often invisible to the author. The assumption that a load is static, that a material is homogeneous, that a boundary is fixed — each is a decision, and each has a range within which it holds and beyond which the conclusion fails.",
        "The reviewer is the part that connects the record to accountability. A named person who reviewed a named artefact at a named revision is a limited and real claim, and it is stronger than an anonymous statement that the work was checked by someone, somewhere.",
      ],
      items: [
        "Inputs: the tangible and the omitted",
        "Assumptions have a range of validity",
        "A named reviewer beats an anonymous check",
        "Name the revision that was reviewed",
      ],
    },
    {
      heading: "A report must not replace the model or the drawing",
      body: "A report describes and justifies; it does not become the authoritative definition of the thing it describes.",
      paragraphs: [
        "The model defines the geometry and the drawing defines the requirement. A report that restates dimensions or tolerances creates a second source that can drift from the first, and a reader who trusts the report over the drawing has been given a way to be wrong.",
        "The correct relationship is one-directional: the report refers to the artefact and explains the decisions around it. Where the report needs to show a number, it should be clear whether the number is quoted from the artefact or produced by the report's own reasoning.",
        "This matters most when a report is convenient. A summary table is easier to read than a drawing set, so readers gravitate to it, and over time the summary becomes the thing that is trusted. A report should be written knowing that this happens.",
      ],
      items: [
        "The model defines geometry; the drawing defines requirement",
        "A restated number is a second source",
        "Report refers to the artefact, not replaces it",
        "Convenient summaries get over-trusted",
      ],
    },
    {
      heading: "What a seal does and does not establish",
      body: "A seal can show that a file has not changed since it was sealed, and that says nothing about whether the engineering inside it is correct.",
      paragraphs: [
        "Integrity is a statement about the file: it is the same file it was. Validity is a statement about the content: the engineering holds. A tamper-evident document can be perfectly intact and completely wrong, and the seal will not have caught it.",
        "The confusion is easy to make because both feel like trust. A verified checksum and a verified calculation sound alike, but the first is answered by arithmetic and the second only by review. Keeping them apart prevents a technical guarantee from being read as an engineering one.",
        "A record that carries a seal should say plainly what the seal establishes and what it does not. The documentation keeps the two claims separate everywhere, because a reader who conflates them will trust the wrong thing for the wrong reason, and no amount of sealing will reveal the error.",
      ],
      items: [
        "Integrity is about the file",
        "Validity is about the content",
        "An intact document can be wrong",
        "A checksum is not a review",
      ],
    },
    {
      heading: "Sensitivity: which assumption moves the conclusion",
      body: "A useful report names the assumption the conclusion is most sensitive to, because that is the assumption a later reader should test first.",
      paragraphs: [
        "Not all assumptions carry the same weight. Some can be wrong by a wide margin without changing the conclusion; others flip it with a small change. A report that lists its assumptions without ranking them leaves the reader to guess which one actually matters.",
        "Naming the sensitive assumption turns a record into a guide for the next reviewer. Instead of re-checking everything, the reader can direct attention to the input that would change the answer, which is where scrutiny is worth most and where the record should be most explicit.",
        "This is also where a report earns its keep when a design changes. A change that touches the sensitive assumption invalidates the conclusion; a change that does not touch it may leave the record standing, and only a record that ranked its assumptions can tell the difference.",
      ],
      items: [
        "Assumptions carry different weight",
        "Rank the assumptions, do not just list them",
        "The sensitive assumption is the first to test",
        "A design change is judged against that ranking",
      ],
    },
    {
      heading: "Reports that age: revision and supersession",
      body: "A report is tied to the revision it was written against, and a record that does not say when it was superseded becomes a trap.",
      paragraphs: [
        "A conclusion is valid for the state of the design it addressed. When the design moves on, the conclusion may still hold or may not, and a reader cannot tell without knowing which revision the report describes and whether that revision is still current.",
        "Superseding a report is not deleting it. The earlier record is the reason a decision was made, and erasing it removes the explanation while leaving the decision in place. The honest pattern keeps the old record visible and marks it as no longer current.",
        "A guide would have to describe how a record is superseded, how the new record refers to the old, and how a reader can tell which one is current. Those are small mechanics that decide whether an archive is useful or merely large, and they are easy to leave unspecified.",
      ],
      items: [
        "A conclusion belongs to a revision",
        "Superseding is not deleting",
        "Mark the old record as no longer current",
        "Say which record is authoritative now",
      ],
    },
    {
      heading: "What a report must not claim",
      body: "A report must not claim more than the work it records can support, and the boundaries are worth stating before the temptation arises.",
      paragraphs: [
        "It must not claim that the design is correct, because a review establishes that a person examined an artefact, not that the artefact is right. It must not claim compliance, because compliance depends on a standard and a scope the report has not necessarily been measured against.",
        "It must not claim that the record is complete, because the assumptions left unwritten are precisely the ones a reader cannot see. And it must not claim that a conclusion holds for a revision other than the one it names, however small the change between them appears.",
        "The documentation's position is that a report is strongest when it is narrow and explicit. A record that says exactly what was examined, against what, and by whom is more useful than one that gestures at a broader assurance it cannot substantiate. Narrow and explicit is what makes a record checkable.",
      ],
      items: [
        "Not a claim that the design is correct",
        "Not a claim of compliance",
        "Not a claim of completeness",
        "Not a claim for an unnamed revision",
      ],
    },
    {
      heading: "Where a record leads next",
      body: "The routes below connect the decision record to the analysis it may describe, the evidence position that governs its claims and the security questions around keeping it.",
      paragraphs: [
        "A record often describes an analysis, so the analysis article explains the chain of assumptions that a record would have to preserve, and the claim-status page explains what may be asserted about any of it before a release is approved for publication.",
        "Where a record is kept and who can read it are security questions rather than engineering ones, and the security article addresses them separately. The glossary fixes the vocabulary that keeps a record legible to a reader outside the conversation that produced it.",
        "Reading a record alongside these routes is what turns an archive of files into a history that can be followed, which is the only form in which a record is worth keeping. A file without its reasoning is storage rather than a record.",
      ],
      links: [
        ["Analysis", "/docs/engineering/fea/"],
        ["Claim status", "/docs/evidence/claim-status/"],
        ["Security", "/docs/security/"],
        ["Glossary", "/docs/glossary/"],
      ],
    },
  ],

  "/docs/engineering/import-export/": [
    {
      heading: "A format is a container with a shape",
      body: "A file format is a container built to carry a particular kind of information, and it carries other kinds badly or not at all.",
      paragraphs: [
        "Every format was designed around a purpose: some around precise boundary geometry, some around surface meshes, some around drawing annotations. The purpose determines what the format holds faithfully and what it approximates, converts or discards when asked to hold something else.",
        "Understanding a format this way changes what an export is. It is not a copy of the model in another language; it is a translation into a container that may not have the concepts the model uses, and a translation is only as faithful as the vocabulary it lands in.",
        "This is why the question of whether the file opens is the wrong first question. A file can open perfectly and have lost the thing that mattered, and nothing about a successful open reveals which of the model's properties survived the trip, because a format rarely announces what it dropped.",
      ],
      items: [
        "A format is built around a purpose",
        "An export is a translation, not a copy",
        "The wrong first question is whether it opens",
        "A format rarely announces what it dropped",
      ],
    },
    {
      heading: "What a format can and cannot carry",
      body: "Formats differ in which properties they can represent, so the choice of format decides what the receiving system can do with the file.",
      paragraphs: [
        "Some formats carry exact analytic geometry, so a cylinder remains a cylinder. Some carry only a mesh, so the cylinder becomes a set of triangles and its radius is no longer a property of the file. That difference decides whether the receiver can measure, edit or machine the shape.",
        "Others carry annotations, assemblies, material assignments or construction history, and the presence or absence of each changes what survives. A format that carries geometry but not the assembly structure produces a file of parts with no statement of how they fit together.",
        "A guide would have to describe, for each format, which properties it can hold and which it cannot, because that list is the actual answer to whether a format is suitable for a given job, and it is far more useful than a list of extensions.",
      ],
      items: [
        "Exact geometry versus mesh",
        "Assembly structure may or may not travel",
        "Annotations and material may not travel",
        "The property list is the real answer",
      ],
    },
    {
      heading: "The round trip, and what it silently changes",
      body: "Exporting a model and importing it back is a test of a format's fidelity, and a round trip that appears to succeed can still have changed the model.",
      paragraphs: [
        "A round trip through a mesh format replaces smooth surfaces with facets, so the returned shape is close to the original and not equal to it. The difference is invisible at a glance and material if the shape is later measured, machined or used as the basis of an assembly.",
        "A round trip through a format that reorders topology can change how faces and edges are grouped, so a shape that was one body returns as several, or the reverse. Downstream operations that depend on that grouping behave differently on the returned model.",
        "The documentation's position is that a round trip is a transformation with a stated fidelity, not a neutral pass-through. What it preserves and what it alters has to be stated before a reader can decide whether the trip is safe for their purpose. An unstated fidelity is an unstated risk.",
      ],
      items: [
        "A round trip can change the model",
        "Meshing replaces surfaces with facets",
        "Topology can be regrouped",
        "State the fidelity, not just the success",
      ],
    },
    {
      heading: "Topology and tessellation: two different losses",
      body: "A shape can lose fidelity in two independent ways: its boundaries can be approximated and its structure can be rearranged.",
      paragraphs: [
        "Tessellation is the approximation of curved geometry by flat facets. It changes the shape's surface, and the amount it changes depends on a tolerance the exporter chose. Two exports of the same model at different tolerances produce files that differ in size and in accuracy.",
        "Topology is the arrangement of faces, edges and vertices into bodies. A translation can merge, split or reorder these without changing the visible shape at all, so a topology loss can be completely invisible in a viewer and decisive in a downstream operation.",
        "Keeping the two apart matters because they fail differently. A tessellation loss is a question of how close is close enough; a topology loss is a question of whether the receiving operation can work with what it was given at all.",
      ],
      items: [
        "Tessellation approximates the surface",
        "Topology rearranges the structure",
        "Topology loss can be invisible in a viewer",
        "The two losses demand different checks",
      ],
    },
    {
      heading: "Units at a boundary, and the silent scale error",
      body: "Units are often implicit in a file, and an implicit unit crossing a boundary is the most common way a correct model arrives at the wrong size.",
      paragraphs: [
        "Some formats state their units and some assume a default, and a receiving system that guesses differently produces a model that is geometrically valid and physically wrong. The shape looks right; only its size is incorrect, and size is not something a viewer reveals.",
        "The error is silent because nothing about the geometry is malformed. A part modelled in millimetres and read as inches is a perfectly consistent shape at the wrong scale, and every downstream operation will agree with the mistake until it meets the physical world and the material is cut to the wrong size.",
        "A guide would have to state, per format, whether units are carried, assumed or required at import, because that single fact determines whether a file can be trusted without inspection, and it is not discoverable from the file's success.",
      ],
      items: [
        "Some formats assume a default unit",
        "A wrong unit produces a valid, wrong shape",
        "The error survives until the physical world",
        "State per format whether units travel",
      ],
    },
    {
      heading: "Tolerance does not travel with the file",
      body: "A file may carry geometry to a precision, but the tolerance the design depends on is a separate idea that often does not cross the boundary.",
      paragraphs: [
        "Precision is how finely a coordinate is stored; tolerance is how much variation the design permits. A file can carry precise coordinates and no tolerance at all, which means the receiver has the shape but not the requirement attached to it, and the shape alone cannot be inspected against anything.",
        "This is the same separation that geometry draws between precision and tolerance, and it matters more at a boundary because the boundary is where the requirement is most likely to be dropped. A model imported without tolerances is a model that cannot be checked.",
        "The practical consequence is that a drawing, not a model file, remains the carrier of the requirement. A format can move the shape across a boundary; whether the requirement moves with it is a question the format may not answer at all, which is why the drawing set still travels alongside it.",
      ],
      items: [
        "Precision and tolerance are different ideas",
        "A file can carry geometry and no requirement",
        "A model without tolerances cannot be inspected",
        "The drawing still carries the requirement",
      ],
    },
    {
      heading: "Names, colours and metadata as the first casualties",
      body: "The properties a format treats as optional are the ones most often lost, and they are frequently the ones a downstream reader needs.",
      paragraphs: [
        "Part names, colour assignments, layer membership and custom properties are commonly dropped by formats that were built to carry shape. What returns is geometrically correct and anonymous, which is a poor starting point for an assembly or a bill of materials, where identity is the whole point.",
        "The loss is easy to underestimate because it does not look like damage. A file of unnamed bodies opens and displays, and the missing information only becomes a problem when someone tries to reference a part, apply a material or match the file against a list.",
        "A guide would have to say, per format, which non-geometric properties survive, because the answer decides whether a format is suitable for the interchange of parts or only of shapes, and the two uses are easily confused.",
      ],
      items: [
        "Names and colours are treated as optional",
        "Anonymous geometry is a poor assembly input",
        "The loss does not look like damage",
        "Parts and shapes are different exchanges",
      ],
    },
    {
      heading: "Why 'supported formats' is not a reviewable claim",
      body: "A list of format names is not a claim a reader can check, because behaviour changes between releases and the list says nothing about fidelity.",
      paragraphs: [
        "Saying that a format is supported does not say what is carried, which version of the format, or which release of the software does the carrying. Each of those is a separate fact, and a reader needs all three before the word supported means anything they can rely on.",
        "Exporter and importer behaviour changes between releases, so a format that was handled one way may be handled differently later. A format claim without a version is a claim that cannot be checked, because there is no fixed thing it describes and no way to tell whether it is still true.",
        "The documentation's position is that a format is supported against a named release, with a stated scope and a stated fidelity. Until that can be published, a bare list of extensions would be a claim the site is not entitled to make about a product with no approved release.",
      ],
      items: [
        "Supported says nothing about fidelity",
        "The format version matters as much as the name",
        "Behaviour changes between releases",
        "A claim without a version cannot be checked",
      ],
    },
    {
      heading: "Native formats and the lock-in question",
      body: "A native format can carry everything the system knows, and that completeness is also what makes it a dependency.",
      paragraphs: [
        "A native format is the one that can hold the full model: the geometry, the structure, the parameters and the history. It is the format least likely to lose anything, because it is the one the system was designed around, and it is the format least likely to be readable elsewhere.",
        "This is a trade rather than a flaw. Completeness within a system and portability between systems pull in opposite directions, and a native format chooses the first. The cost is that a job becomes tied to the tools that can open it, which is a decision worth making deliberately.",
        "An export to a neutral format is a hedge against that dependency, and it is a lossy one. A guide would have to describe what a neutral export preserves, so a reader can decide how much of the model to trust to it.",
      ],
      items: [
        "Native formats carry the most",
        "Completeness and portability pull apart",
        "A neutral export is a lossy hedge",
        "State what the hedge preserves",
      ],
    },
    {
      heading: "Import as a decision, not a default",
      body: "Importing a file is an engineering decision about what to trust, and treating it as an automatic step is where silent errors enter a project.",
      paragraphs: [
        "The default settings of an importer are choices someone else made, and they may not match the intent of the file. A healing tolerance, a unit assumption or a merging rule applied by default can change the model in ways the importer does not report to the person importing it.",
        "Treating import as a decision means checking the result rather than accepting it: the units, the body count, the presence of the properties that matter and the identity of the parts. Those checks are cheap and they catch the errors that inspection will not.",
        "It also means recording which format and which settings produced the imported model, because a result that cannot state where it came from cannot be reproduced. A guide would have to describe what an import record should contain for the result to be traceable.",
      ],
      items: [
        "Importer defaults are someone else's choices",
        "Check units, body count and identity",
        "Checks catch what inspection misses",
        "Record the format and settings used",
      ],
    },
    {
      heading: "What a reader should ask of an exported file",
      body: "An exported file should be interrogated before it is trusted, and the questions are the same regardless of the format.",
      paragraphs: [
        "Ask what the format carried and what it could not. Ask which units the file states or assumes. Ask whether the body count matches the model and whether the parts are still named. Ask what the export tolerance was and whether it suits the receiving process.",
        "Ask whether the file is a copy or a snapshot: does it update when the design changes, or is it frozen at the moment of export? A file that appears live but is frozen is a common source of building from an out-of-date design without anyone noticing.",
        "These questions are useful without a released product, because they are questions about the file and the boundary rather than about the software. That is what makes interoperability a topic a reader can reason about today, and what makes a format claim checkable once a release can be named.",
      ],
      items: [
        "What did the format carry?",
        "Which units does it state or assume?",
        "Does the body count match the model?",
        "Is the file a copy or a snapshot?",
      ],
    },
    {
      heading: "Where interoperability leads next",
      body: "The routes below connect the boundary between formats to the geometry it carries, the process that consumes it and the developer material that describes files in more detail.",
      paragraphs: [
        "The geometry article explains why units, precision and tolerance are separate ideas, which is the background a reader needs before reasoning about what a file can lose. The manufacturing article describes where a translated shape has to become a machine instruction, which is where a fidelity loss becomes a cut.",
        "The developer material on file formats describes the containers themselves, and the local API material describes how a running system would expose them, both at a level of detail this article deliberately does not reach, because it is written for a different reader.",
        "Reading them together is what turns a format choice from a habit into a decision, because each route supplies one of the facts a reader needs to judge a boundary. A boundary judged without them is judged by assumption.",
      ],
      links: [
        ["Geometry", "/docs/engineering/geometry/"],
        ["Manufacturing preparation", "/docs/engineering/cam/"],
        ["File formats", "/docs/developers/file-formats/"],
        ["Local API", "/docs/developers/local-api/"],
      ],
    },
  ],

  "/docs/engineering/ai-assistant/": [
    {
      heading: "Assistance as a proposal, never an approval",
      body: "An assistant can offer a proposal; it cannot approve anything, because approval is a human accountability rather than a computation.",
      paragraphs: [
        "A proposal is a suggestion that a person is free to accept, reject or ignore, and it carries no weight on its own. An approval is a decision that someone stands behind, and it cannot be delegated to a system that cannot be held responsible for the outcome of the design it touched.",
        "The distinction is not a matter of capability but of accountability. Even a suggestion that happens to be correct is still a suggestion, and the person who adopts it is the one who has decided, regardless of where the idea came from or how confidently it was offered.",
        "The documentation holds this line everywhere. An assistant, if one is ever described here, would be a source of options and questions, and the design would still be approved by a person who understood it. Anything else would be a claim the evidence does not support.",
      ],
      items: [
        "A proposal can be accepted or rejected",
        "An approval is a human accountability",
        "A correct suggestion is still a suggestion",
        "The person who adopts it has decided",
      ],
    },
    {
      heading: "Where a suggestion comes from",
      body: "A suggestion is only reviewable when its origin can be stated, and an origin that cannot be named is an origin that cannot be trusted.",
      paragraphs: [
        "Every suggestion has a source: a pattern in a dataset, a rule in the software, a document the assistant was given, or a person who asked for it. Which of these produced a given output is a fact a reviewer needs, because it determines what kind of check would be appropriate.",
        "When the source cannot be stated, the suggestion becomes an oracle. The reader can accept it or refuse it, but cannot interrogate it, and a tool that cannot be interrogated cannot be used where a decision has to be defended later, which is most of engineering.",
        "A guide would have to describe how the origin of a suggestion is recorded and displayed, because the origin is what separates a proposal that can be reasoned about from an output that can only be obeyed or ignored, and only one of those is engineering.",
      ],
      items: [
        "Every suggestion has a source",
        "The source determines the right check",
        "An unnamed origin becomes an oracle",
        "An oracle cannot be interrogated",
      ],
    },
    {
      heading: "Reproducibility: can the same suggestion be obtained twice",
      body: "If the same inputs do not reliably produce the same suggestion, the suggestion cannot be reviewed, only experienced.",
      paragraphs: [
        "Review depends on a result being stable enough to examine. A suggestion that changes between identical runs cannot be checked, because there is no fixed thing to check, and two reviewers comparing notes may be describing two different outputs without knowing it, which makes agreement meaningless.",
        "Stability is not the same as correctness. A suggestion can be perfectly reproducible and completely wrong, and a suggestion can be unreproducible and occasionally right. The first can at least be reviewed; the second cannot be used where a decision must be defensible.",
        "A guide would have to state, for any assistant, what is held fixed between runs and what is allowed to vary. Without that statement, a reader has no way to know whether a disagreement between two runs is meaningful or merely expected.",
      ],
      items: [
        "Review needs a stable result",
        "Stability is not correctness",
        "Unreproducible output cannot be defended",
        "State what is held fixed between runs",
      ],
    },
    {
      heading: "Detecting a wrong suggestion",
      body: "A wrong suggestion is only harmless if it can be detected, and detection depends on the user having something independent to check against.",
      paragraphs: [
        "The check cannot be the assistant itself. A second suggestion from the same source is not an independent verification, because it shares the assumptions that produced the first. Independent checking means comparing against the model, the drawing, a hand calculation or a standard.",
        "This is why an assistant is most dangerous where it is most fluent. A confident, well-formed suggestion invites adoption, and the more polished the output the less likely a reader is to reach for an independent check. Fluency is not evidence, and it can substitute for evidence in a reader's mind.",
        "A guide would have to describe what a user is expected to check a suggestion against, and how a wrong suggestion surfaces as wrong. If nothing independent is available, the honest position is that the suggestion cannot be checked at all.",
      ],
      items: [
        "The assistant cannot check itself",
        "Independence means model, drawing or standard",
        "Fluency invites uncritical adoption",
        "If nothing independent exists, it is unchecked",
      ],
    },
    {
      heading: "Attribution: which part of the output is whose",
      body: "When a suggestion becomes part of a design, the record has to show what came from where, or the decision cannot be attributed.",
      paragraphs: [
        "An adopted suggestion becomes a decision, and a decision without an origin cannot be reviewed. If the record does not distinguish what the person chose from what the system proposed, a later reader cannot tell whose reasoning is being defended or what was actually considered.",
        "Attribution is not about assigning blame. It is about keeping a design intelligible: a reviewer who knows which parts were chosen on evidence and which were adopted on convenience can direct attention where the risk is concentrated.",
        "A guide would have to describe how an accepted suggestion is recorded, and whether the record preserves the alternatives that were considered. An accepted suggestion with no trace is a decision with no explanation attached, which is the one thing a record exists to prevent.",
      ],
      items: [
        "An adopted suggestion becomes a decision",
        "A decision without an origin cannot be reviewed",
        "Attribution is for intelligibility, not blame",
        "Record the alternatives considered",
      ],
    },
    {
      heading: "What the user remains accountable for",
      body: "Whatever an assistant contributes, the person who adopts the output is accountable for the design it becomes.",
      paragraphs: [
        "Accountability does not move because a tool was used. The engineer who signs the drawing owns the drawing, whether the idea came from a colleague, a handbook or a system that proposed it. The tool changes where ideas come from, not who answers for them.",
        "This has a practical consequence for how assistance should be used. If the user is accountable, the user must be able to understand and check the suggestion, which means a suggestion that cannot be explained is one the user cannot responsibly adopt, however useful it appears.",
        "The documentation treats this as the central boundary of the whole topic. Assistance that increases the number of options is useful; assistance that substitutes for the judgement of the accountable person has moved the risk rather than reduced it, and has done so invisibly.",
      ],
      items: [
        "Accountability does not move with the tool",
        "The signer owns the drawing",
        "An unexplained suggestion cannot be adopted responsibly",
        "Options help; substituted judgement does not",
      ],
    },
    {
      heading: "What leaves the machine, and when",
      body: "Whether a suggestion is produced on the machine or reached over a network determines what data is exposed, and the difference has to be stated rather than assumed.",
      paragraphs: [
        "A model that runs locally and a model reached over a network have different exposure. The first keeps the data where the work is; the second sends something out, and what is sent may include more than the user expects, from the geometry to the names of parts to the text of a question.",
        "The exposure is not only the obvious content. Metadata, file names and the pattern of requests can reveal what a user is working on even when the substantive content is not sent. A reader is entitled to know which of these leave the machine, and under what conditions.",
        "A guide would have to state, per assistant, which path is used, what is transmitted on that path and what is retained afterwards. Without that, a user cannot make an informed decision about whether to involve an assistant in a given job.",
      ],
      items: [
        "Local and networked have different exposure",
        "More may be sent than the obvious content",
        "Metadata and request patterns also reveal",
        "State the path, the payload and the retention",
      ],
    },
    {
      heading: "Local and networked assistance as different exposures",
      body: "Running on the machine and reaching a service are not two settings of one thing; they are two different trust positions.",
      paragraphs: [
        "A local process keeps the data within the boundary the user already controls, which limits who else can see it. A networked service introduces a second party, a second set of practices and a second set of retention rules that the user does not administer.",
        "Neither position is automatically safer for every job. A local process can be limited in what it can answer; a networked one may be more capable and expose more. The point is not that one is right, but that the choice is a decision the user should make knowingly.",
        "The documentation keeps the two apart because collapsing them into a single word obscures the decision. A guide would have to name which path a given assistant uses, and describe what changes about exposure when the path changes, before a user can choose.",
      ],
      items: [
        "Local stays within a controlled boundary",
        "Networked introduces a second party",
        "Neither is automatically right for every job",
        "The path is a decision, not a setting",
      ],
    },
    {
      heading: "Why the model said so is not a justification",
      body: "An engineering decision has to be defended on reasons a reviewer can examine, and an appeal to a model's output supplies none of them.",
      paragraphs: [
        "A justification names a requirement, a constraint or a piece of evidence and connects it to the decision. Saying that a system proposed the value connects the decision to nothing a reviewer can check, and it transfers no understanding to the person who must defend the design later.",
        "This is not a claim about the quality of any model. It is a claim about what counts as a reason. A reason has to be examinable by someone else, and an output that cannot be interrogated cannot serve as one, however good the output turns out to be.",
        "The documentation therefore treats assistant output as an input to reasoning rather than as a substitute for it. A suggestion can start a decision; it cannot end one, because the record has to carry a reason and a suggestion is not yet a reason until a person has examined and adopted it.",
      ],
      items: [
        "A justification connects a decision to evidence",
        "An output connects it to nothing checkable",
        "A reason must be examinable by another",
        "A suggestion starts a decision, it does not end one",
      ],
    },
    {
      heading: "The boundary between assistance and engineering judgement",
      body: "There is a line between what an assistant can usefully offer and what only a responsible engineer can decide, and the line runs through the consequences of being wrong.",
      paragraphs: [
        "An assistant can be useful where being wrong is cheap and reversible: suggesting a starting dimension, naming a material that might suit, or asking a question the user had not considered. The cost of a bad suggestion there is the time taken to reject it.",
        "Judgement is required where being wrong is expensive or unsafe: a tolerance that protects a fit, a load case that governs a structure, a safety margin that must hold. There, a suggestion is only a candidate, and the decision has to rest on a reason the engineer owns.",
        "A guide would have to describe where this line falls for the specific kinds of suggestion an assistant can make, because a line that is not drawn explicitly will be drawn by convenience, and convenience usually favours the faster option rather than the safer one.",
      ],
      items: [
        "Cheap and reversible: assistance is useful",
        "Expensive or unsafe: judgement is required",
        "A suggestion is a candidate, not a conclusion",
        "An undrawn line gets drawn by convenience",
      ],
    },
    {
      heading: "What an assistant article would have to state",
      body: "A published article about assistance would have to state a specific set of things, and none of them can be published while the capability is unverified.",
      paragraphs: [
        "It would name what the assistant is, where it runs and which data it can see. It would describe how a suggestion is produced, whether it is reproducible, and how its origin is recorded. It would state what a user is expected to check it against.",
        "It would describe the failure modes in the same detail as the successes, because the value of the article is in helping a reader avoid a bad adoption rather than in advertising a good one. It would also state plainly what the assistant does not do.",
        "The list is a standard rather than a plan. It says what would have to be true for such an article to be worth publishing, not when one will exist, and it is written this way because no approved runtime evidence exists to support anything stronger about a capability that is still planned.",
      ],
      items: [
        "What the assistant is, and where it runs",
        "How a suggestion is produced and recorded",
        "What the user is expected to check it against",
        "Failure modes documented as fully as successes",
        "What the assistant does not do",
      ],
    },
    {
      heading: "Where assistance questions lead next",
      body: "The routes below connect the question of assistance to the vocabulary that governs it, the security questions around data and the status of every claim on the site.",
      paragraphs: [
        "The concepts article sets out the terms — requirement, model, revision, review state and evidence — that decide what an assistant may and may not be said to do. The claim-status page explains why a planned capability cannot be described as a working one.",
        "The security article addresses where data goes and who can see it, which is the question a user must answer before involving any assistant in a real job. The privacy article describes the baseline a static site already holds, so a reader can separate what is already exposed from what a networked assistant would add.",
        "Reading them together is what keeps a description of assistance honest, because each route supplies a boundary that a single page about a model would be tempted to blur. A capability described without its boundaries is not a description; it is a claim.",
      ],
      links: [
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Claim status", "/docs/evidence/claim-status/"],
        ["Security", "/docs/security/"],
        ["Privacy", "/docs/privacy/"],
      ],
    },
  ],
};

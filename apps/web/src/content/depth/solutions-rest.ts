/**
 * Depth content for the remaining /solutions/ routes.
 *
 * The /solutions/ cluster was generated from one page matrix, so the hub and
 * the six audience routes below it were a single template with the audience
 * name substituted: the same heading signature, the same three short sections,
 * and a word count between 141 and 175. `solutions.ts` replaced the workshops
 * entry; this file replaces the hub and the six remaining audience routes, and
 * gives the hub its own structure rather than a shortened copy of the pages it
 * links to.
 *
 * The claim discipline is unchanged. ZylForge Engineering is in development,
 * ZylCode is planned, Learn is an educational preview, and Services are
 * human-delivered work that begins with a written scope review. The Job Pack
 * builder runs in the browser and submits nothing to a server. No entry here
 * promises a released capability, a customer outcome, a price, a date, a
 * framework, a certification or a measured result, and every worked example is
 * labelled illustrative.
 */
import type { PageContent } from "../types";

export const solutionsRestDepth: PageContent[] = [
  {
    path: "/solutions/",
    title: "Seven audiences, and the path that fits each one.",
    eyebrow: "Solutions · Choosing the right path",
    description:
      "The Solutions hub: how to choose between the seven audience paths on this site, what each one covers, and which parts of ZylForge are human-delivered work rather than a released product.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "How to use this set of pages",
        body: "This is a hub, not a product page. It exists to route a visitor to the one audience page that describes their situation in their own terms, and to state plainly which parts of ZylForge are built, which are planned, and which are human-delivered work.",
        paragraphs: [
          "The seven pages below are written for seven different working situations. A small fabrication workshop, a design engineer and a software team share almost none of the same constraints, so a single page that addresses all three ends up addressing none of them. Each page is deliberately narrow, and each one is useful on its own terms even if you never contact anyone.",
          "Read this hub if you are unsure which path applies. Read one audience page if you already recognise the situation described in its first section. The hub does not duplicate the audience pages and does not summarise them in a way that could substitute for reading them, because a summary of a checklist is not a checklist.",
          "If you are looking for a product to download, this page will not lead you to one. Engineering is in development, ZylCode is planned, and Learn is an educational preview. The two things you can act on today are a browser-local Job Pack draft and a written scope review of a specific job.",
        ],
      },
      {
        heading: "The four pillars, stated in one paragraph each",
        body: "ZylForge is organised into four pillars. They carry different statuses, and the difference matters more than the names do, because a status is the part of a claim that a reader can actually rely on.",
        paragraphs: [
          "Engineering is a desktop design and review product. It is in development. It is not available today, and no release date is offered anywhere on this site. Its capability pages describe a direction rather than a shipped feature set, and a long description of a direction is not evidence that the direction has been built.",
          "ZylCode is a planned product direction for understanding an existing codebase, planning a change, and retaining the evidence of what was verified. It is planned, not available, and it makes no claim of autonomous correctness. Nothing in the direction asserts that a machine can be trusted to change software without a person deciding.",
          "Learn is an educational preview. It teaches measurement, estimation and design reasoning through worked lessons with units, practice and checks. An educational model does not approve a part for manufacture, and Learn is not presented as a validated engineering tool with any accuracy claim attached to it.",
          "Services are human-delivered work. They begin with a written scope review. A brief is read by a person, scope is agreed, and the deliverable is prepared by a person. There is no automated pipeline behind the word service, and no turnaround, price or acceptance reference is created by anything on this site.",
        ],
        items: [
          "Engineering — desktop design and review, in development, not available",
          "ZylCode — planned direction, not built, no autonomous-correctness claim",
          "Learn — educational preview, not a validated tool",
          "Services — human-delivered work, begins with a written scope review",
        ],
      },
      {
        heading: "What the seven audience pages contain",
        body: "Each audience page follows the same discipline but not the same headings. It names the situation it is written for, states the problem concretely, says what is and is not available today, lists the inputs work needs before it starts, and closes with what the page does not establish.",
        paragraphs: [
          "The pages are not a funnel and they are not a sales sequence. Each one is written to be useful even if you never make contact: a reader should be able to take the checklist, the failure modes or the worked example and apply it to their own job the same afternoon, with or without ZylForge.",
          "The seven are small fabrication workshops, design engineers, production manufacturers, software teams, universities, students, and public-sector programmes. They are ordered roughly from the most hands-on metalwork to the most institutional, but that order is a reading order, not a ranking of importance or value.",
          "Every page carries a status label of UNVERIFIED, PLANNED or PREVIEW. None of those three words means released. They describe the state of the claim being made, not the effort behind it, and a page appearing in the navigation is not an announcement that anything has shipped.",
        ],
        links: [
          ["Small fabrication workshops", "/solutions/workshops/"],
          ["Design engineers", "/solutions/engineers/"],
          ["Production manufacturers", "/solutions/manufacturers/"],
          ["Software teams", "/solutions/software-teams/"],
          ["Universities", "/solutions/universities/"],
          ["Students", "/solutions/students/"],
          ["Government programmes", "/solutions/government-programmes/"],
        ],
      },
      {
        heading: "Matching your situation to a starting point",
        body: "The fastest way to choose is to read the one sentence that describes your week, not your job title. Two people with the same title can need different pages, and one person can legitimately span two of them.",
        paragraphs: [
          "If you quote from a drawing, order material and cut metal in the same week, start with the workshop page. If you own a design and are accountable for whether it can be made, start with the engineer page. The distinction is not seniority; it is which decision you are personally on the hook for.",
          "If you are preparing a production run and need repeatability across many parts rather than one good first part, start with the manufacturer page. If you are changing a codebase you did not write and need to prove what you verified, start with the software-team page. Those two share a concern with evidence but almost nothing else.",
          "If you teach, start with the university page. If you are learning, start with the student page, which is written for someone who wants to work something out rather than look it up. If you are scoping a public programme with procurement, documentation and audit obligations, start with the government page, which is the most explicit about what does not exist.",
        ],
        items: [
          "You quote and build from a drawing — workshops",
          "You own a design and its release — engineers",
          "You prepare a run and plan inspection — manufacturers",
          "You change code and must evidence it — software teams",
          "You teach a cohort — universities",
          "You are learning the fundamentals — students",
          "You scope publicly funded work — government programmes",
        ],
      },
      {
        heading: "Which work is human-delivered and which is not built",
        body: "Two distinct things live under this site, and confusing them is the most common misreading of anything written here. One is software at various stages of development; the other is work done by people.",
        paragraphs: [
          "The first is software. Engineering, ZylCode and Learn are product directions at different stages, and none of them is offered on this site as a released, downloadable capability. A page describing what a product will do is not evidence that it does it, and reading a capability description as a feature list is the mistake this section exists to prevent.",
          "The second is human-delivered service. A fabrication Job Pack, a bill of materials, a cut list, engineering documentation and fabrication planning are prepared by people after a scope review. That work is real today in the sense that a person does it and a person is accountable for it; it is not a machine running unattended, and it is not a product you can install.",
          "The Job Pack builder on this site is a third thing again: a browser tool that assembles a brief from your answers and submits nothing to a server. It produces a document you control. It does not price a job, accept an order, issue an acceptance reference or start a delivery clock, and it does not send anything anywhere on your behalf.",
        ],
      },
      {
        heading: "Reading a status label without over-reading it",
        body: "Status labels exist so that a visitor never has to guess whether a claim is backed by a shipped product. The vocabulary is deliberately small, because a large vocabulary of states invites reading precision into distinctions that do not exist.",
        items: [
          "UNVERIFIED — the page describes a direction or a service boundary; no version-specific evidence is attached",
          "PLANNED — the direction is intended but not built, and no date is committed",
          "PREVIEW — an educational or early form exists, and it is not a validated production tool",
        ],
        paragraphs: [
          "None of the three labels means available for purchase, and none means safe to rely on for a design decision. A page can be complete and honest while the product it describes is not released; that is in fact the normal state of most of this site today, and it is not a defect in the page.",
          "Themes, page length and confident prose do not change a status. A long page is not a stronger claim than a short one, and a page reached through the main navigation is not an announcement. If you want to know what has actually shipped, the status label is the field to read, and it is the field the rest of the page is written to be consistent with.",
        ],
      },
      {
        heading: "Where the Job Pack fits in the set",
        body: "The Job Pack is the one action on this site that produces something concrete without contacting anyone. It is a structured brief for a fabrication job, assembled from the inputs you provide.",
        paragraphs: [
          "The builder takes job type, dimension source, units, material, quantity, process, required date and deliverables, and assembles them into a single brief you can copy or open in your own email client. It runs entirely in your browser and submits nothing to a server, which means nothing leaves your machine unless you choose to move it.",
          "It does not produce a price, a lead time, an acceptance reference or a delivery date, and it does not create a commitment of any kind on either side. Whatever you build with it stays yours, and it is a drafting instrument rather than a procurement instrument.",
          "If you want that brief reviewed by a person, that is the scope-review path, and it is a separate step with a separate conversation. The builder is the input; the review is the work. Keeping those two things distinct is what stops a draft being mistaken for an order.",
        ],
      },
      {
        heading: "How the audience pages relate to one another",
        body: "The pages overlap at the edges, which is deliberate, but each one owns a different decision. Overlap is not duplication, and the seams between them are where the interesting problems live.",
        paragraphs: [
          "The workshop page owns the quote-to-material decision: what the brief says before metal is ordered. The engineer page owns the design-to-release decision: whether the drawing carries enough intent to be built. The manufacturer page owns the run-to-inspection decision: whether many parts will behave like the first. The software-team page owns the change-to-evidence decision: what was verified and what was not.",
          "The university and student pages own the teaching and learning decisions respectively, and they are separated because a lecturer choosing course material and a student practising estimation need different things from the same body of material. The government page owns the procurement-and-audit decision, which is a documentation problem before it is a technical one.",
          "If your situation genuinely spans two pages, read both and expect the overlap. Do not expect a single page to be the whole answer, because the whole reason for splitting them was to avoid a page that is vaguely true for everyone and precise for no one.",
        ],
      },
      {
        heading: "What you can do on this site without contacting anyone",
        body: "A large part of this site is written to be used rather than to be enquired about. The material below works with no account, no submission and no conversation.",
        paragraphs: [
          "You can assemble a fabrication brief in the Job Pack builder and keep it local. You can read the workshop, engineer and manufacturer pages for their input checklists and failure-mode lists, which are written to be lifted into your own process whether or not you ever use a ZylForge service.",
          "You can work the Learn foundations lessons on units, estimation, mass and coordinates, including their worked examples and practice, without a subscription or a hosted course. You can read the software-team page for the change-plan discipline it describes, which applies to any toolchain and costs nothing to adopt.",
          "What none of this does is give you a released product, a price or a promise. The value of the pages you can read today is the reasoning in them, and the honest position is that the reasoning is the part that does not depend on anything being shipped.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This hub routes visitors. It does not make a product claim, and it is not a summary that can stand in for the pages it links to.",
        paragraphs: [
          "It does not establish that any ZylForge product is available, released, downloadable or scheduled. Engineering is in development, ZylCode is planned and Learn is an educational preview, and nothing on this page changes that.",
          "It does not establish a price, a lead time, a turnaround or a service level. Those are agreed in writing for a specific job after a scope review, and they do not exist as standing terms here or anywhere else on the site.",
          "It does not establish that any audience has achieved a result using ZylForge. No customer outcome is described or implied anywhere in this set, and the worked examples on the audience pages are labelled illustrative precisely so they cannot be mistaken for one.",
          "It does not establish that the seven categories are exhaustive or exclusive. They are the situations this site currently writes for, not a claim about every kind of visitor, and a reader whose situation falls outside them is not being told there is nothing here for them.",
        ],
        links: [
          ["Assemble a fabrication brief", "/request-job-pack/"],
          ["See the workshop audience page", "/solutions/workshops/"],
          ["See the engineer audience page", "/solutions/engineers/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/solutions/engineers/",
    title: "A design that survives the handoff to manufacture.",
    eyebrow: "Solutions · Design engineers",
    description:
      "For engineers who own a design and are accountable for whether it can be made: design intent, tolerance stack-up, drawing revision control, review gates, and the honest limits of what this site offers an engineer today.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "The engineer this page is written for",
        body: "You own a design and you are accountable for whether it can be made. The drawing leaves your desk with your name on it, and someone in a workshop, a supplier's office or a review meeting will build to exactly what it says rather than to what you meant.",
        paragraphs: [
          "This is not a page for a large engineering department with a drawing office, a change board and a dedicated checker. It is for the engineer who is also the checker, or who works in a team of two or three where the review is a conversation rather than a formal gate with minutes.",
          "The situations that bring people here are recognisable. A part comes back from a supplier and does not fit. A tolerance that was never specified turns out to matter. A drawing goes through four revisions in a fortnight and someone quotes from revision two. None of these is an analysis problem, and all of them are expensive.",
          "The page describes what ZylForge can and cannot offer that situation today, what a review needs before it starts, how a review proceeds, and where the handoff from design to manufacture usually fails. It is an audience page, not a product page, and it does not describe a released capability.",
        ],
      },
      {
        heading: "Design intent and what a drawing actually carries",
        body: "Design intent is the set of decisions behind the geometry: what the part must do, what it must not do, and which dimensions carry that obligation. A drawing carries only a fraction of it, and the fraction it drops is usually the reason behind a dimension rather than the dimension itself.",
        paragraphs: [
          "A drawing can state a dimension, a tolerance and a surface finish. It cannot easily state that a 0.2 mm clearance exists because the mating part is welded and distorts, or that a hole is slotted because the assembly is aligned in situ. Those reasons live in the designer's head or in a note that a drafter compressed into three words.",
          "When the reason is lost, the next person optimises the wrong thing. A workshop that tightens an unimportant tolerance to be safe adds cost; a workshop that relaxes a critical one to save time adds scrap. Both are responding rationally to a drawing that failed to distinguish the two, so the fault is upstream of the machine.",
          "The practical discipline is to mark the critical few. On most parts a small number of dimensions govern function and the rest are nominal. Naming them, even informally in a note, is the single highest-value thing an engineer can add to a drawing before release, and it costs minutes.",
        ],
      },
      {
        heading: "Tolerance stack-up and the gap nobody owns",
        body: "A tolerance stack is arithmetic, and its result is often uncomfortable: the sum of individually acceptable tolerances can exceed the clearance the design assumed. Nothing on the drawing is wrong, and the assembly still fails.",
        paragraphs: [
          "Consider four dimensions in a chain, each with a bilateral tolerance. If each is nominally correct and each sits at the edge of its band in the same direction, the assembly's total variation is the sum of the half-bands. This is worst-case stacking, and it is a statement about what is possible rather than what is likely.",
          "Statistical stacking assumes independent, centred distributions and predicts a smaller spread, which is true only if the processes are actually centred and independent. Choosing between the two methods is a judgement about the process, not a mathematical preference, and a statistical estimate applied to a drifting process is optimistic in a way that hides real risk.",
          "The gap nobody owns is the interface between two parts drawn by two people. Each drawing is internally consistent, and the stack across the interface was never computed because neither engineer owned both sides of it. That interface is where most fit problems originate, and it is the first thing a review should look for.",
        ],
      },
      {
        heading: "Revision control when the drawing keeps moving",
        body: "A revision identifier is only useful if it appears on the document that leaves your desk and is quoted back to you when someone questions the build. An identifier that no one references does no work.",
        paragraphs: [
          "The failure is not usually that revisions are uncontrolled. It is that two revisions are legitimately in circulation at once: one for a quote, one for manufacture, with a change agreed verbally in between. The workshop builds the revision it holds, and the revision it holds is often the older one.",
          "A workable discipline is small enough to actually follow. Every released drawing carries an identifier. Every change that affects fit, function or material gets a new identifier, even if it looks minor at the time. Every quotation or order names the identifier it was based on. Those three rules fit on an index card.",
          "This matters more for a small team than a large one. A large team has a change board that catches the slip before release. A team of three catches it at the machine, if at all, and by then the material is cut and the setup is done.",
        ],
      },
      {
        heading: "Review gates and the release decision",
        body: "A review gate is a defined point at which someone other than the author confirms that a design is ready to leave the design stage. It is not a meeting; it is a decision with a name attached to it and a condition that can be checked.",
        paragraphs: [
          "The useful gates are few. Before a drawing is released for quotation, confirm that the revision is current, the units are stated, the critical dimensions are marked and the material is either specified or explicitly open. Before release for manufacture, confirm that the tolerances are achievable by the intended process and that the stack across every interface has been checked.",
          "Each gate needs an owner. If the answer to who checked this is everyone assumed someone had, the gate does not exist. Naming the person is not bureaucracy; it is the only mechanism that converts an intention to check into an actual check, and it is the cheapest control available.",
          "The gates also need an exit condition. A gate that can be passed by silence is not a gate. If no one has confirmed, the design is not released, and saying so out loud is far cheaper than discovering it after a batch has been made to the wrong revision.",
        ],
      },
      {
        heading: "How an engineering review proceeds",
        body: "A review is a sequence of small confirmations rather than one large judgement. Running it in a fixed order means an unanswerable question stops the review at the point where it is cheapest to stop.",
        paragraphs: [
          "It begins with scope: what is being reviewed, at which revision, and against what function. Then the inputs are checked for completeness, because a review cannot be more certain than the information it was given. Then the critical dimensions are identified and the stack across each interface is walked through.",
          "The middle of the review is where the assumptions surface. Units, material, process and datum are confirmed one at a time, and each open question is either answered or recorded as open. Recording an open question is a legitimate outcome; pretending it is closed is not.",
          "The review ends with a release decision and a name against it. What the review does not do is redo the design or guarantee the part will fit. It confirms that the information needed to build the part correctly is present and consistent, and it records what remains uncertain.",
        ],
      },
      {
        heading: "What ZylForge offers an engineer today, and what it does not",
        body: "Two things are available now, and both are human-delivered. The rest of the pillar is in development, and the difference between those two statements is the part worth reading carefully.",
        paragraphs: [
          "The fabrication services are scoped work reviewed by a person. A brief is read, scope is agreed, and a deliverable is prepared by a person. That can include a bill of materials, a cut list, engineering documentation or planning work. It is real work done by people, not a solver running unattended and not a product you can install.",
          "The Job Pack builder runs entirely in your browser. It assembles a brief from the inputs you provide and lets you copy it or open it in your own email client. It submits nothing to a server and produces no price, acceptance reference or delivery date.",
          "ZylForge Engineering, the desktop design and review product, is in development. It is not available to you today, and this page makes no claim about what it will do when it is released. Nothing here should be read as a promise about a date, a supported format or an accuracy figure.",
          "The honest summary is that ZylForge cannot analyse your design today. What it can do is help you assemble and review the brief that a design review depends on, and take on specific documentation or planning work as a scoped service with a written scope.",
        ],
      },
      {
        heading: "Inputs an engineering review needs before it starts",
        body: "A review that begins without these inputs produces an opinion rather than a check. The list is short on purpose, because a review that needs a week of preparation will not happen at all.",
        items: [
          "The drawing or model, with its revision identifier and the date that revision was issued",
          "The units, stated once and applied to every dimension without exception",
          "The function of the part in one sentence, so critical and nominal dimensions can be told apart",
          "The material and grade, or an explicit statement that the material is not yet decided",
          "The mating parts or interfaces, even where they are not part of this deliverable",
          "The manufacturing process, where it is already fixed by capability or tooling",
          "Any tolerance that governs fit or function, named rather than implied",
          "The person accountable for the release decision",
        ],
        paragraphs: [
          "If an input is genuinely unknown, record it as unknown rather than leaving the field blank. An open question that is written down can be closed during the review; a blank field looks like a decision that was made, and it will be treated as one by whoever reads the drawing next.",
          "The mating interface is the input most often omitted and most often the cause of a problem. A part cannot be reviewed for fit in isolation from the parts it fits, so the review needs the interface even when the neighbouring part is outside the scope of the work.",
        ],
      },
      {
        heading: "An illustrative stack-up in millimetres",
        body: "The example below is illustrative. It is not a customer job, not a delivered result and not a measured outcome. It exists to show the arithmetic a stack-up involves, and the numbers are chosen so that the arithmetic can be checked by hand.",
        paragraphs: [
          "Four dimensions form a chain that must leave a clearance of at least 0.30 mm between a plate and a stop. The nominal chain is 40.00, 25.00, 10.00 and 5.00 mm, which sums to 80.00 mm against a nominal gap of 0.30 mm. Each dimension carries a bilateral tolerance: three at plus or minus 0.10 mm and one at plus or minus 0.15 mm.",
          "Worst-case, all four tolerances move in the same direction. The half-bands are 0.10, 0.10, 0.10 and 0.15 mm, so the stack can close by 0.45 mm. The nominal gap of 0.30 mm is consumed, and the assembly can interfere by 0.15 mm. The design fails in the worst case even though every individual dimension is within its own stated tolerance.",
          "A statistical estimate would be smaller, because four independent, centred processes are unlikely to sit at an extreme simultaneously. That estimate is only as good as the assumption that the processes are centred and independent. If one dimension is cut on a machine that runs high, the assumption is false and the statistical estimate is optimistic.",
          "The fix is a design decision, not a machining one: widen the nominal gap, tighten one band, or move a tolerance from a nominal dimension to a critical one. Writing the stack down is what makes the choice visible while it is still cheap. Discovering it after assembly is the expensive version of the same information.",
        ],
      },
      {
        heading: "Where engineering handoffs break",
        body: "The failures below are the ones a review gate is meant to catch. They are also the reason the review asks the questions it asks, in the order it asks them.",
        items: [
          "A drawing released for quotation before its revision was frozen",
          "A critical dimension marked no differently from a nominal one",
          "An interface stack never computed because two engineers each owned half of it",
          "A tolerance specified tighter than the intended process can hold",
          "Material changed at purchase without a drawing revision",
          "A verbal change agreed on site and never written back into the drawing",
          "A release that no named person actually confirmed",
        ],
        paragraphs: [
          "None of these is an analysis failure. Each is a documentation or ownership failure, and each is cheap to prevent at the review gate and expensive to discover at the machine. The cost of prevention is minutes; the cost of discovery is material, machine time, finishing and the customer's confidence, usually all four at once.",
          "The pattern behind most of them is a decision that was made and not recorded. The engineering value of a review is not that it redoes the analysis; it is that it forces the unrecorded decisions onto paper while they are still cheap to change.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This is an audience page. It describes a situation and what the site offers that situation; it does not describe a released product, and it does not make a capability claim on the site's behalf.",
        paragraphs: [
          "It does not establish that ZylForge Engineering is available, that it performs any tolerance calculation, that it checks any stack, or that it will be released on any date. Engineering is in development, and its capability pages describe a direction rather than a shipped feature set.",
          "It does not establish a price, a turnaround or a service level for engineering documentation or planning work. Those are agreed in writing for a specific job after a scope review, and nothing on this page is a standing offer or a quotation.",
          "It does not establish that any engineer or firm has achieved a particular result using ZylForge. No customer outcome is described or implied anywhere here, and the stack-up example is labelled illustrative so that it cannot be mistaken for a measured one.",
          "It does not establish that a reviewed brief or a checked stack is complete, correct or approved for manufacture. The review records what you provide and what was checked; the release decision and its consequences remain yours, and they do not transfer to this site.",
        ],
        links: [
          ["Request an engineering review", "/contact/"],
          ["Assemble a fabrication brief", "/request-job-pack/"],
          ["Read the Engineering direction", "/products/zylforge-engineering/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/solutions/manufacturers/",
    title: "A run that behaves like its first article.",
    eyebrow: "Solutions · Production manufacturers",
    description:
      "For production teams preparing a run rather than a one-off: repeatability, setup cost amortisation, process capability, first-article inspection, and the honest limits of what this site offers a manufacturer today.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "The production team this page addresses",
        body: "You are preparing to make more than a handful of something. The first part was a prototype; now there is a quantity, a schedule and a requirement that part two hundred behaves like part one.",
        paragraphs: [
          "This is not the one-off job shop, which the workshop page covers. This page is for the situation where a setup has to be justified across a run, where inspection has to be planned rather than improvised, and where a small drift in a process becomes a large number of non-conforming parts before anyone notices.",
          "The people here are production engineers, cell leaders, quality staff and owners of small manufacturing businesses. They are not usually looking for a new CAD tool. They are looking for a way to make the handoff from design to production repeatable, and to know before the run starts what will be checked, how often, and who can stop it.",
          "The page states what ZylForge can and cannot offer that situation today, what a production brief needs, how a run is planned, and where production runs actually lose money. It is an audience page, and it does not describe a released capability or a measured process.",
        ],
      },
      {
        heading:
          "Repeatability is a measurement problem before it is a machining problem",
        body: "A process is repeatable when the same input produces the same output within a stated band. Proving that is a measurement exercise first and a machining exercise second, and skipping the first makes the second unprovable.",
        paragraphs: [
          "If the measurement system cannot resolve the tolerance, the process cannot be shown to hold it. A dimension with a band of 0.05 mm measured with a device whose own repeatability is 0.03 mm leaves almost no signal. The process might be perfectly capable and still look incapable, because the measurement is contributing most of the scatter.",
          "This is why a run plan starts with the measurement, not the machine. Decide what is measured, with what instrument, by whom, and how often. A gauge study, even a rough one using repeated measurements of the same part, tells you whether the numbers you are about to trust mean anything at all.",
          "The corollary is uncomfortable but useful: some tolerances cannot be verified with the equipment on hand, and saying so before the run is cheaper than arguing about it afterwards. An unverifiable tolerance is a planning problem, not a machining one.",
          "The way to test this without commissioning a formal study is to measure the same feature on the same part several times, or measure a small set of parts, and look at the spread. If repeated measurements of one part scatter as much as the spread across parts, the measurement is dominating and the process cannot be judged from those numbers. That single observation redirects the effort from the machine to the gauge, which is usually the right place to start.",
        ],
      },
      {
        heading: "Amortising setup cost across a run",
        body: "Setup cost is fixed per run, so the cost per part falls as the quantity rises. The engineering question is where that curve flattens, and whether the quantity on the order sits before or after it.",
        paragraphs: [
          "A setup has several components: fixturing, first-off proving, tool changes, and the scrap produced while the process is dialled in. Some of these are roughly constant per run. Others, like dial-in scrap, depend on how quickly the process settles, which in turn depends on how well the first-off was planned before the machine started.",
          "Because setup is fixed, a small run can be dominated by it. If setup consumes a meaningful share of the run's available time, the marginal cost of additional parts in the same run is much lower than the average. That is the arithmetic behind asking a customer whether a one-off is really the first of a repeat run.",
          "The trap is amortising setup across a quantity that is not yet committed. A plan built on an assumed follow-on order is a plan with an assumption inside it, and the assumption should be written down and priced as uncertain rather than baked silently into a figure.",
        ],
      },
      {
        heading: "Process capability and the tolerance you can actually hold",
        body: "Capability is a statement about a process relative to a tolerance, not a property of a machine in the abstract. The same machine is capable of one tolerance and not another, and the difference is often the fixture rather than the spindle.",
        paragraphs: [
          "The common capability indices compare the tolerance width to the spread of the process, and separately account for how well the process is centred. A process with a small spread but sitting off-centre can produce more out-of-tolerance parts than one with a larger spread that is centred. Centre and spread are separate problems with separate fixes.",
          "These indices are only meaningful when the process is in statistical control, meaning its variation is stable over time and not drifting or jumping. A process that is adjusted between parts has no stable distribution to characterise, and computing an index on it produces a number that means nothing at all.",
          "For a small manufacturer the practical value is directional: run a short study, plot the results over time, and ask whether the variation looks stable. If it does not, the first task is to make it stable, not to measure it more precisely. Precision applied to an unstable process only measures the instability more accurately.",
        ],
      },
      {
        heading: "First-article inspection and what it is for",
        body: "First-article inspection is a full verification of the first part of a run against the drawing, recorded dimension by dimension. Its purpose is to prove the setup, not to check the part.",
        paragraphs: [
          "The first article is the moment the setup, program, fixture and material are all correct at the same time. If it is right, the run has a chance. If it is wrong, the run has already begun to fail. This is why the first article is worth doing completely rather than partially, and why a partial sign-off is worse than none.",
          "A useful first article records the nominal, the tolerance, the measured value and the instrument, and it names who performed it. The instrument matters because a measurement is only as good as the means of taking it, and the record is what lets someone else re-check the decision later without repeating the whole exercise.",
          "What first-article inspection does not prove is that subsequent parts will conform. It proves the setup; the run still needs some form of ongoing check, whether that is periodic measurement of a critical feature or a plan to inspect a sample at intervals. Confusing the two is how a good first article precedes a bad batch.",
        ],
      },
      {
        heading: "Inspection planning for a production run",
        body: "Inspection planning decides what is checked, how often, with what, and what happens when a check fails. It is written before the run begins, not improvised while the machine is running.",
        items: [
          "Which dimensions are critical to fit or function, and which are nominal",
          "The measurement instrument for each critical dimension, and its own resolution",
          "How frequently each feature is checked across the run",
          "The sampling rule, if sampling is used rather than checking every part",
          "What a failed check triggers: stop, rework, re-measure or escalate",
          "Who is authorised to restart the run after a failure",
          "What is recorded, and where the record is kept",
        ],
        paragraphs: [
          "The most common omissions are the last two. A run plan that says what to check but not who can restart it after a failure leaves the decision to whoever is nearest the machine, which is exactly how a non-conforming batch gets completed and shipped.",
          "A sampling rule is only valid if the process is stable. Sampling a drifting process can miss the drift entirely, because the sample is drawn before the process has moved far enough to show it. If stability is in doubt, check more, not less, and treat the extra checks as the cost of not knowing.",
          "The plan should also say what happens to parts made since the last good check. If a checkpoint fails, the parts produced since the previous passing check are of uncertain status, and the plan needs a rule for them rather than a decision made under pressure. Writing that rule in advance is what keeps a failed check from becoming a shipment.",
        ],
      },
      {
        heading:
          "What ZylForge offers a manufacturer today, and what it does not",
        body: "The available work is human-delivered. It is scoped, reviewed and prepared by a person, and it begins with a written scope review rather than a form submission.",
        paragraphs: [
          "The fabrication services can take on the documentation around a run: a bill of materials, a cut list, fabrication planning or engineering documentation. These are documents prepared by people from the inputs you provide, not an automated manufacturing system and not a machine-monitoring product.",
          "The Job Pack builder runs entirely in your browser. It assembles a production or fabrication brief from your answers and submits nothing to a server. It produces no price, no schedule and no acceptance reference, and nothing leaves your machine unless you choose to move it.",
          "ZylForge Engineering is in development and is not available today. This page makes no claim that it computes capability, plans inspection or verifies a setup, and it offers no date. Any statement about what the product will do is a direction, not a feature you can use.",
          "The honest summary is that ZylForge cannot run your process study or certify your capability. What it can do is help you write the brief and the documentation that a run plan depends on, as scoped human-delivered work.",
        ],
      },
      {
        heading: "An illustrative run of two hundred parts",
        body: "The example below is illustrative. It is not a customer job, not a delivered result and not a measured process. It exists to show the arithmetic of a run plan, and the numbers are chosen so that the relationships can be checked by hand.",
        paragraphs: [
          "A run of 200 parts has a 45-minute setup and a 90-second cycle. At 90 seconds per part, 200 parts take 18,000 seconds, which is 5.0 hours of cutting. Adding the 0.75-hour setup gives 5.75 hours for the run, so setup is about 13 percent of the total. It is meaningful but not dominant at this quantity.",
          "If the quantity were 20 instead, the cutting time would be 1,800 seconds, or 0.5 hours, and the total would be 1.25 hours. Setup would then be 60 percent of the run. That is the arithmetic behind the amortisation question: the same setup is 13 percent of one run and 60 percent of another, which is why quantity changes the economics more than rate does.",
          "Suppose the run needs periodic checks every 25 parts, which is eight checks. If each check takes 3 minutes, that is 24 minutes, or 0.4 hours, added to the plan. The plan now records 6.15 hours and eight checkpoints, each with a named feature and instrument, and each with a defined failure trigger.",
          "None of these numbers describes a real process or a real machine. They exist so that the relationship between setup, cycle time and inspection frequency can be worked through by hand rather than asserted, and so that the effect of changing the quantity is visible.",
        ],
      },
      {
        heading: "Where production runs lose money",
        body: "The failures below are the ones a run plan can prevent. They are also why the plan asks for a named restart authority and a written sampling rule before the first part is cut.",
        items: [
          "A first article signed off on a partial set of dimensions",
          "A sampling rule applied to a process that was never shown to be stable",
          "A tolerance the measurement system cannot resolve, so conformance cannot be demonstrated",
          "A setup amortised across a follow-on order that never arrives",
          "A failed check with no defined trigger, so the run continues by default",
          "A material substitution at the counter without a drawing or plan revision",
          "A drift discovered at the end of the run rather than at a checkpoint",
        ],
        paragraphs: [
          "Most of these are not machining problems. They are planning and ownership problems, and they are cheap to fix on paper before the first part is cut and expensive to fix once the parts exist and the customer is waiting.",
          "The recurring pattern is a decision left to whoever is present. Naming the decision and its owner is the cheapest control a small manufacturer has, and it costs nothing but a line in the plan.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This is an audience page. It describes a situation and what the site offers that situation; it does not describe a released product or a measured capability.",
        paragraphs: [
          "It does not establish that ZylForge Engineering is available, that it measures process capability, plans inspection or verifies a setup, or that it will be released on any date. Engineering is in development.",
          "It does not establish any capability figure, accuracy, tolerance or yield for any process, ours or yours. Capability is a property of a specific process measured under specific conditions, and no such measurement is presented anywhere on this page.",
          "It does not establish a price, a lead time or a service level. Those are agreed in writing for a specific job after a scope review, and nothing here is a standing offer or a commitment to any quantity or date.",
          "It does not establish that any manufacturer has achieved a result using ZylForge. The worked run is labelled illustrative and is not a delivered outcome, and no customer, quantity or delivery is named or implied.",
        ],
        links: [
          ["Request a production documentation review", "/contact/"],
          [
            "Request a bill of materials or cut list",
            "/services/bom-cut-list/",
          ],
          [
            "See the fabrication planning service",
            "/services/fabrication-planning/",
          ],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/solutions/software-teams/",
    title: "A change you can evidence, not just a green run.",
    eyebrow: "Solutions · Software engineering teams",
    description:
      "For teams changing a codebase they did not write: understanding an existing system, planning a change, retaining verification evidence, and the planned ZylCode direction stated as a plan rather than a released product.",
    status: "PLANNED",
    action: "/contact/",
    sections: [
      {
        heading: "The software team this page addresses",
        body: "You are changing a system that already runs. The code was written by people who have moved on, the tests cover part of it, and you need to make a change without breaking something you cannot see.",
        paragraphs: [
          "This is not a page for a greenfield project where the design is still fluid. It is for the team that inherits a repository, plans a change, makes it, and then has to explain to a reviewer, an auditor or a future colleague what was verified and what was not.",
          "The recognisable situations are specific. A dependency upgrade touches more than expected. A bug fix in one module changes behaviour in another. A reviewer asks how you know the change is safe, and the honest answer is that the test suite passed, which is not the same as knowing.",
          "The page describes the ZylCode direction, what ZylForge can and cannot offer a software team today, and where change control fails. ZylCode is planned, not available, and nothing here claims autonomous correctness or that any tool can be trusted to change software without a person deciding.",
        ],
      },
      {
        heading: "Understanding a codebase you did not write",
        body: "Understanding an existing codebase is a reconstruction problem: the design decisions are gone, and what remains is the code, the commit history and whatever documentation survived the people who wrote it.",
        paragraphs: [
          "The first useful questions are structural, not stylistic. Where does execution enter? Which modules hold state? What are the boundaries between components, and are they enforced or merely conventional? Which parts are load-bearing and which are vestigial? Answering these from the code alone is slow, and the answers are often wrong in ways that only a run reveals.",
          "Provenance matters here. When a tool or a person tells you what a function does, you need to know whether that came from reading the code, from running it, or from a comment that is out of date. Those are three different levels of confidence, and treating them as one is how a confident summary becomes a wrong change.",
          "The practical discipline is to write down what you actually verified and by what method, separately from what you inferred. That separation is the whole of what evidence means in this context, and it is what a change plan should carry so that the next person can tell the difference.",
          "A useful habit is to treat every claim about the system as having a source. The source might be a line of code you read, a run you observed, a test that exercises the path, or a colleague's memory. Recording the source next to the claim is what separates a summary that can be trusted from one that merely reads well, and it is among the cheapest parts of the work to do.",
        ],
      },
      {
        heading: "Planning a change before writing it",
        body: "A change plan states what will change, what must not change, how the change will be exercised, and how a failure will be detected. It is short, and it is written before the edit rather than reconstructed after it.",
        paragraphs: [
          "The critical part is the second clause. Most change plans describe the intended effect and leave the invariant implicit. If the plan does not say which behaviour must be preserved, then a test that breaks cannot be judged: it might be a real regression or an intentional change, and the team decides after the fact, which is the wrong time to be deciding.",
          "The plan should also name the smallest observable behaviour that proves the change worked. Not the tests pass, but a specific input producing a specific output through the real path. That gives the change a check that does not depend on the existing suite being complete or trustworthy.",
          "A plan that cannot state its own failure condition is not a plan; it is a description of an edit. Writing the failure condition first is a cheap way to discover that the change is larger than it looked, before any code has been written.",
        ],
      },
      {
        heading: "Verification evidence and why a green run is not proof",
        body: "A passing test suite proves that the assertions in the suite held under the conditions the suite created. It does not prove the change is correct, and the gap between those two statements is where regressions hide.",
        paragraphs: [
          "Coverage tells you which lines were executed, not which behaviours were checked. A test that calls a function and asserts nothing still executes the line. A test that asserts the wrong invariant passes while the bug ships. Neither case is caught by a coverage number, however high it looks.",
          "Real evidence is a record: what was run, against which revision, under what conditions, with what result, and what was not covered. A green run with no record of its scope is a weaker artifact than a partial run with a clear statement of what it did and did not exercise.",
          "This is why the honest answer to how do you know it is safe is usually a scope statement rather than a yes. Saying what was verified, and what was left unverified, is more useful to a reviewer than a claim of safety that no one else can reproduce.",
          "The practical consequence is that the record should be produced while the work is happening rather than assembled for a review. A note of which revision was tested, which environment it ran in and which paths were not exercised takes a minute at the time and an hour to reconstruct later, and the reconstruction is always less reliable than the note.",
        ],
      },
      {
        heading: "The ZylCode direction, stated as a plan",
        body: "ZylCode is a planned product direction. It is not available today, and this section describes an intention rather than a shipped capability, with no date attached to it.",
        paragraphs: [
          "The direction is a workflow that takes a project through understanding, planning, building, running, inspecting, repairing, verifying and retaining evidence, with a human checkpoint at each stage rather than a single automated pass. The intended value is not that it writes code for you; it is that it keeps the record of what was understood, what was changed and what was verified.",
          "The design question that matters most is permission. A tool that can read a repository, run a process and write files has a wide blast radius, and the useful engineering work is in the boundaries: what it may read, what it may execute, what it may write, and how a mistake is rolled back without leaving the repository in an unclear state.",
          "Nothing here should be read as a claim that the product understands a codebase correctly, that it produces correct changes, or that it will be released on any date. Those are exactly the claims that would need version-specific evidence, and none of them is made anywhere on this site.",
        ],
      },
      {
        heading:
          "What ZylForge offers a software team today, and what it does not",
        body: "Today, ZylForge offers human-delivered documentation and review work, and a browser-local brief builder. It does not offer a released software tool for understanding or changing code.",
        paragraphs: [
          "Engineering documentation and planning services can be scoped as human-delivered work. That means a person reviews a repository, a plan or a specification and prepares a document. It begins with a written scope review and is agreed for a specific piece of work rather than offered as an ongoing subscription.",
          "The Job Pack builder runs entirely in your browser and submits nothing to a server. It is oriented toward fabrication briefs rather than software change plans, and it is mentioned here for completeness rather than as a software tool. It is not a code-review product under a different name.",
          "ZylCode is planned. It is not available, and this page does not offer a download, an access programme, a trial or a waitlist. The honest summary is that ZylForge cannot review your repository, build your project or verify your change today.",
          "What a software team can take from this page without contacting anyone is the discipline: write the invariant, name the smallest observable check, and record the scope of what was verified. That costs nothing, needs no tool, and applies to any toolchain the team already uses.",
        ],
      },
      {
        heading: "Inputs a repository review needs before it starts",
        body: "A review of a codebase or a change plan needs context before it can say anything useful. The list below is what turns a review into a check rather than a guess, and it is the same list a person would ask for before opening the repository.",
        items: [
          "The repository or the specific module under review, at a named revision",
          "The entry points and the parts of the system in scope",
          "The change that is proposed, and the behaviour that must not change",
          "How the system is built and run, including any service dependencies",
          "Which tests exist, what they cover and what they assume",
          "Any known flaky tests, so a failure can be interpreted correctly",
          "The environment the change is expected to run in",
          "The person accountable for the decision to ship",
        ],
        paragraphs: [
          "The most valuable input is the invariant. If the team cannot state what must not change, the review cannot distinguish a regression from an intended change, and no amount of testing will fix that gap because the test cannot know what to protect.",
          "The second most valuable is honesty about test reliability. A suite with known flaky tests produces failures that carry no information, and a reviewer who does not know which tests are unreliable will misread the result and either dismiss a real failure or chase a false one.",
        ],
      },
      {
        heading: "An illustrative change plan for a small service",
        body: "The example below is illustrative. It is not a customer project, not a delivered change and not a measured outcome. It exists to show the shape of a change plan, and its details are chosen to be checkable rather than to describe a real system.",
        paragraphs: [
          "A small service exposes an HTTP endpoint that returns a list of records. A proposed change adds a filter parameter. The invariant is that a request without the parameter returns exactly the records it returned before, in the same order. That invariant is the thing the plan protects, and it is written down before the edit begins.",
          "The smallest observable check is a request without the parameter against the unchanged revision, recording the response, then the same request against the changed revision. If the two responses differ, the change has broken the invariant regardless of what the suite says. This check does not depend on the suite being complete.",
          "The plan also names what is not covered: the behaviour under concurrent writes, the behaviour with a malformed parameter, and the performance of the filtered query at scale. Listing these turns an implicit gap into a recorded one, which is what a reviewer actually needs in order to trust the parts that were checked.",
          "None of this is a claim about any tool. It is a description of the evidence a change should carry, and it is the standard the ZylCode direction is aimed at supporting rather than replacing. The plan is written by people; a tool could help keep it, but it cannot decide what the invariant should be.",
        ],
      },
      {
        heading: "Where software change control fails",
        body: "The failures below are the ones a change plan and an evidence record are meant to catch. They are also why the plan asks for an invariant and a scope statement before anything else.",
        items: [
          "A change made without stating the behaviour that must be preserved",
          "A green test run treated as proof that nothing else changed",
          "A coverage number used as a proxy for correctness",
          "A dependency update that changes behaviour outside the tested paths",
          "A failure attributed to a flaky test without checking whether it was real",
          "An undocumented manual step in the build or deployment",
          "A verification record that names no revision, environment or scope",
        ],
        paragraphs: [
          "None of these is a coding failure. Each is a record-keeping failure, and each is cheap to prevent at the point of the change and expensive to reconstruct afterwards, usually under time pressure and usually by someone who was not there.",
          "The pattern is the same as elsewhere on this site: a decision made and not written down. The engineering value of a change plan is that it forces the unstated invariant into the open while it is still cheap to test, rather than after it has shipped.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This is an audience page. It describes a situation and a planned direction; it does not describe a released product, and it does not claim a capability on the site's behalf.",
        paragraphs: [
          "It does not establish that ZylCode is available, that it understands a codebase, that it produces correct changes, that it verifies anything, or that it will be released on any date. ZylCode is planned, and its status is PLANNED rather than PREVIEW or UNVERIFIED.",
          "It does not establish that ZylForge can review, build, test or deploy software today. The services described are human-delivered documentation and planning work, agreed after a scope review, and they do not include running your build or your tests.",
          "It does not establish any accuracy, coverage, performance or correctness figure for any tool. No benchmark or measured result is presented here, and the change plan is labelled illustrative so that it cannot be read as one.",
          "It does not establish that a change plan or an evidence record is sufficient for any particular review or audit standard. Those standards are set by the bodies that own them, and this page does not claim conformance to any of them.",
        ],
        links: [
          ["Discuss a documentation or review task", "/contact/"],
          ["Read the ZylCode direction", "/products/zylcode/"],
          [
            "Read the ZylCode workflow direction",
            "/products/zylcode/workflow/",
          ],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/solutions/universities/",
    title: "Teaching measurement, not tool operation.",
    eyebrow: "Solutions · Universities and teaching institutions",
    description:
      "For teaching staff and technicians: teaching measurement and estimation as first principles, the difference between a teaching aid and a validated tool, cohort administration, and what an institution pilot would require.",
    status: "PREVIEW",
    action: "/contact/",
    sections: [
      {
        heading: "The teaching staff this page addresses",
        body: "You teach engineering, design or a related technical subject, and you are responsible for what your students actually learn to do with their hands and their judgement rather than what they can operate.",
        paragraphs: [
          "This is not a page for a research group procuring simulation software for a specific project. It is for the lecturer, teaching fellow or technician who sets coursework, runs a lab, marks a report and has to decide what a cohort of students can be trusted to do unaided when they leave.",
          "The recognisable situations are concrete. Students can run a tool but cannot estimate whether the answer is reasonable. A marking scheme rewards a correct number over a defensible method. A cohort has to be taught a measurement discipline in a room with limited equipment and a fixed number of teaching hours.",
          "The page describes what Learn is today, how teaching measurement and estimation works, what an institution pilot would require, and what this page does not establish. Learn is an educational preview, not a validated engineering tool, and no institutional programme exists today.",
        ],
      },
      {
        heading: "Teaching measurement and estimation as first principles",
        body: "A student who can estimate before measuring catches their own mistakes. A student who can only measure cannot tell a wrong answer from a right one until someone else marks it, which is a skill that does not survive the course.",
        paragraphs: [
          "Estimation teaches the relationships between quantities: that a mass follows from a volume and a density, that a force follows from a mass and gravity, that a clearance follows from the difference of two dimensions. Once a student holds those relationships, a calculator error becomes visible because the result is the wrong size.",
          "Measurement teaches the limits of the instrument. Every measurement carries an uncertainty, and a student who writes 12.7 mm without asking whether the calliper resolves to 0.1 or 0.01 mm has not yet learned what a measurement is. Teaching the uncertainty alongside the number is what makes the skill transfer to unfamiliar equipment.",
          "The two belong together. Estimation without measurement produces confident guesses; measurement without estimation produces precise answers that no one can sanity-check. A good exercise asks for an estimate first, then a measurement, then a comparison of the two, and treats the comparison as the marked part.",
        ],
      },
      {
        heading:
          "Coursework and the difference between a teaching aid and a validated tool",
        body: "A teaching aid helps a student understand a concept. A validated tool is one whose output can be relied on for a real engineering decision. These are different categories, and confusing them is the central risk in educational software.",
        paragraphs: [
          "An educational model can be deliberately simplified. It might ignore friction, assume a rigid body, or use a linear relationship where the real behaviour is not linear. That is legitimate for teaching, because the simplification is the point of the lesson. It becomes a defect the moment someone treats the output as a design result.",
          "The boundary has to be stated where the student will see it, not in a footnote or an appendix. A lesson that teaches a simplified beam model should say, in the same place, that the model is simplified and is not suitable for a real design. A boundary the student has to hunt for is a boundary that will be missed.",
          "This is why Learn is described as an educational preview rather than a validated tool. The lessons are written to build understanding; they do not approve a part, a structure or a calculation for manufacture, and they are not presented as doing so, with no accuracy claim attached.",
        ],
      },
      {
        heading: "Cohort administration and what it demands",
        body: "Teaching a cohort is an administrative problem as well as a pedagogical one. Materials have to reach every student, progress has to be visible to the teacher, and the whole thing has to work on the devices students actually own.",
        paragraphs: [
          "The practical constraints are mundane and decisive. Not every student has the same phone or laptop. Not every classroom has reliable connectivity. Some students need text scaling or a screen reader. A lesson that assumes a specific device or a live connection will fail for part of the cohort, and the part it fails for is often the part with the least support.",
          "Assessment is the other half. If a lesson is to be marked, the marking scheme has to reward the method and not only the final number, and it has to be reproducible by a marker who was not in the room. That means the lesson has to state its own assumptions and the expected reasoning, not just the answer at the back.",
          "None of this requires a hosted platform or an account system. It requires materials that are self-contained, readable offline, and explicit about what they assume. Those are properties of the writing rather than of the infrastructure, which is why they can be delivered today without a released product behind them.",
          "A useful check before releasing material to a cohort is to read it on the smallest device and the oldest browser likely to be present, with the connection disabled. If the core concept still comes across, the material is robust. If it does not, the dependency is a design choice that can usually be removed rather than a requirement that has to be met.",
        ],
      },
      {
        heading: "What Learn is today: an educational preview",
        body: "Learn is an educational preview. Some foundational lessons are written and available; the platform around them is not a released product, and no hosted course, credential or cohort system is offered.",
        paragraphs: [
          "The available material is foundational: units and estimation, coordinates and clearance, and mass and weight. These are written as worked lessons with units, practice and checks, and they are designed to be usable without an account, a subscription or a live service.",
          "The Android and iOS directions are separate and are at different stages. Neither is offered here as a distributed application with a verified store listing, and no availability is claimed for either. Any device capture would have to come from a real build, and this page does not present one.",
          "An educational model in Learn does not approve a part for manufacture. It is not a validated engineering tool, it carries no certification, and it makes no claim of accuracy. Where a lesson simplifies a real behaviour, the simplification is stated in the lesson itself rather than left for the student to discover.",
          "The lessons are also written so that a teacher can read them and predict what a student will do with them, including where a student is likely to go wrong. That predictability is what makes the material usable in a class with a fixed number of hours, and it is a property of the writing rather than of any platform around it.",
        ],
      },
      {
        heading: "Institution pilots and the review they require",
        body: "An institution pilot would be a separate piece of work with its own review. It is not something this site can offer today, and no pilot, partnership or programme currently exists.",
        paragraphs: [
          "A pilot would need a defined teaching objective, a named cohort, a device and access plan, and a data-handling position agreed with the institution before anything began. It would also need an evaluation method that could show whether the objective was met, rather than assuming that using the material demonstrates its value.",
          "Data handling is the part that most often delays a pilot. Student data, assessment records and any account or progress tracking each carry obligations under the institution's own policies and applicable law. Those are not incidental details to be settled after the fact; they determine whether a pilot is feasible at all.",
          "Because of this, an institution enquiry is a conversation, not a sign-up. There is no pilot application form, no eligibility list and no commitment to run anything. The honest position is that no institutional programme has been established, and any future one would begin with a written scope review and a separate review of its own.",
        ],
      },
      {
        heading: "Accessibility, devices and data handling in a classroom",
        body: "Accessibility is a requirement of the material, not an add-on. In a teaching context it is also a question of whether every student in the cohort can use the lesson at all, which is a higher bar than passing an audit.",
        items: [
          "Text that scales without breaking the layout, for students who enlarge it",
          "Contrast that meets a stated standard rather than a designer's preference",
          "Keyboard operation for anything interactive, not pointer-only",
          "A layout that reflows at narrow widths and at high zoom",
          "No dependence on a live connection for material a student needs to study",
          "A stated device floor, so a student knows whether their equipment is sufficient",
          "An explicit data position: what, if anything, is collected and where it is kept",
        ],
        paragraphs: [
          "The device question is where educational software most often fails a cohort. A lesson that requires a recent phone or a continuous connection excludes students quietly, and the exclusion is invisible to the teacher until marks come in and the pattern is already set.",
          "The honest approach is to state the floor and to make the core material work below it. Where an interactive feature needs more, say so and provide the static equivalent, so that no student is locked out of the concept because of the equipment they happen to own.",
        ],
      },
      {
        heading: "An illustrative classroom exercise in estimation",
        body: "The example below is illustrative. It is not a deployed lesson, not a measured learning outcome and not a claim about any cohort. It exists to show the shape of an estimation exercise, and its numbers are chosen to be checkable by hand.",
        paragraphs: [
          "A class is given a mild steel plate measuring 200 mm by 100 mm by 6 mm. Steel density is taken as 7850 kilograms per cubic metre for the exercise. The volume is 0.2 m by 0.1 m by 0.006 m, which is 0.00012 cubic metres. The mass is therefore 0.00012 times 7850, which is 0.942 kilograms, or about 0.94 kg.",
          "Students estimate first, then compute, then check the magnitude. A common error is a units slip, using millimetres as metres or grams as kilograms, which produces a mass wrong by a factor of a thousand. The estimate catches it, because a plate that size cannot plausibly weigh under a gram or nearly a tonne.",
          "The exercise then asks what the measurement uncertainty would be if the thickness were measured as 6 mm with a device resolving to 0.1 mm. The thickness uncertainty dominates the mass uncertainty, because the length and width are known far more precisely. That comparison, not the final number, is the real lesson.",
          "Nothing here is a learning outcome or a claim about how any student performs. It is an exercise designed so that the arithmetic and the units check by hand, which is the property that makes it teachable and the property that a student can reproduce without the teacher present.",
        ],
      },
      {
        heading: "Where teaching materials quietly go wrong",
        body: "The failures below are the ones that make a lesson teach the wrong thing without anyone noticing. They are also why the material states its assumptions and its boundaries in the same place as the content.",
        items: [
          "A simplified model presented without saying it is simplified",
          "A worked example whose arithmetic does not quite check, eroding trust in the method",
          "An exercise that rewards a number over a defensible process",
          "A device or connection requirement that excludes part of the cohort",
          "An uncertainty stated in the answer but never used in the marking scheme",
          "A boundary written in a footnote that students never read",
          "A tool output treated as an authority rather than as an input to judgement",
        ],
        paragraphs: [
          "Each of these is a writing failure rather than a technology failure, and each is cheap to fix before a lesson is taught and expensive to fix after a cohort has already learned the wrong habit and carried it into a project.",
          "The common thread is a lesson that hides its assumptions. Making them visible is not a weakening of the teaching; it is the part of the teaching that transfers to real work, and it is the part that survives contact with a real part on a real machine.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This is an audience page. It describes a teaching situation and what Learn offers it; it does not describe a released platform or an institutional programme of any kind.",
        paragraphs: [
          "It does not establish that Learn is a released product, that it is available on any platform or store, or that it will be. Learn is an educational preview, and the Android and iOS directions are at different stages with no availability claimed for either.",
          "It does not establish any learning outcome, assessment result, cohort performance or accreditation. No such result is measured or claimed here, and the classroom exercise is labelled illustrative so that it cannot be read as one.",
          "It does not establish that an institution pilot exists, is available, or would be accepted. No pilot, partnership, programme or funding arrangement is offered, and any future one would require separate review and a written scope before anything began.",
          "It does not establish that Learn output is valid for a real engineering decision. An educational model does not approve a part for manufacture, and this page does not present it as a validated tool or attach any accuracy claim to it.",
        ],
        links: [
          ["Read the Learn educational preview", "/learn/"],
          ["See the educator material", "/learn/educators/"],
          ["See the institution information", "/learn/institutions/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/solutions/students/",
    title: "Learn to work it out, not look it up.",
    eyebrow: "Solutions · Students learning engineering",
    description:
      "For students who want to understand engineering rather than borrow an answer: first principles, worked examples, practice and self-checking, and the boundary that an educational model does not approve a part for manufacture.",
    status: "PREVIEW",
    action: "/contact/",
    sections: [
      {
        heading: "The student this page addresses",
        body: "You are learning engineering, or a subject that depends on it, and you want to be able to work something out rather than look it up. You may be on a course, on an apprenticeship, or teaching yourself without a class at all.",
        paragraphs: [
          "This is not a page for a student looking for a tool to do their assignment. It is for the student who wants to understand the relationship between quantities well enough to know when an answer is wrong, and who would rather build that understanding than borrow a result that passes one assessment and transfers to nothing.",
          "The situations are familiar. A problem set gives an answer that feels the wrong size and you cannot tell whether you made an error or the answer is fine. A practical session gives you a measurement and no sense of whether it is plausible. A revision guide lists formulas without saying what any of them mean.",
          "The page describes what Learn offers today, how worked examples and practice fit together, and the boundary that an educational model does not approve a part for manufacture. Learn is an educational preview, not a validated tool and not a qualification.",
        ],
      },
      {
        heading: "Why first principles outlast any tool",
        body: "Tools change, formulas are looked up, and software is replaced. The relationships between quantities do not change, and they are what let you judge whether any tool's output is plausible.",
        paragraphs: [
          "First principles are not a luxury for the academically inclined. They are the only defence against a plausible wrong answer. If you know that a mass is a volume times a density, you can tell that a plate 200 mm by 100 mm by 6 mm cannot weigh a gram or a tonne. That check works on any calculator, any spreadsheet and any software you will ever be handed.",
          "The relationships also compose. Once you hold volume, density, mass, force and pressure as connected quantities, a new problem is usually a rearrangement of things you already know rather than a new formula to memorise. That is why learning the structure pays off more than learning the list.",
          "The practical test is whether you can estimate before you compute. If you can, you catch your own errors. If you cannot, you are dependent on something else telling you when you are wrong, and that dependency does not survive graduation, an interview or the first week of a real job.",
          "There is a second reason the relationships matter: they tell you what a problem is actually asking. A question about whether a bracket will bend, whether a shaft will shear or whether a tank will hold a given mass is, underneath, a question about force, area or volume, and recognising which one is most of the work. The arithmetic is usually the easy part once the structure is clear.",
        ],
      },
      {
        heading: "Worked examples and how to read them",
        body: "A worked example is useful when it shows the reasoning, the units and the checks, and useless when it only shows the answer. The difference is whether you can reproduce it under pressure.",
        paragraphs: [
          "Read the setup before the arithmetic. What is given, what is asked, and what assumptions are being made? In a good example those are explicit, because the assumptions are usually where the real decision lies. In a poor one they are hidden, and the example teaches a procedure without teaching when it applies.",
          "Watch the units through the working. A well-written example carries units in the arithmetic so that a mistake shows up as a unit mismatch rather than a silent wrong number. If an example drops its units and reattaches them at the end, be suspicious; that is how conversion errors hide until an exam.",
          "Check the magnitude at the end. Does the answer make physical sense? Is it the right order of size? A worked example that never asks this question is teaching a procedure rather than a habit, and the habit is the part that transfers to problems the example did not cover.",
          "A final test of a worked example is whether you can change one of its inputs and predict what happens to the answer. If you can reason that doubling the thickness doubles the mass but leaves a stress unchanged, you have understood the relationship rather than memorised the number, and that is the point of working through it at all.",
        ],
      },
      {
        heading: "Practice, self-checking and the answer you did not expect",
        body: "Practice only works if you check, and checking only works if you are honest about what you expected before you looked at the answer. The order of those two steps is the whole method.",
        paragraphs: [
          "The useful routine is short. Estimate first and write the estimate down. Compute. Compare the two and account for the difference. If the difference is large, decide whether the estimate or the computation is wrong, and why. That last step is where the learning happens, and it is the step most students skip.",
          "A wrong answer you can explain is worth more than a right answer you cannot. If you got the right number by a route you cannot reconstruct, you have not learned the method and you will not reproduce it under pressure. Explaining the route is the check that matters most.",
          "Self-checking also means checking the units and the magnitude independently of the arithmetic. Two independent checks that agree give real confidence; one check repeated gives none. That is a discipline rather than a talent, and it is learnable by anyone willing to slow down for thirty seconds per problem.",
          "It also helps to keep a record of the problems you got wrong and why. Not the answers, but the failure: a units slip, a misread question, an assumption made without noticing. Most students make the same three or four mistakes repeatedly, and naming them is often enough to stop repeating them.",
        ],
      },
      {
        heading: "What Learn offers a student today",
        body: "Learn is an educational preview. Some foundational lessons are written and available now, and they are designed to be used without an account, a subscription or a live service.",
        paragraphs: [
          "The available material covers foundations: units and estimation, coordinates and clearance, and mass and weight. Each is written as a worked lesson with units, practice and checks, so that you can work through it and check yourself rather than read it passively and mistake familiarity for understanding.",
          "The Android and iOS directions are separate and are not offered here as distributed applications. No store listing, no availability and no download are claimed. Where a device application is planned, this page says so as a direction rather than describing it as something you can get today.",
          "There is no credential, certificate or hosted course attached to Learn, and none is claimed. What the lessons offer is understanding, which is not the same as a qualification and should not be presented as one to an employer or an admissions tutor.",
          "The lessons also assume no prior exposure and no equipment. Where a lesson refers to a measurement, it states what is being measured and to what resolution, so that a student without a workshop can still follow the reasoning and check the arithmetic. That is deliberate: understanding the structure of a calculation should not require access to a machine.",
        ],
      },
      {
        heading: "The boundary: an educational model does not approve a part",
        body: "This is the boundary that matters most. An educational model is built to teach, and a teaching model is allowed to simplify. A part that is to be made needs a validated calculation, not a teaching one.",
        paragraphs: [
          "A lesson might treat a beam as perfectly rigid, ignore friction, or assume a material behaves linearly. Each simplification is a deliberate teaching choice, made to keep the concept visible. If you carry the result into a real design, you are relying on an assumption the lesson did not intend you to rely on.",
          "The rule is simple: use Learn to build understanding, and use it to check your reasoning. Do not use it to approve a part, a structure or a load. Nothing in Learn is a validated engineering tool, and no output from it should be treated as a design result or as evidence for one.",
          "This is not a disclaimer bolted on at the end. It is the reason the lessons are written to show their assumptions: a student who can see the simplification is a student who will not mistake the model for the reality, and that habit is itself the lesson.",
        ],
      },
      {
        heading: "A study path through the Foundations track",
        body: "The Foundations material is best worked in order, because each lesson uses the vocabulary of the one before it. The path below is a suggestion, not a requirement, and it is a reading order rather than a course.",
        items: [
          "Start with units and estimation, so that quantities and their sizes are familiar",
          "Move to mass and weight, so that the difference between a mass and a force is clear",
          "Continue to coordinates and clearance, so that positions and edge distances can be reasoned about",
          "Practise each lesson by estimating before computing, and write the estimate down",
          "Re-work any example whose arithmetic you cannot reconstruct without looking",
          "Check the units and the magnitude independently at the end of every problem",
        ],
        paragraphs: [
          "The order is chosen so that later lessons do not depend on vocabulary you have not met. If you already know units and estimation, start where your knowledge stops and work forward from there rather than repeating material you have mastered.",
          "There is no progress tracking, no completion record and no certificate attached to this path. It is a reading order, and its only value is that it avoids the confusion of starting in the middle and concluding that the subject is harder than it is.",
        ],
      },
      {
        heading: "An illustrative estimate for a steel plate",
        body: "The example below is illustrative. It is not a coursework answer, not a marked result and not a claim about any course. It exists to show the estimate-first habit, and its numbers are chosen to be checkable by hand.",
        paragraphs: [
          "You are given a mild steel plate 300 mm by 150 mm by 8 mm, with density taken as 7850 kilograms per cubic metre. Estimate first: the plate is a little bigger than a sheet of paper and about as thick as a pencil, so it should weigh a few kilograms, not grams and not tens of kilograms.",
          "Compute: the volume is 0.3 m by 0.15 m by 0.008 m, which is 0.00036 cubic metres. Multiply by 7850 to get 2.826 kilograms, or about 2.83 kg. The estimate and the computation agree in magnitude, which is the check that matters and the check that a careless units slip would fail.",
          "Now vary the thickness. At 8 mm the mass is about 2.83 kg; at 10 mm, using the same method, the volume becomes 0.00045 cubic metres and the mass becomes about 3.53 kg. The thickness is the dimension you know least precisely, and it moves the answer most, which is a useful thing to notice and to generalise.",
          "The exercise teaches two things: that a volume-times-density estimate is quick and catches gross errors, and that the least certain input usually dominates the result. Neither depends on any tool, and both transfer to any problem with a similar shape, from a shaft to a tank.",
        ],
      },
      {
        heading: "Where self-study stalls",
        body: "The failures below are the ones that stop a student progressing without anyone noticing. They are also why the lessons insist on estimates, units and checks before anything else.",
        items: [
          "Looking up the answer before attempting the problem",
          "Repeating an example until it feels familiar without being able to reconstruct it",
          "Dropping units during the arithmetic and reattaching them at the end",
          "Trusting a result whose magnitude was never checked",
          "Treating a teaching simplification as a real design assumption",
          "Practising only problems whose answers are given, never ones that must be judged",
          "Confusing familiarity with understanding",
        ],
        paragraphs: [
          "Most of these are habits rather than knowledge gaps, and habits are changeable. The fix is usually a small routine applied consistently: estimate, compute, compare, explain the difference between the two.",
          "The recurring pattern is a student who can follow a method but cannot start one from a blank page. That gap closes with practice at setting problems up, not with more worked examples to read, and it closes faster than most students expect.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This is an audience page. It describes a learning situation and what Learn offers it; it does not describe a released product, a course or a qualification.",
        paragraphs: [
          "It does not establish that Learn is a released product, that it is available on any platform, or that it will be. Learn is an educational preview, and no store listing, download or access programme is claimed anywhere on this site.",
          "It does not establish any learning outcome, grade, competence or accreditation. Nothing here is a qualification, no result is measured or claimed, and the estimate is labelled illustrative so that it cannot be read as a design result.",
          "It does not establish that Learn output is valid for a real engineering decision. An educational model does not approve a part for manufacture, and no accuracy claim is attached to any lesson or any tool.",
          "It does not establish that the study path is complete or sufficient for any course or examination. It is a reading order for the material currently available, and it makes no claim about what any syllabus, employer or admissions process requires.",
        ],
        links: [
          ["Start with the Learn educational preview", "/learn/"],
          [
            "Work the units and estimation lesson",
            "/learn/foundations/units-and-estimation/",
          ],
          [
            "Work the mass and weight lesson",
            "/learn/foundations/mass-and-weight/",
          ],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/solutions/government-programmes/",
    title: "What a supplier can honestly commit to.",
    eyebrow: "Solutions · Public-sector programmes",
    description:
      "For programme managers and procurement staff scoping publicly funded work: procurement reality, documentation and audit trails, accessibility and data-handling obligations, and the honest statement that no public-sector programme, framework or certification exists.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "The programme context this page addresses",
        body: "You are scoping or running a publicly funded programme and you need to understand what a supplier can actually commit to, in writing, before anything is procured or promised.",
        paragraphs: [
          "This is not a page for a department buying a finished product. It is for the people who write the requirement, assess the response and account for the spend afterwards: programme managers, technical advisers, procurement officers and the staff who have to evidence that the money achieved something.",
          "The recognisable situations are specific. A requirement is written around a capability that does not exist. A supplier's confident proposal cannot be reconciled with any verifiable deliverable. An audit asks what was delivered and the answer is a description of an intention rather than a record of an artifact.",
          "The page states the honest position on what exists, what public procurement asks of a supplier, what documentation an engagement would need, and what obligations around accessibility and data handling apply. It is an audience page, and it makes no claim about any programme, framework or certification.",
        ],
      },
      {
        heading: "Public procurement and what it asks of a supplier",
        body: "Public procurement is a documented decision-making process, and its central demand is that every claim in a bid can be substantiated. That demand is a good fit for a supplier whose public position is that most of its product is not built yet.",
        paragraphs: [
          "A procurement typically asks for evidence of capability, not a description of intent. It wants to know what has been delivered, to whom, under what terms, and with what result. A supplier that cannot show a released product cannot answer that question with a product reference, and the honest response is to say so rather than to substitute language for evidence.",
          "This creates a genuine tension for early-stage work. The truthful position, that a product is in development and a service is human-delivered, is weaker in a scored evaluation than an overstated one, and the temptation is to soften it. Softening it is how a programme ends up with a supplier who cannot deliver the requirement that was scored.",
          "The useful discipline for a buyer is to separate what is actually being procured. If the need is documentation or planning work, a human-delivered service can be scoped and evidenced. If the need is a software capability, the requirement should say what evidence would demonstrate it, and a bid that offers no evidence should be treated as an unmet requirement rather than as a promising one.",
        ],
      },
      {
        heading: "Documentation and audit trails",
        body: "An audit asks a simple question: what was done, by whom, when, against what requirement, and with what result. Answering it requires records created at the time, not reconstructed afterwards under pressure.",
        paragraphs: [
          "The records that matter are unglamorous. A written scope that names the deliverable. A revision identifier on each document. A record of what was reviewed and by whom. A note of what was out of scope. An acceptance decision with a name and a date. None of these is difficult to produce, and all of them are difficult to reconstruct once the people involved have moved on.",
          "The common failure is a record that describes activity rather than output. A log of meetings is not evidence that a deliverable was produced. An audit wants the artifact and the decision, and it wants to be able to trace both back to the requirement they were meant to satisfy.",
          "For a supplier, the practical implication is that the record has to be created as the work proceeds. A scope review that ends without a written scope is not a documented engagement, whatever was discussed in the room and whatever was agreed informally.",
          "A useful test of a record is whether someone who was not involved could follow it. If a reviewer can read the scope, find the deliverable, see what was checked and identify who accepted it without asking a question, the record works. If it needs a conversation to interpret, it is not yet a record; it is a note for the people who were there.",
        ],
      },
      {
        heading: "Accessibility and data-handling obligations",
        body: "Public-sector work carries obligations that private work often does not, and they apply both to the deliverable and to any system that sits around it.",
        paragraphs: [
          "Accessibility is usually a legal requirement rather than a preference. For a document, that means a structure that assistive technology can navigate: real headings, meaningful text alternatives, tables that are tables rather than images, and a reading order that makes sense when the styling is removed. A deliverable that is only a scan or a picture of a table fails before anyone has read it.",
          "Data handling is the other obligation. Any personal data, any account or progress record, and any third-party service that processes data on the programme's behalf raises questions about lawful basis, retention, location and deletion. These are not details to be settled after a pilot; they determine whether a pilot is permissible in the first place.",
          "The honest position for any early-stage supplier is that these obligations are reasons to scope carefully, not obstacles to be waved through. A programme that begins with an unclear data position is a programme that will have to stop and resolve it later, usually at the least convenient moment and at the greatest cost.",
          "For a document deliverable, the accessibility work is mostly structural and is cheap if done first and expensive if retrofitted. Using real headings, describing tables in text and providing alternatives for any figure costs little at the point of writing. Converting a finished document that was laid out visually is a different and much larger task.",
        ],
      },
      {
        heading: "What ZylForge can and cannot offer a programme today",
        body: "The position is narrow and it is stated plainly. Services are human-delivered work that begins with a written scope review. The products are at different stages, and none is a released capability.",
        paragraphs: [
          "The human-delivered services are the part that can be scoped for a programme today. Fabrication documentation, bills of materials, cut lists, planning work and engineering documentation are prepared by people from agreed inputs. They begin with a written scope review, and the deliverable is a document a person produced and can be asked about.",
          "ZylForge Engineering is in development. ZylCode is planned. Learn is an educational preview. None of the three is offered here as a released capability, and no date, availability or access programme is claimed for any of them. A programme requirement that depends on one of them cannot be met by this supplier today.",
          "The Job Pack builder runs entirely in a browser and submits nothing to a server. It produces a brief you control, with no price, no acceptance reference and no delivery clock. It is a drafting aid for a visitor, not a procurement instrument, and it creates no obligation on either side.",
          "There is no public-sector programme, framework, certification or accreditation associated with ZylForge. None exists, and none should be inferred from anything on this site. Any statement to the contrary would be false, and this page states the absence explicitly so that silence cannot be read as an implication.",
        ],
      },
      {
        heading: "The honest position on frameworks and certification",
        body: "This section exists because the absence of a thing is as important as its presence, and because silence on the point could be read as an implication that the thing exists.",
        paragraphs: [
          "ZylForge holds no public-sector framework place, no certification and no accreditation. It is not listed on any approved-supplier register by virtue of anything on this site. No audit, no assessment and no conformity mark has been obtained, and none is claimed anywhere here.",
          "The products carry no certification either. Engineering, ZylCode and Learn have no security certification, no accessibility conformance statement and no independent evaluation, because none of them is a released product with a defined version to evaluate. A claim of conformance would require a defined version, a defined scope and evidence, and none of those three exists.",
          "If a programme requires a certified product, this supplier does not have one, and the correct outcome is that the requirement is unmet. Stating that plainly is more useful to a buyer than a hopeful response, because it lets the requirement be re-scoped or placed elsewhere without a failed delivery later.",
        ],
      },
      {
        heading: "Inputs a programme conversation needs before it starts",
        body: "A useful first conversation about programme work needs a few things from the programme side. Without them, the discussion stays at the level of generalities and cannot become a scope.",
        items: [
          "The need stated as an outcome, not as a product name",
          "The deliverable the programme expects to receive and formally accept",
          "The timescale the programme is working to, and what that timescale depends on",
          "Any procurement route, framework or process the work must follow",
          "Any accessibility, data-handling or retention obligation that applies",
          "The named person who will accept the deliverable",
          "What evidence the programme will require at the end",
          "Any constraint on where data may be stored or processed",
        ],
        paragraphs: [
          "The last three are the ones most often left until later, and they are the ones most likely to change what is feasible. Evidence, acceptance and data location are not administrative wrap-up; they shape the scope from the very first conversation.",
          "If the need genuinely requires a released software product, that should be established in the first conversation rather than discovered at the end of a procurement. It is the single fact most likely to decide whether an engagement is possible at all.",
        ],
      },
      {
        heading: "An illustrative programme scoping question",
        body: "The example below is illustrative. It is not a real programme, not a procurement and not a delivered outcome. It exists to show how a requirement can be tested for feasibility before it is written, and its figures are chosen to be checkable rather than to describe a real case.",
        paragraphs: [
          "A programme states a need for engineering documentation covering 60 parts, to be delivered within a fixed window, with a requirement that each document carries a revision identifier and an assumption register. The question to test is not whether a supplier is willing, but whether the work is specified well enough to scope at all.",
          "Sixty documents is a count, which is checkable. A document with a revision identifier and an assumption register is a defined artifact, which is checkable. A fixed window is only meaningful once the start date and the availability of inputs are fixed, because a deliverable cannot be produced before its inputs exist. If the 60 drawings arrive over eight weeks, the window has to accommodate that arrival rate, not the reverse.",
          "The feasibility test is therefore arithmetic on inputs rather than a statement of capability: if the inputs arrive at a rate the review can absorb, the work can proceed; if they do not, the window is not achievable regardless of who supplies it. Testing this before writing the requirement is far cheaper than testing it during delivery.",
          "None of this describes a real programme or a committed service. It is a worked illustration of how to separate a specified need from an aspiration, which is the useful thing a supplier can offer a programme at the scoping stage, before the requirement is frozen.",
        ],
      },
      {
        heading: "Where public-sector engagements stall",
        body: "The failures below are the ones a scoping conversation is meant to surface. They are also why the inputs list asks for evidence, acceptance and data location before anything else is discussed.",
        items: [
          "A requirement written around a capability that no supplier currently offers",
          "A bid scored on language rather than on substantiated evidence",
          "A deliverable defined by activity rather than by artifact",
          "A data position agreed after a pilot rather than before it",
          "An accessibility obligation discovered when a document is published",
          "An acceptance decision with no named owner, so nothing is formally accepted",
          "An audit that cannot reconstruct what was delivered because the records were made afterwards",
        ],
        paragraphs: [
          "Most of these are specification failures rather than supplier failures, and they are cheapest to fix before the requirement is issued. A supplier who says so honestly at that stage is more useful than one who promises to manage the risk after the award.",
          "The recurring pattern is a need that was real and a requirement that did not capture it. Writing the outcome, the artifact and the evidence into the requirement is what makes an engagement testable, and it is the part of procurement that most determines whether the delivery will be judged a success.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This is an audience page. It describes a public-sector situation and what the site honestly offers it; it does not describe a programme, a framework or a certification of any kind.",
        paragraphs: [
          "It does not establish that any public-sector programme, framework, framework place, certification or accreditation exists, or is being sought. None exists, and nothing on this site should be read as implying one.",
          "It does not establish that ZylForge Engineering, ZylCode or Learn is available, certified, assessed or scheduled. Engineering is in development, ZylCode is planned and Learn is an educational preview.",
          "It does not establish a price, a rate, a lead time, a service level or a commitment of any kind to any programme. Any work would be agreed in writing for a specific scope after a review, and nothing here is a standing offer.",
          "It does not establish that any programme, department or public body has engaged ZylForge or achieved a result with it. No partner, funder, participant or outcome is named or implied, and the scoping example is labelled illustrative so that it cannot be read as one.",
        ],
        links: [
          ["Discuss a scoped programme task", "/contact/"],
          ["Read about the AERI initiative", "/aeri/"],
          ["See the services and scope review", "/services/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
];

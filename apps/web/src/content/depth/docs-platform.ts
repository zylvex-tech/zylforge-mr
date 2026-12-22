/**
 * Depth sections for the platform-family documentation articles.
 *
 * These are the orientation and evidence routes: the pages on which the site
 * explains its own position. They render after the article's `concepts` and
 * before its `Before you rely on this` list, so nothing here repeats a concept
 * or a limitation. The four evidence articles sit close together, and each is
 * written to a distinct angle: the frame, the vocabulary, the record and the
 * negative position. Nothing on these pages asserts that a product performs an
 * operation, and nothing describes a build, a release or a figure.
 */
import type { PageSection } from "../types";

export const platformDocs: Record<string, PageSection[]> = {
  "/docs/start/what-is-zylforge/": [
    {
      heading: "A direction rather than a product",
      body: "ZylForge is a direction of work rather than a product a visitor can obtain, and the documentation is written to keep that distinction visible throughout.",
      paragraphs: [
        "A product is a thing with a version, a platform and a behaviour that can be observed on a specific build. A direction is a body of intended work: a set of problems a team has decided to take on, and a set of principles it intends to apply while taking them on. The two are described in different tenses and supported by different kinds of evidence.",
        "This website is therefore an orientation to the direction rather than a storefront for a product. It explains what the work is trying to answer, how the family of topics fits together, and which parts of the story can be supported by a published record and which parts cannot yet be supported by anything at all.",
        "A reader who arrives expecting a download will not find one here, and the site says so plainly rather than burying the fact in a footnote. A reader who wants to understand the problems being worked on, and the standard of evidence the work is held to, will find that the documentation is written for exactly that purpose.",
      ],
      items: [
        "A body of intended work",
        "Described in different tenses from a product",
        "Supported by different kinds of evidence",
      ],
    },
    {
      heading: "What the documentation can describe",
      body: "The documentation can describe a domain, a method and a standard of evidence, and none of those three things depends on a release.",
      paragraphs: [
        "A domain exists whether or not any particular software addresses it. Geometric modelling, structural analysis and manufacturing preparation are bodies of practice with their own hard questions, and those questions can be described accurately today because they are properties of the work rather than properties of a build.",
        "A method can be described for the same reason. How to record a result so that someone else can reproduce it, how to separate a design tolerance from a numerical artefact, how to review a shape before trusting it: these are procedures a reader can apply with whatever tools they already have in front of them.",
        "A standard of evidence can be described before it has been met. Saying what would have to be true of a result before it could be published is a statement about the standard, not about any result. That is why the evidence pages can be written fully while the capability pages must remain so cautious.",
      ],
      items: [
        "A domain with its own hard questions",
        "A method a reader can apply today",
        "A standard stated before it is met",
      ],
    },
    {
      heading: "What the documentation cannot describe",
      body: "The documentation cannot describe how any product behaves, because no build has been approved for publication, and inventing that description is the failure it exists to prevent.",
      paragraphs: [
        "A statement about behaviour is a statement about a particular build running in a particular environment. It cannot be made in advance of that build existing and being observed. Any sentence that describes an operation, a result or a workflow as though it had been seen would be a fabrication dressed as documentation.",
        "The site therefore withholds a large class of sentences that visitors often expect to find. There is no list of supported operating systems, no installation procedure, no interface tour, no feature comparison and no performance figure, because each of those is a claim about behaviour and none has a published basis.",
        "This restraint is not a temporary gap that better writing could close. It is the correct output of the rule. Where a description would require a build, the documentation either describes the domain instead or states plainly that the description is not yet available to anyone.",
      ],
      items: [
        "No statement about product behaviour",
        "No platform, install or interface description",
        "Restraint as the correct output, not a gap",
      ],
    },
    {
      heading: "Reading a status label",
      body: "Every article carries a status, and the status is a statement about publication position rather than about how much work exists.",
      paragraphs: [
        "A status label answers one question: how much may be asserted in public about this subject. It does not answer how much source code exists, how much effort has been spent, or how close the work is to a milestone. Those are internal questions, and the label deliberately says nothing at all about them.",
        "The most common label on this site is the most conservative one. It means the positive assertion is withheld, not that the subject is empty. A reader who reads a conservative label as a statement of absence will misunderstand it in the opposite direction from the one the label is guarding against.",
        "Reading a label well means reading it together with the article it belongs to. The label sets the outer limit of what the page may claim; the article explains the topic within that limit. Neither the label alone nor the prose alone tells a reader the whole story.",
      ],
      items: [
        "A statement about publication position",
        "Not a measure of effort or progress",
        "The conservative label withholds, it does not deny",
      ],
    },
    {
      heading: "One company and several directions",
      body: "ZylForge sits inside a larger company with several directions of work, and the boundaries between them are part of what a visitor needs to understand.",
      paragraphs: [
        "Zylvex Technologies Limited is the company. ZylForge is its engineering direction; ZylCode is a separate software-engineering direction; Learn covers education; and AERI is an initiative direction. Each is a distinct body of intended work rather than a product line with a release schedule attached to it.",
        "The directions differ in what can be said about them. One may be described at a stage another cannot reach, because the underlying material differs. That is why the status of an article depends on its own subject rather than on a single company-wide position that would flatten the real differences between them.",
        "Keeping the directions separate prevents a reader from attributing the maturity of one to another. A service that can be described in the present tense does not make the software directions available, and an educational preview does not imply that an engineering product is close to any kind of release.",
      ],
      items: [
        "One company, several directions",
        "Each direction described on its own material",
        "No maturity transfers between directions",
      ],
    },
    {
      heading: "The fabrication service as the present-tense offer",
      body: "The fabrication service is the one part of the site that can be described in the present tense, because it is work done by people rather than software delivered to a machine.",
      paragraphs: [
        "A service has a different evidence base from a product. It is scoped in writing, performed by a named person, and answered with a document a third party can read. None of those depends on a build being released, so the description can be accurate today without reaching beyond what the offer actually is.",
        "This does not exempt the service from discipline. The scope, the inputs and the deliverables still have to be stated precisely enough that a reader can tell what they would receive. A service page that described its offer in slogans would fail the same standard that the product pages are held to.",
        "The distinction matters for orientation. A visitor looking for something they can act on today should look at the service route. A visitor looking for software should understand that the software directions are described rather than offered, and the two are kept visibly apart in the navigation.",
      ],
      items: [
        "Work done by people, handed over as documents",
        "Described in the present tense",
        "Held to the same precision as any page",
      ],
    },
    {
      heading: "How the documentation is organised",
      body: "The documentation is organised by subject family, so that a reader can move from an orientation to a domain to the evidence that governs both.",
      paragraphs: [
        "The engineering family covers the topics of the work: geometry, sketching, assemblies, materials, analysis, preparation, drawings, bills of material, reports and the interchange of files. Each article describes a topic rather than an operation list, because an operation list cannot be published before a release has been approved.",
        "The ZylCode family covers a software-engineering direction with its own concerns: projects, agents, memory and evidence, providers and security. The Learn family covers education, including the content model and a tutoring direction. The developers family covers the interfaces a builder would use to reach the work programmatically.",
        "Across all of them sit the evidence pages, which explain how any of the other articles may be read. A reader who understands the evidence rules will find that the rest of the documentation makes a different kind of sense, because the restraint in each article becomes visible as a method rather than as vagueness.",
      ],
      items: [
        "Engineering topics and their handovers",
        "ZylCode, Learn and developer interfaces",
        "Evidence pages governing all of them",
      ],
    },
    {
      heading: "What a visitor can do today",
      body: "A visitor can read, and can ask for a written scope for service work, and those are the actions the site currently supports.",
      paragraphs: [
        "Reading is not a lesser action. The documentation describes problems, methods and standards in enough depth to be useful to someone thinking about their own work, and the evidence pages give that reader a way to judge any claim they meet elsewhere, on this site or on another one.",
        "The service route is the other action. A visitor with a real part or a real question can ask for a scoped job, and the answer is a written document rather than an account or a download. That route is deliberately the one place on the site where the present tense is used without reservation.",
        "Everything else is orientation. The site does not offer an account, a trial, a waitlist with a date, or a build to install, and it says so rather than leaving the visitor to discover the absence by searching for it. Stating the absence plainly is part of what orientation means here.",
      ],
      items: [
        "Read the documentation in depth",
        "Request a written scope for service work",
        "No account, trial or waitlist with a date",
      ],
    },
    {
      heading: "Why so much of the writing is conditional",
      body: "Much of the writing uses conditional and future forms, and that grammar is doing deliberate work rather than hedging around a subject.",
      paragraphs: [
        "A sentence that says what a guide would have to contain is a specification of a standard. A sentence that says what a product does is a claim about behaviour. The first is available now and the second is not, so the documentation leans on the first form wherever it can honestly do so.",
        "Readers sometimes read conditionals as evasion. In this documentation they mark a boundary: on one side are statements a reader can rely on today, and on the other are statements that require a released build and an approved record before they could honestly be made at all.",
        "Learning to notice the boundary is the point. A reader who can tell a specification from a claim will not mistake a description of what would be required for a report that it has been achieved, and that mistake is the one this site most wants to prevent.",
      ],
      items: [
        "Conditional form as a specification of a standard",
        "Present tense reserved for what exists",
        "The boundary is the point, not a hedge",
      ],
    },
    {
      heading: "How to tell a description from a promise",
      body: "A description states what a thing is or what a standard requires; a promise states what will happen by when, and this documentation contains the first and not the second.",
      paragraphs: [
        "A promise has a subject, a verb and a date, or at least an implied one, and it commits an organisation to an outcome. A description has no such commitment: it characterises a topic, a method or a requirement, and it remains true whether or not any work follows from it at any point.",
        "The site avoids promises in part because a delivery date is a claim about a future that has not been earned by anything present. Publishing a date would create an expectation the evidence does not support, and the documentation would then be measuring itself against a sentence rather than against a result.",
        "This means a reader will find fewer answers to the question of when. That question is legitimate, and the honest answer is that the documentation does not know, because the events that would make a date meaningful have not happened and cannot be scheduled into a claim.",
      ],
      items: [
        "A promise carries a commitment and usually a date",
        "A description carries neither",
        "The site states what is, not what will be",
      ],
    },
    {
      heading: "Where to begin reading",
      body: "A reader new to the site should begin with the orientation and the evidence pages, and only then move into a subject family.",
      paragraphs: [
        "Starting with a domain article is tempting and works less well than it appears. A reader who has not understood the status vocabulary may take a careful article for a promotional one, or read a described topic as a delivered feature, and the misunderstanding will colour everything they read afterwards.",
        "The evidence pages are short by comparison and they set the frame. Two of them are worth reading first: the one that explains the kinds of claim, and the one that explains the status vocabulary. Together they give a reader the tools to read every other page correctly, whichever family it belongs to.",
        "After that, the route depends on the question. A reader interested in how parts are modelled should follow the engineering topics; a reader interested in the software-engineering direction should follow ZylCode; a reader with a part to make should follow the service. There is no single correct order beyond the first two.",
      ],
      items: [
        "Begin with the evidence pages",
        "Then choose a subject family",
        "The order after that depends on the question",
      ],
    },
    {
      heading: "Naming, and what a name does not imply",
      body: "The names on this site describe directions and topics rather than released products, and a name is not by itself a claim.",
      paragraphs: [
        "A product name usually implies a thing that exists, can be obtained and has a version. The names used here are attached to directions and to topics, and a reader should not assume that a familiar-sounding name carries the same implications it would carry elsewhere in the software world.",
        "This is a source of genuine confusion and the documentation does not pretend otherwise. The honest position is that the names are labels for bodies of work, and the status vocabulary, not the name, is what tells a reader how far any particular claim has been established.",
        "Where a name could be mistaken for a released product, the article that carries it states the position plainly. That is why the limitation lists on these pages read as flatly as they do: they are there to remove an implication that a name might otherwise carry.",
      ],
      items: [
        "Names for directions and topics",
        "A name is not a claim",
        "The status label, not the name, informs the reader",
      ],
    },
    {
      heading: "Where to go next",
      body: "The routes below lead from this orientation into the evidence rules, the engineering topics and the service offer.",
      paragraphs: [
        "The evidence pages are the natural next read, because they explain the standard every other article is written to. The engineering index is the natural next read for a visitor whose interest is in the work itself, and the service route is the next read for a visitor who wants to act rather than to read.",
        "Reading the orientation and then the evidence rules takes little time and changes how the rest of the site reads. A visitor who has done that will be able to tell, on every page afterwards, which sentences are descriptions of a domain and which would require a release to be true.",
      ],
      links: [
        ["Evidence", "/docs/evidence/"],
        ["Engineering topics", "/docs/engineering/"],
        ["Fabrication job pack", "/services/fabrication-job-pack/"],
        ["Glossary", "/docs/glossary/"],
      ],
    },
  ],

  "/docs/evidence/": [
    {
      heading: "Evidence as a question about who can check",
      body: "Evidence is not a matter of confidence or sincerity; it is a matter of whether someone other than the author can check the claim.",
      paragraphs: [
        "A claim is supported by evidence when a second person, working from what has been published, can arrive at the same conclusion. That definition is deliberately impersonal. It does not ask how sure the author is, how much effort was spent, or how plausible the statement happens to sound.",
        "This standard is demanding and it is the right one, because the alternative is trust. A reader who cannot check a claim must either believe it or dismiss it, and neither response is a reasoned one. Evidence is what makes a third response possible, which is agreement after inspection.",
        "The rest of this page describes the kinds of claim a website about engineering can make, and the asymmetry that governs how they are treated. The aim is to give a reader a fixed frame they can apply to any page, on this site or elsewhere.",
      ],
      items: [
        "Checkable by someone other than the author",
        "Not a matter of confidence or effort",
        "Agreement after inspection",
      ],
    },
    {
      heading: "The four kinds of claim",
      body: "Four kinds of statement are commonly run together, and the whole evidence discipline rests on keeping them apart.",
      paragraphs: [
        "Source exists. A test passes. A runtime behaviour was observed on a specific build. A product is available to a user. Each is a different kind of fact, established by a different kind of record, and each is a precondition for the next rather than a restatement of it.",
        "The order matters. Source can exist without any test passing. A test can pass without any runtime behaviour having been observed by anyone. A behaviour can be observed without any product being available to the public. Moving down the list always requires something new, never merely more of the same.",
        "Most overstatement in engineering writing happens by sliding up this list without noticing. A repository is described as a capability, a test file is described as a passing test, a screenshot is described as a product. Each slide is small, and each one changes the kind of claim being made.",
      ],
      items: [
        "Source exists",
        "A test passes",
        "A behaviour was observed on a build",
        "A product is available",
        "Each rung requires new evidence",
      ],
    },
    {
      heading: "Why the rungs do not collapse",
      body: "The four kinds of claim stay separate because each one can be true while the next is false, and that gap is where misunderstanding lives.",
      paragraphs: [
        "A body of source code can compile and still do nothing useful. A suite of tests can pass and still not exercise the path a user would take. A behaviour can be observed once, on one machine, and not generalise. A product can be available and still fail at the task it advertises.",
        "Because each gap is real, a claim made at a higher rung than the evidence supports is not merely optimistic; it is a different statement from the one the evidence licenses. The remedy is not to soften the wording but to state the claim at the rung the evidence actually reaches.",
        "This is why the documentation refuses to upgrade a claim because code exists, because a test file exists, or because a page renders. Each of those is real, and each sits at a known rung. Naming the rung is more useful to a reader than inflating the claim could ever be.",
      ],
      items: [
        "Each rung can be true while the next is false",
        "A higher claim is a different statement",
        "No upgrade from code, file or render",
      ],
    },
    {
      heading: "The asymmetry between asserting and withholding",
      body: "Asserting a claim and withholding one are not symmetric acts, and the documentation is built to reflect the difference between them.",
      paragraphs: [
        "To assert is to create an obligation: the author must be able to produce the record on request. To withhold is to create no obligation at all. The two therefore carry different risks, and when the record is missing, only one of the two is a defensible position.",
        "A reader may find a page of withheld claims frustrating, and the frustration is reasonable. It is still better than the alternative, which is a page of assertions that cannot be checked. The documentation chooses the frustration that does not mislead over the satisfaction that does.",
        "The asymmetry also means that a withheld claim is not a denial. Saying that a behaviour has not been demonstrated is not saying that it does not exist. The two are different statements, and collapsing them in either direction produces a false picture of the position.",
      ],
      items: [
        "Assertion creates an obligation to produce the record",
        "Withholding creates none",
        "A withheld claim is not a denial",
      ],
    },
    {
      heading: "What a passing website build shows",
      body: "A website build that passes is evidence about the website, and it is evidence about nothing else at all.",
      paragraphs: [
        "When the site compiles and its pages render, that shows the site's own source is internally consistent enough to build. It is a real fact about this repository. It says nothing whatever about any engineering capability the site describes, because the two are different systems with different code.",
        "The confusion is easy to make because both are software and both produce something visible. A rendering page and a running product can look similarly finished from the outside. The difference is that the page's behaviour is the thing being claimed, while the product's behaviour is only being described.",
        "Keeping the two apart is why this documentation says so little about its own construction. The fact that the site builds is not offered as support for anything on it. A reader is entitled to treat every product-shaped claim as unsupported until a record exists.",
      ],
      items: [
        "A real fact about this repository",
        "Evidence about the website only",
        "Not support for any described capability",
      ],
    },
    {
      heading: "Why a template is not a deliverable",
      body: "A template shows the shape of a finished document; a deliverable is a document produced for a specific job.",
      paragraphs: [
        "A template is generic by design. It has fields, headings and perhaps example values, and its purpose is to show what a completed item would look like. A deliverable is particular: it is about one part, one question and one set of inputs, and it can be checked against those.",
        "The difference is not cosmetic. A reader who mistakes a template for a deliverable has seen the form of an answer without any of its content. The work of producing the answer, which means reading the inputs, making the judgement and recording the result, is exactly what the template leaves out.",
        "This matters because templates are easy to display and deliverables are not. A site can show a beautifully structured empty form at no cost. Showing a real deliverable requires a real job, and a real job produces material that belongs to whoever asked for it.",
      ],
      items: [
        "A template shows a shape, not a result",
        "A deliverable is particular to one job",
        "Displaying a form is not displaying work",
      ],
    },
    {
      heading: "Why a decorative render is not a capture",
      body: "A rendered image can be made to look like a screenshot of software without being one, and the documentation treats every visual accordingly.",
      paragraphs: [
        "An illustration is produced to communicate an idea. It can be composed, lit and framed for clarity, and none of that requires the thing it depicts to exist. A capture, by contrast, is a record of a specific program on a specific machine at a specific moment in time.",
        "The two can be indistinguishable to a viewer, which is precisely why the distinction is stated rather than left to inference. A reader who cannot tell them apart will read an illustration as proof that something runs, and the illustration was never evidence of that.",
        "The site's position is that a visual is evidence only when it can be tied to a build and an environment, and that a composed image is an illustration no matter how detailed it is. Where a visual could be mistaken for a capture, the caption says what it is.",
      ],
      items: [
        "An illustration communicates an idea",
        "A capture records a build and a moment",
        "The two can look identical",
        "A composed image is never a capture",
      ],
    },
    {
      heading: "Why a slogan is not a specification",
      body: "A slogan expresses an aspiration in a form that cannot be checked, while a specification states something a reader could test.",
      paragraphs: [
        "A specification names a subject, a condition and an outcome: under these inputs, this behaviour is expected, and here is how it would be checked. A slogan has none of those parts. It is designed to be remembered rather than examined, and its vagueness is a feature of how it was designed.",
        "This makes slogans unusually resistant to evidence. There is nothing in them to confirm or refute, so no record can support them and no record can contradict them. A claim that cannot be checked is not a weak claim; it is not a claim at all.",
        "The documentation therefore avoids the form. Where a sentence could be rewritten as something a reader might test, it is. Where it cannot, the sentence is usually describing a value or an intention rather than a capability, and it is written so that a reader can tell which.",
      ],
      items: [
        "A specification names subject, condition and outcome",
        "A slogan is built to be remembered",
        "A claim that cannot be checked is not a claim",
      ],
    },
    {
      heading: "Illustrative examples and how they are labelled",
      body: "Where an example is used, it describes a class of situation rather than reporting a result, and it is labelled as illustrative for that reason.",
      paragraphs: [
        "An illustrative example is a teaching device. It shows the shape of a problem, including an input, a difficulty and a kind of outcome, without claiming that any particular run produced that outcome. It is useful precisely because it can be chosen to make a point clearly.",
        "The risk is that an illustration is read as a record. A well-written example can be more memorable than the standard it illustrates, and a reader may carry away the impression that something was demonstrated when nothing was. The label exists to prevent exactly that.",
        "So an illustrative failure describes a class of input and the kind of outcome it tends to produce. It does not report a result from a running build, because no build has been approved for publication, and a reader should not supply the missing record from the example's confidence.",
      ],
      items: [
        "An example teaches a class of problem",
        "It does not report a run",
        "The label guards against misreading",
      ],
    },
    {
      heading: "Dated material as a lead rather than a result",
      body: "An old report or note can point a reader towards a question, and it cannot serve as a current record of anything.",
      paragraphs: [
        "A dated document records what someone believed or observed at the time it was written. That can be genuinely useful: it identifies a question, a method or a difficulty that is still relevant. As a statement about the present, however, it has no standing, because the thing it described may since have changed.",
        "The distinction is between a lead and a result. A lead tells a reader where to look and what to ask; a result tells them what is true now. Treating a lead as a result is how historical material becomes a present-tense claim without anyone intending it to.",
        "Where such material is referenced at all, it is referenced as a starting point. A reader who wants a current statement needs a current record, and if none exists, the honest conclusion is that the current position is not established rather than that the old one still holds.",
      ],
      items: [
        "A lead identifies a question",
        "A result states what is true now",
        "A dated document is not a current record",
      ],
    },
    {
      heading: "How this site applies the rule to itself",
      body: "The evidence rules are not only a description of good practice; they are the constraints under which this website is written.",
      paragraphs: [
        "Every product-shaped sentence on this site is checked against the rule before it is published. Where a sentence would assert a behaviour, an availability or a figure, and no record supports it, the sentence is rewritten to describe the domain or the standard instead of the capability.",
        "This is why the writing sometimes reads as though it is holding something back. It is. The alternative would be to publish a claim that no reader could verify, and the site would then be doing exactly what its evidence pages warn against in someone else's writing.",
        "A reader can use this as a test of the site. If a page appears to promise a result, an availability or a number, the reader should be able to find the record behind it. Where no record is offered, the page is either describing a standard or it is in error.",
      ],
      items: [
        "The rules bind this site, not only others",
        "Product-shaped sentences are rewritten",
        "A reader should be able to find the record",
      ],
    },
    {
      heading: "What to ask of any claim",
      body: "A reader can apply a fixed set of questions to any claim they meet, on this site or on another one entirely.",
      paragraphs: [
        "Ask what kind of claim it is. Is it saying that code exists, that a test passes, that a behaviour was observed, or that a product is available? The answer determines what evidence would be needed and whether the claim is even the right kind for the evidence offered.",
        "Ask what the record is. A claim should be traceable to something specific: a revision, a command, an environment, a dated observation. A claim that cannot name its record is asking to be believed rather than checked, however confident its wording may be, and a reader is entitled to treat it as unsupported.",
        "Ask what would change the claim. A statement that nothing could contradict is not an empirical claim. A reader who asks these three questions will rarely be misled, and they cost nothing to apply to a page, a product description or a conversation.",
      ],
      items: [
        "What kind of claim is it?",
        "What is the record behind it?",
        "What would change it?",
      ],
    },
    {
      heading: "Where evidence leads next",
      body: "The routes below carry the evidence frame into the status vocabulary, the test record and the consolidated limitation list.",
      paragraphs: [
        "The status vocabulary is the next read, because it applies these four kinds of claim to a published list. The test methods article is the next read for a reader who wants to know what a usable record contains, and the limitations article collects the negative position in one place.",
        "Read together, the four pages form a single position rather than four opinions. They describe how a claim is classified, how far it has been established, what a record would have to contain, and what is not being claimed at all at the present time.",
      ],
      links: [
        ["Claim status", "/docs/evidence/claim-status/"],
        ["Test methods", "/docs/evidence/test-methods/"],
        ["Known limitations", "/docs/evidence/known-limitations/"],
        ["Trust", "/trust/"],
      ],
    },
  ],

  "/docs/evidence/claim-status/": [
    {
      heading: "A vocabulary for publication position",
      body: "The status vocabulary describes how far a claim may be published, and it is a reading aid rather than a progress report.",
      paragraphs: [
        "A status label is attached to a subject and answers one question: what may be asserted about it in public. It is not a measure of internal effort, code volume or elapsed time. Two subjects at the same status may be at very different stages of work, and the label deliberately does not distinguish them.",
        "The vocabulary exists because English has no built-in way to say how established a claim is. Without it, a writer falls back on adjectives such as early, advanced or mature, which sound informative and carry no obligation. A defined status carries an obligation, because a reader can ask what it means and receive a stable answer.",
        "Eight statuses are in use. They are described below in the order a reader is likely to meet them, from the ones that assert something about a service to the one that asserts nothing positive at all. Each is a statement about publication, not about the world.",
      ],
      items: [
        "How far a claim may be published",
        "Not a measure of internal progress",
        "Eight defined statuses",
      ],
    },
    {
      heading: "The statuses that assert a service",
      body: "AVAILABLE_SERVICE and VERIFIED_DEVELOPMENT are the two statuses that describe something a user could reach, and they are the hardest to earn.",
      paragraphs: [
        "AVAILABLE_SERVICE describes something operating as a service that a user can reach. VERIFIED_DEVELOPMENT describes a capability established well enough to be stated as fact about a development build. Both require a record that has been reviewed and approved for publication, not merely observed by the person who made it.",
        "These statuses are demanding by design. They are the only ones that let a reader act on the claim rather than merely read it. A status that permits action should require more than a status that permits reading, and here the difference between the two is deliberately large.",
        "No subject on this site currently carries either. That is a statement about the published position rather than about the work, and it is the reason the rest of the vocabulary exists: to describe subjects honestly at the levels they actually reach.",
      ],
      items: [
        "AVAILABLE_SERVICE: reachable as a service",
        "VERIFIED_DEVELOPMENT: established development capability",
        "Both require an approved record",
        "Neither is currently published",
      ],
    },
    {
      heading: "BETA as a named release",
      body: "BETA describes a named, pre-release build with approved evidence, and it is not a synonym for advanced or nearly finished.",
      paragraphs: [
        "In common usage, beta suggests something close to finished. In this vocabulary it is more specific: a named release with approved runtime evidence behind it. The specificity is deliberate, because a word that drifts towards marketing loses the ability to carry an obligation to a reader.",
        "A BETA status would tell a reader that a particular build exists, can be named and has been observed under conditions recorded well enough to be reviewed. It would still not promise that the build is suitable for any particular use, because suitability is a judgement the reader makes.",
        "No subject on this site carries BETA. The status is defined so that the vocabulary is complete, and so that a reader who meets the word elsewhere can tell what it would have to mean here before it could be used on these pages.",
      ],
      items: [
        "A named release, not a mood",
        "Requires approved runtime evidence",
        "No subject carries it here",
      ],
    },
    {
      heading: "PREVIEW and what it does not grant",
      body: "PREVIEW describes pre-release scope that may be shown for education or demonstration, and it never grants download availability.",
      paragraphs: [
        "PREVIEW is the status of something that can be described or shown but not handed over. It is the highest status any current capability on this site reaches, and it sits deliberately below the ones that would let a reader act on the claim rather than merely read it.",
        "The word invites a misreading. A preview of a film is a portion of the film, available to watch. A preview in this vocabulary is not a portion of anything released; it is a statement that the subject may be discussed at pre-release scope without overreaching beyond what can be shown.",
        "So a PREVIEW label tells a reader what kind of sentence they may expect, not what they may obtain. It is a permission about description, and it should never be read as an offer, an invitation or a schedule of any kind.",
      ],
      items: [
        "Pre-release scope, describable not obtainable",
        "Never grants download availability",
        "A permission about description, not an offer",
      ],
    },
    {
      heading: "PLANNED as intention rather than commitment",
      body: "PLANNED describes work that is intended, and it does not commit anyone to a delivery of any kind.",
      paragraphs: [
        "An intention is a statement about direction. It says that a subject is within the body of work being pursued. It does not say when, in what order, or with what result. Those would be commitments, and a commitment requires more than an intention before it can honestly be made.",
        "The status is easy to overread. A reader who sees PLANNED may hear a promise, because the word is often used that way elsewhere. Here it is closer to a subject being on a map than to a task being on a schedule, and the documentation does not add dates to make it feel more definite.",
        "Keeping PLANNED free of dates is what allows it to stay true. A plan with a date becomes false the moment the date passes unmet, and a website cannot maintain such a sentence. An intention, correctly stated, stays true for as long as the intention holds.",
      ],
      items: [
        "Intended work, not a schedule",
        "No date, no order, no result promised",
        "Stays true while the intention holds",
      ],
    },
    {
      heading: "RESEARCH as a direction of enquiry",
      body: "RESEARCH describes work that is exploratory, where the outcome is genuinely unknown and no result is being claimed.",
      paragraphs: [
        "Research differs from development in what can be said about it. A development subject can be described by what it will do; a research subject can only be described by what is being investigated. Claiming an outcome in advance would defeat the purpose of calling the work research at all.",
        "This status is useful precisely because it is honest about uncertainty. Some questions have no known answer at the outset, and saying so is more accurate than implying that an answer is near. A reader meeting a RESEARCH label should expect a question rather than a feature.",
        "The status also protects the work. If an enquiry is described as though its result were known, then any finding that contradicts the description becomes a problem to explain rather than a result to report. Naming it research keeps the finding free to be whatever it turns out to be.",
      ],
      items: [
        "Exploratory, outcome unknown",
        "A question, not a feature",
        "Keeps a finding free to surprise",
      ],
    },
    {
      heading: "RETIRED as the withdrawal of a claim",
      body: "RETIRED marks a claim that was once published and is no longer current, and its purpose is to prevent an old statement being read as a present one.",
      paragraphs: [
        "Subjects change, and a claim that was accurate at one time can become misleading later without anyone intending to mislead. Retiring the claim is how the site withdraws it, while keeping the fact that it existed so that a reader is not confused by references to it elsewhere.",
        "The alternative, which is quietly deleting the claim, is worse. A reader who remembers the earlier statement and finds it gone learns nothing about why. A retired claim carries its own explanation: it was once made, it is no longer current, and the current position is stated separately.",
        "RETIRED is not a judgement on the work behind the claim. It is a statement about publication. The underlying subject may have advanced, changed direction or been superseded, and the label records only that the published claim no longer stands as written.",
      ],
      items: [
        "A withdrawn published claim",
        "Kept visible rather than quietly deleted",
        "A statement about publication, not the work",
      ],
    },
    {
      heading: "UNVERIFIED as a withholding",
      body: "UNVERIFIED means the positive assertion is withheld, and it does not mean that the work is absent.",
      paragraphs: [
        "This is the most misread status in the vocabulary. A reader sees UNVERIFIED and hears that nothing exists. What the status actually records is that no record supports a public assertion, so none is made. The absence of a record and the absence of work are different things.",
        "The status is the default for subjects whose evidence has not reached the point where a claim could be published. That includes subjects with a great deal of work behind them. Applying the status is not a comment on that work; it is a statement that the work has not yet produced something publishable.",
        "Reading UNVERIFIED correctly is the single most useful skill the vocabulary asks for. It means: treat the subject as not established, do not treat it as disproven, and do not treat the label as a hidden signal that something is in fact ready to be announced.",
      ],
      items: [
        "The positive assertion is withheld",
        "Not a statement that work is absent",
        "The default where no record supports a claim",
        "Not disproven, not secretly ready",
      ],
    },
    {
      heading: "Why the conservative reading is the default",
      body: "When two vocabularies disagree about a subject, the published position takes the least-claiming status rather than the most flattering one.",
      paragraphs: [
        "Different systems describe the same subject with different words, and the words do not line up. One system's verified may sit lower than another's, and the same term can mean different things in different places. A translation between them can therefore lose information but must not add any.",
        "The rule that resolves a conflict is to take the lower status. The reasoning is asymmetric: a status that claims less has less to withdraw if the reading turns out to be wrong. Choosing the higher status on the strength of an ambiguous word would be inventing confidence that no single source supports.",
        "This is why the published list looks more cautious than the material behind it might suggest. The caution is not an accident of wording. It is the output of a rule that prefers the position which is hardest to have to retract later.",
      ],
      items: [
        "Vocabularies do not line up",
        "Translation may drop information, never add",
        "Conflict resolves to the least-claiming status",
        "Less to withdraw if the reading is wrong",
      ],
    },
    {
      heading: "What a status does not license",
      body: "A status describes a publication position and licenses nothing beyond it, and several common inferences are not supported by it.",
      paragraphs: [
        "A status does not tell a reader that a product is available, unless it is the status that says exactly that. It does not tell them that a date exists, that a feature will arrive, that a figure is accurate, or that a subject is close to any particular milestone.",
        "It also does not rank subjects against one another in any useful way. A conservative status on a mature subject and the same status on an early one look identical, because the label is about the published position and not about the work. Comparing labels across subjects tells a reader very little.",
        "The most dangerous inference is the one from a high status on one subject to a high status on a related one. Statuses do not transfer. A subject described at a generous level says nothing about its neighbours, and the documentation states them one at a time for that reason.",
      ],
      items: [
        "No availability unless the status says so",
        "No date, no arrival, no figure",
        "No ranking between subjects",
        "Statuses do not transfer to neighbours",
      ],
    },
    {
      heading: "Reading a status in context",
      body: "A status is read together with the article it belongs to, and neither one alone gives the reader the full picture.",
      paragraphs: [
        "The label sets the outer limit of what the page may claim. The article explains the topic within that limit. A reader who reads only the label learns the boundary; a reader who reads only the prose may miss it. Both are needed to read a page correctly.",
        "Context also includes the subject's family. A status on an engineering topic means something slightly different from the same status on a service, because the two kinds of subject have different evidence bases. The vocabulary is shared; the meaning is completed by the subject.",
        "Finally, context includes time. A status is a statement about the present published position. As the position changes, the label changes with it. A reader who wants a current statement should read a current page rather than rely on a remembered label.",
      ],
      items: [
        "Label sets the limit, prose fills it",
        "Meaning completed by the subject family",
        "A status describes the present",
      ],
    },
    {
      heading: "How the vocabulary was assembled",
      body: "The vocabulary is a small, closed set of terms, and keeping it closed is what allows each term to keep its meaning.",
      paragraphs: [
        "A vocabulary grows unreliable when terms are added informally, because each new term borrows credibility without being defined. The eight statuses here are a closed set: a new one is not introduced by using it, and the definitions do not shift to suit the subject under discussion.",
        "The set is also deliberately small. A large vocabulary invites fine distinctions that no reader can hold in mind, and a reader who cannot hold the distinctions will fall back on the words they already know, which defeats the purpose. Eight terms are enough to place a subject honestly.",
        "Where a subject does not fit comfortably, the pressure is on the writer to describe it more precisely rather than to invent a status for it. The vocabulary is a tool for honesty about publication, and a tool that is stretched to fit everything stops being one.",
      ],
      items: [
        "A closed set, not an open one",
        "Terms do not shift with context",
        "Small enough for a reader to hold",
        "Precision in prose, not in new terms",
      ],
    },
    {
      heading: "Where claim status leads next",
      body: "The routes below connect the vocabulary to the evidence frame, the test record and the consolidated limitations.",
      paragraphs: [
        "The evidence page explains the four kinds of claim that the statuses place on a published list. The test methods page explains what a record would have to contain before any status could rise. The limitations page states the negative position in one place for a reader who wants it plainly.",
        "Read in that order, the four pages answer four questions: what kinds of claim exist, how far each may be published, what evidence would move one, and what is not being claimed. Together they are the site's whole account of its own position.",
      ],
      links: [
        ["Evidence", "/docs/evidence/"],
        ["Test methods", "/docs/evidence/test-methods/"],
        ["Known limitations", "/docs/evidence/known-limitations/"],
        ["Public evidence position", "/evidence/"],
      ],
    },
  ],

  "/docs/evidence/test-methods/": [
    {
      heading: "Reproducibility as the test of a test",
      body: "A test result is usable only when a second person can reproduce it from what has been published, and that requirement shapes everything a record must contain.",
      paragraphs: [
        "The purpose of a test is to settle a question by producing a result someone else can check. If only the author can produce the number, the number is a report of an experience rather than a result. Reproducibility is what separates a measurement from an anecdote told by the person who was present.",
        "This is a high bar, and it is the correct one for anything published as evidence. A reader who cannot reproduce a result must decide whether to trust the author, and trust is not what evidence is for. Evidence is for letting the reader arrive at the conclusion independently of the author's account.",
        "The rest of this page describes what a result record has to contain for that to be possible, and why several things that look like results are not results at all. The aim is a standard a reader can apply to any figure they happen to meet.",
      ],
      items: [
        "A second person can reproduce it",
        "A measurement, not an anecdote",
        "The reader arrives at the conclusion",
      ],
    },
    {
      heading: "What a result record has to contain",
      body: "A usable record names the revision, the command, the environment and the raw output, and omitting any of them makes the result unusable.",
      paragraphs: [
        "The revision identifies exactly what was tested, so that a reader tests the same thing. The command identifies what was run, so that a reader runs the same operation. The environment identifies the conditions, so that a reader can tell whether the result is expected to transfer to them.",
        "The raw output is the result itself, unedited. A summary without the output is a claim about a result rather than the result. A reader who has the output can check the interpretation; a reader who has only the summary can only accept it or reject it.",
        "The four together form a record that another person can follow step by step. Where any of them is missing, the result can still be true, but it cannot be checked, and an unchecked result is not evidence for anyone but the person who produced it.",
      ],
      items: [
        "The revision tested",
        "The command run",
        "The environment it ran in",
        "The raw output, unedited",
      ],
    },
    {
      heading: "Why the revision matters",
      body: "A result belongs to a specific revision, and a result without a revision belongs to no revision in particular.",
      paragraphs: [
        "Code changes, and a result obtained yesterday may not describe the code today. Without a revision identifier, a reader cannot tell whether the result still applies, and cannot reproduce it even if they want to. The revision is what ties a result to a thing rather than to a moment.",
        "This is why a general statement that something works is weaker than it sounds. It has no revision, so it cannot be checked against any particular state of the work. It may be true of many revisions and it cannot be confirmed of any one of them.",
        "Naming the revision is also what allows a record to age honestly. A dated result against a named revision remains accurate as a statement about that revision even after the work moves on. A result with no revision simply becomes vague as time passes.",
      ],
      items: [
        "A result belongs to one revision",
        "No revision, no way to reproduce",
        "A named revision lets a record age honestly",
      ],
    },
    {
      heading: "Why the command matters",
      body: "The command states what was actually run, and without it the reader is guessing at the operation that produced the number.",
      paragraphs: [
        "Two commands can produce different results on the same code. A full suite and a filtered subset are not the same test, and neither is a different entry point or a different set of arguments. The command is what distinguishes them, and its absence hides the difference entirely.",
        "The command also makes the result actionable. A reader who has the command can run it, vary it and see how the result responds. That variation is often more informative than the original number, because it shows how sensitive the result is to the way the test is run.",
        "Where a record gives a number and no command, the reader must reconstruct the operation from context. That reconstruction may be wrong, and a wrong reconstruction produces a number that does not describe the same thing at all as the one reported.",
      ],
      items: [
        "What was actually run",
        "Suite and subset are different tests",
        "Lets a reader vary the operation",
      ],
    },
    {
      heading: "Why the environment matters",
      body: "The environment states the conditions the test ran under, and a result that does not name them cannot be assumed to transfer.",
      paragraphs: [
        "A result depends on the machine, the operating system, the runtime and the dependencies present at the time. A test that passes in one environment may fail in another for reasons that have nothing to do with the code under test. The environment is part of what was measured.",
        "Naming it lets a reader judge transfer. If their environment matches, the result is likely to hold for them; if it does not, the result is a statement about somewhere else. Either way the reader learns something useful, which is not true of an unnamed environment.",
        "The environment is also the part of a record most often left out, because the author's own machine feels like a neutral given. It is not neutral. It is one set of conditions among many, and a result is a statement about those conditions specifically.",
      ],
      items: [
        "Machine, system, runtime and dependencies",
        "The environment is part of what was measured",
        "Lets a reader judge transfer",
        "Often omitted, never neutral",
      ],
    },
    {
      heading: "Why the raw output matters",
      body: "The raw output is the result itself, and a summary of a result is a second claim built on top of the first.",
      paragraphs: [
        "Output can be summarised in ways that change its meaning: a suite that ran with skips, a failure that was retried, a warning that was suppressed. A summary is written by a person making a judgement, and that judgement is invisible in the summary itself.",
        "Raw output lets a reader apply their own judgement. They can see what ran, what was skipped and what was reported. This is not a lack of trust in the author; it is the ordinary condition of evidence, which is that the underlying material is available to whoever wants to check it.",
        "A record that offers only a conclusion asks for acceptance. A record that offers the output invites inspection. The second is what makes a result usable by anyone other than the person who produced it, and it is the standard this documentation applies.",
      ],
      items: [
        "The result itself, not a summary",
        "A summary embeds invisible judgement",
        "Raw output invites inspection",
      ],
    },
    {
      heading: "A file states intent, not outcome",
      body: "The existence of a test in a repository says nothing about whether it passes, and the two are routinely confused.",
      paragraphs: [
        "A test file is source. It is a statement that someone intended a behaviour to be checked. Whether the check runs, whether it passes and whether it still reflects the intended behaviour are separate questions, each requiring a record that a file cannot supply on its own.",
        "This distinction is worth stating plainly because test counts are among the easiest figures to overstate. Counting files, or counting declared tests, produces a number that looks like evidence and is not. Only a run, with its output, shows what actually passed.",
        "The documentation therefore treats a test file as a claim about source and nothing more. It may be a good sign that the behaviour is taken seriously. It is not a result, and it should not be reported as one by anyone reading or writing about the work.",
      ],
      items: [
        "A file is a statement of intent",
        "Whether it runs, passes or still applies",
        "Counting files is not counting passes",
      ],
    },
    {
      heading: "Why a green check is not a result",
      body: "A green indicator in a user interface is a summary of a run, and a summary is not a record a reader can check.",
      paragraphs: [
        "An interface usually shows the outcome of the most recent run, often reduced to a colour. It does not show the command, the revision, the environment or the output. A reader looking at the colour has none of the things a record requires in order to be usable.",
        "The colour is also easy to produce without a real result. A check can be displayed because it was configured, because a stale result was cached, or because nothing was run at all. The interface does not distinguish these, and a viewer cannot tell them apart from the colour alone.",
        "None of this makes an interface useless. It is a convenience for someone already close to the work, who knows what the run meant. As evidence for a reader who was not present, it carries almost nothing, and it should never be offered as though it did.",
      ],
      items: [
        "A summary of a run, not a record",
        "Shows no command, revision or output",
        "A colour can appear without a result",
      ],
    },
    {
      heading: "Blocked and unrun tests",
      body: "A test that did not run is not a test that failed and is not a test that passed, and it is never described as either.",
      paragraphs: [
        "A blocked test has not produced a result. The reason may be a missing dependency, a failing precondition or a deliberate decision to skip. Whatever the reason, the honest description is that no result exists, and neither a pass nor a fail may be inferred from it.",
        "This matters because blocked tests are easy to absorb into a summary that sounds better than it is. A suite reported as passing while part of it was skipped has not demonstrated what the report implies. The skipped portion is simply unknown territory.",
        "A reader who wants to rely on a suite needs to know what it covered and what it did not. That information lives in the output, which is one more reason the raw output belongs in the record rather than a count of anything at all.",
      ],
      items: [
        "No result exists",
        "Neither a pass nor a fail may be inferred",
        "Skipped portions are unknown territory",
        "Coverage is read from the output",
      ],
    },
    {
      heading: "Intermittent results",
      body: "A result that appears and disappears across runs is telling the reader something about the subject, and hiding the variation hides the information.",
      paragraphs: [
        "A test that passes most of the time and fails occasionally is not a passing test with an occasional glitch. It is a test whose outcome depends on something unstated, and that dependence is often the most interesting fact about the subject under test.",
        "Reporting only a successful run discards the signal. A reader who is told the suite passed learns nothing about the failure rate, and may rely on the result in a way the variation would have warned them against. The variation is part of the result.",
        "An honest record states how many times the test was run and what was seen across the runs. Where that is not available, the honest statement is that a single run was observed, which is weaker and should be described as what it is.",
      ],
      items: [
        "Variation is information, not noise",
        "A single pass discards the signal",
        "State how many runs, and what was seen",
      ],
    },
    {
      heading: "What a published test record would have to state",
      body: "A published test record would have to state a fixed set of facts, and none of them can be published yet for any product claim on this site.",
      paragraphs: [
        "It would name the revision, the command, the environment and the raw output, and it would state when the run happened. It would distinguish what ran from what was skipped, and it would report variation across runs rather than a single favourable result.",
        "It would also state what the test does not cover, because a reader needs to know the boundaries of a result as much as its content. A record that describes only what passed has described half of what a reader needs in order to judge it.",
        "The list is stated here as a standard rather than as a plan. It says what would have to be true of a record for it to be worth publishing, not when such a record will exist for any particular capability on this site.",
      ],
      items: [
        "Revision, command, environment, output",
        "When the run happened",
        "What ran, and what was skipped",
        "What the test does not cover",
      ],
    },
    {
      heading: "Applying the standard as a reader",
      body: "A reader can use the same standard to judge any test claim they meet, and the questions are few enough to remember.",
      paragraphs: [
        "Ask what revision the result describes, what command produced it, what environment it ran in, and where the output is. If any of those is missing, the result cannot be reproduced, and a result that cannot be reproduced is not evidence for the reader.",
        "Ask what the result does not cover. A number is always about a scope, and a scope that is not stated is a scope the reader must guess. Guessing generously is how a narrow result becomes a broad and unsupported belief.",
        "Ask whether the result has been seen more than once. A single observation is a starting point rather than a settled fact, and treating it as settled is how variation gets lost before anyone notices. These questions cost little and they filter most overstated claims quickly.",
      ],
      items: [
        "Which revision does it describe?",
        "What command, what environment?",
        "Where is the output?",
        "What does it not cover?",
      ],
    },
    {
      heading: "Where test methods lead next",
      body: "The routes below connect the test record to the status vocabulary, the evidence frame and the limitation list.",
      paragraphs: [
        "The claim status page explains how far a result may be published once it exists. The evidence page explains the kinds of claim a result can support. The limitations page states plainly what has no record behind it at present, and why that is stated rather than implied.",
        "Read together, the pages describe a single standard: a claim is only as good as the record a reader could follow to reach it, and where no such record exists the claim is withheld rather than worded more carefully.",
      ],
      links: [
        ["Claim status", "/docs/evidence/claim-status/"],
        ["Evidence", "/docs/evidence/"],
        ["Known limitations", "/docs/evidence/known-limitations/"],
        ["Report a bug", "/docs/support/report-a-bug/"],
      ],
    },
  ],

  "/docs/evidence/known-limitations/": [
    {
      heading: "A limitation list as a deliverable",
      body: "A list of known limitations is a deliverable in its own right, not a disclaimer appended to something else.",
      paragraphs: [
        "A disclaimer is written to reduce exposure. A limitation list is written to inform. The first is drafted by someone protecting an interest; the second is drafted by someone who wants a reader to make a good decision, and the two read differently because they are trying to do different things.",
        "On this site the list is a deliverable because the negative position is the most useful thing the site can currently state. Where a reader cannot be told what a product does, they can at least be told clearly what is not being claimed, and that is a complete and honest answer.",
        "A limitation list also functions as a boundary marker for everything else. A reader who knows the limits can read the rest of the documentation without wondering whether a described topic is secretly a released feature, because the list has already answered that question.",
      ],
      items: [
        "Written to inform, not to reduce exposure",
        "The negative position, stated completely",
        "A boundary for every other page",
      ],
    },
    {
      heading: "Why no product is published",
      body: "No desktop, mobile or hosted product is released for public download, and no account, synchronisation or marketplace service is operating.",
      paragraphs: [
        "This is the central limitation and everything else follows from it. There is no build to install, no version to cite and no interface to describe, because none of those things exists in a published form. Any sentence implying otherwise would simply be false.",
        "The limitation covers the whole family of things a visitor might reasonably look for: an application, an account, a hosted service, a synchronisation feature, a marketplace. None is available, and the site says so directly rather than leaving the visitor to infer it from the absence of a button.",
        "Stating this does not describe the work. Work may be extensive, partial or early, and the limitation records none of that. It records only that nothing is published for use, which is the fact a visitor needs in order to act sensibly on the site.",
      ],
      items: [
        "No published download",
        "No account or hosted service",
        "No version to cite or interface to describe",
        "A statement about publication, not about work",
      ],
    },
    {
      heading: "No installation or requirement",
      body: "No installation procedure and no system requirement is published, because both are properties of a specific build.",
      paragraphs: [
        "An installation guide describes how to put a particular build on a particular system. A requirement describes what that build needs in order to run. Both are statements about a build, and publishing either before a build exists would be inventing the specifics rather than reporting them.",
        "This is why the site offers neither a walkthrough nor a table of minimum specifications. The absence is not an oversight or a gap to be filled by better writing. It is the correct output of a rule that forbids describing a build that has not been approved.",
        "A reader looking for practical instructions will not find them here, and should not interpret the surrounding documentation as preparation for them. The topics are described so that a reader can understand the field, not so that they can set something up.",
      ],
      items: [
        "No installation procedure",
        "No minimum specifications",
        "Both are properties of a build",
        "The absence is deliberate, not a gap",
      ],
    },
    {
      heading: "Why no figures are published",
      body: "No module count, test count, accuracy percentage, performance gain or benchmark result is published, because none has been verified for publication.",
      paragraphs: [
        "Figures are the most persuasive and least checkable form of claim in engineering writing. A count or a percentage carries an air of measurement without carrying a record, and a reader has no way to tell a measured figure from a plausible one unless the record is offered.",
        "The site therefore publishes no such figures at all. This is a stronger position than publishing figures with caveats, because a caveat does not make an unverified number verifiable; it only makes the number harder for a reader to object to. A withheld figure misleads no one.",
        "A reader should treat any figure they meet elsewhere with the same scepticism, and should ask for the record behind it. If the record names a revision, a command, an environment and an output, the figure can be checked. If it names none of those, the figure is a claim rather than a measurement.",
      ],
      items: [
        "No module count or test count",
        "No accuracy or performance figure",
        "No benchmark result",
        "A caveat does not verify a number",
      ],
    },
    {
      heading: "No customers, partners or testimonials",
      body: "No customer, partner, testimonial or case study is published, and none may be inferred from anything on the site.",
      paragraphs: [
        "A testimonial is evidence of a relationship, and relationships are easy to imply and hard to check. The site publishes none, and a reader should not read the existence of a service route as evidence that anyone has used it. Offering to take work is not the same as having done it.",
        "The same applies to partnerships and integrations. A described compatibility with another tool is not a partnership, and a listed interface is not a working connection. Where the site mentions another system, it is describing a topic rather than reporting an arrangement with anyone.",
        "This limitation protects both sides. A reader is not invited to infer a track record that does not exist, and no third party is named in a way they have not agreed to. The list simply states that the evidence of relationships is absent because the relationships themselves are not being claimed.",
      ],
      items: [
        "No testimonials or case studies",
        "No customer or partner claimed",
        "Offering a service is not a track record",
      ],
    },
    {
      heading: "What the site's visuals are, and are not",
      body: "Illustrations on this site are generated concept or editorial media, and they are not captures of a running product.",
      paragraphs: [
        "Every visual on the site is produced to communicate an idea, and each is labelled accordingly. None is a screenshot, a recording or a photograph of software in operation. The distinction matters because a detailed illustration can look exactly like a capture to a reader who is not told otherwise.",
        "The labelling is part of the site's obligation to the reader rather than a courtesy. A visual that could be mistaken for runtime evidence has to say what it is, because the alternative is a reader drawing a conclusion the image was never able to support.",
        "A reader should therefore treat the visuals as they would treat any diagram: as a description of an idea. Useful for understanding, useless as proof. Where a visual and a text disagree, the text carries the position, because the text is where the claims are made.",
      ],
      items: [
        "Generated concept and editorial media",
        "Not screenshots or recordings",
        "Labelled because detail can mislead",
        "Text carries the position, not the image",
      ],
    },
    {
      heading: "Dated material and historical reports",
      body: "Any dated report referenced on the site is a historical lead, and it is not a current statement about anything.",
      paragraphs: [
        "Old documents can be genuinely useful: they record how a question was framed, what was tried and what was learned. They are not current records. The subject may have changed, and a conclusion drawn at one time is not automatically true at a later one.",
        "The site treats such material as a starting point for a reader who wants to understand a question, and never as support for a present-tense claim. Where the two would conflict, the current published position governs, and the dated material is described as what it is.",
        "A reader who finds an older document should treat it as a pointer rather than a finding. It may lead them to a good question. It cannot tell them what is true now, and no amount of detail in the document changes that fact.",
      ],
      items: [
        "A lead, not a current record",
        "Useful for the question, not the answer",
        "The current position governs",
      ],
    },
    {
      heading: "What the list is not",
      body: "The limitation list is not a roadmap, a schedule or a statement about how much work remains to be done.",
      paragraphs: [
        "A limitation states what is not claimed. It does not say when that might change, in what order, or with what likelihood. Reading a limitation as a plan in disguise is a common error, and the list is worded to make that reading difficult.",
        "Nor is the list a measure of progress. It records the published position, not the distance to some goal. A limitation may stay on the list for a long time while a great deal of work happens, or be removed quickly, and the list itself says nothing about which.",
        "The list is also not exhaustive in the sense a reader might hope. It covers the limitations the site knows about and can state plainly. A reader should not conclude that anything absent from the list is therefore available, verified or even claimed.",
      ],
      items: [
        "Not a roadmap or a schedule",
        "Not a measure of progress",
        "Absence from the list proves nothing",
      ],
    },
    {
      heading: "Why a limitation is not a defect",
      body: "A limitation describes what is not claimed, and it is not a statement that something is broken.",
      paragraphs: [
        "A defect is a failure of a thing that exists. A limitation is a boundary of what is claimed. The two are different categories, and a reader who reads every limitation as a defect will draw a darker picture than the evidence in front of them supports.",
        "For example, a limitation stating that no runtime capture has been published is not a report that a capture failed. It is a report that none has been published, which may reflect process rather than outcome. The wording is careful because the difference is real.",
        "The distinction matters for how a reader responds. A defect invites concern about a working system. A limitation invites a question about what is established. The site is offering the second kind of information, and it should be read as exactly that.",
      ],
      items: [
        "A defect is a failure of something that exists",
        "A limitation is a boundary of what is claimed",
        "No capture published is not a failed capture",
      ],
    },
    {
      heading: "Why the list is stated rather than implied",
      body: "The site states its limitations directly, because an implied limitation is one a reader may easily miss or misread.",
      paragraphs: [
        "Many sites leave their limitations to inference: no download link, no pricing page, no support section. The absence is technically accurate and practically useless, because a reader has to notice it and then interpret it correctly, and many readers will not.",
        "Stating a limitation removes the interpretation step. The reader is told what is not claimed, in a sentence, rather than being left to deduce it from what is missing. That is more honest and, for a reader in a hurry, far more useful.",
        "Directness also prevents a specific kind of misreading: a visitor who assumes that anything not denied is offered. A stated limitation closes that gap before it opens, and the site's limitations are written in plain, flat sentences for exactly that reason.",
      ],
      items: [
        "Inference is easily missed",
        "A stated limitation removes the guesswork",
        "Closes the gap before it opens",
      ],
    },
    {
      heading: "The relationship between limitations and status",
      body: "The limitation list and the status vocabulary describe the same position from two directions, and they are required to agree.",
      paragraphs: [
        "The status vocabulary labels each subject with how far it may be published. The limitation list collects the consequences of those labels in plain language. One is a set of terms, the other is a set of sentences, and a reader can use either one to check the other.",
        "Agreement between them is not a coincidence but a requirement. If a subject carried a generous status while a limitation contradicted it, one of the two would be wrong. The site keeps the two in view of each other so that such a contradiction would be visible.",
        "A reader who notices a disagreement should trust the more cautious of the two, in the same way that a conflict between vocabularies resolves downwards. Caution is the position with the least to withdraw, and it is the safer reading of any inconsistency.",
      ],
      items: [
        "Two views of one position",
        "They are required to agree",
        "Where they disagree, trust the more cautious",
      ],
    },
    {
      heading: "How a reader should use the list",
      body: "A reader should read the limitation list first, and treat it as the frame for everything else on the site.",
      paragraphs: [
        "Reading the list first sets expectations correctly. A reader who knows that nothing is available will read the topic articles as descriptions rather than as documentation of a product, and the restraint in the writing will make sense rather than feel evasive.",
        "The list is also a useful test of other material. If a page elsewhere, on this site or another, implies something the list says is not claimed, the reader has found a question worth asking. The limitation list gives them the standing to ask it.",
        "Finally, the list should be read as current rather than permanent. It describes the position now. If the position changes, the list changes with it, and a reader who wants the present state should read the present list rather than rely on memory.",
      ],
      items: [
        "Read it first, as a frame",
        "Use it to test other material",
        "Current, not permanent",
      ],
    },
    {
      heading: "Where known limitations lead next",
      body: "The routes below connect the limitation list to the evidence rules, the public limitations page and the trust position.",
      paragraphs: [
        "The evidence page explains the kinds of claim that the limitations withhold. The public limitations page states the same position for a visitor who is not reading the documentation. The trust page explains how the site's claims and its evidence are meant to relate to one another.",
        "Read together, these pages give a reader the full negative position of the site: what is not claimed, why it is not claimed, and what would have to change for the position to change. That is a complete answer to the question of what the site is, at present.",
      ],
      links: [
        ["Evidence", "/docs/evidence/"],
        ["Claim status", "/docs/evidence/claim-status/"],
        ["Limitations", "/limitations/"],
        ["Trust", "/trust/"],
      ],
    },
  ],
};

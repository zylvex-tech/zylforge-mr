/**
 * Depth content for the template-generated trust, legal and company cluster.
 *
 * Seven routes — /accessibility/, /case-studies/, /company/team/, /examples/,
 * /legal/cookies/, /privacy/ and /support/ — were produced from one template
 * with only the route name substituted, so all seven shared an identical
 * heading sequence and sat between 130 and 159 words each. Each entry here
 * replaces that stub with structure specific to the question the route answers.
 *
 * Claim discipline is the same as the rest of the site. Engineering is in
 * development, ZylCode is planned, Learn is an educational preview and
 * Services are human-delivered work beginning with a scope review. None of
 * these pages claims a certification, a conformance level, a delivered
 * result, a named client, a price, a date or a released capability. Every
 * worked example is labelled illustrative, and every limit is stated in the
 * same paragraph as the claim it bounds.
 */
import type { PageContent } from "../types";

export const templateClusterDepth: PageContent[] = [
  {
    path: "/accessibility/",
    title: "The accessibility approach, and the gaps it has not closed.",
    eyebrow: "Accessibility · Approach, known gaps and defect reporting",
    description:
      "How this site handles keyboard use, focus, motion, zoom and text alternatives, what has been checked in code, what has not been tested with assistive technology, and how to report a defect.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What this page describes, and what it refuses to claim",
        body: "This page describes the accessibility approach taken in this website and the gaps that remain. It is a record of current practice, not a certification, and it does not use the word compliant.",
        paragraphs: [
          "Most accessibility statements open with a conformance level. This one does not, because no conformance level has been established for this site. Claiming one would require a formal audit against a named standard, a dated record of the result and a published list of any exceptions. None of those exists.",
          "What does exist is a set of decisions made while the pages were built: how focus moves through a menu, how motion is reduced, how headings are ordered and how images are described. Those decisions are written down here so that a visitor can inspect them and a defect report can point at something specific.",
          "The distinction matters because accessibility is one of the few areas where an unearned claim is easy to type and hard to detect. A visitor using a screen reader cannot tell from the page whether a conformance statement was tested or merely written, and the cost of believing an untested one falls on the visitor.",
          "Read the sections below as a worklist with honest progress notes. Where something has been done, it is described as done. Where something has not been tested, it is named as untested rather than implied to work.",
          "One further boundary belongs at the start. The accessibility of a static page and the accessibility of a future desktop or mobile product are different questions. This page answers only the first. Nothing here should be read as a statement about ZylForge Engineering, ZylCode or Learn, none of which is released.",
        ],
      },
      {
        heading: "Keyboard operation and visible focus",
        body: "Everything a visitor needs to do on this site is intended to be reachable from a keyboard, and the current position is shown with a visible focus indicator. That is the intent, and it is also the area most likely to hold an undiscovered defect.",
        paragraphs: [
          "Menus, disclosures and filters are intended to open from the keyboard as well as from a pointer, and to close again with the Escape key. A control that can only be opened with a mouse is treated as a defect rather than a limitation, because the fix is usually straightforward once the control is identified.",
          "The focus indicator is deliberately kept visible rather than suppressed. Removing the browser's default outline is a common practice and a common failure, because it leaves a keyboard user with no way to see where they are. Where the default outline is restyled, it is intended to be replaced with something at least as visible rather than less.",
          "Focus order follows the visual order of the page. This sounds obvious and is not, because a layout built with CSS grid or flexbox can place elements in a different order from the document. When the two disagree, the keyboard journey becomes unpredictable, which is worse than a slow one.",
          "The skip link is the first thing a keyboard user reaches, and it jumps past the navigation to the main content. On a site with a persistent header and several navigation actions, that link saves a keystroke count on every page rather than on one.",
          "None of this has been verified against a screen reader during this review, so treat it as the design intent rather than a tested result. The distinction is the subject of the later sections on this page.",
        ],
      },
      {
        heading: "Structure, headings and the skip link",
        body: "Pages are built from semantic headings in a single order, so that a screen reader can list them and a visitor can jump between sections without reading every paragraph.",
        paragraphs: [
          "Each page has one first-level heading, taken from the page title, and the sections below it use second-level headings. The visual size of a heading is set by its level rather than chosen freely, so that the outline a screen reader announces matches the outline a sighted visitor sees.",
          "This is a small discipline with a large effect. When headings are chosen for their appearance, the outline degrades into a list of unrelated lines, and the fastest navigation method available to a screen reader user becomes useless. The rule used here is that appearance follows structure, not the other way around.",
          "Landmarks are used where they help. The header, the main content and the footer are intended to be distinguishable, so that a visitor can move between them directly rather than tabbing through the whole page. Breadcrumbs appear on the deeper routes and describe the position of the page in the site rather than repeating its title.",
          "Links are written to make sense out of context, because a screen reader can list every link on a page. A list of twenty entries reading 'read more' is not a navigation aid. Where a link points to a file or to another site, the intention is to say so in the link text itself.",
          "The skip link and the heading order are the two structural decisions a keyboard or screen reader visitor notices first, which is why they are described before anything visual on this page.",
        ],
      },
      {
        heading: "Motion, zoom and reflow at 200 percent",
        body: "Two settings are intended to be honoured without a separate mode: a request for reduced motion, and a zoom level of 200 percent. Both are treated as normal use rather than as an edge case.",
        paragraphs: [
          "Where the operating system reports a preference for reduced motion, transitions and animations are intended to be suppressed rather than merely shortened. A page that still slides, fades or parallaxes after that preference is set has not honoured it. Decorative motion is not used to carry meaning anywhere on this site.",
          "At 200 percent zoom the layout is expected to reflow into a single column rather than to require horizontal scrolling. Text is sized in relative units so that a browser text-size setting scales it, and the page does not assume a minimum viewport width.",
          "The widths that matter for this are the narrow ones. A layout that reflows at desktop width and clips at mobile width has not passed the test, because the visitor who needs 200 percent zoom is often also on a small screen. Both conditions are usually present at once.",
          "Native browser zoom and screen magnification have not been checked manually in this review. That check is on the list of things a launch review would have to include, and until it is done this section describes an intention rather than a verified behaviour.",
          "A practical way to test reflow yourself is to set the browser to 200 percent and reduce the window to a narrow width. If any content requires sideways scrolling to read, that is a defect worth reporting through the route described near the end of this page.",
        ],
      },
      {
        heading: "Text alternatives and the limits of alt text",
        body: "Images carry a text alternative, and the alternative is intended to describe the purpose of the image in its context rather than its contents in general.",
        paragraphs: [
          "There are two failure modes with image descriptions and this site tries to avoid both. The first is a missing alternative, which leaves a screen reader user with a filename. The second is a description so long that it becomes an essay about a decorative element that carries no information.",
          "The rule used here is that a decorative image has an empty alternative so that it is skipped, and a meaningful image has an alternative that says what the image is doing. A diagram that carries the argument of a paragraph needs a description that carries the same information, not a caption that says 'a diagram'.",
          "Where an illustration is generated rather than captured, the description says so, because the classification of an image is part of what a visitor needs to know. A generated illustration must not be described in a way that implies it is a product screenshot, and the media register treats that as a publication rule rather than a preference.",
          "Colour is not used as the only signal for status. A label distinguished only by being red or green is invisible to a visitor who cannot distinguish those colours, so the label text itself carries the meaning. The same rule applies to any state that would otherwise be communicated by a colour change alone.",
          "These rules describe an approach. They have not been audited image by image, and a page with a missing or misleading alternative is a defect worth reporting rather than a sign that the approach was abandoned.",
        ],
      },
      {
        heading: "What has been checked by hand, and by whom",
        body: "The honest answer to the question of who tested this is narrower than most accessibility statements imply. The checks made so far are structural and code-level, and no external reviewer has been involved.",
        paragraphs: [
          "The checks that have been made are the ones a developer can make while building: heading order, keyboard reachability of interactive elements, focus visibility, the presence of a skip link, reduced-motion handling and the behaviour of the layout at narrow widths. These are real checks and they catch real problems.",
          "What has not been done is testing with assistive technology by a person who uses it daily. A developer toggling a screen reader on for ten minutes is not the same as a screen reader user completing a task, and the difference is where most of the serious defects live.",
          "No third party has audited this site. No conformance report exists. No date can be given for a review, because a review depends on an accountable person being assigned to it and that assignment has not been made. A date invented here would be worth less than the absence of one.",
          "This section is deliberately specific about the gap because a vague statement is worse than none. Saying that accessibility has been considered tells a visitor nothing they can act on. Saying that keyboard reachability was checked in code and screen reader testing has not been done tells them exactly where the risk sits.",
          "When a review is completed, this page is where its scope and its date would be recorded, alongside the defects it found and the defects it left open.",
        ],
      },
      {
        heading: "Known gaps and the assistive technology not yet tested",
        body: "The gaps below are known and unresolved. They are listed so that a visitor relying on assistive technology can decide whether the site is usable for their task before investing time in it.",
        items: [
          "No screen reader testing has been carried out on Windows, macOS, Android or iOS.",
          "Voice control and switch access have not been tested at all.",
          "The search and filter controls have not been checked for announced result counts.",
          "Form validation messages have not been verified against a live screen reader.",
          "Native browser zoom at 200 percent has not been manually confirmed.",
          "Colour contrast has not been measured against a stated numeric threshold.",
          "Any future document or PDF deliverable is out of scope for this page entirely.",
        ],
        paragraphs: [
          "The list is not exhaustive, because a list of unknown problems cannot be written. It is a list of the areas where the risk is highest given how the site is built, and it is ordered roughly by how much of a task it could block.",
          "Some of these gaps are small and some are not. Voice control and switch access are entire interaction modes that a keyboard check does not cover, and a visitor who uses either is currently unserved by any evidence on this page.",
          "Naming a gap is not the same as fixing it. The purpose of the list is to let a visitor make an informed decision about whether to continue, and to give a defect report somewhere specific to attach itself when one is sent.",
        ],
      },
      {
        heading: "What it would take to claim a conformance level",
        body: "A conformance claim is a specific and checkable statement, and it is worth describing what one would require so that the absence of a claim here is not mistaken for vagueness.",
        paragraphs: [
          "A claim would need a named standard and version, an audit against it by a competent reviewer, a dated report of the result and a published list of any criteria that were not met. A claim with stated exceptions is still a claim. A claim without a method is not a claim at all.",
          "It would also need a scope. A statement that this website is accessible says nothing about a desktop product, a mobile application or the documents a service produces. Each of those would need its own assessment, and each would need a released build to assess.",
          "Because no product is released, part of any future claim cannot be made yet. Engineering is in development, ZylCode is planned and Learn is an educational preview. There is nothing to test in those pillars, so there is nothing to claim about them.",
          "This site could reach a conformance level for its own pages well before any product exists. That would be a website claim, and it would be made on this page with the standard named and the audit dated, or it would not be made at all.",
          "Until then the accurate statement is the one at the top of this page: an approach, a set of known gaps and no conformance level. A reader who needs more certainty than that should treat this site as untested.",
        ],
      },
      {
        heading: "Reporting an accessibility defect",
        body: "A defect report is the most useful thing a visitor can send about this page, and it does not need to be technical to be actionable.",
        paragraphs: [
          "A useful report says what you were trying to do, what happened instead, and how you were operating the site. The browser, the operating system and any assistive technology you were using are the details that make a report reproducible, and without them a fix becomes guesswork rather than work.",
          "You do not need to know the name of a standard or a success criterion. A description such as 'the menu opens but I cannot reach the last item with the keyboard' is more useful than a criterion number, because it names a task that failed and a place where it failed.",
          "Reports go through the same contact route as other enquiries. There is no dedicated accessibility mailbox and no ticket system behind this page, so a report is read by a person rather than logged automatically. That is a limitation of a small operation, and it is stated here rather than hidden.",
          "No response time is promised and no fix is promised on a schedule. What can be said is that a report describing a failed task will be understood, and that the gaps listed earlier are the areas where a report is most likely to find something already known.",
          "If a defect makes a page unusable for you, say so plainly. A report that a task could not be completed at all is the most important kind, and it is also the kind most likely to be missed by the code-level checks described on this page.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes an approach and a set of gaps. It does not establish that the site is accessible, and it does not claim a conformance level.",
        paragraphs: [
          "It does not establish conformance with WCAG or any other standard, at any level. No audit has been performed, no report exists and no reviewer has signed a result. The word compliant does not appear on this page for that reason.",
          "It does not establish that keyboard operation, focus visibility, reduced-motion handling or 200 percent reflow work in every browser and on every device. Those are intentions, checked in code and not verified with assistive technology.",
          "It does not establish the accessibility of any product. Engineering, ZylCode and Learn are unreleased, so there is no build to assess and no claim to make about one.",
          "It does not establish a response time or a fix schedule for a defect report. No service-level agreement exists for accessibility reports, and none is implied by the reporting route described above.",
        ],
        links: [
          ["Read the site limitations register", "/limitations/"],
          ["How this site describes its claims", "/trust/"],
          ["Report an accessibility defect", "/contact/"],
          ["Answers to common questions", "/faq/"],
        ],
      },
    ],
  },
  {
    path: "/case-studies/",
    title: "No case study is published here, and this page says why.",
    eyebrow:
      "Case studies · The publication standard and why the page is empty",
    description:
      "Why this page carries no client work, what a case study would have to contain, the consent and rights standard it must meet before publication, and what would not qualify as one.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "Why this page is empty",
        body: "This page exists to explain an absence. No case study is published on this site, and none has been invented to fill the space.",
        paragraphs: [
          "A case study is a claim about a real customer, a real problem and a real outcome. It is the most persuasive kind of page a technology company can publish, and it is also the easiest kind to fake. The honest response to not having one is to say so rather than to write a plausible story with a fictional client at the centre of it.",
          "There are two reasons nothing is published here. The first is that the human services are scoped work that begins with a written review, and a published result would need a customer's consent, which is not held. The second is that no product is released, so there is no deployment, no measured performance and no delivered outcome to describe.",
          "This is not a temporary embarrassment to be papered over. It is the correct state for a site whose stated identity is that it does not make unhedged claims. A single invented case study would do more damage to that identity than an empty page ever could.",
          "What this page can do instead is describe the standard a case study would have to meet. That standard is useful in itself, because it tells a prospective customer what would be asked of them and what would be published about them if they agreed.",
        ],
      },
      {
        heading: "What a case study would have to contain",
        body: "A case study that met this site's standard would carry a fixed set of elements. If any of them were missing, the result would be marketing rather than evidence.",
        items: [
          "The customer's problem, described in their terms and confirmed by them",
          "The scope that was agreed, including what was explicitly excluded",
          "The method actually used, in enough detail for a reader to repeat it",
          "The result, stated in a unit and measured rather than estimated",
          "The date range over which the work and the measurement happened",
          "The limitations of the result, written by the same author",
          "The named consent under which the customer agreed to appear",
          "The reviewer who checked the study before publication",
        ],
        paragraphs: [
          "The order matters less than the completeness. A study that reports a dramatic result but omits the method is not reproducible, and a study that omits its limits is not honest. Both omissions are common, because both make the result look better than it is.",
          "The unit is important. A result expressed as a percentage improvement without a baseline is unreadable, and a result expressed as a feeling is not a result at all. The standard here is a number with a unit, a baseline and a date range attached to it.",
          "The exclusion list is as important as the scope. A study that describes what was done without saying what was left out invites a reader to assume the work covered more than it did, which is a form of overclaiming that never uses a strong adjective.",
          "None of these elements can be produced retroactively by a writer. They are records that either exist or do not, which is why the standard is described before any study exists rather than afterwards.",
        ],
      },
      {
        heading: "The consent standard before any client is named",
        body: "A customer's name, logo and problem are theirs, not ours. Publication would require written consent that names what may be shown and what may not.",
        paragraphs: [
          "Consent for a case study is not a checkbox at the end of a project. It is a specific permission covering the customer's name, their industry, the problem they described, the figures involved and any image of their site or staff. Each of those is a separate disclosure and each would need its own agreement.",
          "The consent has to be informed. A customer agreeing to a case study without seeing the draft has not agreed to the draft. The standard here is that the customer reviews the text before publication and can require a correction or a withdrawal.",
          "Consent is also revocable in practice. A customer who asks for a study to be taken down has a reason, and the response is to take it down rather than to argue about it. A page that cannot be withdrawn is a page that should not have been published.",
          "Because the services are early and the work is scoped individually, no such consent is currently held. That is the plain reason no customer appears anywhere on this site, and it is the reason the empty state here is honest rather than careless.",
          "This section describes a standard, not a process that has been exercised. No consent document has been drafted for this site, and a reader should not assume that one exists or is being prepared.",
        ],
      },
      {
        heading: "Rights, redaction and what cannot be shown",
        body: "Even with consent, some material cannot be published. Drawings, part numbers, tooling, supplier names and process details often belong to the customer or to a third party.",
        paragraphs: [
          "A redaction is not the same as an omission. Redacting a document means removing the sensitive part and showing the rest, so that a reader can see that something was removed. Omitting a document entirely leaves a reader unable to judge what was available in the first place.",
          "The material that most often cannot be shown is the thing that would make a study convincing: the drawing, the model, the measurement record. A study can describe the method and the result while showing a redacted or re-drawn figure, and that is usually the honest compromise.",
          "Third-party rights are a separate problem. A customer may consent to publication while a supplier named in the same document has not, and a study that discloses a supplier's pricing or process without permission creates a problem for the customer rather than for us.",
          "Where an image is used, its classification matters. A generated illustration is labelled as an illustration and never presented as a photograph of a customer's facility. The media register treats that rule as a publication gate rather than as a style preference.",
          "No redaction work has been done for this site because there is no study to redact. This section sets out the rule that would apply if and when there is one.",
        ],
      },
      {
        heading: "A reproducible result and a stated method",
        body: "A result that cannot be reproduced is an anecdote. The standard here is that a reader with the same inputs and the same method should be able to reach the same measurement.",
        paragraphs: [
          "Reproducibility in this context does not mean publishing a customer's proprietary data. It means publishing the method precisely enough that the arithmetic and the sequence can be followed, with the sensitive inputs replaced by representative ones and the substitution stated.",
          "A method section names the steps, the tools, the units and the checks. It says who did what and where a human judgement was made rather than a rule applied. A method that hides its judgement calls behind passive language is not a method a reader can trust.",
          "Where a result depends on a machine, a material or a supplier, the study says so. A fabrication result measured on one machine with one batch of stock is a result about that machine and that batch, not a general property of the process it was taken from.",
          "The date range is part of the method. A result measured over three days and a result measured over a year are different claims, and a study that omits the window has hidden the difference between them rather than resolved it.",
          "This is a description of the bar, not a report that any study has cleared it. No method section exists on this site because no study exists for one to belong to.",
        ],
      },
      {
        heading: "Stating the limit alongside the result",
        body: "The most important sentence in an honest case study is the one that says what the result does not show. On this site that sentence would be required rather than optional.",
        paragraphs: [
          "A limit stated in the same paragraph as the result cannot be separated from it by a reader in a hurry. A limit in a footnote or on a separate page is read by almost nobody. The placement is the point, which is why the rule here is proximity rather than mere presence.",
          "Typical limits include a small sample, a single site, a favourable material batch, a measurement taken once, and a baseline chosen by the party reporting the improvement. Each of those weakens the result and each belongs next to it.",
          "Stating a limit is not a disclaimer exercise. A reader who sees the limit can judge whether the result applies to their situation, which is the only question a case study can actually help with. Hiding the limit makes the page less useful as well as less honest.",
          "The same rule governs the rest of the site. Every page that describes a capability states the boundary of that capability in the same paragraph, and a case study would be held to the rule rather than exempted from it.",
          "A study whose limits are so severe that the result becomes meaningless should not be published at all. The standard is not to publish everything with a caveat; it is to publish a result whose limits still leave it worth reading.",
        ],
      },
      {
        heading: "What would not qualify as a case study",
        body: "Several things that look like case studies would be refused publication under this standard. Naming them is a way of keeping the category meaningful.",
        items: [
          "A composite of several customers presented as one engagement",
          "A result described without a baseline, a unit or a date range",
          "An internal test presented as a customer outcome",
          "A scenario written to illustrate a workflow and labelled as real",
          "A study whose customer has not consented to being identified",
          "A study whose method cannot be described because it was not recorded",
          "A study whose limit is withheld until a footnote or an appendix",
        ],
        paragraphs: [
          "The composite is the most common failure and the most damaging. Combining details from several customers into a single anonymous story produces something that never happened, and a reader who later discovers the composite has lost trust in every other page on the site.",
          "An internal test is a different category. A measurement taken on our own equipment is evidence of something, but it is not a customer outcome, and presenting it as one would breach the site's claim discipline even if every number in it were accurate.",
          "The illustrative scenario is legitimate in its place. This site uses worked examples, and they are labelled as illustrative wherever they appear. The defect is not the scenario; it is the scenario presented without the label.",
          "A study that cannot describe its method because the work was not recorded is not publishable, and no amount of writing can repair that. The record has to exist before the writing starts, not after.",
        ],
      },
      {
        heading: "How a study would be reviewed before publication",
        body: "A case study would pass through the same review gates as any other page, with two additional checks specific to it: the customer's approval and an evidence check on the result.",
        paragraphs: [
          "The first gate is factual. Every figure in the draft would be traced back to a source, whether a measurement record, a delivery document or a customer confirmation. A figure without a source would be removed rather than softened.",
          "The second gate is consent. The draft would go to the customer, who would be able to correct the description of their own problem and to refuse any detail they considered sensitive. A study that has not been through that step is a draft, not a publication.",
          "The third gate is the limits. A reviewer whose job is to look for overclaiming would check that every result has its boundary attached, and that no adjective has been used to imply more than the evidence supports.",
          "The fourth gate is the media check. Any image would need a ledger entry with its source, its rights and its classification, and a generated illustration would be labelled as one. A photograph of a customer's site without cleared rights would not pass.",
          "None of these gates has been run for this site, because there is no study to review. The gates are described here so that the empty page reads as a standard rather than as an oversight.",
        ],
      },
      {
        heading: "How a case study differs from an example and a template",
        body: "Three kinds of page are often confused, and the difference between them is entirely a question of where the content comes from.",
        paragraphs: [
          "A template is a structure with empty fields. It shows what information a document will hold and says nothing about any particular job. A template is not evidence of anything and is not presented as evidence on this site.",
          "An example is a filled-in structure using chosen inputs. It shows how a method works and what an output looks like. An example on this site is labelled illustrative wherever it appears, because its numbers are selected to demonstrate the method rather than measured from a job.",
          "A case study is a record of a real engagement, with a real customer, a real measurement and a real consent. It is the only one of the three that is a claim about the world, and it is therefore the only one that requires evidence, consent and a stated limit.",
          "Keeping the three apart is what stops an example from quietly becoming a case study through repetition. A number used illustratively in one place and cited as a result in another is exactly the failure this site's claim discipline exists to prevent.",
          "This page is the case-study route and it currently contains none. The examples route contains illustrative material and says so. The distinction is deliberate and would be maintained if a real study were ever published.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page explains an absence and sets out a standard. It does not establish that any work has been delivered, measured or approved.",
        paragraphs: [
          "It does not establish that ZylForge has a customer, a client, a partner or a delivered project. No such relationship is described or implied anywhere on this page.",
          "It does not establish that the services have produced a result on any job. The services are human-delivered work that begins with a written scope review, and no delivered outcome is claimed here.",
          "It does not establish that a case study will be published, or when one might be. A study requires a customer, a consent and a recorded result, and none of those can be promised in advance.",
          "It does not establish that the standard described above has been applied to anything, because there is nothing yet to apply it to. A reader should treat this page as a specification for a page that does not exist.",
        ],
        links: [
          ["Read the illustrative examples", "/examples/"],
          ["What the services are", "/services/"],
          ["How this site describes its claims", "/trust/"],
          ["Read the site limitations register", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/company/team/",
    title: "The roles this work requires, without inventing the people.",
    eyebrow: "Company · Roles and accountability, not biographies",
    description:
      "Which roles this work requires and what each is accountable for, why no named individuals are published yet, and what a future team page would have to state before it could name anyone.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "Why no names appear on this page",
        body: "This page describes the roles the work requires and what each is accountable for. It does not name a single person, and that is a decision rather than an unfinished page.",
        paragraphs: [
          "A conventional team page is a grid of portraits with names and titles. It is persuasive and it is cheap to produce, and on a site that promises not to overstate, it is also the easiest place to overstate. A title on a page is a claim about authority, and authority is exactly what a visitor is being asked to trust.",
          "Two conditions have not been met. The first is consent: publishing a person's name, role and any biography is a disclosure about them that requires their agreement, and that agreement is not held for anyone. The second is evidence: a name is not proof that a role is staffed or that a responsibility is being exercised.",
          "There is also a practical reason. This site describes products that are in development, planned or in preview. Publishing a team page for unreleased products would imply an organisation sized to deliver them, and that implication would be an invented fact.",
          "So this page does the useful half of the job. It describes the roles that this kind of work genuinely requires and what each would be accountable for, which is information a visitor can evaluate without a name attached to it.",
        ],
      },
      {
        heading: "The roles this work actually requires",
        body: "The list below is the set of accountabilities the work implies. It is a description of what has to be owned, not a claim that each is currently a separate person.",
        items: [
          "Product ownership: what is being built, for whom and why",
          "Engineering: the design, review and documentation of a product",
          "Service delivery: scoping, reviewing and preparing human-delivered work",
          "Accessibility: the approach, the known gaps and the defect route",
          "Privacy and data boundary: what is collected, stored and sent",
          "Legal review: terms, privacy notice and the cookie inventory",
          "Media and rights: provenance, consent and classification of every asset",
          "Publication: who approves a page and who can withdraw it again",
        ],
        paragraphs: [
          "In a small operation these accountabilities are usually held by few people, and one person may hold several. That is a normal arrangement and it is not a defect, but it means that naming a person tells a visitor almost nothing about how much attention a given responsibility receives.",
          "What matters for a visitor is not the size of the team but whether each responsibility has an owner. An accessibility approach without an owner is a paragraph. A privacy boundary without an owner is a policy that nobody maintains.",
          "The list is deliberately stated as accountabilities rather than job titles. A title such as head of engineering is a claim about seniority and reporting lines, and this page cannot make that claim. A statement that engineering review is owned by someone is a claim about a function, and that is the level at which this page can speak.",
          "None of these accountabilities is asserted as currently staffed by a named person. The list describes what the work requires, which is a different statement from what the organisation currently is.",
        ],
      },
      {
        heading: "Who is accountable for a published claim",
        body: "Every claim on this site should have an owner, because a claim with no owner cannot be checked, corrected or withdrawn. That is the single most important accountability in this list.",
        paragraphs: [
          "A published claim is a sentence that a reader may act on. It might be a status, a limitation or a description of a method. If no one is responsible for its accuracy, then it will drift: the product changes, the page does not, and the gap between them becomes a false statement.",
          "The published status table is how this site keeps claims and evidence together. A status such as in development or planned is not a mood; it is a recorded state with a source. Changing one is a deliberate act, not a side effect of editing a page.",
          "Ownership also includes the power to withdraw. If a claim turns out to be wrong, the owner removes it and says why, rather than leaving a correction buried further down the same page. A site that can only add claims and never retract them is not maintaining anything.",
          "This page does not name the claim owner, because naming a person requires consent and evidence that a title alone does not supply. What it can say is that the accountability exists as a role, and that a claim without an owner would be treated as unfinished rather than as published.",
        ],
      },
      {
        heading: "Who reviews a scope and signs a deliverable",
        body: "The human-delivered services create the clearest accountability on this site, because a scope review ends in an agreement and a deliverable ends in a handover.",
        paragraphs: [
          "A scope review is a conversation that produces a written scope. Someone has to run that conversation, test the assumptions in it and put the result in writing. The role is not a sales role, because the person who agrees the scope is also committing to what can actually be produced.",
          "A deliverable is a document, a brief, a bill of materials or a drawing set. Someone has to prepare it, check it and hand it over. The check is the part that matters: a deliverable that is prepared but not checked has no owner for its errors, and errors in a fabrication document become cut metal.",
          "Responsibility for a deliverable does not transfer to the customer on handover. A customer who accepts a brief accepts the scope, not the correctness of every dimension, and that difference has to be said plainly rather than buried in terms.",
          "This page describes the role and the sequence. It does not name the person who performs it and it does not claim that any deliverable has been produced. The services are described elsewhere on the site as human work beginning with a written scope review, and that description is a statement about how the work is structured rather than about how much of it exists.",
        ],
      },
      {
        heading: "Who owns accessibility, privacy and legal review",
        body: "Three accountabilities are easy to leave unowned because their absence is invisible until something goes wrong. Each is treated here as a named responsibility rather than a background task.",
        paragraphs: [
          "Accessibility needs an owner because the gaps listed on the accessibility page only close when someone is assigned to close them. A developer who checks heading order while building is not the same as a person accountable for a review, and this site currently describes the former rather than the latter.",
          "Privacy needs an owner because the data boundary changes whenever a feature is added. A form that drafts locally today could submit tomorrow, and the person who owns the boundary is the person who has to notice that the description no longer matches the implementation.",
          "Legal review needs an owner because several pages on this site are written as drafts pending review. The cookie inventory, the privacy notice and the terms are not legally reviewed, and saying so is only honest if there is a plan for the review to happen.",
          "None of these three roles is currently asserted as filled by a named person. What this page establishes is that the accountabilities exist and that an unowned responsibility is treated as an open item rather than as a finished page.",
        ],
      },
      {
        heading: "Why a name on a page is not evidence of a role",
        body: "A name beside a title is a claim, and it is a claim that a visitor cannot check. That is why this site treats the two as separate pieces of information.",
        paragraphs: [
          "A name proves that a person exists. It does not prove that the person holds the role, that the role is what the title says, or that the person spends any time on the work the page describes. A portrait and a title together produce a strong impression of an organisation without establishing anything about it.",
          "This matters most where a visitor is being asked to trust a technical judgement. A page that says a design was reviewed by an engineer is a statement about a process. A page that shows a photograph of someone described as a senior engineer invites the reader to treat the photograph as the evidence, which it is not.",
          "There is a second problem with titles. Job titles are not standardised, so a title that sounds senior in one company may describe a different scope in another. A visitor comparing two companies by their team pages is comparing vocabularies rather than organisations.",
          "The useful alternative is to describe accountabilities rather than to display people. A reader who knows that a scope is reviewed by the person who commits to producing it has learned something real, and they have learned it without needing to know a name.",
        ],
      },
      {
        heading: "What publishing a person would require",
        body: "A future team page would have to satisfy conditions that a grid of portraits usually skips. Stating them now means the standard is set before anyone is asked to appear.",
        items: [
          "The person's written consent to be named and described",
          "A role description that matches what they actually do",
          "A biography they have read and corrected themselves",
          "A portrait with cleared rights and a stated source",
          "A decision about whether a photograph is required at all",
          "A route to correct or withdraw the entry on request",
          "A statement of what the entry does and does not establish",
        ],
        paragraphs: [
          "The photograph is the item most often assumed to be necessary and most often the source of a problem. Portraits are personal data, they carry rights and they age badly. A team page can describe roles and accountabilities without a single portrait, and that is the version this site would default to.",
          "The correction route matters as much as the initial consent. A person who leaves a role, or who simply changes their mind about being listed, needs a way to have the entry changed, and the page has to be maintained for that route to mean anything.",
          "None of these conditions has been met, because no person has been asked to appear. This section is a specification for a page that does not exist, and it is written down so that the eventual page cannot be produced by copying a template.",
        ],
      },
      {
        heading: "The difference between a founder and an accountable owner",
        body: "These two are often treated as the same thing, and on a site about honest claims the difference matters.",
        paragraphs: [
          "A founder is a fact about a company's history. An accountable owner is a fact about how a decision is made today. A company can have founders who are no longer involved in a given area, and it can have owners who did not found anything.",
          "For a visitor, the owner is the more useful of the two. If a claim is wrong, the owner is who corrects it. If a boundary changes, the owner is who notices. A founder's name answers a question about origin rather than about present responsibility.",
          "A page that leads with founders and omits owners is therefore answering the less useful question. It reads as an origin story while leaving the reader unable to tell who is responsible for the thing they are being asked to trust.",
          "This page has neither, because neither can be stated without consent and evidence. What it can do is describe the accountabilities, which is the half of a team page a reader can actually use, and to be explicit that the other half is absent rather than merely unformatted.",
        ],
      },
      {
        heading: "What a future team page would have to state",
        body: "If this page ever names people, it would carry a fixed set of statements alongside them so that a name cannot be read as more than it is.",
        paragraphs: [
          "It would say what each named person is accountable for, in the same terms used in the role list above, so that a reader can connect a name to a responsibility rather than to a title. It would say which roles are currently unowned, because a partial team described as complete is a misleading page.",
          "It would say what the page does not establish. A named reviewer is not a certification of the work reviewed, and a named engineer is not a warranty on a design. Those boundaries would sit beside the names rather than in a footer.",
          "It would say when it was last reviewed, because a team page decays faster than almost any other kind of page. A page that lists a person who has moved on is a small but real inaccuracy, and a site that cares about claim accuracy has to care about this one.",
          "Finally, it would link to the routes that describe the work rather than the people: the services, the company page and the contact route. A team page that is a destination in itself tends to become a portrait gallery, and a gallery is not evidence of anything.",
          "None of this has been done, because there is no one to name. The specification is recorded here so that the page would be built to it if the conditions were ever met.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes roles and accountabilities. It does not establish who holds them, how many people hold them or whether any of them is currently staffed.",
        paragraphs: [
          "It does not establish the existence of a team, a headcount, a department or a reporting structure. No number of people is stated anywhere on this page, and none should be inferred from the length of the role list.",
          "It does not establish that any named individual holds a role, because no individual is named. A future page that named people would carry its own evidence and consent, and this page cannot be read as a promise that one will appear.",
          "It does not establish that a role listed above is currently performed, resourced or prioritised. The list describes what the work requires, which is a statement about the work rather than about the organisation.",
          "It does not establish a biography, a qualification, a credential or a professional registration for anyone. No such claim appears on this page, and none should be assumed to be pending.",
        ],
        links: [
          ["About the company", "/company/"],
          ["The parent company", "/company/zylvex-technologies/"],
          ["How this site describes its claims", "/trust/"],
          ["Contact the site", "/contact/"],
        ],
      },
    ],
  },
  {
    path: "/examples/",
    title: "Worked examples you can check, labelled as illustrations.",
    eyebrow: "Examples · Illustrative material and verifiable arithmetic",
    description:
      "What an example is on this site, why engineering arithmetic can be checked by hand, three worked illustrations whose numbers were chosen to show the method, and how an example differs from a template or a case study.",
    status: "PREVIEW",
    action: "/contact/",
    sections: [
      {
        heading: "What an example is here, and what it is not",
        body: "An example on this site is a worked piece of reasoning with chosen inputs. It shows how a method behaves. It is not a delivered result and it is not a claim about any real job.",
        paragraphs: [
          "Every example on this page is labelled illustrative. That word is doing real work. It means the numbers were selected to make a method visible, not measured from a customer's job, and not taken from a test of any product.",
          "The distinction matters because a number that appears in an example tends to be remembered as a fact. A yield figure shown to demonstrate a nesting calculation can, after a few repetitions, be cited as though it described a real sheet of steel. Labelling prevents that drift, but only if the label stays attached.",
          "Examples are still useful. A reader who follows a tolerance stack through its arithmetic learns something transferable, and a reader who sees a units error caught learns to look for it. The value is in the method, and the method is real even when the inputs are chosen.",
          "This page is a preview in the sense that it shows what the material looks like rather than what a customer received. No product is required to read it, and none is demonstrated by it.",
        ],
      },
      {
        heading: "Why engineering arithmetic is checkable",
        body: "Most marketing numbers cannot be verified by a reader. Engineering arithmetic can be, and that is why this page is able to show its work.",
        paragraphs: [
          "A claim about productivity or satisfaction cannot be checked without access to the underlying study. A claim about the area of a plate or the sum of three tolerances can be checked with a calculator in under a minute, and a reader who does so has verified the example rather than trusted it.",
          "That is the reason this site is willing to put numbers on a page at all. The numbers here are arithmetic rather than results. They are correct or incorrect, and a reader can find out which without asking anyone.",
          "The limit is that arithmetic correctness is not the same as engineering validity. A tolerance stack can be summed correctly and still be the wrong model of a real assembly, because it may omit a material's thermal expansion, a surface finish or a deflection under load. The arithmetic being right does not make the model complete.",
          "So the examples below are offered as checkable reasoning with a stated scope. Each one says what it does not account for, and a reader should treat the stated scope as part of the example rather than as a footnote attached to it.",
        ],
      },
      {
        heading: "Illustrative example: sheet yield for a nested plate",
        body: "A workshop has a 2000 by 1000 millimetre sheet and a plate that measures 300 by 150 millimetres. The question is how many plates the sheet can yield, and the answer depends on the gap left between them.",
        paragraphs: [
          "Assume a 5 millimetre gap between parts, standing in for the cut kerf and the clearance a machine needs. That makes the effective pitch of each part 305 by 155 millimetres. Along the 2000 millimetre length six parts fit, because six times 305 is 1830 and a seventh would need 2135. Along the 1000 millimetre width six rows fit, because six times 155 is 930 and a seventh would need 1085.",
          "Six columns and six rows give thirty-six parts. The area of those parts is thirty-six times 45,000 square millimetres, which is 1,620,000 square millimetres. The sheet is 2,000,000 square millimetres, so the yield is 81 percent and the offcut is the remaining 19 percent.",
          "Two limits belong with those numbers. The first is that a real nesting layout might do better by rotating some parts, or worse once clamping and edge margins are included, and this calculation assumes neither. The second is that 81 percent is a property of this chosen geometry, not a property of any workshop or machine.",
          "The numbers were selected to divide cleanly so that a reader can follow the arithmetic without a spreadsheet. That is the reason they are round, and round numbers are themselves a signal that an example is illustrative rather than measured.",
        ],
      },
      {
        heading: "Illustrative example: a tolerance stack in millimetres",
        body: "Three parts stack in a cavity. The question is whether they fit, and the answer depends on whether the worst case or the statistical case is being asked about.",
        paragraphs: [
          "Part A is 20.0 millimetres plus or minus 0.2. Part B is 15.0 plus or minus 0.1. Part C is 12.0 plus or minus 0.15. The nominal stack is 47.0 millimetres. The worst-case tolerance is the sum of the three, which is 0.45 millimetres, so the stack ranges from 46.55 to 47.45 millimetres.",
          "A root-sum-square estimate treats the tolerances as independent and combines them as the square root of the sum of their squares. That gives the square root of 0.0725, which is about 0.27 millimetres, so the same stack ranges from 46.73 to 47.27 millimetres.",
          "Now suppose the cavity is 47.3 millimetres plus or minus 0.3, so it ranges from 47.0 to 47.6. The nominal clearance is 0.3 millimetres and it looks comfortable. The worst-case clearance is the smallest cavity minus the largest stack, which is 47.0 minus 47.45, giving minus 0.45 millimetres. The worst case is an interference fit even though the nominal case has clearance.",
          "Two limits belong here. The root-sum-square figure assumes the three dimensions vary independently and randomly, which is an assumption about a process rather than a fact about these parts, and it is not a guarantee that no assembly will interfere. None of this accounts for thermal expansion, surface finish or deflection, any of which can exceed the tolerance being summed.",
        ],
      },
      {
        heading: "Illustrative example: catching a units mismatch",
        body: "A drawing gives three spacers at one inch nominal each. The dimension is converted to 25 millimetres instead of 25.4, and the error compounds across the stack.",
        paragraphs: [
          "One inch is 25.4 millimetres exactly. Rounding it to 25 millimetres loses 0.4 millimetres on each spacer. Over three spacers the stack loses 1.2 millimetres, so a nominal 76.2 millimetre assembly becomes 75.0 millimetres. A reader can check that in one line of arithmetic.",
          "The size of the error is what makes the example worth reading. Four tenths of a millimetre is roughly the thickness of a few sheets of paper, which is exactly the kind of discrepancy that survives a visual check and fails a fit. It is invisible on a drawing and obvious at assembly.",
          "The reverse error is equally possible. A metric dimension of 25 millimetres converted as one inch becomes 25.4, adding 0.4 millimetres per part. Whether that matters depends on the fit: extra clearance in a locating hole is often harmless, and extra clearance in a press fit is not.",
          "The example does not require a product to be useful. It requires only that a reader state units once and apply them consistently, which is a discipline rather than a feature. The limit is that this arithmetic says nothing about which conversion is correct for a given drawing; it shows only what a wrong one costs.",
        ],
      },
      {
        heading: "How to check a worked example yourself",
        body: "Each example on this page can be checked with a calculator and a few minutes. The list below is the method a reader can apply to any of them.",
        items: [
          "Recompute the areas or the sums from the stated inputs, not from the stated answer",
          "Check that every dimension carries a unit, and that the units agree",
          "Check that a percentage is a ratio of like quantities, not of unlike ones",
          "Check whether the example used a worst case, a nominal case or a statistical case",
          "Look for the sentence that states what the example does not account for",
        ],
        paragraphs: [
          "The most common error in reading an example is to accept its conclusion and then apply it to a different situation. Recomputing from the inputs rather than reading the answer is the check that catches this, because it forces the reader to notice which inputs were chosen.",
          "The unit check catches a surprising number of errors. A percentage that divides a length by an area, or a sum that adds a tolerance to a dimension expressed in different units, is wrong regardless of how plausible the result looks.",
          "None of these checks requires engineering software. That is the point of choosing arithmetic for the examples on this page: the check is available to any reader with a calculator, and it does not depend on trusting the site.",
        ],
      },
      {
        heading: "Example, template and case study are three different things",
        body: "The three are often used as synonyms and they are not. The difference is where the content comes from and what it claims about the world.",
        paragraphs: [
          "A template is an empty structure. It has fields and no values, and it claims nothing. A job pack template on this site shows what a brief holds; it does not describe a job that happened.",
          "An example is a structure filled with chosen values to demonstrate a method. It is real arithmetic applied to an illustrative situation. The examples on this page are of that kind, and the word illustrative is attached to each of them.",
          "A case study is a record of a real engagement with a real customer and a measured result. It is the only one of the three that makes a claim about the world, and it is therefore the only one that requires consent, evidence and a stated limit before publication.",
          "The failure mode this distinction prevents is promotion by repetition. An illustrative figure quoted often enough starts to read like a result, and a template filled in once starts to read like a delivered job. Keeping the labels attached is the whole of the discipline.",
          "The case-studies route on this site currently publishes nothing and says so. That is a separate and deliberate state, described on its own page rather than implied here.",
        ],
      },
      {
        heading: "What the numbers in these examples are chosen to show",
        body: "Every figure above was selected for a reason, and stating the reason is part of labelling an example honestly.",
        paragraphs: [
          "The 2000 by 1000 sheet and the 300 by 150 plate were chosen because the pitch divides into them almost exactly, so the count can be done mentally. A real layout would be produced by software or by a nesting decision, and would include edge margins that this example ignores.",
          "The three tolerances were chosen so that the worst case and the statistical case differ visibly: 0.45 millimetres against 0.27. If the example had used one tolerance instead of three, the two methods would have agreed and the point of comparing them would have disappeared.",
          "The one-inch spacer was chosen because the conversion error is a round 0.4 millimetres, which is large enough to matter and small enough to be missed. A dimension with an awkward conversion would make the same point and would be harder to check.",
          "Choosing numbers to make a method visible is legitimate and it is not the same as choosing numbers to make a result impressive. The test is whether the example would still be useful if its conclusion were unflattering, and each of these would be.",
        ],
      },
      {
        heading: "Where an example stops being useful",
        body: "An example is a demonstration of a method, and it stops being useful the moment it is treated as a measurement of anything.",
        paragraphs: [
          "The first boundary is scale. An example with three parts says nothing about a run of three thousand, because the failure modes change. Tool wear, fixture drift and material variation are not present in a hand calculation and can dominate a long run.",
          "The second boundary is context. A nesting example that ignores clamping, edge margins and grain direction is not a quotation and should never be used as one. Its arithmetic is correct and its scope is narrow, and the two facts belong together.",
          "The third boundary is time. An example does not go stale in its arithmetic, but the process it describes may. A cut strategy that was reasonable for one material and one machine is not a general rule, and an example that does not say so invites a reader to generalise it.",
          "The honest use of an example is as a worked pattern that a reader adapts to their own inputs. The dishonest use is as a number to quote. This page is written so that the first use is easy and the second is visibly unsupported.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page contains arithmetic and illustrative material. It does not establish that any of it describes a real job, a real product or a real result.",
        paragraphs: [
          "It does not establish that any example was measured from a customer's work. Every example here is labelled illustrative, and its inputs were chosen to demonstrate a method rather than recorded from a job.",
          "It does not establish that ZylForge Engineering performs any of the calculations shown. Engineering is in development, and this page demonstrates arithmetic a reader can check by hand rather than a capability of any product.",
          "It does not establish a yield, a tolerance, a cost or a lead time for any real part. The figures above are properties of the chosen inputs, not properties of a workshop, a machine or a service.",
          "It does not establish that an example is complete for a given purpose. Each example states what it omits, and a reader adapting one to their own situation carries the responsibility for whatever the original did not model.",
        ],
        links: [
          ["Read the site limitations register", "/limitations/"],
          ["Why no case study is published yet", "/case-studies/"],
          ["Assemble a fabrication brief", "/request-job-pack/"],
          ["How this site describes its claims", "/trust/"],
        ],
      },
    ],
  },
  {
    path: "/legal/cookies/",
    title: "No tracking cookies, no consent banner, and no legal review yet.",
    eyebrow: "Legal · Storage inventory for a static site",
    description:
      "What this site may store in a browser and why, why it sets no tracking cookies and shows no consent banner, and why this policy is a draft that has not been legally reviewed.",
    status: "UNVERIFIED",
    action: "/legal/privacy/",
    sections: [
      {
        heading: "The technical position this policy describes",
        body: "This page describes what this website stores in a browser and why. It is a technical statement about a static site, and it is not a legal document.",
        paragraphs: [
          "The site is a static build. Pages are pre-rendered files rather than a dynamic application, and there is no account system, no login and no session to maintain. That shape of site has a small storage surface, and this page describes it as plainly as the build allows.",
          "The description here is a draft pending legal review. It says what the implementation does today, which is the part that can be stated without a lawyer. Whether the wording satisfies any particular regulation is a separate question, and it is raised later on this page rather than assumed.",
          "Nothing here should be read as a compliance statement. The page does not claim that the site satisfies a cookie law, a privacy regulation or a consent requirement, because no review has tested that claim and no such review is dated.",
          "A reader who needs a reviewed position should treat this page as an inventory of behaviour rather than as a policy, and should note that the review it depends on has not taken place.",
        ],
      },
      {
        heading: "Why this site sets no tracking cookies",
        body: "The site does not set cookies for advertising, analytics or cross-site tracking, and that is a consequence of what it is rather than a feature that was added.",
        paragraphs: [
          "A tracking cookie exists to recognise a visitor across requests or across sites. This site has no advertising, no third-party analytics and no cross-site identity to maintain, so there is nothing for such a cookie to do.",
          "The absence is architectural rather than a setting that could be switched off. A static file server delivers pages; it does not need to know who is asking for them. Where a future feature would need to recognise a returning visitor, that would be a change to the architecture and would require this page to be rewritten before the feature shipped.",
          "This is stated as a description of the current build and not as a permanent property. The honest form of the statement is that no tracking cookie is set by this site as it stands, and that any change would be recorded here with the date on which it happened.",
          "A reader can verify part of this from their own browser by inspecting the storage a page has set. That check is available without trusting the site, which is the reason it is suggested rather than merely asserted here.",
        ],
      },
      {
        heading: "What may be stored in your browser, and why",
        body: "Two kinds of local storage may be used by this site: a theme preference and the draft content of a form you are filling in. Neither is a tracking cookie.",
        paragraphs: [
          "A theme preference records whether you chose a light or a dark appearance. It is a single value stored locally so that the site does not ask you again on every page. It contains no identifier, it is not sent anywhere, and deleting it costs nothing except that you would choose again.",
          "The Job Pack builder and the other forms prepare a draft in the browser. The draft exists so that you can copy it or open it in your own email client. It is not submitted to a server, and clearing your browser storage removes it. That behaviour is described in more detail on the privacy summary.",
          "The word may is deliberate in this section. The precise storage mechanism depends on the implementation, and this page does not claim a mechanism it has not verified. What can be said is that any storage used for these two purposes is local to the browser, functional rather than analytical, and unrelated to tracking.",
          "A functional preference is not the same as a tracking cookie, and treating the two as interchangeable makes a policy harder to read rather than easier. That distinction is the subject of a later section on this page.",
        ],
      },
      {
        heading: "Why there is no consent banner",
        body: "The site does not show a cookie consent banner. The reason is that there is nothing on this build for a banner to ask about.",
        paragraphs: [
          "A banner exists to obtain permission before something non-essential is set. This site sets no advertising or analytics cookies, so there is no such thing to permit, and a banner asking for permission to do nothing would be theatre rather than a control.",
          "This is not a claim that a banner is unnecessary under any particular regulation. It is a description of the site's own behaviour and of the decision that follows from it. Whether a banner would be required if the behaviour changed is a question for the legal review rather than for this page.",
          "There is also a practical argument. A banner that appears on every visit and offers no real choice trains visitors to dismiss consent prompts without reading them, which makes every genuine consent prompt less effective. Not showing one where there is nothing to consent to is the more honest option.",
          "If the site ever added third-party analytics or advertising, the position would change and this page would have to change with it. That is stated as a condition rather than a plan, because no such addition is currently proposed.",
        ],
      },
      {
        heading: "Third-party requests and what would change this page",
        body: "The current build makes no third-party requests for analytics or advertising. A change in that area is the single event most likely to require this page to be rewritten.",
        paragraphs: [
          "A third-party request is what turns a static page into something a visitor can be observed using. A font, a script or an embedded video loaded from another domain can see the request, and the operator of that domain can build a picture of who visited.",
          "The position here is that no such request is made for the purpose of measurement. Where an external resource is used for a functional reason, the rule this site sets itself is that it must be disclosed with its purpose and its source rather than left implicit.",
          "The triggers that would change this page are specific and short: adding analytics, adding advertising, embedding third-party media, or introducing a hosted service that processes a visitor's input. Any of those would be recorded here with a date, alongside the storage it introduced.",
          "This is a list of conditions rather than a roadmap. None of them is currently planned, and none should be read as an announcement that one is coming.",
        ],
      },
      {
        heading: "What a cookie inventory would list if one were needed",
        body: "A cookie inventory is a table of every cookie and storage key a site sets, with its purpose, its duration and its category. This site currently needs none, and describing the format explains why.",
        items: [
          "The name of the cookie or storage key",
          "Whether it is first-party or third-party",
          "Its purpose, stated in one sentence",
          "Whether it is necessary, functional or analytical",
          "Its duration, and what deletes it",
          "What happens to the site if a visitor blocks it",
        ],
        paragraphs: [
          "The value of the format is that it makes an empty inventory meaningful. Saying that a site sets no tracking cookies is a claim; showing the categories and saying that only a functional preference appears is a checkable statement.",
          "If this site ever needed such a table, it would be published here rather than summarised. A summary that says cookies are used for essential purposes without listing them is the kind of statement this page exists to avoid.",
          "The last column matters most for a visitor. Knowing what breaks when a cookie is blocked is the practical question, and a functional preference that fails gracefully is a different thing from an essential cookie whose absence breaks a flow.",
        ],
      },
      {
        heading: "The difference between storage, cookies and tracking",
        body: "The three terms are often used as though they were the same, and the difference is what makes a short policy possible.",
        paragraphs: [
          "Storage is the general category: any data a browser keeps on behalf of a site. A cookie is one mechanism for storage, sent back to the server with requests. Local storage is another mechanism, kept in the browser and not sent automatically.",
          "Tracking is a purpose rather than a mechanism. A cookie can be used for tracking or for remembering a preference, and the same is true of local storage. What makes something tracking is that it is used to recognise a visitor across time or across sites, not the technology used to store it.",
          "This distinction is why the policy can be short. The site uses local storage for functional preferences and, as far as this build is concerned, does not use either mechanism for tracking. Describing the purpose is more useful to a reader than listing the technology, because the purpose is what affects them.",
          "It also explains why the phrase no cookies would be imprecise here. The accurate statement is narrower: no tracking cookies, and any local storage is functional and local to the browser.",
        ],
      },
      {
        heading: "Why this policy has not been legally reviewed",
        body: "This page has not been reviewed by a lawyer, and saying so is part of the page rather than a caveat attached to it.",
        paragraphs: [
          "A cookie policy is a legal document as well as a technical one. It has to match an implementation, use language a regulator would accept, and be dated. This draft matches an implementation in plain language, and it has not been through the second and third of those steps.",
          "No lawyer has read this page. No review date exists. No jurisdiction has been confirmed for it, and no assessment has been made of which rules would apply to a site at this stage of development. Those are absences rather than oversights, and they are recorded here so that a reader does not mistake a tidy page for a reviewed one.",
          "The practical consequence is that a visitor should not rely on this page for a legal position. It is accurate as a description of what the build does, and it is not authoritative about what the build is required to do.",
          "The same limitation applies to the privacy notice and the terms. Several pages on this site are drafts pending review, and the honest way to publish them is to say which ones have been reviewed and which have not.",
        ],
      },
      {
        heading: "What a legal review would have to confirm",
        body: "A review would not simply approve the text. It would test a set of specific questions, and the answers would decide whether this page changes.",
        items: [
          "Which jurisdictions and regulations actually apply to this site",
          "Whether the storage described is correctly categorised as functional",
          "Whether the absence of a consent banner is the correct position",
          "Whether the wording of each statement is acceptable to a regulator",
          "Whether a retention statement is required where nothing is retained",
          "Who the responsible party is and how a visitor contacts them",
          "What date the review was completed and when it would expire",
        ],
        paragraphs: [
          "The question about retention is a good example of why the review matters. A site that retains nothing still has to say so in a form a regulator recognises, and the correct wording is a legal question rather than a technical one.",
          "The responsible party is the other item that cannot be settled on this page. A cookie or privacy notice names an entity and a contact, and this page does not, because the naming is part of the review rather than a detail that can be filled in afterwards.",
          "None of these questions has been answered. The list is published so that the gap is visible, and so that a reader can see the difference between a draft waiting for review and a policy that has passed one.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes the storage behaviour of a static build. It does not establish a legal position, and it does not claim compliance with any regulation.",
        paragraphs: [
          "It does not establish that the site complies with a cookie law, a consent requirement or a privacy regulation. No review has tested that, and no conformance to any standard is claimed here.",
          "It does not establish that no storage of any kind occurs. A functional preference may be stored locally, and the accurate statement is that no tracking cookie is set rather than that nothing is stored at all.",
          "It does not establish that the position will remain unchanged. Adding analytics, advertising or a hosted service would alter it, and this page would have to be revised before such a change took effect.",
          "It does not establish who the responsible party is or how to contact them about a cookie question, because those details belong to the legal review that has not taken place.",
        ],
        links: [
          ["Read the plain-language privacy summary", "/privacy/"],
          ["Read the formal privacy notice", "/legal/privacy/"],
          ["Read the website terms", "/legal/terms/"],
          ["How this site describes its claims", "/trust/"],
        ],
      },
    ],
  },
  {
    path: "/privacy/",
    title: "The plain-language privacy summary.",
    eyebrow: "Privacy · Plain-language summary of a static site",
    description:
      "The short version of how this site handles data: local-only form drafts, nothing submitted, no accounts, and a link to the formal notice that has not yet been legally reviewed.",
    status: "UNVERIFIED",
    action: "/legal/privacy/",
    sections: [
      {
        heading: "Two privacy pages, and which one this is",
        body: "This site has two privacy pages. This one is the plain-language summary, and the formal notice lives at /legal/privacy/. They describe the same build and they are written for different readers.",
        paragraphs: [
          "The summary exists because a formal notice is written to satisfy a legal standard rather than to be read quickly. A visitor who wants to know whether a form sends their drawing anywhere should not have to parse defined terms to find out. This page answers that kind of question in the order a visitor is likely to ask it.",
          "The formal notice exists because a summary is not a substitute for a policy. It carries the structure a notice is expected to have: what is collected, why, how long it is kept and how a person exercises a right. This page points to it rather than duplicating it.",
          "Both are drafts. Neither has been legally reviewed. Where the two disagree, the formal notice would govern, but a reader should treat that as a statement about structure rather than as a sign that either document has been approved.",
          "If you read only one of them, read this one for behaviour and open the formal notice for wording. The link appears again at the end of this page so that it is not hard to find from here.",
        ],
      },
      {
        heading: "What this website does with your input",
        body: "The short answer is that this site does not receive your input. What you type into a form is assembled in your browser and stays there until you decide what to do with it.",
        paragraphs: [
          "The Job Pack builder takes the answers you give and assembles them into a brief. That assembly happens in the page you are already viewing, using the browser's own memory. Nothing is transmitted to a server operated by this site, because no such server receives form data in this build.",
          "When you choose to copy the brief or open it in your email client, the content moves because you moved it. From that point it is in your clipboard or your mail application, and it is subject to whatever those tools do with it. That is a boundary the site does not control and does not claim to control.",
          "The practical consequence is that the most sensitive information on this site is the information you choose to type. A drawing revision, a material specification or a customer name typed into the builder is not safer or less safe for having been typed here; it simply has not left your machine.",
          "This is described as behaviour rather than as a guarantee. The claim is that this build does not submit form data, not that no future build ever would. A change of that kind would require this page to be rewritten before it shipped.",
        ],
      },
      {
        heading: "The forms: local drafts and nothing submitted",
        body: "There are several forms on this site and they behave the same way. Each one prepares a local draft and offers a user-initiated email. None of them has a submission step.",
        paragraphs: [
          "A conventional web form posts its contents to a server and waits for a response. These forms do not. There is no endpoint behind them, no acknowledgement reference, no order and no delivery timer. The absence of those things is not a missing feature that a later release will add quietly; it is the current design.",
          "The reason for the design is that a live endpoint carries obligations this project cannot currently meet. It would need a reviewed server contract, a consent statement, spam and rate controls, a retention policy, a verified mailbox and a failure path for when the endpoint is unavailable. Until those exist, a draft that never leaves the browser is the honest option.",
          "The practical test is simple. Fill in a form, watch the network activity in your browser's developer tools, and see whether a request is made. A reader who would rather not do that can rely on the description here, with the understanding that it describes a build rather than a promise about all future builds.",
          "One consequence is worth stating plainly. Because nothing is submitted, nothing is confirmed. A draft you create is not a request, an application or an order, and no one at ZylForge will receive it unless you send it yourself.",
        ],
      },
      {
        heading: "What a visit does and does not record",
        body: "A static site does not need to identify a visitor, and this build does not attempt to. That leaves the question of what, if anything, is recorded during a visit.",
        paragraphs: [
          "Within the site itself, no account, profile or session is created. There is no login to tie a visit to a person and no identifier stored to recognise a returning visitor. The pages are files served to whoever asks for them.",
          "The infrastructure that serves any website can observe requests at the network level. A hosting provider, a content delivery network or an internet service provider may keep logs of addresses and timestamps, and those logs are outside the control of the site's own code. This page does not claim otherwise, and it does not claim to have verified what any particular provider retains.",
          "The distinction is between what the site does and what the surrounding infrastructure can do. The site sets no tracking cookie and stores no profile. The infrastructure may record a request as a matter of course, and a reader who needs certainty about that should consider the hosting arrangement rather than this page alone.",
          "This page does not name a hosting provider or state a retention period for network logs, because neither has been confirmed for this build. Naming them without verification would be the kind of invented detail this site avoids elsewhere and should avoid here.",
        ],
      },
      {
        heading: "Accounts, payments and the absence of both",
        body: "There are no accounts and no payments on this site. Neither is a feature that exists in a hidden or partial form.",
        paragraphs: [
          "An account system would collect an email address, a password and a history of use. This site has none of those. There is no registration, no sign-in and no password reset, so there is no credential to store and no account to compromise.",
          "A payment flow would collect a name, an address and card details, and would involve a payment processor as a third party. This site has no checkout, no cart and no processor. The pricing route describes quote-led services and unverified product entitlements rather than a purchasable item.",
          "The absence of both is worth stating because a login button is often read as evidence of an account system and a price is read as evidence of a purchase. A reader should treat the absence of those elements as the actual position rather than as a placeholder awaiting content.",
          "If an account or payment feature were ever added, this page would have to change before it shipped. That is a condition rather than a plan, and no such feature is currently proposed for this site.",
        ],
      },
      {
        heading: "Where the data boundary sits",
        body: "A data boundary is the line between what stays on your device and what leaves it. On this site the line is drawn at the browser, and almost everything stays on your side of it.",
        paragraphs: [
          "Inside the boundary are the draft content of a form, any theme preference and the page itself while it is open. None of those is transmitted by the site. Outside the boundary is anything you choose to send by email or copy into another application, and anything the network infrastructure observes as a matter of routing.",
          "The boundary is what makes the privacy description short. A site that keeps everything on the client has little to disclose about retention, processors and transfers, because there is nothing to retain, no processor and no transfer.",
          "The boundary is also what a future feature would have to cross. A hosted assistant, a saved brief or an online account would each move data from the client to a server, and each would require this page to describe the new flow, the provider and the retention before it was enabled.",
          "This page states the boundary as it applies to the current build. It does not claim that no data ever crosses a network, because a request for a page is itself a network event; it claims that the site's own forms do not send their contents anywhere.",
        ],
      },
      {
        heading: "Retention when nothing is retained",
        body: "Retention is the question of how long data is kept. On this site the answer is that there is almost nothing to keep, which makes the question short rather than evasive.",
        paragraphs: [
          "A form draft exists in the browser for as long as the page is open, or until the browser clears its storage. The site does not hold a copy, so there is no retention period to state and no deletion request to make. Clearing your browser storage removes anything the site put there.",
          "If you send an email, the message is retained by your mail provider and by whoever receives it, according to their policies rather than this one. A message sent to a ZylForge address would be handled as correspondence, and the retention of that correspondence is not stated here because no mailbox policy has been reviewed.",
          "The honest limit is that a short retention statement can look like an evasion. It is not intended as one. The claim is narrow and checkable: the site's forms do not send their contents, so the site does not retain them.",
          "Where a future feature would retain something, the retention period and the deletion route would have to be stated here before the feature was enabled, in the same place rather than in a separate document.",
        ],
      },
      {
        heading: "Your choices on a site that collects nothing",
        body: "A visitor's usual privacy choices are about access, correction and deletion. On a site with no account and no stored profile, most of those reduce to choices about your own browser.",
        items: [
          "Clear your browser storage to remove any local preference or draft",
          "Use a private browsing window if you do not want storage kept between visits",
          "Send information by email only if you are content for it to be kept as correspondence",
          "Read the formal notice for the structure a regulator would expect to see",
          "Contact the site if you believe something has been handled incorrectly",
        ],
        paragraphs: [
          "The list is short because the data surface is small. There is no profile to correct, no account to close and no marketing list to leave, because none of those exists on this build.",
          "The one meaningful choice is what you send. Because the forms do not submit, the decision to transmit anything is yours and it happens in your mail client rather than on this page. A reader who wants to keep a brief entirely local can do so by copying it rather than sending it.",
          "If something is handled incorrectly, there is a contact route and no formal complaint process behind it. That is a limitation of a small operation and it is stated rather than dressed up as a procedure.",
        ],
      },
      {
        heading: "Why no certification or data protection officer is claimed",
        body: "This page does not claim a privacy certification, a seal, a framework alignment or the appointment of a data protection officer. None of those exists for this site.",
        paragraphs: [
          "A certification is a claim about an audit, and no audit has been performed. A seal is a claim about a programme, and no programme has been joined. A framework alignment is a claim about controls, and the controls here have not been assessed against any framework.",
          "A data protection officer is a role with legal meaning in some jurisdictions, and appointing one publicly is a claim about a person and a responsibility. This site does not name one, because naming a role requires a person and a consent, and neither is in place.",
          "The absence is stated so that a reader does not infer a standard from a well-organised page. A clear privacy summary is a sign that someone wrote carefully, not a sign that an external body has checked the result.",
          "Where a future review produces a certification or an appointment, it would be recorded here with its scope and its date. Until then the accurate statement is that the site describes its own behaviour and claims no external validation of it.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page is a plain-language summary. It does not establish a legal position, a certification or a complete account of every party that could observe a visit.",
        paragraphs: [
          "It does not establish that the site complies with any privacy regulation. No review has tested that, and this page is a summary rather than a reviewed policy.",
          "It does not establish the retention behaviour of any hosting provider, network operator or mail service. Those sit outside the site's own code and outside what this page can verify.",
          "It does not establish that the behaviour described will remain unchanged. A hosted feature or an account system would alter the data boundary and would require this page to be revised first.",
          "It does not establish who the responsible party is, how to exercise a formal right, or which jurisdiction applies. Those belong to the formal notice and to the legal review that has not yet taken place.",
        ],
        links: [
          ["Read the formal privacy notice", "/legal/privacy/"],
          ["Read the cookie and storage position", "/legal/cookies/"],
          ["Read the website terms", "/legal/terms/"],
          ["How this site describes its claims", "/trust/"],
        ],
      },
    ],
  },
  {
    path: "/support/",
    title: "What can be answered now, and what cannot.",
    eyebrow: "Support · What can and cannot be answered today",
    description:
      "Which questions this site can answer today, which it cannot, how an enquiry is handled, and the plain statement that no service-level agreement exists.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What support can and cannot answer here",
        body: "This page describes what a visitor can get help with today. The honest version is a short list of things that can be answered and a longer list of things that cannot, and the reason for the imbalance is that almost nothing is released.",
        paragraphs: [
          "Support usually means help with a product. This site has no released product to support. Engineering is in development, ZylCode is planned and Learn is an educational preview, so a request for product support has no product behind it yet.",
          "What can be answered is everything about the site itself and the human-delivered services: what a page means, what a status label indicates, what a Job Pack contains and how a scope review works. Those are answerable because they describe work a person can actually do today.",
          "The split matters because a visitor who writes asking how to install something will wait for a reply that cannot help them. Saying so here is more useful than a contact route that accepts every question and answers only some of them.",
          "Nothing on this page promises a response time, a resolution or an escalation path. Those are the subject of the later sections, and they are stated plainly rather than implied by the existence of a contact route.",
        ],
      },
      {
        heading: "Questions about scope and the Job Pack",
        body: "The most answerable questions concern the Job Pack and the human-delivered services, because those describe work that begins with a conversation rather than a release.",
        paragraphs: [
          "A scope question asks whether a particular job is the kind of work the services can take on. That is answerable in principle: the services are human-delivered and begin with a written scope review, so a question about a specific brief can be discussed and, if it fits, scoped in writing.",
          "A Job Pack question asks what the brief contains, what inputs it needs and what it does not produce. That is answerable from the documentation on this site, and a reader can usually answer it without writing at all by reading the Job Pack pages.",
          "A question about a deliverable asks what a bill of materials, a cut list or a drawing set would contain. That is answerable as a description of a document rather than as a promise about a specific job, and the difference between those two is the distinction this site keeps making.",
          "In every case the answer is a description rather than a commitment. A reply that explains how a scope review works is not a quotation, and a reply that describes a deliverable is not an offer to produce one. That boundary is deliberate.",
        ],
      },
      {
        heading: "Questions about documentation",
        body: "Documentation questions are answerable where the material exists and not where it does not, and this site is explicit about which is which.",
        paragraphs: [
          "The documentation set is a target architecture rather than a finished library. Some topics are written and routed, others are written and held back, and many are not built. A question about a topic that is not published can be answered by saying that it is not published, which is a real answer rather than a deflection.",
          "Where an article is published, it is the better source than a message. It carries its own scope and its own limits, and it does not depend on someone being available to reply. The support route is for the cases where a published page has not answered the question or has raised a new one.",
          "A documentation question that asks for a procedure for an unreleased product cannot be answered, because the procedure would have to come from a build. A version-specific procedure written without a version would be exactly the kind of invented instruction this site avoids.",
          "The practical advice is to check the documentation index first and to say which page you read. A question that names the page it follows is easier to answer than one that starts from nothing, and it usually produces a better answer.",
        ],
      },
      {
        heading: "What cannot be supported before a product exists",
        body: "A large class of requests cannot be answered today because the thing they concern has not been released. Listing them is more honest than accepting them and replying slowly.",
        items: [
          "Installation help for a desktop build that does not exist",
          "Platform or version compatibility for an unreleased product",
          "Bug reports for a build that no one outside the project can run",
          "Feature requests treated as commitments for a future release",
          "Licence or entitlement questions for an unreleased product",
          "Migration or import questions for a product not yet distributed",
          "Account or access issues, since no account system exists",
        ],
        paragraphs: [
          "The reason for the list is not to refuse enquiries but to set an expectation. A visitor who understands that nothing is released will not interpret a slow reply as neglect, and will not read a description of a plan as a promise of a date.",
          "Feature requests sit in an awkward position. A suggestion is welcome and can be read, but reading a suggestion is not the same as adding it to a plan, and this site publishes a roadmap that distinguishes what is being worked on from what is merely intended.",
          "Where a request concerns a product that is planned rather than built, the accurate reply is that the capability is planned and that no date is published. That is a complete answer to the question even though it is not the answer the sender hoped for.",
        ],
      },
      {
        heading: "Why engineering sign-off is not a support function",
        body: "A support route is not a design review, and a message is not an approval. This is the boundary most likely to be crossed by accident, so it is stated explicitly.",
        paragraphs: [
          "An engineering sign-off is a statement that a design, a calculation or a document is fit for a purpose, made by someone with the competence and the accountability to say so. It is not something that can be given in a reply to a question, because the person answering has not seen the whole situation and is not taking the responsibility.",
          "This matters most where a visitor is under pressure. A message asking whether a bracket will hold, or whether a tolerance is acceptable, is a request for a judgement about a specific part in a specific context. A reply that sounds reassuring can be read as an approval even when it was not intended as one.",
          "The position here is that no engineering sign-off is given by message, at any level, for any part. Where a question needs a judgement, the answer is a description of the method or a pointer to a scoped review rather than an opinion on the part itself.",
          "The human-delivered services exist partly because of this boundary. A scope review is where a judgement can be made with the inputs in front of the reviewer and the responsibility taken explicitly, which is a different thing from a reply to an email.",
        ],
      },
      {
        heading: "Why no pricing commitment is given by message",
        body: "A price depends on a scope, and a scope depends on a review. A message cannot produce either, so it cannot produce a price.",
        paragraphs: [
          "A quotation is the output of a review process rather than a figure that can be estimated from a description. The material, the quantity, the tolerance, the drawing revision and the date all affect what a job costs, and most of those are unknown until someone has asked about them.",
          "A figure given informally is worse than no figure, because it is remembered as a commitment. A sender told that a job will be around a certain amount will plan around that number, and the eventual quotation will be judged against it rather than against the work.",
          "The same reasoning applies to lead times and delivery dates. A date given in a message is a promise about capacity, material availability and someone else's schedule, none of which the sender of the message controls. No such commitment is given here.",
          "The pricing route on this site describes quote-led services and unverified product entitlements rather than published prices. Where a price is eventually shown, it will follow approval and it will carry its own scope. Until then the answer to a pricing question is a scope review rather than a number.",
        ],
      },
      {
        heading: "How an enquiry is handled, and what is not promised",
        body: "An enquiry is read by a person. That is the whole of the handling process, and describing it that way is more honest than describing a workflow that does not exist.",
        paragraphs: [
          "There is no ticket system, no queue with a position number and no automatic acknowledgement. A message arrives in a mailbox and is read. If it can be answered, it is answered; if it concerns something unreleased, the reply says so rather than leaving the sender waiting.",
          "The consequence is that response depends on someone being available. A small operation has no staffed support rota, so a message sent at an inconvenient time waits. This is a real limitation and it is stated here so that a slow reply is not mistaken for an unanswered one.",
          "A useful enquiry is specific. It names the page it concerns, states the question in one or two sentences, and says what the sender is trying to decide. A specific question can be answered even when the general topic is not supported, because the answer can point at a page rather than resolve the underlying issue.",
          "What is not promised is a response time, a resolution, an escalation or a record number. What is promised is that a message is read by a person rather than filed by a machine, and that an unanswerable question gets a straight answer about why.",
        ],
      },
      {
        heading: "The absence of a service-level agreement",
        body: "No service-level agreement exists for this site or for the human-delivered services. That is a deliberate statement rather than an omission.",
        paragraphs: [
          "A service-level agreement commits a supplier to a measurable response or resolution within a defined period, with consequences if the commitment is missed. Offering one requires a staffed support function, a monitored channel and a way to measure the result. None of those is in place.",
          "The absence matters because a support page implies a commitment even when none is written. A contact route with no stated limit is read by many visitors as a promise of a timely reply. Saying plainly that no agreement exists removes that inference.",
          "Where a specific job is agreed, the terms of that job are set out in writing during the scope review. A commercial agreement for a piece of work is a different instrument from a support agreement, and one does not imply the other.",
          "If a service-level agreement were ever offered, it would be published with its scope, its measured period and its exclusions. Until then the accurate position is that enquiries are handled as availability allows, with no guaranteed response time attached to any of them.",
        ],
      },
      {
        heading: "What to include when you write",
        body: "A short, specific message is easier to answer than a long one, and the list below is the information that most often makes the difference.",
        items: [
          "The route or page your question concerns",
          "What you are trying to decide or do",
          "Whether the question is about the site, a service or a product",
          "Any status label you are asking about, quoted from the page",
          "Whether you have already read the page that seemed most relevant",
          "A preferred way to reply, if one matters to you",
        ],
        paragraphs: [
          "The question about which category the enquiry falls into is the most useful item, because it determines whether an answer exists at all. A site question is answerable today, a service question can lead to a scope review, and a product question may have no answer because nothing is released.",
          "Quoting a status label helps because the labels on this site have specific meanings. A question about what in development means can be answered precisely; a question about when a product will be available cannot be answered at all, because no date is published.",
          "There is no form to fill in and no required structure. The list is advice rather than a template, and a short message covering the first two items will usually be enough to get a useful reply.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes what can and cannot be answered. It does not establish a support service, a commitment or a route to product help.",
        paragraphs: [
          "It does not establish that support is available for any product. Engineering is in development, ZylCode is planned and Learn is an educational preview, so there is no released product to support.",
          "It does not establish a response time, a resolution or an escalation path. No service-level agreement exists, and none is implied by the existence of a contact route.",
          "It does not establish that an engineering judgement will be given. No sign-off is provided by message, and a question that needs one is directed to a scoped review instead.",
          "It does not establish a price, a lead time or a delivery date. Those follow a scope review and a written agreement, and no figure given in correspondence constitutes a quotation.",
        ],
        links: [
          ["Read the frequently asked questions", "/faq/"],
          ["Contact the site", "/contact/"],
          ["What the services are", "/services/"],
          ["How this site describes its claims", "/trust/"],
        ],
      },
    ],
  },
];

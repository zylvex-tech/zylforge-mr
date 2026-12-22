/**
 * Depth content for the three resource and media routes: `/resources/`,
 * `/videos/` and `/gallery/`.
 *
 * All three are component-rendered — `ResourceLibrary`, `VideosIndex` and
 * `GalleryPage` — and each rendered a short page whose visible text sat well
 * below the owner's floor. This module adds the long-form answer underneath
 * each component rather than restating it. The components own the collection
 * itself: the filterable list of published resources, the one film and its
 * classification read from the media ledger, and the filterable image grid.
 * The sections here own the questions those components raise and do not
 * answer: what may be published, what each asset is allowed to establish, and
 * what none of it establishes at all.
 *
 * Claim discipline matches the rest of the site. No product is released, so
 * there is no runtime capture, no product film and no delivered result to
 * describe. Every visual on the site is generated or editorial artwork, and
 * that is stated wherever an image is discussed. Nothing here claims a
 * certification, a conformance level, a client, a delivered result, a price,
 * a date, a user or download count, or a released capability, and no media
 * asset is named that is not already published on the route it belongs to.
 */
import type { PageContent } from "../types";

export const resourceRoutesDepth: PageContent[] = [
  {
    path: "/resources/",
    title: "What earns a place in this directory, and what does not.",
    eyebrow: "Resources · The directory and its publication bar",
    description:
      "How this resource directory is organised, the bar a lesson, guide or worksheet clears before it appears, why no file is offered before it exists, and what the directory does not establish.",
    status: "UNVERIFIED",
    action: "/docs/",
    sections: [
      {
        heading: "The question this directory answers",
        body: "This directory answers one question: where can a reader find a reviewed explanation of a specific engineering or fabrication idea? It is not a documentation index, a downloads page or a product manual, and the difference decides how it should be read.",
        paragraphs: [
          "A resource here is a short, self-contained explanation with a stated audience, a worked idea and a boundary. It is written to be read once and then used, rather than searched like a manual, and it assumes no particular tool. The reader it is written for is someone with a question about a method or a concept, not someone looking for a product's settings or a file to install.",
          "The documentation index answers a different question: how a described product is intended to work, what its current scope is and what it does not yet do. The two collections overlap in subject and not in purpose. A reader who needs the product's position rather than the underlying idea will not find it here, and should begin from the documentation route instead.",
          "A downloads page answers a third question: what can be obtained, in which version and for which platform. Nothing in this directory is a download and no file is offered from it. A reader looking for something to install should not start here, because nothing on this page can be taken away, opened elsewhere or used offline. A resource is read in the browser and left there.",
          "Keeping the three kinds of page apart stops a resource from quietly becoming a specification. An explanation of how to estimate a blank's mass is not a statement that any product performs that estimate, and the directory does not imply one anywhere. The separation is deliberate, and it is why a resource is written as an idea rather than as a procedure.",
        ],
      },
      {
        heading: "How the collection is grouped",
        body: "Entries are grouped by the subject a reader is trying to understand rather than by the product they might eventually use. The grouping is about the problem, not the tool.",
        paragraphs: [
          "Measurement and units holds the entries about estimating a quantity, locating a feature from an origin and reasoning about mass. These are the foundations that most of the other entries quietly assume a reader already has, and they are written to be usable on their own by someone starting from nothing. A reader who works through them will find the later entries easier to follow.",
          "Engineering fundamentals and CAD concepts hold the entries about why a shape, a model and a verified answer are three different things. They are written for a reader who has met the vocabulary already and now wants the reasoning behind it, rather than another definition to memorise. The distinction between those three things is the whole point of the group.",
          "Job Pack preparation and fabrication planning hold the entries about what a reviewer needs before a request can be scoped responsibly: materials, dimensions, quantities, inspection expectations and the decisions still open. They are written for someone who has a real task and needs to know what to gather before asking. The entries assume a task rather than a passing curiosity.",
          "Safety and inspection holds the entries about separating an output from the record that explains how it was produced and checked. Software development for engineering systems holds the conceptual entries about reviewable workflow. The grouping is a reading aid, not a taxonomy of a product, so a category name describes the subject of the entries inside it and makes no claim about any tool that shares its name.",
        ],
      },
      {
        heading: "Lessons, guides and worksheets: what each format is for",
        body: "Three formats are used here, and each suits a different kind of use. The format is part of what the entry promises a reader before they open it.",
        paragraphs: [
          "A lesson teaches one idea and carries a worked example with its units. It is written to be followed in order, and its value depends on the example being worked through rather than skimmed for the conclusion. A reader who skips the arithmetic has read about the method without practising it, which is not the same thing. The example is the lesson.",
          "A guide explains a process or a distinction without walking through a worked example. It is written for a reader who needs to understand how something fits together rather than to practise a calculation on a worked case. It assumes the reader will apply the reasoning themselves, to a problem the guide never sees. That makes it shorter and less concrete than a lesson.",
          "A worksheet is a checklist or a template. It is the shortest of the three formats and the most directly reusable, and it assumes the reader has a real task in front of them rather than a general interest in the subject. It is written to be filled in, not read from end to end, and it is of little use without a task to point it at.",
          "The format is stated on each entry so that a reader can tell, before opening it, whether they are being taught, briefed or handed a tool. Mixing the three under a single label would make the directory harder to use and each entry's promise vaguer. None of the three formats is a specification or a procedure for a released product.",
        ],
      },
      {
        heading: "Levels, time and prerequisites, read honestly",
        body: "Each entry carries a level, an estimated reading time and a prerequisite. All three describe the entry rather than measuring the reader who opens it.",
        paragraphs: [
          "The level is either Foundation or Intermediate. Foundation means the entry assumes no prior work on this site. Intermediate means it assumes an earlier entry or an equivalent idea, and it will be harder to follow without that grounding. Neither level is a statement about a reader's ability or their suitability for the subject. They describe the entry's starting point, nothing more.",
          "The time is an estimate of how long the entry takes to read and work through. It is not a measure of difficulty and not a promise that a task will be finished in that time. A twelve-minute lesson is twelve minutes of reading, not twelve minutes to a result, and the two should not be confused with each other by a reader planning work.",
          "The prerequisite names the entry or the idea the writer expects a reader to bring. It exists so that a reader can decide whether to start here or one step earlier, and it is written in plain terms rather than as an internal code. Where it names another entry, that entry is the shortest path to the grounding this one assumes throughout.",
          "Where a field is plainly wrong — a time that is far too short, a prerequisite that omits something the entry assumes throughout — that is a defect worth reporting through the route described near the end of this page. A reader who finds one is helping the next reader as much as themselves. The fields are meant to be accurate, not decorative.",
        ],
      },
      {
        heading: "The bar an entry clears before it appears",
        body: "An entry appears here only after a review that checks its units, its assumptions and its boundaries. The bar is about honesty rather than length.",
        paragraphs: [
          "Every worked example states its units and the assumptions it rests on. An estimate that silently picks a density, or a clearance that assumes a tolerance, is not publishable until the assumption is written where a reader can see it and judge whether it fits their own case. An unstated assumption is the most common way a worked example misleads.",
          "Every entry separates arithmetic from approval. A calculation can be checked and repeated; it does not approve a design, a part or a measurement. The entries are written so that those two things are never blurred into one, because a reader who mistakes the first for the second may act on it and treat a sum as a decision it was never meant to be.",
          "Every entry states its own boundary: what the idea covers and what it leaves out. An entry about tolerance ranges explains the arithmetic and then says plainly that it is not an inspection decision and does not replace one. The limit sits beside the claim rather than in a footnote a hurried reader will never reach. Proximity is the point.",
          "No entry carries an invented result, a fabricated figure or a benchmark. Where a number appears, it is an input to an example with its source stated, not a performance claim about any product, process or machine. A figure chosen to make an example tidy is presented as a choice rather than as a measurement, and the distinction is stated rather than left to the reader.",
        ],
      },
      {
        heading: "Why no PDF, dataset or download appears yet",
        body: "The directory is text on the web. It does not offer a file, and that is a decision rather than a missing feature waiting to be added.",
        paragraphs: [
          "A downloadable file is a published artefact with its own obligations: it has a version, a format, a size and a lifetime, and a reader is entitled to know all of those before taking it. None of that is recorded for a file that does not exist, and none of it can be inferred from the page that would offer it.",
          "The alternative — publishing a file simply so that the format exists — would put an unreviewed document into circulation under the site's name. That is precisely the kind of artefact this site's claim discipline is built to prevent from being created, because a file outlives the page that offered it and travels without its context. Once it is out, it cannot be recalled.",
          "Where a format would genuinely help, the intent is recorded rather than acted on prematurely. A worksheet that works as a web page is not improved by being a file, and a dataset that has not been checked is not a resource at all. The format should follow the need rather than the other way around. A format is a means, not a mark of quality.",
          "If a file is ever offered, it will arrive with its format, its version and its stated limits, and it will be listed on the downloads route rather than slipped into a directory of lessons. Until then the directory stays a reading list, and a reader should not expect to leave the page with anything but understanding. That is a limitation of the collection, stated rather than hidden.",
        ],
      },
      {
        heading: "How an entry is revised, corrected or withdrawn",
        body: "An entry is a document with a life, not a fixed page. It can be corrected, revised or taken down, and a reader is entitled to know which of those happened.",
        paragraphs: [
          "A correction fixes something that was wrong: a unit, a figure, a step or a sentence that overstated what the entry covers. A revision changes the entry because the underlying idea or its presentation has changed since it was written. The two are different, and a reader who notices a change is entitled to know which one occurred and why.",
          "Withdrawal is the strongest action and the least common. An entry is withdrawn when it cannot be corrected into something honest, or when it should not have been published in its current form at all. Withdrawal removes the entry rather than leaving a corrected version that still carries the shape of the original mistake. A corrected entry that was fundamentally wrong is still a mistake.",
          "A reader who finds an error is the most useful reviewer an entry can have, because the error has survived the internal review and reached someone who is actually using it. A report does not need to be technical to be acted on; describing what was wrong and where is enough for it to be understood and checked against the entry.",
          "No schedule is promised for a correction and no reviewer is named. What can be said is that a report describing what was wrong and where will be understood, and that an entry found to be misleading will be changed rather than defended. The directory does not display a revision history for each entry, so a reader should treat an entry as current only to the extent that nothing in it has visibly aged.",
        ],
      },
      {
        heading: "What this directory does not establish",
        body: "This directory lists explanations. It does not establish that a product works, that a reader has learned anything, or that the collection is complete.",
        paragraphs: [
          "It does not establish a released capability, a certification, a course completion or a qualification. Reading an entry confers nothing and certifies nothing, and no record of a reader's progress is kept on this site. Nothing here is a credential, and nothing here should be presented as one to anyone else. The directory is a reading list, not a course.",
          "It does not establish that any entry is free of error, current, or reviewed against an external standard. The internal review described above is a check for honesty and units, not an audit, and it does not certify the material. A reader who needs certainty beyond that should treat the directory as unreviewed by any outside party. No third party has checked it.",
          "It does not establish that the collection is complete or that its grouping is final. Categories and entries change as material is written, corrected or withdrawn, and an absence from the directory is not a statement that a subject is unimportant or that no explanation could be written for it. It records what exists, and it does not record what should.",
          "It does not establish that a resource and a product agree. An entry explains an idea in the abstract; whether a described product implements that idea is a separate question answered, if at all, on the documentation route rather than here. The two pages can be read together without either guaranteeing the other, and agreement between them is not established by either.",
        ],
        links: [
          ["Read the documentation index", "/docs/"],
          ["How evidence is described here", "/evidence/"],
          ["Read the site limitations", "/limitations/"],
          ["Answers to common questions", "/faq/"],
        ],
      },
    ],
  },
  {
    path: "/videos/",
    title: "Why this index holds one film, and what a product film would need.",
    eyebrow: "Films · Editorial classification and the missing product film",
    description:
      "What this film index actually holds, why the single clip is editorial rather than product footage, what a published film must carry, and what a genuine product film would have to record.",
    status: "UNVERIFIED",
    action: "/evidence/",
    sections: [
      {
        heading: "What this index contains, and its size",
        body: "This index holds the films that actually exist on this site, and nothing else. At present that is one editorial film, and no product film is among them.",
        paragraphs: [
          "The index is not a catalogue of everything that might be filmed. It is a list of clips that have been produced, reviewed and placed, and it grows only when another one clears that process and can be published honestly. A film that has been discussed but not made does not appear here as a forthcoming item. It is a list, not a wish.",
          "One clip is present: a parent-company brand film, classified as editorial material rather than as product evidence. It sets a tone and a position, and it shows no ZylForge operation being performed. Its scenes are composed rather than captured, and its caption states what it is at the point of viewing. The classification is not a formality; it is the film's meaning here.",
          "No runtime film of a product exists, because no product has been released and no build has been captured running. That is the plain reason the index is short, and it is stated rather than dressed up or filled with something that merely looks the part of a product film. The absence is the honest content of this page, not a gap in the list.",
          "A reader who arrives expecting a walkthrough will not find one here. The honest answer is that none has been made, and a page that implied otherwise would be the exact defect this route is written to avoid. An index that admits its size is more useful than one that hides it behind design, so the size is stated first.",
        ],
      },
      {
        heading:
          "Editorial footage and product footage are different kinds of record",
        body: "Two categories of film could appear here, and the difference between them decides what each may be used to support.",
        paragraphs: [
          "Editorial footage is made to communicate a position or a mood. It is composed, it is not captured from a running system, and it establishes nothing about a capability. The brand film on this page belongs to this category, and its classification follows from how it was produced rather than from how it looks to a viewer. It is a position piece, not a demonstration.",
          "Product footage is a recording of a released or in-development build being operated. It is captured from the running software, and it is the only kind of film that can be offered as evidence of operation. It shows a task being performed in a real session rather than a sequence assembled afterwards to illustrate one. The two are different in origin, not in polish.",
          "The categories are not a matter of quality. An editorial film can be beautifully made and a product film can be rough, and the classification follows from how the footage was produced rather than from how it looks to a viewer. A polished composition is not thereby a record of anything, and a plain one is not thereby suspect. The category is about origin.",
          "A viewer cannot tell the two apart by watching, which is why the classification is stated in the caption rather than left to inference. The label is part of the film, not commentary wrapped around it, and it is present wherever the film is shown. Nothing here blurs the categories, so no film reads as a record unless it genuinely is one.",
        ],
      },
      {
        heading: "Why no product film has been captured",
        body: "A product film requires something that does not yet exist: a build that can be run and recorded, with its version and platform noted alongside the footage.",
        paragraphs: [
          "Capturing a product film means operating the software on a known platform and recording the result. It requires the build to exist, to run, and to be identified by version and platform so that the footage can later be placed in context. Without those details the recording cannot be checked by anyone else. A clip without them is a curiosity rather than a record.",
          "It also requires the workflow to be decided in advance. A film that drifts through an interface without a stated task cannot be checked or reproduced, and it becomes an atmosphere piece rather than a record of anything. The task has to be chosen before the camera is started, not assembled afterwards from whatever happened to occur on screen. Otherwise the film illustrates rather than records.",
          "Because no product is released and the desktop work is in development, there is no installed build to record and no version to name. The slot for product footage stays empty rather than being filled with a stand-in that would read as a capture to anyone who did not already know better. An empty slot is a statement, not an oversight.",
          "The alternative — a rendered sequence, a composed interface or a motion graphic that resembles software — is exactly what the classification system exists to prevent from being read as a capture. None of those is used here, however convincing it might be to a viewer who was not told what they were looking at. This is a stated absence, not a delay with a date attached.",
        ],
      },
      {
        heading: "What a published film must carry",
        body: "A film placed on this site is published with a fixed set of companions. The footage alone is not the publication.",
        paragraphs: [
          "A poster frame is supplied so that the film has a still image before it plays and does not load its content unsolicited. The poster is a cover, not evidence, and it carries the film's classification with it. A viewer who never presses play should still be able to tell what the film is and what it is not. The poster carries that duty.",
          "Controls are exposed and the film does not autoplay. A reader decides whether to start it, and a page that starts a film on arrival has taken that decision away from the person it belongs to. The default state of every film here is paused and silent until a viewer chooses otherwise, and that default is deliberate. Nothing moves unasked.",
          "The caption states the classification, the source of the film and its stated limitation, so that a viewer knows what the film is and what it is not before watching. Here the caption is read from the media record rather than written afresh, so it cannot drift from the entry that governs publication. The record and the caption are the same statement.",
          "The record behind the film also carries a version and an approval position. Where those are still outstanding, the caption says so rather than implying that the film has cleared a review it has not yet cleared. A film without these companions is not publishable here, because footage alone cannot tell a viewer whether it shows a product, a mood or something else entirely.",
        ],
      },
      {
        heading: "Sound, captions and transcript",
        body: "Whether a film needs captions depends on whether it carries speech. The current film has no audio track, so no captions are required for it.",
        paragraphs: [
          "The web version of the brand film was prepared without an audio track. A film with no sound carries no spoken content, so there is nothing to caption and nothing to transcribe, and this page says as much rather than implying a transcript exists somewhere else or is on its way. The silence is a property of the file, not an omission.",
          "If narration or dialogue is added later, the obligation changes with it. Captions and a transcript would ship in the same change as the audio, so that a viewer who cannot hear the film is not left waiting for a later update that may or may not arrive. The three travel together or not at all, and that is the rule.",
          "A transcript is not only an accessibility measure. It is also how a viewer can check what a film says without watching it, which matters on a site where the words a film uses are themselves part of what it claims. A transcript makes a spoken claim checkable in text, without a player. It is the film's script, held separately.",
          "No transcript is offered for the current film because there is no speech to transcribe. Offering one would mean inventing content for a silent film, which is precisely the kind of artefact this site refuses to create. Where a future film carries speech, the caption and the transcript will be treated as part of it rather than as optional extras.",
        ],
      },
      {
        heading: "Motion, autoplay and reduced-motion",
        body: "A film that starts by itself is a source of motion a reader did not ask for. Nothing here plays without a decision to play it.",
        paragraphs: [
          "The film does not autoplay and it does not loop. A reader chooses to start it, and the page does not carry a background clip that moves while the surrounding text is being read. Motion is something a viewer opts into here rather than something the page imposes on arrival. The page is still until it is asked to move.",
          "Where a reader has asked their system to reduce motion, that preference is intended to be honoured. Decorative movement is not used to carry meaning here, and a film is never the only way a page communicates something. If a page could not be understood with the film removed, that would be a defect in the page rather than a feature of the film.",
          "Because the film requires a deliberate start, it does not impose motion on arrival. That matters most for a reader who is sensitive to movement, and it is the reason the default state is paused rather than playing. The choice to move belongs to the viewer, not to the page. A page should not animate at someone who did not ask it to.",
          "A film that must be started is also a film whose loading can be deferred, so the page does not fetch video content until it is asked to. A reader pays for the film only if they choose to watch it. These are implementation intentions rather than verified behaviours in every browser, and a page that plays when it should not is a defect worth reporting.",
        ],
      },
      {
        heading: "What a genuine product film would have to record",
        body: "If product footage is ever published here, it will carry the details that make it checkable. Footage without them is an atmosphere piece.",
        paragraphs: [
          "The build and its version would be named, so that a viewer knows which software was running. A film of an unnamed build cannot be reproduced and cannot be placed against a release, which makes it impossible for anyone to confirm what the footage actually shows or to repeat it later. The version is part of the footage's meaning, not an administrative extra.",
          "The platform and operating system would be recorded, because the same operation can behave differently elsewhere and a viewer cannot judge the footage without knowing where it came from. A recording made on one system is a recording of that system as much as of the software. Context is what makes a clip readable at all, and without it the footage is only a picture.",
          "The workflow shown would be stated step by step, so that the film reads as a demonstration of a task rather than a montage. A sequence without a stated task proves nothing about that task, and a viewer cannot tell whether the film shows a completed operation or a moment before one. The task is the unit of meaning, and a montage has no unit at all.",
          "The limits visible in the footage would be named alongside it, including anything the film does not show, and consent and rights would be settled for anything identifiable in the frame. A product film that shows a person, a customer's data or a third party's mark creates an obligation that has to be met before publication. A capture that hides its boundaries is more misleading than none.",
        ],
      },
      {
        heading: "What this film index does not establish",
        body: "This page describes an index and the standard behind it. It does not present the film as evidence of a capability.",
        paragraphs: [
          "It does not establish that any product works, that any operation was performed, or that any result was produced. The one film here is editorial, and it is labelled as editorial wherever it appears, so no viewer should read its scenes as a record of software running. Its subject is a position, not a capability. A viewer should keep that distinction in mind.",
          "It does not establish that a product film exists, will exist, or has a date. The slot is empty because there is no build to record, and no schedule is promised for one. A reader should treat the absence as the current state rather than as a gap about to close. No date is implied by its absence, and none should be inferred.",
          "It does not establish the runtime, resolution or file size of any film beyond what the player itself reports. No figure is stated here that a viewer could not verify by playing the film, and no measurement is offered that would have to be taken on trust. Where a figure is absent, it is absent on purpose rather than overlooked.",
          "It does not establish that the film and the text around it agree in every detail, and it does not establish that the index is complete or that it will grow. A caption states what a film is; it does not validate a claim made elsewhere, and a mismatch between the two is a defect worth reporting rather than a nuance to overlook.",
        ],
        links: [
          ["Browse the still-image gallery", "/gallery/"],
          ["Read the evidence standard", "/evidence/"],
          ["Read the site limitations", "/limitations/"],
          ["What a release record would show", "/releases/"],
        ],
      },
    ],
  },
  {
    path: "/gallery/",
    title: "The collection as it stands, and the capture it does not yet hold.",
    eyebrow: "Gallery · Visual studies, labels and limits",
    description:
      "What this collection of visual studies is, why every item is labelled as concept or editorial, what a genuine product capture would have to record, and why no image here is evidence of a capability.",
    status: "UNVERIFIED",
    action: "/evidence/",
    sections: [
      {
        heading: "What this collection is",
        body: "This is a collection of visual studies made for the site, not a portfolio of delivered work. It is grouped by subject so that a visitor can move between the kinds of image on show.",
        paragraphs: [
          "The items fall into a small number of subjects: engineering and geometry, learning and measurement, fabrication planning, programme direction, and the poster for the one editorial film. Each subject is represented by studies rather than by records, and the range of subjects reflects the pages the images accompany rather than a range of work done. It is a reading of the site, not of a portfolio.",
          "A visual study is made to accompany an explanation. It suggests the look of a workshop, a screen or a component so that a page has something to show, and it is composed rather than captured from anything real. It is closer to an illustration in a textbook than to a photograph of a laboratory. Its purpose is to set a scene, not to record one.",
          "The collection is not a showcase of results. Nothing in it was produced by operating software, measuring a part or visiting a site, and it is grouped so that a visitor sees the range of ideas rather than a range of achievements. A visitor looking for evidence of delivered work will not find it here. That is the collection's whole nature.",
          "The one thing the collection does not contain is a genuine product capture. No product has been released, so no screen of one has been recorded, and no image here stands in for such a record. This is the collection's most important property and it is stated plainly rather than implied, because a visitor should not have to infer it from the absence of anything.",
        ],
      },
      {
        heading: "Why every item is labelled, and what each entry records",
        body: "Each image carries a classification that says what kind of image it is, and each is listed with the details that make the label trustworthy. The label is part of the asset, not a note added around it.",
        paragraphs: [
          "The classifications used here are concept and editorial. A concept image illustrates an idea; an editorial image sets a tone. Neither is a record, and neither was produced by capturing anything at all. Only a genuine capture may appear as a product screenshot, and none is present in the collection. The two labels cover everything on show, and nothing sits outside them.",
          "The label matters because images persuade in a way text does not. A composed interface or a staged workshop reads as a description of a real thing unless the viewer is told otherwise, and most viewers will assume rather than check. A label removes the assumption before it can do any work. That is why it sits beside the image.",
          "Each item records what it is, where it came from, how it was produced and the date attached to that production. It also records a text alternative and a caption, so that the image can be read by someone who cannot see it and understood correctly by someone who can. An image with no recorded origin is not published here.",
          "Each item records a limitation: the boundary of what the image may be read as. For a concept image that boundary is that it depicts no running software and no delivered result of any kind. The label travels with the image wherever it is used, and a viewer who finds an image without a clear label has found a defect rather than a variation.",
        ],
      },
      {
        heading: "What a genuine capture would have to record",
        body: "A product capture is a different kind of asset from anything here, and it would have to be recorded before it could be shown. The requirements are stricter than for artwork.",
        paragraphs: [
          "The build and version the capture was taken from would be named, so that a viewer knows which software produced the screen and can place it against a release. A capture of an unnamed build cannot be reproduced, and a viewer has no way to tell what they are looking at or to repeat it. The version is part of the evidence.",
          "The platform, operating system and device would be recorded, because a screen can look identical across platforms and behave differently on each. Without that detail the capture cannot be reproduced or judged, and a viewer cannot tell whether what they see would happen on their own system. A screen is only as general as its context allows, and the context is what a viewer needs in order to judge it.",
          "The workflow shown would be described, so that the image reads as a step within a task rather than a detached screenshot. A frame without a stated task establishes less than it appears to, and it invites a viewer to assume the operation was complete when it may not have been. A frame alone is silent about the task it belongs to.",
          "The limits visible in the frame would be stated alongside it, including what the capture does not show, and consent and rights would be settled for anything identifiable. No capture would be published while a question about a person, a document or a third party's mark in the frame remained open, because those obligations belong to the people the frame contains.",
        ],
      },
      {
        heading: "The difference between artwork, a photograph and a capture",
        body: "Three kinds of image could appear in a gallery, and this collection holds only the first. The distinctions decide what an image can be used for.",
        paragraphs: [
          "Artwork is composed to illustrate an idea. It can be made quickly and it can be persuasive, and it establishes nothing beyond the idea it was made to suggest to a reader. It is the right kind of image for explaining a concept and the wrong kind for showing a result. Its value is explanatory, not evidential, and it should be read as a description rather than a proof.",
          "A photograph is a record of a real scene, taken at a place and a time. It carries its context with it — a location, a date, a rights position — and without those it is a picture of somewhere rather than a record of a specific place. A photograph without its context proves less than it appears to. The context is half the record.",
          "A capture is a recording of a running system. It is the only kind of image that can be offered as evidence of operation, and it is only useful when its build and its workflow are known. A capture without those details is a picture of a screen rather than a record of a task, and it says only that a screen looked a certain way.",
          "This collection contains artwork and one film poster, both of which are composed. It contains no photograph of a facility and no capture of software, and it does not present either kind of image under another's label. Keeping the three apart is what stops an illustration from becoming evidence by repetition, and a reused illustration is still an illustration wherever it appears.",
        ],
      },
      {
        heading: "Access, the enlarged view and the filters",
        body: "Browsing the collection should not be a barrier, and the controls that open an image or narrow the grid are part of how the gallery is read rather than an extra.",
        paragraphs: [
          "Each image can be opened from the keyboard as well as from the pointer, and the enlarged view closes on a key as well as on a click. A viewer who cannot use a pointer is not locked out of the collection, and the enlarged view returns focus to the item that opened it so that a keyboard user does not lose their place.",
          "The enlarged view carries the caption and the text alternative, because that is where a viewer is most likely to be looking closely. An enlarged image without its limit is more misleading, not less, so the label travels into the larger view rather than staying behind in the grid where it would be missed. Reading closely should not mean reading less of the truth.",
          "Image dimensions are reserved in the layout so that the grid does not shift as images load. A grid that jumps under a reader's cursor is a defect on any page, and a particular nuisance on a collection of images, because the item a viewer aimed at may have moved by the time they arrive. Reserved space prevents that, and it is a small courtesy that makes a large collection usable.",
          "The filters group images by subject and by kind, and they do not upgrade what any image is. Selecting a subject does not turn a concept image into a capture, and a filter that returns nothing is telling the truth about the collection rather than failing to find something that exists. Where the behaviour differs in a browser, that is a defect rather than a design choice.",
        ],
      },
      {
        heading: "Rights, consent and third-party marks",
        body: "No real person, facility or third-party mark is represented in this collection. That is a deliberate limit on what could be shown, not an accident of what was made.",
        paragraphs: [
          "A photograph of a real workshop, a real person or a real event would need consent and cleared rights before it could be shown. Those are obligations owed to other people, and they are not held for anything here. Where consent is absent, the image is withheld rather than used with a note attached to it. A note is not consent.",
          "A third party's logo, brand or document in a frame creates a problem even when the image was made for this site. Where an image carried a mark that could not be cleared, the image was not published in that form, and the mark was removed or the image was set aside rather than used anyway. The frame was not the place to argue about it.",
          "Where a study includes the name of the organisation's own initiative, that name belongs to this organisation rather than to a partner, and its presence is not evidence of a real programme, site or participant. A name in an illustration is part of the illustration, not a record of an event. It should be read as a label, not a citation.",
          "Generated studies avoid these problems by depicting no real place and no real person. That is one of the reasons a study is used where a photograph would be stronger, and it is a limit stated rather than hidden, because a visitor should know why the collection looks as it does. If a real image is ever shown, it will arrive with its location, its date and its rights position recorded.",
        ],
      },
      {
        heading: "Why an image is never evidence of a capability",
        body: "A visual can accompany a claim. It cannot establish one, and the collection is arranged so that no image is ever asked to.",
        paragraphs: [
          "An image shows what it shows. It cannot show that software works, that a part was made, that a measurement was taken or that a process ran, and reading one as proof of any of those is the mistake the labels exist to prevent. An image is a description of an appearance, not of an outcome. The two are easy to confuse and worth separating.",
          "This is true even of a genuine capture. A screenshot shows a moment on a screen; it does not show that the operation was correct, complete or reviewed, and a single frame cannot carry that weight on its own. A capture narrows the doubt rather than removing it, and it is evidence of appearance at most rather than of outcome.",
          "On a site that describes work in development, the temptation to let a convincing image stand in for a missing result is strongest. The collection resists that by keeping its images labelled and its empty slots empty, so that a visitor can see what is present and what is not. An empty slot is a fact; a stand-in would be a fiction.",
          "Where a page needs to establish something, it points at a record rather than an image. The evidence route explains the difference between a source, a test and a runtime capture, and it is the right place to look for proof. A viewer who sees an image used as though it were evidence has found a defect worth reporting, because the correct reading is that it illustrates an idea.",
        ],
      },
      {
        heading: "What this collection does not establish",
        body: "This page describes a collection of studies and the rules that govern it. It does not present any image as proof, and it makes no claim about a product.",
        paragraphs: [
          "It does not establish that any image here is a product screenshot, a numerical result, a customer document or a photograph of a real facility. Every item is labelled as artwork or editorial, which is the opposite statement, and the labels apply to the whole collection without exception. A visitor can rely on that reading throughout, and nothing on this page departs from it.",
          "It does not establish that a genuine capture exists or will be added, or when. The requirements for one are described here, and they are not reported as met. A reader should treat the absence of a capture as the current state rather than as a gap about to close. No date is implied by the requirement, and a reader should not supply one.",
          "It does not establish rights, consents or recorded origins for anything not yet shown. Those would be recorded when an asset is added, and they are absent today because no such asset has been added. Nothing here should be read as a position on material that is not in the collection. Silence about an absent image is not a clearance for it.",
          "It does not establish that the collection is complete or that every page which could carry an image does, and it does not establish that an image and the text beside it agree in every detail. Some slots are deliberately empty, and a caption describes an image without validating a claim made elsewhere. A mismatch between the two is a defect worth reporting.",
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
];

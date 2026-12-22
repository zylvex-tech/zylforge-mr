/**
 * Depth sections for the governance and AERI documentation articles.
 *
 * Five `/docs/` routes live here: the site-wide security position, the support
 * overview, the bug-report guide, the shared glossary and the AERI initiative
 * direction. Like `docs.ts`, these sections are attached to an article by slug
 * rather than carried in a `PageContent` entry, and they render after the
 * article's `concepts` and before its `Before you rely on this` list.
 *
 * The claim discipline is unchanged. Security, Support, the bug guide and the
 * glossary are concepts; AERI is a planned direction. None of them describes a
 * released build, so the prose stays at the level of the domain and of what a
 * published guide would have to contain. No certification, threat model, egress
 * audit, service level, response time, release, download, price or outcome is
 * asserted anywhere below, and the security article names the strong claims it
 * deliberately does not make rather than implying them.
 *
 * The closing section of every article carries `links`, so that a documentation
 * page ends with a next action instead of a dead end.
 */
import type { PageSection } from "../types";

export const governanceAeriDocs: Record<string, PageSection[]> = {
  "/docs/security/": [
    {
      heading: "Security described as boundaries rather than assurances",
      body: "A security page is only useful when it names where a boundary sits, because an assurance without a boundary cannot be checked.",
      paragraphs: [
        "A boundary is a place where something crosses from one side to another: a file read from disk, a request sent to a service, a credential presented to an operating system. Security writing names those places. Assurance writing skips them and describes a feeling about the product as a whole, which is why it reads easily and cannot be verified.",
        "This article takes the boundary view. It asks which parts of the work happen on a machine the user controls, which parts would contact something else, and what would have to be recorded before either statement could be relied upon. It does not describe a product as safe or unsafe, because those words belong to an assessment nobody has performed.",
        "The distinction is not pedantry. Two programs can share every dependency and behave identically, yet carry different exposure, because exposure is decided by which operations leave the machine rather than by what the software contains. Naming the operations is the whole of the work.",
      ],
      items: [
        "A boundary is a place where something crosses",
        "Name the crossing, not the product",
        "Assurance without a boundary cannot be checked",
        "Exposure follows operations, not dependencies",
      ],
    },
    {
      heading: "What a trust boundary is, in plain terms",
      body: "A trust boundary is the line between what an organisation controls and what it does not, and every security question sits on one side of it.",
      paragraphs: [
        "On the controlled side sit the things a developer can change: source, build configuration, the code that runs on a device. On the uncontrolled side sit the things they cannot: a network, a third-party service, an operating system, a file another person supplied. Most security questions are really questions about which side a given operation runs on.",
        "The line is not the same as the device. A program running on a laptop still crosses a boundary when it reads a file it did not create, because the contents of that file are not under the program's control. Crossing a boundary is normal; what matters is that the crossing is stated rather than assumed.",
        "Writing the line down allows a reader to ask a precise question. Instead of asking whether the product is secure, they can ask what happens at this crossing, under what conditions, and what is recorded when it goes wrong. A precise question has an answer; a general one does not.",
      ],
      items: [
        "Controlled side: what a developer can change",
        "Uncontrolled side: networks, services, foreign files",
        "The device is not the boundary",
        "A stated crossing can be questioned",
      ],
    },
    {
      heading: "Work that stays on the machine",
      body: "Work that runs entirely on a machine the user controls has a different exposure from work that contacts a service, and the difference is worth stating per operation.",
      paragraphs: [
        "A local operation reads and writes local resources. Its exposure is bounded by the permissions of the process and the sensitivity of what it touches: a drawing, a cache, a log, a licence file. None of that leaves the machine unless the operation is written to send it, and whether it is so written is a fact about the source.",
        "Local work is not automatically private, and this article does not claim that it is. A local operation can still write a diagnostic that a later step uploads, or read a file whose contents then appear in a shared report. The privacy of local work depends on the whole path, not on the first step of it.",
        "The useful statement about local work is therefore narrow: these operations read and write resources on the device, and a guide would name each one that does not. That is a claim about scope rather than a promise about behaviour.",
      ],
      items: [
        "Exposure bounded by process permissions",
        "Bounded by the sensitivity of what it touches",
        "Local is not the same as private",
        "The whole path decides, not the first step",
      ],
    },
    {
      heading: "Work that contacts something else",
      body: "An operation that contacts a service creates exposure that a local operation does not, and the documentation's job is to name those operations individually.",
      paragraphs: [
        "Contacting a service means an address is resolved, a request is sent and something is disclosed: at minimum that a request was made, and often the content of it. That disclosure is not a defect. It is the nature of the operation, and it becomes a problem only when it is not stated anywhere.",
        "The difficulty is that contact is easy to add and easy to overlook. A single call inside a library can send a request that no page describes, which is why an inventory of operations is more trustworthy than a description of a product. An inventory can be checked against the source; a description cannot be checked against anything.",
        "This site does not assert that any particular operation is local. It states the shape of the claim a reader should expect: for each operation that leaves the device, a name, a destination and a purpose. Where that inventory does not exist, the honest reading is that the boundary is unstated.",
      ],
      items: [
        "Contact discloses that a request was made",
        "Often it discloses the content too",
        "An inventory can be checked, a description cannot",
        "Unstated boundaries are the problem",
      ],
    },
    {
      heading: "Naming operations rather than describing the product",
      body: "A statement about a product as a whole cannot be checked, which is why the documentation prefers statements about individual operations.",
      paragraphs: [
        "The sentence that a product is offline feels informative and is nearly impossible to falsify. It does not say which operations exist, which of them are reachable, or what happens when a feature that needs a network is used. A reader cannot test it, and a developer cannot be held to it.",
        "The alternative is a list. Each entry names an operation, says whether it contacts anything, and states what it discloses if it does. Such a list can be compared against source, against a network capture, and against itself when the software changes. It is more work to write and far more useful to read.",
        "The documentation's convention follows from this. Where a fact about a single operation can be stated, it is stated narrowly. Where only a general claim is available, the general claim is treated as a warning sign rather than as a summary of the rest.",
      ],
      items: [
        "A whole-product claim cannot be falsified",
        "A list names operations one by one",
        "A list can be compared against source",
        "General claims are a warning sign",
      ],
    },
    {
      heading: "Credentials, secrets and where they sit",
      body: "Credentials are a boundary of their own, because a secret is only as safe as the place it is stored and the number of processes able to read it.",
      paragraphs: [
        "A credential is a value that grants access: a token, a key, a password. Its exposure is decided less by how it is transmitted than by where it rests. A key held in memory for the duration of one request has a different life from one written to a file that outlives the process that wrote it.",
        "Storage location is a design decision with visible consequences. A secret in a file can be copied, backed up and committed by accident. A secret in an operating-system store inherits that store's protections and its limitations. A guide would have to say which applies, rather than leaving the reader to guess.",
        "The documentation does not claim that secrets are handled correctly anywhere in this project, because that is a statement about behaviour and no build has been assessed. It states the questions a reader should ask of any tool that holds a credential on their behalf.",
      ],
      items: [
        "A credential's life is decided by where it rests",
        "Memory, file and system store differ",
        "A file can be copied or committed by accident",
        "State the store, not the intention",
      ],
    },
    {
      heading: "Demonstrated properties and recorded decisions",
      body: "A cryptographic seal demonstrates a mechanical property, while approval is a recorded human decision, and the two belong to different registers.",
      paragraphs: [
        "A digest, or a signature over a file, answers one question: is this the same artefact that was sealed? It answers that question well. It says nothing about whether the artefact is correct, whether a design is sound, or whether a process was followed, because those are not properties of the bytes.",
        "The confusion is common because both ideas produce a visible mark. A verified signature looks like a stamp of quality, and it is not one. It records that a specific person or process produced a specific set of bytes, and that those bytes have not changed since they were sealed.",
        "This site keeps the two apart deliberately. Integrity is a mechanical property that can be demonstrated by anyone with the right procedure; approval is a decision that must be attributed to a named person. Neither substitutes for the other, and offering the first is not the same as offering the second.",
      ],
      items: [
        "A digest answers one question only",
        "Unchanged is not the same as correct",
        "A signature records origin, not quality",
        "Approval is a human decision",
      ],
    },
    {
      heading: "Updates and supply as a boundary",
      body: "An update is a boundary crossing, because it replaces code the user already trusts with code they have not yet seen.",
      paragraphs: [
        "Every update asks a user to accept new code on the strength of an older decision. If the mechanism that delivers it can be redirected, the trust placed in the original decision is misplaced. That is why the update path is a security surface in its own right rather than an operational detail handled elsewhere.",
        "Describing it honestly requires naming the source of updates, the mechanism that verifies them, and the conditions under which an update would be refused. A guide that says only that updates are available has described a convenience and left the security question untouched.",
        "No update mechanism is asserted here. The point is that the topic cannot be skipped: a program that installs code from somewhere has a boundary there whether or not the documentation mentions it, and silence about a boundary is not the same thing as its absence.",
      ],
      items: [
        "An update replaces trusted code with unseen code",
        "Name the source and the verification",
        "State when an update is refused",
        "Silence is not absence",
      ],
    },
    {
      heading: "The website as a security surface",
      body: "The website is a surface in its own right, and its exposure is decided by what it loads rather than by what it says about itself.",
      paragraphs: [
        "A static site has a small surface: files served, scripts executed, resources fetched. The surface grows when a page embeds something from another origin, because that embed can observe the visit and the address it came from. Loading it at all is itself a disclosure.",
        "This site treats third-party embeds as a decision rather than a default. Where a map or a similar resource exists, the reasoning is that it should not load until the visitor asks for it, so that the disclosure is chosen rather than incidental to arriving on the page.",
        "A form is a related case. A form that prepares a draft in the browser and hands it to the user's own mail client does not transmit anything by itself, which is a different arrangement from a form that posts to a server. The distinction matters, and a reader should be able to tell which they are using.",
      ],
      items: [
        "A static site has a small surface",
        "An embed discloses the visit and its address",
        "Loading a third-party resource is a decision",
        "A browser-prepared draft is not a transmission",
      ],
    },
    {
      heading: "What a threat model would have to contain",
      body: "A threat model is a written account of what an attacker could do, and it is a prerequisite for any security statement stronger than a description of boundaries.",
      paragraphs: [
        "A threat model begins by naming what is worth protecting: a drawing, a credential, the integrity of a result. It then names who might want it and what access they would need. It continues by listing the ways those protections could fail, including the mundane ones such as a lost device or a shared account.",
        "Only after those steps does it make sense to discuss controls. A control that addresses no named threat is decoration. A control that addresses a named threat can be tested, and its residual risk can then be stated rather than left for the reader to infer.",
        "No threat model for this project has been published, and this article does not present one. It describes the document that would have to exist before a reader could reasonably treat any security claim on this site as more than a statement of intent.",
      ],
      items: [
        "Name what is worth protecting",
        "Name who would want it",
        "List the ways protection could fail",
        "A control without a threat is decoration",
        "State residual risk, do not imply it",
      ],
    },
    {
      heading: "What an egress audit would have to show",
      body: "An egress audit records what a running build actually sends, and it is the only kind of evidence able to support a claim about what leaves a device.",
      paragraphs: [
        "An audit of this kind observes traffic rather than reading source. It runs a build through its operations while recording network activity, then attributes each observed connection to the operation that caused it. The result is a list of destinations tied to actions rather than a general statement about the software.",
        "Its value is that it catches what reading source misses: a dependency that contacts a server, a background check, an update ping. Its limit is that it describes the build it was run against. A later revision can change the answer, which is why the audit is tied to a revision rather than to a product name.",
        "No such audit has been performed for this project, and the site says so rather than substituting a general reassurance. The absence is the honest state of affairs, and it is recorded as a limitation rather than treated as a gap to be filled with confident language.",
      ],
      items: [
        "Observe traffic, not source",
        "Attribute each connection to an operation",
        "Catches what source reading misses",
        "Describes a build, not a product name",
        "Tied to a revision",
      ],
    },
    {
      heading: "Claims this article does not make",
      body: "Certain security phrases are avoided here because they assert more than any available evidence supports, and stating that plainly is part of the discipline.",
      paragraphs: [
        "The article does not call the software air-gapped, because that word implies a physical or enforced separation that has not been demonstrated. It does not promise that data never leaves a device, because that is a claim about every operation and every future revision of the software.",
        "It does not offer a guarantee of no telemetry, because telemetry is an implementation property that would have to be established by inspection rather than assumed from a description. It does not claim any certification, because certifications are issued by external bodies against published standards, and no such body has been engaged.",
        "Avoiding these phrases is not modesty. Each of them is a strong claim with a specific meaning, and using one without the review behind it would mislead a reader who took the words at their ordinary strength. The correct treatment is to say that the claim is not made.",
      ],
      items: [
        "No air-gapped assertion",
        "No never-leaves-device promise",
        "No zero-telemetry guarantee",
        "No certification of any kind",
        "Say the claim is not made",
      ],
    },
    {
      heading: "Where a security question leads next",
      body: "The routes below connect this article to the data-handling boundary, the evidence position and the integration surfaces where boundaries become concrete.",
      paragraphs: [
        "Privacy and data handling is the companion article, because it describes what this website does with what a visitor types, which is a narrower and more checkable question than the trust model of a whole product.",
        "The evidence pages explain how a statement is graded on this site, and the integration routes describe surfaces where the boundary between programs is the subject rather than a side effect of some other feature.",
        "The trust page collects the site's handling position in one place, and reading it alongside this article shows how a narrow, checkable claim is written compared with a general assurance about a product as a whole.",
      ],
      links: [
        ["Privacy and data handling", "/docs/privacy/"],
        ["Trust", "/trust/"],
        ["Claim status", "/docs/evidence/claim-status/"],
        ["Inter-process communication", "/docs/developers/ipc/"],
      ],
    },
  ],

  "/docs/support/": [
    {
      heading: "Support as a discipline of answerable questions",
      body: "Support is the work of turning a vague problem into an answerable question, and most of that work happens before anyone replies.",
      paragraphs: [
        "A support request arrives as a symptom: something did not do what someone expected. An answerable question is a different shape. It names what was being attempted, what was done, what was expected and what was observed. The distance between the two is where support effort actually goes.",
        "This article describes that distance. It is not a service description, because no service level, response time or ticketing arrangement is published on this site. It is a guide to the information that makes a question answerable, which is useful whether or not a formal channel happens to exist.",
        "Framing support this way has a practical benefit. A reader who assembles the facts first often finds the answer without asking at all, because the act of writing down the steps and the expected result exposes the assumption that was wrong.",
      ],
      items: [
        "A symptom is not yet a question",
        "Name attempt, steps, expectation, observation",
        "The work happens before the reply",
        "Writing it down often answers it",
      ],
    },
    {
      heading: "Version, platform and the context of behaviour",
      body: "Behaviour belongs to a build in a context, so a report identifies both the revision and the environment it ran in.",
      paragraphs: [
        "Two people can describe the same problem in the same words and be describing different software. A product name does not distinguish them; a revision does. This is why the identifying facts come first, before the symptom and before the steps that led to it.",
        "Environment is the second half. It includes the operating system and its release, and any component the software depends on that carries its own version. A problem that appears on one combination and not another is a fact about the combination, and it cannot be seen until the combination is named.",
        "The documentation states this plainly because these are the cheapest facts a reporter can supply and the most expensive to reconstruct later. A missing revision turns a single exchange into a round trip, and round trips are what make a problem feel unsolvable.",
      ],
      items: [
        "A product name does not identify a build",
        "Revision first, symptom second",
        "Include the operating system release",
        "A missing revision costs a round trip",
      ],
    },
    {
      heading: "Expected and observed are two statements",
      body: "A question becomes answerable when the expectation and the observation are written as two separate statements rather than blended into one complaint.",
      paragraphs: [
        "The expectation is what the reporter believed should happen and why. The observation is what the software did, described without interpretation. Blending them produces a sentence such as 'it fails to save correctly', which contains an expectation and a judgement but no observable fact about what occurred.",
        "Separating them allows a reader to test the expectation on its own. Sometimes the expectation is right and the behaviour is wrong, which is a defect. Sometimes the expectation is mistaken, which is a documentation gap. Both are worth knowing, and neither can be distinguished while the two are merged together.",
        "Writing the expectation explicitly also makes the account useful later. When the behaviour changes, the same pair of statements shows what changed and whether the change was intended, without anyone having to reconstruct the original intent from memory.",
      ],
      items: [
        "Expectation: what should happen, and why",
        "Observation: what happened, without judgement",
        "Merged statements cannot be tested",
        "A wrong expectation is a documentation gap",
      ],
    },
    {
      heading: "The smallest case that still fails",
      body: "A reduced case is more valuable than a large one, because it isolates the failure instead of burying it in unrelated detail.",
      paragraphs: [
        "A reporter usually meets a problem in the middle of real work, where the steps are numerous and the data is large. Reproducing that is expensive. Reducing it, by removing steps and inputs until the failure stops, produces something small enough to describe completely and cheap enough for someone else to try.",
        "Reduction also clarifies the problem for the reporter. When a case is stripped back, the step that matters becomes visible and the steps that were incidental fall away. A reporter who reduces a case often discovers that the failure depends on something they had not considered part of the problem at all.",
        "The reduced case is the artefact a question is built around. It is what another person follows to see the same thing, and its size is the difference between a question that can be checked in minutes and one that cannot be checked at all.",
      ],
      items: [
        "Reduce until the failure stops",
        "Small enough to describe completely",
        "Reduction exposes the step that matters",
        "The reduced case is the artefact",
      ],
    },
    {
      heading: "Where explanation ends and accountability begins",
      body: "A support exchange can explain and reproduce, but it cannot carry the accountability of certifying a design, approving a drawing or validating a result.",
      paragraphs: [
        "Those three acts are engineering accountabilities. Certification of a design, approval of a drawing and validation of a result are decisions that carry professional responsibility, and they belong to the people accountable for the artefact rather than to whoever answered a question about the software.",
        "The distinction protects both sides. A user who asks support to approve a drawing is asking for something no support arrangement can legitimately give, and a support function that appeared to give it would be creating a liability rather than resolving a problem.",
        "What a support exchange can do is narrower and still useful: explain how a feature is intended to work, describe what a result does and does not cover, and help a reporter turn a symptom into a reproducible case. Those are questions about the software, and they can be answered without touching accountability for the design.",
      ],
      items: [
        "Certification is an engineering decision",
        "Approval carries professional responsibility",
        "Explaining is not approving",
        "The narrower answer is still useful",
      ],
    },
    {
      heading: "A defect, a limitation and a misunderstanding",
      body: "Not every surprising outcome is a defect, and separating the three kinds of surprise is what stops a question from being misrouted.",
      paragraphs: [
        "A defect is behaviour that contradicts the software's stated intent. A limitation is behaviour the software never claimed to support, disclosed or not. A misunderstanding is behaviour that matches the intent while differing from the reporter's expectation. Each of the three has a different remedy.",
        "They are distinguished by the same question: what did the documentation say this would do? If it said one thing and the software did another, that is a defect. If it said nothing, the gap is a limitation or a documentation problem. If it said the right thing and the reporter read it differently, no code needs to change.",
        "A question that states its own reading of the intended behaviour makes this classification possible without a second exchange. The reading does not need to be correct; it needs to be explicit, so that the person answering can see where the expectation came from.",
      ],
      items: [
        "A defect contradicts stated intent",
        "A limitation was never claimed",
        "A misunderstanding matches intent",
        "State your reading of the intent",
      ],
    },
    {
      heading: "Channels that do not exist yet",
      body: "This site publishes no bug tracker and commits to no acknowledgement or response time, and saying so is more honest than implying otherwise.",
      paragraphs: [
        "A tracker is not a form; it is a promise that a report will be stored, indexed and revisited. Without one, a report arrives as a message and lives wherever that message lives. The difference matters to a reporter deciding whether a detailed account is worth writing in the first place.",
        "Response time is a related commitment. A published figure creates an expectation that must be staffed, and an unpublished one creates an ambiguity that a reporter should know about in advance. This article states the absence rather than filling it with reassurance it cannot support.",
        "The absence is a limitation rather than a policy choice dressed up as one. It means the practical route for a report today is the contact route published elsewhere on this site, and that a reporter should keep their own copy of anything they send, because no system will hold it for them.",
      ],
      items: [
        "A tracker is a promise, not a form",
        "No tracker is published",
        "No response time is committed",
        "Keep your own copy of what you send",
      ],
    },
    {
      heading: "What a support process would have to state",
      body: "A published support process would have to name its channel, its scope, its tracking and its limits before a reader could rely on it.",
      paragraphs: [
        "It would name the channel a report should use and say what happens to a report once it is received. It would state which kinds of question fall inside its scope, such as software behaviour, documentation gaps and reproduction help, and which fall outside, such as design approval or manufacturing decisions.",
        "It would describe how a report is tracked and what a reporter can expect to see as a result. It would state the response commitment or state plainly that none is offered, because both of those are answers and only silence is not.",
        "It would also describe routing: what happens when a report is a security concern rather than a usage question, and where such a report should go instead. The list is given here as a standard for what a process would have to contain, not as a description of a process that exists.",
      ],
      items: [
        "Name the channel and its scope",
        "Say what happens to a report",
        "State the commitment, or state its absence",
        "Describe where a security report goes",
      ],
    },
    {
      heading: "Answering your own question first",
      body: "The documentation is written so that a reader can answer many support questions without asking, which is the cheapest form of support there is.",
      paragraphs: [
        "A question that can be answered by reading is a question that never needs a channel. That is why the documentation states its limits as plainly as its content: a reader who knows what a page does not cover is less likely to mistake a gap for a fault in the software.",
        "The glossary exists for a related reason. Many support questions are really vocabulary disagreements, where a reporter and a reader are using the same word for different things. Fixing the vocabulary in one place removes a whole class of question before it is ever asked.",
        "This is not a substitute for support, and it is not presented as one. It reduces the number of questions that need a person, which leaves the person available for the questions that genuinely do.",
      ],
      items: [
        "A read answer needs no channel",
        "Stated limits prevent false alarms",
        "Shared vocabulary removes a class of question",
        "Fewer questions, better attention",
      ],
    },
    {
      heading: "Reporting a security concern",
      body: "A security concern is a different kind of report from a usage problem, and it needs a different route and a different level of care.",
      paragraphs: [
        "A usage problem can be described in the open. A security concern often cannot, because describing it may disclose the weakness to someone who would use it. That asymmetry is why security reports are handled separately wherever a process exists to handle them.",
        "A useful security report states the affected surface, the conditions needed to trigger the issue, and the impact as the reporter understands it. It avoids publishing the details widely and avoids including real credentials or customer material, which are a liability rather than evidence.",
        "This site does not publish a security contact or a disclosure process, and it does not claim one exists. What it can say is that a report of this kind should be routed carefully rather than posted, and that the absence of a published route is itself a gap a reader should know about.",
      ],
      items: [
        "A security report is not a public report",
        "State surface, conditions and impact",
        "Do not include real credentials",
        "No disclosure process is published",
      ],
    },
    {
      heading: "When a question is really engineering work",
      body: "Some questions arrive as support requests and are in fact engineering work, and recognising that early saves both sides a wasted exchange.",
      paragraphs: [
        "A question about whether a design will hold under load, whether a tolerance is achievable, or whether a drawing is complete is not a question about software. It is a question about an artefact, and answering it requires engineering judgement applied to that artefact rather than knowledge of a user interface.",
        "The same is true of manufacturing questions. Whether a feature can be produced, and at what cost, depends on the process chosen and the material involved, which is a scoping exercise rather than a lookup of a documented fact.",
        "The documentation's role in these cases is to route rather than to answer. It points a reader towards the service description, which explains how such work is scoped in writing, instead of leaving them to conclude that no route exists.",
      ],
      items: [
        "Some questions are about the artefact",
        "Engineering judgement is not a lookup",
        "Manufacturing depends on process and material",
        "Route the question, do not improvise",
      ],
    },
    {
      heading: "Language, tone and the person asking",
      body: "A support exchange is written for a person who is already frustrated, and the writing should reduce that rather than add to it.",
      paragraphs: [
        "A reporter makes contact because something did not work. They may have lost time, and they may be unsure whether the problem is theirs. Writing that begins by implying the reporter made a mistake adds to the cost of asking, and a reader who expects to be blamed reports less often and less fully.",
        "The documentation's convention is to state the facts of a limitation without treating it as anyone's fault. A limitation is a property of the software at a revision, and describing it that way keeps the exchange about the artefact rather than about the person who encountered it.",
        "Plain language serves the same end. A reporter should not have to learn the internal vocabulary of a product in order to describe a problem, which is another reason the glossary defines terms in ordinary words rather than in the language of the implementation.",
      ],
      items: [
        "The reporter has already lost time",
        "Describe the limitation, not the fault",
        "Plain words lower the cost of asking",
        "A blamed reporter reports less",
      ],
    },
    {
      heading: "Where a support question leads next",
      body: "The routes below take a reader from this overview to the report guide, the short answers and the direct contact route.",
      paragraphs: [
        "The bug-report article is the practical companion to this one, because it sets out the facts that make a report reproducible and explains what a vague account cannot convey to a reader.",
        "The support FAQ answers the questions this documentation raises most often in short form, and the glossary fixes the vocabulary that many of those questions turn on, so that a reporter and a reader can be sure they mean the same thing.",
        "The contact route is where a report goes while no tracker exists, and a reader should treat it as a message rather than a stored record, keeping their own copy of anything they send.",
      ],
      links: [
        ["Report a problem", "/docs/support/report-a-bug/"],
        ["Support FAQ", "/docs/support/faq/"],
        ["Glossary", "/docs/glossary/"],
        ["Contact", "/contact/"],
      ],
    },
  ],

  "/docs/support/report-a-bug/": [
    {
      heading: "A report is a reproducibility record",
      body: "A bug report is a reproducibility record first and a complaint second, and it is judged by whether someone else can see the same thing.",
      paragraphs: [
        "The purpose of a report is not to describe a feeling about the software. It is to give another person everything they need to reach the same outcome, so that the outcome can be examined rather than taken on trust. A report that cannot be reproduced cannot be investigated, only believed or doubted.",
        "This reframing changes what belongs in a report. Facts that help someone reach the same state are essential; opinions about quality are not. The record is the deliverable, and its completeness is what decides whether the problem can be worked on at all.",
        "It also explains why a report is worth writing carefully even when no tracker exists. A reproducibility record is useful to its author, who can retest against a later revision, and to anyone else who encounters the same behaviour and searches for it.",
      ],
      items: [
        "Reproduction is the purpose",
        "Facts that reach the same state",
        "Opinions are not part of the record",
        "Useful to author and to others",
      ],
    },
    {
      heading: "Revision and environment as identifying facts",
      body: "A report identifies the software by revision and the surroundings by environment, because behaviour belongs to a build in a context.",
      paragraphs: [
        "The revision names the exact state of the software. A version label may be enough if it is unambiguous, but a revision identifier is better, because it cannot be confused with a similar build. Where a report must be matched to behaviour later, the revision is the only reliable handle.",
        "The environment describes everything around the software that could affect the outcome: the operating system and its release, the hardware where it matters, and any component carrying its own version. A behaviour that appears in one combination and not another is a fact about the combination.",
        "Together these two facts allow a reader to decide whether a report applies to them before reading further. That is a small convenience with a large effect, because it stops a reader from spending time on a problem that cannot occur in their situation.",
      ],
      items: [
        "Revision names the exact state",
        "Environment describes the surroundings",
        "Behaviour belongs to a build in context",
        "Let a reader rule themselves out early",
      ],
    },
    {
      heading: "Reducing to the smallest failing case",
      body: "The smallest case that still fails is the centre of a good report, because it isolates the behaviour from everything incidental around it.",
      paragraphs: [
        "A reporter meets a problem inside real work, where many steps precede it and much data surrounds it. That setting is a poor basis for a report, because a reader cannot tell which of the many steps is responsible. Reducing the case removes steps until the behaviour changes, which reveals the ones that matter.",
        "Reduction is iterative and need not be perfect. Removing an input, retrying, and noting whether the behaviour persists is enough to narrow the case. A report can include both the reduced case and a note about what was removed, which is often as informative as the final version.",
        "The reduced case is also the cheapest thing to send. A large dataset and a long sequence cost effort to transmit and to reproduce; a small case can be followed in a minute. The smaller the case, the more likely someone will actually try it.",
      ],
      items: [
        "Real work is a poor basis for a report",
        "Remove steps until behaviour changes",
        "Reduction need not be perfect",
        "Small cases get reproduced",
      ],
    },
    {
      heading: "Steps another person can follow",
      body: "Steps must be written for someone who has not seen the screen, because a step that assumes context is a step that cannot be followed.",
      paragraphs: [
        "A reporter knows their own setup, so it is easy to omit the step that seemed obvious. The test is whether a person starting from a clean state could reach the same point by following the list alone. Anything assumed, such as a file already open or a setting already changed, belongs in the list or in a stated precondition.",
        "Order matters, and so does granularity. A step that combines several actions hides the one that fails. Splitting a combined step into its parts is often what turns an unreproducible account into a reproducible one.",
        "Where a step depends on specific data, the report should describe the data well enough to recreate it: its shape, its size, and the feature of it that seems relevant. The data itself is often confidential, and describing it is the alternative to sending it.",
      ],
      items: [
        "Write for someone who has not looked",
        "State preconditions explicitly",
        "One action per step where it matters",
        "Describe data rather than sending it",
      ],
    },
    {
      heading: "Expected and observed, kept apart",
      body: "The expectation and the observation should appear as two labelled statements, so that a reader can examine each one on its own.",
      paragraphs: [
        "The observed result is a description of what happened, written without interpretation: the message that appeared, the value that was produced, the step at which the process stopped. The expected result is what the reporter believed should happen, together with the reason for that belief.",
        "Keeping them apart lets a reader test the expectation separately from the behaviour. If the expectation rests on a documented statement, the report points at a defect. If it rests on an assumption, the report points at a documentation gap. Merging the two hides which case applies.",
        "The reason for the expectation is as useful as the expectation itself. A report that says a save was expected because the page describes a save is stronger than one that says a save was expected, because the second leaves the reader guessing where the belief came from.",
      ],
      items: [
        "Observed: what happened, uninterpreted",
        "Expected: what should happen, and why",
        "Test the expectation separately",
        "Cite the source of the expectation",
      ],
    },
    {
      heading: "Raw output beats a description of it",
      body: "Diagnostic output should be included as it was produced, because a summary of an error is a second-hand account of a fact.",
      paragraphs: [
        "An error message, a log line or a diagnostic report carries details that a paraphrase loses: an identifier, a path, a state, a sequence. A reporter who writes that it gave an error about the file has replaced a searchable string with a description that cannot be searched.",
        "Raw output is also checkable. A reader can compare the text against a known message, recognise a familiar failure and skip a step. A description of the same output cannot be compared against anything, so the reader must take it on trust and start again from the beginning.",
        "The caveat is disclosure. Raw output can contain paths, user names or identifiers that a reporter would rather not publish. The right response is to redact the sensitive parts and say that redaction occurred, rather than to replace the whole output with a summary.",
      ],
      items: [
        "Include output as produced",
        "A paraphrase loses searchable detail",
        "Raw text can be compared and recognised",
        "Redact, then say you redacted",
      ],
    },
    {
      heading: "Why a vague report cannot be acted on",
      body: "A report that says only that something does not work gives a reader nothing to reproduce, nothing to compare and nothing to fix.",
      paragraphs: [
        "Without a revision, a reader cannot know which software is involved. Without steps, they cannot reach the state. Without an observation, they cannot tell what happened. Without an expectation, they cannot tell what should have happened instead. Each missing fact removes a question the report could have answered.",
        "The result is not a bad report so much as an unfinished one. It is the beginning of a conversation rather than the record that would let someone work alone. The difference in cost is a round trip for each missing fact, which is why the same account written carefully is worth several written quickly.",
        "This is not a criticism of the reporter, who may be frustrated and short of time. It is an argument for a template. A short list of required fields turns a vague account into a reproducible one without requiring the reporter to know in advance which facts matter.",
      ],
      items: [
        "Each missing fact costs a round trip",
        "A vague report is unfinished, not bad",
        "It starts a conversation instead of ending one",
        "A template removes the guesswork",
      ],
    },
    {
      heading: "A defect is not the only explanation",
      body: "A report should leave room for explanations other than a defect, because the most useful outcome is the correct one rather than the most serious one.",
      paragraphs: [
        "An unexpected result can come from a defect, from a limitation that was never claimed, from a misunderstanding of the intent, or from the environment. A report that insists on a defect forecloses the other three and can send a reader looking in the wrong place.",
        "Stating what the reporter checked makes the alternatives visible. If the documentation was consulted and said one thing, that supports a defect. If no documentation covers the case, that supports a limitation or a gap. Recording the check is more valuable than asserting the conclusion.",
        "A reader who can see the reporter's reasoning can disagree productively. They can explain why the expectation does not hold, or confirm it and treat the behaviour as a defect. Either outcome resolves the report, which is the point of writing one.",
      ],
      items: [
        "Defect, limitation, misunderstanding or environment",
        "Do not insist on the most serious cause",
        "Record what you checked",
        "Resolution is the goal, not vindication",
      ],
    },
    {
      heading: "What not to send",
      body: "A report should describe a problem rather than attach the material that provoked it, because there is no approved channel for confidential content.",
      paragraphs: [
        "Drawings, models and customer geometry are often the very thing that triggers a problem, and they are also the thing least suitable to send through an unverified route. This site publishes no upload path and no approved secure channel, so a report should describe the geometry rather than include it.",
        "The same applies to credentials. A token, a key or a password included in a report is a live liability, and a report is not the place to demonstrate that a secret caused a failure. Naming the kind of secret involved is enough to describe the condition.",
        "Where a description is genuinely insufficient, the right response is to ask for a channel before sending anything, not to send first and ask afterwards. The cost of waiting is a delay; the cost of sending to the wrong place may be permanent.",
      ],
      items: [
        "Describe geometry, do not attach it",
        "Never include credentials",
        "Name the kind of secret, not its value",
        "Ask for a channel before sending",
      ],
    },
    {
      heading: "Testing the report before sending it",
      body: "A report should be tested by attempting the reproduction from the written steps alone, because that is exactly what the reader will do.",
      paragraphs: [
        "The test is simple: start from a clean state, follow only what the report says, and see whether the same behaviour appears. If it does, the report is reproducible. If it does not, a step was assumed or an input was omitted, and the report still needs work.",
        "This step is often skipped because the reporter already knows how to reach the problem. But knowing is exactly what the reader does not have, so the report must carry the knowledge rather than rely on it. Following your own steps as a stranger is the way to find what you left out.",
        "The effort is small compared with its value. A report that has been self-tested once arrives complete, needs no clarifying exchange, and can be worked on immediately. A report that has not been tested transfers that effort to whoever reads it first.",
      ],
      items: [
        "Reproduce from the written steps alone",
        "If it fails to reproduce, revise the report",
        "Carry the knowledge, do not assume it",
        "Self-testing transfers effort once",
      ],
    },
    {
      heading: "What a tracker would have to record",
      body: "A bug tracker would have to record more than a description, and stating what it would hold clarifies what a report must supply.",
      paragraphs: [
        "It would hold the revision the report was filed against, the environment, the reproduction steps and the two results. It would hold the reporter's account separately from the investigation, so that later findings do not overwrite what was originally observed.",
        "It would hold a state that changes over time: open, reproduced, resolved, closed, or a refusal with a reason. The state is what turns a pile of reports into something a reader can search, and its vocabulary would have to be defined rather than left to convention.",
        "It would hold a link between a report and the change that addressed it, so that a later reader can see what happened without reconstructing the history. No such tracker is published for this project, and the list describes what one would have to contain rather than one that exists.",
      ],
      items: [
        "Revision, environment, steps, results",
        "Keep the report separate from the investigation",
        "A defined state vocabulary",
        "Link a report to the change that addressed it",
      ],
    },
    {
      heading: "Filing a report with no tracker",
      body: "While no tracker exists, a report is a message, and a reporter should write it so that it stands alone and keeps a copy.",
      paragraphs: [
        "A message has no state and no search index. It arrives, it is read, and it lives in a mailbox. That does not make it useless; it makes it self-contained. The report should carry everything a reader needs, because there is no second page to consult and no record to update later.",
        "Keeping a copy is part of the practice. If the behaviour is addressed in a later revision, the reporter needs the original account to retest against. If the report is never answered, the copy is still a record that the problem was observed, with the facts needed to describe it again.",
        "This arrangement is a limitation rather than a workflow, and it is stated as one. A published tracker would change the practice; until then, the useful habit is to write as though no one will ask a follow-up question, because often no one can.",
      ],
      items: [
        "A message has no state or index",
        "Write it to stand alone",
        "Keep a copy to retest against",
        "The limitation is stated, not hidden",
      ],
    },
    {
      heading: "Where a report goes next",
      body: "The routes below connect the report itself to the support overview, the direct contact route and the methods this site uses to describe evidence.",
      paragraphs: [
        "The support article is the companion to this one, because it explains what a question needs before it can be answered and what a support arrangement cannot decide on a user's behalf.",
        "The contact route is where a report goes while no tracker exists, and the evidence pages explain how a claim is tied to a revision and an observed result, which is the standard a report is trying to meet.",
        "The glossary defines the words a report turns on, such as revision, artefact and evidence, so that a reporter and a reader can be sure they mean the same thing by them.",
      ],
      links: [
        ["Support", "/docs/support/"],
        ["Contact", "/contact/"],
        ["Test methods", "/docs/evidence/test-methods/"],
        ["Glossary", "/docs/glossary/"],
      ],
    },
  ],

  "/docs/glossary/": [
    {
      heading: "Why the documentation fixes its vocabulary",
      body: "A shared vocabulary is what lets two readers disagree about a claim without first disagreeing about what the words mean.",
      paragraphs: [
        "Many technical disagreements are vocabulary disagreements in disguise. Two people use the same word for slightly different things, argue past each other, and part without having tested either position. Fixing the sense of a term in one place removes that failure mode before it starts.",
        "This glossary does not attempt to define the whole language of engineering. It defines the terms this documentation uses precisely, and for each one it says which sense is meant where a term is used loosely elsewhere. That second part is often the more useful of the two.",
        "The entries are grouped rather than listed alphabetically, because terms belong with the terms they are used alongside. A reader looking up tolerance will find fit nearby, which is the term that gives tolerance its meaning in practice.",
      ],
      items: [
        "Disagreements are often vocabulary disagreements",
        "Fix the sense in one place",
        "Say which sense is meant",
        "Group terms by use, not alphabet",
      ],
    },
    {
      heading: "Requirement, model and sketch",
      body: "A requirement states what must be true, a model is a representation of a design, and a sketch is the earliest working form of that representation.",
      paragraphs: [
        "A requirement is a statement of what an artefact must do or be, expressed so that it can be met or missed. It is not a preference and not a wish; a requirement that cannot be tested is a requirement that has not yet been written. Requirements are the standard against which a design is judged.",
        "A model is a representation of a design, held in a form that can be examined and changed. The word is used loosely elsewhere to mean a physical prototype or a simulation; here it means the representation, which may be geometric or otherwise. A model is not the artefact, and confusing the two is a common source of overconfidence.",
        "A sketch is the earliest working form of a model: a representation of intent, made before the design is settled. It is not a drawing, which is a formal communication of a finished design, and it is not a rough draft of one. A sketch is where constraints are discovered, and a drawing is where they are recorded.",
      ],
      items: [
        "Requirement: what must be true, testably",
        "Model: a representation, not the artefact",
        "Sketch: an early form of intent",
        "A sketch discovers, a drawing records",
      ],
    },
    {
      heading: "Constraint and degree of freedom",
      body: "A constraint removes a possibility from a model, and a degree of freedom is a possibility that remains after the constraints are applied.",
      paragraphs: [
        "A constraint is a rule a model must satisfy: a distance fixed, an angle held, two features kept parallel. Each constraint removes some configurations from the set the model could otherwise take. A model with no constraints can be anywhere, which is another way of saying it is not yet defined.",
        "A degree of freedom is a direction in which a model can still change while satisfying its constraints. Counting them is a way of asking whether a design is fully defined: a model with remaining degrees of freedom can move, and a model with none is fixed. Over-constraining is the opposite problem, where rules contradict each other.",
        "The two terms are useful together because they describe the same situation from opposite sides. Adding a constraint reduces the degrees of freedom by one or more, and a designer who cannot say which freedom a constraint removes does not yet know what the constraint does.",
      ],
      items: [
        "A constraint removes configurations",
        "A degree of freedom is what remains",
        "Zero freedoms means the model is fixed",
        "Over-constraint is contradiction",
      ],
    },
    {
      heading: "Tolerance and fit",
      body: "Tolerance is the variation a design permits, and fit is what happens when two toleranced parts are brought together.",
      paragraphs: [
        "A tolerance is the amount by which a dimension may vary and still be acceptable. It is a property of the design, chosen to suit a purpose, not a property of a manufacturing process. A tight tolerance is a statement that the design needs precision, and it carries a cost whether or not that cost has been considered.",
        "A fit describes the relationship between two parts that meet: whether they are intended to move, to hold or to be pressed together. Fit is where tolerance becomes a design decision rather than a number, because the same two tolerances can produce a loose or a tight fit depending on the dimensions they apply to.",
        "The pair is defined together because neither is complete alone. A tolerance without a fit is a number without a purpose, and a fit without tolerances is an intention without a means of achieving it. The glossary keeps them adjacent for that reason.",
      ],
      items: [
        "Tolerance: permitted variation, a design choice",
        "Fit: how two toleranced parts meet",
        "Fit turns tolerance into a decision",
        "Neither is complete alone",
      ],
    },
    {
      heading: "Assembly as a frame for parts",
      body: "An assembly is a set of parts placed relative to one another, and its subject is the relationships between them rather than the parts themselves.",
      paragraphs: [
        "An assembly is not a collection. It is a collection with placement: each part located in a shared frame and related to the others by stated conditions. The relationships, whether coincident, offset or aligned, are the content of the assembly, and the parts are what those relationships relate.",
        "This is why assembly errors are usually placement errors rather than shape errors. A part can be correct in its own right and wrong in the assembly, because the error lives at the boundary between the part and the frame it was placed in. The individual part cannot reveal it.",
        "The word is used loosely elsewhere to mean any group of components. Here it means a model with a shared frame and stated relationships, which is what allows an assembly to be checked rather than merely viewed.",
      ],
      items: [
        "A collection with placement",
        "Relationships are the content",
        "Assembly errors are placement errors",
        "A shared frame allows checking",
      ],
    },
    {
      heading: "Revision and artefact",
      body: "A revision is a named state of something, and an artefact is a named thing that can be identified, stored and compared.",
      paragraphs: [
        "A revision identifies a specific state of a document, a model or a piece of software, so that a statement about it can be tied to something that will not change underneath it. A revision is what makes a claim checkable later, because it says which state the claim was about.",
        "An artefact is a produced thing, such as a file, a drawing, a report or a build, that can be identified and compared with another version of itself. The word is preferred over 'file' because an artefact may be several files, and over 'output' because an artefact can be an input to the next step.",
        "Used together, the two words do the work that a vague reference cannot. Saying that an artefact was examined at a revision is a statement with a boundary; saying that something was examined is a statement without one, and the difference is what makes the first worth recording.",
      ],
      items: [
        "Revision: a named, fixed state",
        "Artefact: an identifiable produced thing",
        "Not 'file', not 'output'",
        "A revision gives a claim a boundary",
      ],
    },
    {
      heading: "Deliverable and Job Pack",
      body: "A deliverable is what is handed over at the end of a piece of work, and a Job Pack is a named bundle of deliverables for a fabrication job.",
      paragraphs: [
        "A deliverable is an artefact produced for someone else, complete enough to be used without a conversation. The test of a deliverable is whether a third party can act on it: a file that only makes sense alongside its author is not yet a deliverable, however complete it looks.",
        "A Job Pack is the bundle of deliverables assembled for a fabrication job: the information a fabricator needs in order to quote, plan and make a part. The term is capitalised here to mark it as a defined thing rather than a general phrase, and the service documentation describes what it contains.",
        "Both words carry an obligation. Calling something a deliverable asserts that it can be used, and calling a bundle a Job Pack asserts that it is sufficient for its purpose. Neither claim is made lightly, which is why the terms are defined rather than left to context.",
      ],
      items: [
        "A deliverable can be used without a conversation",
        "The test is third-party use",
        "A Job Pack bundles deliverables for a job",
        "Both words carry an obligation",
      ],
    },
    {
      heading: "Evidence and claim status",
      body: "Evidence is a reproducible record tying a claim to a revision and an observed result, and claim status is the label saying how far a statement has been established.",
      paragraphs: [
        "Evidence, in this documentation, is a record that someone else can reproduce: a revision, a command or a procedure, and an observed result. A screenshot is generally not evidence, because it shows an outcome without showing how it was reached; a log alongside the command that produced it is.",
        "Claim status is the label applied to a statement to say how far it has been established. It distinguishes a claim that has been observed from one that has been planned, and from one that has not been verified at all. The label is not decoration; it changes what a reader is entitled to infer.",
        "The two work as a pair because status without evidence is an assertion, and evidence without status is unclear in scope. Together they let a reader see both what was observed and how strong the observation is.",
      ],
      items: [
        "Evidence must be reproducible",
        "A screenshot is not evidence on its own",
        "Status labels how far a claim is established",
        "Assertion and scope, kept apart",
      ],
    },
    {
      heading: "Preview, planned and unverified",
      body: "The three status words describe different distances from a released product, and none of them means that something works.",
      paragraphs: [
        "Planned means the direction is described but no release exists. Unverified means a claim has been made but not established, or that no claim has been made at all. Preview means something is available to look at with the understanding that it is not a release. The three are not a ranking, because they describe different situations.",
        "What they share is that none of them asserts behaviour. A planned feature is not a feature that works; an unverified claim is not a false claim, only an unestablished one; a preview is not a release. Reading any of the three as a promise is the mistake they exist to prevent.",
        "The vocabulary is small on purpose. A larger set of labels would invite fine distinctions that no evidence supports, and a reader would have to learn them all in order to read a page. Three words, applied consistently, are easier to use and harder to misread.",
      ],
      items: [
        "Planned: described, not released",
        "Unverified: claimed but not established",
        "Preview: available but not a release",
        "None of the three asserts behaviour",
      ],
    },
    {
      heading: "Local-first, loopback and kernel",
      body: "These three terms describe where computation happens, and each one fixes a different part of that question.",
      paragraphs: [
        "Local-first means the primary work happens on the machine the user is using, with any remote step treated as an addition rather than a requirement. It is a statement about the default, not a promise about every operation, because a local-first arrangement can still include a step that contacts something else.",
        "Loopback is a network address that refers to the same machine, so traffic sent to it does not leave the device. It is a technical fact about addressing rather than a guarantee about a program, because a program using loopback can still open a connection somewhere else entirely.",
        "A kernel is a component that performs a specific kind of computation, here geometric operations, behind a defined interface. It is a dependency rather than a product, and the existence of an integration with one says nothing about which of its operations a product exercises or how they behave.",
      ],
      items: [
        "Local-first: work defaults to the device",
        "Loopback: traffic that stays on the machine",
        "Kernel: a component behind an interface",
        "A dependency is not a capability",
      ],
    },
    {
      heading: "Round trip",
      body: "A round trip is an artefact leaving a tool and returning to it, and the term names the question of whether anything was lost on the way.",
      paragraphs: [
        "A round trip describes exporting an artefact, handling it elsewhere and importing it back. The reason the term is defined is that a round trip can appear to succeed while quietly changing something: a tolerance rounded, a name lost, a relationship dropped, a unit reinterpreted.",
        "Success in a round trip is therefore not the absence of an error message. It is the preservation of the things the artefact was supposed to carry. Whether a round trip is lossless is a question about specific data, and it can only be answered by comparing the artefact before and after.",
        "The term is used here in that strict sense rather than as a synonym for import and export. Exporting a file is one half of a round trip; whether the return preserves the artefact is the other half, and it is the half that matters.",
      ],
      items: [
        "Out, handled, and back again",
        "A round trip can succeed and still lose data",
        "Losslessness is a property of the data",
        "Compare before and after",
      ],
    },
    {
      heading: "Terms this glossary avoids",
      body: "Some words are avoided in this documentation because they carry more confidence than a claim can presently support.",
      paragraphs: [
        "The word 'secure' is avoided as a description of a product, because it is a conclusion that requires a threat model and an assessment, and neither has been performed here. The word 'supported' is avoided where it would imply a commitment, because a commitment is a published thing rather than an implication.",
        "The word 'certified' is avoided entirely, because certification is issued by a body against a standard and no such engagement exists. The word 'released' is reserved for an artefact published together with the record of its verification, so source in a repository is not described as a release.",
        "Avoiding these words is not wordplay. Each of them has a meaning that a reader is entitled to rely on, and using one without the work behind it would transfer a confidence the documentation has not earned. Where such a word would normally appear, this glossary states what the claim would require instead.",
      ],
      items: [
        "Avoid 'secure' as a product description",
        "Avoid 'supported' where it implies a commitment",
        "Avoid 'certified' entirely",
        "Reserve 'released' for a published artefact",
      ],
    },
    {
      heading: "Where the vocabulary leads next",
      body: "The routes below connect the glossary to the concepts that use these terms, the evidence vocabulary and the format reference.",
      paragraphs: [
        "The core concepts article is where several of these terms are used together in a chain, from requirement through to a recorded result, and it is the natural companion to a single glossary entry.",
        "The claim-status page explains how a statement is graded on this site, which is where the status words in this glossary do their work, and the file-formats reference is where the terms artefact and round trip become concrete rather than abstract.",
        "The support FAQ is written in the same vocabulary, so a reader who has looked up a term here will find it used consistently there rather than redefined for that page.",
      ],
      links: [
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Claim status", "/docs/evidence/claim-status/"],
        ["File formats", "/docs/developers/file-formats/"],
        ["Support FAQ", "/docs/support/faq/"],
      ],
    },
  ],

  "/docs/aeri/": [
    {
      heading: "What AERI names",
      body: "AERI is the name of an initiative direction, engineering research and learning, rather than the name of a product.",
      paragraphs: [
        "A name can refer to several kinds of thing: a product, a service, a programme, a place. AERI refers to a direction of work, grouped with engineering education and access rather than with the product lines. That grouping is the first fact about it and the one that governs everything else on this page.",
        "Calling something an initiative rather than a product changes what can be said about it. A product has features, releases and behaviour; an initiative has aims, questions and the work needed to answer them. The vocabulary of a product does not fit, and borrowing it would misdescribe the thing.",
        "This article describes the direction and the questions it would have to answer. It does not describe a programme that exists, because none is commissioned, and it does not describe outcomes, because none has been produced.",
      ],
      items: [
        "A direction of work, not a product",
        "Grouped with education and access",
        "Aims and questions, not features",
        "No programme is commissioned",
      ],
    },
    {
      heading: "Engineering research as a subject",
      body: "The research axis of AERI concerns how engineering knowledge is produced, checked and passed on rather than how a particular part is made.",
      paragraphs: [
        "Engineering research, in this sense, is about method: how a result is established, what makes it reproducible, how a limit is recognised and recorded. It is closer to the study of practice than to the design of any single artefact, and its outputs would be findings rather than products.",
        "That subject matters because engineering decisions are often made on evidence that is not examined. A tolerance is chosen because it has always been chosen, a process is trusted because it has not failed yet. Research into method asks what would make such decisions checkable rather than customary.",
        "The direction is described at this level of generality because nothing more specific has been commissioned. Naming a research question is not the same as running a study, and this page keeps the two apart rather than letting the first stand in for the second.",
      ],
      items: [
        "Method rather than artefact",
        "How results are established and checked",
        "Findings, not products",
        "A question is not a study",
      ],
    },
    {
      heading: "Learning and access as the second axis",
      body: "The learning axis concerns how engineering knowledge reaches people who did not produce it, including people without conventional access to it.",
      paragraphs: [
        "Learning is the path by which a method spreads beyond the people who developed it. An initiative that produces findings but no way to pass them on has produced a private result. The learning axis is the part that asks how the knowledge would travel, and to whom.",
        "Access is the harder half. Knowledge reaches people unevenly, and the barriers are practical as often as they are intellectual: equipment, licences, time, language, and the assumption of a background the reader does not have. A learning direction has to name those barriers before it can claim to address them.",
        "This is a statement of direction rather than of achievement. No course, cohort or resource is published under AERI, and describing the axis is not the same as having built anything along it.",
      ],
      items: [
        "Findings must travel to matter",
        "Access is the harder half",
        "Barriers are practical as well as intellectual",
        "Direction is not achievement",
      ],
    },
    {
      heading: "What would have to be true before a programme is commissioned",
      body: "A programme would need a stated purpose, a defined scope and an accountable owner before it could be described as running.",
      paragraphs: [
        "A purpose is a statement of what the programme is for and how its success would be recognised. A scope says what it covers and, more usefully, what it does not. An owner is a person or organisation accountable for the work, because work without an accountable party is a proposal rather than a programme.",
        "Beyond those three, a programme would need a way of recording what it does. That includes a record of participants, a record of activities and a record of findings, each held with the consent and the handling rules that records about people require.",
        "None of these exist for AERI, and the list is given as the standard a future description would have to meet rather than as a plan with dates. Stating the standard is how a reader can tell the difference between a direction and a programme that has begun.",
      ],
      items: [
        "A stated purpose and how success is judged",
        "A scope that names its exclusions",
        "An accountable owner",
        "A way of recording activity",
      ],
    },
    {
      heading: "Participants and the records they would create",
      body: "Any programme involving people would create records about them, and the handling of those records is a condition of the work rather than an afterthought.",
      paragraphs: [
        "A cohort implies enrolment, attendance, progress and outcomes, and each of those implies stored information about individuals. That information would need a stated purpose, a retention period and a rule about who could see it, because a record about a person is not the same kind of thing as a record about a process.",
        "The discipline is easier to apply before a programme exists than after. Designing the record alongside the activity is how handling rules stay honest; adding them later is how a programme ends up holding more than it intended and unable to say why.",
        "No participant data is held for AERI, because there are no participants. The absence is stated plainly so that a reader does not infer a cohort from the mere existence of the name.",
      ],
      items: [
        "People create records about themselves",
        "State purpose, retention and access",
        "Design the record with the activity",
        "No participant data is held",
      ],
    },
    {
      heading: "Partners and institutions",
      body: "An initiative of this kind would usually involve partners, and this one names none, because no partnership exists to name.",
      paragraphs: [
        "Partnership in an educational programme means shared accountability: an institution lends credibility, facilities or accreditation, and in return it takes a stake in what the programme claims. Naming a partner without an agreement would borrow that credibility without the accountability that justifies it.",
        "The same applies to any organisation whose name would suggest endorsement. A logo on a page is read as a relationship, whether or not one exists, which is why a programme that has no partners should say so rather than leave the question open.",
        "This page states the absence directly. No institution, company or body is associated with AERI, and any future association would be described with the agreement that supports it rather than announced before the agreement exists.",
      ],
      items: [
        "Partnership means shared accountability",
        "A name borrows credibility",
        "A logo reads as a relationship",
        "No partner is named",
      ],
    },
    {
      heading: "Accreditation and outcomes",
      body: "Accreditation and outcome claims are the two strongest things an educational programme can assert, and neither is asserted here.",
      paragraphs: [
        "Accreditation is granted by an external body against a published standard, after an assessment. It is not a self-description, and a programme cannot accredit itself by using the word. No such assessment has been sought for AERI, and none is claimed.",
        "An outcome claim is a statement about what participants achieved: a qualification, a job, a skill demonstrated. Such claims require records, methods of measurement, and a way to distinguish the programme's contribution from everything else in a participant's life. None of that exists without a programme.",
        "The two are grouped because they are the claims most easily made and least easily supported. A page that described AERI as accredited, or as improving outcomes, would be asserting results that no assessment or record could presently justify.",
      ],
      items: [
        "Accreditation comes from a body, not a page",
        "Outcomes require records and measurement",
        "Separate the programme's effect from the rest",
        "Neither claim is made",
      ],
    },
    {
      heading: "Funding and schedule",
      body: "No funding, budget or schedule is stated for AERI, and the absence is a fact about the initiative rather than a detail withheld.",
      paragraphs: [
        "A funded programme has a source, an amount and a period, and each of those is normally disclosed because they shape what the programme can do. A programme without funding is a direction awaiting a decision, which is a legitimate state but a different one from a programme in progress.",
        "A schedule is similar. Dates imply commitment and coordination: a start, a cohort, a completion. Publishing a date for work that has no owner, no scope and no funding would create an expectation that nothing could meet.",
        "This article therefore describes direction without dates. If the direction ever becomes a programme, the funding and the schedule would be part of its description, and stating them would be part of the accountability the programme would carry.",
      ],
      items: [
        "Funding has a source, amount and period",
        "An unfunded direction awaits a decision",
        "Dates imply commitment and coordination",
        "No schedule is published",
      ],
    },
    {
      heading: "Imagery associated with AERI",
      body: "Imagery on this site that is associated with AERI is editorial illustration, and it is labelled so that it is not read as a record.",
      paragraphs: [
        "A photograph of a workshop, a group or an event reads as documentation: it implies that the thing pictured happened, at a place, with people. Where no such thing has happened, an image that looks documentary is misleading regardless of how it was produced.",
        "The convention on this site is to label such imagery as concept or editorial media, so that a reader knows it illustrates a direction rather than recording an event. The label is not a disclaimer attached after the fact; it is part of how the image is presented.",
        "The rule applies with more force to AERI than to a product illustration, because the subject is people and learning. An image of a cohort that never met would be a fabricated record, which is why the labelling is stated here rather than left to an image caption alone.",
      ],
      items: [
        "Documentary images imply that something happened",
        "Editorial imagery illustrates a direction",
        "The label is part of the presentation",
        "People and learning raise the stakes",
      ],
    },
    {
      heading: "What AERI would have to answer for",
      body: "If AERI became a programme, it would have to answer for what it claims, what it measures and what it refuses to claim.",
      paragraphs: [
        "It would have to state what it teaches or researches, and how it would know whether that had happened. It would have to say who it is for and, equally, who it is not for, because an access initiative that does not name its exclusions has not yet thought about access.",
        "It would have to describe how findings would be checked and published, and what it would do when a result did not support the direction. An initiative that can only report success is not doing research; it is doing promotion with the vocabulary of research.",
        "It would have to be willing to say what it does not claim: no accreditation, no outcome guarantee, no partnership unless one exists. The willingness to state limits is the clearest signal that the rest of a description can be trusted.",
      ],
      items: [
        "State what is taught or researched",
        "Say who it is for, and who it is not",
        "Publish findings that do not support the direction",
        "Be willing to state what is not claimed",
      ],
    },
    {
      heading: "How AERI differs from the product lines",
      body: "AERI is separated from the engineering and coding products because its outputs would be findings and learning rather than software.",
      paragraphs: [
        "A product line has releases, versions and behaviour, and its documentation is written against them. An initiative has none of those, so applying product language to it would create expectations that cannot be met and claims that cannot be verified.",
        "The separation is organisational as well as verbal. Grouping AERI with education and access rather than with the product lines signals that its accountability is different: it answers for what people learned or what was found, not for what a build does.",
        "That does not make it unrelated to the products. A research direction can study how the products are used, and a learning direction can teach the methods they embody. The distinction is about what AERI is accountable for, not about whether it touches the same subjects.",
      ],
      items: [
        "Products have releases, initiatives have aims",
        "Different accountability, different language",
        "It can study and teach without being a product",
        "Grouping signals what it answers for",
      ],
    },
    {
      heading: "Reading an initiative page critically",
      body: "A reader can apply the same critical questions to an initiative page that they would apply to a product page.",
      paragraphs: [
        "Ask what the initiative is accountable for and to whom. Ask what would count as evidence that it had done what it set out to do, and whether any of that evidence exists yet. Ask what it explicitly does not claim, because a description with no stated limits is usually one that has not been examined.",
        "Ask who benefits and who is excluded. An access initiative that cannot name its barriers has described an aspiration rather than an approach. Ask where the money and the schedule come from, because work without either is a direction rather than a programme.",
        "These questions are useful whether or not AERI proceeds. They are the questions any initiative page should be able to answer, and the fact that this page answers several of them with 'not yet' is the point of stating them here.",
      ],
      items: [
        "What is it accountable for, and to whom",
        "What would count as evidence",
        "Who benefits, and who is excluded",
        "Where do money and schedule come from",
      ],
    },
    {
      heading: "Where the direction leads next",
      body: "The routes below connect the initiative direction to the learning documentation, the site's limits and the evidence position that governs every claim here.",
      paragraphs: [
        "The Learn documentation is the closest published work to the learning axis, because it describes educational content and its model, though it too is an educational preview rather than a programme with participants.",
        "The limitations page is the site's own account of what it does not claim, and it is worth reading alongside an initiative that claims nothing yet. The evidence pages explain how a statement would be graded once there was something to grade.",
        "The AERI landing route is the short public-facing description of the direction, for a reader who wants the summary rather than the reasoning behind it.",
      ],
      links: [
        ["Learn", "/docs/learn/"],
        ["Limitations", "/limitations/"],
        ["Evidence", "/docs/evidence/"],
        ["AERI", "/aeri/"],
      ],
    },
  ],
};

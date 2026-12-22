/**
 * Depth content for the governance and honesty cluster.
 *
 * Eight routes — trust, evidence, limitations, releases, roadmap, status,
 * security and downloads — carry the site's honesty machinery. An audit found
 * them already written correctly but short, and this file deepens that honesty
 * rather than softening it: a longer page must not become a more confident
 * page, so every added paragraph is room to state a limit precisely.
 *
 * The claim discipline is unchanged. Engineering is in development, ZylCode is
 * planned, Learn is an educational preview, and Services are human-delivered
 * work beginning with a written scope review. No certification, test result,
 * benchmark, price, lead time, release date, download or customer outcome is
 * asserted anywhere below, and every example is labelled illustrative.
 */
import type { PageContent } from "../types";

export const governanceDepth: PageContent[] = [
  {
    path: "/trust/",
    title: "Where your work goes, and where it does not.",
    eyebrow: "Trust · Data-handling boundary",
    description:
      "What this website does with a visit, what a form does with what you type, and what would have to be in place before any feature could send anything to a server.",
    status: "UNVERIFIED",
    action: "/security/",
    sections: [
      {
        heading: "The boundary this page describes",
        body: "This page describes where information goes when you use this site, and where it does not go. It is written to be specific about a small surface rather than reassuring about a large one, because the only data-handling claims worth making are the ones that can be checked against what the site actually does.",
        paragraphs: [
          "The boundary has three parts. What the website itself does with a visit. What a form on the website does with what you type. And what any future feature that talks to a network would do, which is nothing today because no such feature is enabled.",
          "Those three are not the same, and treating them as one is how a privacy page becomes misleading. A site can collect nothing, store a theme preference, and still have an enquiry form whose contents leave the machine the moment a button is pressed. This page separates them so that the honest answer to each can be stated on its own.",
          "Nothing here is a privacy policy. A privacy policy is a reviewed document with a named controller, a lawful basis and a retention period. This page is the plain description that would sit behind such a document, and it says plainly where that document does not yet exist.",
        ],
      },
      {
        heading: "What this website collects when you visit",
        body: "The website is a static build. The pages are pre-rendered files rather than a server application that assembles a response per visitor, and that shape limits what can be collected by the site itself.",
        paragraphs: [
          "There is no account system, so there is no login, no profile and no session identity to attach to a visit. There is no analytics integration in this build, so the site does not count you, time you, record a referral or build a cohort. There is no advertising or tracking script. Those are absences, and they are stated as absences rather than as features.",
          "Two things persist. A theme preference may be written to browser local storage under a single key so that a light or dark choice survives a reload; clearing site data removes it. And the web host, like any host, may keep access logs of the kind a server produces. That log is not created by this site's code, is not read by it, and its retention depends on hosting arrangements that are not finalised.",
          "The honest summary is that the site is built to collect as little as possible, and that as little as possible is not nothing. The distinction matters, because a claim of collecting nothing would be false the moment a host wrote an access log.",
        ],
      },
      {
        heading: "Why the Job Pack builder runs in your browser",
        body: "The Job Pack builder is the one place on this site where you type a meaningful amount of information about a real job, so it is the one place where the data boundary deserves the most precise language.",
        paragraphs: [
          "The builder runs entirely in the browser. It holds your answers in the page, assembles them into a brief, and offers you two things: a copy action and an option to open the brief in your own email client. It does not send the brief to a server, because there is no endpoint to send it to. It does not create an account, an order, an acceptance reference or a delivery timer.",
          "That design is deliberate. A fabrication brief often contains a customer's drawing reference, a material specification, a quantity and a date, which together are commercially sensitive even when no single field is secret. Sending that to a server would create a retention obligation, a breach surface and a consent question before any of them were ready to be answered. Keeping the assembly local defers all three until there is a reviewed reason to cross the boundary.",
          "It is worth being precise about what local assembly does not prove. It does not prove the brief is correct, complete or approved for manufacture. It only means that the text you produce stays under your control until you choose to move it.",
        ],
      },
      {
        heading: "What a network feature would require before it was enabled",
        body: "If a future feature were to send anything to a server, it would have to satisfy a list of conditions first. The list is stated here so that the absence of the feature is legible as a decision rather than an oversight.",
        paragraphs: [
          "A reviewed consent step, so that a person knows what is being sent, to whom and why, and can decline without losing the rest of the page. A retention policy, stating how long a submission is kept and how it is deleted. Rate and abuse controls, because any endpoint that accepts input will eventually receive more of it than intended. And failure handling, so that a submission that does not complete says so rather than appearing to succeed.",
        ],
        items: [
          "A reviewed consent step that names what is sent and to whom",
          "A stated retention period and a deletion route",
          "Rate and abuse controls on any endpoint that accepts input",
          "Failure handling that reports a non-completion rather than implying success",
          "A named owner accountable for the data once it exists",
          "A mailbox or destination that has been verified to exist",
          "A written answer to what happens to the data on request",
        ],
      },
      {
        heading: "The difference between local-first and offline",
        body: "A local-first direction is often read as a promise that nothing leaves the device. That reading is wrong, and the correction belongs on a trust page rather than in a footnote.",
        paragraphs: [
          "Local-first describes where the primary copy of your work lives and which machine performs the operation. It does not describe whether the software ever contacts a service. A local-first application can still call a provider, fetch a model, check an update or send a diagnostic, and any of those crosses a network boundary.",
          "The practical consequence is that the answer depends on configuration, not on a slogan. The question to ask is not whether something is offline, but which operation, in this configuration, sends what, to whom. A tool that runs a geometry operation locally and calls a provider for a language suggestion is two different data stories inside one application.",
          "This site makes no claim about the network behaviour of a product that is not released, because that behaviour would have to be observed on a named build before it could be described. What can be stated is the direction: work should default to the machine in front of you, and any crossing should be visible, deliberate and switchable off.",
        ],
      },
      {
        heading: "Where a provider request would cross a boundary",
        body: "An AI provider is the clearest example of a network boundary, because the request usually contains the thing the user cares about most: the content of their work.",
        paragraphs: [
          "A provider integration has four parts that all have to be described before it can be trusted. What is included in a request. Which provider receives it. What that provider's own terms say about retention and training. And what the user can see or control before the request is made. Omitting any one of them turns a data-flow question into a guess.",
          "There is no enabled provider integration in this build, so there is no request to describe. The assistant on this site is a source-finding shell over approved pages; it does not send your question to a model, and it does not certify anything it returns. That is a limitation, and it is also the honest state.",
          "When a provider is configured, the boundary to state is the one the user cannot infer: that a request containing project content may be retained by a third party under terms this project does not control. Saying that plainly, before the feature is used, is more useful than any badge.",
        ],
      },
      {
        heading: "Human review and who holds engineering responsibility",
        body: "Data handling and engineering responsibility are different questions, but they meet at the same point: a person decides what to do with an output.",
        paragraphs: [
          "A generated document, a visual status or an automated suggestion is not engineering approval. It is an input to a decision that a competent person still has to make. That person's identity, and the acceptance criteria they apply, belong in the record for any part that will be made or any system that will be relied on.",
          "This matters for trust because it sets the limit of what the software is claiming. A tool that helps assemble a brief is not a tool that approves the brief. Stating that boundary protects the user from over-reading a helpful interface, and it protects the claim from drifting into something that was never demonstrated.",
          "Where a service is human-delivered, the responsibility is explicit: the work is scoped, reviewed and agreed in writing before it proceeds. Where a product is in development, the responsibility stays with whoever uses it, because the product is not making a promise it can keep.",
        ],
      },
      {
        heading: "Retention, deletion and the records that do not exist yet",
        body: "A retention policy is only meaningful if there is something to retain. Because this site stores almost nothing, most of the retention questions are answers in advance rather than open items.",
        paragraphs: [
          "The theme preference is retained until you clear it. A form draft is retained in page memory until you reload or close the tab, unless you copy it out. Anything you choose to send by email is then subject to your mail provider and ours, which is a boundary the website does not control and cannot describe on their behalf.",
          "What does not exist yet is any server-side record: no submission log, no enquiry database, no account, no order history. A deletion request against a store that does not exist has nothing to act on. That is the honest current answer, and it will need to change, with a written policy and a named owner, on the day a store is created.",
          "The value of stating this now is that it fixes the order of work. A retention policy should be written before the store that needs it, not after the store is already holding data.",
        ],
      },
      {
        heading: "What would change this page",
        body: "This page is a description of a current state, so it should change when the state changes, and only then. The list below is what would make it inaccurate.",
        paragraphs: [
          "If an analytics or consent tool were added, the section on what the site collects would have to name it and describe what it records. If a form endpoint were enabled, the section on the Job Pack and enquiry drafts would have to state the destination, the retention and the failure behaviour. If a provider integration were configured, the section on network boundaries would have to describe the request, the provider and the controls. And if a privacy policy were reviewed and published, this page would point to it as the governing document rather than describing the position itself.",
          "Until one of those changes occurs, the correct version of this page is the cautious one. A trust page that quietly becomes more confident as the site grows, without a corresponding change in what the site does, is worse than no trust page at all.",
        ],
      },
      {
        heading: "Third parties that could observe a visit",
        body: "The site's own code collects almost nothing, but a visit still passes through infrastructure the site does not control. Naming those parties is part of describing the boundary honestly.",
        paragraphs: [
          "The web host serves the files and may keep access logs. The network between you and the host may be observed by intermediaries in the ordinary way any web request is. Your own browser, extensions and operating system are outside the site's knowledge entirely. None of these is a ZylForge system, and this page cannot describe their behaviour on their behalf.",
          "No third-party script is loaded by the pages, so no analytics vendor, advertising network or tag manager receives a request as a result of visiting. That is a statement about the page's own code and about what it requests, not a claim that no other party can see the connection. A visitor using a corporate network, a VPN or a monitored device is observed by systems the site never touches.",
          "The distinction matters because it prevents a privacy claim from becoming a claim about the whole path. The site can control what its own pages do. It cannot control the route the pages travel over, and a page that implied otherwise would be overstating its reach.",
        ],
      },
      {
        heading: "How a reader can verify what this page says",
        body: "A claim about data handling is only useful if a reader can check it, so this page should point at the checks rather than ask for trust.",
        paragraphs: [
          "The claims here are small and mostly negative: no account system, no analytics script, no form endpoint, no provider request. Each of those can be checked from the page itself. A reader can look for a login control and not find one, inspect the network activity of a visit and see no submission, and read the form behaviour and observe that it prepares text rather than sending it.",
          "The one claim that cannot be fully checked from the browser is the hosting log, because it is produced by a system the visitor does not operate. That is why it is stated as a possibility rather than a certainty, and why the retention of those logs is described as depending on arrangements that are not finalised. A reader should treat that as an open item rather than a settled fact.",
          "Where a claim cannot be checked by a reader, the honest response is to say so. The value of this page is not that it asks to be believed, but that most of what it says can be tested against the behaviour of the site in front of you.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a data-handling boundary and states where that boundary is not yet documented. It does not establish any of the following.",
        paragraphs: [
          "It does not establish that this site is certified, audited or compliant with any privacy or security framework. No certification, no third-party audit and no independent assessment exists for this website, and none is claimed.",
          "It does not establish that a form submission is received, stored or answered, because no form on this site submits to a server. It does not establish a retention period for data that is not collected, and it does not establish the terms of any hosting or mail provider, which are not finalised.",
          "It does not establish the data behaviour of any product, because no product described on this site is released. Provider boundaries, local-versus-remote operation and deletion routes would all have to be observed on a named build before they could be stated here.",
          "It does not establish that the Job Pack brief is correct, complete or safe to manufacture from. The builder assembles what you give it; checking it remains your responsibility.",
        ],
        links: [
          ["Read the security posture", "/security/"],
          ["Read the website privacy notice", "/legal/privacy/"],
          ["See what has not been established", "/limitations/"],
          ["Check current availability", "/status/"],
        ],
      },
    ],
  },
  {
    path: "/evidence/",
    title: "What would have to be true for a claim to count.",
    eyebrow: "Evidence · Claims, records and provenance",
    description:
      "The four parts of a supportable claim, why a screenshot is not proof, what an engineering provenance record contains, and what a local record can and cannot establish.",
    status: "UNVERIFIED",
    action: "/limitations/",
    sections: [
      {
        heading: "The four parts of a supportable claim",
        body: "A claim on this site is treated as supportable only when four things can be named: the release or build it applies to, the source it comes from, the test that exercised it, and the runtime record that observed the result. Remove any one and the claim becomes a hope with good formatting.",
        paragraphs: [
          "The release or build fixes what is being talked about. A sentence like the software calculates a value is not a claim, because there is no version to which it attaches and no way to check it against a later one. A named build makes the claim falsifiable, which is the whole point of stating it publicly.",
          "The source identifies where the behaviour is defined or produced, so a reader can trace the claim to something other than a marketing sentence. The test states how the behaviour was exercised and what passing meant. The runtime record is the observation that the test actually ran on the stated build and produced the stated result.",
          "Most public software claims fail at the fourth part. A test that exists in a repository is evidence that someone wrote a test. It becomes evidence about the product only when it has been run against a named build and the result retained.",
        ],
      },
      {
        heading: "Evidence, demonstration and assertion",
        body: "Three words get used as if they were interchangeable, and the difference between them is the difference between a supportable claim and an attractive one.",
        paragraphs: [
          "An assertion is a sentence. It needs nothing and proves nothing. A demonstration shows the behaviour once, in front of someone, usually on inputs chosen by the person demonstrating. It is more than an assertion because something happened, and less than evidence because nothing about the run is retained, scoped or reproducible.",
          "Evidence is a demonstration that has been recorded in a form someone else can inspect: the build, the input, the operation, the observed result and the limits. Evidence can be checked later by a person who was not present. That is the property a demonstration lacks, and it is the property that makes evidence worth publishing.",
          "This site tries to keep the three apart. Where it describes a direction, it is making an assertion and says so. Where it shows a worked example, it is a demonstration and labels it illustrative. Where it would need evidence, it states that the evidence does not yet exist rather than substituting a demonstration for it.",
        ],
      },
      {
        heading: "Why a screenshot is not evidence of a capability",
        body: "A screenshot is the most persuasive and least reliable artifact in software communication. It is persuasive because it looks like proof, and unreliable because it is a picture with no context attached.",
        paragraphs: [
          "A screenshot does not say which build produced it. It does not say whether the input was chosen to succeed, whether the result was edited, or whether the operation completed at all. It cannot be re-run. Two screenshots taken minutes apart can show different behaviour with no way to tell which is current.",
          "That does not make screenshots useless. A genuine capture from a named build, with the platform, the date, the workflow and the limits recorded beside it, is useful evidence of an interface. What it cannot do is establish that a calculation is correct, that a result is general, or that an operation is available in the version you would receive.",
          "The distinction this site tries to hold is between a picture of an interface and evidence of a capability. The first can be produced by any running build. The second requires a test, a scope and a result that survives being checked. A caption that says concept is doing real work, because it prevents the first from being read as the second.",
        ],
      },
      {
        heading: "Why an unrun test is not a passed test",
        body: "A test is a piece of code until it is executed against a build. The gap between those two states is where a surprising number of public claims quietly live.",
        paragraphs: [
          "A test file in a repository records an intention to check something. It says nothing about whether the check passes, whether it covers the behaviour being claimed, or whether it was last run before or after a change that broke it. A suite that has not been run recently is a description of a past state, not a current one.",
          "A passed test is narrower than it sounds. It means the test ran on a stated build, with stated inputs, and met its pass criteria. It does not mean the software is correct in general, and it does not transfer to a different build, platform or input. A green result is evidence about one run, scoped to that run.",
          "This is why the site avoids the language of testing where no test has been performed. It would be easy to write that a workflow has been verified, and it would be false. The honest version names what would have to be run, on which build, before that sentence could be written at all.",
        ],
      },
      {
        heading: "How a version becomes part of the claim",
        body: "A version is not a formality appended to a claim. It is the thing that makes the claim checkable, and its absence is the most common reason a claim cannot be evaluated.",
        paragraphs: [
          "Software changes. A behaviour that held in one build may not hold in the next, and a claim that does not name a build silently asserts that it holds in all of them. The reader cannot tell whether the claim is about the version they have, the version they will get, or a version that never shipped.",
          "Naming a version also fixes the platform, because a desktop build, an Android build and an iOS build are different artifacts with different behaviour. A phrase like works on mobile is not a claim; it is a category error. The claim has to name the artifact and the platform it was observed on.",
          "Because this site describes products in development, most claims here cannot yet name a version, and the honest response is to say so rather than to imply a general truth. A direction can be stated without a version because a direction is not a claim about behaviour.",
        ],
      },
      {
        heading: "Reading the status labels in this vocabulary",
        body: "The status labels used on this site are a small vocabulary, and each one is a statement about evidence rather than about quality.",
        paragraphs: [
          "UNVERIFIED means the claim or the capability has not been established to the standard this page describes. It is the default and it is not a criticism; it is the honest starting state for anything that has not been through a named build, a test and a recorded result.",
          "PLANNED means the work is intended and is not built. It says nothing about when or whether it will be built. PREVIEW means a limited form exists for evaluation, and it deliberately does not mean complete, supported or safe for production use.",
          "None of the three labels means available. None means certified. None upgrades a capability. Their purpose is to prevent a reader from inferring more than the evidence supports, which is why they appear beside the claim rather than in a separate legal page.",
        ],
      },
      {
        heading: "What an evidence record would contain",
        body: "An evidence record is not a document that asserts a result. It is a set of fields that lets someone else reproduce and check the result. The fields below are the minimum this site would expect to see.",
        paragraphs: [
          "The last field is the one most often omitted and the one that matters most. A result without its scope is a result that will be over-read. An evidence record that says what it did not test is more useful than one that only says what it did.",
        ],
        items: [
          "The product and the exact build or version identifier",
          "The platform, operating system and any hardware constraint that matters",
          "The input, in a form another person could supply again",
          "The operation performed, described without reference to a screenshot",
          "The observed result, stated in units where the result has units",
          "The pass criteria, written before the run rather than after",
          "The date of the run and the person or process that performed it",
          "The known limits, including what the run did not cover",
        ],
      },
      {
        heading: "Illustrative example: bounding a claim about a calculation",
        body: "The example below is illustrative. It is not a test result, not a benchmark and not a measurement from any ZylForge product. It exists to show how a claim about a calculation would be bounded.",
        paragraphs: [
          "Suppose a workflow were said to compute a value. An unbounded version of that claim is that the workflow computes the value correctly. A bounded version names the build, the formula it implements, the input range it was tested over, the tolerance used to call a result correct, and the cases it does not cover.",
          "The bounded version might read: on a named build, for inputs within a stated range, the computed value matched an independently evaluated reference to within a stated tolerance, on the cases listed; outside that range, and for the material models not covered, no claim is made. Every clause in that sentence is doing work, and each one is a place where a reader could check the claim or find its edge.",
          "The example is deliberately abstract because no such result exists to publish. Writing the shape of a bounded claim before there is a result is useful, because it shows what the site would have to be able to say before it said anything at all.",
        ],
      },
      {
        heading: "How to inspect a claim on this site",
        body: "A reader who wants to check a claim should be able to find the claim's scope without hunting. The site tries to make that possible in a few consistent ways.",
        paragraphs: [
          "None of these steps requires special knowledge, and that is deliberate. A claim that can only be checked by the person who made it is not a public claim. The measure of this site's honesty is whether a careful reader can find the edge of every claim without being told where to look.",
        ],
        items: [
          "Look for the status label beside the claim, and read it as a statement about evidence",
          "Check whether a build or version is named; if none is, the claim is about a direction",
          "Check whether the page says the example is illustrative; if it does, the numbers are not measurements",
          "Follow the links to the limitations and release pages, which state what is missing",
          "Treat a diagram as an explanation of a workflow, not as a captured product screen",
          "Where a service is described, look for the scope review that precedes any commitment",
        ],
      },
      {
        heading: "Why a demonstration can be honest and still insufficient",
        body: "A demonstration is often offered as though it settled a question, and it rarely does. It is worth separating what a demonstration shows from what it leaves open.",
        paragraphs: [
          "A demonstration shows that something happened once. It may be entirely honest: the person demonstrating may show exactly what they did, on exactly the inputs they used, with no editing. The insufficiency is not dishonesty; it is scope. A single run on chosen inputs does not tell you how the behaviour generalises, what happens at the edges, or whether the result holds on a different build.",
          "The gap widens when the inputs were selected by the person demonstrating. Selection is not fraud, but it means the demonstration answers the question the demonstrator chose. The question a reader has is usually broader, and the demonstration does not address it.",
          "The fix is not to distrust demonstrations. It is to record them, so that the run becomes inspectable and the selection becomes visible. A recorded demonstration with its inputs, its build and its limits stated is evidence, even if it is narrow. An unrecorded one is an anecdote, and an anecdote is a poor foundation for a claim someone else will rely on.",
        ],
      },
      {
        heading: "What a review record adds to a result",
        body: "A result answers what happened. A review record answers who checked it, against what, and when. The second is what allows a claim to age honestly.",
        paragraphs: [
          "A result without a reviewer is a number or an observation with no account of how it was judged. A review record names the criteria applied, the person or process that applied them, and the date. It also records what the review did not cover, which is the part most often omitted and the part a later reader most needs.",
          "The date matters because evidence decays. A result that was valid against one build may be misleading against the next, and a review that does not state when it happened cannot be placed in sequence. A dated review record lets a reader ask the right question: was this checked before or after the change I am relying on?",
          "This site does not publish review records for product capabilities, because no such reviews have been performed on a released build. The documentation standard it applies does require a review date and a reviewer for each topic, which is the same principle at a smaller scale. Where a page has neither, the honest reading is that the review has not happened.",
        ],
      },
      {
        heading: "What an engineering record can actually contain",
        body: "ZylForge records structured events at the boundaries of an engineering operation. The record is narrow by design: it captures the decisions and results that make a later question answerable, and it deliberately captures nothing else.",
        paragraphs: [
          "The chain it follows runs from an intention to a verified result. An intention is received and recorded. An operation is approved or rejected, and the rejection is recorded as a rejection rather than discarded. An operation is executed. A measurement is produced and recorded against the operation that produced it. An artefact is saved, and later reopened. A verification is started and its outcome recorded. Each of those is a boundary where a decision was made, and each is the kind of thing a reviewer would otherwise have to reconstruct from memory.",
          "Every event carries the context it belongs to. A correlation identity ties the events of one operation together so that a chain can be read as a chain rather than as a list. The project and the acting role are recorded, so that a record made by a reviewer can be told apart from one made by an author. The application build is recorded, which is what makes a record comparable across versions rather than merely dated. And a timestamp places the whole chain in sequence.",
          "The purpose is not surveillance and not analytics. It is the same purpose a lab notebook serves: to make it possible, months later, to answer a question about what was done and what the result was, without relying on anyone's recollection. An engineering record that cannot answer a question about a specific operation is not a record; it is a log.",
          "The record is also the input to a claim rather than a substitute for one. A reader who is told that an operation was verified should be able to see the intention, the approval, the execution, the measurement and the comparison. Where those exist, the claim is checkable. Where they do not, the claim is a description of intent, and this site labels it that way.",
        ],
        items: [
          "Intention received, with the request that produced it",
          "Operation approved or rejected, and which",
          "Operation executed, against which target",
          "Measurement produced, and the value measured",
          "Artefact saved, and artefact reopened",
          "Verification started, and its outcome",
        ],
        links: [
          ["The platform architecture", "/platform/"],
          ["Capability inventory", "/capabilities/"],
        ],
      },
      {
        heading: "One property worth stating precisely",
        body: "Among the recorded events is a verification result, and the emitter will not record a pass for work that was skipped, mocked or simulated. That is a narrow property and it is easy to overstate, so it is stated here with its boundary attached.",
        paragraphs: [
          "What it means is that the record does not claim a success for work that did not run. If a code path is stubbed out, if a check is bypassed, if a result is simulated for a demonstration, the event that would assert a pass is not emitted. A reader of the record can therefore treat a recorded pass as evidence that something ran, rather than as evidence that something was described.",
          "What it does not mean is that every code path in the product is instrumented, or that every recorded pass covers everything the operation touched. It is a property of the emitter at the boundaries where the emitter is called. A boundary that has no event has no such guarantee, and the honest reading of an absent event is that nothing is known about that boundary rather than that the boundary was clean.",
          "It also does not mean the record is tamper-proof. It is a local file. Anyone with access to the machine can edit it, and no cryptographic sealing is claimed. The property is about what the software asserts when it writes, not about what an adversary could make the file say afterwards.",
          "Keeping this boundary visible matters because the temptation runs the other way. It would be easy to describe a verification record as a guarantee of correctness, and it would be false. A record is evidence about an activity, and the limits of what an activity record establishes are the same limits this page sets out everywhere else.",
        ],
      },
      {
        heading: "Why the record stays local, and what it never contains",
        body: "The record is written to a local structured log on the machine running the work. That is a design decision with a reason, and it comes with a set of exclusions that are enforced rather than promised.",
        paragraphs: [
          "Engineering records belong with the engineering work. Sending them to a remote service would create a data boundary that the platform does not need to create, would make the record unavailable whenever a network is unavailable, and would require an account where none is required. A local record is inspectable by the person who made it, without a service being up and without anyone else's involvement.",
          "The exclusions are specific. No provider credential, application programming interface key, authentication token or secret is written into any event. That is not a policy applied by care; it is a constraint on what an event is allowed to carry, and it was verified by inspecting the event payloads rather than by assuming the code was careful.",
          "The record also cannot damage the work it describes. The write is best-effort: if the log cannot be written, the failure is recorded and logged rather than propagated, and the engineering document is unaffected. A record-keeping mechanism that could corrupt the document it was recording would be worse than having none, so the ordering is deliberate.",
          "Finally, the record does not include the contents of the engineering document itself. It records that an operation happened against a target, and what the result was. It does not copy the model, the sketch or the design into a log file, which means the record can be shared for review without disclosing the work.",
        ],
        links: [
          ["Data boundaries", "/trust/"],
          ["Privacy", "/privacy/"],
          ["Security", "/security/"],
        ],
      },
      {
        heading: "A worked chain, from intention to recorded result",
        body: "The clearest way to explain the standard is to walk a real chain. This is the same measured cut described on the geometry pages, read here as a sequence of recorded decisions rather than as a modelling result.",
        paragraphs: [
          "The chain begins with an intention. A cut is requested against a specific body, with a specific profile and a specific depth, and the request is recorded as received. Nothing has happened yet; what exists is a statement of what the user wants, in a form the system can act on rather than a sentence it has to interpret.",
          "The operation is then planned and shown. The plan names the operation, the target, the profile and the depth vector, and it states the expected result: the volume the body should have afterwards. That expectation is the most useful part of the record, because it is what the later measurement is compared against. An expectation stated after the fact is not an expectation.",
          "The operation is approved, and the approval is recorded as an approval. The kernel then executes the boolean subtraction in an isolated worker and produces a body. The measurement follows: the kernel reports the volume of the result, and that value is compared against the expectation. Where they agree, the chain closes with a verified result. Where they do not, the divergence is the finding.",
          "The artefact is then saved, and later reopened, and the model is regenerated from its recorded features. Each of those is a boundary with its own event, which means the record covers not only the operation but the claim that the result persisted. That is why a later reader can check the whole sequence rather than a single step of it, and it is the difference between a demonstration and a record.",
        ],
        items: [
          "Intention received: a cut against a named target, with a profile and a depth",
          "Plan stated: the operation, its inputs, and the expected resulting volume",
          "Approval recorded: the decision to proceed, with its owner",
          "Execution recorded: the kernel ran the subtraction in an isolated worker",
          "Measurement recorded: the resulting volume, read from the kernel",
          "Comparison recorded: measured against expected, with the outcome",
          "Artefact saved and reopened, with regeneration from recorded features",
        ],
        links: [
          ["CAD and geometry", "/products/zylforge-engineering/cad/"],
          ["Known limitations", "/limitations/"],
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes the standard this site applies to claims. It does not establish that the standard has been met for any particular capability.",
        paragraphs: [
          "It does not establish that any product, feature or service has passed a test, met a benchmark, achieved an accuracy figure or been independently reviewed. No such result is published here, and none is implied.",
          "It does not establish that a named build exists for any product described on this site, because no product is released. It does not establish that the status vocabulary has been applied consistently to every sentence on the site, only that it is the intended standard.",
          "It does not establish that an evidence record, once produced, would be sufficient for a regulatory, safety or procurement purpose. Sufficiency depends on the standard being applied, which is set by the body requiring the evidence and not by this page.",
          "It does not establish that a demonstration shown anywhere on this site is reproducible. Where a demonstration exists, it is labelled, and the label is the limit.",
        ],
        links: [
          ["See the register of limits", "/limitations/"],
          ["Check what is currently available", "/status/"],
          ["Read how releases would be recorded", "/releases/"],
          ["Understand the data boundary", "/trust/"],
        ],
      },
    ],
  },
  {
    path: "/limitations/",
    title: "The register of what has not been established.",
    eyebrow: "Limitations · The unestablished register",
    description:
      "The limits of this site and its products, organised by area, so that a reader can find the boundary that applies to the part they are using.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "How to read this register",
        body: "This is the register of things that have not been established. It is organised by area so that a reader can find the limits that apply to the part of the site they are using, and it is written to be useful rather than defensive.",
        paragraphs: [
          "A limitation here is not a defect report and not a promise of a fix. It is a statement that a particular capability, artifact or guarantee does not exist or has not been demonstrated. Some limitations are permanent choices; some are simply work not yet done; the register tries to distinguish the two where it can.",
          "The register is also a map of where to look next. Each area points at the page that carries the detail, so that the limit can be read in context rather than as an isolated warning. A limit removed from its context is easy to dismiss; a limit with a named scope is a fact about the product.",
          "Nothing in this register should be read as a claim that the listed items are being worked on. Not established and in progress are different states, and only the roadmap page describes intent.",
        ],
      },
      {
        heading: "Product limitations: engineering and ZylCode",
        body: "The largest cluster of limits belongs to the products, and most of them follow from a single fact: neither engineering product is released.",
        paragraphs: [
          "ZylForge Engineering is in development. There is no downloadable build, so no supported platform list, no system requirement, no installation route and no version to which a capability claim could attach. No solver accuracy, no format coverage, no analysis capability and no machine readiness is asserted, because none has been demonstrated on a named build.",
          "ZylCode is planned. Its workflow direction is described, but the product does not exist as a public release. No integration, agent, repository-analysis or verification capability is offered, and none of the planned behaviour should be read as available or as a commitment.",
          "The platform direction is described as a plan. No daemon, local interface or hosted service is available. The honest position is that the products are directions with written boundaries, and that the boundaries are the most reliable part of the description.",
        ],
      },
      {
        heading: "Media limitations: what the images are and are not",
        body: "Most of the visual material on this site is generated concept illustration. That classification is not a footnote; it is the difference between an explanation and a false claim.",
        paragraphs: [
          "A concept illustration shows an idea. It is not a product screen, not a captured interface, not an engineering result and not a customer document. Genuine product captures, which the media register calls for, remain the highest-priority missing media, because a site about evidence cannot present illustration as proof.",
          "No photograph on this site should be read as a facility, a workshop, a programme or a person unless its caption says so and the ledger classifies it accordingly. No film shows a product operation, because no product film exists. Where a diagram explains a workflow, it is explicitly conceptual.",
          "The limitation is simple to state and important to hold: the site can explain its ideas with illustration, and it cannot yet show its products running. A reader should treat every image as editorial unless the caption says otherwise.",
        ],
      },
      {
        heading: "Documentation limitations: written, routed and held back",
        body: "The documentation set is larger in intention than in publication, and the difference is worth stating precisely.",
        paragraphs: [
          "A number of articles are written but not routed, which means they exist in the content layer without being reachable at a public address. Others are correctly held back because they describe procedures that depend on a build or a version that does not yet exist. Holding them back is the honest choice; publishing a procedure that cannot be performed would be worse than publishing nothing.",
          "What is published is a smaller set of topics that can be described without a released product. What is missing is the operational half: installation, first project, troubleshooting, versioned file formats and the kind of step-by-step material that requires a build to verify against.",
          "The documentation standard on this site asks for supported versions, prerequisites, exact steps, expected results, failure cases and a review date. No topic can meet that standard for a product that is in development, which is why the documentation surface remains deliberately partial.",
        ],
      },
      {
        heading: "Accessibility limitations and untested surface",
        body: "The site is built with accessible interaction in mind, and that is not the same as having been tested with assistive technology.",
        paragraphs: [
          "Keyboard operation, visible focus, a skip link and reduced-motion handling are implementation intentions. They have not been independently verified with a screen reader, and no manual assistive-technology review has been recorded. An automated check is not a substitute for that review, and it is not presented as one.",
          "Zoom reflow, contrast under a user's own settings, and behaviour with JavaScript disabled are areas where a claim would need a test. The site avoids asserting that it is accessible, because accessible is not a property a build has by intention; it is a property a person experiences.",
          "The honest position is that accessibility work is ongoing and unmeasured. Where a page is known to fall short, the correct place to record it is this register, and the correct next step is a manual review rather than a stronger sentence.",
        ],
      },
      {
        heading: "Legal and commercial limitations",
        body: "Several things a visitor might reasonably look for do not exist, and the register should say so before the visitor assumes they are merely hard to find.",
        paragraphs: [
          "There is no published price list. Services are quote-led and scope-dependent, and no standing price, lead time or service level is offered by this site. There is no accepted payment, no order and no automatic commissioning of work.",
          "There is no approved privacy policy, terms of service or licence agreement governing a distributed product. The legal pages describe current boundaries for review and say that owner and legal approval is required before publication. No certification, regulatory suitability or trademark clearance is claimed.",
          "There is no customer work described anywhere on this site. No client name, delivered outcome or measured result appears, because none has been approved for publication. Where an example appears, it is labelled illustrative, and the label is the boundary.",
        ],
      },
      {
        heading: "Operational limitations: forms, mail and support",
        body: "The operational surface is intentionally minimal, and the limits follow from that choice rather than from an unfinished feature.",
        paragraphs: [
          "Forms on this site prepare a local draft. They do not submit to a server, create a ticket, send a message or start a response clock. The optional email action opens your own mail client with text you can review before sending, which means delivery depends on your mail provider and ours rather than on this site.",
          "There is no support portal, no account and no status monitoring. Nothing on the site is monitored in a way that would let it report an incident, which is why the status page states a position rather than a live feed. A support conversation depends on a delivery channel that is not yet finalised.",
          "These are not temporary inconveniences disguised as features. They are the honest description of a local-review build, and they will change only when the reviewed arrangements behind them exist.",
        ],
      },
      {
        heading: "Known gaps that are not defects but absences",
        body: "Some things are missing because they were never built, and it is worth separating those from things that are broken.",
        paragraphs: [
          "Each of these is an absence rather than a fault. A defect is something that should work and does not; an absence is something that has not been built. Recording them together makes the shape of the gap visible and stops a reader from mistaking a missing artifact for a hidden one.",
        ],
        items: [
          "No released product build for any pillar, so no versioned capability claims",
          "No genuine product captures, so no screenshot evidence of a running interface",
          "No benchmark or test artifacts, so no accuracy or performance figures",
          "No published prices, lead times or service levels",
          "No approved customer work, so no case studies or delivered outcomes",
          "No certification or third-party audit of any kind",
          "No live form endpoint, account system or payment path",
          "No deployment or indexing, so the site is not publicly discoverable",
        ],
      },
      {
        heading: "How a limitation leaves this register",
        body: "A limitation should be removed only when the thing it describes has been established, and the route out of the register is the same for each item.",
        paragraphs: [
          "First, the capability or artifact has to exist on a named build or in a reviewed document. Second, it has to have been exercised in a way that could be reproduced. Third, the result has to be recorded with its scope, so that the claim that replaces the limitation is bounded. Fourth, the claim has to be reviewed against the site's standard before it is published.",
          "Only then does the line come out. A limitation is not removed because work has started, because a demonstration went well or because a page was rewritten. It is removed when the evidence that contradicts it exists and can be inspected.",
          "Until then the line stays, and the site is more useful for it. A register that shrinks for presentational reasons stops being a register and becomes a marketing page with a serious tone.",
        ],
      },
      {
        heading: "Limitations that apply to this website itself",
        body: "Most of this register concerns the products and the services, but the website has its own limits, and they belong here rather than in a footnote about the build.",
        paragraphs: [
          "The website is a static build under local review. It is not deployed, not indexed and not monitored, so it cannot report an incident or a service level. Its search is a client-side index over a fixed set of pages, not a search service, and it will not find content that has not been built. Its assistant is a source-finding shell, not a model-backed conversation.",
          "The website also cannot accept a submission. Every form prepares a draft and stops, and there is no verified channel to receive a message. That is a limit on what a visitor can accomplish here, not merely an implementation detail, because it means the site can start a conversation and cannot complete one.",
          "Where a limit belongs to the website rather than to a product, it is easy to overlook, because a website feels like infrastructure rather than an artifact. This register treats it as an artifact, with the same obligation to state what it cannot yet do.",
        ],
      },
      {
        heading: "What a reader should do with a limitation",
        body: "A register of limits is only useful if it changes what a reader does next. The guidance below is what this page intends a limitation to prompt.",
        paragraphs: [
          "A limitation should stop a reader from relying on something that does not exist, and it should point at the honest alternative. Where a capability is not established, the alternative is usually to treat the description as a direction, to ask a scoped question, or to wait for a release record. None of those is a failure; each is the correct response to the state.",
          "A limitation should also not be over-read. Saying that a capability has not been demonstrated is not the same as saying it will not work, and it is not the same as saying it is unsafe. It is a statement about evidence, and it should be read as one. The distinction between unproven and disproven is the same one the evidence page draws, and it holds here.",
          "Where a limitation concerns a safety-critical or regulated use, the reader's next step is not to look for reassurance on this site but to apply the standard their own context requires. This site cannot supply that standard, and it does not pretend that a page of limits substitutes for one.",
        ],
      },
      {
        heading: "Limitations in how this site describes itself",
        body: "Some limits are about the products, and some are about the way this site writes about them. The second kind is easy to miss and worth recording.",
        paragraphs: [
          "This site is written by people, and its descriptions can lag the position they describe. A page may use a word that was accurate when it was drafted and is weaker or stronger than the current state. The dated record on the release page is the corrective, and a reader who finds a mismatch should trust the record over the prose.",
          "The site also cannot describe what it does not know. Where a product is in development, the honest description is a direction, and a direction is necessarily less precise than a specification. A reader looking for a specification should read the absence as a limit rather than as an omission that a longer page would fill.",
          "Finally, the site is not a source of engineering advice. It explains methods and states boundaries, and it does not evaluate a specific design, material or application. Where a reader needs that evaluation, the correct route is a scoped human conversation, not a page.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page lists what has not been established. It does not establish anything in the affirmative, and it should not be read as a complete or exhaustive account.",
        paragraphs: [
          "It does not establish that the items listed are the only limitations. It is a register maintained by people, and it can be incomplete; the absence of a line does not mean the absence of a limit.",
          "It does not establish that any listed item is being worked on, or that it will be resolved. Intent belongs on the roadmap page, and this page deliberately makes no promise about any entry.",
          "It does not establish the scope of any future release, the behaviour of any unreleased product, or the terms of any service. It states a current position, dated by its content, and it will be wrong the moment that position changes without an update.",
        ],
        links: [
          ["Read the evidence standard", "/evidence/"],
          ["Check current availability", "/status/"],
          ["See the direction and its uncertainty", "/roadmap/"],
          ["Understand the data boundary", "/trust/"],
        ],
      },
    ],
  },
  {
    path: "/releases/",
    title: "How a release would be recorded, and why none is published.",
    eyebrow: "Releases · Availability and records",
    description:
      "What the word release means here, the current state of each product, and the record that would have to accompany an artifact before any distribution link appeared.",
    status: "UNVERIFIED",
    action: "/evidence/",
    sections: [
      {
        heading: "What the word release means here",
        body: "A release is a specific, dated, inspectable thing: a build that was produced, tested and made available with a record of what it contains and what it does not. The word is used narrowly on this site so that it cannot be stretched to cover a plan.",
        paragraphs: [
          "A release is not a version number on its own, a page that describes a feature, or a repository that contains work. It is the point at which a named artifact becomes available to someone outside the team that built it, together with the information that person needs to decide whether to use it.",
          "That definition is deliberately strict because the alternative is loose. If a release could be announced by a blog post, a roadmap could quietly become a release history, and a reader would have no way to tell what they could actually obtain.",
          "The consequence is that this page is mostly about absence. No release is published for any ZylForge product, and the honest function of the page is to describe what a release record would contain and to state the current position without dressing it up.",
        ],
      },
      {
        heading: "The current state of each product",
        body: "Four pillars are described on this site, and their states differ in ways that matter to a reader deciding what to do next.",
        paragraphs: [
          "ZylForge Engineering is in development. There is no public build, no supported platform list and no release date. The capability pages describe a direction and are written to be read as a direction rather than as a feature list.",
          "ZylCode is planned. Its workflow is described as an intention, and no public release exists. The Android learning experience is an educational preview: a limited form for evaluation that is not a complete or supported product. The iOS learning direction is not released, and signed distribution remains pending.",
          "The human-delivered services are the one thing a visitor can engage with today, and they begin with a written scope review rather than a download. That is the only current availability on the site, and it is a service rather than a product release.",
        ],
      },
      {
        heading: "Why no release date is published",
        body: "No release date appears anywhere on this site, and the reason is not secrecy. It is that a date would be a claim the evidence does not support.",
        paragraphs: [
          "A release date is a prediction about work that has not been done, on a build that has not been produced, passing tests that have not been written. Publishing one would convert an intention into an expectation, and the site would then be judged against a number it invented.",
          "The dependencies are also real. A signed desktop build depends on platform-specific signing and a distribution route. A mobile release depends on store review and device testing. A documentation release depends on a build to document. None of those is a matter of effort alone, and several are outside the team's direct control.",
          "The honest alternative is to describe the direction, state the gates that stand between the direction and a release, and decline to attach a date to either. A reader who wants a signal can follow the evidence page and the roadmap, both of which will change before a release appears.",
        ],
      },
      {
        heading: "The anatomy of a release record",
        body: "If a release were published, it would be accompanied by a record. The record is not decoration; it is the thing that makes the release checkable and the claims around it bounded.",
        paragraphs: [
          "A record missing the last two items would be an announcement rather than a release record. The point of the list is that a reader could, in principle, obtain the artifact, verify it is the artifact described, and understand what was and was not tested before deciding to use it.",
        ],
        items: [
          "The product name and the exact version identifier",
          "The release date and the build from which the artifact was produced",
          "The supported platforms and any platform-specific caveat",
          "The installation or distribution route, and whether it is signed",
          "A checksum or hash for the artifact, with the algorithm named",
          "The release notes, describing what changed and what did not",
          "The known issues and the limits of the testing performed",
          "The evidence links: tests run, scope covered and results observed",
        ],
      },
      {
        heading: "What a version number would have to identify",
        body: "A version number is useful only if it identifies a specific artifact. A number that maps to a moving branch, or to a set of features that changed after the number was assigned, identifies nothing.",
        paragraphs: [
          "At minimum, a version would have to pin the source state, the build configuration and the platform target. Two builds with the same number on different platforms are different artifacts, and a claim about one does not transfer to the other without a test on the other.",
          "The number would also have to be stable. If behaviour changed under the same number, every claim attached to it would become ambiguous, and the evidence record for the release would stop describing the thing a user had. This is why version discipline is a prerequisite for evidence, not a bureaucratic extra.",
          "Since no product is released, no version number exists to discuss, and the site does not invent one. The purpose of describing the requirement is to show what would have to be true before a number meant anything at all.",
        ],
      },
      {
        heading: "Platform, distribution and the difference between them",
        body: "A build and a way to obtain it are separate facts, and a release record has to establish both.",
        paragraphs: [
          "A build is an artifact. Distribution is the route by which someone receives it: a signed installer, an app store, a test channel or a controlled handover. A build can exist without distribution, and distribution without a build is impossible. Saying that something works on desktop describes neither.",
          "Each route carries its own obligations. A signed installer needs a signing identity and a verification step. A store listing needs review, a policy-compliant description and a privacy disclosure. A controlled handover needs a scope agreement and a recipient. None of these is implied by the others.",
          "No distribution route is offered by this site. There is no store badge, no download link and no test channel, and their absence is stated rather than left to be discovered. A badge without a verified listing would be the kind of claim this site exists to avoid.",
        ],
      },
      {
        heading: "Known issues and how they would be listed",
        body: "Every release has issues, and a release record that lists none is either untested or dishonest. The way issues are listed matters as much as whether they are.",
        paragraphs: [
          "A known issue is most useful when it names the affected version, the symptom, the conditions that trigger it, any workaround and whether a fix is expected. An issue without a version is a rumour; an issue without conditions cannot be reproduced; an issue without a workaround leaves the user stuck.",
          "The list should also state what was not tested. A release that was exercised on one platform and not another has a testing gap, and the gap belongs in the record beside the issues rather than in a support conversation later.",
          "Since no release exists, there are no issues to list. The commitment the site can make now is about the form the list would take, not about its contents, and it makes no claim that a future release would have few issues.",
        ],
      },
      {
        heading: "How a release would be communicated",
        body: "A release would be announced where the record lives, and the announcement would point at the record rather than replace it.",
        paragraphs: [
          "The release page would carry the record: version, date, platforms, distribution route, checksum, notes, issues and evidence links. A shorter note might point to it from elsewhere, but the note would not be the source of truth. This prevents the common failure where a summary sentence drifts away from the artifact it describes.",
          "The announcement would state plainly what the release is and is not. If it is a preview, it would say so. If a platform is unsupported, it would say so. If the testing was narrow, it would say so. A release note that only lists improvements is a marketing document, and this site would rather publish a plainer one.",
          "There would also be a way to know the record had changed. Because nothing is deployed yet, there is no feed, no notification and no subscription; a reader would check the page. That is a limitation of the current build, and it is stated here rather than implied.",
        ],
      },
      {
        heading: "What would have to be true before a release appears",
        body: "The gates between the current state and a release are not a schedule. They are conditions, and each one has to hold before the next is meaningful.",
        paragraphs: [
          "Until all of these hold, the correct statement is that there is no release, which is what this page says. The list is published so that the absence is legible as a set of unmet conditions rather than an unexplained silence.",
        ],
        items: [
          "A build exists that is reproducible from a stated source state",
          "The build has been tested, and the tests and results are recorded",
          "A distribution route exists and has been verified end to end",
          "The artifact is signed or hashed, and the verification step is documented",
          "Supported platforms are stated, with the untested ones named as untested",
          "Known issues are listed with conditions and workarounds where they exist",
          "Release notes, install instructions and limits are written and reviewed",
          "The claim attached to the release matches the evidence recorded for it",
        ],
      },
      {
        heading: "Pre-release states and why they are not releases",
        body: "Between a direction and a release there are intermediate states, and naming them prevents an intermediate state from being read as a release.",
        paragraphs: [
          "A prototype is a build made to answer a question, often for the team that built it, and it is not distributed. A preview is a limited form shared for evaluation, with no promise of support or completeness. A candidate is a build being assessed for release, which may be withdrawn. None of these is a release, and none carries the obligations a release record describes.",
          "The site does describe one preview: the Android learning experience. It is an educational preview, which means a limited form exists for evaluation and the rest of the definition above applies. It is not a released product, and the label should not be read as a softer word for one.",
          "Naming the intermediate states is useful because it gives a reader a way to interpret a future announcement. If a build appears and is described as a preview or a candidate, that description carries information: it says the artifact is not a release and the support obligations do not yet attach.",
        ],
      },
      {
        heading: "What an update to an existing release would require",
        body: "A release is not finished when it is published. It generates a version history, and the obligations of the first release repeat, in a smaller form, with every update.",
        paragraphs: [
          "An update needs its own version identifier, its own notes describing what changed and what did not, and its own statement of what was tested. It also needs a way for a user of the previous version to know it exists and to decide whether to move. A silent update is a change the user did not consent to and cannot evaluate.",
          "An update also has to decide what happens to the previous version. If it is withdrawn, the reason and the route back should be stated. If it remains available, the record should say so, so that a user who pinned the older version is not left guessing whether it is still supported.",
          "None of this exists yet, because there is no first release to update. Describing it here is a way of showing that the release page's standard is not a one-off gate but a discipline that would continue. A site that can describe the update process before it has a release is more likely to follow it after.",
        ],
      },
      {
        heading: "How a withdrawn release would be handled",
        body: "Releases are sometimes withdrawn, and a record that cannot describe a withdrawal is incomplete.",
        paragraphs: [
          "A release might be withdrawn because it contains a defect, because a dependency changed, because a platform revoked a signature, or because it was published in error. In each case, a user who already installed it needs to know, and a user who has not needs to be stopped. A record that only describes additions cannot do either.",
          "The honest handling is to state the withdrawal on the release page, keep the record visible rather than deleting it, and explain what a user should do. Deleting the page would erase the history that a reader might be relying on, and it would make the version number ambiguous for anyone who already had it.",
          "No release has been published, so no release has been withdrawn. Describing the handling in advance is part of the same discipline the rest of the page describes: the record exists to serve the person who has the artifact, not to present a tidy history.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes how a release would be recorded and states that none is published. It does not establish a release, a schedule or a capability.",
        paragraphs: [
          "It does not establish that any product is available, downloadable, installable or supported. It does not establish a version number, a build, a platform list or a distribution route for anything, because none exists.",
          "It does not establish a release date, a release order or a completion percentage. No date is promised here, and none should be inferred from the order in which products are described.",
          "It does not establish that the release record described above is the final form. It is the standard this site would apply, and it would be reviewed against a real build before it governed a real release.",
        ],
        links: [
          ["Read the evidence standard", "/evidence/"],
          ["See what has not been established", "/limitations/"],
          ["Read the direction and its uncertainty", "/roadmap/"],
          ["Check current availability", "/status/"],
        ],
      },
    ],
  },
  {
    path: "/roadmap/",
    title: "Direction with the uncertainty left in.",
    eyebrow: "Roadmap · Direction and uncertainty",
    description:
      "What is being worked on and what is merely intended, why a roadmap is not a commitment, and why items move without the direction being wrong.",
    status: "UNVERIFIED",
    action: "/releases/",
    sections: [
      {
        heading: "What a roadmap is and is not",
        body: "A roadmap is a statement of direction. It is not a schedule, not a commitment and not a description of anything that exists. This page tries to hold that distinction in every sentence it contains.",
        paragraphs: [
          "A roadmap is useful because it tells a reader where attention is going, which helps them decide whether to wait, to look elsewhere or to ask a question now. It is dangerous because it is read as a promise, and a promise about unreleased work is one of the easiest claims to make and one of the hardest to keep.",
          "The test this page applies is simple. If a sentence could be read as a commitment to deliver something by some time, it does not belong here. If it describes a direction and leaves the outcome open, it does. That is why the page contains more about uncertainty than about features.",
          "Nothing here should be read as establishing that any item will be built, that any order is fixed or that any dependency will resolve. The roadmap is a view of intent, dated by its content, and it is expected to change.",
        ],
      },
      {
        heading: "The difference between working on and intending",
        body: "Two states are often collapsed into one on public roadmaps, and separating them is the most useful thing this page can do.",
        paragraphs: [
          "Working on means effort is being applied now, and there is something concrete that could be shown if it were appropriate to show it. Intending means the direction is agreed and the work has not started, or has started only in the sense of being planned. The difference matters because the first has a foundation and the second does not.",
          "A roadmap that presents intention with the confidence of work in progress is misleading even when every word of it is true. The reader infers momentum that may not exist and plans around it. The honest presentation separates the two and, where it can, says which is which.",
          "This page does not publish a completion percentage, a sprint count or a timeline, because none of those would be grounded in evidence. What it can do is describe the direction and state the uncertainty plainly, which is more useful than a precise number that means nothing.",
        ],
      },
      {
        heading: "Engineering direction, stated as intent",
        body: "The engineering direction is to connect requirements, geometry, analysis, manufacturing preparation and evidence into one reviewable workflow. That is a direction, not a description of a product.",
        paragraphs: [
          "The intent is that a person could move from a requirement to a reviewable result without losing the assumptions along the way, and that the record of what was assumed, what was computed and what was checked stays with the work. The value is in the traceability, not in any single operation.",
          "What exists today is a description of that direction and a set of boundaries. ZylForge Engineering is in development, and no capability on the engineering pages is asserted as available. The direction should be read as an argument about how the work should be done, not as a feature list.",
          "The uncertainty is substantial. Which operations are feasible, on which platforms, at what precision, and with what dependencies are all open questions that would be answered by a build and a test rather than by a plan. The roadmap states the direction and leaves those answers where they belong.",
        ],
      },
      {
        heading: "ZylCode direction, stated as intent",
        body: "The ZylCode direction is a reviewable software-development loop: understand a project, plan a change, make it, run it, inspect the result, repair and verify, and retain the evidence. It is planned, and nothing about it is released.",
        paragraphs: [
          "The intent is that a change to a codebase would be accompanied by a record of what was understood, what was intended, what was run and what was observed. That record is the point: it turns a green check into something a person can inspect later, and it makes the difference between a passing result and a scoped, inspectable one.",
          "There is no product to evaluate. No agent, repository-analysis capability, integration or verification feature is offered, and the planned behaviour should not be read as available. The direction is a design position about how software work should leave evidence behind.",
          "The uncertainty is large and mostly technical: which languages and project shapes are tractable, how permissions and tool boundaries are enforced, what happens when a step fails, and how much of the loop can run without a human in it. None of those has an answer that could be published as a fact today.",
        ],
      },
      {
        heading: "Learn direction, stated as intent",
        body: "The Learn direction is to teach engineering first principles in a form that a learner can use on the device they have. The Android experience is an educational preview; the iOS direction is not released.",
        paragraphs: [
          "The intent is that a learner works through a concept, a worked example with units, a practice step and a check, and finishes knowing what the method assumes and where it stops being valid. The subject matter is deliberately foundational, because units, estimation and clearance reasoning do not expire when a tool changes.",
          "What exists is a limited preview and a set of written lessons. What does not exist is a complete curriculum, a credential, an institutional administration layer or a hosted course. The direction toward those is stated as a direction and is not a claim that they are built.",
          "The uncertainty includes access, devices, data handling in a classroom and the review a pilot would require. Those are conditions rather than dates, and the roadmap states them as conditions so that a reader can see what would have to be settled before the direction became a product.",
        ],
      },
      {
        heading: "Services direction, stated as human work",
        body: "The services direction is different from the product directions because part of it already exists. Services are human-delivered work, and they begin with a written scope review.",
        paragraphs: [
          "The intent is that a person with a real job, whether a fabrication brief, a bill of materials, a cut list or a piece of engineering documentation, can describe it, have it reviewed, and receive a scoped deliverable. The review is not a formality; it is where the assumptions in the brief get tested before anyone commits material or machine time.",
          "What exists today is the ability to prepare a brief locally and to start a scoped conversation. What does not exist is a published price list, a guaranteed turnaround, an automated commissioning path or a delivered customer outcome that could be shown. The service is real; its commercial terms are agreed per engagement.",
          "The direction is to make the review more consistent and the deliverables more inspectable, but the roadmap makes no promise about capacity, pricing or timing. Those belong in a written scope, not in a direction statement.",
        ],
      },
      {
        heading: "Why items move, and what moving means",
        body: "Items move on a roadmap, and the reasons are ordinary rather than dramatic. What matters is that moving is stated rather than hidden.",
        paragraphs: [
          "Work moves because a dependency turned out to be harder than expected, because a prerequisite was not in place, because a different item became more valuable, or because the evidence required for the original item could not be obtained. Some of these are within the team's control and some are not.",
          "Moving does not mean the direction was wrong, and it does not mean the item is abandoned. It means the conditions for it were not met in the order assumed. A roadmap that never changes is either not being used or not being honest.",
          "This page does not record a history of moves, because doing so would require dates and a level of project detail that the site does not publish. It states the principle instead: items are expected to move, and the correct response to a move is to update the direction rather than to defend the old one.",
        ],
      },
      {
        heading: "Dependencies that are outside our control",
        body: "Several things stand between the direction and any product, and not all of them can be resolved by effort.",
        paragraphs: [
          "Naming these is not an excuse. It is the reason a date cannot be published without inventing one. A roadmap that ignores its dependencies is a wish list with better formatting, and this page would rather state the dependencies than hide them behind a timeline.",
        ],
        items: [
          "Platform signing and distribution review for any desktop or mobile release",
          "Store policy and review timelines for a mobile build",
          "The existence of a build to document before documentation can be verified",
          "Legal review of terms, privacy and licence documents before publication",
          "Media rights and consent before any real capture or programme image is used",
          "The availability of people to perform scoped service work",
          "The outcome of accessibility review, which cannot be asserted in advance",
        ],
      },
      {
        heading: "How this roadmap is reviewed and dated",
        body: "A roadmap without a review process becomes a historical document that readers still treat as current. The intention here is to keep the direction reviewed and to make its age visible.",
        paragraphs: [
          "The page is reviewed as the underlying position changes, and it is expected to change more often than the product pages because it describes intent rather than state. When an item moves from intended to in progress, or from in progress to released, the roadmap should reflect that rather than quietly retain the older wording.",
          "The site does not currently publish a per-item review date, because doing so would imply a tracking discipline that is not yet in place. What it does publish is the principle: a direction statement should be read as current only until the next review, and the absence of a date is itself a limit.",
          "The honest position is that this page is maintained by people, that it can lag, and that a reader should treat any item on it as an intention until a release record says otherwise. Where the two disagree, the release record wins.",
        ],
      },
      {
        heading: "What is not on this roadmap",
        body: "A roadmap is defined as much by what it excludes as by what it lists, and the exclusions are worth stating.",
        paragraphs: [
          "This roadmap does not list every piece of work, only the directions that a reader would need in order to decide whether to wait, to ask or to look elsewhere. Internal refactoring, tooling changes and maintenance are not listed, because they do not change what a reader can do and listing them would create the impression of progress without substance.",
          "It does not list anything with a date, for the reasons the release page gives. It does not list anything as committed, because no direction here is a commitment. And it does not list customer or partner work, because none is approved for publication and inventing one would be exactly the kind of claim this site avoids.",
          "The exclusions are not a way of hiding work. They are a way of keeping the roadmap readable and honest. A roadmap that lists everything at the same level of confidence tells a reader nothing about where the real uncertainty is, which is the one thing a roadmap should communicate.",
        ],
      },
      {
        heading: "How to read the roadmap alongside the release record",
        body: "The roadmap and the release page answer different questions, and reading them together is more useful than reading either alone.",
        paragraphs: [
          "The release page states what exists. The roadmap states what is intended. When the two are read together, the gap between them is the honest measure of how far the direction is from anything a reader could obtain. That gap is the most useful number on the site, and it is deliberately not reduced to a percentage.",
          "The two pages should also agree. An item that appears as intended on the roadmap and as available on the release page would be a contradiction, and the release record would win, because it is the one that describes an artifact. If a reader finds such a contradiction, the correct conclusion is that one page is stale, and the dated record is the more reliable.",
          "Where a direction has no corresponding release, the roadmap is the only description of it, and it should be read as intent rather than as a plan. That is the limit this page states in its final section, and it is the reason the roadmap avoids the vocabulary of delivery.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page states a direction and leaves the uncertainty visible. It does not establish a plan, a schedule or a capability.",
        paragraphs: [
          "It does not establish that any item described will be built, that any order is fixed, or that any dependency will resolve. It does not establish a release date, a completion percentage or a delivery sequence.",
          "It does not establish that the directions described are technically feasible, affordable or supportable. Feasibility is a property of a build and a test, and no such build exists for the products described here.",
          "It does not establish that the roadmap is current. It is a view of intent, maintained by people, and it should be read alongside the release page, which states what actually exists, and the limitations page, which states what does not.",
        ],
        links: [
          ["Read how releases would be recorded", "/releases/"],
          ["See what has not been established", "/limitations/"],
          ["Check current availability", "/status/"],
          ["Read the evidence standard", "/evidence/"],
        ],
      },
    ],
  },
  {
    path: "/status/",
    title: "Every pillar and surface, stated once.",
    eyebrow: "Status · Current availability",
    description:
      "The current availability of each pillar and interactive surface on this site, stated plainly, with the honest note that nothing is deployed, indexed or monitored.",
    status: "UNVERIFIED",
    action: "/releases/",
    sections: [
      {
        heading: "What this page is for",
        body: "This page exists so that a visitor can find the current availability of every pillar and surface in one place, without assembling it from several pages or inferring it from the polish of the site.",
        paragraphs: [
          "It is written as a position rather than a feed. Nothing on this site is monitored in a way that would let it report an incident or a maintenance window, so a live status board would be a fiction. What can be stated honestly is what exists, what does not, and what each state means.",
          "The states used here are the same small vocabulary used across the site: in development, planned, preview, and human-delivered. None of them means available in the sense a download page would use, and this page is explicit about that because available is the word most likely to be misread.",
          "A reader looking for a single sentence should take this one: nothing on this site is deployed or indexed, no product is downloadable, and the only thing a visitor can engage with today is a human-delivered service that begins with a written scope review.",
        ],
      },
      {
        heading: "Engineering: in development",
        body: "ZylForge Engineering is in development. There is no public build, no supported platform, no installation route and no version to which a capability could be attached.",
        paragraphs: [
          "The capability pages describe a direction: requirements, geometry, analysis, manufacturing preparation, drawings and a bounded AI assistant. Those descriptions are arguments about how the work should be done, not a feature list for something you can obtain.",
          "No solver accuracy, format coverage, analysis capability, drawing output or machine readiness is asserted. Each of those would require a named build, a test and a recorded result before it could be stated, and none of those exists. The status is therefore a direction with a stated boundary rather than a partial product.",
          "What a visitor can do with this today is read the direction and, if they have a real fabrication or documentation need, start a scoped conversation through the services path. That is the honest next step from an in-development product.",
        ],
      },
      {
        heading: "ZylCode: planned",
        body: "ZylCode is planned. Its workflow direction is described, and no part of it exists as a public release.",
        paragraphs: [
          "The direction is a reviewable software loop: understand, plan, build, run, inspect, repair, verify and retain evidence. It is a design position about how software work should leave a trace, and it is stated as an intention rather than a capability.",
          "No integration, agent, repository analysis, verification feature or developer interface is offered. There is no SDK, no hosted service and no local daemon available, and nothing on the ZylCode pages should be read as a description of something that runs today.",
          "The status carries no date. Planned does not mean coming soon in the sense of a scheduled delivery; it means the direction is agreed and the product is not built. Any statement about when that would change would be a prediction this site declines to make.",
        ],
      },
      {
        heading: "Learn: an educational preview",
        body: "Learn is an educational preview. A limited Android experience exists for evaluation, and the iOS direction is not released.",
        paragraphs: [
          "A preview means a limited form is available to look at, and it deliberately does not mean complete, supported or suitable for a classroom without review. The written lessons on the site are the most complete part of Learn, and they are educational material rather than a product.",
          "What does not exist is a full curriculum, a credential, an institutional administration layer, a hosted course or a signed iOS build. The direction toward those is stated as a direction. No store listing, test channel or distribution link is offered, and no participation or outcome figure is published because none has been measured.",
          "For a learner, the honest next step is to read a written lesson and work through it. For an institution, it is to describe the audience and access requirements before discussing a pilot. Neither step depends on a claim that the product is finished.",
        ],
      },
      {
        heading: "Services: human-delivered, beginning with scope review",
        body: "The services are the one thing on this site a visitor can engage with today. They are human-delivered work, and they begin with a written scope review rather than a download or an order.",
        paragraphs: [
          "A scope review is a conversation about a specific job, followed by a written statement of what would be done and on what terms. It is where the assumptions in a brief get tested, and it is the gate before any commitment of material, machine time or money. Nothing is commissioned by preparing an enquiry.",
          "What does not exist is a published price list, a guaranteed turnaround, an automated quoting path or a delivered customer outcome that could be shown. Commercial terms are agreed per engagement, and this site accepts no payment and starts no delivery clock.",
          "The honest description of availability is therefore narrow and precise: the conversation exists, the deliverable does not exist until it is scoped and agreed. A visitor who reads only one sentence of this page should read that one.",
        ],
      },
      {
        heading: "This website: a static local-review build",
        body: "The website itself is a static build under local review. It is not deployed, not indexed and not connected to any operational backend.",
        paragraphs: [
          "Static means the pages are pre-rendered files rather than a server application assembled per visitor. That shape limits what the site can collect and what it can do: there are no accounts, no uploads, no server-side submissions and no payment processing.",
          "Local review means the build is being checked before publication. No index-removal decision, hosting announcement or launch date is made here. A visitor reaching these pages is seeing a candidate rather than a published property, and the difference matters for anything they might infer about availability.",
          "The consequence is that the site makes no claim to be discoverable, monitored or supported. Search engines have not been invited to index it, no uptime is measured, and there is no incident history because there is nothing yet running in a way that could have one.",
        ],
      },
      {
        heading: "The Job Pack builder and what it does with your input",
        body: "The Job Pack builder is the most interactive surface on the site, so its behaviour deserves a precise statement.",
        paragraphs: [
          "It runs entirely in the browser. It holds your answers in the page, assembles them into a brief, and offers a copy action and an option to open the brief in your own email client. It does not submit to a server, because there is no endpoint, and it does not create an account, an order or an acceptance reference.",
          "What it produces is a document you control, not an approval and not a quotation. The brief records what you tell it, and checking it remains your responsibility. No price, lead time or delivery date is generated, and none is implied by the structure of the output.",
          "This is a deliberate boundary rather than a missing feature. Sending a brief to a server would create retention and consent obligations that are not yet ready to be met, so the local design is the honest one for the current state.",
        ],
      },
      {
        heading: "Forms, email and what happens when you press a button",
        body: "The forms on this site prepare drafts. It is worth being exact about what a button does, because a button is where a visitor's expectation is most likely to exceed the implementation.",
        paragraphs: [
          "Pressing the primary action validates the required fields and prepares text for you to copy or save. It does not send anything, create a ticket or start a response clock. Nothing leaves the page until you choose to move it.",
          "The optional email action opens your own mail client with a draft you can review and edit before sending. If you send it, delivery then depends on your mail provider and ours, which is a boundary the website does not control and does not describe on their behalf.",
          "There is no support portal, no account and no status monitoring. The honest summary is that the site can help you compose a message and cannot yet receive one through a reviewed channel. That channel is a prerequisite for any submission feature, and it is not in place.",
        ],
      },
      {
        heading: "What is not deployed, indexed or monitored",
        body: "Three absences shape how this status page should be read, and they are worth stating together with the other surfaces that do not exist.",
        paragraphs: [
          "Because none of these exist, this page cannot report an incident, a maintenance window or a service level. It reports a position instead. When the position changes, the page changes; until then, a reader should treat the absences as the current state rather than as things temporarily missing.",
        ],
        items: [
          "Not deployed: no public hosting decision is announced and no launch date is promised",
          "Not indexed: no search engine has been invited to include these pages",
          "Not monitored: no uptime, error rate or incident history is measured or reported",
          "No accounts: there is no login, profile or session identity",
          "No uploads: no file is accepted or stored by the site",
          "No submissions: no form sends to a server",
          "No payments: no order, price or delivery commitment is created here",
          "No product downloads: nothing on this site is installable",
        ],
      },
      {
        heading: "The assistant and what it can and cannot do",
        body: "The assistant is a surface on this site, so its current state belongs on this page rather than only on its own.",
        paragraphs: [
          "The assistant is a source-finding shell over approved pages. It helps a visitor locate the page that addresses a question and cites what it finds. It does not send the question to a model, does not retrieve from outside this site, and does not certify any design, calculation or engineering result.",
          "That is a deliberately narrow scope, and it is the honest one until a reviewed provider and retrieval boundary exist. A shell that points at approved sources can be wrong about which page is relevant, but it cannot invent an engineering answer, because it is not generating one. That limitation is the point rather than a shortfall to be apologised for.",
          "When a provider is configured, the assistant's behaviour would change, and so would this description. Until then, a visitor should treat the assistant as a way to navigate the site, not as an authority on anything it returns.",
        ],
      },
      {
        heading: "How to tell a status change from a status restatement",
        body: "Status pages drift when a rewrite is mistaken for a change. It is worth saying what would count as an actual change in the position.",
        paragraphs: [
          "A restatement is a page rewritten to say the same thing more clearly. It does not change what a visitor can do. A change is a product becoming downloadable, a preview becoming a released build, a form endpoint being enabled, a release record appearing, or a service acquiring published terms. Only the second list alters the position this page describes.",
          "The distinction matters because a reader may revisit and find different wording without a different reality. If the wording changes and the position does not, the honest reading is that the page was edited, not that anything shipped. A status page that implies progress through edits alone is a marketing page in a factual costume.",
          "Where a real change occurs, the release page would be updated first, because it carries the artifact record. This page would follow it. A reader looking for a genuine change should watch the release record, and treat this page as the summary that follows.",
        ],
      },
      {
        heading: "What a visitor can accomplish here today",
        body: "A status page that lists states can still leave a reader unsure what they can actually do, so it is worth stating that directly.",
        paragraphs: [
          "A visitor can read the product directions and the evidence standard. They can work through the written learning lessons. They can use the Job Pack builder to assemble a brief locally and copy or email it. They can prepare an enquiry or a quote request as a draft and send it from their own mail client. And they can start a scoped conversation about a human-delivered service.",
          "A visitor cannot download a product, create an account, upload a file, pay for anything, or receive an automated response. They cannot search a live catalogue of released artifacts, because none exist. And they cannot obtain a price, a lead time or a delivery commitment from the site, because those are agreed in writing per engagement.",
          "Setting the two lists beside each other is the clearest way to state the current position. The gap between them is not an accident of the build; it is the honest shape of a site whose products are in development and whose services begin with a conversation.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page states current availability across the site. It does not establish that anything is available, supported or scheduled.",
        paragraphs: [
          "It does not establish that any product is downloadable, installable or usable, that any service is bookable, or that any preview is complete. It restates states rather than upgrading them.",
          "It does not establish a release date, a launch date or a schedule. It does not establish that the site will be deployed or indexed, and it makes no claim about uptime or support.",
          "It does not establish that the states listed here are permanent. They are a position dated by their content, and a reader should check the release and roadmap pages for the record of what actually exists and what is only intended.",
        ],
        links: [
          ["Read how releases would be recorded", "/releases/"],
          ["See the direction and its uncertainty", "/roadmap/"],
          ["Read the evidence standard", "/evidence/"],
          ["See what has not been established", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/security/",
    title: "The posture, without a certificate to point at.",
    eyebrow: "Security · Posture and disclosure",
    description:
      "What is in scope today for a static site with no accounts, uploads or server submission, what is out of scope, and how a concern could be reported once a channel exists.",
    status: "UNVERIFIED",
    action: "/contact/",
    sections: [
      {
        heading: "What is in scope today",
        body: "The scope of a security statement has to be stated before the statement, because a posture that sounds broad and covers little is worse than one that sounds narrow and is accurate.",
        paragraphs: [
          "What is in scope is a static website: pre-rendered files, a small amount of client-side code, and no server application. There are no accounts, no logins, no uploads and no server-side form submission. The interactive surfaces are a theme preference stored locally, a Job Pack builder that assembles text in the browser, and forms that prepare drafts.",
          "That scope is small, and its security properties follow from its shape rather than from controls applied on top. A static site has no database to breach, no session to hijack and no server-side input to inject into, because there is no server-side application processing input.",
          "The honest caveat is that static is a description of the site's code, not of everything around it. The hosting environment, the mail path and any future endpoint are separate systems with their own properties, and this page does not describe them because they are not finalised.",
        ],
      },
      {
        heading: "What is deliberately out of scope",
        body: "Several things a reader might expect a security page to cover are not covered, and it is more honest to say so than to imply coverage through silence.",
        paragraphs: [
          "Out of scope does not mean ignored. It means the thing does not exist yet, and a security claim about it would be a claim about nothing. When any of these is built, it would need its own threat model, its own controls and its own evidence before it could be described here.",
          "The purpose of listing the absences is to prevent a reader from assuming that a page titled security has assessed systems that are not present. It has assessed a static site, and that is the whole of the current surface.",
        ],
        items: [
          "No account, authentication or authorisation system exists to be secured",
          "No server-side input handling, because there is no server-side application",
          "No file upload or document storage",
          "No payment or financial data handling",
          "No hosted API, daemon or integration endpoint",
          "No customer or project data stored by this site",
          "No monitoring, logging pipeline or incident response process",
        ],
      },
      {
        heading: "Why there is no certification to cite",
        body: "This site holds no security certification, has not been audited by a third party and does not claim compliance with any framework.",
        paragraphs: [
          "No SOC 2 report exists. No ISO 27001 certification exists. No penetration test has been performed and no summary of one is published. Those absences are stated plainly because the alternative, a badge or a logo or a sentence implying an assessment, would be a false claim, and a false security claim is worse than a missing one.",
          "Certification would also be premature. A certification assesses a defined system against a standard. The products described on this site are in development and the website is under local review, so there is no stable system to assess. Certifying a candidate build would produce a document about something that no longer existed by the time it was read.",
          "What can be offered instead is a precise description of a small attack surface and an honest account of what has not been checked. That is less reassuring than a badge and more useful than one, because it can be verified against what the site actually does.",
        ],
      },
      {
        heading: "How a vulnerability would be reported",
        body: "A report needs a route, and the route has to be one that actually receives a message. This site does not yet have a verified security contact, and that is the first thing to state.",
        paragraphs: [
          "There is no dedicated security mailbox and no bug-bounty programme. The contact route on this site prepares a draft and does not submit to a server, so it cannot serve as a confidential disclosure channel. Until a reviewed address exists, a reporter should not send sensitive detail through an unverified path.",
          "The intention is that a report would go to a named address that is monitored, with an acknowledgement that the message was received. A channel that silently discards a report is worse than no channel, because it creates the impression that a disclosure has been handled.",
          "What a reporter can do today is describe the nature of a concern without including exploit detail or personal data, and ask for a channel. That is an awkward answer, and it is the honest one for a build with no verified operational contact.",
        ],
      },
      {
        heading: "What a report should contain",
        body: "When a channel exists, a useful report will be one that can be reproduced and scoped. The fields below are the minimum that make a report actionable rather than merely alarming.",
        paragraphs: [
          "The instruction to remove secrets is deliberate. A report that includes a live credential has created a second problem while describing the first. Screenshots should be cropped to the relevant region, and personal data should be described rather than attached.",
        ],
        items: [
          "The page or route affected, with the address as observed",
          "The browser or client and its version",
          "The steps to reproduce, in order, without assuming prior knowledge",
          "The expected behaviour and the observed behaviour, stated separately",
          "Whether the issue exposes data, and if so which data",
          "Whether the issue is reachable without an account",
          "Any evidence, with secrets and personal data removed",
          "A way to contact the reporter, if they wish to be contacted",
        ],
      },
      {
        heading: "What we would do with a report, and what we cannot promise",
        body: "A disclosure process makes promises, and the promises have to be ones that can be kept by a small effort with no security function yet established.",
        paragraphs: [
          "What can be promised is that a report reaching a verified channel would be read, acknowledged and assessed against the scope described on this page. If the issue is in scope and reproducible, the response would be to fix it and to state what changed. If it is out of scope, the response would say so and explain why.",
          "What cannot be promised is a response time, a fix window, a bounty or public credit. Those require an operational process that does not exist. Promising them and then missing them would be worse than declining to promise at all.",
          "It is also worth stating what would not happen. A report would not be used to silence a reporter, and a concern would not be dismissed because the surface is small. A small surface can still carry a real issue, particularly in the client-side code that assembles a brief.",
        ],
      },
      {
        heading: "The supply-chain and dependency position",
        body: "A static site still depends on software: the framework, the build tooling and the packages that produce the pages. Those dependencies are part of the posture.",
        paragraphs: [
          "The build uses a small set of well-known packages, and the site ships no third-party analytics, advertising or tracking code. That reduces the number of parties that could observe a visitor and the number of scripts that could change the page's behaviour after publication.",
          "What is not claimed is a full software bill of materials, a dependency-vulnerability scan or a policy for how updates are reviewed. Those are reasonable practices, and the honest position is that they are not yet documented here. A reader should not infer a supply-chain programme from the absence of tracking scripts.",
          "The direction is that dependencies would be pinned, reviewed and recorded, and that a build would be reproducible from a stated state. None of that is established today, and this page says so rather than implying a discipline that is not in place.",
        ],
      },
      {
        heading: "Threats this static site does not carry",
        body: "Some classes of risk are genuinely reduced by the shape of the site, and naming them is a fair statement rather than a boast.",
        paragraphs: [
          "There is no server-side session to fix, so session fixation and session hijacking do not apply. There is no database, so SQL injection and mass data extraction do not apply. There is no file upload, so malicious-file handling does not apply. There is no account system, so credential stuffing and account takeover do not apply.",
          "That list is useful because it shows where the risk is not, which helps a reader reason about where it is. The remaining surface is the client-side code, the content itself, the hosting environment and any future endpoint. The first two are within reach of this project; the last two are not yet determined.",
          "The statement is scoped to the current build. Adding an account system or a form endpoint would remove several of these absences at once and would require a fresh assessment rather than an extension of this one.",
        ],
      },
      {
        heading: "What would have to change for this page to change",
        body: "This page describes a posture for a static, local-review site. It would become inaccurate the moment the site stopped being one.",
        paragraphs: [
          "Each of those is a change to the system, not to the wording, and each would require evidence before it could be described. The page would be updated alongside the change rather than after it, because a stale security statement is a misleading one.",
        ],
        items: [
          "A server-side endpoint would introduce input handling, rate control and retention obligations",
          "An account system would introduce authentication, session management and account recovery",
          "An upload path would introduce file handling, storage and scanning responsibilities",
          "A payment path would introduce financial data handling and a compliance surface",
          "A hosted integration would introduce an external boundary and a dependency on a provider",
          "A monitoring pipeline would introduce logs that themselves need retention and access rules",
          "A verified security contact would change the reporting section from an intention to a route",
        ],
      },
      {
        heading: "The client-side code and its trust boundary",
        body: "The most significant code on a static site runs in the visitor's browser, so its trust boundary deserves a specific statement.",
        paragraphs: [
          "Client-side code is delivered to the browser and executes there. That means the visitor can read it, and it means the visitor's browser is the environment in which it runs. There is no server-side secret it can hold, and no server-side authority it can exercise. Anything the code does with your input happens on your machine.",
          "The Job Pack builder is the clearest case. It assembles a brief from your answers in the page, and it cannot send that brief anywhere because there is no endpoint. The security consequence is that the brief's confidentiality depends on your device, not on a server that might be breached. It is also the reason there is no account: there is nothing to authenticate against.",
          "The limit of this statement is that it describes the code this project controls. A browser extension, a compromised device or a network intermediary sits outside the boundary, and the site cannot describe their behaviour. Where a visitor's environment is not trustworthy, the site's static design does not make it so.",
        ],
      },
      {
        heading: "What a future assessment would have to cover",
        body: "If this project were ever assessed, the assessment would need a defined scope, and the scope would follow the system rather than the label.",
        paragraphs: [
          "An assessment of a static site would cover the client-side code, the content pipeline, the build tooling and the hosting configuration. It would state what was tested, on which build, and what was excluded. It would record findings with their severity and their status, and it would be dated, because a finding fixed yesterday is different from one fixed a year ago.",
          "An assessment of a product would be a different exercise entirely. It would need a released build, a threat model, and a scope covering the network behaviour the trust page describes. It could not be produced for a product in development, because there would be no stable system to assess.",
          "No such assessment exists for anything described on this site, and this page does not imply one is planned. The purpose of describing what an assessment would cover is to make clear that the absences on this page are absences of work performed, not oversights in wording.",
        ],
      },
      {
        heading: "What encryption is and is not claimed here",
        body: "Encryption is often cited as a security property without a scope, and a scope is exactly what it needs.",
        paragraphs: [
          "This site is served over an encrypted transport, which means the connection between a visitor's browser and the host is protected in transit. That is a property of the hosting and transport layer, and it guards against observation of the connection. It says nothing about what happens at either end, and it is not a claim about the confidentiality of anything a visitor types, because nothing a visitor types is transmitted.",
          "At rest, the site stores no server-side data, so there is no data-at-rest encryption to describe. The one thing that persists on a visitor's device is a theme preference, which is not sensitive and is not encrypted. The Job Pack brief exists in page memory and is lost on reload unless the visitor copies it out.",
          "The honest summary is that transport encryption is a baseline the hosting provides, not a control this project has implemented, and that there is no data store here whose encryption could be described. A security page that listed encryption as a feature without that scope would be claiming credit for a default.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a security posture for a static site and states where that posture is not documented. It does not establish certification, assessment or immunity.",
        paragraphs: [
          "It does not establish that this site is secure, certified, audited or compliant with any framework. No SOC 2, ISO 27001, penetration test or third-party assessment exists, and none is claimed.",
          "It does not establish a response time, a fix window or a disclosure channel, because no verified security contact exists. It does not establish that the dependencies are free of known issues, because no dependency review has been recorded.",
          "It does not establish the security properties of any product, hosting environment or mail path, none of which is released, finalised or described here. It describes the current build's surface and the honest limits of what has been checked.",
        ],
        links: [
          ["Understand the data boundary", "/trust/"],
          ["Read the website privacy notice", "/legal/privacy/"],
          ["See what has not been established", "/limitations/"],
          ["Check current availability", "/status/"],
        ],
      },
    ],
  },
  {
    path: "/downloads/",
    title: "Why there is nothing to download, and what would change that.",
    eyebrow: "Downloads · Distribution prerequisites",
    description:
      "No desktop, Android or iOS download is offered here, and this page states the conditions a build would have to satisfy before a distribution link could appear.",
    status: "UNVERIFIED",
    action: "/releases/",
    sections: [
      {
        heading: "The honest current answer",
        body: "There is nothing to download from this site. No desktop build, no Android package, no iOS build and no source archive is offered, and this page exists to explain why rather than to leave the absence unexplained.",
        paragraphs: [
          "A download is a promise in a file. Offering one asserts that the artifact is built, that it is what it claims to be, that it will run on a stated platform, and that there is a route to support it. None of those assertions can be made for any ZylForge product today, because none is released.",
          "The products are described honestly: ZylForge Engineering is in development, ZylCode is planned, Learn is an educational preview and the services are human-delivered work. None of those states includes a downloadable artifact, and this page does not invent one to fill a gap.",
          "What a visitor can do instead is read the release page for how availability would be recorded and the status page for the current position. If they have a real fabrication or documentation need, the services path is the one thing that can be engaged today, and it begins with a scope review.",
        ],
      },
      {
        heading: "Why a page is not a distribution channel",
        body: "It is worth separating two things that look similar: a page that describes a product and a page that delivers it.",
        paragraphs: [
          "A description can be written before a build exists. A distribution cannot. The moment a link offers a file, several obligations attach: the file must be the right file, it must be safe to run, it must be supported on the platform claimed, and there must be a way to tell a user if it is withdrawn or replaced.",
          "A site can therefore be rich in product description and empty of downloads without being inconsistent. The inconsistency would be the reverse: a download link with no build behind it, or a build with no version, no checksum and no notes.",
          "This page takes the position that an absent download is a statement about readiness rather than a gap in the website. The website is capable of offering a file; it declines to until there is a file worth offering, with the record that makes it trustworthy.",
        ],
      },
      {
        heading: "What a downloadable build would need first",
        body: "Before a download appeared, a set of conditions would have to hold. The list is the same one the release page describes, viewed from the perspective of the person clicking the link.",
        paragraphs: [
          "Until every item on that list holds, a download would be a file without a context, and a file without a context is exactly what this site is built to avoid. The list is published so that the absence is legible as unmet conditions rather than a decision to withhold.",
        ],
        items: [
          "A build produced reproducibly from a stated source state",
          "A version identifier that pins the artifact and does not move",
          "A signed or hashed artifact, with the verification step documented",
          "A stated set of supported platforms, and the untested ones named",
          "Installation instructions with prerequisites and a rollback route",
          "Release notes describing what changed and what did not",
          "Known issues, with conditions and workarounds where they exist",
          "A distribution route that has been verified end to end",
        ],
      },
      {
        heading: "Signing, checksums and what each one proves",
        body: "Two artifacts are often described as if they proved the same thing, and they do not. A checksum and a signature answer different questions.",
        paragraphs: [
          "A checksum, such as a hash, helps establish that a file is unchanged. If the hash you compute matches the published hash, the bytes you received are the bytes that were published. It does not say who published them, whether they are safe or whether the software is correct. A checksum is an integrity check, not a trust decision.",
          "A signature helps establish a signing relationship: that a particular key signed the artifact, and by extension that the artifact came from whoever holds that key. It still does not certify that the software is correct or suitable for a particular use. A signed artifact can be a signed bad artifact.",
          "Neither one certifies the engineering. This distinction matters on a site about evidence, because it is easy to present a hash as if it were an audit. A hash is a statement about bytes; an audit is a statement about a process, and no audit exists here.",
        ],
      },
      {
        heading: "Platform support is a claim, not a checkbox",
        body: "A supported platform is a claim that the artifact was tested on that platform and is expected to work there. A list of logos is not the same thing.",
        paragraphs: [
          "Supporting a platform means more than producing a binary for it. It means the build was exercised on that operating system or device, at a stated version, and that the known issues include anything observed. A platform that was built for but not tested is untested, and saying so is part of the claim.",
          "The claim also has a boundary. A desktop build tested on one operating system version does not transfer to another without a test. An Android build tested on one device family does not transfer to the rest. An iOS build that is unsigned is not distributable at all.",
          "No platform list exists for any ZylForge product, because no build exists to test. The purpose of stating the requirement is to make clear that a future list would be a set of tested claims rather than a set of intentions.",
        ],
      },
      {
        heading: "Release notes and the version record",
        body: "A download without release notes asks the user to install something they cannot evaluate. The notes and the version record are what make the file legible.",
        paragraphs: [
          "Release notes describe what changed since the previous version and what did not. That second half is unusual and useful: a user needs to know whether a fix they were waiting for is in this build or the next one, and a note that only lists improvements leaves them guessing.",
          "The version record ties the notes to the artifact. It states the version identifier, the date, the build source and the platforms covered, so that a note about a version refers to a specific file rather than to a general idea of the product at a moment in time.",
          "Because no version exists, there are no notes to publish and no record to reference. This page describes the form the record would take, and it does not present a placeholder as if it were a history.",
        ],
      },
      {
        heading: "Installation instructions and their dependencies",
        body: "An installer is not a self-contained experience. It sits on top of a platform, and its instructions have to name what the platform must provide.",
        paragraphs: [
          "A useful set of installation instructions states the prerequisites, including operating system version, storage, and any runtime or permission the application needs, before the steps, so that a user who cannot meet them stops before downloading rather than after. It then gives the steps in order, the expected result and the common failure cases.",
          "It also gives a way back. An uninstall route and a rollback to a previous version are part of respecting the user's machine. An installer that cannot be reversed is a liability, particularly for anything that touches project files.",
          "None of this exists for a ZylForge product, because there is no installer to document. The documentation standard on this site requires prerequisites, exact steps, expected results and failure cases, and no topic can meet it without a build to describe.",
        ],
      },
      {
        heading: "What would accompany a download when one exists",
        body: "When a download eventually appears, it should arrive with a small set of companions, and each one answers a question the user would otherwise have to ask.",
        paragraphs: [
          "The last item is the one that ties the download to this site's standard. A file with no evidence behind it is a file with no claim attached, and a file with an unbounded claim is worse. The companions exist so that the claim and its limits travel with the artifact.",
        ],
        items: [
          "The artifact itself, on a verified distribution route",
          "A checksum, with the algorithm named, so the file can be verified",
          "A signature where the platform supports one, with the key described",
          "Release notes covering changes and non-changes",
          "Installation instructions with prerequisites and an uninstall route",
          "The supported platform list, including what was not tested",
          "Known issues with conditions and workarounds",
          "Links to the evidence recorded for the release, and its limits",
        ],
      },
      {
        heading: "How to follow this page without polling it",
        body: "There is no notification, feed or subscription on this site, and it is worth being clear about how a reader should watch for a release given that.",
        paragraphs: [
          "The release page and this page are the record. Because nothing is deployed or monitored, there is no alerting mechanism, and a reader would check the pages rather than wait to be told. That is a limitation of the current build, and it is stated rather than left to be discovered.",
          "The pages are expected to change before a download appears, because the conditions described above would be met in the record before they were met in a file. A reader watching for a release should watch the release page, where the version, platform and evidence would be stated first.",
          "No email list, account or subscription is offered, and none is implied. A reader who wants to ask about access can prepare a scoped enquiry, but should not expect an automatic notification, because no such system exists.",
        ],
      },
      {
        heading: "Why controlled access is not offered instead",
        body: "A common middle path between a public download and no download is controlled access: a build shared privately with named recipients. This site does not offer that either, and the reason is worth stating.",
        paragraphs: [
          "Controlled access sounds lighter than a public release, but it carries most of the same obligations. A build handed to a named recipient is still an artifact that must be correct, safe to run and supported on a stated platform. It still needs a version, notes and a way to withdraw it. The audience is smaller; the standard is not.",
          "It also adds obligations a public release does not have. A recipient list is personal data, the terms of the access need to be agreed, and the support expectation has to be explicit. Offering controlled access without those in place would be a release with a smaller record, which is the opposite of what this site is trying to do.",
          "If a build existed and were shared under controlled access, this page would say so, name the conditions and point at the record. Until then, the honest statement is that there is no access route of any kind, public or private, and a reader should not read the absence of a public link as the presence of a hidden one.",
        ],
      },
      {
        heading: "What this page would say on the day a build exists",
        body: "A page that explains an absence should be able to describe the sentence that would replace it, and this one can.",
        paragraphs: [
          "On the day a build exists, this page would state the product, the version and the date. It would name the supported platforms and the ones that were not tested. It would give the distribution route and the verification step, link the release notes and the known issues, and point at the evidence recorded for the release. It would say what the download is not, including its limits and the support it does not carry.",
          "It would also state who can obtain it and on what terms, because a download is not merely a file; it is a relationship with everyone who installs it. Where a build is a preview, the page would say so in the first sentence rather than in a footnote, because a reader who installs the wrong thing has already spent the effort.",
          "None of that exists to publish today. Writing the shape of the sentence in advance is useful because it shows the standard the page would hold itself to, and it makes the current absence legible as unmet conditions rather than as a gap in the website.",
        ],
      },
      {
        heading: "Where to look if you need something to install now",
        body: "A reader who has arrived expecting a download may still have a real need, and the honest answer is to point at what exists rather than at what does not.",
        paragraphs: [
          "If the need is software to install, this site cannot meet it, and no amount of reading will change that. The products are in development or planned, and there is no build to distribute. A reader in that position should treat the direction pages as a description of intent and look elsewhere for something usable today.",
          "If the need is fabrication documentation, a bill of materials, a cut list or engineering documentation, the services path is the one that can be engaged now, and it begins with a written scope review rather than a download. If the need is to learn, the written lessons are available to read, and the Android experience is an educational preview.",
          "The point of stating this is not to redirect a visitor away from the site. It is to make sure that a reader who needs something to install is not left waiting for a page that will not provide it, and that a reader who can be helped by a service or a lesson knows where to go.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page explains why there is nothing to download and what would have to change. It does not establish a download, a schedule or a capability.",
        paragraphs: [
          "It does not establish that any product is downloadable, installable, supported or available on any platform. Nothing on this site is offered as a file, and no store listing, test channel or distribution link exists.",
          "It does not establish a release date, a platform list or a version number. It does not establish that a download will ever appear, or that the conditions described above would be met in any particular order.",
          "It does not establish that a future artifact would be safe, correct or suitable for any purpose. Those would be claims requiring evidence recorded against a named build, and no such build exists today.",
        ],
        links: [
          ["Read how releases would be recorded", "/releases/"],
          ["Check current availability", "/status/"],
          ["Read the evidence standard", "/evidence/"],
          ["See what has not been established", "/limitations/"],
        ],
      },
    ],
  },
];

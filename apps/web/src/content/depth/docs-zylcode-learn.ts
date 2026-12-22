/**
 * Depth sections for the ZylCode agent-facing articles and the Learn articles
 * that are not yet covered by `docs.ts`.
 *
 * Six routes are written here — three in the ZylCode family (/docs/zylcode/
 * agents/, /docs/zylcode/providers/, /docs/zylcode/security/) and three in the
 * Learn family (/docs/learn/ios/, /docs/learn/content-model/,
 * /docs/learn/ai-tutor/). Each extends material that is already published
 * rather than restating it: the ZylCode map, projects and memory-and-evidence
 * articles, and the Learn index and Android preview, all live in `docs.ts`.
 *
 * Claim discipline matches the rest of the documentation. Every route here is
 * CONCEPT or PLANNED, so nothing states that the software performs an
 * operation. The writing describes the domain and what a published reference
 * would have to contain. Source existing, a test passing, a behaviour observed
 * and a product being available are kept apart, and only the first may be
 * asserted here. No version, download, price, date, count, provider name,
 * benchmark or accuracy figure appears, and every limit is stated in the same
 * section as the claim it bounds.
 */
import type { PageSection } from "../types";

export const zylcodeLearnDocs: Record<string, PageSection[]> = {
  "/docs/zylcode/agents/": [
    {
      heading: "An agent is a loop with a boundary",
      body: "An agent is best understood as a loop that repeats until a condition is met, wrapped in a boundary that decides what the loop may touch.",
      paragraphs: [
        "The loop is the familiar part: the agent observes a state, decides on an action, performs it and observes the result. What distinguishes one agent from another is rarely the loop itself, which is close to universal, but the boundary around it — the states it may reach and the actions it may take.",
        "The boundary is a safety property rather than a feature. A loop without a boundary does not merely risk doing the wrong thing; it has no definition of the right thing, because nothing has stated which actions were permitted in the first place. The boundary is what makes the loop's behaviour reviewable.",
        "This article describes the loop, the boundary and the points at which a run should stop and ask. It does not describe a released runtime, because none exists, and it does not name an autonomy level, because a level is a claim about behaviour that would need a build behind it.",
      ],
      items: [
        "Observe, decide, act, observe again",
        "The boundary decides what may be touched",
        "A boundary is a safety property, not a feature",
        "No runtime or autonomy level is claimed",
      ],
    },
    {
      heading: "The four steps of a loop",
      body: "Every agent loop can be described as four steps, and naming them is what allows a run to be examined step by step.",
      paragraphs: [
        "The steps are observation, decision, action and verification. Observation gathers the state the agent will reason about, whether that state is a file, a command result or a message. Decision selects an action against a goal. Action performs it, changing something outside the agent. Verification then checks whether the change achieved what was intended.",
        "The last step is the one most often skipped, and its absence is what turns a loop into a sequence of guesses. An action without verification produces a run that cannot say whether it succeeded; it can only say that it stopped. Those are different statements about the same run.",
        "The steps are worth documenting separately because a failure can be located in any one of them. A wrong observation, a poor decision, a failed action and a missed verification all produce bad outcomes, and a record that does not separate the four cannot tell a reviewer which of them actually occurred.",
      ],
      items: [
        "Observation gathers the state",
        "Decision selects against a goal",
        "Action changes something outside",
        "Verification is the step most often skipped",
      ],
    },
    {
      heading: "Why the boundary belongs to the task",
      body: "The set of permitted actions should be a property of the task being performed rather than of the tool performing it.",
      paragraphs: [
        "A tool has a maximum reach: the files it can read, the commands it can run, the services it can contact. A task has a smaller, purposeful reach: the files that matter to it and the commands that advance it. Confusing the two is how a run touches far more than the task required.",
        "Declaring the boundary per task also makes it arguable. A reviewer can look at a stated boundary and say that it is too wide or too narrow, which is a productive disagreement. A boundary that is merely the tool's maximum reach cannot be argued with, because it was never a decision anybody made.",
        "The boundary is therefore closer to a specification than to a setting. It states what this task is allowed to do, in the way a scope of work states what a contract covers, and like a scope it can be reviewed before the work begins rather than after it is finished.",
      ],
      items: [
        "A tool has a maximum reach",
        "A task has a purposeful, smaller reach",
        "A stated boundary can be argued with",
        "Closer to a specification than a setting",
      ],
    },
    {
      heading: "The three kinds of action and their rising cost",
      body: "Agent actions fall into three kinds — reading, writing and executing — and the three differ in how easily a mistake can be undone.",
      paragraphs: [
        "Reading inspects state and leaves it unchanged, so an error costs a wrong conclusion and nothing else. Writing alters an artefact, so an error must be corrected in the artefact. Executing runs something whose effects may reach beyond the project entirely, and those effects are frequently not reversible at all.",
        "The distinction is not about danger in the abstract but about reversibility. A read can simply be repeated. A write can usually be reverted if it was recorded. An execution may have sent a message, spent money, removed a resource or changed a system that nobody was watching at the time.",
        "Because the costs rise in that order, the authority granted to an agent should rise in the same order, and the level of review should rise with it. Treating the three as one undifferentiated action is how a system ends up able to execute everything it can read.",
      ],
      items: [
        "Reading leaves state unchanged",
        "Writing alters an artefact",
        "Execution may reach beyond the project",
        "Authority should rise with the cost",
      ],
    },
    {
      heading: "When an agent must stop and ask",
      body: "A bounded agent needs explicit conditions under which it halts and waits, and those conditions are the heart of the design.",
      paragraphs: [
        "Some conditions are about confidence: the agent cannot determine the intent, or two plausible actions would produce different results. Some are about consequence: the next action is irreversible, or it reaches a resource the task never mentioned. Some are about novelty: the situation is unlike anything the task anticipated.",
        "What the conditions share is that the agent can recognise them without needing to be right about the outcome. A stop condition is not a judgement that something will go wrong; it is a rule that says this class of action is not mine to take alone. That makes it checkable.",
        "The alternative to explicit stop conditions is a threshold held implicitly in the agent's reasoning, which cannot be reviewed and cannot be tested. A published reference would have to state the conditions, because a condition that is not stated is a condition that cannot be relied on by anyone.",
      ],
      items: [
        "Uncertain intent",
        "An irreversible or unmentioned consequence",
        "A situation unlike anything anticipated",
        "A stop condition is a rule, not a prediction",
      ],
    },
    {
      heading: "Reversibility as the deciding property",
      body: "When a run must choose between two paths, reversibility is often the property that should decide, because it preserves the option to change course.",
      paragraphs: [
        "An irreversible action closes off alternatives. Once a message is sent or a branch is deleted, the state from which other choices were possible is gone. A reversible action keeps those alternatives open, so a later correction is a matter of undoing rather than of repairing.",
        "This is why a sensible design prefers the reversible version of an action where one exists: writing to a new file rather than overwriting, staging a change rather than committing it, drafting a message rather than sending it. Each of these defers the irreversible step to a point where a person can see what is about to happen.",
        "Deferring is not the same as refusing. The irreversible action may still be the right one; the argument is only that it should happen after review rather than before it. A run that front-loads irreversible steps removes the chance to catch a mistake cheaply, while one that defers them keeps that chance alive.",
      ],
      items: [
        "Irreversible actions close off alternatives",
        "Prefer the reversible version where one exists",
        "Deferral is not refusal",
        "Review before the irreversible step, not after",
      ],
    },
    {
      heading: "Recording a run so it can be reviewed",
      body: "A run that is not recorded cannot be reviewed, and the record has to capture more than the final state.",
      paragraphs: [
        "The final state of a project shows where the run ended and nothing about how it got there. The interesting material is the path: which actions were taken, in what order, against what observation, and which of them were verified. A record of the destination alone is a record of a fact rather than of a decision.",
        "A useful record also captures the boundary the run was given, because the same sequence of actions means different things under different authorities. An action that was permitted is a success; the identical action taken outside the boundary is a fault, and only the boundary distinguishes the two cases.",
        "Recording is a design obligation rather than a logging afterthought. If the record is assembled from whatever the runtime happened to emit, it will omit exactly the reasoning that made the run reviewable in the first place. The record has to be designed alongside the loop, not bolted on afterwards.",
      ],
      items: [
        "The path, not only the destination",
        "The observation behind each decision",
        "Which steps were verified",
        "The boundary the run was given",
      ],
    },
    {
      heading: "What a reviewer looks for in a run",
      body: "A reviewer examining a recorded run looks for a small number of things, and their absence is as informative as their presence.",
      paragraphs: [
        "The reviewer asks whether the goal was stated before the actions or reconstructed after them, because a goal written to fit the outcome is not a goal. They ask whether each action followed from the preceding observation, or whether some steps appear without a stated reason.",
        "They ask which steps were verified and how. A run whose verification is a restatement of the intention, such as noting that a file was updated, has verified nothing at all. Real verification observes an effect rather than restating a plan, and a reviewer can tell the difference on inspection.",
        "Finally, they ask where the run stopped and why it stopped there. A run that finished cleanly and a run that met a boundary and waited are different outcomes, and a record that renders both as complete has hidden the more important of the two from the reader.",
      ],
      items: [
        "Was the goal stated before the actions?",
        "Does each action follow from an observation?",
        "What was verified, and how?",
        "Where did the run stop, and why?",
      ],
    },
    {
      heading: "Autonomy as a spectrum, not a switch",
      body: "Autonomy is a range rather than a setting, and describing it as a switch hides the decisions that matter most.",
      paragraphs: [
        "At one end an agent proposes and a person performs every action. At the other it performs a sequence and reports afterwards. Between those ends sit many arrangements: acting freely on reads, asking before writes, asking before executions, asking only when a stop condition fires.",
        "The arrangement matters more than the label. Two systems both described as semi-autonomous may grant completely different authorities, and the label will not tell a reader which of the two they are looking at. Naming the boundary a system operates under is more useful than naming the level it is said to occupy.",
        "This is why the documentation resists a level vocabulary. A level invites comparison between two systems along a single axis, when the meaningful differences are usually spread across several at once, and one number cannot carry them all, whereas a stated boundary can.",
      ],
      items: [
        "From propose-everything to act-and-report",
        "The arrangement matters more than the label",
        "A level hides the boundary",
        "Authorities differ on several axes at once",
      ],
    },
    {
      heading: "Failure modes particular to loops",
      body: "A loop introduces failure modes that a single action does not have, and they are worth naming separately.",
      paragraphs: [
        "The first is repetition without progress: the agent performs an action, observes no change and performs it again. Without a rule that detects a lack of progress, the loop can run indefinitely while appearing to work, which is harder to notice than an outright error would be.",
        "The second is drift: each step is defensible on its own, and the sequence wanders away from the goal. Drift is invisible step by step and obvious only in the record, which is another reason the record has to be readable as a whole rather than checked step by step.",
        "The third is over-reach: the agent uses an authority it was granted for one purpose to advance another. Each of these failures is a property of the loop rather than of any single action, so each has to be addressed in the design of the loop itself.",
      ],
      items: [
        "Repetition without progress",
        "Drift away from the goal",
        "Over-reach beyond the granted purpose",
        "Failures of the loop, not of one step",
      ],
    },
    {
      heading: "What a published agent reference would have to state",
      body: "A published reference for an agent direction would have to state a specific list of things, each against a named build.",
      paragraphs: [
        "It would state the loop's steps and what each one is allowed to observe. It would state how a task's boundary is declared, where that declaration lives and who may widen it. It would state the stop conditions and what happens when one fires, including whether the run resumes or ends.",
        "It would state what a run record contains and how it can be read, because a record whose format is undocumented is a record only its author can use. It would state the failure modes the design anticipates and how each is detected rather than merely tolerated.",
        "The list is a standard rather than a plan. It describes what would have to be true of a reference before a reader could rely on it, not the contents of a document that has not been written. No runtime exists in a released form, so none of this is claimed today.",
      ],
      items: [
        "The loop's steps and what each may observe",
        "How a task boundary is declared and widened",
        "The stop conditions and what follows",
        "The contents and format of a run record",
        "The failure modes, and how each is detected",
      ],
    },
    {
      heading: "Reading an agent's behaviour critically",
      body: "A reader can apply the boundary concept to any autonomous tool today, without a released build, by asking a fixed set of questions.",
      paragraphs: [
        "Ask what the tool may read, write and execute, and whether those three authorities are separated or granted together. Ask who decided the boundary and whether it can be inspected before a run begins rather than inferred from its effects afterwards.",
        "Ask what the tool does when it is uncertain, and whether that behaviour is a stated rule or an emergent tendency. Ask what the record of a run contains and whether it would let a stranger reconstruct the decisions without having watched the run.",
        "Ask what the tool cannot undo, and whether it defers those steps for review. These questions are useful regardless of the tool in front of the reader, because they are questions about authority and record rather than about a particular implementation, and any autonomous system can be asked them.",
      ],
      items: [
        "What may it read, write and execute?",
        "Who set the boundary, and can it be inspected?",
        "What happens on uncertainty?",
        "What can it not undo?",
      ],
    },
    {
      heading: "Where agent questions lead",
      body: "The routes below connect the agent loop to the boundaries it operates within, the security model that contains it and the evidence discipline that governs the family.",
      paragraphs: [
        "Projects explains why a boundary that is not declared cannot be enforced, which is the same principle the agent boundary rests on, applied to the files an agent may reach. The security article covers what a run may touch and how that reach is contained.",
        "Memory and evidence explains what is retained between runs and why an unrecorded change is, for the purposes of review, not a change at all. The ZylCode map places the whole family within a wider direction that is planned rather than released.",
        "The family is short because the honest material is short, and the agent direction is no exception. What can be stated today is the shape of the problem — a loop, a boundary and a record — and the questions a reader should ask of any tool that claims to operate autonomously.",
      ],
      items: [
        "Scope and boundaries — projects",
        "Containment — security",
        "Retention and record — memory and evidence",
        "The wider direction — the ZylCode map",
      ],
      links: [
        ["ZylCode — projects", "/docs/zylcode/projects/"],
        ["ZylCode — security", "/docs/zylcode/security/"],
        ["ZylCode — memory and evidence", "/docs/zylcode/memory-evidence/"],
        ["ZylCode", "/docs/zylcode/"],
      ],
    },
  ],

  "/docs/zylcode/providers/": [
    {
      heading: "A provider is an abstraction, not a capability",
      body: "The word provider names a connection to a model backend, and the connection is an abstraction rather than a statement about what any backend can do.",
      paragraphs: [
        "A provider is the layer through which a workflow reaches a model: an endpoint, a credential, a set of configuration that says where requests go. Naming a provider says nothing about the quality, speed or suitability of what answers, because those are properties of a particular service at a particular time.",
        "Treating the provider as an abstraction has a practical consequence: the workflow's description should not depend on which backend is behind it. If the description only makes sense for one service, the abstraction has leaked, and the reader has been given a claim about a service rather than about a capability.",
        "This article describes what a provider boundary is, why sending source to a service is a disclosure, and what a change of provider does to the reproducibility of earlier work. It does not name a service or a model, because naming one as supported would be a claim no build has established.",
      ],
      items: [
        "An endpoint, a credential, a configuration",
        "A connection, not a statement of quality",
        "The abstraction should not depend on one backend",
        "No service is named as supported",
      ],
    },
    {
      heading: "What the provider boundary contains",
      body: "A provider boundary is made of configuration, and each part of that configuration is a decision rather than a default.",
      paragraphs: [
        "The boundary includes where requests are sent, which credential authenticates them, which model is requested and what limits apply. Each is configuration because each can change without the workflow's logic changing, and each change alters what leaves the machine and what comes back to it.",
        "Because these are configuration, they belong in a stated place rather than scattered through code. A reader should be able to find what a workflow is configured to contact without reading the implementation, in the same way a reader can find a build's dependencies without reading its source.",
        "The documentation's position is that configuration is the honest place to describe external dependence. A workflow that contacts a service has a configuration entry for it, and that entry is what a reader reviews when deciding whether to trust the workflow with a working repository.",
      ],
      items: [
        "Where requests are sent",
        "Which credential authenticates them",
        "Which model is requested",
        "What limits apply",
      ],
    },
    {
      heading: "Sending source is a disclosure",
      body: "Routing source code to a hosted service sends that code to a third party, and that is a disclosure regardless of what the service promises.",
      paragraphs: [
        "Disclosure is a property of the transfer, not of the recipient's intentions. Once code has left the machine it has been shared, and the questions that follow — how long it is retained, who can read it, whether it trains anything — are questions about the recipient rather than about whether a disclosure occurred.",
        "This matters because the decision to disclose is easy to make by accident. A workflow that contacts a service by default has made the decision on the user's behalf, and a user who did not know the transfer happened cannot have consented to it in any meaningful sense.",
        "The documentation's position is that disclosure should be deliberate: the workflow should make it visible which operations send code and which do not, so that the decision belongs to the person whose code it is. A default is not a decision when its consequences are invisible.",
      ],
      items: [
        "Disclosure is a property of the transfer",
        "A default makes the decision invisibly",
        "The decision belongs to the code's author",
        "Which operations send, and which do not",
      ],
    },
    {
      heading: "Why a provider name is not a capability",
      body: "Naming a provider describes where a workflow connects, not what it can do, and the two are frequently conflated.",
      paragraphs: [
        "A capability is a claim about behaviour: this workflow can explain a function, or summarise a module, or propose a change. A provider is a claim about routing. A workflow that reaches a service through one provider may have exactly the same capabilities as one that reaches another, or none at all.",
        "The conflation is tempting because a provider name is concrete and a capability is not. But a reader who takes the provider as evidence of capability has inferred something the configuration does not state, and that inference will not survive contact with a build that was actually exercised.",
        "The documentation therefore keeps routing and behaviour apart. It can state which service a workflow is configured to contact, because that is a fact about configuration. It cannot state what the workflow can do, because that is a fact about behaviour, and behaviour requires a verified build to describe.",
      ],
      items: [
        "A capability is a claim about behaviour",
        "A provider is a claim about routing",
        "Configuration does not state capability",
        "Behaviour needs a verified build",
      ],
    },
    {
      heading: "Configuration as the source of truth",
      body: "Configuration is where the truth about external dependence lives, and an absent configuration is itself a statement.",
      paragraphs: [
        "When a workflow is configured to contact a service, the configuration records where, with which credential and under what limits. When it is not configured, the honest reading is that the workflow has no provider, not that it has a default one hidden somewhere in the implementation.",
        "This makes absence informative. A reader can look at a workflow with no provider configuration and conclude that any behaviour requiring a model is unavailable rather than silently substituted. Stating that plainly is more useful than letting a reader assume a fallback exists by default.",
        "Configuration also gives a place to record change. If a workflow moves from one provider to another, the configuration records the move, and any earlier conclusion drawn under the previous configuration can be re-examined against the new one rather than carried forward unexamined.",
      ],
      items: [
        "Configured: where, with what credential",
        "Unconfigured: no provider, not a hidden default",
        "Absence is informative",
        "Configuration records a change of provider",
      ],
    },
    {
      heading: "Fallback and what it changes",
      body: "Fallback, meaning the use of a second service when the first is unavailable, changes what a workflow is rather than merely where it sends requests.",
      paragraphs: [
        "A fallback is easy to describe as resilience and hard to reason about as a claim. If a workflow may reach two different services, then its behaviour depends on which one answered, and a result produced through the fallback is a result produced under different conditions from one produced through the primary.",
        "The documentation's position is that fallback should be visible rather than silent. A reader who is told that a request may go to a secondary service can judge whether that is acceptable for their code; a reader who is not told cannot, and may have disclosed material to a service they did not choose.",
        "Fallback also affects reproducibility. Repeating a run under a fallback may produce a different result from the original, and a conclusion that does not record which service answered cannot be reproduced, so a reviewer has no way to tell whether a difference came from the change or from the service.",
      ],
      items: [
        "Behaviour depends on which service answered",
        "Visible fallback, not silent",
        "Fallback can disclose to an unchosen service",
        "Reproducibility needs the service recorded",
      ],
    },
    {
      heading: "Failure modes at the provider boundary",
      body: "The provider boundary is where several distinct failures originate, and they are worth separating because they call for different responses.",
      paragraphs: [
        "A request may time out, returning nothing. It may be refused, returning an error. It may be truncated, returning a partial answer that reads as complete. It may be limited, returning a degraded answer under a usage cap. Each of these is a different condition and none is a correct result.",
        "The dangerous case is the one that looks like success. A truncated answer and a complete one can be indistinguishable without a check, and a workflow that treats any returned text as an answer will carry the truncation forward as though it were whole. A cap that degrades quality rather than refusing is the same problem in another form.",
        "The documentation's position is that the boundary should distinguish these conditions explicitly. A workflow that cannot tell a refusal from a truncation cannot tell a failure from a success, and a reader cannot tell either, which makes every downstream conclusion uncertain in a way the reader cannot see.",
      ],
      items: [
        "Timeout: nothing returned",
        "Refusal: an error returned",
        "Truncation: a partial answer that reads as complete",
        "A cap that degrades rather than refuses",
      ],
    },
    {
      heading: "A change of provider and reproducibility",
      body: "Changing the provider behind a workflow changes the conditions under which earlier results were produced, even when the workflow's logic is unchanged.",
      paragraphs: [
        "A result produced through one service is a result produced under that service's behaviour at that time. After the provider changes, the same input may produce a different output, and the earlier result becomes a claim about a configuration that no longer exists.",
        "This is the same problem that retention and revision address elsewhere in the family: a conclusion is tied to the state it was drawn from, and when the state changes the conclusion has to be re-examined rather than assumed to still hold.",
        "The documentation's position is that a provider change should be recorded as a change, with the date and the services involved, so that results before and after can be told apart. A silent change makes a workflow's history unreadable, which is worse than a change that is visible and understood.",
      ],
      items: [
        "A result belongs to a configuration",
        "A change can alter the output",
        "Record the change and its date",
        "Re-examine earlier conclusions",
      ],
    },
    {
      heading: "Credentials are configuration, not content",
      body: "A credential authenticates a request, and it should never be treated as material a workflow reasons about or reports.",
      paragraphs: [
        "A credential is a secret that grants access. Because it is configuration, it belongs in a place designed for secrets rather than in the source a workflow reads, and because it is secret it should not appear in a record of what a run did.",
        "The risk is that a workflow which reads a working tree may read a credential that happens to sit in it. That is a problem about the boundary of what is read, which the projects article addresses, and about what a record may contain, which is the same problem seen from the reporting side.",
        "The documentation's position is that credentials should be excluded from context by default and that their appearance in any record should be treated as a fault rather than an inconvenience. A credential that reaches a log has already been disclosed, whatever happens to it next.",
      ],
      items: [
        "A credential is configuration, not content",
        "Excluded from context by default",
        "Never written into a run record",
        "A credential in a log is already disclosed",
      ],
    },
    {
      heading: "The offline question",
      body: "Whether a workflow can operate without contacting a service is a question about configuration, and it cannot be answered by assuming the best case.",
      paragraphs: [
        "A workflow is offline with respect to a given operation only if that operation does not reach a service. An operation that reaches one is online for that operation, whatever the rest of the workflow does. The two conditions coexist rather than excluding each other.",
        "This is why a blanket claim that a workflow is offline is difficult to make honestly. The claim would have to hold for every operation, and every operation would have to have been checked, which is a statement about tested behaviour rather than about design intent.",
        "The documentation's position is to describe which operations reach a service rather than to characterise the workflow as a whole. That description is checkable against configuration, whereas a blanket offline claim is not, and no claim that any workflow is fully offline is made here.",
      ],
      items: [
        "Offline is a property of an operation",
        "A blanket claim needs every operation checked",
        "Describe operations, not the whole workflow",
        "No fully-offline claim is made",
      ],
    },
    {
      heading: "What a published provider reference would have to state",
      body: "A published reference for providers would have to state a specific set of things, each against a named build.",
      paragraphs: [
        "It would name each service a workflow may contact and state which operations contact it. It would state where configuration lives, how a credential is supplied and what happens when configuration is absent or invalid, including whether a run proceeds or stops.",
        "It would state the failure behaviour at the boundary: what a timeout, a refusal, a truncation and a limit each do to the run. It would state whether fallback exists, and if so, which services may answer and how the answering service is recorded.",
        "The list is a standard rather than a plan. It describes what would have to be true of a reference before a reader could rely on it. No provider is configured or verified here, so none of it is stated as fact today, and no egress has been examined.",
      ],
      items: [
        "Each service, and which operations contact it",
        "Where configuration lives and how credentials are supplied",
        "Behaviour when configuration is absent",
        "Failure behaviour at the boundary",
        "Whether fallback exists, and how it is recorded",
      ],
    },
    {
      heading: "Reading a provider claim critically",
      body: "A reader can apply the provider boundary to any workflow that contacts a service, by asking a fixed set of questions.",
      paragraphs: [
        "Ask which operations send material away and which do not. Ask whether that is stated or left to be discovered, and whether a default makes the decision before the user is aware of it. Ask which service receives the material and under what terms it is accepted.",
        "Ask what happens when the service is unavailable, and whether a fallback might send the material somewhere else. Ask what a run records about the service that answered, so a later reader can tell under which conditions a result was produced.",
        "These questions do not require the workflow to be released, because they are questions about configuration and disclosure rather than about behaviour. A workflow that cannot answer them is one whose external dependence cannot be reviewed, whatever its internal quality.",
      ],
      items: [
        "Which operations send material away?",
        "Is the disclosure stated or discoverable?",
        "What happens when the service is unavailable?",
        "Is the answering service recorded?",
      ],
    },
    {
      heading: "Where provider questions lead",
      body: "The routes below connect the provider boundary to the security model it sits within, the project boundary that decides what may be sent, and the evidence position that governs the family.",
      paragraphs: [
        "Security covers what a run may read, write and execute, of which disclosure is one part. Projects explains why the boundary of what may be sent is declared rather than assumed, because a disclosure can only be deliberate if the material it covers has been identified.",
        "Memory and evidence explains how a result is tied to the state it was drawn from, which is the same discipline a provider change requires. The ZylCode map places the family within a direction that is planned rather than released, and the claim-status page explains the vocabulary used to say so.",
        "The provider boundary is the point at which a codebase meets the outside world, and it is worth reading alongside the security article rather than in isolation. The two together describe what a workflow may reach and what it may send, which are the questions a reader asks before trusting it with a repository.",
      ],
      items: [
        "What a run may reach — security",
        "What may be sent — projects",
        "Tying a result to its state",
        "The site's claim vocabulary",
      ],
      links: [
        ["ZylCode — security", "/docs/zylcode/security/"],
        ["ZylCode — projects", "/docs/zylcode/projects/"],
        ["ZylCode — memory and evidence", "/docs/zylcode/memory-evidence/"],
        ["Claim status", "/evidence/"],
      ],
    },
  ],

  "/docs/zylcode/security/": [
    {
      heading: "The trust model of a coding agent",
      body: "The trust model of a tool that edits code is defined by what it can reach, not by what it says it will do.",
      paragraphs: [
        "A tool's intentions are not enforceable; its reach is. If a tool can read a file, it may read it, and the only reliable description of its behaviour is a description of the boundary around it. This article is about that boundary rather than about the tool's stated purpose.",
        "The boundary has three parts: what the tool may read, what it may write and what it may execute. The three are often granted together, which is a mistake, because they carry very different risks and call for different levels of review. Granting them as a set means granting the sharpest of the three whenever any is needed.",
        "This article is about ZylCode's own trust model and is distinct from the site-wide security documentation, which covers this website and its products. The two are related in discipline but different in subject, and the scope here is narrow: a tool that reads source and may run commands.",
      ],
      items: [
        "Reach is enforceable, intention is not",
        "Read, write and execute are three authorities",
        "Granting them together grants the sharpest",
        "Scoped to the coding tool, not the site",
      ],
    },
    {
      heading: "Reading is the lowest-risk operation, and not risk-free",
      body: "Reading leaves the repository unchanged, which makes it the least dangerous operation, though not a harmless one.",
      paragraphs: [
        "A read changes nothing in the repository, so its direct cost is a wrong conclusion rather than a damaged file. That is a real cost, since a conclusion drawn from the wrong file can mislead a whole change, but it is recoverable in a way that a deleted file is not.",
        "Reading is not risk-free because a working tree holds more than source. It holds configuration, environment files and sometimes credentials, so a read that is broad enough to be useful is often broad enough to reach material nobody intended to share. The risk is not in the reading but in the boundary around it.",
        "The documentation's position is that reading should be bounded by a declared scope rather than by whatever the tool can reach. That keeps the operation low-risk by keeping its reach deliberate, which is a property of the boundary rather than of the read itself.",
      ],
      items: [
        "A read changes nothing in the repository",
        "The cost is a wrong conclusion",
        "A working tree holds more than source",
        "Bound the read by a declared scope",
      ],
    },
    {
      heading: "Writing changes the artefact",
      body: "Writing alters the code that later claims will be made about, so a write is a change of record rather than a change of view.",
      paragraphs: [
        "A read produces a conclusion; a write produces a new state that conclusions will be drawn from. That is why a write cannot be treated as a larger read. It moves the thing under discussion, and everything asserted about the old state has to be re-examined against the new one.",
        "Writes differ among themselves. Some are trivially reversible, such as adding a file. Some overwrite history, such as amending a commit or rewriting a branch. The reversible writes are the ones that keep the earlier state available for comparison, and they should be preferred where the choice exists.",
        "The documentation's position is that a write should be recorded with the state it replaced, so that a reader can see what changed and judge it. A write with no record of what preceded it leaves a reviewer comparing a current state against a memory.",
      ],
      items: [
        "A write moves the artefact being discussed",
        "Earlier claims must be re-examined",
        "Prefer the reversible form of a write",
        "Record the state the write replaced",
      ],
    },
    {
      heading: "Why execution is a separate grant",
      body: "Running a command is different in kind from reading or writing, because its effects may leave the machine entirely.",
      paragraphs: [
        "A build script, a test command or a package install does not merely change files; it may contact a network, install software, consume resources or affect a system outside the repository. The consequences of an execution are not bounded by the working tree.",
        "Execution is also the operation most likely to be requested implicitly. A workflow that verifies its own work wants to run the project's tests, and running the tests is executing code from the repository — code the workflow may not have written and has not reviewed.",
        "The documentation's position is that execution should be granted separately from reading and writing, and that the decision to grant it should name what may be executed rather than permitting execution in general. A general permission to execute is the widest authority a coding tool can hold.",
      ],
      items: [
        "Effects may leave the machine",
        "Consequences are not bounded by the repository",
        "Verification wants to run project code",
        "Grant execution separately, and name what",
      ],
    },
    {
      heading: "A suggestion and an applied change",
      body: "The difference between proposing a change and applying it is the difference between advice and action, and the two must not be blurred.",
      paragraphs: [
        "A suggestion is text. It can be wrong without consequence, because nothing has happened yet, and a person can read it and decide. An applied change has happened; the code is different, and the decision to accept it has been made by whoever or whatever applied it.",
        "Blurring the two is a common failure. A workflow that describes what it would do and then does it presents the description and the act as one step, leaving no point at which a person could have intervened. The appearance of a suggestion is not the same as a suggestion.",
        "The documentation's position is that the boundary between proposal and application should be explicit and, for consequential changes, should be a point at which the run stops. A tool that cannot distinguish proposing from applying cannot offer a review step at all, however clearly it describes its intentions.",
      ],
      items: [
        "A suggestion is text, and can be wrong harmlessly",
        "An applied change has already happened",
        "Describing and doing are not the same step",
        "The boundary should be a stopping point",
      ],
    },
    {
      heading: "Sandboxing as a boundary and its limits",
      body: "Sandboxing restricts what a process may reach, and it is the mechanism that makes a boundary enforceable rather than advisory.",
      paragraphs: [
        "A sandbox is a set of restrictions on a process: which files it may open, which network it may use, which system calls it may make. Its value is that the restriction holds even when the process's intentions change, because the restriction is applied by the environment rather than by the process.",
        "Sandboxes have limits, and stating them is part of the trust model. A sandbox that is too permissive offers little protection; one that is too restrictive breaks the work. A boundary is only as good as the gap between what it permits and what the task needs, and that gap has to be reviewed.",
        "The documentation's position is that a sandbox should be described by what it permits rather than by the assurance it is said to provide. A statement that a run is sandboxed says nothing until a reader knows what the sandbox allows, because the same word covers a wide range of restrictions.",
      ],
      items: [
        "Restrictions applied by the environment",
        "Enforceable because it is not the process's choice",
        "Too permissive and too restrictive both fail",
        "Describe what it permits, not that it exists",
      ],
    },
    {
      heading: "Why a credential is not content",
      body: "A tool that can read a working tree can usually read the secrets inside it, and those secrets must be treated as material to exclude rather than content to process.",
      paragraphs: [
        "A credential grants access to something outside the repository. It is not source to be understood, summarised or reported; it is a key. A tool that treats a credential as content may copy it into a conclusion, a summary or a record, and each of those is a disclosure.",
        "Excluding secrets is a boundary problem rather than a filtering problem. A filter that removes patterns from output still read the material, and a read of a secret is a risk even if nothing is written down. The reliable approach is to keep the secret outside the readable boundary in the first place.",
        "The documentation's position is that secret material should be excluded from context by default, that inclusion should be an explicit decision, and that a credential appearing in any record should be treated as a fault. No claim is made that secrets are protected in any current build.",
      ],
      items: [
        "A credential is a key, not content",
        "Filtering output still reads the secret",
        "Exclude by default; include only deliberately",
        "A credential in a record is a fault",
      ],
    },
    {
      heading: "What a working tree reveals beyond source",
      body: "A repository often holds material that is not source and was never meant to be read, and a trust model has to account for it.",
      paragraphs: [
        "Beyond code, a working tree may contain local configuration, environment files, database dumps, customer data, notes and history in a version-control directory. Each of these can be as revealing as the code and less likely to be recognised as sensitive, because it does not look like a secret.",
        "The risk is cumulative. A single file may be harmless, but a broad read of a tree assembles a picture of a system that no individual file contains: how it is configured, who uses it and what it connects to. That assembled picture is itself a disclosure.",
        "The documentation's position is that the readable boundary should be defined by what the task needs rather than by what the tree contains, because a tree accumulates material over time and a boundary defined by contents will always be wider than the task requires.",
      ],
      items: [
        "Configuration, data, notes and history",
        "Not all sensitive material looks like a secret",
        "A broad read assembles a revealing picture",
        "Bound the read by the task, not the tree",
      ],
    },
    {
      heading: "Network egress as part of the trust model",
      body: "What a tool may send is as much a part of its trust model as what it may read, because reading is only dangerous when it is followed by sending.",
      paragraphs: [
        "A read that stays on the machine is a local operation. The same read followed by a request to a service becomes a disclosure. The trust model therefore has to cover egress as well as access, and the two are separate permissions rather than one.",
        "Egress is harder to observe than access, because the material leaves through a channel that the repository does not record. A reader inspecting the working tree after a run cannot see what was sent, which is why the permission has to be stated in advance rather than examined afterwards.",
        "The documentation's position is that a tool's network permission should be declared and that operations requiring it should be identifiable before they run. The provider article covers where that material goes; this one covers whether the permission exists at all.",
      ],
      items: [
        "Access and egress are separate permissions",
        "Egress leaves no trace in the repository",
        "State the permission in advance",
        "Identify operations that require it",
      ],
    },
    {
      heading: "Human review as a control and its failure modes",
      body: "Human review is the last control in a coding workflow, and it fails in ways that a trust model has to anticipate.",
      paragraphs: [
        "Review fails when the change is too large to read, when it arrives with a description that seems to explain it, or when the reviewer is under pressure to accept it. In each case the review happens formally and checks nothing, which is worse than no review because it produces a record of approval.",
        "It also fails when the reviewer cannot reproduce the change's effect. A reviewer who cannot run what the tool ran can only inspect the diff, and a diff shows what changed without showing whether it works. Approval on a diff alone is approval of a shape rather than of a behaviour.",
        "The documentation's position is that review should be designed around these failures: keep changes small enough to read, require the evidence rather than the description, and make the point of review a place where the run can still be stopped, rather than a formality after it has finished.",
      ],
      items: [
        "Large changes defeat reading",
        "A persuasive description substitutes for checking",
        "Pressure turns review into a formality",
        "A diff shows shape, not behaviour",
      ],
    },
    {
      heading: "What a published security reference would have to state",
      body: "A published security reference for a coding tool would have to state a specific set of things, each against a named build.",
      paragraphs: [
        "It would state the read, write and execute authorities separately and how each is granted. It would state what the readable boundary excludes by default and how secret material is kept out of context. It would state what network egress is permitted and which operations require it.",
        "It would state what sandboxing, if any, applies, described by what it permits rather than by its existence. It would state how a suggestion is separated from an applied change, at which points a run stops for review, and what a reviewer is expected to check.",
        "The list is a standard rather than a plan. It describes what would have to be true of a reference before a reader could trust the tool with a repository. No threat model or assessment of this kind has been published for this direction.",
      ],
      items: [
        "Read, write and execute, stated separately",
        "What the readable boundary excludes by default",
        "What egress is permitted",
        "What sandboxing permits, not that it exists",
        "Where a run stops for review",
      ],
    },
    {
      heading: "Questions to ask of any coding tool",
      body: "The trust model is useful today, without a released build, because a reader can put its questions to any tool that edits code.",
      paragraphs: [
        "Ask what the tool may read, and whether that is bounded by the task or by whatever the machine can reach. Ask what it may write, and whether writes are recorded with the state they replaced. Ask whether it may execute, and what it is permitted to execute.",
        "Ask whether a proposal and an application are separate steps, and whether the tool can stop between them. Ask what it may send, and whether that permission is stated before a run rather than discovered from its effects. Ask what it does with a credential it meets, and whether secret material is excluded by default or only on request.",
        "These questions are about authority and record rather than about a particular implementation, which is what makes them durable. A tool that cannot answer them is one whose behaviour cannot be bounded, and an unbounded tool cannot be reviewed, however useful its output appears.",
      ],
      items: [
        "What may it read, and is that bounded?",
        "What may it write, and is that recorded?",
        "May it execute, and what?",
        "Are proposal and application separate?",
        "What may it send?",
      ],
    },
    {
      heading: "Where security questions lead",
      body: "The routes below connect this trust model to the provider boundary, the project boundary that defines reach, and the evidence position that governs the family.",
      paragraphs: [
        "Providers covers where material goes when it leaves the machine, which is the other half of the trust model. Projects explains why a boundary that is not declared cannot be enforced, which is the principle that makes a readable scope meaningful in the first place.",
        "Memory and evidence explains what is retained and how a record is corrected, which matters when a record contains something it should not. The site-wide security documentation covers a different subject and is worth reading separately rather than in place of this article.",
        "The scope of this article is deliberately narrow: what a coding tool may read, write and execute, and what stops it. That narrowness is the point, because a trust model that tries to cover everything states nothing precisely enough to be checked.",
      ],
      items: [
        "Where material goes — providers",
        "Enforcing a boundary — projects",
        "The loop and its record — agents",
        "The site-wide security position",
      ],
      links: [
        ["ZylCode — providers", "/docs/zylcode/providers/"],
        ["ZylCode — projects", "/docs/zylcode/projects/"],
        ["ZylCode — agents", "/docs/zylcode/agents/"],
        ["Security", "/security/"],
      ],
    },
  ],

  "/docs/learn/ios/": [
    {
      heading: "The iOS direction and what it is not",
      body: "The iOS direction is an in-development target for learning on Apple devices, and it is not a released or signed application.",
      paragraphs: [
        "A direction is a statement of intent: a platform the work is aimed at, and a set of questions the work is trying to answer. It is not a build, a download or a distribution. The distinction is not a formality, because a reader who converts a direction into an expectation has added a commitment nobody made.",
        "The iOS direction exists alongside the web and Android directions as a third surface for the same educational intent. It is documented separately because Apple's platform imposes obligations that the other two do not, and those obligations shape what a released application would have to satisfy.",
        "This article describes the direction and the standard a published iOS learning guide would have to meet. It does not describe a screen, a gesture or a menu, because those are properties of a build that has not been signed or run here.",
      ],
      items: [
        "An in-development target, not a release",
        "A third surface for the same intent",
        "Platform obligations differ from the other surfaces",
        "No screen or menu is described",
      ],
    },
    {
      heading: "Why an iOS direction exists at all",
      body: "A platform direction exists because the conditions a learner is in differ between devices, and those conditions change what a lesson can be.",
      paragraphs: [
        "A phone is carried into places a desktop is not: a workshop, a site visit, a commute. A lesson available in those places is more likely to be used, and use is a precondition for learning. That argument holds for iOS as it does for any mobile surface.",
        "What is specific to iOS is not the learner but the environment around the application. Signing, distribution, privacy declarations and review are obligations a developer must satisfy before an application reaches a device, and they are part of the direction whether or not a build exists.",
        "The documentation treats the direction as a question rather than a promise: whether the educational material can be delivered usefully under those obligations, and what has to change in the material to fit. That question is answerable only by building and testing, which is why it remains open.",
      ],
      items: [
        "A phone goes where a desktop does not",
        "Use is a precondition for learning",
        "Platform obligations are part of the direction",
        "A question rather than a promise",
      ],
    },
    {
      heading: "What a signed build is and why its absence matters",
      body: "A signed build is an artefact that a device will accept and run, and without one there is no runtime evidence of any kind.",
      paragraphs: [
        "Signing is what binds an application to an identity and permits a device to execute it. An unsigned or unverified build cannot be run on a device, so nothing about its behaviour on hardware can be observed, recorded or reported, however complete the source may appear.",
        "The absence of a signed build is therefore not a small gap. It means that every statement about how the application behaves on a device would be a statement about intention rather than about observed behaviour, and the two are different kinds of claim.",
        "The documentation states the absence plainly: no signed build has been verified, no simulator run has been recorded, and no distribution artefact exists. Those are the facts a reader needs in order to read the rest of this article correctly, and they are stated before anything else.",
      ],
      items: [
        "Signing binds a build to an identity",
        "An unsigned build cannot run on a device",
        "No behaviour can be observed without one",
        "Absence is a gap, not a detail",
      ],
    },
    {
      heading: "Distribution is a commitment, not a page",
      body: "Reaching users on iOS requires a distribution channel, and a channel is a commitment with obligations rather than a listing that can be described in advance.",
      paragraphs: [
        "A distribution channel involves a signed artefact, a set of platform requirements, a privacy declaration and a support route. Producing one is a milestone that concerns work beyond the application itself, and none of it can be asserted before it exists in a reviewable form.",
        "This is why the documentation does not describe an intended channel. Naming one would imply a plan with a shape, and a plan with a shape invites a reader to plan around it. The honest statement is that no channel has been reached and no date is offered for reaching one.",
        "The same discipline applies to any distribution route a reader might assume. The absence of a channel is not a gap in the documentation; it is the current state of the direction, and stating it prevents a reader from filling the gap with an assumption.",
      ],
      items: [
        "A channel is a signed artefact and a commitment",
        "Requirements, declarations and support are part of it",
        "No channel is reached or named",
        "Absence is stated, not filled with assumption",
      ],
    },
    {
      heading: "Platform obligations that shape the work",
      body: "Apple's platform imposes obligations that shape what a learning application would have to satisfy, and they are part of the direction rather than an afterthought.",
      paragraphs: [
        "The obligations include signing and provisioning, a privacy declaration describing what data an application handles, review before distribution and a minimum-version decision that determines which devices can run it. Each of these constrains the work rather than merely documenting it.",
        "The privacy declaration is the obligation most relevant to an educational application, because learning material often involves learner data: progress, answers and possibly identity. A declaration would have to describe what is collected, why and for how long, and that description has to match the application's actual behaviour.",
        "The documentation treats these obligations as open questions rather than as solved ones. What the declaration would say, which versions would be supported and how review would be approached are all undetermined, and saying so is more honest than sketching answers that have not been tested.",
      ],
      items: [
        "Signing and provisioning",
        "A privacy declaration for learner data",
        "Review before distribution",
        "A minimum-version decision",
      ],
    },
    {
      heading: "The minimum-version and device-coverage question",
      body: "A minimum supported version determines which devices can run a learning application, and the choice is a trade-off rather than a default.",
      paragraphs: [
        "Supporting older versions reaches more learners, at the cost of avoiding newer platform features and carrying more compatibility work. Supporting only recent versions simplifies the work but excludes devices that are still in use, which for an educational application is a decision about access.",
        "Device coverage is related but distinct. A minimum version says which operating systems are supported; coverage says which hardware has actually been run. The first is a decision, the second is a claim about testing, and the two must not be confused, because only the second requires evidence.",
        "No minimum version is published here, and no coverage claim is made, because neither has been decided against a tested build. The documentation states the trade-off rather than a resolution of it, which is what a direction can honestly contain before a build exists.",
      ],
      items: [
        "Older versions reach more learners",
        "Newer versions simplify the work",
        "Version support is a decision",
        "Coverage is a claim about testing",
      ],
    },
    {
      heading: "What a published iOS learning guide would have to state",
      body: "A published iOS learning guide would have to state a specific set of things, each against a signed and verified build.",
      paragraphs: [
        "It would state the minimum supported version and the devices that had been run, with the evidence behind each. It would state how the application is obtained, against a signed artefact, and which distribution route carries it to a learner.",
        "It would state the privacy declaration in full: what data the application handles, why, and how long it is kept. It would state the accessibility position, describing what has been tested rather than what is intended, because accessibility is often a condition of use rather than a preference.",
        "The list is a standard rather than a plan. It describes what would have to be true of a guide before a reader could rely on it, and it names the evidence each item would require. None of it is available today for this direction.",
      ],
      items: [
        "Minimum version and the devices run",
        "How the application is obtained",
        "The distribution route",
        "The privacy declaration in full",
        "What accessibility has been tested",
      ],
    },
    {
      heading: "Reading a planned direction honestly",
      body: "A planned direction is not a product, and reading it honestly means taking it as intent rather than as a description of something that exists.",
      paragraphs: [
        "The status vocabulary on this site exists for this situation. A planned topic describes intended work; it does not commit to a delivery. A reader who converts a plan into an expectation has supplied a promise the documentation did not make.",
        "The honest use of a planned page is to understand a direction: what problem it addresses, what it would have to solve and what evidence would be needed to trust it. That understanding is useful even if the direction never reaches a device, because the questions it raises are real.",
        "What the honest use does not include is planning around the direction. No reader should make a decision that depends on an iOS application existing, because nothing here establishes that it will, and no date is offered for it.",
      ],
      items: [
        "Planned describes intent, not delivery",
        "Use the page to understand a direction",
        "Do not plan around an unreleased application",
        "No date is offered",
      ],
    },
    {
      heading: "Why no simulator run is not a small omission",
      body: "A simulator run is the first evidence that an application behaves as intended, and its absence leaves the direction without any observed behaviour at all.",
      paragraphs: [
        "A simulator run exercises the application in an environment close to a device without requiring one. It catches failures that source inspection does not: a screen that does not render, a navigation path that dead-ends, a resource that is missing at runtime rather than at compile time.",
        "Without such a run, the documentation cannot describe behaviour, only design. A design can be described from source, and the description may be accurate, but it is a description of what was intended rather than of what happens. The two diverge, often.",
        "The documentation states the absence rather than papering over it, because a reader who assumes a simulator run has happened will read every later claim as though it had. Naming the gap keeps the rest of the page correctly calibrated against what has actually been done.",
      ],
      items: [
        "A simulator run is the first behavioural evidence",
        "It catches runtime failures source inspection misses",
        "Without it, only design can be described",
        "The gap is stated, not hidden",
      ],
    },
    {
      heading: "What a learner should not infer",
      body: "A planned platform direction invites inference, and the documentation names the inferences a reader should not draw.",
      paragraphs: [
        "A reader should not infer availability, a download, an installation procedure or a system requirement from anything on this page. None of those is published, and a direction does not contain them, however specific the platform name may seem.",
        "A reader should not infer a release date or a timeline. No date is offered, and the absence of a date is deliberate rather than an oversight. A direction without a date is a direction that has not reached the point at which a date would be meaningful.",
        "A reader should not infer that the iOS direction is close to completion because it is documented, or that progress elsewhere in the family implies progress here. Each surface has its own status, and documentation of a direction says nothing about its maturity.",
      ],
      items: [
        "No availability, download or installation",
        "No system requirement",
        "No release date",
        "Documentation does not imply maturity",
      ],
    },
    {
      heading: "What the iOS direction shares with the other surfaces",
      body: "The iOS direction shares its curriculum intent with the web and Android surfaces, and the sharing is what keeps the material coherent across platforms.",
      paragraphs: [
        "The same concept may be treated at length on the web and compressed onto a phone, which is a different arrangement of one body of material rather than a separate curriculum. Keeping the material shared is what prevents the platforms from teaching subtly different versions of the same idea.",
        "What differs between surfaces is the arrangement and the constraints, not the concepts. The web direction can carry a long derivation; a mobile direction favours a short, manipulable treatment. Both are routes to the same understanding, chosen for the conditions the learner is in.",
        "The documentation keeps the surfaces separate so that a statement about one is not read as a statement about another, but the shared intent is why they are documented as a family at all. A reader who reads only one surface may reasonably conclude that Learn is that surface.",
      ],
      items: [
        "One body of material, several arrangements",
        "Shared intent, different constraints",
        "Surfaces kept distinct, family kept coherent",
        "One surface is not the whole",
      ],
    },
    {
      heading: "What would change on this page after a signed build",
      body: "This page would be substantially rewritten if a signed iOS build were approved, and naming what would change shows what is missing today.",
      paragraphs: [
        "It would gain a minimum version and a device list produced by real runs. It would gain installation steps against a signed artefact and a statement of the distribution route. It would gain a privacy declaration describing the data the application actually handles.",
        "It would gain an accessibility statement describing what has been tested against which standard. It would gain the results of a simulator run, and possibly of device runs, with the conditions recorded for each, so that the results can be reproduced.",
        "Each of those additions requires an artefact, and the page has none. Until they exist, the page states the absence of each rather than describing an intention, which is what keeps it honest and what would make the eventual rewrite meaningful rather than a set of promises made early.",
      ],
      items: [
        "A version and device list from real runs",
        "Installation against a signed artefact",
        "A distribution statement",
        "A privacy declaration",
        "An accessibility statement",
      ],
    },
    {
      heading: "Where iOS questions lead",
      body: "The routes below connect the iOS direction to the Learn index, the Android preview that shares its intent, and the evidence position that governs the family.",
      paragraphs: [
        "The Learn index explains how the surfaces relate and states the educational boundary that applies to all of them. Android is the platform with a preview to describe, and reading it alongside this page shows what a surface has to reach before it can be described in the present tense.",
        "The learning offer pages describe the educational material as a whole, independently of a specific device. The content model explains how a lesson and a concept relate, which is a question that outlives any particular platform and shapes what any surface would deliver.",
        "The iOS direction is documented so that a reader can understand what is being attempted and what evidence would be needed to trust it. That understanding does not depend on an application existing, which is why the page is useful before a build does.",
      ],
      items: [
        "How the surfaces relate — the Learn index",
        "A surface with a preview — Android",
        "How lessons are structured — the content model",
        "The wider learning offer",
      ],
      links: [
        ["Learn", "/docs/learn/"],
        ["Learn on Android", "/docs/learn/android/"],
        ["Learn content model", "/docs/learn/content-model/"],
        ["Learn", "/learn/"],
      ],
    },
  ],

  "/docs/learn/content-model/": [
    {
      heading: "Structure is what makes content reusable",
      body: "A content model is the structure that lets the same material serve several purposes, and without it content is used once and rewritten.",
      paragraphs: [
        "Content written for a single place tends to be written as a single artefact: a page that contains everything a reader needs, in the order they need it. That works until the same idea is needed elsewhere, at which point it is either copied or rewritten, and both produce divergence.",
        "A model separates the idea from the arrangement that presents it. The idea — a concept — can then be presented in a lesson, practised in an exercise and referenced from elsewhere, with each arrangement built from the same underlying material rather than duplicating it.",
        "This article describes how a lesson, a concept, an exercise and a progress record relate, and why the relations are what make content reusable. It does not describe a curriculum or an assessment model, because neither is published for this family.",
      ],
      items: [
        "A single-purpose page is used once",
        "Copying an idea produces divergence",
        "The model separates the idea from the arrangement",
        "No curriculum or assessment model is described",
      ],
    },
    {
      heading: "The concept as the unit of teaching",
      body: "The unit of teaching in this model is a concept rather than a page, because a concept is what can be explained, practised and revisited.",
      paragraphs: [
        "A page is a container whose size is decided by layout. A concept is a unit of understanding whose size is decided by the idea: the smallest thing that can be explained on its own and checked for whether it has landed. Sizing teaching by layout rather than by ideas is what produces lessons that are either too long or too thin.",
        "Treating the concept as the unit also makes prerequisites expressible. If a concept is the unit, then one concept can depend on another, and the dependency can be stated rather than assumed. That is what allows a learner to arrive at a lesson knowing what it expects of them.",
        "The concept is not a synonym for a heading. A heading organises a page; a concept is a thing a learner either understands or does not. The test is whether the learner could be asked about it and answer, which a heading cannot support and a concept can.",
      ],
      items: [
        "A page is sized by layout",
        "A concept is sized by the idea",
        "Prerequisites become expressible",
        "A concept is not a heading",
      ],
    },
    {
      heading: "A lesson as an arrangement of concepts",
      body: "A lesson is an arrangement of concepts for a purpose, and the arrangement is a separate decision from the concepts themselves.",
      paragraphs: [
        "The same two concepts can be arranged into a short introduction, a longer treatment or a worked example, depending on who the lesson is for and how much time they have. The concepts do not change; the arrangement does, which is what makes several lessons possible from one body of material.",
        "The arrangement carries the teaching decisions: which concept comes first, how much is explained before the learner tries something, and where the lesson stops. Those are choices about a learner's path, and they belong to the lesson rather than to the concepts it contains.",
        "Because arrangement is separate, a lesson can be revised without rewriting the concepts underneath it. Reordering, trimming or extending a lesson is a change to the arrangement, and it leaves the material a later lesson draws on intact and consistent.",
      ],
      items: [
        "The same concepts, several arrangements",
        "Arrangement carries the teaching decisions",
        "Order, depth and stopping point belong to the lesson",
        "Revise the arrangement without rewriting the concepts",
      ],
    },
    {
      heading: "An exercise as the test of a concept",
      body: "An exercise exists to reveal whether a concept has landed, which makes it a test of understanding rather than a task to complete.",
      paragraphs: [
        "A task that can be completed by following the lesson has not tested anything; it has checked that the lesson was read. An exercise tests understanding when a learner who has not grasped the concept can tell that something is wrong, because the exercise gives them a way to be wrong.",
        "This shapes what an exercise should contain: a situation that can be reasoned about, a method the learner is expected to apply, and an answer that can be checked. The check is the part that turns an activity into a test, and its absence is what makes an exercise decorative.",
        "The documentation's position is that an exercise should be tied to a concept rather than to a lesson, so that it can be reused when the lesson is rearranged. An exercise attached to a lesson's sequence breaks when the sequence changes, which is the opposite of reuse.",
      ],
      items: [
        "A completable task tests nothing",
        "A good exercise lets a learner be wrong",
        "A situation, a method and a checkable answer",
        "Tie exercises to concepts, not to lessons",
      ],
    },
    {
      heading: "A progress record as a claim about a learner",
      body: "A progress record is a set of claims about what a learner has done, and the claims are only meaningful if they name what was done and when.",
      paragraphs: [
        "A record that says a lesson was completed is a weak claim, because completing a lesson is not the same as understanding it. A stronger record names the concept, the exercise attempted and the outcome, which lets a later reader judge what the learner has actually demonstrated.",
        "Progress also has an owner and a purpose. A record kept for the learner supports revisiting and review; a record kept for an institution supports reporting and possibly assessment. The same data can serve both, but only if the purpose is stated, because the two purposes impose different requirements on accuracy and retention.",
        "The documentation's position is that a progress record is a claim rather than a fact, and that it should be read as a claim. What a learner has demonstrated is judged by people, not by a record, and a record that is treated as a judgement has overreached.",
      ],
      items: [
        "Completion is a weak claim",
        "Name the concept, the exercise and the outcome",
        "A record has an owner and a purpose",
        "A record is a claim, not a judgement",
      ],
    },
    {
      heading: "Prerequisites as declared edges",
      body: "A prerequisite is a declared dependency between concepts, and declaring it is what lets a learner know whether a lesson will make sense to them.",
      paragraphs: [
        "An undeclared prerequisite is an assumption, and an assumption fails silently: a learner who lacks the prior concept reads the lesson, does not follow it and concludes that the material is beyond them. The failure is attributed to the learner when it belongs to the arrangement.",
        "Declaring a prerequisite turns an assumption into a checkable edge. A learner can see that a lesson expects a concept they have not met, and choose to meet it first. The declaration does not teach anything; it prevents a specific and common failure.",
        "Prerequisites also make a body of material navigable as a whole. With edges declared, the material becomes a structure a learner can move through rather than a list of pages, and gaps in the structure become visible to whoever maintains it, which is how a curriculum is kept coherent.",
      ],
      items: [
        "An undeclared prerequisite is an assumption",
        "The assumption fails silently",
        "A declared edge can be checked by the learner",
        "Declared edges make the material navigable",
      ],
    },
    {
      heading: "Why one concept appears on several surfaces",
      body: "The same concept may be presented on more than one surface, and the model has to allow for that without duplicating the material behind it.",
      paragraphs: [
        "A concept treated at length on a larger screen and compressed into an interaction on a phone is one concept with two arrangements. If the model treated each presentation as separate material, the two would drift apart, and a learner moving between surfaces would meet inconsistent explanations of the same idea.",
        "Keeping one concept behind several arrangements is what prevents that drift. A correction to the concept reaches every surface that draws on it, and a surface that needs a different emphasis changes its arrangement rather than forking the material into a second version.",
        "This is the practical payoff of separating the idea from the arrangement. It is also why the model treats a surface as a presentation choice rather than as a separate content set, which is a decision about teaching and about keeping material consistent.",
      ],
      items: [
        "One concept, several arrangements",
        "Separate material would drift apart",
        "A correction reaches every surface",
        "A surface is a presentation choice",
      ],
    },
    {
      heading: "Topic, lesson and course",
      body: "Three words are often used interchangeably in learning material, and the model gives each a distinct meaning.",
      paragraphs: [
        "A concept is a unit of understanding. A lesson is an arrangement of concepts for a session. A course is an arrangement of lessons towards a broader end, such as competence with a method or a body of material. The three nest, and each answers a different question.",
        "Keeping them distinct prevents a common confusion, in which a course is described as though it were a lesson or a lesson as though it were a concept. The confusion matters because the three are assessed differently: a concept can be checked, a lesson can be completed, a course can be finished.",
        "The model does not decide how many of each exist, or how they are named in a particular product. It decides only how they relate, which is the part that has to be settled before any of them can be authored without being rewritten when the structure changes.",
      ],
      items: [
        "A concept is a unit of understanding",
        "A lesson is an arrangement for a session",
        "A course arranges lessons towards an end",
        "The three are checked, completed and finished differently",
      ],
    },
    {
      heading: "Reuse and the cost of duplication",
      body: "Reuse is the point of a content model, and its enemy is duplication, which is easy to create and hard to detect.",
      paragraphs: [
        "Duplication is easy because copying is faster than referring. It is hard to detect because two copies of an explanation look correct in isolation, and only diverge when one is corrected and the other is not. At that point the material contains two versions of the truth and no record of which is current.",
        "A model resists duplication by making reference possible. If a concept has a name and a place, a lesson can point at it rather than restate it. The reference is what keeps one explanation authoritative and lets every surface stay consistent with it.",
        "Duplication is sometimes justified, such as when a concept must be explained differently for a different audience. The model allows that by treating the second explanation as a distinct arrangement rather than as a copy, so the two are visibly related rather than silently equal.",
      ],
      items: [
        "Copying is faster than referring",
        "Copies diverge when one is corrected",
        "Reference keeps one explanation authoritative",
        "A different explanation is an arrangement, not a copy",
      ],
    },
    {
      heading: "What the model deliberately does not decide",
      body: "A content model is useful partly for what it leaves open, and the boundary of its decisions is worth stating.",
      paragraphs: [
        "It does not decide a curriculum: which concepts a learner should meet, in what order and to what depth. That is a judgement about a field and an audience, and it changes as the field does. A model that fixed a curriculum would have to be rewritten whenever the judgement changed.",
        "It does not decide assessment: how understanding is measured, whether it is recorded as a grade and what a record is used for. Those are institutional questions with consequences beyond the material, and they belong to whoever runs the assessment rather than to the structure of the content.",
        "It does not decide presentation. How a lesson looks, how long it runs and which surface carries it are arrangement decisions, and the model only requires that they be distinguishable from the concepts beneath them, so that changing one does not disturb the other.",
      ],
      items: [
        "Not a curriculum",
        "Not an assessment model",
        "Not a presentation style",
        "Only the relations between the parts",
      ],
    },
    {
      heading: "What a published content model would have to state",
      body: "A published description of the model would have to state a specific set of things before an author could rely on it.",
      paragraphs: [
        "It would define each unit — concept, lesson, exercise, record — and state what each may contain. It would state how prerequisites are declared and where the declaration lives. It would state how a concept is referenced from a lesson without being restated.",
        "It would state how a progress record names what was done, and what it does and does not claim. It would state how a surface presents a concept differently without forking the material, and how a correction propagates to every arrangement that draws on it.",
        "The list is a standard rather than a plan. It describes what would have to be true of a description before an author could work from it. No curriculum, syllabus or assessment model is published for this family today, and none is implied.",
      ],
      items: [
        "A definition of each unit",
        "How prerequisites are declared",
        "How a concept is referenced without restating",
        "What a progress record claims",
        "How a correction propagates",
      ],
    },
    {
      heading: "Reading a content model critically",
      body: "The questions a reader can put to any learning material are questions about structure, and they can be asked without a released product.",
      paragraphs: [
        "Ask what the unit of teaching is: a page, a lesson or a concept. Ask whether prerequisites are declared or assumed, because an assumed prerequisite is the most common reason a learner fails a lesson that is otherwise sound.",
        "Ask whether the same concept is explained consistently wherever it appears, and whether a correction in one place would reach the others. Ask what a progress record claims and who owns it, because a record treated as a judgement has overreached its evidence.",
        "These questions are about structure rather than about subject matter, which is what makes them portable. They can be asked of a course, a textbook or a single lesson, and the answers reveal whether the material is built to be maintained as well as read.",
      ],
      items: [
        "What is the unit of teaching?",
        "Are prerequisites declared or assumed?",
        "Is a concept explained consistently everywhere?",
        "What does a progress record claim?",
      ],
    },
    {
      heading: "Where content-model questions lead",
      body: "The routes below connect the content model to the Learn index, the surfaces that present its material, and the tutoring direction that would draw on it.",
      paragraphs: [
        "The Learn index explains the educational boundary and how the surfaces relate, which is the context the model sits within. The Android preview shows one arrangement of concepts under the constraints of a phone, which is the model applied rather than described.",
        "The AI tutor direction would draw on the same material, which makes the model a precondition for it: a tutor that explains a concept needs a concept to explain. Reading the two together shows why structure precedes tutoring rather than following it.",
        "The model is the least visible part of a learning system and the part that decides whether the rest can be maintained. Stating its relations plainly is what lets a lesson, an exercise and a record be authored without being rewritten as the material grows.",
      ],
      items: [
        "The educational boundary — the Learn index",
        "The model applied — Android",
        "The direction that would draw on it",
        "The wider learning offer",
      ],
      links: [
        ["Learn", "/docs/learn/"],
        ["Learn on Android", "/docs/learn/android/"],
        ["Learn AI tutor", "/docs/learn/ai-tutor/"],
        ["Learn", "/learn/"],
      ],
    },
  ],

  "/docs/learn/ai-tutor/": [
    {
      heading: "A tutor is a direction, not a working system",
      body: "The AI tutor is a planned direction for explanation within Learn, and it is not a working system in any verified build.",
      paragraphs: [
        "A tutor, in this direction, is something that answers a learner's question about the material: why a step follows, what a term means, where an idea applies. That is a narrower thing than an assistant that does the work, and the narrowness is deliberate rather than incidental.",
        "The direction is planned because no tutor is connected in a verified build, and because the behaviour of any tutor would depend on which service is configured behind it. Describing a single behaviour would misrepresent a system whose behaviour is not yet fixed.",
        "This article describes what tutoring would have to answer for: where an explanation comes from, how a wrong explanation is caught, what the learner is accountable for, and why a confident answer is not a correct one. It does not claim a working tutor, vision, voice or any measured accuracy.",
      ],
      items: [
        "A planned direction, not a working system",
        "Explanation rather than doing the work",
        "Behaviour depends on configuration",
        "No tutor, vision, voice or accuracy claim",
      ],
    },
    {
      heading: "Where an explanation comes from",
      body: "An explanation produced by a tutor comes from somewhere, and a learner cannot judge it without knowing where.",
      paragraphs: [
        "An explanation may be drawn from the lesson material, from a general model of the subject, or from a mixture of the two. These are not equivalent. Material drawn from the lesson can be checked against the lesson; material drawn from elsewhere cannot, and may contradict the lesson without either being obviously wrong.",
        "The distinction matters most when a learner is confused, because that is when they are least able to notice that the explanation they received does not match the material they are studying. A confident explanation from an unrelated source is more damaging than no explanation.",
        "The documentation's position is that a tutor's explanation should be traceable to its source, and that the source should be visible to the learner. Without that, the tutor is an authority by default, which is the opposite of what a learning tool should be.",
      ],
      items: [
        "From the lesson, from elsewhere, or both",
        "Only lesson-derived material can be checked",
        "Confusion is when mismatches go unnoticed",
        "The source should be visible",
      ],
    },
    {
      heading: "Why a confident answer is not a correct one",
      body: "Confidence is a property of how an answer is expressed, not of whether it is right, and the two are easily confused by a learner.",
      paragraphs: [
        "A fluent, well-formed explanation reads as authoritative regardless of whether it is true. The learner has no way to tell a correct answer from a plausible one by inspection, because both are expressed the same way. Fluency is a stylistic property, and correctness is a factual one.",
        "This is not a defect peculiar to any particular system; it is a general property of answers produced without a check. A tutor that does not verify its explanation against the material is offering a suggestion, and a suggestion presented confidently is still a suggestion.",
        "The documentation's position is that tutoring output should be labelled as explanation rather than as validation, and that a learner should be told that a confident answer can be wrong. Nothing a tutor produces should be treated as a checked engineering result, and that label is a property of the tool, not of the learner's caution.",
      ],
      items: [
        "Fluency reads as authority",
        "Correct and plausible look identical",
        "An unchecked explanation is a suggestion",
        "Explanation is not validation",
      ],
    },
    {
      heading: "How a wrong explanation is caught",
      body: "A wrong explanation has to be caught by something, and the design question is what that something is.",
      paragraphs: [
        "It can be caught by the material, if the explanation is checked against the lesson and the lesson is authoritative. It can be caught by an exercise, if the learner applies the explanation and the result disagrees with the expected answer. It can be caught by a person, if someone reviews the explanation.",
        "Each of these requires something the tutor does not supply on its own. Checking against the material requires the material to be structured and referenced. Catching by exercise requires an exercise with a checkable answer. Catching by a person requires a person, and there may not be one present.",
        "The documentation's position is that a tutor direction should state which of these checks exists, because a tutor with none of them cannot catch its own errors. The content model is a precondition here: without a structured concept to check against, the first of the three checks is unavailable.",
      ],
      items: [
        "Checked against the material",
        "Caught by an exercise with a checkable answer",
        "Caught by a person, if one is present",
        "A tutor with no check cannot catch its errors",
      ],
    },
    {
      heading: "What the learner is accountable for",
      body: "A tutor can explain, but the learner remains accountable for understanding, and the design has to keep that responsibility where it belongs.",
      paragraphs: [
        "If a tutor answers every question directly, a learner can complete material without understanding it, and the completion record becomes misleading. The accountability for understanding sits with the learner, and a tool that appears to absorb it has removed the part of learning that does the work.",
        "This is an argument for restraint rather than for withholding help. A tutor can explain a term, show a method in use or point to the part of the lesson that answers a question, without supplying the answer to an exercise the learner is meant to solve.",
        "The documentation's position is that a tutor should be designed to leave the learner's work with the learner, and that the boundary between helping and solving should be a stated design decision rather than an emergent one. Where that boundary sits is a question the direction has not settled.",
      ],
      items: [
        "Explanation can absorb the learner's work",
        "Completion without understanding misleads",
        "Restraint is not withholding help",
        "Helping and solving are different",
      ],
    },
    {
      heading: "Tutoring output is explanation, not validation",
      body: "A tutor's answer is an explanation of material, and it carries no authority over whether a result is correct.",
      paragraphs: [
        "Validation is a claim about correctness, and it requires a check against a standard: a calculation that reproduces, a test that passes, a drawing that meets a tolerance. An explanation can describe why a result should be right, but describing and checking are different acts.",
        "The confusion is natural because an explanation is often convincing enough to serve as a check in the learner's mind. A learner who understands why an answer should be correct may reasonably believe it is correct, and may be wrong, because understanding a method does not guarantee its application.",
        "The documentation's position is that tutoring output should never stand in for a checked result, and that the material should say so where a learner is most likely to rely on it. This is the same boundary the engineering assistant holds, applied to an educational setting.",
      ],
      items: [
        "Validation requires a check against a standard",
        "Describing and checking are different",
        "A convincing explanation is not a check",
        "Explanation never substitutes for a result",
      ],
    },
    {
      heading: "Why configuration changes the behaviour",
      body: "The source of the tutor direction selects between a hosted service and a local implementation, and which one runs changes what the tutor can do.",
      paragraphs: [
        "A hosted service and a local implementation differ in what they can answer, how quickly and what they require of the machine. A direction that could run either cannot describe a single behaviour, because the behaviour is a property of the configuration rather than of the direction.",
        "This is why the documentation states which service is active rather than describing one behaviour as though it were the tutor's. A reader told that a tutor uses a hosted service can judge what that means for a learner's data; a reader told nothing cannot.",
        "The documentation's position is that configuration should be visible to the person running the tool, and that a change of configuration should be a change a reader can see. A tutor whose behaviour silently depends on an unstated service is a tutor whose behaviour cannot be described.",
      ],
      items: [
        "Hosted and local implementations differ",
        "Behaviour belongs to the configuration",
        "Which service is active should be visible",
        "No single behaviour can be described",
      ],
    },
    {
      heading: "The difference between a hint and an answer",
      body: "A hint and an answer differ in how much of the work they leave to the learner, and the difference is a design choice.",
      paragraphs: [
        "An answer resolves a question; a hint moves the learner closer to resolving it themselves. Both can be useful, and which is appropriate depends on why the learner is stuck: a missing term needs an answer, a wrong method needs a hint that exposes the error without correcting it.",
        "The distinction is not only pedagogical but evidential. An answer can be checked against the material; a hint cannot, because a hint is a nudge rather than a claim. A tutor that can distinguish the two has more to offer, and a tutor that cannot will tend to answer.",
        "The documentation's position is that the choice between a hint and an answer should be a stated part of the design rather than a consequence of how a service happens to respond. Left unstated, it will default to whatever is easiest to produce, which is usually the answer.",
      ],
      items: [
        "An answer resolves; a hint advances",
        "The right choice depends on the learner's difficulty",
        "An answer can be checked, a hint cannot",
        "Unstated, the default is the answer",
      ],
    },
    {
      heading: "What a tutor cannot know about the learner",
      body: "A tutor sees a question and little else, and the limits of what it can know shape what it can responsibly say.",
      paragraphs: [
        "It does not know what the learner already understands, what they have tried, or why they are asking. A question that looks like a request for an explanation may be a request for reassurance, a check on an answer, or a way of avoiding an exercise, and the tutor cannot tell which.",
        "It also does not know the learner's context: whether the material is being studied for a course, for work or out of interest, and what standard of rigour applies. An explanation appropriate to one context may be misleading in another, and the tutor has no way to choose.",
        "The documentation's position is that a tutor should be modest about what it knows, and that its design should assume it is missing context rather than assuming it has it. A tutor that behaves as though it understands the learner is overreaching.",
      ],
      items: [
        "It sees a question, not a learner",
        "It does not know what was tried",
        "It does not know the standard of rigour",
        "Assume missing context, not full context",
      ],
    },
    {
      heading: "What a published tutor reference would have to state",
      body: "A published reference for a tutoring direction would have to state a specific set of things before a learner or an institution could rely on it.",
      paragraphs: [
        "It would state which service is active and what the tutor does when none is configured. It would state whether explanations are drawn from the lesson material and whether their source is visible. It would state which checks exist to catch a wrong explanation.",
        "It would state what the tutor will and will not do: whether it answers exercises, whether it offers hints, and where the boundary between helping and solving sits. It would state what data a learner's questions and the tutor's answers involve, and how that data is handled.",
        "The list is a standard rather than a plan. It describes what would have to be true of a reference before it could be relied on. No tutor is connected in any verified build, and no accuracy, coverage or offline claim is made for this direction.",
      ],
      items: [
        "Which service is active",
        "Whether explanations trace to the material",
        "Which checks catch a wrong explanation",
        "What the tutor will and will not do",
        "How learner data is handled",
      ],
    },
    {
      heading: "Why the direction is documented before it works",
      body: "The tutor is documented as a direction because its design questions can be stated before a build exists, and stating them early is what keeps an eventual build honest.",
      paragraphs: [
        "Some questions are answerable only by building: whether a service responds well, how quickly, and what a learner makes of the help. Others are answerable in advance, and those are the questions this page sets out — where an explanation comes from, how a wrong one is caught, what the learner is accountable for.",
        "Writing the second kind down before the first kind is tested is not premature. It fixes the standard a later build would have to meet, so that a tutor which answers confidently but cannot be checked can be recognised as not yet meeting it.",
        "The documentation's position is that a direction should state its questions rather than demonstrate an answer. A demonstration without the questions invites a reader to take the demonstration as the design, which is how a confident but unchecked tutor becomes the accepted design.",
      ],
      items: [
        "Some questions need a build, some do not",
        "State the standard before testing it",
        "A demonstration is not a design",
        "Confidence is not a check",
      ],
    },
    {
      heading: "Reading tutoring output critically",
      body: "A learner or teacher can apply the direction's questions to any tutoring tool, without a released build, and the questions are worth carrying.",
      paragraphs: [
        "Ask where the explanation came from, and whether it can be checked against the material being studied. Ask whether the tool distinguishes a hint from an answer, and whether it will solve an exercise the learner is meant to solve for themselves.",
        "Ask what the tool does when it is unsure, and whether it says so or answers confidently regardless. Ask what it knows about the learner and what it assumes, because a tool that assumes context it does not have will misjudge the help it gives.",
        "Ask what happens to the learner's questions, because a question reveals what a learner does not understand and may be more sensitive than the answer. These questions are about the tool's limits rather than its fluency, and a tool that cannot answer them should be used with caution.",
      ],
      items: [
        "Where did the explanation come from?",
        "Is a hint distinguished from an answer?",
        "What does it do when unsure?",
        "What happens to the learner's questions?",
      ],
    },
    {
      heading: "Where tutor questions lead",
      body: "The routes below connect the tutoring direction to the content model it depends on, the Learn index and the assistant direction it shares a boundary with.",
      paragraphs: [
        "The content model explains how a concept is structured and referenced, which is what a tutor would need in order to check an explanation against the material. Without it, the first and most useful check is unavailable, which is why the model precedes the tutor.",
        "The Learn index states the educational boundary that governs the family, including that a lesson confers no qualification. The engineering assistant article holds the same explanation-versus-validation boundary in a different setting, and reading the two together shows the boundary applied twice.",
        "The tutor direction is documented so that its questions can be considered before a build exists. What a tutor should answer, what it should leave to the learner and how a wrong explanation is caught are design decisions, and stating them early is more useful than demonstrating a tutor that has not settled them.",
      ],
      items: [
        "The structure a tutor needs — content model",
        "The educational boundary — the Learn index",
        "The same boundary elsewhere — the AI assistant",
        "The wider learning offer",
      ],
      links: [
        ["Learn content model", "/docs/learn/content-model/"],
        ["Learn", "/docs/learn/"],
        ["AI assistant", "/docs/engineering/ai-assistant/"],
        ["Learn", "/learn/"],
      ],
    },
  ],
};

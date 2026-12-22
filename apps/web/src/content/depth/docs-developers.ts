/**
 * Depth content for the six routes in the developers family:
 * `/docs/developers/`, `/docs/developers/mcp/`, `/docs/developers/daemon/`,
 * `/docs/developers/local-api/`, `/docs/developers/ipc/` and
 * `/docs/developers/file-formats/`.
 *
 * The family describes an integration surface that does not exist yet. Every
 * route here is a design or a plan, so the sections describe the domain and
 * what a published reference would have to contain, rather than reporting an
 * interface, an endpoint, a schema, an address or a version. The four kinds of
 * statement are kept apart throughout: source may exist, but no test result,
 * no observed runtime behaviour and no available product is asserted, and none
 * of the six articles upgrades a claim because code or a page is present.
 */
import type { PageSection } from "../types";

export const developerDocs: Record<string, PageSection[]> = {
  "/docs/developers/": [
    {
      heading: "What an integration surface is",
      body: "An integration surface is the whole set of things another program may depend on, named as one subject rather than discovered piecemeal.",
      paragraphs: [
        "It is not only the calls a program can make. It is the shapes those calls accept and return, the failures they produce, the version they were frozen against, and the lifetime over which any of that may change. A surface that omits one of those parts is a surface that will surprise its reader at the worst moment.",
        "The word surface matters because it is finite. A program that talks to another program touches a bounded set of names, and that set can be listed. Anything not on the list is an implementation detail that a client has no business depending on, even when it happens to work in practice.",
        "Treating the surface as one subject is what allows a reader to ask whether it is complete. A scattered collection of calls cannot be reviewed as a whole, because there is no list to hold it against. A named surface can be checked against a list of questions, and a gap in the list is visible as a gap rather than as something never considered.",
      ],
      items: [
        "Calls, shapes, failures and versions together",
        "A bounded, listable set of names",
        "Everything off the list is an implementation detail",
        "A surface is reviewable only as a whole",
      ],
    },
    {
      heading: "Why the surface is described before it is built",
      body: "Writing the surface down first is a design discipline rather than a documentation chore, because a contract that cannot be described cannot be agreed.",
      paragraphs: [
        "A description written after the fact records what happened to be built. A description written before becomes a target that the build is measured against, and a disagreement about the target surfaces while it is still cheap to resolve. The order of the two changes what the document is for.",
        "This is the same reason a drawing is dimensioned before a part is cut. The drawing is not a report of the part; it is the statement the part has to satisfy. An interface description plays that role for two programs rather than for a machine tool, and it fails in the same way when it is written late.",
        "The discipline has a cost. A described surface constrains later choices, and a team that wants to move quickly will feel that constraint. The cost is paid once, while the alternative is paid by every client that built against a shape which later moved without them being told.",
      ],
      items: [
        "A description written first becomes a target",
        "A description written later records an accident",
        "Disagreement is cheaper before the build",
        "A described surface constrains later choices",
      ],
    },
    {
      heading: "Three readers of a developer reference",
      body: "A developer reference serves at least three readers with different questions, and a reference that answers only one of them is incomplete.",
      paragraphs: [
        "The first is the client author, who needs to know what to call and what will come back. The second is the integrator, who needs to know how the surface behaves when the two sides disagree, restart or change version. The third is the reviewer, who needs to know what the surface claims and what it does not.",
        "These readers want different things from the same page. The client author wants shapes and worked examples; the integrator wants ordering, failure and recovery; the reviewer wants scope, limits and the evidence behind each claim. One page has to hold all three without letting any of them crowd out the others.",
        "A reference that writes only for the client author reads as complete to that reader and as useless to the other two. Naming the three readers is a way of testing whether a draft has covered the questions that matter, and of noticing which reader it has quietly left behind.",
      ],
      items: [
        "The client author wants shapes and calls",
        "The integrator wants failure and recovery",
        "The reviewer wants scope and evidence",
        "One reader is not the whole audience",
      ],
    },
    {
      heading: "Reviewable rather than merely documented",
      body: "A reference can be thorough and still unreviewable, because review needs a claim that could be shown false.",
      paragraphs: [
        "A sentence that says an operation is supported cannot be checked. A sentence that names the release, the input class and the outcome can be checked, and can be shown to be wrong. The difference between the two is not their length but whether a reader could produce a case that contradicts them.",
        "This is why the documentation treats vagueness as a defect rather than as caution. Hedging that avoids naming an input also avoids giving a reader anything to test, and an untestable claim is worth no more than no claim at all. Caution that produces nothing checkable has protected the writer rather than the reader.",
        "Reviewability is therefore a property of how a claim is written, independent of whether the claim is true. A precise claim that later proves wrong is more useful than a vague claim that happens to be right, because the precise one can be corrected while the vague one can only be replaced.",
      ],
      items: [
        "A claim that cannot be checked is no claim",
        "Naming a release makes it testable",
        "Vagueness is a defect, not caution",
        "Precision matters more than being right",
      ],
    },
    {
      heading: "The surfaces this family describes",
      body: "This family covers four connected surfaces, and each answers a different question about how a program talks to this project.",
      paragraphs: [
        "The protocol surface describes how an external assistant or client would call engineering operations as tools. The local API describes how a program on the same machine would drive the project directly. The process boundary describes how two parts of the project exchange work. The file formats describe what crosses between programs as a stored artefact.",
        "They are related but not interchangeable. A tool call and a local request may reach the same operation and still differ in who authenticates the caller, what the failure shape looks like and how the call is cancelled. A file is different again, because it outlives the process that wrote it and can be read by a program not yet written.",
        "Keeping them as separate articles is deliberate. Merging them would produce one page that answers none of the four questions well, and would hide the places where the answers genuinely differ. The differences are the useful part, and they are only visible when the surfaces are held apart.",
      ],
      items: [
        "The protocol surface for external clients",
        "The local API for same-machine programs",
        "The process boundary between parts",
        "The formats that outlive the process",
      ],
    },
    {
      heading: "What a contract has to name",
      body: "A contract is only complete when it names its inputs, its outputs, its failures and the version it was frozen against.",
      paragraphs: [
        "The inputs are not only values. They include units, the authority under which the call is made and any precondition the caller has to satisfy first. An input that omits a precondition has moved the burden of knowing it onto every client, where it will be discovered by failure rather than by reading.",
        "The outputs include not only the successful result but the guarantees that accompany it. A result that does not say what it preserves cannot be depended on, because the caller has no way to know which properties will survive the call and which are incidental to it.",
        "The failures are the part most often left out, and the part a client meets first. A contract that names three success paths and no failure path has described the least likely half of its own behaviour, and has left the caller to invent the half that will actually decide whether automation is possible.",
      ],
      items: [
        "Inputs, including units and preconditions",
        "Outputs, including what they preserve",
        "Failures, named as fully as successes",
        "The version the contract was frozen against",
      ],
    },
    {
      heading: "Stability, deprecation and the promise of change",
      body: "Every interface changes, and a reference earns trust by stating how change will be announced rather than by promising it will not happen.",
      paragraphs: [
        "A promise that nothing will change is a promise no maintainer can keep, and a reader who believes it builds assumptions that will eventually break. What can be promised is a process: what counts as a breaking change, how long a deprecated name survives, and what a client can watch to learn that something moved.",
        "Deprecation is a communication act rather than a technical one. A name is deprecated when its replacement is known and its removal is scheduled, and a client that can see neither of those things is not being warned so much as abandoned. A deprecation without a replacement is a removal notice.",
        "The reference would state this process before it states any individual change, because the process is what makes the individual changes readable. Without it, each change arrives as a surprise with no way for a client to place it in a sequence or to plan its own response.",
      ],
      items: [
        "No promise that nothing will change",
        "A process for announcing change",
        "What counts as breaking",
        "How long a deprecated name survives",
      ],
    },
    {
      heading: "Local first and what it changes for the reader",
      body: "A surface built around a local process changes what a client has to assume, and the change runs through every article in this family.",
      paragraphs: [
        "A hosted service is reached over a network the client does not control, so its documentation is full of questions about connectivity, credentials and remote failure. A local process removes some of those questions and replaces them with others about the same machine, its other occupants and the resources they share.",
        "Locality removes the network but not the risk. Two programs on one machine can still interfere with each other, and a boundary that is close is not therefore a boundary that is safe. The questions move from who can reach the service across a network to who can reach the process from within the machine.",
        "For the reader, local first means the reference has to answer questions about installation, discovery and co-residence that a hosted service would never raise. Those questions are the subject of the neighbouring articles rather than of this one, which is why the family is read as a set.",
      ],
      items: [
        "The network is removed, the risk is not",
        "Questions move from reach to co-residence",
        "Discovery replaces addressing",
        "A close boundary is not a safe boundary",
      ],
    },
    {
      heading: "Documentation as evidence rather than as a promise",
      body: "A developer reference is a set of claims, and this project treats the strength of a claim as something that has to be earned rather than assumed.",
      paragraphs: [
        "A page that describes an interface can be read as a promise that the interface exists. The documentation separates what is written from what has been shown, so that a reader can tell a design intention from an observed behaviour and can weigh each of them accordingly.",
        "The distinction is not pedantry. A reader who mistakes a design for a delivery will build against something that does not yet exist, and the cost of that mistake falls entirely on the reader. Stating the difference plainly is a duty the reference owes its audience rather than a courtesy it may withhold.",
        "This is why the articles in this family describe what a published reference would have to contain rather than reproducing one. The shape of a good reference can be stated now, because it follows from the questions a reader will ask; its contents cannot be stated before they are true.",
      ],
      items: [
        "A described interface is not a delivered one",
        "Design intention differs from observed behaviour",
        "The reader bears the cost of the confusion",
        "Shape can be stated before contents",
      ],
    },
    {
      heading: "Reading an interface critically before building on it",
      body: "A developer can judge any interface by asking a fixed set of questions, whether or not the reference answers them.",
      paragraphs: [
        "Ask what happens on failure, and whether the failure is distinguishable from an empty success. Ask what the call does when it is repeated, and whether repeating it is safe. Ask what the caller has to authenticate with, and what that authentication actually proves about the caller rather than about the machine.",
        "Ask what the interface guarantees about ordering and about time, because a client that assumes ordering where none is promised will work in testing and fail under load. Ask which parts of the shape are stable and which are free to change, and whether the reference tells the two apart.",
        "These questions are useful against any interface, including ones this project does not provide. They are a way of converting a reference from something a reader absorbs into something a reader tests, and they work even when the reference is silent, because silence is itself an answer.",
      ],
      items: [
        "Is failure distinguishable from empty success?",
        "Is repetition safe?",
        "What does authentication actually prove?",
        "Is ordering promised or assumed?",
        "Which parts may change?",
      ],
    },
    {
      heading: "What a developer reference would have to state",
      body: "A published reference would have to state a specific set of things before a developer could build against it, and none of them can be published yet.",
      paragraphs: [
        "It would name the version it describes and the release that version belongs to. It would list each call or tool with its inputs, its outputs and its failure shapes, and it would state which of those had been verified and against what, rather than leaving the reader to assume that everything listed had been exercised.",
        "It would describe authentication and authorisation for each surface, because a caller cannot safely use what it cannot prove it is allowed to use. It would state the limits: how many concurrent calls, what size of result, and what the interface refuses rather than serves when a limit is reached.",
        "The list is a standard rather than a plan. It says what would have to be true of a reference for it to be worth publishing, and it says nothing about when such a reference will exist or what any particular sentence in it will eventually contain.",
      ],
      items: [
        "The version and release described",
        "Each call with its inputs and failures",
        "What was verified, and against what",
        "Authentication and authorisation per surface",
        "The limits the interface enforces",
      ],
    },
    {
      heading: "Where to go next",
      body: "The routes below lead from the family overview to each individual surface and to the evidence position that governs them all.",
      paragraphs: [
        "The protocol article takes the question of tool authority and capability, which is the sharpest version of the problem this family describes. The local API article takes the same questions to a program on the same machine, where authentication has to be earned rather than inherited from a network boundary. Both are worth reading before the surfaces they describe are depended on.",
        "The process boundary and the file formats complete the set, one describing how work moves between two running parts and the other describing what survives when the process has stopped. Together they cover the two directions in which state leaves a program, and reading them in either order is reasonable.",
        "The evidence pages state how a claim is allowed to be made on this site, which is the standard every article in this family is written to and the reason each of them describes a reference rather than reporting one from a running build. A family read without that standard is a family read without its limits.",
      ],
      items: [
        "Each surface has its own article",
        "Read them as a set",
        "The evidence pages govern every claim",
      ],
      links: [
        ["Model Context Protocol", "/docs/developers/mcp/"],
        ["Local API", "/docs/developers/local-api/"],
        ["Inter-process communication", "/docs/developers/ipc/"],
        ["Claim status", "/docs/evidence/claim-status/"],
      ],
    },
  ],

  "/docs/developers/mcp/": [
    {
      heading: "What the protocol is for",
      body: "The protocol is a way for an external client to reach engineering operations as named tools rather than as free-form requests.",
      paragraphs: [
        "A client that speaks the protocol asks what tools are available and then calls one by name with structured inputs. The exchange is deliberately narrow: the client does not need to know how the operation is implemented, and the server does not need to know what the client intends to do with the result.",
        "That narrowness is the point. A named tool with declared inputs is a thing that can be listed, reviewed and withheld. A general instruction to a program is none of those, because there is no boundary to inspect and no place to attach a permission that a reviewer could examine.",
        "For an engineering context the boundary matters more than usual. A tool that changes a model is not the same kind of thing as a tool that reads one, and a protocol that cannot tell them apart cannot be secured by the reader or scoped by the server.",
      ],
      items: [
        "Tools are named and called by name",
        "Inputs are structured rather than free-form",
        "The client need not know the implementation",
        "A boundary can be inspected and withheld",
      ],
    },
    {
      heading: "What exposing a tool grants",
      body: "Each exposed tool grants whatever it can reach, so a tool list is a statement about authority rather than about features.",
      paragraphs: [
        "When a server exposes a tool, it hands the caller the power that tool exercises. A tool that writes a file confers the ability to write that file; a tool that runs a translation confers the ability to consume whatever the translation reads. The list of tools is therefore a list of powers rather than a list of conveniences.",
        "Reading the list as a feature catalogue hides this. A feature is something a program can do for its user; a tool is something a caller can do through the program, whether or not that caller would be allowed to do it directly. The two are described in the same words and mean different things.",
        "The documentation's position is that a tool cannot be reviewed in isolation from what it reaches. Describing a tool means describing the set of resources its authority covers, and that description belongs beside the tool rather than in a general note about the server. A note elsewhere is too far from the decision the reader is making.",
      ],
      items: [
        "A tool confers the power it exercises",
        "The tool list is a list of powers",
        "A feature is not the same as a grant",
        "Authority is described per tool",
      ],
    },
    {
      heading: "Capability scoping and the smallest grant",
      body: "The useful question about a tool is not what it can do but what it needs, and the gap between the two is where risk lives.",
      paragraphs: [
        "A tool scoped to one file and a tool scoped to a directory may perform the same operation on the same input, and differ entirely in what a mistake can reach. Scoping is the choice of how wide a tool's authority spreads, and it is made when the tool is designed rather than when it is called.",
        "The smallest grant that accomplishes the task is the safest default, because it bounds the damage of a call that was wrong. A tool that reads everything in order to return one value has granted more than the task required, and has done so invisibly to the caller.",
        "Stating the scope is part of the tool's description, not a note about it. A caller deciding whether to invoke a tool needs the scope before the call, and a reference that gives the scope afterwards has given it too late to inform the decision it was meant to inform.",
      ],
      items: [
        "Scope is chosen at design, not at call",
        "The smallest grant bounds the damage",
        "Reading everything to return one value overreaches",
        "Scope belongs in the tool's description",
      ],
    },
    {
      heading: "A tool that reads and a tool that writes",
      body: "Reading and writing are different kinds of authority, and a tool catalogue that does not distinguish them cannot be reviewed for risk.",
      paragraphs: [
        "A read tool observes and returns. Its worst failure is that the caller learns something it should not, which is a confidentiality question. A write tool changes state that outlives the call, and its worst failure is that the change is wrong or unwanted, which is an integrity question of a different order.",
        "The two also differ in reversibility. A read can be repeated freely and abandoned without trace; a write that has taken effect cannot be un-taken by simply forgetting it. That asymmetry is what makes the distinction worth drawing in the catalogue itself rather than leaving it to the reader.",
        "A third category sits between them: a tool that both reads and writes, or one whose write is a side effect of an apparently harmless request. Naming that category explicitly prevents a caller from treating it as a read because its name sounds passive. The category is small, but it is where the most surprising failures come from.",
      ],
      items: [
        "A read observes; a write persists",
        "Confidentiality differs from integrity",
        "A read can be abandoned; a write cannot",
        "Side-effecting reads need their own label",
      ],
    },
    {
      heading: "Why an unversioned catalogue cannot be depended on",
      body: "A catalogue of tools that is not versioned cannot be a dependency, because a client cannot tell when the ground has moved.",
      paragraphs: [
        "A client that builds against a tool catalogue is building against a set of names and shapes. If that set can change without the client being able to detect it, the client is building on something it cannot hold fixed, and a failure will appear as a broken call rather than as a version mismatch.",
        "Versioning a catalogue is not only about numbering it. It means that a client can ask which catalogue it is speaking to, that the answer changes when the shapes change, and that the change is announced rather than discovered. A number that never moves is no more informative than no number.",
        "The absence of a catalogue version is the absence of a contract. Two clients on the same machine may be speaking to different catalogues and neither can know, which is exactly the situation a versioned catalogue exists to prevent before it costs anyone a day of diagnosis.",
      ],
      items: [
        "A client builds against names and shapes",
        "Silent change appears as a broken call",
        "A client must be able to ask its catalogue",
        "No catalogue version, no contract",
      ],
    },
    {
      heading: "What each tool entry has to state",
      body: "A tool entry is reviewable only when it states its scope, inputs, side effects and the permissions a caller must hold.",
      paragraphs: [
        "The scope says what the tool's authority reaches. The inputs say what the caller must supply, including units and preconditions. The side effects say what the call changes beyond its return value, because a caller that is told only about the result will be surprised by everything else the call did.",
        "The permissions say what the caller has to hold before the call is allowed. This is not the same as authentication, which establishes who the caller is; permissions establish what that identity may do, and a tool that omits them has left the caller to guess at the difference.",
        "An entry that states all four can be reviewed by someone who has never run the server. An entry that omits one cannot, because the missing part is exactly where the reviewer's question will land, and an unanswered question reads as an undisclosed risk rather than as an oversight.",
      ],
      items: [
        "Scope: what the authority reaches",
        "Inputs: including units and preconditions",
        "Side effects: what changes besides the result",
        "Permissions: what the caller must hold",
      ],
    },
    {
      heading: "Transport and the threat model",
      body: "Whether a server is reached over a local pipe or a network changes the threat model so completely that the two cases cannot share one description.",
      paragraphs: [
        "A local pipe is reachable only by processes on the same machine, so the set of possible callers is bounded by what is already running there. A network transport is reachable by anything that can route to it, and the set of possible callers becomes a question about the network rather than about the machine.",
        "The consequences run through authentication, logging and failure. A local transport may rely on operating-system identity in a way that a network transport cannot, and a network transport has to defend against callers the machine has never met and cannot otherwise identify. The two cases therefore need different answers to questions that look identical on the surface.",
        "Because the two differ so much, a reference has to state which transport it describes. A description that leaves the transport unstated has described neither case, and cannot be used by a reader to reason about what could reach the server or who might be doing the reaching.",
      ],
      items: [
        "A local pipe bounds the set of callers",
        "A network transport does not",
        "Authentication and logging differ by transport",
        "A reference must name its transport",
      ],
    },
    {
      heading: "Authenticating and authorising a caller",
      body: "A tool call has to establish who is calling and what that caller may do, and the two questions are separate.",
      paragraphs: [
        "Authentication answers who the caller is. It may rest on operating-system identity, on a token, or on something the caller presents; each choice is defensible in some transport and weak in another. What matters is that the reference states which one applies rather than leaving it to inference.",
        "Authorisation answers what the authenticated caller may do, and it is where capability scoping meets identity. The same caller may be allowed to read one model and forbidden to write another, and the tool list alone cannot express that difference because it says nothing about who is asking.",
        "A design that answers only the first question is authenticated and unauthorised, which is a common and dangerous state. The reference would have to answer both, and would have to state what happens when the answer to the second is no rather than leaving refusal undefined.",
      ],
      items: [
        "Authentication establishes identity",
        "Authorisation establishes what identity may do",
        "The two are separate questions",
        "The refusal path must be described",
      ],
    },
    {
      heading: "Failure and refusal as tool outcomes",
      body: "A tool that cannot do what was asked must be able to say so in a way the caller can act on.",
      paragraphs: [
        "A refusal and a failure are different outcomes. A refusal means the request was understood and denied, which is a stable answer the caller can plan around. A failure means the request was attempted and did not succeed, which may or may not be worth retrying and carries no such stability.",
        "A tool that returns a vague error for both cases forces the caller to guess, and a caller that guesses wrongly will either retry a denial forever or abandon a transient failure too soon. The distinction is not a nicety; it is what makes an automated caller possible at all.",
        "The reference would describe the failure shapes alongside the success shapes, and would state which failures are safe to retry. A tool catalogue that lists only what succeeds has documented the least interesting half of its behaviour and left the caller to learn the other half in production.",
      ],
      items: [
        "Refusal is stable; failure may be transient",
        "A vague error forces the caller to guess",
        "Retry-safety is part of the shape",
        "Failures are documented with successes",
      ],
    },
    {
      heading: "Composition and the risk of chaining tools",
      body: "Tools become more powerful when chained, and that power is not visible in any single tool's description.",
      paragraphs: [
        "A caller that invokes one read tool and one write tool can accomplish something neither tool describes on its own. The authority of the chain is the union of the authorities of its parts, and a catalogue that describes tools only individually has described none of those unions.",
        "This is not an argument against composition. It is an argument for stating the shape of a composed call, and for recognising that a tool list is not a complete account of what a client can do through the server. The gap between the two is where unreviewed capability accumulates.",
        "A reference that acknowledges composition would say something about the order in which tools are expected to be used and about the intermediate state a chain produces. That is a harder thing to write than a list, which is why it is so often left out of catalogues that look complete.",
      ],
      items: [
        "A chain's authority is the union of its parts",
        "Individual descriptions miss composed risk",
        "Composition is not itself the problem",
        "Intermediate state deserves description",
      ],
    },
    {
      heading: "What a protocol reference would have to state",
      body: "A published reference would have to state a specific set of things before a client could depend on the protocol, and none can be published yet.",
      paragraphs: [
        "It would name the protocol revision and the transport it describes, and it would state which tool catalogue that revision contains. It would give each tool its scope, inputs, side effects and permissions, and would separate the tools that read from the tools that write rather than listing them together.",
        "It would describe authentication and authorisation for the stated transport, and it would state the failure shapes and which of them are safe to retry. It would say what the server does when it is asked for a tool it does not have, because that case will arise as soon as two revisions coexist.",
        "The list is a standard rather than a plan. It says what would have to be true of a reference for a client to be built against it, not when such a reference will exist or which of these sentences it will eventually be able to fill in.",
      ],
      items: [
        "The protocol revision and transport",
        "The tool catalogue that revision contains",
        "Scope, inputs, side effects, permissions per tool",
        "Read and write tools distinguished",
        "Failure shapes and retry safety",
      ],
    },
    {
      heading: "Where the protocol leads next",
      body: "The routes below connect the protocol surface to the other surfaces it shares a machine with and to the evidence position that governs it.",
      paragraphs: [
        "The local API article takes the same questions of authentication and failure to a program driving the project directly, where the caller is a process rather than an assistant. The process boundary article describes how two running parts exchange work when neither of them is the protocol client. Both surfaces raise the same questions in different terms.",
        "The family overview places the protocol among the surfaces it belongs to, and the evidence pages state the standard a claim has to meet before it can be made on this site at all. Neither is optional reading, because a surface described without them is a surface with no stated limits.",
        "Reading them together shows how much of the difficulty is shared. Authority, scope, failure and version are questions every surface has to answer, and each answers them in the terms its own transport and lifetime allow rather than in a form that can be copied across.",
      ],
      items: [
        "Authority and scope are shared questions",
        "Transport changes the answers",
        "The evidence pages set the bar",
      ],
      links: [
        ["Local API", "/docs/developers/local-api/"],
        ["Inter-process communication", "/docs/developers/ipc/"],
        ["Developer documentation", "/docs/developers/"],
        ["Claim status", "/docs/evidence/claim-status/"],
      ],
    },
  ],

  "/docs/developers/daemon/": [
    {
      heading: "What a background service is here",
      body: "A background service is a long-running process on the same machine that holds engineering state on behalf of clients that come and go.",
      paragraphs: [
        "The service outlives any single client. A client opens a connection, asks for something, receives an answer and may then close, while the service and the state it holds remain. That difference in lifetime is what makes the service a service rather than a library that the client loads.",
        "Holding state is the reason the process exists at all. A model, its history and the resources needed to work on it are expensive to construct, and a design that rebuilt them for every client would pay that cost repeatedly and lose the continuity between one call and the next.",
        "The word background describes where it sits rather than what it does. It runs without a window, without a user watching it and without a natural moment at which it is finished, which is why its lifetime has to be described rather than simply assumed. A process with no visible end is a process whose ending has to be designed.",
      ],
      items: [
        "Outlives any single client",
        "Holds state across calls",
        "Runs without a window or a user",
        "Has no natural end point",
      ],
    },
    {
      heading: "Why long-running rather than per-request",
      body: "The choice between a long-running service and a process started per request is a choice about where state lives, and it has consequences for every other question.",
      paragraphs: [
        "A process started per request is simple to reason about: it begins with nothing, does one thing and ends. Its simplicity is also its cost, because any state the request needs must be loaded and then discarded, and any state it produces must be written somewhere durable before it exits.",
        "A long-running service inverts that. State is loaded once and kept, so successive requests are cheap and can build on each other. The cost is that the service now has a lifetime to manage, and everything about that lifetime becomes part of its documentation rather than an implementation detail.",
        "The engineering context favours the long-running shape because models are large and their history matters between calls. That is a design argument rather than an observation about any running program, and it is offered here as reasoning rather than as evidence. The cost of loading a large model is paid once and reused.",
      ],
      items: [
        "Per-request is simple and stateless",
        "Long-running amortises the cost of state",
        "A lifetime brings questions with it",
        "Large models favour continuity",
      ],
    },
    {
      heading: "Discovery: how a client finds the service",
      body: "Before a client can talk to a service it has to find it, and the mechanism chosen for discovery shapes what can go wrong.",
      paragraphs: [
        "Discovery may be as simple as a well-known location the client reads, or as indirect as a broker that both sides register with. Each choice trades one kind of fragility for another: a fixed location is easy to find and hard to run two of, while a broker is flexible and adds a component that can itself fail. Neither mechanism is wrong.",
        "The choice also decides what happens when there is more than one service. A fixed location implies a single instance, and a design that quietly allows two will produce clients that talk to whichever one they found first without anyone noticing the ambiguity. An ambiguity of that kind is worse than a refusal, because it produces results.",
        "The reference would have to state the mechanism rather than leave it to the client to guess, because a client that guesses wrong does not fail loudly. It simply never connects, and the absence of a connection looks like many things other than a discovery mistake.",
      ],
      items: [
        "A fixed location versus a broker",
        "Each choice has its own fragility",
        "Two instances break a fixed-location design",
        "Discovery failure is silent",
      ],
    },
    {
      heading: "Single-writer discipline",
      body: "If more than one client can change the same model, the service has to decide who is writing and enforce it rather than hope.",
      paragraphs: [
        "Two clients editing one model can each hold a picture of it that was true when they looked and is false by the time they write. Without a rule, the second write silently discards the first, and both clients believe they succeeded because nothing told either of them otherwise.",
        "Single-writer discipline is the family of rules that prevents this. It may mean one client at a time holds the right to change a model, or that changes are ordered through the service so that every client sees the same sequence. The rule matters less than the fact that a rule exists and is stated.",
        "The rule has to be visible to clients, because a client that does not know it is writing under a discipline cannot respect it. An undisclosed rule is not a discipline; it is a surprise waiting for the second client to arrive and lose their work. A discipline nobody is told about is indistinguishable from no discipline.",
      ],
      items: [
        "Two writers can each hold a stale picture",
        "The second write can discard the first",
        "A stated rule beats an implicit one",
        "Clients must know the discipline to follow it",
      ],
    },
    {
      heading: "What happens when two clients disagree",
      body: "A service that holds shared state must define what it does when two clients want incompatible things, because the situation will arise.",
      paragraphs: [
        "Disagreement can be about the state itself, when two clients write different values, or about intent, when one client deletes what another is using. The first is a conflict of values and the second is a conflict of purpose, and the two may need different answers.",
        "The possible answers are to serialise, to reject, or to merge. Serialising lets both proceed in an order the service chooses; rejecting refuses the second request and tells the caller why; merging attempts to combine both, which is only meaningful when the changes do not overlap.",
        "The reference would state which answer applies and when, because a client that cannot predict the outcome of a disagreement cannot write safe automation. A service that answers differently on different days is a service no client can rely on for anything it cares about.",
      ],
      items: [
        "Conflicts of value and conflicts of purpose",
        "Serialise, reject or merge",
        "Merging is only meaningful when changes are disjoint",
        "The outcome must be predictable",
      ],
    },
    {
      heading: "Crash recovery and durable state",
      body: "A long-running process will eventually stop unexpectedly, and what survives that stop is a property of the design rather than of luck.",
      paragraphs: [
        "The questions are where state lives and how it is written. State held only in memory is lost when the process dies, which may be acceptable for a cache and is not acceptable for work that a client believes it has saved and is entitled to find again.",
        "State written to durable storage raises its own questions: how much can be lost between writes, whether a partial write can be detected, and whether the recovered state is one that ever actually existed. A recovery that produces a state the service never had is worse than a recovery that admits loss.",
        "The reference would state the durability guarantee in the terms a client can use: what a client is told when a write is acknowledged, and what that acknowledgement promises about survival across a restart. An acknowledgement that promises nothing is a receipt for a hope.",
      ],
      items: [
        "Memory-only state does not survive",
        "Partial writes have to be detectable",
        "Recovery must not invent a state",
        "An acknowledgement is a promise about survival",
      ],
    },
    {
      heading: "Shutdown, restart and update",
      body: "A service that starts also has to stop, and the shutdown path is where work in progress is either protected or lost.",
      paragraphs: [
        "A graceful shutdown drains: it stops accepting new work, finishes or abandons what is in flight, and releases what it holds. An abrupt shutdown does none of those, and the difference shows up later as work that vanished or resources that were never released. A reference would say which to expect.",
        "Restart raises the question of continuity. A client that was connected when the service stopped has to learn that it stopped, decide whether to reconnect, and know whether its last request completed. A service that restarts silently leaves the client to infer all three from a change in behaviour.",
        "Updating a running service adds version to the problem, because the restarted service may be a different build from the one the client first met. The reference would say how a client learns which version it is now speaking to, since the answer changes what the client may safely do next.",
      ],
      items: [
        "Graceful shutdown drains work",
        "Abrupt shutdown loses in-flight state",
        "A reconnecting client must learn what happened",
        "Restart can change the version under a client",
      ],
    },
    {
      heading: "The trust boundary of a long-running process",
      body: "A service that runs for a long time and holds valuable state presents a different risk from a process that runs once and exits.",
      paragraphs: [
        "A short-lived process offers a small window in which a mistake can matter. A long-running one offers the whole time it is up, and it holds state that accumulates over that time, so the value at risk grows as the process ages rather than staying constant.",
        "Its reach is also broader. A service that loads a model into memory has that model available to every caller it accepts, and the cost of a wrong caller is not one request but every request that follows from the moment it was admitted. The admission decision matters most.",
        "The reference would state who may connect, what a connection is allowed to reach, and what happens to a connection that outlives the permission that justified it. Those questions belong to the service rather than to the protocol that carries the request. A protocol can carry a request faithfully and still have no view on whether it should have been made.",
      ],
      items: [
        "A long window is a long exposure",
        "State at risk grows as the process ages",
        "One wrong caller affects every later request",
        "Permission has to be re-examined over a lifetime",
      ],
    },
    {
      heading: "Observability without a screen",
      body: "A background service has no interface that a person watches, so what it records is the only account of what it did.",
      paragraphs: [
        "Without a record, a service failure is invisible until a client reports a symptom, and the cause is by then far from the evidence. A service that writes down what it accepted, refused and completed gives its operator something to read when a symptom finally arrives.",
        "The record raises its own questions. How much is kept, whether it contains anything sensitive, and who is allowed to read it are decisions that have to be made when the service is designed rather than when a problem forces them to be made in a hurry.",
        "The reference would describe what the service records and what a client can ask about its own requests. A service that offers no way to ask is a service whose behaviour can only be guessed at from the outside, which is not a position any automation should be built on.",
      ],
      items: [
        "No screen means the record is the account",
        "Retention and sensitivity are design decisions",
        "A client can ask about its own requests",
        "Silence is not evidence of success",
      ],
    },
    {
      heading: "Resources, ownership and clean-up",
      body: "A service that holds state also holds resources, and every resource it takes on has to have an owner and a way to be released.",
      paragraphs: [
        "A model held in memory, a file kept open, a temporary artefact left on disk: each is a resource that persists for as long as the service does unless something releases it. A service that acquires resources without a release path will eventually exhaust what it has.",
        "Ownership is the question of who is responsible for releasing them. It may be the client that asked for the resource, the service itself, or a policy based on age. Whichever it is, the reference would state it, because a client that does not know whether to clean up will either leak or release something still in use.",
        "The clean-up question also arises at the boundary of the service's own life, when everything it holds has to be released at once. That path is worth describing even though it is rarely taken, because it is the one time the service must account for everything it ever acquired.",
      ],
      items: [
        "Every resource needs a release path",
        "Ownership decides who releases",
        "A client that does not know will leak",
        "Shutdown releases everything at once",
      ],
    },
    {
      heading: "What a service guide would have to state",
      body: "A published guide would have to state a specific set of things before a client could depend on a service, and none can be published yet.",
      paragraphs: [
        "It would state how the service starts and how a client discovers it, and what happens when discovery finds nothing or finds more than one. It would state the concurrency discipline: who may write, what a disagreement produces, and how a client learns that it lost rather than that it succeeded.",
        "It would state the durability guarantee in the terms a client can act on, along with the shutdown and restart behaviour and how a client learns that its peer has changed version. It would describe what the service records and what a client can ask about its own requests.",
        "The list is a standard rather than a plan. It says what would have to be true of a guide for it to be worth publishing, and it makes no claim about when a service will exist or which of these answers it will give when it does.",
      ],
      items: [
        "Start-up and discovery, including failure",
        "The concurrency and conflict discipline",
        "The durability guarantee, in client terms",
        "Shutdown and restart behaviour",
        "What is recorded, and what a client can ask",
      ],
    },
    {
      heading: "Where the service leads next",
      body: "The routes below connect the service's lifetime to the boundary it speaks across and to the evidence position that governs its description.",
      paragraphs: [
        "The process boundary article describes the messages a client and a service exchange, which is the layer beneath every question raised here. The local API article describes the surface a program sees when it drives the project rather than managing the process that hosts the work.",
        "The family overview places the service among the surfaces it belongs to, and the evidence pages state the standard that any claim about a running process would have to meet before it could be made. A service described without that standard is one whose limits are left to the reader to discover.",
        "Read together, they separate two things that are easy to confuse: the lifetime of a process and the lifetime of the work it holds. A service can be replaced while its work survives, and that distinction is what much of the design is for, and what most of the questions above turn on.",
      ],
      items: [
        "Lifetime of a process differs from its work",
        "The boundary carries the messages",
        "The evidence pages set the bar",
      ],
      links: [
        ["Inter-process communication", "/docs/developers/ipc/"],
        ["Local API", "/docs/developers/local-api/"],
        ["Developer documentation", "/docs/developers/"],
        ["Known limitations", "/docs/evidence/known-limitations/"],
      ],
    },
  ],

  "/docs/developers/local-api/": [
    {
      heading: "What a local API is for",
      body: "A local API is a programmatic surface for automation that runs on the same machine as the project rather than across a network.",
      paragraphs: [
        "Its caller is a script, a tool or another program that wants to drive engineering work without a person in the loop. The caller may run once and exit, or it may run for hours, and the surface has to be usable from both without favouring one.",
        "Being local removes the network from the picture but not the boundary. The caller and the surface are still separate programs with separate lifetimes, and everything that can go wrong between two programs can still go wrong when they share a machine. Sharing a machine reduces the distance between them but not the number of ways they can disagree.",
        "What makes the surface an API rather than a set of files is that it defines shapes: what a request contains, what a response contains and what a failure looks like. Those shapes are the subject of the rest of this article and of the reference that would eventually describe them.",
      ],
      items: [
        "Callers are programs, not people",
        "Local removes the network, not the boundary",
        "A caller may run once or for hours",
        "Shapes are what make it an API",
      ],
    },
    {
      heading: "What a local caller has to identify",
      body: "A request from a program on the same machine still has to identify who is asking and under what authority.",
      paragraphs: [
        "The fact that a caller is local says nothing about whether it should be allowed to do what it is asking. A machine runs many programs, and some of them are not the ones a user intended to grant access to engineering work or to the models it holds.",
        "Identification may rest on the operating system's notion of the caller, on something the caller presents, or on a channel that only the intended caller can reach. Each of these establishes something different, and the reference would have to say which one is in force rather than leave it to the caller.",
        "The question is not academic even on a single machine. A program that can reach the surface has whatever authority the surface grants, and a caller that cannot be distinguished from another cannot be given different authority from it without some other basis for the difference.",
      ],
      items: [
        "Locality says nothing about authority",
        "Many programs run on one machine",
        "Identity may rest on the operating system",
        "Indistinguishable callers share authority",
      ],
    },
    {
      heading: "Authentication without a network perimeter",
      body: "A local API cannot rely on a network perimeter to filter callers, so authentication has to be established by something the caller can prove.",
      paragraphs: [
        "On a network, a firewall or a gateway can refuse callers before they reach the service, and that refusal is part of the security story. On a single machine there is no such perimeter, because every local caller has already arrived by the time the request is made.",
        "What remains available is proof of identity: something the caller presents that another program cannot easily present, and a check on the receiving side that the proof is genuine. The strength of that proof is a design decision, and the reference would state it rather than assume it.",
        "A surface that treats locality as sufficient has decided that anything on the machine is trusted. That decision may be defensible, but it is a decision, and it belongs in the documentation rather than in an assumption the reader has to reconstruct from behaviour. An unstated decision is one a reader will make differently.",
      ],
      items: [
        "No perimeter, because callers have arrived",
        "Proof of identity replaces filtering",
        "The strength of proof is a decision",
        "Trusting the machine is a stated choice",
      ],
    },
    {
      heading: "An error taxonomy rather than a single failure",
      body: "A usable interface separates the kinds of failure it can produce, because a caller can only act on a failure it can classify.",
      paragraphs: [
        "At minimum a surface has to distinguish a request it did not understand, a request it understood and refused, and a request it attempted and could not complete. Those three call for different responses from a caller: correct the request, stop trying, or retry later.",
        "Within the third kind there is a further split between failures that are permanent for that input and failures that may pass. A caller that cannot tell them apart will either retry forever or give up on something that would have succeeded on the next attempt.",
        "A taxonomy is only useful if it is closed. A surface that can return an uncategorised failure has, in effect, no taxonomy, because the caller must handle the unclassified case as though it could be any of the others and so cannot plan at all.",
      ],
      items: [
        "Unintelligible, refused, and attempted-but-failed",
        "Each kind calls for a different response",
        "Permanent and transient failures differ",
        "An open-ended failure type defeats the taxonomy",
      ],
    },
    {
      heading: "Idempotency and the safety of retry",
      body: "A caller retries when it is unsure whether a request took effect, so the surface has to say which requests are safe to repeat.",
      paragraphs: [
        "A request that reads is naturally safe to repeat. A request that writes is not, because a second execution may apply a change twice. The gap between the two is where automation breaks, since a network or process failure can leave a caller unable to tell whether its write happened.",
        "There are ways to close the gap. A request may carry a token that the surface remembers, so that a repeat is recognised and not applied again. Or the request may be written so that applying it twice produces the same state as applying it once, which removes the question entirely.",
        "Either approach has to be stated for a caller to use it, and the reference would state which requests are repeatable and what a caller must supply to make a repeat safe. An unstated answer leaves every caller to invent its own, and they will invent different ones.",
      ],
      items: [
        "Reads repeat safely; writes may not",
        "A failure can hide whether a write happened",
        "A repeat token or an idempotent operation",
        "The caller must know which requests repeat",
      ],
    },
    {
      heading: "Versioning and deprecation at a local surface",
      body: "A local surface changes like any other, and a caller needs a way to know which version it is speaking to and how long a name will survive.",
      paragraphs: [
        "A version is not only a number. It is an answer to the question of what the caller may rely on, and it is only useful if the answer changes when the thing it describes changes. A version that stays the same across incompatible shapes has told the caller nothing at all.",
        "Deprecation is the second half. A name is deprecated when a replacement exists and a removal is planned, and the caller needs both facts to plan its own change. A deprecation with no replacement is a removal notice wearing a gentler word. The caller needs to know which it is dealing with.",
        "The reference would state how a caller learns the version, what a version change means and how long a deprecated name is kept. Those three facts together are what let a caller automate without fear of a silent break in the middle of a long run.",
      ],
      items: [
        "A version answers what may be relied on",
        "It must change when shapes change",
        "Deprecation needs a replacement and a date",
        "The caller must be able to ask the version",
      ],
    },
    {
      heading: "Concurrency, limits and refusal",
      body: "A local surface still has finite capacity, and a caller that does not know the limits will find them by failing.",
      paragraphs: [
        "The limits may be on how many requests run at once, how large a request or result may be, or how long a request may take. Each limit exists because the underlying work is finite, and each is a fact a caller has to design around rather than one it can wish away.",
        "Refusal is the honest response to a limit. A surface that accepts more work than it can do and then degrades will appear to succeed and behave unpredictably, while one that refuses tells the caller plainly that the limit was reached and the work was not started.",
        "The reference would state the limits and the refusal that marks them, along with what a caller should do on receiving it. A limit that is only discoverable by experiment is a limit that every caller will discover at the worst possible moment. Stating it is cheaper than each caller finding it.",
      ],
      items: [
        "Concurrency, size and duration limits",
        "Limits exist because work is finite",
        "Refusal is more honest than degradation",
        "The caller needs a stated response to refusal",
      ],
    },
    {
      heading: "Long-running work and its result",
      body: "Some engineering work takes long enough that a caller cannot wait for it, and the surface has to say how such work is started and collected.",
      paragraphs: [
        "A request that returns only when the work is done ties up the caller for the duration and offers no way to make progress elsewhere. A surface that instead accepts the work and returns a way to refer to it lets the caller continue and collect the result when it is ready.",
        "That indirection raises its own questions. How does the caller learn the work is finished, how long is the result kept, and what happens if the caller never collects it. Each is a decision the reference would state rather than leave to inference from timing.",
        "Cancellation belongs here too, because work that can be started should be able to be stopped, and a caller that abandons a long operation needs to know whether it stopped or is still running and consuming resources on its behalf. A caller that cannot stop work cannot budget for it.",
      ],
      items: [
        "Some work cannot be waited for",
        "A reference to the work replaces a blocking call",
        "Completion, retention and abandonment need answers",
        "Cancellation must be defined",
      ],
    },
    {
      heading: "Naming a shape without publishing it",
      body: "It is possible to describe the shape a request must take without fixing any particular field, and the distinction is worth keeping.",
      paragraphs: [
        "A shape can be described by what it has to carry: an operation, its inputs, the identity of the caller and a way to correlate the request with its result. That description is stable even when the concrete names of the fields are not yet chosen or fixed.",
        "Fixing a field name in documentation is a promise that the name will remain, and no such promise can be made before a version is frozen. Describing the shape at the level of what it carries makes the design reviewable without making a promise that cannot be kept.",
        "The reference would eventually fix the names, because a caller needs them to write code. Until then, the design questions can be discussed and answered in terms that do not pretend to be final and do not mislead a reader into building against them. That is the difference between a design note and a contract.",
      ],
      items: [
        "A shape carries operation, inputs, identity, correlation",
        "Field names are promises about stability",
        "Design can be reviewed without fixed names",
        "Names are fixed when a version is frozen",
      ],
    },
    {
      heading: "What a local API reference would have to state",
      body: "A published reference would have to state a specific set of things before a program could be built against it, and none of them can be published yet.",
      paragraphs: [
        "It would name the version and the release it belongs to. It would describe how a caller authenticates and what that authentication proves, and it would state what each caller is authorised to do rather than assuming that locality confers permission on everything running nearby. Authorisation is a statement about a caller, not about a machine.",
        "It would give the error taxonomy and mark which failures are safe to retry, and it would state which requests are repeatable and what a caller must supply to make a repeat safe. It would give the limits and the refusal that marks them. A caller that cannot tell the difference will treat a limit as a fault.",
        "The list is a standard rather than a plan. It says what would have to be true of a reference for a program to depend on it, and it makes no claim about when such a reference will exist or how much of it will be filled in. A standard can be met or missed; a plan can only be late.",
      ],
      items: [
        "The version and its release",
        "Authentication and what it proves",
        "Authorisation per caller",
        "The error taxonomy and retry safety",
        "Limits, refusal and repeatability",
      ],
    },
    {
      heading: "Reading a local surface critically",
      body: "A developer can assess a local surface by asking a fixed set of questions, whether or not the reference answers them.",
      paragraphs: [
        "Ask what a failure looks like and whether a caller can tell a refusal from a transient problem. Ask whether repeating a request is safe and what the caller has to supply to make it so. Ask how the caller proves who it is and what that proof actually establishes about the caller.",
        "Ask how the caller learns the version it is speaking to, and what happens to the caller's automation when that version moves. Ask what the limits are, what the surface does when they are reached, and whether the answer is a refusal or a degradation.",
        "These questions are useful against any local surface, because they are questions about contracts rather than about a particular product. They turn a reference from something a reader trusts into something a reader checks, which is the only posture that survives a version change. A reader who checks can be surprised only by the truth.",
      ],
      items: [
        "Can a refusal be told from a transient failure?",
        "Is repetition safe, and under what condition?",
        "What does the caller's proof establish?",
        "How does the caller learn the version?",
        "What happens at the limits?",
      ],
    },
    {
      heading: "Where the local surface leads next",
      body: "The routes below connect the local surface to the process that hosts it and to the evidence position that governs how it is described.",
      paragraphs: [
        "The background service article takes up the lifetime questions a local API depends on: who hosts the work, how it is discovered and what survives a restart. The protocol article describes a different caller reaching the same kinds of operation from outside the project. Both callers meet the same shapes and the same failures.",
        "The family overview places the local surface among the ones it belongs to, and the evidence pages state the standard a claim has to meet before it can be made on this site. Both are worth reading before the surface itself is depended on. A surface read in isolation is a surface with no stated limits.",
        "Read together, they show that authentication, failure and version are questions no surface escapes, only answers differently according to who the caller is and how long the call may last. That is why the four articles in this family are written as a set rather than as four independent pages.",
      ],
      items: [
        "The host process owns the lifetime",
        "The protocol caller is a different reader",
        "The evidence pages set the bar",
      ],
      links: [
        ["Background service", "/docs/developers/daemon/"],
        ["Model Context Protocol", "/docs/developers/mcp/"],
        ["Developer documentation", "/docs/developers/"],
        ["Claim status", "/docs/evidence/claim-status/"],
      ],
    },
  ],

  "/docs/developers/ipc/": [
    {
      heading: "What inter-process communication is here",
      body: "Inter-process communication is how two running parts of the project exchange work when neither is a library call inside the other.",
      paragraphs: [
        "The two parts may be a user interface and a kernel, or a client and a service, but the shape of the problem is the same. Each is a process with its own memory and its own lifetime, and they can only affect each other by sending messages between them.",
        "Because they are separate, neither can reach into the other's state. Everything that crosses between them must be expressed as a message, and everything not expressed in a message stays where it was. That constraint is the whole subject of this article and the reason the boundary is worth describing.",
        "The constraint is also what makes the boundary worth having. A boundary that forces state to be expressed as messages is a boundary that can be described, tested and reasoned about, because the only things that cross it are the things that were deliberately written down. Nothing crosses by accident.",
      ],
      items: [
        "Two processes with separate memory and lifetime",
        "Only messages cross between them",
        "Unsent state stays where it was",
        "The constraint is what makes it reviewable",
      ],
    },
    {
      heading: "Why a boundary between interface and kernel",
      body: "Keeping the interface and the kernel in separate processes is a choice with costs, and the costs are worth naming before the benefits.",
      paragraphs: [
        "The obvious cost is that everything crossing the boundary has to be serialised and sent, which is slower than a call within one process. The other cost is complexity: two lifetimes have to be managed, and the failure modes multiply because either side can stop at any moment.",
        "The benefit is containment. A crash in the interface does not take the kernel with it, and a fault in the kernel does not silently corrupt the interface's memory. Each side can fail in its own way without the other losing what it held. That separation is the reason the boundary is kept.",
        "The second benefit is testability. A boundary that is expressed as messages can be exercised by sending messages, which means each side can be tested against the other without the other being present, and without waiting for a rare condition to occur naturally. A rare failure that can be produced on demand is a failure that can be fixed.",
      ],
      items: [
        "Serialisation and complexity are the costs",
        "Containment is the main benefit",
        "Each side can fail independently",
        "A message boundary is testable in isolation",
      ],
    },
    {
      heading: "What a message has to carry",
      body: "A message between two processes has to carry enough for the receiver to act on it without asking a further question.",
      paragraphs: [
        "At a minimum it carries what is being asked and the inputs to it, an identity for the message so that a reply can be matched to it, and the version of the protocol both sides are speaking. A message missing any of these leaves the receiver to guess at something it cannot check.",
        "The identity matters more than it appears. Without it, two requests in flight at once produce two replies that cannot be told apart, and the caller may apply the wrong result to the wrong request. The error is silent and depends on timing rather than on anything visible.",
        "The version matters for the same reason at a longer timescale. Two processes that were built together agree on shapes, but two processes that were updated separately may not, and the message is where that disagreement is either detected or quietly carried forward. A field that is never checked cannot warn anyone.",
      ],
      items: [
        "What is asked, and its inputs",
        "An identity to match replies to requests",
        "The protocol version both sides speak",
        "A missing field becomes a guess",
      ],
    },
    {
      heading: "Ordering and causality",
      body: "Messages arrive in an order, and whether that order is meaningful is a property the protocol has to define.",
      paragraphs: [
        "Two messages sent in sequence may arrive out of order if they travel by different routes, and a receiver that assumes arrival order will act on a state it has not yet been told about. The assumption is easy to make and hard to detect, because it usually holds.",
        "A protocol may choose to guarantee order, which costs it the ability to use some transports, or it may not, which places the burden on the receiver to detect and correct. Either choice is workable, but only one of them can be true, and the reference has to say which.",
        "Causality is the weaker and more useful idea. Even when order is not guaranteed, a message can name the message it responds to, and that relationship survives any reordering. Causality is often enough where strict order is not, and it is cheaper to provide. It also travels over more kinds of channel.",
      ],
      items: [
        "Arrival order is not delivery order",
        "An order assumption usually holds and sometimes fails",
        "Guaranteeing order costs transport freedom",
        "Causality survives reordering",
      ],
    },
    {
      heading: "Cancellation and abandonment",
      body: "A caller that no longer wants the result of a request has to be able to say so, and the protocol has to define what saying so does.",
      paragraphs: [
        "Cancellation is a request in its own right, and it can itself fail. The receiver may have already finished the work, may be unable to stop it safely, or may not have received the cancellation at all. A caller that assumes cancellation succeeded will be surprised by a result that arrives anyway.",
        "The useful distinction is between asking a request to stop and knowing that it stopped. The first is a message; the second requires an acknowledgement, and a protocol that offers only the first has offered a request rather than a guarantee about what will happen.",
        "Abandonment is the case where the caller stops waiting without cancelling. The receiver is then still doing work whose result nobody wants, and the protocol should define whether that work continues and for how long, because the resources it consumes belong to someone. Work nobody wants is still work.",
      ],
      items: [
        "Cancellation can itself fail",
        "Asking to stop differs from knowing it stopped",
        "An acknowledgement makes it a guarantee",
        "Abandonment leaves work running",
      ],
    },
    {
      heading: "Partial failure and the death of one side",
      body: "When one side of a message boundary stops, the other has to be able to distinguish that from a slow reply.",
      paragraphs: [
        "A process that dies mid-operation leaves work half done and a caller waiting. If the boundary cannot report the death, the caller waits until a timeout and then cannot tell whether the request failed or the whole peer is gone from the machine entirely. The two possibilities call for completely different responses.",
        "Distinguishing the two matters because the responses differ. A failed request may be retried against the same peer; a dead peer has to be replaced before anything else can happen, and any state it held has to be accounted for before the caller can trust what it sees.",
        "The protocol can help by making the connection's state observable, so that the loss of a peer is reported as its own event rather than as a silence. A boundary that reports death plainly has removed one of the hardest cases in distributed work. A silence can mean anything.",
      ],
      items: [
        "A dead peer looks like a slow reply",
        "A failed request differs from a lost peer",
        "A dead peer's state must be accounted for",
        "Peer loss should be its own event",
      ],
    },
    {
      heading: "Error propagation across the boundary",
      body: "An error that occurs on one side has to cross to the other in a form the other can act on.",
      paragraphs: [
        "A raw error from one side may be meaningless on the other, because it refers to structures and states the other side does not share. Passing it through unchanged produces a message the receiver can only log and cannot act on in any useful way.",
        "What crosses well is a classified error: a category, a human-readable description and whatever context the receiver needs to decide what to do. The classification is the part the receiver uses to decide; the description is the part a person uses to understand. Both are needed, but for different readers.",
        "The protocol also has to say what happens to the error's context. A stack trace from one process is of little use in another, while a request identity that lets the receiver look up its own record of the request is often enough to reconstruct what happened.",
      ],
      items: [
        "A raw error may mean nothing far away",
        "Classify, describe, and attach context",
        "The category is what the receiver acts on",
        "Request identity beats a foreign trace",
      ],
    },
    {
      heading: "Backpressure and flow control",
      body: "Two processes that exchange messages at different rates need a way to slow the faster one down, or the boundary becomes the failure.",
      paragraphs: [
        "If a producer sends faster than a consumer can receive, the messages have to go somewhere, and that somewhere is finite. When it fills, either messages are dropped or the process holding them runs out of room, and both are failures that appear to be something else.",
        "Flow control is the set of rules that prevent this. It may be as simple as refusing further messages until the queue drains, or as involved as the receiver telling the sender how much it can take at any moment. The simple form is often enough, but it must still be a rule rather than a hope.",
        "Either way, the rule has to be visible to both sides. A sender that does not know it is being throttled will treat the refusal as an error, and a receiver that cannot signal pressure has only the option of dropping work it could otherwise have processed later.",
      ],
      items: [
        "Queues are finite",
        "Overflow becomes drop or exhaustion",
        "Refusal is a form of flow control",
        "Both sides must understand the rule",
      ],
    },
    {
      heading: "What a boundary makes testable",
      body: "The main argument for a message boundary is not performance but the fact that everything crossing it can be tested without the other side.",
      paragraphs: [
        "A message boundary defines an interface that both sides are written against, and an interface can be exercised with recorded messages. The kernel can be tested with messages that no interface ever sent, and the interface with replies that no kernel ever produced. Neither side needs the other to be running.",
        "This makes the failure cases reachable. A process that dies mid-operation, a message that arrives twice, a reply that is slow: each is a message or an absence of one, and each can be produced deliberately rather than waited for over weeks. A case that can be produced is a case that can be fixed.",
        "The boundary therefore converts a class of timing-dependent bugs into a set of cases that can be written down and repeated. That is a stronger reason to keep the boundary than any performance argument, and it is the reason the design keeps the two sides apart.",
      ],
      items: [
        "Both sides are written against one interface",
        "Recorded messages exercise either side alone",
        "Failure cases become reachable",
        "Timing bugs become written cases",
      ],
    },
    {
      heading: "Version skew between the two sides",
      body: "The two sides of a boundary are not always built or updated together, so the protocol has to define what happens when they disagree about its version.",
      paragraphs: [
        "If both sides are shipped as one artefact, they always match, and version negotiation is unnecessary. If either side can be updated alone, a new side may meet an old one, and the protocol has to decide whether to refuse, to negotiate a common version, or to proceed and hope.",
        "Refusing is the safest and the least convenient. Negotiation is the most flexible and requires both sides to understand more than one version. Proceeding without a check is the easiest and produces the failures that are hardest to diagnose, because nothing reports the mismatch. The cheapest option hides its cost.",
        "Whichever the design chooses, the choice has to be in the message exchange rather than in an assumption. A boundary that never checks will one day carry a message that neither side can parse, and the cause will be several steps away from the symptom.",
      ],
      items: [
        "Sides may not be updated together",
        "Refuse, negotiate, or proceed unchecked",
        "Unchecked agreement eventually fails",
        "The choice belongs in the exchange",
      ],
    },
    {
      heading: "The cost of a chatty boundary",
      body: "A boundary that needs many round trips to accomplish one logical task multiplies both its latency and its chances of failing.",
      paragraphs: [
        "Every message across a boundary is a chance for the peer to have stopped, for the reply to be delayed, or for the two sides to disagree about what was said. A task that needs many messages therefore carries more exposure than one that needs few, before any of the work itself is considered.",
        "This is an argument for designing what crosses the boundary around the logical operations a caller performs, rather than around the small pieces a kernel happens to expose internally. A boundary that mirrors the internals is a boundary that leaks the implementation to every client, whether or not that was intended.",
        "The counter-pressure is that a coarse boundary sends more than any one caller needs and makes cancellation harder, because a long operation is harder to stop than a short one. The design sits between the two, and the reference would state where it has chosen to sit.",
      ],
      items: [
        "Each message is an exposure",
        "Design around logical operations, not internals",
        "A coarse boundary is harder to cancel",
        "The design chooses where to sit",
      ],
    },
    {
      heading: "What an IPC reference would have to state",
      body: "A published reference would have to state a specific set of things before either side could be written against it, and none of them can be published yet.",
      paragraphs: [
        "It would state what a message carries, including identity and protocol version, and it would state whether order is guaranteed or causality is the only relationship. It would describe cancellation and what an acknowledgement of it means in terms of what the receiver promises. Each of these is a sentence a client will look for first.",
        "It would describe what happens when one side dies, how an error from one side is classified for the other, and how the two sides behave when their versions differ. It would state the flow-control rule and the refusal that marks it. Each of these is a case a client will meet.",
        "The list is a standard rather than a plan. It says what would have to be true of a reference for the boundary to be built against, and it makes no claim about when such a reference will exist or which questions it will settle first.",
      ],
      items: [
        "What a message carries",
        "Order guaranteed, or causality only",
        "Cancellation and its acknowledgement",
        "Behaviour when one side dies",
        "Version skew and flow control",
      ],
    },
    {
      heading: "Where the boundary leads next",
      body: "The routes below connect the process boundary to the two sides it separates and to the evidence position that governs its description.",
      paragraphs: [
        "The background service article describes the process that hosts the work and the lifetime questions that go with it. The local API article describes the surface a program sees, which is built on messages of the kind described here. Reading them in either order is reasonable, because the boundary and the surfaces on it are described separately.",
        "The family overview places the boundary among the surfaces it belongs to, and the evidence pages state the standard a claim has to meet before it can be made on this site. Neither is optional, because a boundary described without them is one whose limits are left implicit.",
        "Read together, they show the same questions at different layers: identity, failure, order and version appear on every surface, expressed in the terms that surface allows and constrained by the lifetime it has. The boundary is simply the layer where those questions are most visible.",
      ],
      items: [
        "Identity, failure, order and version recur",
        "The boundary makes them visible",
        "The evidence pages set the bar",
      ],
      links: [
        ["Background service", "/docs/developers/daemon/"],
        ["Local API", "/docs/developers/local-api/"],
        ["Developer documentation", "/docs/developers/"],
        ["Test methods", "/docs/evidence/test-methods/"],
      ],
    },
  ],

  "/docs/developers/file-formats/": [
    {
      heading: "What a file format is at a boundary",
      body: "A file format is the shape of what crosses between two programs when one has stopped and the other has not yet started.",
      paragraphs: [
        "Unlike a call or a message, a file outlives the process that produced it. It can be read years later, by a program that was never present when it was written, which is why a format is a durable commitment in a way that an interface need not be.",
        "What a format has to preserve is not the same as what a program holds in memory. A format carries what it was designed to carry, and everything else is either reconstructed or lost, so the question of what a format can represent is the question of what its designer chose to keep.",
        "Reading a format and writing it are two different relationships to the same specification, and the rest of this article treats them as distinct rather than as one capability that a format either has or lacks. Treating them as one hides the direction where the failure lives.",
      ],
      items: [
        "A file outlives the process",
        "A program not yet written may read it",
        "A format carries only what it was designed for",
        "Reading and writing are different relationships",
      ],
    },
    {
      heading: "A format name is not a capability claim",
      body: "Saying that a format is supported without saying what is preserved makes a claim that cannot be checked.",
      paragraphs: [
        "Every format has a core that most implementations agree on and an edge where they diverge. Naming the format says nothing about which side of that line an implementation sits on, so the name alone cannot tell a reader what will survive a translation. The name is a category, not an assurance.",
        "The same is true of the direction. A program that reads a format well may write it poorly, and a reader told only that the format is supported has been told nothing about either direction or about where the boundary of understanding lies. The two directions are separate claims.",
        "A claim becomes checkable when it names the format, the version, the direction and the kind of content that is preserved. Without those four, the claim is a label rather than a statement, and a label cannot be shown false or corrected when it misleads.",
      ],
      items: [
        "Every format has a core and an edge",
        "The name says nothing about the edge",
        "Direction is part of the claim",
        "A checkable claim names version and preserved content",
      ],
    },
    {
      heading: "Lossy containers and what gets dropped",
      body: "Many formats cannot represent everything a model contains, so a translation through them silently discards whatever falls outside.",
      paragraphs: [
        "A container may have no way to express a parametric history, a constraint, a material assignment or a tolerance, and a model that has those will lose them when written to it. The loss is not an error the format reports; it is an absence the format cannot express.",
        "The danger is that the loss is invisible on inspection. The file opens, the shape is present and correct, and the history that produced it is simply gone. A reader who later needs that history finds it was never written down in the first place.",
        "Describing a format therefore has to include describing what it cannot hold. A statement of what a format preserves is incomplete without the corresponding statement of what it drops, because the second is what a reader discovers too late. A dropped property is not an error until it is needed.",
      ],
      items: [
        "A format represents only what it can express",
        "What it cannot express is silently dropped",
        "The shape may survive while history does not",
        "Loss is invisible on inspection",
      ],
    },
    {
      heading: "Round-trip fidelity",
      body: "Writing a model and reading it back is a test of a format's expressiveness, and it rarely returns exactly what went in.",
      paragraphs: [
        "A round trip may preserve the geometry and lose the construction, or preserve both and change the internal ordering so that a later comparison sees a difference where a person sees none. Fidelity is a question of what is compared, not a single yes or no.",
        "The useful way to state fidelity is by category. Which properties survive a round trip unchanged, which survive with an equivalent but not identical representation, and which do not survive at all. That three-part statement is more useful than an assurance that a round trip works.",
        "The reference would state fidelity per category and per direction, because a round trip that is faithful one way may not be the other. A one-way assurance is not a fidelity guarantee, and a reader who treats it as one will eventually be wrong. The failure will appear as a lost property, not as a message.",
      ],
      items: [
        "A round trip tests expressiveness",
        "Fidelity depends on what is compared",
        "State it by category, not as a single answer",
        "Fidelity may differ by direction",
      ],
    },
    {
      heading: "Reading and writing as different problems",
      body: "Reading a format and writing it faithfully fail in different ways, and a single word for both hides the difference.",
      paragraphs: [
        "Reading is bounded by what the format allows and what the reader recognises. Its failures are a refusal to open, a partial understanding, or a silent misreading of something unfamiliar. The last is the dangerous one, because it produces a result rather than an error. An error can be handled; a wrong result cannot.",
        "Writing is bounded by what the writer can express and what the target format permits. Its failures are a refusal to write, an omission of something the format cannot hold, or a representation that is valid but not equivalent to what the writer held in memory.",
        "A reference that says a format is supported without saying which direction has answered the easier question and left the harder one. The two directions deserve separate statements because they have separate failure modes and separate consequences for a reader. A reader told only half will assume the other half.",
      ],
      items: [
        "Reading is bounded by recognition",
        "Writing is bounded by expressiveness",
        "A silent misreading produces a result, not an error",
        "Each direction has its own failure modes",
      ],
    },
    {
      heading: "Units, frames and tolerance at the boundary",
      body: "A file carries numbers without carrying their meaning unless the format has somewhere to put it, and units, frames and tolerance are the meanings most often lost.",
      paragraphs: [
        "A format that stores a coordinate without storing the unit it is expressed in leaves the reader to assume one. Two programs that assume differently produce the same file and different parts, and nothing in the file reveals which of them is right. The file is valid under both assumptions and correct under only one.",
        "A coordinate frame is the same problem at a larger scale. A shape can be correct in its own frame and misplaced in another, so the frame has to travel with the geometry or the reader has to be told which frame the file assumes and must honour.",
        "Tolerance is subtler still. A model may hold a tolerance as a property of its construction, and a format that has no place for it will produce a file that is geometrically identical and no longer carries the requirement that the tolerance expressed. The shape survives; the requirement does not.",
      ],
      items: [
        "A number without a unit is ambiguous",
        "A frame must travel with the geometry",
        "A lost tolerance loses a requirement",
        "The file may look identical and mean something else",
      ],
    },
    {
      heading: "Reference geometry and parametric history",
      body: "A model may be stored as the shape it is or as the steps that produced it, and the choice changes what a reader can do.",
      paragraphs: [
        "A file that stores only the final geometry is portable and inert: it can be measured and manufactured, but it cannot be edited by changing a dimension, because the dimensions are no longer present. It records a result rather than a design. A result can be used, but not rethought.",
        "A file that stores the construction keeps the design but binds the reader to the conventions of the system that wrote it. The construction may be meaningless in a system that orders operations differently, or that models the same feature another way. Portability and editability pull in opposite directions.",
        "Formats differ in which of these they carry, and some carry both. A reference would state which representation a format holds, because that determines what a reader can do with the file rather than merely what the reader can see in it. The difference is between a picture and a plan.",
      ],
      items: [
        "Result geometry is portable and inert",
        "Parametric history is editable and system-bound",
        "Conventions may not translate",
        "A format may carry one or both",
      ],
    },
    {
      heading: "Version drift and vendor variants",
      body: "A format name hides the versions and vendor variants beneath it, and those are where translations fail.",
      paragraphs: [
        "A format defined by a standard body and a format implemented by one vendor under the same name are different things, and a file may be valid under one and not the other. The name does not distinguish them, and neither does a reader's familiarity.",
        "Version drift is the same problem over time. A format may gain features in a later revision that an earlier reader does not recognise, and a file written to the later revision will meet a reader that understands only the earlier one and cannot say so.",
        "A reference would state the revisions and variants it handles, because a reader who is told only the format name cannot tell whether their file is one the program will understand. The version is part of the claim, not a detail beneath it. A name without a revision is an invitation to guess.",
      ],
      items: [
        "A name hides versions and variants",
        "Vendor and standard versions differ",
        "Later revisions may not be readable by earlier ones",
        "The revision is part of the claim",
      ],
    },
    {
      heading: "What a format reference would have to state",
      body: "A published reference would have to state a specific set of things before a reader could trust a translation, and none of them can be published yet.",
      paragraphs: [
        "It would name each format, its revision and its variants, and would state which direction is handled for each. It would describe what is preserved, what is preserved equivalently and what is dropped, by category rather than as a single assurance that the format works.",
        "It would state how units, coordinate frames and tolerance are carried, and what the reader must assume when they are not carried at all. It would describe what happens when a file is only partly understood, and whether that produces a refusal or a result.",
        "The list is a standard rather than a plan. It says what would have to be true of a reference for a translation to be relied on, and it makes no claim about when such a reference will exist or how many of these sentences it will fill.",
      ],
      items: [
        "Format, revision and variant",
        "Direction handled, per format",
        "Preserved, equivalent and dropped, by category",
        "How units, frames and tolerance travel",
        "Behaviour on a partial understanding",
      ],
    },
    {
      heading: "Validating a translation before trusting it",
      body: "A translation can be checked by asking what should survive it and then looking for exactly that, rather than by opening the result and finding it plausible.",
      paragraphs: [
        "The check starts before the translation, with a list of the properties that matter for the task: the dimensions that drive the design, the tolerances it depends on, the units it assumes. The list is short and specific, and it is what the check is measured against.",
        "After the translation, each property is looked for in the result rather than assumed present. A shape that opens is not a shape that survived, and a result that looks correct at a glance may be missing exactly the property the task depends on. The eye is a poor detector of absence.",
        "The method is the same one this site applies to claims: name what should be true and then check it, rather than accepting a plausible result. A translation that has not been checked is an assumption wearing the appearance of a fact. The appearance is convincing precisely because nothing has tested it.",
      ],
      items: [
        "List the properties that matter first",
        "Look for each one in the result",
        "A shape that opens may not have survived",
        "Check, rather than accept a plausible result",
      ],
    },
    {
      heading: "Formats in an automated pipeline",
      body: "When a translation sits inside an automated pipeline, a silent loss becomes a defect that propagates rather than one a person notices.",
      paragraphs: [
        "A person translating a file once will notice a missing feature, because they will look at the result. A pipeline translating many files will not, because nothing in the pipeline is watching for what was lost, and the loss travels downstream into whatever the next step does.",
        "This makes the failure mode of a format a property of the pipeline rather than of a single translation. A step that drops a tolerance has produced an input to the next step that no longer carries the requirement, and the next step cannot know this from the file.",
        "The reference would describe how a translation reports what it dropped, because a pipeline can only act on a loss it is told about. A silent loss is one no automation can compensate for, and it is the failure a reader is least equipped to find. The report is the only warning the pipeline will get.",
      ],
      items: [
        "A pipeline does not look at the result",
        "A silent loss propagates downstream",
        "The next step cannot know what is missing",
        "Reporting the loss is what makes it handleable",
      ],
    },
    {
      heading: "Choosing a format for the task",
      body: "The right format is the one that preserves what the next reader needs, and that depends on what the next reader will do.",
      paragraphs: [
        "A file that will be manufactured needs the final geometry and the tolerances that govern it. A file that will be edited needs the construction that produced the shape. A file that will be archived needs both, along with whatever is required to interpret them later. One format rarely serves all three well.",
        "This makes the choice a question about the next step rather than about the current one. A pipeline that ends in a machine tool has different needs from one that ends in a reviewer's hands, and choosing for the wrong end produces a file that is valid and unsuitable at the same time.",
        "The reference would describe what each format preserves, because that is what lets a reader match the format to the task in front of them. A description that lists formats without saying what each one keeps has left the reader to choose by name alone, which is exactly the choice this article warns against.",
      ],
      items: [
        "The next reader decides the format",
        "Manufacturing needs geometry and tolerance",
        "Editing needs construction",
        "Archiving needs both and a way to interpret them",
      ],
    },
    {
      heading: "Where the formats lead next",
      body: "The routes below connect file formats to the exchange they feed and to the evidence position that governs how a translation is described.",
      paragraphs: [
        "The import and export article describes the engineering question of moving a model between systems, which the format questions here sit underneath. The process boundary article describes how two parts of the project exchange work while both are running, which is the counterpart to what survives when they stop.",
        "The family overview places formats among the surfaces it belongs to, and the evidence pages state the standard a claim about a translation would have to meet before it could be made. Both are worth reading before a translation is trusted. A format read in isolation is a format with no stated limits.",
        "Read together, they show that a boundary is a boundary whether it is crossed by a message or by a file, and that what crosses has to be stated either way rather than assumed to have arrived intact. A file that arrives is not a file that arrived whole.",
      ],
      items: [
        "A boundary is a boundary either way",
        "What crosses must be stated",
        "The evidence pages set the bar",
      ],
      links: [
        ["Import and export", "/docs/engineering/import-export/"],
        ["Inter-process communication", "/docs/developers/ipc/"],
        ["Developer documentation", "/docs/developers/"],
        ["Known limitations", "/docs/evidence/known-limitations/"],
      ],
    },
  ],
};

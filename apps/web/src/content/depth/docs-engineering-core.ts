/**
 * Depth sections for the core engineering articles: workspaces, sketching,
 * assemblies, materials and drawings.
 *
 * These render after each article's `concepts` and before its `Before you rely
 * on this` list, so nothing here restates either. Every article carries the
 * CONCEPT status, which means it may describe the domain and what a published
 * guide would have to contain, but may not assert that the software performs an
 * operation. See `docs-taxonomy.ts` for the status vocabulary.
 */
import type { PageSection } from "../types";

export const engineeringCoreDocs: Record<string, PageSection[]> = {
  "/docs/engineering/workspaces/": [
    {
      heading: "Three scopes that are often called the same thing",
      body: "A file, a project, a workspace and a session are four different scopes, and a guide that treats them as synonyms cannot say what a backup captures.",
      paragraphs: [
        "The confusion is understandable, because the four scopes often coincide. A person opens one document, works in it and closes it, and the distinctions never surface. They surface the first time two of the scopes come apart, when a project spans many files or a session outlives the file it began in.",
        "Keeping the scopes separate is what makes any statement about storage checkable. The project was saved and the session was restored describe different events, and a reader who cannot tell them apart cannot tell whether their work survived an interruption, a crash or a closed lid.",
        "This article uses the terms in a narrow sense throughout. A file is a file on disk. A project is the collection of files that belongs to one piece of work. A workspace is the directory that holds a project and its surroundings. A session is one period of interaction.",
      ],
      items: [
        "Four scopes that often coincide",
        "The distinctions surface when scopes diverge",
        "Different events need different names",
      ],
    },
    {
      heading: "Why the session is the weakest of the four",
      body: "A session is the least durable scope, so a guide that lets session state stand in for work has already lost the reader's work.",
      paragraphs: [
        "Session state holds the things that are convenient to remember: which view was open, which item was selected, how far a list had been scrolled. None of that is a design decision, and none of it is worth recovering if recovering it costs the project file itself.",
        "The trouble begins when session state is mistaken for project state. A parameter edited in a panel and never written to the project exists only in the session, so an interruption discards it silently. The user has made a decision and the record has not kept it.",
        "A published guide would have to state that boundary explicitly. It would name which changes are held in a session until they are written, which are written immediately, and how a reader can tell the two apart before closing anything they care about.",
      ],
      items: [
        "Session state is convenience, not intent",
        "Uncommitted edits live only in the session",
        "A guide must name the write boundary",
      ],
    },
    {
      heading: "A workspace as a directory the user controls",
      body: "A workspace is intended to be a directory the user controls, which changes both what a backup captures and who is answerable for it.",
      paragraphs: [
        "The intent behind a user-controlled directory is not privacy for its own sake. It is that the storage question should be answerable by looking at the filesystem. A person who can point at the folder can reason about it; a person who cannot has to ask the software instead.",
        "It also changes the failure modes. When storage is a directory, the problems are the familiar ones: the disk is full, the path is wrong, the folder is read-only, the drive is disconnected. Those are conditions a user can diagnose without raising a support ticket.",
        "The direction states this as an intent rather than a delivered property. Whether a workspace is in fact a plain directory, and which parts of it a user may safely touch, are questions a released guide would answer and this page cannot, because answering them early would be a promise rather than a description.",
      ],
      items: [
        "Storage answerable from the filesystem",
        "Familiar failure modes: full, missing, read-only",
        "An intent, not a delivered property",
      ],
    },
    {
      heading: "What a project owns and what belongs to the workspace",
      body: "A project owns the files that constitute the work; the workspace owns everything around them, and the split decides what travels together.",
      paragraphs: [
        "The split sounds academic until something has to move. If a project is the work and a workspace is the container, then copying the project carries the design, while copying the workspace carries the design plus its surroundings: caches, logs, settings and references to files kept elsewhere.",
        "A guide would have to say which is which, because the two travel differently. A project is portable in principle. A workspace is portable only if nothing inside it points at an absolute path on the machine it came from, or at a resource that no longer exists.",
        "Naming the split is also what lets a reader judge a backup. A backup that captures the project but not the workspace may restore the work and lose its context. A backup that captures the workspace but not its external references may restore a shell around missing parts.",
      ],
      items: [
        "Project: the files that are the work",
        "Workspace: the work plus its surroundings",
        "The two travel differently",
        "Absolute paths break portability",
      ],
    },
    {
      heading: "Caches, logs and generated files",
      body: "Some things in a workspace are regenerable, and separating them from the work is what keeps a backup honest and a directory small.",
      paragraphs: [
        "A workspace accumulates files nobody asked for: caches, indexes, logs, previews and temporary exports. They are consequences of work rather than the work itself, and a reader who cannot tell them apart will either back up far too much or delete something important.",
        "The distinction is functional rather than cosmetic. A regenerable file can be removed and rebuilt from the work; a source file cannot. A guide would have to state which is which, because guessing wrong is costly in two different directions at once.",
        "It also affects diagnosis. When a problem is reported, one of the first questions is whether stale generated state is involved, and a reader who knows what is regenerable can answer that question without help simply by clearing the derived files and repeating the step.",
      ],
      items: [
        "Caches, indexes, logs and previews",
        "Regenerable versus source",
        "Guessing wrong is costly either way",
        "Stale state complicates diagnosis",
      ],
    },
    {
      heading: "Which operations leave the machine",
      body: "A workspace that is local by default still has to state which operations reach the network, because the exception is what a reader needs.",
      paragraphs: [
        "Local by default is a statement about the ordinary case rather than about every case. A reader told that work happens on their own machine will reasonably ask which operations are the exception, and a guide that leaves the question open has not answered it.",
        "The question is practical rather than philosophical. A network operation can be slow, can fail, can transmit something a user did not intend to send, and can change what a backup has to include. Each consequence is easier to accept when it is stated than when it is discovered.",
        "The documentation's position is that a guide should name the boundary rather than assert localness in general terms. Which operations need a connection, what they carry, and what happens to work in progress when the connection is absent are all things a reader can act on.",
      ],
      items: [
        "Local by default describes the ordinary case",
        "The exception is the part a reader needs",
        "Name the boundary rather than assert it",
      ],
    },
    {
      heading: "What a backup has to capture to be worth having",
      body: "A backup is only useful if it captures the state a reader needs to resume, and that state is larger than the visible file.",
      paragraphs: [
        "The visible artefact is the easy part. A backup that copies only what a user can see open will restore the work and lose the settings, the references and the local state that made the work possible to continue, so the restored project opens and behaves differently.",
        "Deciding what to include is a design decision rather than a storage one. A backup can be minimal and require reconstruction, or complete and be large. Either is defensible; what is not defensible is leaving the choice unstated so a reader discovers it during a restore.",
        "A guide would state the contents of a complete backup, the contents of a minimal one, and the cost of choosing the smaller. It would also state what a backup cannot capture, which is usually anything the workspace refers to but does not itself contain.",
      ],
      items: [
        "The visible file is the easy part",
        "Settings and references are state too",
        "State the contents, not only the procedure",
        "Say what a backup cannot capture",
      ],
    },
    {
      heading: "Moving a workspace between machines",
      body: "Moving a workspace is a portability question, and portability fails where a path, a permission or a version does not travel.",
      paragraphs: [
        "Copying a directory between two machines looks like a file operation and behaves like a compatibility question. A path that existed on one machine may not exist on the other, and a reference that resolved before the copy may not resolve after it, without anything having gone visibly wrong.",
        "Version is the second failure point. A workspace written by one version of a tool may not be readable by another, in either direction, and the documentation cannot describe that boundary until a release fixes it. The safe statement is that the question exists and remains open.",
        "Permission is the third. A directory that was writable on one machine may be read-only on another, and a tool that assumes it can write will fail at the first save rather than at the copy. A guide would name that assumption rather than leave it implicit.",
      ],
      items: [
        "A copy is also a compatibility question",
        "Version boundaries remain open",
        "Permissions differ between machines",
      ],
    },
    {
      heading: "Missing, read-only and otherwise absent",
      body: "A guide to local storage is credible only if it states what happens when the directory is missing, read-only or partly unavailable.",
      paragraphs: [
        "Absence is the case that tests a design. A missing directory, a read-only one, a full disk and a disconnected drive are four different conditions, and a guide that answers only the comfortable case has left the reader to discover the rest at the worst moment.",
        "The distinction matters because the correct response differs. A missing directory may be a misconfigured path or a deleted project; a read-only one may be a permissions problem or a deliberate lock. Treating them as one error discards the information a reader needs.",
        "What a guide would state is the behaviour at each boundary: whether the tool refuses, warns, creates the directory, or proceeds and fails later. The last of those deserves the most careful description, because it postpones the failure until the work at risk is larger.",
      ],
      items: [
        "Missing, read-only, full and disconnected differ",
        "The correct response differs in each case",
        "Failing early and failing late are different promises",
      ],
    },
    {
      heading: "Two sessions and one directory",
      body: "Concurrency is the workspace question that is easiest to leave unstated and most expensive to leave unstated.",
      paragraphs: [
        "Two people, or one person on two machines, can open the same directory. Whether that is safe depends on what each session writes and when, and a reader who is not told will learn the answer by losing an edit rather than by reading a warning.",
        "The range of defensible answers is wide. A design may lock the project, merge changes, keep the last write, or state plainly that concurrent editing is unsupported. Each is a legitimate position, and the illegitimate one is to hold a position and not say which.",
        "A guide would state the intended behaviour for two writers, the granularity at which a conflict is detected, and what a reader should do when one occurs. Even a statement that concurrency is unsupported is useful, because it tells a team how to arrange its work.",
      ],
      items: [
        "Two writers, one directory",
        "Lock, merge, overwrite or refuse",
        "An unsupported case is worth stating",
      ],
    },
    {
      heading: "Paths, names and the portability tax",
      body: "Path handling is where local storage stops being simple, because a path that works on one machine may fail on another.",
      paragraphs: [
        "Case sensitivity, separators, reserved names, length limits and character encoding all differ between filesystems. A project whose internal paths assume one set of rules relies on an assumption that holds on the machine it was written on and fails elsewhere.",
        "The portability tax is the work of avoiding those assumptions. A guide would state which characters and lengths are safe, whether a project may refer to files outside its own directory, and how a reference is stored so that it can be resolved on another machine rather than only on the one that wrote it.",
        "None of this is visible while everything stays on a single disk. It becomes visible the first time a project is shared, archived or moved, which is exactly the moment when a reader is least able to afford a surprise and least able to reconstruct what was intended.",
      ],
      items: [
        "Filesystem rules differ between machines",
        "Absolute paths do not travel",
        "Safe characters and lengths should be stated",
      ],
    },
    {
      heading: "What a workspace guide would have to decide",
      body: "A workspace guide would have to record decisions rather than merely describe behaviour, because each decision is a promise a reader can rely on.",
      paragraphs: [
        "The first decision is the write boundary: which edits reach the project at once and which live in a session until they are committed. The second is the concurrency position: whether two sessions may open one directory, and what a reader should expect when they do.",
        "The third is the path policy: whether a project may refer to files outside its own directory, and how such a reference is stored so that it survives a move. The fourth is the network position: which operations require a connection and what they carry when they use one.",
        "Each of these is a decision a reader can act on, and each remains open. The list is a standard for a guide rather than a plan for one; it says what would have to be settled before the storage behaviour could be described at all.",
      ],
      items: [
        "The write boundary between session and project",
        "The concurrency position",
        "The path and reference policy",
        "The network position",
      ],
    },
    {
      heading: "Where the workspace topic leads next",
      body: "The routes below connect storage to the model it holds, the concepts that frame it and the evidence position that governs the description.",
      paragraphs: [
        "A workspace matters because of what it contains, so the modelling topics are the natural next read. The concepts article is worth reading with them, because the vocabulary it sets out is what makes a statement about storage reviewable rather than merely reassuring.",
        "Security is the other side of local work. A directory a user controls is also a directory a user is answerable for, and the pages that describe that responsibility belong next to this one rather than in a separate manual that a reader finds after the fact.",
        "The links below are chosen as a next useful step rather than as a full index. They lead to the model a workspace holds, the concepts that frame it, and the pages that state what may be claimed about storage before a release fixes it.",
      ],
      links: [
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Security", "/docs/security/"],
        ["Claim status", "/docs/evidence/claim-status/"],
      ],
    },
  ],

  "/docs/engineering/sketching/": [
    {
      heading: "The sketch as the first recorded decision",
      body: "A sketch is usually where a design decision is first written down, which makes its constraint state the earliest record of intent.",
      paragraphs: [
        "Before a sketch there is a requirement, and after it there is geometry, but the sketch itself is the moment a number is chosen. A hole sits fifty millimetres from an edge because someone decided so, and the sketch is where that decision first becomes checkable.",
        "That is why the constraint state of a sketch is more interesting than its shape. The shape records what was drawn, the constraints record what was intended, and the two can disagree while the drawing still looks correct to anyone who does not read the constraints behind it.",
        "Treating the sketch this way raises the standard for everything downstream. If the first decision is recorded precisely, later decisions can build on it; if it is recorded loosely, every later step inherits the looseness, and no amount of care further along recovers it.",
      ],
      items: [
        "The first place a number is chosen",
        "Shape records what was drawn",
        "Constraints record what was meant",
        "Loose early decisions propagate",
      ],
    },
    {
      heading: "Degrees of freedom, stated plainly",
      body: "Degrees of freedom are the ways a sketch can still move, and an under-constrained sketch is one whose intent is not fully recorded.",
      paragraphs: [
        "A sketch on a plane has a fixed number of ways it can move before any constraint is applied: translation in two directions and rotation about one, for each entity that is free. Every constraint removes some of that movement, and what remains is the sketch's degrees of freedom.",
        "The count is not a quality score on its own. A sketch may be deliberately under-constrained because a relationship genuinely does not matter yet, and that is a legitimate state to work in. What is not legitimate is leaving it that way by accident, believing the intent is fixed when it can still move.",
        "The practical test needs no software. If the geometry can be dragged into a different shape and remain a valid sketch, then the shape is not yet the design; it is one of many the constraints permit, and a reviewer has no way to know which one was meant.",
      ],
      items: [
        "Translation and rotation that remain free",
        "Each constraint removes some movement",
        "Under-constrained by choice is legitimate",
        "Under-constrained by accident is not",
      ],
    },
    {
      heading: "Constraints as a system of equations",
      body: "A constraint solver is solving a system of equations, and most surprises follow from that fact rather than from any particular tool.",
      paragraphs: [
        "A dimension is an equation: this length equals this value. A coincidence is an equation: these two points are the same point. A tangency relates two curves. A sketch is a set of such equations, and solving it means finding a configuration that satisfies all of them at once.",
        "Systems of equations have well-understood behaviour. They can have one solution, many solutions, or none. They can be sensitive to small changes in their inputs, and the order in which constraints are added does not change what a solution is, though it often changes which one is found.",
        "Framing the sketch this way explains the familiar experiences: why adding a dimension can move geometry unexpectedly, why two different sketches can satisfy the same constraints, and why a change in one place can ripple to a distant one. These are properties of the system rather than defects.",
      ],
      items: [
        "A dimension is an equation",
        "One solution, many, or none",
        "Order selects among solutions",
        "Ripple is a property, not a defect",
      ],
    },
    {
      heading: "Dimensions and geometric constraints are different instruments",
      body: "A dimension states a quantity while a geometric constraint states a relationship, and choosing between them is a design decision.",
      paragraphs: [
        "A dimension says that a length is forty millimetres. A geometric constraint says that two lines are parallel, that a point lies on a line, or that two circles share a centre. The first fixes a number; the second fixes a relationship and lets the numbers follow from it.",
        "The choice changes what the model tolerates. A design that states two faces are parallel survives a change of width; a design that states two angles are each ninety degrees may not, because one relationship has been encoded as two independent numbers that can now drift apart.",
        "Over-dimensioning is the common form of this mistake. When a relationship and the numbers that follow from it are both written down, the sketch is not more precise; it is over-specified, and the extra equation is one the solver must satisfy without needing to.",
      ],
      items: [
        "A dimension fixes a number",
        "A geometric constraint fixes a relationship",
        "Relationships survive change; duplicated numbers may not",
        "Over-dimensioning adds nothing",
      ],
    },
    {
      heading: "What a solver is being asked to do",
      body: "A solver is asked to find a configuration that satisfies the constraints, and it is worth being precise about what that request omits.",
      paragraphs: [
        "The request is satisfaction rather than preference. Unless the sketch encodes a preference, the solver has no reason to keep a feature near where it was drawn, and a large movement after a small change is the expected result rather than a malfunction.",
        "The request is also numerical. A solver works to a tolerance, and constraints that are nearly satisfied at that tolerance can behave differently from constraints that are satisfied exactly. This is one reason a sketch may settle differently on two machines.",
        "Knowing what is being asked makes the failure modes legible. A solver that cannot satisfy a system reports a conflict; a solver that can satisfy it in more than one way reports success without saying which way it chose. Both are honest outcomes of the request.",
      ],
      items: [
        "Satisfaction, not preference",
        "Numerical, therefore tolerance-dependent",
        "Success does not identify which solution",
      ],
    },
    {
      heading: "Under-constrained, fully constrained and over-constrained",
      body: "The three states describe how many solutions the system has, and each carries a different meaning for a reviewer.",
      paragraphs: [
        "Under-constrained means more than one configuration satisfies the constraints. The sketch is a family of shapes rather than a shape, and the family is what has been recorded. Fully constrained means exactly one configuration satisfies them, so the shape is determined by the constraints alone.",
        "Over-constrained means the constraints cannot all be satisfied at once, or that some of them say the same thing twice. The first is a genuine contradiction; the second is redundancy, which is harmless in effect and harmful in maintenance, because removing a constraint later may remove the wrong one.",
        "A reviewer's interest is in the transitions between the states. Moving from under-constrained to fully constrained is the act of recording intent. Moving from fully constrained to over-constrained is usually the act of recording it twice, and that second move is the one that hides errors.",
      ],
      items: [
        "Under-constrained: a family of shapes",
        "Fully constrained: one determined shape",
        "Over-constrained: contradiction or duplication",
        "Redundancy hides which constraint matters",
      ],
    },
    {
      heading: "What a conflict means",
      body: "A conflict is a report that the system has no solution, and reading it correctly is a skill the documentation should support.",
      paragraphs: [
        "A conflict is not a bug in the solver and usually not a bug in the sketch. It is a statement that the constraints as written cannot all be true, which is often the correct outcome when a change was made in one place and a dimension elsewhere was not updated.",
        "The useful response is to find the smallest set of constraints that cannot be satisfied together, because that set identifies the decision that has to change. A report that names the constraints involved is far more useful than one that merely says the sketch does not solve.",
        "There is a second kind of conflict that is easy to miss: a system with a solution that is numerically awkward. The sketch solves, but only in a configuration far from the one intended, and the reviewer sees a valid result that is not the design.",
      ],
      items: [
        "No solution, not a malfunction",
        "Find the smallest unsatisfiable set",
        "Which constraints are involved matters",
        "A valid but unintended solution is its own hazard",
      ],
    },
    {
      heading: "Driving dimensions and reference dimensions",
      body: "Some numbers describe a sketch and others control it, and confusing the two produces a model that looks checked but is not.",
      paragraphs: [
        "A driving dimension sets a value and the geometry follows it. A driven or reference dimension reports a value the geometry already has. The two look identical on a drawing and behave in opposite ways, which is exactly why the distinction has to be stated.",
        "The risk is a sketch that appears fully constrained while one of its apparent constraints is only reporting. A reviewer who counts dimensions rather than reading them will accept the sketch, and the decision that dimension was meant to encode is still absent.",
        "A guide would state how the two are distinguished both in the interface and in an exported drawing, because the distinction survives export and can be lost in a screenshot or a printed page. What travels is not always what was meant.",
      ],
      items: [
        "Driving sets a value",
        "Driven reports an existing value",
        "They look alike and behave oppositely",
        "The distinction must survive export",
      ],
    },
    {
      heading: "Construction geometry and intent that is not a shape",
      body: "Some sketch entities exist to carry intent rather than to become geometry, and a guide has to say which those are.",
      paragraphs: [
        "Construction lines, reference circles and helper points do not become edges in the model. They exist to position, to centre and to relate other entities, and they carry a large share of the sketch's meaning while producing none of its shape.",
        "Because they are invisible in the result, they are easy to remove by accident. A later edit that deletes a construction line may remove the only record of why a feature sits where it does, and the resulting model may still look entirely correct.",
        "This is a case where a picture is actively misleading. A screenshot of the finished part shows the outcome and hides the reasoning, so a review conducted from images cannot check the part of the design that construction geometry carries, however careful the reviewer is.",
      ],
      items: [
        "Helpers that carry intent, not shape",
        "Invisible in the result, easy to delete",
        "A screenshot hides the reasoning",
      ],
    },
    {
      heading: "What a fully constrained sketch buys a reviewer",
      body: "Full constraint is valuable because it turns a drawing into a checkable statement rather than because it is a rule.",
      paragraphs: [
        "When a sketch has one solution, a reviewer can ask what would have to change for it to be wrong, and the answer is a specific constraint. When it has many, the same question has no answer, because the sketch would remain valid after the change.",
        "It also makes a later modification predictable. A change to a fully constrained sketch produces one outcome, which can be reviewed before it is accepted. A change to an under-constrained sketch produces an outcome chosen partly by the solver, which is harder to review and harder to undo.",
        "The benefit is not that the sketch is more correct. A fully constrained sketch of the wrong design is still wrong. The benefit is that correctness has become a question that can be asked rather than a property that has to be assumed.",
      ],
      items: [
        "One solution makes the question answerable",
        "Modification becomes predictable",
        "Correctness becomes checkable, not guaranteed",
      ],
    },
    {
      heading: "The order constraints are added",
      body: "The order in which constraints are added does not change what a design means, but it changes what the solver finds.",
      paragraphs: [
        "Two sketches can carry the same constraints in a different order and describe the same design. The order is not part of the intent, which is why a guide should not present it as a rule about correctness when it is a matter of practice.",
        "It is still worth understanding, because order affects which of several valid solutions the solver reaches. A sketch built in one sequence may settle into the intended configuration, and the same constraints added in another sequence may settle into a different valid one.",
        "A guide would describe this as a practical consequence rather than a specification. It would say what tends to happen and why, without claiming that a particular sequence is required, because a requirement that cannot be stated precisely is worse than a habit.",
      ],
      items: [
        "Order is practice, not meaning",
        "Order can select among valid solutions",
        "Describe consequences, not rules",
      ],
    },
    {
      heading: "What a sketching guide would have to state",
      body: "A published guide to sketching would have to answer specific questions about the solver and the constraint set.",
      paragraphs: [
        "A guide would begin with the release and platform it describes. It would list the constraint types that exist and, for each, what it fixes and what it leaves free. It would state how degrees of freedom are counted and how that count is reported to a user.",
        "It would describe conflict reporting in detail: what a user sees when a system has no solution, how the constraints involved are identified, and whether the report distinguishes a contradiction from a redundancy. It would describe how a reference dimension is distinguished from a driving one.",
        "It would also state the boundaries. Which input sizes are supported, what happens as a sketch grows, and whether numerical behaviour is expected to be stable across machines are all questions a reader can act on, and all of them need a fixed build to answer.",
      ],
      items: [
        "Release and platform named",
        "Constraint types listed with what they fix",
        "Conflict reporting described in detail",
        "Numerical boundaries stated",
      ],
    },
    {
      heading: "Where sketching leads next",
      body: "The routes below connect the sketch to the model it defines, the relationships built on it and the evidence position that governs the description.",
      paragraphs: [
        "A sketch is the input to geometry, so the modelling article is the natural next read. Assemblies are the step beyond it, because parts that meet carry their own relationships and their own ways of being wrong, which are different from a sketch's.",
        "The concepts article is worth revisiting alongside both, because the vocabulary of requirement and review is what turns a fully constrained sketch into a reviewable artefact rather than a private habit that only its author can check and nobody else can question.",
        "The routes below lead on rather than list everything. They point at the model a sketch produces, the assembly it feeds, and the pages that state what may be claimed about constraint behaviour today, before any release has fixed how a solver reports.",
      ],
      links: [
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Assemblies", "/docs/engineering/assemblies/"],
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Claim status", "/docs/evidence/claim-status/"],
      ],
    },
  ],

  "/docs/engineering/assemblies/": [
    {
      heading: "An assembly is a graph rather than a pile of parts",
      body: "An assembly is defined by the relationships between its parts, and the relationships are what most often go wrong.",
      paragraphs: [
        "A pile of parts has no structure: any arrangement is as valid as any other. An assembly has structure because each part is positioned by its relationships to other parts, and it is that structure, rather than the parts themselves, that makes the result meaningful.",
        "Thinking in graphs changes what a reviewer looks for. A missing part is visible; a missing relationship is not, because the part may still sit in roughly the right place. The defect lives in the structure, and structure has to be read rather than seen.",
        "It also explains why assemblies are fragile to change. Editing one part can move everything connected to it, and the movement travels along the graph. A change that looks local is local only if nothing downstream depends on the geometry that changed, and in a connected assembly something usually does.",
      ],
      items: [
        "Structure comes from relationships",
        "A missing mate is invisible",
        "Change travels along the graph",
      ],
    },
    {
      heading: "What a mate asserts",
      body: "A mate is a claim about how two parts relate, and a mate that is satisfied is not the same as a mate that is true.",
      paragraphs: [
        "A mate constrains relative position and orientation between two references: two faces, two axes, two points. It removes some of the freedom between the parts and leaves the rest, and what it leaves is as much a part of its meaning as what it removes.",
        "The assertion is geometric, and geometry is not physics. Two parts can be positioned exactly as the mate requires and still be impossible to assemble or to operate, because the mate describes a final position and says nothing about access, sequence or the deformation needed to reach it.",
        "That gap is why a mate is best read as a hypothesis. It records what someone believed about a physical relationship, and like any such belief it can be satisfied by the geometry while being wrong about the part that will eventually be made from it.",
      ],
      items: [
        "A mate fixes relative position and orientation",
        "What it leaves free is part of its meaning",
        "Geometry is not physics",
        "A mate is a hypothesis about contact",
      ],
    },
    {
      heading: "Degrees of freedom across a joint",
      body: "Every joint permits some motion and forbids the rest, and the permitted motion is what a design has to be built around.",
      paragraphs: [
        "Between any two parts there are six relative degrees of freedom: three translations and three rotations. A joint removes some and leaves others, and the ones left are the motion the design intends to allow, such as a shaft that turns or a lid that swings.",
        "Reading a joint as a set of removed freedoms is more useful than reading it as a named type. Two joints sharing a name can differ in what they leave free, and a joint chosen for convenience may leave a freedom the design assumed was fixed.",
        "The remaining freedoms are also where mechanism questions begin. If the design intends a part to move, that movement is the leftover freedom, and a joint that removes it has made the mechanism rigid without anyone having decided that it should be.",
      ],
      items: [
        "Six relative freedoms between two parts",
        "A joint removes some, leaves the rest",
        "Leftover freedom is intended motion",
        "A name does not fix the freedom set",
      ],
    },
    {
      heading: "What remains free in a supposedly finished assembly",
      body: "An assembly that looks assembled may still contain parts that can move, and finding them is a review step rather than a modelling one.",
      paragraphs: [
        "An unconstrained part in an assembly is the equivalent of an under-constrained sketch. It sits where it was placed and nothing records why. A change elsewhere does not move it, because nothing connects it, so the defect stays quiet until someone edits it by accident.",
        "The count of remaining freedoms across an assembly is a useful review number, though not a completeness measure. Some freedom is intentional and some is an oversight, and the two are indistinguishable from the number alone, which is why intent has to be read alongside it.",
        "What a reviewer needs is a statement of which freedoms were intended. Without it, an assembly with six remaining freedoms could be a mechanism or a mistake, and no description of the count can tell a reader which one it is.",
      ],
      items: [
        "A free part is an unrecorded decision",
        "Freedom is intentional or accidental",
        "A count cannot distinguish the two",
        "State intended motion, not just totals",
      ],
    },
    {
      heading: "Interference as a measurement",
      body: "Clearance and interference are quantities, so a claim about either has to name the method, the tolerance and the exclusions.",
      paragraphs: [
        "Interference is not a judgement about whether parts look crowded. It is a statement that two volumes overlap by some amount, and like any measurement it depends on the geometry it was taken from and the tolerance applied to it.",
        "That dependency matters because the geometry is rarely exact. A model of a nominal part and a model of the same part at the limit of its tolerance are different shapes, and a check that reports on nominal shapes has reported on a case that may never be built.",
        "A guide would state which parts are compared, at which tolerance, and what the check leaves out, such as deformation under load, thermal expansion or assembly sequence. The last of those is often the one that catches a design in the workshop rather than in the model.",
      ],
      items: [
        "A quantity, not a judgement",
        "Nominal geometry is one case, not the worst case",
        "State which parts and which tolerance",
        "Name what the check excludes",
      ],
    },
    {
      heading: "Fit and the interface between two parts",
      body: "Fit is a decision about the tolerances of two mating features, so it belongs to the interface rather than to either part alone.",
      paragraphs: [
        "A fit describes how two features come together: whether the joint is meant to move, to slide, to be pressed or to be fixed. It is defined by the tolerances on both features, so it cannot be read from one drawing in isolation.",
        "This is why fit is often lost in a workflow that designs parts separately. Each part is internally consistent and each drawing is complete, and the interface between them is nobody's document until someone assembles the two on paper or discovers the problem in metal.",
        "Treating the interface as a first-class object is what the direction aims at. It means asking what the two parts must be to each other and letting the tolerances on each follow from that answer, rather than assigning tolerances part by part and hoping they meet.",
      ],
      items: [
        "Fit belongs to the interface",
        "Two tolerances define one fit",
        "Separate parts can both be right and the pair wrong",
        "Let the interface set the tolerances",
      ],
    },
    {
      heading: "Mass properties and where a number comes from",
      body: "Mass, centre of mass and inertia are computed from geometry and material together, so a value without both inputs is not a property of the design.",
      paragraphs: [
        "A mass figure is the product of two things: the volume the geometry encloses and the density assigned to it. Change either and the number changes. A report that gives the mass without the density has given a value that cannot be checked.",
        "The same applies to centre of mass and to moments of inertia, with an additional dependency on the coordinate frame. Two identical parts can have different reported inertia values because the frame they were measured in differs, and neither report is wrong.",
        "This is why mass properties belong with the material record rather than with the geometry alone. A figure that cannot be traced to a density, a volume definition and a frame is a figure a reviewer can read but cannot check, and a figure that cannot be checked has to be taken on trust.",
      ],
      items: [
        "Mass needs volume and density",
        "Inertia also needs a frame",
        "An untraceable figure cannot be checked",
      ],
    },
    {
      heading: "Large assemblies and the cost of relationships",
      body: "As an assembly grows, its relationships grow faster than its parts, and that is what makes large assemblies behave differently.",
      paragraphs: [
        "Relationships connect parts in pairs, so the number of possible connections rises with the square of the part count. An assembly of a hundred parts has far more than ten times the structural complexity of one with ten, even though it holds ten times the parts.",
        "The consequence is that behaviour changes with scale in ways small tests do not reveal. Rebuild order, evaluation cost and the number of circular dependencies all grow, and a method that suits a small assembly may not be the right method for a large one.",
        "A guide would state the sizes it has been considered against and the behaviour to expect as an assembly grows, because a reader planning a large assembly needs to know whether an approach scales before committing to it. That is a question about a release.",
      ],
      items: [
        "Connections grow faster than parts",
        "Scale changes behaviour, not only size",
        "State the sizes considered",
      ],
    },
    {
      heading: "Revisions and the assembly that changed underneath",
      body: "An assembly depends on the parts it references, so a revision to a part changes the assembly whether or not anyone intended it.",
      paragraphs: [
        "If an assembly points at a part and the part is edited, the assembly is now a different assembly. Nothing in the assembly file changed and its meaning did, which makes this the structural equivalent of a reference that silently retargets itself while the reader looks elsewhere.",
        "Managing that requires deciding what an assembly is pinned to: a specific revision of a part, or whatever the part currently is. Both are defensible, and the choice affects reproducibility, because the first is stable and the second is current.",
        "A guide would state which model applies, how a revision change is surfaced, and what a reader can do to freeze an assembly for review. Without that, two people can open the same assembly and see different things, both correctly.",
      ],
      items: [
        "A part edit changes the assembly's meaning",
        "Pin to a revision or follow the latest",
        "Reproducibility depends on the choice",
        "State how a change is surfaced",
      ],
    },
    {
      heading: "Configurations and the same assembly in several states",
      body: "One assembly often has to represent several states, and how those states are recorded decides whether a review sees the intended one.",
      paragraphs: [
        "A door has an open and a closed position; a bracket may be produced in two thicknesses. These are not different assemblies, and treating them as such multiplies the work and the chance of divergence between copies that should stay identical in every respect except one.",
        "The alternative is to record the variation inside one assembly, which raises its own questions. Which state is the default, which state a check evaluates, and whether a change applies to one state or to all of them are decisions that have to be made and written down.",
        "The risk of getting this wrong is quiet. A check that runs on the wrong configuration reports a correct answer to a question nobody asked, and the report looks entirely normal. Nothing in the output reveals that the wrong state was evaluated.",
      ],
      items: [
        "Several states, one assembly",
        "Default state and evaluated state differ",
        "A check on the wrong state looks normal",
      ],
    },
    {
      heading: "Assembly sequence and the order parts arrive",
      body: "An assembly that is geometrically correct can still be impossible to build, because sequence is not a property of final positions.",
      paragraphs: [
        "The finished geometry of an assembly is one configuration. Reaching it is a process with an order, and some orders are impossible: a part that must be inserted after another may not fit once the other is in place.",
        "Sequence is therefore a design question the assembly graph does not answer by itself. Two parts can be correctly positioned and mutually obstructive during assembly, and a model of the finished state shows neither the obstruction nor the order.",
        "A guide would state whether sequence is considered, and if so, how. Where it is not, the honest position is that the assembly describes a final state, and a reader who needs a build order should not infer one from the positions of the parts alone.",
      ],
      items: [
        "Final positions are not a process",
        "Correct parts can obstruct during assembly",
        "Say whether sequence is considered",
      ],
    },
    {
      heading: "What an assembly guide would have to state",
      body: "A published assembly guide would have to answer a set of questions about relationships, checks and scale before a reader could rely on it.",
      paragraphs: [
        "Such a guide would open by naming the release and platform it covers. It would list the mate types that exist and, for each, which freedoms it removes and which it leaves. It would state how remaining freedom is reported and how a reader can tell intended motion from an oversight.",
        "It would describe interference and clearance checks precisely: which parts are compared, at what tolerance, and what the checks exclude. It would state how mass properties are computed, what inputs they depend on, and which configuration a check evaluates when more than one exists.",
        "It would also state how a part revision change affects an assembly and what happens as an assembly grows. The list describes the questions a reader would need answered; it answers none of them, because a release would have to fix the behaviour first.",
      ],
      items: [
        "Release and platform named",
        "Mate types listed with their freedoms",
        "Interference checks described precisely",
        "Revision behaviour stated",
        "Scale behaviour stated",
      ],
    },
    {
      heading: "Where assemblies lead next",
      body: "The routes below connect the assembly to the parts it joins, the drawing that specifies them and the evidence position that governs the description.",
      paragraphs: [
        "An assembly is built from parts, so the geometry article is the natural next read. The drawing article is the other side of the same question, because a drawing is how an interface is communicated to someone who is not looking at the model.",
        "The concepts article rewards a second read alongside both, because review and evidence are what turn a set of relationships into a design that can be checked rather than one that can merely be opened and looked at by a reader who has no way to test it.",
        "The links that follow are a next step rather than an index. They lead to the geometry an assembly is made from, the drawings that carry its interfaces, and the pages that state what may be claimed about assembly behaviour today, before a release has fixed any of it.",
      ],
      links: [
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Drawings", "/docs/engineering/drawings/"],
        ["Core concepts", "/docs/engineering/concepts/"],
        ["Claim status", "/docs/evidence/claim-status/"],
      ],
    },
  ],

  "/docs/engineering/materials/": [
    {
      heading: "A material is a record rather than a name",
      body: "A material name is a label while a material record is a set of values with sources, and only the record is usable in a decision.",
      paragraphs: [
        "Choosing aluminium is not a decision until it is a decision about a specific grade in a specific condition, with numbers attached. The name identifies a family, and a family is too broad to design against, because the properties that matter vary widely within it.",
        "A record is what turns the name into something a design can rest on: a value, a unit, a source and the conditions under which the value holds. Remove any one of those and the remaining values are still readable but no longer checkable.",
        "This distinction is the subject of the article. Most material problems in engineering are not caused by wrong numbers; they are caused by numbers that were right for something else and were used without the qualification that would have revealed the difference.",
      ],
      items: [
        "A name identifies a family, not a design",
        "A record carries value, unit, source and condition",
        "Most material errors are unqualified, not wrong",
      ],
    },
    {
      heading: "Where a property comes from",
      body: "Every property has a source, and the source is part of the property rather than a footnote to it.",
      paragraphs: [
        "A value can come from a standard, a supplier's data sheet, a handbook table, a test on a specific batch, or a model. These sources carry different weight, and a reader who cannot tell which one produced a number cannot judge how far to rely on it.",
        "The differences are not academic. A minimum value from a standard and a typical value from a data sheet may differ substantially for the same grade, and neither is an error. They answer different questions about the same material, and using one where the other was needed is the mistake.",
        "Recording the source is what makes a material record reusable. A number with a source can be checked, updated when the source changes, and compared with a second source that disagrees. A number without one can only be trusted or replaced wholesale, and neither is a good basis for a design that has to be defended.",
      ],
      items: [
        "Standard, data sheet, handbook, test or model",
        "Sources carry different weight",
        "Minimum and typical answer different questions",
        "A sourced number can be checked",
      ],
    },
    {
      heading: "Test method as part of the value",
      body: "Two numbers for the same property can differ because the method differed, so the method belongs with the value.",
      paragraphs: [
        "Strength, ductility and toughness depend on how they were measured: the specimen shape, the rate of loading, the temperature, and the direction of the test relative to the material. Change the method and the number changes without the material changing at all.",
        "This is why a property is properly written as a value plus a method. Yield strength measured to one standard and yield strength measured to another may not be interchangeable, and a design that compares them as though they were has compared two different quantities.",
        "The consequence for a material library is that a value without its method is half a record. It can be displayed and it cannot be defended, and a reviewer who asks how it was obtained will find that the record does not say, which is where the value stops being evidence.",
      ],
      items: [
        "Method changes the number",
        "Value and method form one entry",
        "Cross-standard comparison is not automatic",
        "An undefended value is not evidence",
      ],
    },
    {
      heading: "Grade, temper and the name that is not enough",
      body: "A designation identifies a composition and sometimes a condition, and treating it as a complete specification is a costly shorthand.",
      paragraphs: [
        "An alloy designation may fix the chemistry of a material and say nothing about how it was processed. The same alloy in an annealed condition and in a hardened one can differ so much in strength and ductility that they are barely the same engineering material.",
        "Temper, heat treatment and forming history are therefore part of the material rather than decoration on it. A design that specifies the alloy and omits the condition has left the most consequential variable to whoever reads the drawing, who may reasonably choose differently from the designer.",
        "A material record would carry the condition alongside the grade and state what the condition implies for the properties it lists. That is what makes the record specific enough to put on a drawing and specific enough to verify against a delivered part rather than only against a model.",
      ],
      items: [
        "A designation fixes composition, not condition",
        "Temper changes strength and ductility",
        "The unstated condition is the reader's choice",
        "Record grade and condition together",
      ],
    },
    {
      heading: "Applicability range: a number valid where",
      body: "A property is valid over a range of conditions, and a value used outside that range is an extrapolation rather than a fact.",
      paragraphs: [
        "Material properties vary with temperature, with strain rate and with the state of the material. A modulus quoted for room temperature is not the modulus of the same part at an elevated temperature, and the difference can be large enough to change a decision.",
        "The range over which a value was established is therefore part of the value. A strength figure valid from minus fifty to two hundred degrees is a different claim from one valid across a wider span, and a design that leaves the range has left the evidence behind.",
        "Extrapolation is sometimes necessary and is not automatically wrong. What is wrong is performing it silently, so that a later reader takes an extrapolated value for a measured one. A record that states its range makes the extrapolation visible and reviewable, and a record that does not leaves the reader's trust misplaced.",
      ],
      items: [
        "Properties vary with temperature and rate",
        "The valid range is part of the value",
        "Extrapolation should be visible",
      ],
    },
    {
      heading:
        "Direction, grain and the material that is not the same everywhere",
      body: "Many materials behave differently in different directions, so a single isotropic value describes only some materials and some uses.",
      paragraphs: [
        "Rolled, drawn and forged materials develop a direction. Properties along the grain and across it differ, and a part whose loading follows one direction while its material was characterised in another has been designed against numbers that do not describe it.",
        "The same applies to formed and printed materials, where the build direction or the forming operation sets the orientation. The design may be correct in a nominal sense and wrong in the sense that matters, because the weak direction was never placed deliberately.",
        "A record that assumes isotropy should say that it assumes it. The assumption is often reasonable, and it is safe only when stated, because a reader who knows it can decide whether it holds for their part, and a reader who does not cannot.",
      ],
      items: [
        "Grain creates direction-dependent properties",
        "Build and forming direction matter too",
        "State the isotropy assumption",
      ],
    },
    {
      heading: "Material, finish and heat treatment are three records",
      body: "Grade, surface finish and heat treatment are separate facts about a part, and collapsing them into one field loses differences that change behaviour.",
      paragraphs: [
        "Two parts of the same grade and condition can behave differently because one was anodised and one was not, or because one has a polished surface and one a machined one. Fatigue and corrosion behaviour are particularly sensitive to the surface rather than to the bulk.",
        "Treating finish as a cosmetic note is the mistake this article argues against. A finish is a manufacturing instruction with consequences for function, and it belongs with the material record rather than in a drawing note a reader may skim as decoration.",
        "The three records also have different owners in practice. The grade is chosen by the designer, the heat treatment by the process and the finish by the function. Keeping them apart is what lets each be specified, checked and changed without disturbing the others.",
      ],
      items: [
        "Grade, finish and heat treatment are distinct",
        "Surface governs fatigue and corrosion",
        "Finish is functional, not cosmetic",
        "Separate records can change independently",
      ],
    },
    {
      heading: "Why an unqualified number is worse than no number",
      body: "A missing value prompts a question while an unqualified value suppresses it, which makes the second the more dangerous of the two.",
      paragraphs: [
        "When a value is absent, a reader knows to go and find it. They will consult a standard, ask a supplier or run a test, and whatever they obtain will arrive with its context attached, because obtaining it required them to know what they were looking for.",
        "When a value is present without qualification, the question is never asked. The number is used and the context it needed is never supplied, so the design proceeds on a value that may belong to a different grade, condition, direction or temperature from the one assumed.",
        "This is why the direction treats a sourced value as the unit of material data rather than the value alone. The source is not administrative overhead; it is what separates a number that can be relied on from one that merely looks authoritative and cannot be checked.",
      ],
      items: [
        "Absence prompts a question",
        "Unqualified presence suppresses it",
        "The source is what makes a value usable",
      ],
    },
    {
      heading: "Minimum, typical and nominal: which one is quoted",
      body: "A material value is one of several possible statistics, and a design that does not know which it holds cannot know its own margin.",
      paragraphs: [
        "The same property can be quoted as a minimum guaranteed by a specification, a typical value from production, or a nominal value used for convenience. These are not interchangeable, and they can differ by amounts that matter for a safety margin.",
        "Design against a minimum is conservative; design against a typical value is optimistic, because roughly half of the material may be weaker than the number used. Which is correct depends on the decision, and the decision depends on knowing which was quoted.",
        "A material record would state the statistic as clearly as it states the number. A reader who cannot tell whether a value is a floor or an average cannot compute a margin, and a margin that cannot be computed is not a margin but an assumption given a number.",
      ],
      items: [
        "Minimum, typical and nominal are different claims",
        "Typical values are optimistic as design inputs",
        "A margin needs to know which statistic",
      ],
    },
    {
      heading: "Units, conversions and the quiet error",
      body: "Material data crosses unit systems more often than most engineering data, and a conversion applied twice or not at all is invisible in the result.",
      paragraphs: [
        "Density, modulus, strength and expansion all carry units, and material data is frequently exchanged between systems that use different ones. A value converted correctly looks identical to one converted twice, and only one of the two is right, with nothing in the number to say which.",
        "The risk is highest where a unit is implied rather than written. A table that lists strength without stating the unit relies on a convention, and a reader who brings a different convention will read a correct table incorrectly without any signal that anything is wrong.",
        "The remedy is not more careful arithmetic; it is stating the unit with the value every time. A unit written beside a number is a check that survives copying, exporting and translation, which is exactly where these errors are introduced and where nobody is watching.",
      ],
      items: [
        "Double conversion looks identical to none",
        "Implied units rely on a convention",
        "Write the unit with every value",
      ],
    },
    {
      heading: "What a material library would have to state",
      body: "A published material library would have to record more than values before a reader could design against it.",
      paragraphs: [
        "It would state, for every property, the source it came from, the test method if the source implies one, the condition the value applies to and the range over which it holds. It would state whether the value is a minimum, a typical or a nominal figure.",
        "It would record the grade and the condition together, and say what it assumes about direction and isotropy. It would state units explicitly rather than relying on a convention, and it would say what the library does not cover, which is often the more useful statement.",
        "It would also state the release it belongs to, because a library is a document that changes. The list says what would have to be true of the data for it to be usable, and when such a library exists is a separate question with a separate answer.",
      ],
      items: [
        "Source recorded for every property",
        "Condition and valid range stated",
        "Statistic named: minimum, typical or nominal",
        "Assumptions about direction stated",
        "Units written explicitly",
      ],
    },
    {
      heading: "Materials as an input to analysis and to manufacture",
      body: "Material data is consumed by analysis and by manufacturing preparation, and one value can be right for one use and wrong for the other.",
      paragraphs: [
        "Analysis needs a material model, which is a simplification of the real material with parameters chosen for the analysis rather than for the material. A modulus and a yield strength may be enough for a linear study and quite insufficient for one that must represent yielding.",
        "Manufacturing preparation needs different facts again: machinability, the stock forms available, and how the material behaves when cut or formed. A strength value that satisfies an analysis may say nothing about whether the part can be made from the stock in hand.",
        "The two uses share a record but not a requirement. A library that serves both has to say which values belong to which use, because a value carried across without that distinction is a value whose context was dropped in transit, and dropped context is the failure this article is about.",
      ],
      items: [
        "Analysis needs a material model, not a grade",
        "Manufacture needs stock and machinability",
        "One record can serve two uses",
        "Say which value belongs to which use",
      ],
    },
    {
      heading: "Where materials lead next",
      body: "The routes below connect material data to the analysis that consumes it, the record that carries it and the evidence position that governs the description.",
      paragraphs: [
        "Analysis is the main consumer of material data, so the analysis article is the natural next read. The deliverables page describes how such data is recorded when it accompanies a job, which is the other half of the same question asked at the point of handover rather than at the point of design.",
        "The limitations page is worth revisiting alongside both, because it states plainly what this site does not claim about material data. That statement is more useful to a reader than a stronger one that could not be supported without a released library to point at.",
        "The links below continue the thread rather than enumerate the site. They lead to the analysis that uses these values, the record that carries them, and the pages that state what may be claimed about material data today, before any library has been published.",
      ],
      links: [
        ["Analysis", "/docs/engineering/fea/"],
        ["Service deliverables", "/docs/services/deliverables/"],
        ["Known limitations", "/docs/evidence/known-limitations/"],
        ["Claim status", "/docs/evidence/claim-status/"],
      ],
    },
  ],

  "/docs/engineering/drawings/": [
    {
      heading: "A drawing is a contract rather than a picture",
      body: "A drawing is an instruction to whoever makes and checks the part, and it is read as a contract rather than an illustration.",
      paragraphs: [
        "A picture shows what something looks like. A drawing states what something must be, within stated limits, to be acceptable. The difference is not one of style; it is the difference between a description that can be admired and one that can be complied with.",
        "That is why the drawing, rather than the model, is often the governing document in a workshop. The model may be richer, but the drawing is the version that has been issued, read and agreed, and it is the version a delivered part is checked against.",
        "Treating the drawing as a contract raises the standard for every element on it. A dimension is not a measurement of the model; it is a requirement. A tolerance is not an observation about precision; it is the limit of acceptable variation, agreed in advance and enforceable afterwards.",
      ],
      items: [
        "A drawing states what must be, not what is",
        "The issued drawing governs the delivered part",
        "Every element is a requirement",
      ],
    },
    {
      heading: "What a drawing has to carry to be complete",
      body: "A complete drawing carries geometry, limits, references and identity, and a missing element is a missing instruction.",
      paragraphs: [
        "The geometry is the visible part. Around it sit the things that make it enforceable: the units, the projection convention, the scale where it is not evident, the material and its condition, the finish, and the identity and revision of the part itself.",
        "Each of those is an instruction rather than a caption. Units that are assumed can be assumed wrongly; a material named without its condition leaves the most consequential choice to the maker; a missing revision means two people can believe they are discussing the same drawing.",
        "Completeness is therefore not a matter of filling a title block. It is the question of whether a competent maker, with no access to the designer, could produce an acceptable part, and whether a competent inspector could decide, from the same document, that it is acceptable.",
      ],
      items: [
        "Geometry plus the limits that enforce it",
        "Units, material and condition stated",
        "Identity and revision stated",
        "Complete means usable without the designer",
      ],
    },
    {
      heading: "Views have to be chosen rather than dumped",
      body: "A drawing shows the views needed to make and check the part, and showing everything at once communicates less.",
      paragraphs: [
        "Every view is a decision about what a reader needs to see. A feature hidden in the natural view is shown by choosing another, or by cutting the part open, or by enlarging a region, and each of those choices is made for a reason.",
        "The failure mode is the drawing that includes every view the system can produce. It is not wrong and it is unusable, because the reader has to work out which of many pictures carries the requirement and which is merely present because producing it was easy.",
        "Choosing views also reveals gaps. A designer who cannot decide which view shows a feature has usually found a feature whose definition is unclear, and that is a design problem surfacing early, which is the cheapest possible moment for it to appear rather than at the machine.",
      ],
      items: [
        "Every view is a decision",
        "Show what is needed to make and check",
        "Showing everything communicates less",
        "Choosing views exposes unclear features",
      ],
    },
    {
      heading: "Sections, details and the region that carries the requirement",
      body: "A section or a detail view exists to make a specific requirement visible, and its scope is part of its meaning.",
      paragraphs: [
        "A section removes material to show what lies inside. A detail enlarges a region that would otherwise be too small to dimension. Both are devices for directing attention, and both carry an implicit claim that the region shown is the one that matters.",
        "The claim is checkable. If the requirement is at an internal corner, the section should show it; if the requirement is a small radius, the detail should show it. A section that cuts where nothing is specified has spent a view without answering a question.",
        "Details also have a scope that is easy to lose. A detail view is valid within its boundary and not beyond it, and a dimension placed inside a detail carries the tolerance that applies to the detail rather than to the whole part.",
      ],
      items: [
        "Sections show what is inside",
        "Details enlarge what is too small",
        "Each device directs attention deliberately",
        "A detail's scope is part of its meaning",
      ],
    },
    {
      heading: "Dimensions: what is specified and what is left to follow",
      body: "A drawing states the dimensions that define the requirement and omits the ones that follow from them.",
      paragraphs: [
        "A dimension on a drawing is a requirement, so every one added is a constraint the maker must meet. A drawing that dimensions a feature twice does not make it more precise; it makes the two requirements capable of contradicting each other.",
        "The organising principle is that a drawing should carry the dimensions that define intent and let the consequences follow. A chain of dimensions that closes a loop has specified the last dimension twice, once explicitly and once as an arithmetic consequence nobody intended to state.",
        "This is also why the choice of which dimensions to place is a design decision. Two drawings can describe the same shape and impose different requirements, because the dimensions they choose to specify are different, and only one of them matches the intent.",
      ],
      items: [
        "Every dimension is a requirement",
        "Double dimensioning creates contradictions",
        "Let consequences follow from intent",
        "Which dimensions are placed is a design choice",
      ],
    },
    {
      heading: "Datums and the origin of every measurement",
      body: "A tolerance is meaningless without a datum, because a variation is always measured from something.",
      paragraphs: [
        "A position tolerance applies relative to a reference, and if the reference is not stated, the tolerance cannot be evaluated. Two inspectors measuring from different features will obtain different answers from the same part, and both will be following the drawing as written.",
        "A datum is therefore a design decision as much as a drawing one. It states which feature locates the part in use or in manufacture, and that choice determines what the tolerances on every other feature actually mean in practice, at the machine and at inspection.",
        "Where datums are chosen carelessly, the drawing is internally consistent and externally unusable. It passes every check a designer applies to it and fails at the first measurement, because the measurement has to begin somewhere and the drawing did not say where.",
      ],
      items: [
        "A tolerance needs a reference",
        "The datum reflects how the part is located",
        "An unstated datum fails at inspection",
      ],
    },
    {
      heading: "Tolerances and the difference between precise and accurate",
      body: "A tolerance states acceptable variation, and a tight tolerance is a cost rather than an improvement unless the function needs it.",
      paragraphs: [
        "Every tolerance on a drawing is a promise about what the process must achieve. Tightening one does not make the part better; it makes the part more expensive and may make it unmakeable, and the drawing does not say which of those has happened.",
        "The distinction between precision and accuracy is useful here. A tight tolerance demands a consistent process; it does not by itself ensure the dimension is the right one. A part can be made consistently to a wrong value, and the drawing will have been met.",
        "This is why tolerances belong to the function rather than to habit. A dimension that carries load needs a tolerance derived from what it must do, and a dimension that is merely convenient needs no more than the default, and the drawing should reflect the difference.",
      ],
      items: [
        "A tolerance is a promise to the process",
        "Tighter is not better, only costlier",
        "Consistency does not imply correctness",
        "Derive tolerances from function",
      ],
    },
    {
      heading: "Notes, and the requirement that has no symbol",
      body: "Not every requirement has a geometric symbol, so notes carry a substantial part of the drawing's instruction.",
      paragraphs: [
        "Heat treatment, surface treatment, edge condition, marking and testing requirements often have no standard symbol and are written as notes. They are requirements in exactly the sense a dimension is, and they are enforceable in the same way.",
        "The risk with notes is that they are prose, and prose is easier to write ambiguously than a dimension is. A note that says a surface should be smooth has stated a preference rather than a requirement, and an inspector cannot accept or reject a part against a preference.",
        "A note should therefore be as specific as a dimension: what is required, over what extent, and to what standard or acceptance criterion. That level of care is unusual in practice, which is why notes are where drawings most often fail quietly rather than loudly.",
      ],
      items: [
        "Many requirements have no symbol",
        "A note is a requirement, not a remark",
        "Preferences cannot be inspected",
        "Notes need extent and criteria",
      ],
    },
    {
      heading: "Revisions: the drawing that changed",
      body: "A drawing has a history, and a revision that is not recorded is a drawing two people can disagree about while both are right.",
      paragraphs: [
        "When a drawing changes, the change has a reason and the reason has a date. Recording both is what allows a part made last month to be compared with a part made this month and the difference explained rather than discovered.",
        "A revision block is not administrative. It is the record that makes a drawing a controlled document rather than a file, and it is what lets a supplier know whether the drawing they hold is the one currently in force or an earlier one.",
        "The failure mode is a drawing edited in place. The shape on the page is current, the revision marker is stale, and the two facts are inconsistent in a way that surfaces only when someone manufactures to the version they were given rather than the version that exists.",
      ],
      items: [
        "Every change has a reason and a date",
        "The revision makes a drawing controlled",
        "Editing in place breaks the record",
        "Suppliers need to know which version governs",
      ],
    },
    {
      heading: "Drawing and model: which one governs",
      body: "When a model and a drawing disagree, the disagreement has to be resolved by a stated rule rather than by preference.",
      paragraphs: [
        "A drawing and a model of the same part are two representations, and they can drift apart. The model is edited and the drawing is not regenerated, or the drawing is annotated and the model is not updated, and now there are two versions of the requirement.",
        "A rule is needed for which one wins. Some organisations treat the model as the authority and the drawing as derived; others reverse the two. Either rule works when it is stated, and neither works when it is assumed, because the assumption is not shared.",
        "The rule also has to cover partial disagreement. A dimension on the drawing that is absent from the model, or a note on the drawing with no counterpart in the model, is a requirement that exists in one place only and will be lost by whichever process ignores it.",
      ],
      items: [
        "Two representations can drift apart",
        "A governing rule has to be stated",
        "Partial disagreement is the harder case",
      ],
    },
    {
      heading: "The drawing as a check sheet",
      body: "A drawing complete enough to make a part from is also the document an inspector works from, and that second use tests it harder.",
      paragraphs: [
        "Making a part requires reading the drawing once and understanding it. Checking a part requires reading it many times and measuring against every stated requirement, so a drawing that was merely understandable becomes difficult when it has to be exhaustive.",
        "This is where an omission shows up. A missing datum, a note without a criterion, a tolerance that cannot be measured on the finished part: each is tolerable while making and fatal while inspecting, because inspection has to produce a decision on every stated requirement and cannot fall back on judgement.",
        "Designing for inspection is therefore part of designing the drawing. A requirement that cannot be measured on a finished part is not a requirement that can be enforced, however clearly it is written, and an unenforceable requirement is a gap in the contract.",
      ],
      items: [
        "Inspection reads the drawing exhaustively",
        "Omissions surface at inspection",
        "An unmeasurable requirement cannot be enforced",
        "Design the drawing for its second use",
      ],
    },
    {
      heading: "What a drawing guide would have to state",
      body: "A published drawing guide would have to describe the drawing set, the conventions it follows and the limits of what it guarantees.",
      paragraphs: [
        "The guide would be specific about the release and platform it applies to. It would state which standard or convention the output follows, which projections and section styles are supported, and how a revision is recorded and surfaced to whoever receives the drawing.",
        "It would describe how dimensions and tolerances are placed, whether datums are supported and how they are represented, and how notes are attached to a view or to the sheet. It would say how a drawing and a model are kept consistent, and which one governs when they differ.",
        "It would also state what is not guaranteed. Whether a drawing is complete, whether every requirement is measurable, and whether the output conforms to any particular standard are questions a reader must be able to answer, and a release would have to fix the behaviour first.",
      ],
      items: [
        "Release and platform named",
        "Conventions and standard stated",
        "Dimension and datum handling described",
        "Model-and-drawing rule stated",
        "What is not guaranteed stated",
      ],
    },
    {
      heading: "Where drawings lead next",
      body: "The routes below connect the drawing to the model it specifies, the preparation that makes the part and the evidence position that governs the description.",
      paragraphs: [
        "A drawing specifies a part that a model defines, so the geometry article is the natural next read. Manufacturing preparation is the other direction, because a drawing and a machine program are two expressions of the same requirement, read by two different audiences.",
        "Assemblies are worth revisiting alongside drawings, because an interface between two parts is specified on both drawings and is enforced by neither one alone when the two do not agree, and the disagreement may not be noticed until the parts meet.",
        "The links below are the next step rather than a directory. They lead to the model a drawing specifies, the preparation it feeds, and the pages that state what may be claimed about drawing output today, before any release has fixed its conventions.",
      ],
      links: [
        ["Geometry and modelling", "/docs/engineering/geometry/"],
        ["Manufacturing preparation", "/docs/engineering/cam/"],
        ["Assemblies", "/docs/engineering/assemblies/"],
        ["Claim status", "/docs/evidence/claim-status/"],
      ],
    },
  ],
};

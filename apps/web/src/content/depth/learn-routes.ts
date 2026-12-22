/**
 * Depth content for the Learn hub, the course catalogue, the learning-path
 * index and the four foundation lessons.
 *
 * Seven routes — /learn/, /learn/courses/, /learn/paths/ and the four
 * /learn/foundations/ lessons — carried the shortest copy on the site. The
 * three hub routes were template stubs of three sections, and the four lessons
 * were authored pages that stopped at a single worked example each. This file
 * extends both without repeating either: the hubs gain the reasoning behind
 * the curriculum, and each lesson gains the conversion work, the second worked
 * case, the practice set and the boundary statement that a lesson needs.
 *
 * Claim discipline is the same as the rest of the site. Learn is an
 * educational preview. It teaches a method, and it is not a validated
 * engineering result, a solver output, a measurement, an inspection decision
 * or an approval. Every worked example here is labelled illustrative and its
 * arithmetic is written out so a reader can check it by hand. No course,
 * accreditation, credential, progress record, cohort figure, completion rate
 * or institution relationship is claimed anywhere in this file, and no
 * Android or iOS build is described as available.
 */
import type { PageContent } from "../types";

export const learnRoutesDepth: PageContent[] = [
  {
    path: "/learn/",
    title: "How a Learn lesson is built, and how to work through one.",
    eyebrow: "Learn · Method, sequence and checking an answer",
    description:
      "The four-part pattern behind every Learn lesson, why estimation comes before precision, how the four foundation lessons depend on one another, and the checks that catch an arithmetic error.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "How a lesson here is built",
        body: "Every lesson in Learn follows one four-part pattern: a concept, a worked example with its units attached, a practice case, and a check that ends by naming a boundary. This page describes that pattern and how to use it.",
        paragraphs: [
          "The concept comes first, because a number with no idea behind it cannot be checked. A learner who understands that density turns a volume into a mass can judge whether a result is plausible; a learner who has memorised one answer cannot. The concept sections are therefore light on formulae and explicit about what each quantity is doing.",
          "The worked example always carries its units from line to line. A length is in millimetres, a volume in cubic millimetres or cubic metres, a mass in kilograms. When a unit cancels, the cancellation is the visible evidence that the step was the right one, and a reader can watch it happen rather than take it on trust.",
          "The practice case repeats the method with different numbers, so the learner has to reproduce the reasoning instead of recognising an answer. Practice cases are deliberately short. A case that takes twenty minutes is one a learner postpones; a case that takes three minutes is one they actually attempt.",
          "The check is the step most teaching material omits. Each lesson asks what happens if an input changes, which assumptions were made, and what the arithmetic leaves out. That is where a learner learns to separate a calculation that is arithmetically correct from a result that is safe to rely on.",
        ],
      },
      {
        heading: "Why estimation comes before precision",
        body: "Learn starts with estimation because an estimate is what tells a learner whether a later precise answer is even in the right region.",
        paragraphs: [
          "An estimate is arithmetic done with round numbers on purpose. A block of 100 by 50 by 20 millimetres is 0.0001 cubic metres, which is a tenth of a litre, and at roughly eight kilograms per litre that is about 0.8 kilograms. Every number in that chain is approximate, and the result is still useful enough to act on.",
          "Estimation fails gracefully. If a learner estimates 0.8 kilograms and a careful calculation returns 0.785, the two agree and confidence rises. If the careful calculation returns 78 kilograms, the estimate has already made the error visible, before anyone acted on the number or ordered any material.",
          "Precision without estimation fails quietly, because a decimal-point error produces a figure that looks exactly as confident as a correct one. A mass written as 0.785 kilograms and one written as 7.85 kilograms are formatted identically, and only a sense of scale separates the correct value from the wrong one.",
          "This is why the first foundations lesson asks for an estimate of mass rather than a measured mass. The arithmetic is small enough to check by hand, and the habit it builds — asking whether an answer could possibly be right — transfers to every later calculation a learner attempts.",
        ],
      },
      {
        heading: "The four foundation lessons, and the order they sit in",
        body: "The four published lessons are sequenced so that each one supplies something the next one needs. The order is a dependency chain rather than a ranking of difficulty.",
        paragraphs: [
          "Units and estimation comes first because nothing else can be read without it. The lesson converts a volume into a mass and then asks what the estimate omits. A learner who cannot keep millimetres and metres apart will misread every later calculation, so this is the place to fix that habit rather than a later one.",
          "Coordinates and clearance comes second because it moves from a quantity to a position. A coordinate is meaningless without a stated origin and axis directions, and edge distance is a subtraction that only works once the datum is fixed. The lesson teaches the datum habit before it teaches the arithmetic.",
          "Mass and weight comes third because it revisits the first lesson's mass and turns it into a force. The distinction between a kilogram and a newton is one of the most common confusions in workshop arithmetic, and it is easier to address once a learner has already handled mass as a physical quantity.",
          "Tolerance range comes last because it adds uncertainty to dimensions the earlier lessons treated as exact. By the time a learner reads a nominal size with a plus-or-minus value attached, they already know that a dimension is a statement about an object rather than a property of the object itself.",
        ],
      },
      {
        heading: "A method for working through any lesson",
        body: "The lessons can be read in order or picked up individually, but a consistent method makes either approach work. The steps below are the ones the lessons themselves are built around.",
        items: [
          "Write the quantity you want, with its unit, before doing any arithmetic",
          "List the inputs you were given and the inputs you had to assume",
          "Estimate the answer with round numbers before calculating it exactly",
          "Carry units through every line and cancel them deliberately",
          "Compare the exact answer against the estimate and explain any gap",
          "Name what the calculation leaves out before using the number",
        ],
        paragraphs: [
          "Writing the target quantity and its unit first sounds trivial and is not. A learner who begins by deciding that the answer is a mass in kilograms has already ruled out a whole class of errors, because a volume or a length appearing in the final line is immediately visible as wrong.",
          "Separating given inputs from assumed ones is the step that keeps an exercise honest. In the first lesson the dimensions are given and the density is assumed. A reader who marks that difference knows exactly which number to revisit when the answer starts to matter.",
          "Estimating before calculating is what makes the exact answer checkable. Without an estimate a learner has nothing to compare against and tends to accept whatever the calculator returns. With one, a decimal error announces itself before it reaches a drawing or an order.",
          "The last step, naming what the calculation omits, is the one that connects these lessons to real work. Every example on this site is illustrative, and the boundary sentence is what keeps an illustrative number from being read as an engineering result.",
        ],
      },
      {
        heading: "How to check an answer you have produced",
        body: "Checking is a set of specific habits rather than a feeling that an answer looks right. The four checks below catch most arithmetic errors in the foundations material.",
        paragraphs: [
          "The unit check follows the units through the calculation and confirms that they cancel to the unit you predicted. A mass divided by a volume gives a density, not a mass. If the final unit is not the one you wanted, the fault is in the arithmetic rather than in the rounding, and no amount of decimal care will repair it.",
          "The scale check asks whether the answer is the right size. A steel block the size of a shoebox is a few kilograms, not a few grams and not a few tonnes. Comparing an answer to a physical object of similar size is faster than re-deriving the calculation from the start.",
          "The proportional check asks what happens when one input doubles. Doubling a thickness doubles a volume and therefore a mass, so a result that rises by only ten percent when an input doubles contains an error somewhere. Proportionality is a strong property and an easily tested one.",
          "The extreme check pushes an input to an unrealistic value and asks whether the formula still behaves sensibly. If a formula returns a negative mass, or a mass that grows without limit as a dimension shrinks towards zero, then either the model or the transcription of it is wrong.",
        ],
      },
      {
        heading: "Misconceptions the lessons are written to catch",
        body: "Several errors recur often enough that the lessons address them directly. Naming them here lets a learner watch for them while reading rather than after making them.",
        items: [
          "Treating a kilogram as a unit of force, so that a mass and a weight are added together",
          "Reading a coordinate as a distance when no origin or axis direction has been stated",
          "Subtracting a diameter instead of a radius when finding the material beside a hole",
          "Reading a tolerance as a target rather than as the boundary of an acceptable range",
          "Assuming a density is a fixed constant for a material rather than a typical working value",
          "Quoting an illustrative figure as though it were a measured result",
        ],
        paragraphs: [
          "The first two are the most damaging because they are invisible in a finished calculation. A coordinate without a datum produces a number that looks precise, and a mass added to a force produces a total in the wrong unit, and neither error announces itself without a deliberate check.",
          "The density misconception is subtler. Steel is often quoted at about 7,850 kilograms per cubic metre, and that is a useful working value rather than a property of every piece of steel. Alloy, porosity and grade move it, which is why the first lesson tells a reader to record the value they actually used.",
          "The last item is a boundary rather than an arithmetic error, and it is the one this site cares about most. An illustrative number quoted often enough starts to read like a measurement, and keeping the label attached to it is the discipline that prevents a teaching figure from becoming a false claim.",
          "Each of these appears in a lesson because a learner met it, not because it was invented to fill a section. The lessons are short, so a misconception earns its place only when it changes how a reader should work through the material.",
        ],
      },
      {
        heading: "Practice without an assessment",
        body: "Learn sets practice cases and does not mark them. There is no score, no progress record and no certificate, and the reasons for that are practical rather than modest.",
        paragraphs: [
          "A practice case is useful because attempting it exposes whether the method was understood. That benefit belongs to the learner and does not require a marker. A learner who works a case and then compares their working against the published arithmetic has done the useful part already.",
          "Marking would require an assessment scheme, a reviewer and a record, and each of those is a separate commitment that this educational preview does not make. Claiming a score without a scheme behind it would be worse than offering none, because it would imply a judgement that had never been made.",
          "Self-checking has a known weakness: a learner may mark their own work leniently, especially on the step they found hardest. The lessons reduce that risk by publishing the full arithmetic for each practice case, so the comparison is against a written method rather than against an impression of effort.",
          "No progress is stored and none is reported to anyone. A learner who wants a record keeps their own, and the lessons are written so that the working — not only the final answer — is the part worth keeping and revisiting later.",
        ],
      },
      {
        heading: "How the library grows, and what published means here",
        body: "Learn grows one lesson at a time, and a topic becomes a lesson only when it meets the four-part pattern described above. A track name is not a lesson.",
        paragraphs: [
          "A topic is published when it has a concept, a worked example with units, a practice case, a check and a stated boundary. Until all five exist the topic is a direction rather than material, and the learning paths page shows it as a direction rather than listing it as available.",
          "That rule explains why the foundation track has four complete lessons and the other tracks have fewer. The tracks with fewer lessons are areas the library intends to cover, and describing them as available before their lessons exist would be exactly the kind of claim this site avoids.",
          "Growth is reviewed rather than automatic. A lesson is checked for arithmetic before publication, because a wrong worked answer is worse than a missing one: a reader has no way to tell that an error was unintentional, and the method looks discredited along with the number.",
          "Nothing on this page promises a schedule. Lessons are added when they are ready, and a track that holds one lesson today may hold several later without any of that being owed to a reader in the present.",
        ],
      },
      {
        heading:
          "What Learn does not teach, and what this page does not establish",
        body: "Learn teaches methods and arithmetic. It does not teach design approval, and no lesson on this site is a validated engineering result.",
        paragraphs: [
          "It does not establish that any example was measured, tested or approved. Every worked figure in Learn is illustrative, chosen to make a method visible rather than recorded from a real job or taken from a real part.",
          "It does not establish that a learner who completes the lessons is competent to design, inspect or approve anything. The lessons build understanding of concepts; competence in a real role depends on supervised practice, the applicable standards and accountable review by someone qualified to give it.",
          "It does not establish any course, qualification, accreditation or credential, and it does not record progress for any learner. Those are separate directions with their own requirements, and none of them is offered through these lessons or promised for a future date.",
          "It does not establish that any product is available. The lessons are static web pages, and no lesson depends on installing or running any ZylForge software in order to be completed.",
        ],
        links: [
          [
            "Start the first foundations lesson",
            "/learn/foundations/units-and-estimation/",
          ],
          ["See the eight learning tracks", "/learn/paths/"],
          ["Course status and what a course requires", "/learn/courses/"],
          ["Browse the published resource library", "/resources/"],
        ],
      },
    ],
  },
  {
    path: "/learn/courses/",
    title: "Why no course is offered here yet, and what one would require.",
    eyebrow: "Learn · Course status and what a course requires",
    description:
      "What separates a course from a lesson and a learning path, what a course would have to contain before it could be called available, and why no accreditation, progress record or certificate is claimed.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "What a course would have to be",
        body: "A course is more than a group of lessons with a shared subject. It is a sequence with stated prerequisites, stated outcomes, exercises, a way to check work and a review that confirms the sequence holds together.",
        paragraphs: [
          "The sequence is the first requirement. A course has an order that a learner is expected to follow, and each lesson has to assume only what the earlier lessons established. A collection of good lessons in an arbitrary order is a library, not a course, and treating the two as the same thing is the most common way a catalogue overstates itself.",
          "Prerequisites are the second requirement. A course should say what a learner must already be able to do before starting, in terms that can be checked. Writing that a course assumes basic mathematics says almost nothing; writing that it assumes a learner can convert millimetres to metres and cancel units says something a reader can act on.",
          "Outcomes are the third. A course should state what a learner will be able to do at the end, and each outcome should be testable by a task. An outcome that cannot be demonstrated by a piece of work is a description of a topic rather than of a learner's capability.",
          "The review is the fourth and the one most often skipped. Someone has to read the sequence from start to finish, check that every worked answer is correct and confirm that the exercises actually test the stated outcomes. Without that pass, a course is a draft with a title.",
        ],
      },
      {
        heading: "Why no course is offered here yet",
        body: "This site publishes lessons and an honest catalogue, and it does not yet publish a course. The gap is not a page that has not been written; it is a sequence that has not been built and reviewed.",
        paragraphs: [
          "The four foundation lessons are complete as individual pieces. Each has a concept, a worked example with units, a practice case and a boundary. What they do not yet form is a reviewed sequence with stated entry requirements and outcomes, which is the additional structure a course needs on top of finished lessons.",
          "The other tracks in the learning map are directions rather than sequences. Several of them point at orientation guides rather than at lessons, and a guide that explains a concept is a different object from a lesson that teaches a method and sets practice on it. Neither substitutes for the other.",
          "There is also a review question that a course forces and a lesson does not. A lesson can stand alone, so an error in it is contained. A course builds on itself, so an error in an early lesson propagates into everything that follows, which raises the cost of getting the arithmetic right before publishing rather than afterwards.",
          "The honest description of the present state is therefore narrow. Learn offers a small set of standalone lessons and a map of where the material is intended to go. It does not offer a course, and it does not name a date on which one will exist.",
        ],
      },
      {
        heading: "Course, path and lesson are three different things",
        body: "The three words are used loosely in most catalogues, and keeping them apart is what allows this page to describe its own state accurately.",
        paragraphs: [
          "A lesson is a single unit of teaching with one idea, one worked example, one practice case and one boundary. It is self-contained, and a reader can begin and finish it without anything else. The four foundations lessons are lessons in this sense.",
          "A path is an ordering of topics within a subject, showing what a learner would meet first and what depends on what. A path is a map rather than material: it tells a reader where a subject goes without necessarily supplying the lessons for every point on the route.",
          "A course is a path that has been built out into reviewed material with entry requirements, stated outcomes, exercises and a check on each stage. It is the most demanding of the three, and it is the only one that implies a commitment to a learner's progress through a defined sequence.",
          "Keeping the words separate matters because a catalogue that uses them interchangeably implies courses wherever it lists paths. This site lists a path, publishes some lessons on it, and says plainly that the courses are not built. That is a smaller claim than the vocabulary usually carries, and it is the accurate one.",
        ],
      },
      {
        heading: "Prerequisites, and what they actually assert",
        body: "A prerequisite is a claim about what a learner needs, and a useful one is written so that a reader can test themselves against it before starting rather than after.",
        paragraphs: [
          "A prerequisite should be phrased as a capability rather than a qualification. Saying that a lesson assumes the reader can multiply lengths to obtain a volume is checkable in a minute. Saying that it assumes prior study of mathematics is not checkable at all, because the phrase covers too wide a range to mean anything.",
          "Within the foundation lessons the prerequisites are small and explicit. The units lesson assumes only that a reader can multiply and divide and that a millimetre is a length. The tolerance lesson assumes the earlier lessons, because a range of acceptable values is easier to read once a single value is understood as a statement about an object.",
          "For a course, the prerequisites would need to be collected in one place and stated before the sequence begins. A learner who discovers halfway through that a course assumed a skill they do not have has wasted their time, and the fault in that case lies with the course description rather than with the learner.",
          "No prerequisite list for a course exists on this site, because no course exists. The prerequisites that do exist belong to individual lessons and are stated inside them, which is enough for a standalone lesson and not enough for a sequence.",
        ],
      },
      {
        heading: "How a learning outcome would be written and checked",
        body: "An outcome describes what a learner will be able to do, and it earns its place only if a task can demonstrate it. Writing outcomes as topics rather than capabilities is the usual failure.",
        paragraphs: [
          "A capability outcome reads as a verb applied to an object: convert a volume in cubic millimetres to cubic metres, or calculate the material between a hole and a plate edge. A topic outcome reads as a noun: units, coordinates, tolerances. The first can be tested by asking a learner to do it, and the second cannot.",
          "Each capability outcome needs a task that demonstrates it and a stated standard for the demonstration. If the standard is a correct answer with units and a stated assumption, a marker can apply it. If the standard is an impression that the learner understood, the outcome is not testable and belongs in a description rather than in an outcome list.",
          "The tasks also need to be checked against the lessons that precede them. An outcome that requires a skill no earlier lesson taught is a gap in the sequence, and an outcome that is already met before the course begins is not an outcome of the course at all.",
          "No outcome list is published here, because there is no course for one to belong to. The four lessons each carry an implicit outcome — the practice case is what demonstrates it — and those implicit outcomes are the raw material a future course would be built from.",
        ],
      },
      {
        heading: "Why there is no progress record, score or certificate",
        body: "This site does not track a learner, does not score their work and does not issue a certificate. Each of those is a real commitment, and none of them has been made.",
        paragraphs: [
          "Progress tracking requires a learner identity, stored history and a policy covering what is kept and for how long. The lessons here are static pages with no account and no session, so there is nothing to record progress against and no reason to introduce the machinery that would be needed to record it.",
          "Scoring requires an assessment scheme and a marker. A practice case with a published answer allows a learner to check their own work, which is useful, but self-checking is not marking. Presenting a self-check as a score would imply a judgement by the site that the site has not made.",
          "A certificate is a claim about a learner, made by an organisation, that another party may rely on. Issuing one honestly would require a defined curriculum, an assessment, a record of the assessment and an accountable person prepared to stand behind the result. None of that exists here, and a certificate without it would be a piece of paper with no meaning behind it.",
          "The practical position is stated plainly: no progress is recorded, no work is scored and no credential is issued. A learner who wants a record of their study keeps their own, which is honest and also entirely within their control.",
        ],
      },
      {
        heading: "Accreditation and qualification, and why neither is claimed",
        body: "Accreditation is a decision made by a body outside this site about a course it has assessed. No such assessment has taken place, so no accreditation exists to claim.",
        paragraphs: [
          "Accreditation would require a defined course, a curriculum, an assessment regime, evidence of delivery and a review by an awarding or regulatory body against its own criteria. Each of those steps belongs to the accrediting body as much as to the provider, and none of them has been taken.",
          "A qualification is a related but separate claim. It describes what a learner holds after completing an assessed programme, and it is meaningful only when the assessment and the awarding body both exist. Learn issues nothing of the kind, and it should not be read as a step towards one.",
          "The absence is stated here rather than left to inference because the vocabulary of learning is full of borrowed authority. A word like course or module sounds like part of a formal programme even when it describes a single web page. This page uses the plain words and says what does not exist alongside them.",
          "If accreditation were ever pursued, it would be a decision with its own record, its own scope and its own date, and it would be described on this page with the body named. Until that happens, the accurate statement is that Learn is an educational preview with no accredited offering.",
        ],
      },
      {
        heading: "Building your own sequence from the published library",
        body: "A learner who wants a sequence now can assemble one from what is published. The site does not offer a course, but the lessons are ordered well enough to be followed in a sensible way.",
        paragraphs: [
          "The natural sequence is the one the foundation track already implies. Begin with units and estimation, because it establishes the habit of carrying units and checking scale. Move to coordinates and clearance, which introduces the datum. Then read mass and weight, which turns a mass into a force, and finish with tolerance range, which adds uncertainty to a dimension.",
          "Beyond the foundation lessons, the orientation guides widen the picture rather than teaching a method. The concepts guide covers requirements and review, the geometry guide covers modelling and coordinate systems, and the analysis guide covers loads and interpretation. They are reading rather than practice, and they are useful in that role.",
          "A learner building a sequence should keep the practice cases in it. Reading a lesson and working its practice case are different activities, and only the second reveals whether the method has been understood. A sequence made only of reading is a reading list rather than a course of study.",
          "The library page collects what is published and marks each item with its kind and its status, which is the closest thing on this site to a catalogue of study material. What it does not do is present itself as a course, and a reader assembling their own sequence should treat it as a shelf rather than as a syllabus.",
        ],
        links: [
          [
            "Start the first foundations lesson",
            "/learn/foundations/units-and-estimation/",
          ],
          ["See the eight learning tracks", "/learn/paths/"],
          ["Browse the published resource library", "/resources/"],
          ["Return to the Learn hub", "/learn/"],
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a course status and the requirements a course would have to meet. It does not establish that any course exists.",
        paragraphs: [
          "It does not establish that Learn offers a course, a module, a syllabus or an assessed programme. The material published here is a small set of standalone lessons, and a lesson is not a course however it is grouped.",
          "It does not establish any accreditation, qualification, certificate, credential or completion record, and it does not establish that any is being prepared or applied for. No awarding body has been involved and no assessment regime exists.",
          "It does not establish a learner count, an enrolment figure, a completion rate or a satisfaction measure. No learners are tracked, so no such figure could be produced even in principle, and none is implied by anything on this page.",
          "It does not establish that a course will be published, or when one might be. A course requires a reviewed sequence with stated prerequisites and outcomes, and that work has not been done and is not promised here.",
        ],
      },
    ],
  },
  {
    path: "/learn/paths/",
    title:
      "Eight tracks, one published foundation, and how to read the difference.",
    eyebrow: "Learn · Tracks, prerequisites and publication status",
    description:
      "How the eight learning tracks relate to one another, what a prerequisite really asserts, how to read a track's publication status, and how to choose a starting point from a goal rather than a title.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "What the eight tracks are, and what they are not",
        body: "The tracks are subject areas that Learn intends to cover, ordered from foundations outward. They are a map of a subject, not a list of available courses.",
        paragraphs: [
          "A track groups topics that belong together. Foundations covers units, measurement, coordinates and tolerance. Manufacturing preparation covers stock, process choice and drawings. Software for engineers covers repositories, tests and evidence. The grouping is a statement about the shape of the subject rather than about what has been built.",
          "What the tracks are not is a set of available courses. Only the foundation track holds a group of complete worked lessons. The others hold orientation guides, published references or nothing yet, and their presence on a map does not change that.",
          "The distinction matters for a reader deciding where to spend an afternoon. A track labelled as published guides offers reading. A track labelled as a direction offers a promise about a subject area and no material yet. Reading the status beside each track is the fastest way to tell which is which.",
          "The map is deliberately honest about the difference rather than uniform in appearance. A uniform grid of track names would imply that each holds the same kind of content, which would be false, so each track carries its own status line and its own list of what actually exists.",
        ],
      },
      {
        heading: "How the tracks depend on one another",
        body: "The tracks are not parallel; several of them assume the foundation material. Reading a later track without the earlier one is possible but harder, and the map is arranged to make that visible.",
        paragraphs: [
          "Foundations underpins everything that follows. Design reasoning assumes a learner can read a dimension and understand that it carries a unit. Digital geometry assumes a coordinate system is meaningful. Analysis literacy assumes a force can be distinguished from a mass. None of those assumptions is safe without the first track.",
          "Manufacturing preparation sits downstream of design reasoning. Choosing stock and process depends on knowing what the part must do and how it will be checked, which is the subject of the design track. A learner who begins with process choice before requirements tends to learn procedures without the reasoning that selects between them.",
          "Software for engineers and practice and projects are the most independent of the eight. A reader interested in how engineering work is recorded can start there without the foundations, provided they accept that the examples assume the vocabulary of the earlier tracks when it appears.",
          "The educators and institutions track is a direction about who Learn is for rather than a subject to be studied. It belongs on the map because it describes an audience, and it should not be read as a sequence a learner follows.",
        ],
      },
      {
        heading: "Reading a track's status honestly",
        body: "Each track carries a status that describes the material behind it. The statuses are not decoration, and they are the single most useful line on the map.",
        paragraphs: [
          "A track described as having complete worked lessons holds lessons that meet the four-part pattern: concept, worked example with units, practice and boundary. That is the strongest status on the map, and it is currently held by one track only.",
          "A track described as published guides holds orientation material. A guide explains a subject and its vocabulary, and it does not set practice or supply a worked answer to check. It is useful reading and it is a different object from a lesson, which is why it carries a different status.",
          "A track described as coming online holds a direction and no published material yet. The phrase is a description of intent, and a reader should treat it as a note about where the library is going rather than as a schedule or a commitment.",
          "The statuses are written beside each track rather than collected in a legend, so that a reader cannot read the grid without meeting them. A map that lists eight subjects and hides their statuses invites a reader to assume the most generous reading of all eight.",
        ],
      },
      {
        heading:
          "Why the foundation track is the only one with complete lessons",
        body: "The foundation track holds four finished lessons because the material it covers can be taught with arithmetic a reader can check by hand, and that is the standard a lesson has to meet.",
        paragraphs: [
          "A lesson needs a worked example whose arithmetic a reader can follow and verify. Units, coordinates, mass and tolerance are all subjects where that is possible: the numbers are small, the units cancel visibly and the answer can be checked with a calculator in under a minute. That is what makes them suitable as the first lessons.",
          "Later tracks contain material that is harder to teach the same way. A lesson on analysis literacy would involve loads, boundary conditions and convergence, and an honest worked example would need a model, a solver and a validation step. Teaching that without overstating it is a larger task than teaching a volume-to-mass conversion.",
          "There is also a review cost. Every worked answer in a lesson has to be checked before publication, and the checking is done by hand rather than by a build step. A track of ten lessons carries ten times that cost, which is one reason the library grows a lesson at a time rather than a track at a time.",
          "The result is a deliberate imbalance. One track is well served and seven are thin, and the map says so. Spreading the same effort across eight tracks would have produced eight thin tracks, which would have looked more complete and taught less.",
        ],
      },
      {
        heading: "Prerequisites between tracks, not just within one",
        body: "A prerequisite usually describes what comes before a lesson. On a map of tracks it also describes what comes before a track, and that is the more useful reading.",
        paragraphs: [
          "The foundation track has no prerequisite beyond basic arithmetic. It is the entry point, and a reader who can multiply, divide and keep units straight can begin it today. The first lesson deliberately starts with a rectangular block because the geometry adds no difficulty of its own.",
          "Every other track assumes at least part of the foundation. A reader entering design reasoning should be able to read a dimension with a unit and understand that a coordinate needs a datum. Those two capabilities come from the first two foundation lessons, and a reader without them will find the guides harder than they need to be.",
          "The prerequisite relationship is directional. Nothing in the foundation track assumes the later tracks, which is what makes it a foundation rather than one subject among eight. A track that assumed material from another track without saying so would be a defect in the map, and the map is written to avoid it.",
          "Where a track has no meaningful prerequisite, that is worth stating too. Software for engineers can be read on its own by someone interested in how work is recorded, and saying so tells that reader they do not need to work through the foundation lessons first.",
        ],
      },
      {
        heading: "Choosing a starting point from a goal",
        body: "A reader usually arrives with a goal rather than a subject. The map is more useful when it is read backwards from what the reader wants to be able to do.",
        paragraphs: [
          "A reader who wants to estimate material quantities before ordering should start with the units lesson. It teaches the volume-to-mass conversion and the habit of checking scale, which is exactly the arithmetic that a first estimate needs, and it needs nothing before it.",
          "A reader who wants to place a feature on a plate and confirm it has enough material around it should read coordinates and clearance. That lesson takes the datum habit as its subject and works the edge-distance arithmetic twice, so a reader who follows it can repeat the method on their own plate.",
          "A reader who wants to understand a lifting or handling question should read mass and weight before anything else, because the distinction between a mass in kilograms and a force in newtons is the point at which most confusion begins. The lesson builds that distinction and then shows it applied to a plate.",
          "A reader who wants to read a drawing's dimensions correctly should read tolerance range last, once the earlier lessons have made a dimension feel like a statement about an object. Reading a plus-or-minus callout before that point tends to produce a search for the one true value, which is the opposite of what the notation means.",
        ],
      },
      {
        heading: "What a path is not: syllabus, course and catalogue",
        body: "Three other words are often used where path would be more accurate, and each of them claims more than a map of subjects can support.",
        paragraphs: [
          "A syllabus is a document for a taught programme. It sets out what will be covered, in what order, with what assessment and over what period. A path on this site sets out an order of topics and nothing else; it has no assessment, no timetable and no taught delivery behind it.",
          "A course is a path built out into reviewed material with prerequisites and outcomes. The foundation track is the closest thing here to a course, and even it is a set of standalone lessons rather than a sequence with stated entry requirements and a demonstrated outcome for each stage.",
          "A catalogue is a list of what is available to study. The resource library is closer to a catalogue than the paths page is, because it lists published items with their kind and status. The paths page is a map, and a map that is mistaken for a catalogue will always look emptier than a reader expected.",
          "Keeping the words straight is not pedantry. Each of the three borrowed words carries an implication about delivery, assessment or availability, and a page that accepts those implications without meeting them is overstating itself in vocabulary rather than in numbers.",
        ],
      },
      {
        heading: "How a track grows, and what triggers a new lesson",
        body: "A track grows when a topic inside it is ready to become a lesson. Readiness has a definition, and the definition is the same for every track.",
        paragraphs: [
          "A topic is ready when its concept can be stated in a short paragraph, when a worked example with units can be built whose arithmetic a reader can check by hand, when a practice case can be set that tests the same method with different numbers, and when the boundary of the example can be stated without the example collapsing.",
          "The arithmetic has to be checkable, and that is a real constraint rather than a stylistic one. A topic whose worked example depends on a model, a solver or a measurement cannot be taught the same way, because a reader has no way to verify the answer and must take it on trust, which is the opposite of what these lessons are for.",
          "The review step is the last gate. A lesson is checked for arithmetic before publication, and a topic that fails the check returns to being a direction rather than becoming material. That is why the map sometimes shows a topic as coming online for a long time without a lesson appearing beside it.",
          "Nothing here sets a rate. A track may gain a lesson next month or not for a long while, and the map will show the change when it happens rather than announce it in advance.",
        ],
        links: [
          [
            "Start the first foundations lesson",
            "/learn/foundations/units-and-estimation/",
          ],
          ["Course status and what a course requires", "/learn/courses/"],
          ["Return to the Learn hub", "/learn/"],
          ["Browse the published resource library", "/resources/"],
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a map of subject areas and the status of each. It does not establish that the tracks are courses, that they are complete, or that any of them will be finished.",
        paragraphs: [
          "It does not establish that eight courses exist. One track holds complete worked lessons, several hold orientation reading, and others hold a direction and no material. The count of tracks is not a count of offerings.",
          "It does not establish prerequisites as requirements in any formal sense. The dependency between tracks is a description of what makes the material easier to follow, not an enforced entry condition, because nothing here is assessed or gated.",
          "It does not establish a schedule for the tracks that are thin. A track described as coming online is a statement of intent, and no date, order or commitment is implied by the phrase or by anything else on this page.",
          "It does not establish that following the map in order produces any qualification, competence or recognition. The tracks organise reading and practice; they do not certify what a learner has done.",
        ],
      },
    ],
  },
  {
    path: "/learn/foundations/units-and-estimation/",
    title: "Units, volume and mass: converting, estimating and checking.",
    eyebrow: "Learn · Foundations · Units, conversion and estimation",
    description:
      "How to convert length, area and volume without losing a factor, how to turn a volume into a mass, and how to check an estimate with rounding, order-of-magnitude anchors and a second worked case.",
    status: "PREVIEW",
    action: "/learn/foundations/coordinates-and-clearance/",
    sections: [
      {
        heading: "What this lesson adds to the first estimate",
        body: "The earlier part of this lesson takes one steel block through a volume and a mass. This page extends that method: converting between units, estimating without a calculator, working a shape that is not a block, and stating what the estimate leaves out.",
        paragraphs: [
          "The arithmetic in the first estimate is deliberately small so that the method is visible rather than the arithmetic. A block of 100 by 50 by 20 millimetres is 100,000 cubic millimetres, which is 0.0001 cubic metres, and at an assumed 7,850 kilograms per cubic metre it is about 0.785 kilograms. Every figure here is illustrative and every figure can be checked by hand.",
          "This lesson is teaching a method, not producing a validated result. It is not an output from any software, not a measurement and not a bill of material. The numbers are chosen so that a reader can follow the reasoning and catch an error, and the value of the page is in the reasoning rather than in the answer.",
          "The extension matters because the first estimate is unusually easy: the block is rectangular, the dimensions are whole millimetres and the conversion divides cleanly. Real work is less tidy. Dimensions arrive in mixed units, shapes are round, and a density is a working value rather than a constant, and each of those complications is what the rest of this lesson addresses.",
          "Read the worked illustrations that follow as patterns to copy rather than as answers to reuse. Each one states its assumptions and its limits, and a reader who adapts one to their own dimensions carries the responsibility for whatever the original did not model.",
        ],
      },
      {
        heading: "Converting length, area and volume without losing a factor",
        body: "Length, area and volume convert by different factors, and the most common arithmetic error in estimation is applying a length conversion to a volume. The factor has to be raised to the power of the dimension.",
        paragraphs: [
          "One metre is 1,000 millimetres, so a length divides or multiplies by 1,000. An area is a length times a length, so one square metre is 1,000 times 1,000 square millimetres, which is one million square millimetres. A volume is three lengths multiplied, so one cubic metre is 1,000 cubed, which is one billion cubic millimetres.",
          "That progression is the whole conversion rule, and it is worth writing out once so that it does not have to be recalled under pressure. A learner who knows that one cubic metre holds one billion cubic millimetres will never divide by a thousand when converting a volume, which is the error the rule exists to prevent.",
          "The conversion runs in both directions. To move a volume from cubic millimetres to cubic metres, divide by one billion. To move a density from kilograms per cubic metre to grams per cubic centimetre, note that a cubic metre holds one million cubic centimetres and a kilogram holds a thousand grams, so the numeric value falls by a factor of a thousand: 7,850 kilograms per cubic metre is 7.85 grams per cubic centimetre.",
          "Keeping the exponent attached to the unit is the discipline that makes this reliable. A conversion factor belongs to a unit rather than to a number, so the factor for cubic millimetres to cubic metres is one billion regardless of which volume is being converted, and a learner who internalises that stops treating each conversion as a fresh problem.",
        ],
      },
      {
        heading:
          "Worked illustration: a second block in millimetres and metres",
        body: "The illustration below is labelled illustrative. It uses chosen dimensions and a typical density, and it is not a measured result or an output from any product.",
        paragraphs: [
          "Take a mild steel block measuring 250 millimetres by 120 millimetres by 16 millimetres, with an assumed density of 7,850 kilograms per cubic metre. The volume is 250 times 120 times 16, which is 480,000 cubic millimetres. Dividing by one billion gives 0.00048 cubic metres, and multiplying by the density gives 3.768 kilograms, or about 3.77 kilograms.",
          "The same answer is reachable by scaling from the first estimate, which is a useful check. The first block had a volume of 100,000 cubic millimetres and a mass of 0.785 kilograms. This block is 480,000 divided by 100,000, which is 4.8 times the volume, and 4.8 times 0.785 is also 3.768. Two routes to the same figure is a stronger check than repeating one route carefully.",
          "The conversion step is where an error would hide. If the volume were divided by one million instead of one billion, the mass would come out at 3,768 kilograms, which is the mass of a small car rather than a plate. The scale check catches that immediately: a block that fits in two hands cannot weigh several tonnes.",
          "The illustration assumes a solid rectangular block with sharp corners and uniform density. A real part would have a cut edge, a radius or a drilled feature, and each of those removes material. The estimate is therefore an upper bound for a part made from this stock rather than a prediction of a finished mass.",
        ],
      },
      {
        heading: "From volume to mass, and where the density comes from",
        body: "Density is the bridge between a volume and a mass, and it is an assumption rather than a measurement unless a value has been recorded from a real source.",
        paragraphs: [
          "The arithmetic is a multiplication: mass equals volume times density, provided the units agree. Cubic metres multiplied by kilograms per cubic metre leaves kilograms, and that cancellation is the check that the density was used in the right form. A density in grams per cubic centimetre needs a volume in cubic centimetres to match it.",
          "The density itself is the weakest number in the calculation. Steel is commonly taken as about 7,850 kilograms per cubic metre, which is a working value for a range of steels rather than a property of every piece. Aluminium is often taken as about 2,700, and again that is a typical figure rather than a constant.",
          "A learner should therefore record the density they used alongside the answer. If a decision later depends on the mass, the first question is which value was assumed, and an estimate that does not carry its assumption cannot answer that question and has to be redone from the beginning.",
          "Where a real material is involved, the supplier's own figure or a measured value is worth more than a remembered constant. The lesson uses round typical values because they make the arithmetic checkable; it does not suggest that a round value is accurate for a particular batch of material.",
        ],
      },
      {
        heading: "Rounding on purpose, and what a significant figure means",
        body: "An estimate is arithmetic done with deliberately round numbers. Rounding is a technique here rather than a loss of accuracy, and the number of digits kept should match the confidence in the inputs.",
        paragraphs: [
          "The first estimate used 7,850 as a density and returned 0.785 kilograms. Reporting that as 0.785 suggests a precision the inputs do not support, because the density was a typical value rather than a measured one. Reporting it as about 0.8 kilograms is more honest and just as useful for the decision it supports.",
          "The number of significant figures in an answer should not exceed the number in the least precise input. A dimension given to the nearest millimetre does not support an answer to five decimals, and a density quoted to three figures does not support a mass quoted to six. Carrying extra digits is not careful; it is misleading about how much is known.",
          "Rounding early is a separate question. Rounding the density to 8,000 before multiplying changes 0.785 to 0.8, which is harmless. Rounding an intermediate volume by a factor of ten changes the answer by a factor of ten, which is not. The rule is to round the final answer freely and to keep intermediate steps intact.",
          "The purpose of rounding in an estimate is to make the arithmetic possible without a calculator and to keep the answer's precision honest. A learner who can do the whole estimate with round numbers and reach the right order of magnitude has the skill this lesson is teaching, and precision can be added later if a decision needs it.",
        ],
      },
      {
        heading: "Order-of-magnitude checks with a remembered anchor",
        body: "A sanity check needs an anchor: a mass the learner already knows. A few anchors cover most workshop estimates and turn a plausible number into a checked one.",
        items: [
          "A cubic metre of steel is about 7,850 kilograms, or nearly eight tonnes",
          "A 100 millimetre steel cube is about 7.85 kilograms",
          "A 10 millimetre steel cube is about 7.85 grams",
          "A cubic metre of aluminium is about 2,700 kilograms",
          "A litre is 0.001 cubic metres, so a litre of steel is about 7.85 kilograms",
        ],
        paragraphs: [
          "The cube anchors are the most useful because they scale in steps a learner can picture. A 100 millimetre cube is about 7.85 kilograms, which is roughly a full kettle. Halving every dimension divides the volume by eight, so a 50 millimetre cube is about 0.98 kilograms, and a 10 millimetre cube is about 7.85 grams, which is a couple of coins.",
          "The litre anchor connects the volume to a familiar container. A litre of steel is 0.001 cubic metres, and at 7,850 kilograms per cubic metre that is 7.85 kilograms. A learner who knows that a litre bottle of steel would weigh as much as a full kettle has an anchor for any volume expressed in litres.",
          "The aluminium anchor is worth carrying separately because the two materials differ by roughly a factor of three. An aluminium part and a steel part of the same shape are not interchangeable in a mass estimate, and a reader who reaches for the steel figure out of habit will overestimate an aluminium part by about three times.",
          "Using an anchor does not replace the calculation; it checks it. The estimate is still done properly, and the anchor is applied to the answer to confirm the order of magnitude. An answer that survives both the arithmetic and the anchor is one a learner can act on with reasonable confidence.",
        ],
      },
      {
        heading: "Worked illustration: a round bar rather than a block",
        body: "The illustration below is labelled illustrative. A round section is included because most real stock is not rectangular and the conversion habit has to survive a shape change.",
        paragraphs: [
          "Take a solid round steel bar of 40 millimetres diameter and 300 millimetres length, with the same assumed density of 7,850 kilograms per cubic metre. The radius is half the diameter, so 20 millimetres. The cross-sectional area is pi times the radius squared, which is about 1,256.6 square millimetres, and multiplying by the length gives a volume of about 376,991 cubic millimetres.",
          "Converting that volume gives 0.000377 cubic metres to three significant figures, and multiplying by the density gives about 2.96 kilograms. The arithmetic is the same as for the block: find a volume, convert it, multiply by a density. The only new step is the area of a circle, and the unit handling is unchanged.",
          "A useful check here is that the bar sits inside a 40 by 40 millimetre square of the same length. That square has a volume of 40 times 40 times 300, which is 480,000 cubic millimetres, and a mass of about 3.77 kilograms. A circle fills about 78.5 percent of its bounding square, and 0.785 times 3.77 is about 2.96, which agrees with the direct calculation.",
          "The illustration still assumes solid, uniform material and a sharp end. A bar with a chamfer, a drilled centre or a hollow bore would be lighter, and a bar of a different alloy would differ in density. As before, the estimate is a starting point with a stated assumption rather than a finished mass.",
        ],
      },
      {
        heading: "Where the estimate breaks",
        body: "An estimate of mass is useful before design and misleading after it. Knowing where it stops applying is part of the method rather than a caveat added afterwards.",
        paragraphs: [
          "The first break is geometry. A finished part has bores, pockets, chamfers and radii, and every one of them removes material. The estimate is based on the enclosing stock, so it is an upper bound for the part rather than a prediction of it. A part that is heavily pocketed can weigh a fraction of its stock.",
          "The second break is allowance. A purchased blank is often larger than the finished part so that there is material to machine away. Machining allowance therefore makes the estimate of purchased mass larger again, and the two effects — features removing material and allowance adding it — pull in opposite directions and do not cancel in any predictable way.",
          "The third break is material. Density varies with alloy, and stock is not perfectly uniform. A round bar is not perfectly round and a plate is not perfectly flat, so a nominal dimension describes the size a supplier aims for rather than the size delivered to the nearest thousandth of a millimetre.",
          "The fourth break is context. A shipment weighs the parts plus packaging, fixtures and pallets, and a handling question concerns the total rather than the part. An estimate that answers the part question is not wrong when the real question was the shipment; it is an answer to a different question, and the difference has to be noticed before the number is used.",
        ],
      },
      {
        heading: "Practice cases, with the arithmetic shown",
        body: "Work through each case before reading the answer. The arithmetic is shown in full so that a learner can compare their working rather than only their result.",
        paragraphs: [
          "First case: an aluminium block of 200 by 100 by 10 millimetres, at an assumed 2,700 kilograms per cubic metre. The volume is 200 times 100 times 10, which is 200,000 cubic millimetres, or 0.0002 cubic metres. Multiplying by 2,700 gives 0.54 kilograms. The scale check: aluminium is roughly a third as dense as steel, so a block this size should weigh a few hundred grams rather than a few kilograms, and it does.",
          "Second case: a mild steel plate of 400 by 300 by 5 millimetres at 7,850 kilograms per cubic metre. The volume is 400 times 300 times 5, which is 600,000 cubic millimetres, or 0.0006 cubic metres. Multiplying by 7,850 gives 4.71 kilograms. The scale check: this plate has six times the volume of the 100,000 cubic millimetre block, and six times 0.785 is 4.71, which agrees.",
          "Third case: convert 0.0004 cubic metres into cubic millimetres. Multiplying by one billion gives 400,000 cubic millimetres. The check is to reverse it: 400,000 divided by one billion is 0.0004, and the units cancel as they should.",
          "Fourth case: convert a density of 2,700 kilograms per cubic metre into grams per cubic centimetre. Dividing the numeric value by a thousand gives 2.7 grams per cubic centimetre. The check is the steel conversion already used, where 7,850 kilograms per cubic metre became 7.85 grams per cubic centimetre, so the same factor of a thousand applies to aluminium.",
        ],
      },
      {
        heading: "What this lesson does not establish",
        body: "This lesson teaches a method for estimating a volume and a mass. It is not a validated engineering result and it does not establish the mass of any real part.",
        paragraphs: [
          "It does not establish a mass for any actual component. Every figure on this page is illustrative, built from chosen dimensions and a typical density, and none of it was measured from a real part or produced by any software.",
          "It does not establish that the density used is correct for any particular material. The values here are round working figures, and a real estimate needs the supplier's figure or a measured value for the material actually in hand.",
          "It does not establish that the geometry is complete. The estimates assume solid stock and ignore bores, pockets, chamfers, machining allowance, surface finish and any assembly the part becomes part of, each of which changes the answer.",
          "It does not establish a safe working load, a lifting plan, a shipping weight or a cost. Those questions depend on more than a mass estimate, and none of them is answered by the arithmetic on this page.",
        ],
        links: [
          [
            "Next lesson: coordinates and edge distance",
            "/learn/foundations/coordinates-and-clearance/",
          ],
          ["Mass and weight in newtons", "/learn/foundations/mass-and-weight/"],
          ["Read a tolerance range", "/learn/foundations/tolerance-range/"],
          ["Return to the Learn hub", "/learn/"],
        ],
      },
    ],
  },
  {
    path: "/learn/foundations/coordinates-and-clearance/",
    title: "Coordinate datums, edge distance and minimum clearance.",
    eyebrow: "Learn · Foundations · Datums, edge distance and clearance",
    description:
      "Why a coordinate needs a datum, how to find the material between a hole and a plate edge, how to measure between two holes, and how a position tolerance changes an edge distance.",
    status: "PREVIEW",
    action: "/learn/foundations/mass-and-weight/",
    sections: [
      {
        heading: "What this lesson adds to the plate example",
        body: "The earlier part of this lesson places one hole on a plate and finds its distance to each edge. This page extends that method: defining a datum properly, measuring between two holes, checking a corner, and adding clearance and tolerance to the picture.",
        paragraphs: [
          "The plate example is deliberately simple. A plate 120 millimetres wide and 80 millimetres high carries a 10 millimetre hole centred at 30 millimetres from the left and 20 millimetres from the bottom. The material between the hole and each edge is 25 millimetres on the left, 85 on the right, 15 at the bottom and 55 at the top. Every figure is illustrative and every subtraction can be checked by hand.",
          "This lesson is teaching a method, not producing a validated result. It is not a drawing, a model or an approved hole placement. Real design involves tolerances, process constraints, strength review and the applicable standard, and none of that is established by a two-dimensional subtraction exercise.",
          "The extension is worth making because a single hole is the easiest case. Real plates carry several features, and the questions that matter are usually about the material between two of them, or between a feature and a corner, or about how much a position tolerance eats into the margin. Each of those is the same subtraction with one more step.",
          "Read the illustrations that follow as patterns. The method transfers to a plate of any size and a hole of any diameter, and a reader who adapts it to their own drawing carries the responsibility for the dimensions they substitute.",
        ],
      },
      {
        heading: "A datum is a decision, not a fact",
        body: "A coordinate describes a position relative to a reference, and the reference has to be chosen and stated before the coordinate means anything. That choice is a datum.",
        paragraphs: [
          "Two numbers on a drawing locate nothing until the reader knows where the origin is and which way the axes point. A hole at 30 and 20 could sit near the bottom-left corner of a plate or near the top-right of a different plate, and the numbers alone cannot tell the two apart. The datum is the part of the statement that supplies the missing information.",
          "The origin is usually placed at a corner or at an edge that a machinist can find reliably. A corner is convenient because it is easy to locate and hard to confuse. An origin placed in the middle of a face is equally valid and slightly harder to establish, because it has to be found by measurement rather than by touching a corner.",
          "The axis directions matter as much as the origin. A horizontal direction pointing right and a vertical direction pointing up is a common convention, and a drawing that uses the opposite vertical direction produces a mirrored part from the same numbers. The convention is arbitrary; the requirement that it be stated is not.",
          "A datum is therefore a decision recorded on a drawing rather than a property of the plate. Two people measuring the same hole from two different datums will report different coordinates and both will be correct, which is why the datum has to travel with the numbers rather than be assumed.",
        ],
      },
      {
        heading: "Absolute and incremental coordinates",
        body: "A position can be given from the origin or from the previous feature, and the two are not interchangeable even when they describe the same point.",
        paragraphs: [
          "An absolute coordinate gives a position measured from the origin. A hole at 30 and 20 is 30 millimetres from the left datum and 20 millimetres from the bottom datum. The values are independent of where any other feature sits, which makes them easy to check against a drawing.",
          "An incremental coordinate gives a position measured from the last feature. If the previous hole was at 30 and 20, a hole described as 60 millimetres further right and 40 millimetres further up is at an absolute position of 90 and 60. The two descriptions locate the same point and they fail in different ways.",
          "Absolute coordinates fail by accumulation of a wrong datum; incremental coordinates fail by accumulation of a wrong step. If an incremental sequence contains one incorrect offset, every feature after it moves, while an absolute error affects only the feature it belongs to. That difference is why drawings usually mix the two deliberately rather than by accident.",
          "A learner reading a drawing should check which convention is in use before doing any arithmetic, and should convert incremental values to absolute ones if a comparison is needed. Converting is a single addition, and doing it early prevents the common error of measuring an incremental value from the origin.",
        ],
      },
      {
        heading: "Worked illustration: two holes and the distance between them",
        body: "The illustration below is labelled illustrative. It uses the plate from the earlier example and adds a second hole so that the material between two features can be found.",
        paragraphs: [
          "The plate is 120 by 80 millimetres with a 10 millimetre hole at 30 and 20. Add a second 10 millimetre hole at 90 and 60. The difference between the centres is 60 millimetres horizontally and 40 millimetres vertically, and the straight-line distance between the centres is the square root of 60 squared plus 40 squared, which is the square root of 5,200, or about 72.11 millimetres.",
          "The material between the two holes is that centre distance minus the radius of each hole. Each radius is 5 millimetres, so subtracting 5 twice gives about 62.11 millimetres of material between the nearest points of the two holes. That is the number a reader actually wants when the question is whether the plate is strong enough between the features.",
          "The arithmetic can be checked with a familiar triangle. The offsets 60 and 40 are 20 times 3 and 20 times 2, and a 3-4-5 triangle scaled by 20 gives sides of 60, 80 and 100. This is not that triangle, because the second offset is 40 rather than 80. The centre distance of 72.11 is between 60 and 80, which is consistent and a useful sanity check.",
          "The illustration assumes both holes are drilled exactly at their stated positions. A real drawing would attach a position tolerance to each, and the true material between the holes could be less than 62.11 by the combined effect of both tolerances. That refinement is treated later on this page rather than here.",
        ],
      },
      {
        heading: "Worked illustration: material from a hole to a plate corner",
        body: "The illustration below is labelled illustrative. It measures to a corner rather than to an edge, which is a different and slightly subtler question.",
        paragraphs: [
          "Using the same 10 millimetre hole at 30 and 20 on a 120 by 80 plate, the nearest corner is the lower-left one at the origin. The distance from that corner to the hole centre is the square root of 30 squared plus 20 squared, which is the square root of 1,300, or about 36.06 millimetres.",
          "The material between the hole and the corner is that centre distance minus the hole radius. Subtracting 5 millimetres gives about 31.06 millimetres measured along the line joining the corner to the hole centre. That is the shortest path from the hole to the corner, because the nearest point of a circle to an external point always lies on the line joining the two centres.",
          "It is worth comparing this with the edge distances found earlier. The material to the bottom edge was 15 millimetres and to the left edge 25 millimetres, and both are less than the 31.06 millimetres to the corner. That is expected: the corner is further away than either edge because it is a diagonal direction, and the shortest edge distance, not the corner distance, governs the margin.",
          "The illustration assumes a sharp corner. A real plate would usually have a radius or a chamfer, which moves the nearest point and changes the measurement slightly. As with every example on this page, the arithmetic is correct for the idealised geometry and is not a statement about a real part.",
        ],
      },
      {
        heading: "Minimum clearance: hole to edge, hole to hole, hole to bend",
        body: "Clearance is the material a feature needs around it. The three clearances below are the ones a plate drawing usually has to answer, and each is a different subtraction.",
        paragraphs: [
          "Hole to edge is the simplest case. The material is the distance from the hole centre to the edge minus the hole radius. For the 10 millimetre hole at 30 millimetres from the left edge, that is 30 minus 5, or 25 millimetres. A workshop rule of thumb often asks for the hole edge to sit at least one diameter from the plate edge, which for this hole would be 10 millimetres of material, and 25 comfortably exceeds it.",
          "Hole to hole is the same subtraction applied twice. The material between two 10 millimetre holes with centres 72.11 millimetres apart is 72.11 minus 5 minus 5, or about 62.11 millimetres. The rule of thumb is usually expressed as at least one diameter of material between the edges, which is 10 millimetres here, and the margin is large.",
          "Hole to bend is a clearance about the forming process rather than about strength. A hole placed close to a bend line can distort when the plate is formed, so drawings often keep a feature a stated distance from the bend. That distance depends on the material, the thickness and the tooling, and it is not something this lesson can supply; the point is that the clearance exists and has to be checked.",
          "A margin that satisfies one rule can fail another, which is why the three are listed together rather than as alternatives. A hole can be far from every edge and still be too close to a bend, and a pair of holes can be well spaced and still be too close to an edge.",
        ],
      },
      {
        heading: "How a position tolerance changes an edge distance",
        body: "A coordinate on a drawing is a nominal position. A position tolerance describes how far the feature may sit from it, and that variation reduces the guaranteed material beside the feature.",
        paragraphs: [
          "Take the 10 millimetre hole at 30 millimetres from the left edge, where the material is 25 millimetres. If the drawing attaches a position tolerance of plus or minus 0.5 millimetres in the horizontal direction, the centre may sit anywhere from 29.5 to 30.5 millimetres from that edge. The guaranteed material is therefore 24.5 millimetres rather than 25.",
          "The guaranteed figure is the one that matters for a clearance check. A nominal margin of 25 millimetres looks comfortable against a rule of thumb asking for 10, and the worst case of 24.5 is still comfortable. The arithmetic matters more when a margin is already tight, because a tolerance can turn an acceptable nominal value into an unacceptable worst case.",
          "The direction of the tolerance matters too. A horizontal tolerance does not affect the material to the bottom edge, and a tolerance stated as a diameter or a circular zone affects every direction equally. Reading which directions a tolerance constrains is part of reading the callout correctly.",
          "This connection is why the tolerance lesson follows this one. A coordinate gives a position and a tolerance gives the variation on it, and a clearance question that uses the coordinate without the tolerance is answering the easy half of the question. The tolerance lesson extends the arithmetic of a range without repeating this one.",
        ],
      },
      {
        heading: "Misconceptions that survive a careful reading",
        body: "Several errors in coordinate work are easy to make and hard to notice. Each of the ones below produces a number that looks entirely plausible.",
        items: [
          "Reading a coordinate before establishing the origin and the axis directions",
          "Subtracting a diameter instead of a radius when finding the material beside a hole",
          "Measuring from the hole edge when the drawing dimension runs to the hole centre",
          "Treating an incremental offset as an absolute coordinate, or the reverse",
          "Assuming a centre distance is the same as the material between two features",
          "Using a nominal position in a clearance check without its position tolerance",
        ],
        paragraphs: [
          "The radius and diameter confusion is the most common. A 10 millimetre hole has a 5 millimetre radius, and subtracting 10 rather than 5 from an edge distance understates the material by 5 millimetres. The error is a single factor of two applied to one term, which is why it survives a rough look at the answer.",
          "The centre distance confusion is subtler. Two holes 72.11 millimetres apart have 62.11 millimetres of material between them, and quoting the centre distance as though it were the material overstates the margin by the two radii. On a tightly spaced pair, that difference can be the whole margin.",
          "The datum misconception is the one that produces confident nonsense. A coordinate without a stated origin is not a rough answer; it is an answer to no question at all, and a reader who fills in an assumed origin from habit may be assuming the wrong one without any signal that they have done so.",
          "Each of these is addressed in the lesson because it is a genuine trap rather than a hypothetical one. A reader who can name the six errors above is less likely to make one, which is the purpose of listing them rather than describing them abstractly.",
        ],
      },
      {
        heading: "Practice cases, with the arithmetic shown",
        body: "Work each case before reading the answer. The arithmetic is written out so that the method can be compared, not only the result.",
        paragraphs: [
          "First case: a plate 100 by 60 millimetres with an 8 millimetre hole at 25 and 15. The radius is 4 millimetres. The material is 25 minus 4, or 21 millimetres on the left; 100 minus 25 minus 4, or 71 on the right; 15 minus 4, or 11 at the bottom; and 60 minus 15 minus 4, or 41 at the top. The smallest margin is 11 millimetres at the bottom, so that is the edge a designer would check first.",
          "Second case: two 8 millimetre holes on the same plate at 20 and 20 and at 60 and 40. The offsets are 40 and 20, and the centre distance is the square root of 1,600 plus 400, which is the square root of 2,000, or about 44.72 millimetres. The material between them is 44.72 minus 4 minus 4, which is about 36.72 millimetres.",
          "Third case: a 12 millimetre hole at 15 millimetres from the left edge of an 80 by 50 plate. The radius is 6, so the material to the left edge is 15 minus 6, or 9 millimetres. A one-diameter rule of thumb would ask for 12 millimetres of material, so this position would fall short of that rule, and a reader should be able to see that before reaching for a calculator.",
          "Fourth case: the same 12 millimetre hole with a position tolerance of plus or minus 0.4 millimetres towards the left edge. The worst-case centre distance is 15 minus 0.4, or 14.6 millimetres, and the guaranteed material is 14.6 minus 6, or 8.6 millimetres. The tolerance has taken 0.4 millimetres off a margin that was already below the rule of thumb.",
        ],
      },
      {
        heading: "What this lesson does not establish",
        body: "This lesson teaches the arithmetic of position and clearance. It is not a validated engineering result and it does not establish that any hole placement is acceptable.",
        paragraphs: [
          "It does not establish that a plate with the dimensions used here is strong enough, stiff enough or manufacturable. The arithmetic describes where material is, not whether the material is adequate for a load, and strength and stiffness depend on material, thickness, loading and support.",
          "It does not establish any clearance rule as a requirement. The one-diameter margins mentioned above are described as rules of thumb for illustration, and a real design would follow the applicable standard, the process capability and the advice of a responsible engineer.",
          "It does not establish a position for any real feature. Every coordinate on this page is illustrative, and none was taken from a drawing or produced by a model. A real drawing supplies its own datum, dimensions and tolerances.",
          "It does not establish an inspection result or an acceptance decision. A measurement of a real plate requires a specified datum, instrument, method and uncertainty budget, and none of that is described by a two-dimensional subtraction exercise.",
        ],
        links: [
          [
            "Previous lesson: units and estimation",
            "/learn/foundations/units-and-estimation/",
          ],
          [
            "Next lesson: mass and weight",
            "/learn/foundations/mass-and-weight/",
          ],
          ["Read a tolerance range", "/learn/foundations/tolerance-range/"],
          ["Return to the Learn hub", "/learn/"],
        ],
      },
    ],
  },
  {
    path: "/learn/foundations/mass-and-weight/",
    title: "Mass, weight and the difference between a kilogram and a newton.",
    eyebrow: "Learn · Foundations · Mass, weight and force",
    description:
      "How mass differs from weight, how to get a mass from a volume and a density, how much the value of gravity matters, and why a static weight is not the same thing as a design load.",
    status: "PREVIEW",
    action: "/learn/foundations/tolerance-range/",
    sections: [
      {
        heading: "What this lesson adds to the kilogram-and-newton example",
        body: "The earlier part of this lesson converts a 12 kilogram mass into about 118 newtons. This page extends that method: building a mass from a volume, testing how much the value of gravity matters, reading a load in kilonewtons, and separating a static weight from a design load.",
        paragraphs: [
          "The example is deliberately small. A mass of 12 kilograms multiplied by an assumed gravitational acceleration of 9.81 metres per second squared gives 117.72 newtons, which rounds to about 118 newtons. Doubling the mass doubles the force, so 24 kilograms gives 235.44 newtons. Every figure is illustrative and the arithmetic can be checked by hand.",
          "This lesson is teaching a method, not producing a validated result. It does not establish a safe working load, a lifting plan or a structural capacity. Real loads can include motion, impact, uneven support and other effects, and none of those is modelled by multiplying a mass by a single value of gravity.",
          "The extension matters because a mass rarely arrives on its own. It usually has to be built from a volume and a density first, and then turned into a force. This page joins the two steps so that a reader can go from a plate's dimensions all the way to a force in newtons, which is the number a support or a fixing actually has to carry.",
          "Read the illustrations that follow as patterns with stated assumptions. Each one names the value of gravity it used and the effects it ignored, and a reader who adapts one to their own case carries the responsibility for whatever the original did not include.",
        ],
      },
      {
        heading: "Mass is a quantity of matter; weight is a force",
        body: "Mass and weight are different kinds of quantity, and the distinction is not a technicality. Mass is measured in kilograms and weight is measured in newtons.",
        paragraphs: [
          "Mass describes how much matter an object contains. It does not depend on where the object is: a 12 kilogram component is 12 kilograms on a bench, in a lift and on the Moon. Mass is the quantity that resists a change in motion, which is why it appears in calculations about acceleration rather than only about gravity.",
          "Weight is the gravitational force acting on a mass. It is a force, measured in newtons, and it does depend on where the object is, because the gravitational acceleration varies. The same 12 kilogram component weighs 117.72 newtons under the assumed 9.81 metres per second squared, and about 19.44 newtons under the roughly 1.62 metres per second squared near the Moon's surface.",
          "A newton is defined so that the units work out: one newton is one kilogram metre per second squared. Multiplying a mass in kilograms by an acceleration in metres per second squared therefore leaves newtons, and the cancellation of the kilogram and the metre is the check that the multiplication was the right one to perform.",
          "The distinction matters because the two quantities are added to different things. A mass belongs in a calculation about how hard something is to accelerate. A force belongs in a calculation about what a support, a fixing or a lifting point has to carry. Mixing them produces a total with no physical meaning, even when every individual number is correct.",
        ],
      },
      {
        heading: "Worked illustration: from a plate's volume to its weight",
        body: "The illustration below is labelled illustrative. It joins a volume, a density and a gravitational acceleration to reach a force, and it is not a measured result.",
        paragraphs: [
          "Take a mild steel plate of 300 by 200 by 6 millimetres, with an assumed density of 7,850 kilograms per cubic metre and an assumed gravitational acceleration of 9.81 metres per second squared. The volume is 300 times 200 times 6, which is 360,000 cubic millimetres, or 0.00036 cubic metres. Multiplying by the density gives a mass of about 2.826 kilograms.",
          "The weight is that mass multiplied by the acceleration: 2.826 times 9.81, which is about 27.72 newtons. The units cancel as they should, leaving newtons, and the number is small enough to picture: a force of about 28 newtons is roughly the weight of a bag of sugar.",
          "The scale check is worth doing in stages. A plate of this size is about the area of two sheets of paper and a few millimetres thick, so a mass of a few kilograms is plausible rather than surprising. A mass of a few hundred grams would suggest a missing factor of ten, and a mass of a few hundred kilograms would suggest a volume converted by the wrong power of a thousand.",
          "The illustration assumes solid, uniform material at a typical density and a single value of gravity. A real plate would have features removing material, a real alloy would differ in density, and a real location would have its own value of gravity. The force here is a starting estimate with stated assumptions rather than a design load.",
        ],
      },
      {
        heading: "How much does the value of gravity actually matter?",
        body: "The value of gravitational acceleration varies slightly with location, and knowing how much that variation matters tells a learner when a round value is good enough and when it is not.",
        paragraphs: [
          "Near the Earth's surface the value is usually taken as about 9.81 metres per second squared, and it varies by a few thousandths with latitude and altitude. Using 9.79 instead gives a force of 117.48 newtons for the 12 kilogram example, and using 9.83 gives 117.96. The spread across that range is about 0.48 newtons, or roughly 0.4 percent of the force.",
          "Rounding the value to 10 metres per second squared is a coarser step. For the 12 kilogram mass it gives 120 newtons, which is about 1.9 percent above the 117.72 newtons obtained with 9.81. That is a convenient round number for a mental estimate and a slightly high one for a calculation, and the size of the error is the useful thing to know.",
          "The conclusion is not that one value is correct and the others are wrong. It is that the sensitivity of the answer to the value of gravity is small compared with the sensitivity to the mass, which is usually the least well known input. Effort spent refining the value of gravity is usually effort not spent on the density and the dimensions.",
          "Where the variation does matter is in a comparison across locations or a calculation that depends on the difference between two weights. In those cases the value used should be recorded alongside the answer, in the same way that the density is recorded in the first lesson, so that a reader can tell what was assumed.",
        ],
      },
      {
        heading: "The kilogram-force and why it causes confusion",
        body: "Everyday language uses kilograms for weight, and that habit creates a unit that is not part of the metric system but is hard to avoid.",
        paragraphs: [
          "A bathroom scale reports kilograms, and a person reads that number as their weight. The scale is really measuring a force and dividing by an assumed value of gravity to display a mass, which is why the same scale would report a different number on the Moon even though the person's mass had not changed.",
          "The kilogram-force is a unit that names this habit. One kilogram-force is the force exerted by a one kilogram mass under standard gravity, which is about 9.80665 newtons. It is close enough to 9.81 that a 12 kilogram mass exerts about 12 kilograms-force, and that coincidence is what makes the two quantities so easy to confuse.",
          "The confusion becomes an error when a mass is added to a force. A total of 12 kilograms plus 118 newtons cannot be evaluated, because the two terms are different kinds of quantity. A reader who converts one to the other before adding them is doing the right thing, and a reader who adds the numbers directly has produced a result with no meaning.",
          "The safe habit is to use kilograms for mass and newtons for force throughout a calculation, and to convert once at the end if a figure is needed in another unit. Keeping the two units distinct through the working is what prevents the addition of unlike quantities, which is the failure this section exists to prevent.",
        ],
      },
      {
        heading: "Newtons, kilonewtons and reading a load",
        body: "Forces in engineering are often given in kilonewtons rather than newtons, and converting between them is a factor of a thousand rather than a change of quantity.",
        paragraphs: [
          "One kilonewton is 1,000 newtons. The 117.72 newtons from the 12 kilogram example is therefore 0.11772 kilonewtons, or about 0.118 kilonewtons. The plate example's 27.72 newtons is about 0.0277 kilonewtons. Neither conversion changes the quantity, only the size of the number used to express it.",
          "The reason kilonewtons appear so often is that structural and lifting loads are frequently large, and writing them in newtons produces long strings of digits. A load of 50,000 newtons is easier to read as 50 kilonewtons, and the unit also signals that the figure is a force rather than a mass, which helps prevent the confusion described above.",
          "A learner should be able to move between the two units without hesitating, in both directions. Multiplying by a thousand converts kilonewtons to newtons, and dividing by a thousand does the reverse. The check is a scale one: a load described in kilonewtons should have a number three orders of magnitude smaller than the same load described in newtons.",
          "The unit is not a statement about the load's importance or its safety. A small load given in kilonewtons and a large load given in newtons are both just forces, and the choice of unit is a matter of convenience rather than of significance.",
        ],
      },
      {
        heading:
          "Worked illustration: sharing a load and adding an acceleration",
        body: "The illustration below is labelled illustrative. It shows two effects that a static weight omits: a load shared between supports, and an acceleration added during lifting.",
        paragraphs: [
          "Take the steel plate with a mass of about 2.826 kilograms and a static weight of about 27.72 newtons. If the plate rests on two supports that share the load equally, each support carries half the force, which is 13.86 newtons. That division is the simplest case, and real supports rarely share a load equally unless the geometry and stiffness make them do so.",
          "Now suppose the plate is lifted with an upward acceleration of 0.5 metres per second squared. The force the lifting point must supply is the mass multiplied by the sum of the gravitational acceleration and the lifting acceleration: 2.826 times 9.81 plus 0.5, which is 2.826 times 10.31, or about 29.14 newtons. That is roughly 5 percent more than the static weight of 27.72 newtons.",
          "The direction of the acceleration is what determines whether the force rises or falls. An upward acceleration adds to the gravitational term and increases the force; a downward acceleration subtracts from it and reduces the force. An object in free fall has no supporting force at all, which is the limiting case of a downward acceleration equal to gravity.",
          "The illustration assumes a single, steady acceleration and two supports sharing equally. Real lifting involves starting, stopping, sway and uneven load distribution, and each of those can produce forces larger than the steady case shown here. The arithmetic demonstrates the method; it does not establish a safe lifting force.",
        ],
      },
      {
        heading: "Weight is not a design load",
        body: "A static weight is one input to a design load and never the whole of it. Treating the two as the same thing is the most serious error this lesson addresses.",
        paragraphs: [
          "A design load accounts for the way a force actually arrives. Motion adds acceleration, as the previous illustration showed. Impact adds a sudden change in momentum, which can produce a peak force far above the static value. Vibration and resonance can amplify a load repeatedly over time.",
          "The way a load is shared matters as much as its size. Three supports do not necessarily each take a third, because stiffness and geometry decide the distribution. A load path that bypasses a support leaves that support carrying nothing and the others carrying more, and a static weight gives no indication of which will happen.",
          "The condition of the material matters too. A force that is harmless on a sound component can be significant on one with a defect, a crack or a corroded section. Weight arithmetic says nothing about the condition of the material that has to carry the force, and a design has to consider both.",
          "The honest conclusion is that the arithmetic on this page produces a static weight, which is a useful input and not a design load. Turning a static weight into a design load requires the applicable requirements, the failure modes that matter for the application, and review by someone qualified to approve the result.",
        ],
      },
      {
        heading: "Practice cases, with the arithmetic shown",
        body: "Work each case before reading the answer. The arithmetic is written out so that the method and the unit handling can both be checked.",
        paragraphs: [
          "First case: a mass of 25 kilograms under an assumed 9.81 metres per second squared. Multiplying gives 245.25 newtons, which is about 245 newtons, or about 0.245 kilonewtons. The scale check is that this force is roughly twice the 12 kilogram example's force, which matches the roughly doubled mass.",
          "Second case: a 2.5 kilogram mass under an assumed 1.62 metres per second squared, standing in for a low-gravity environment. Multiplying gives 4.05 newtons. The mass is unchanged at 2.5 kilograms, and only the force falls, which is the distinction the lesson is built around.",
          "Third case: an aluminium block of 150 by 100 by 20 millimetres at an assumed 2,700 kilograms per cubic metre. The volume is 150 times 100 times 20, which is 300,000 cubic millimetres, or 0.0003 cubic metres. Multiplying by the density gives 0.81 kilograms, and multiplying that mass by 9.81 gives about 7.95 newtons.",
          "Fourth case: convert 245.25 newtons into kilonewtons. Dividing by a thousand gives 0.24525 kilonewtons, or about 0.245 kilonewtons. The check is that the kilonewton figure is three orders of magnitude smaller than the newton figure, which is what a conversion by a factor of a thousand should produce.",
        ],
      },
      {
        heading: "What this lesson does not establish",
        body: "This lesson teaches the difference between a mass and a force and the arithmetic that connects them. It is not a validated engineering result and it does not establish that any load is safe.",
        paragraphs: [
          "It does not establish a safe working load, a lifting plan, a rigging arrangement or a structural capacity. Every force on this page is a static weight computed from illustrative inputs, and none of it accounts for impact, fatigue, uneven support or material condition.",
          "It does not establish a value of gravitational acceleration for any particular place. The values used here are round figures chosen to make the arithmetic checkable, and a real calculation would use the appropriate value and record it.",
          "It does not establish the mass or the density of any real component. The dimensions and densities on this page are illustrative working values, and a real component would need its own dimensions and a recorded material value.",
          "It does not establish that a learner who can perform this arithmetic is competent to assess a load. Converting a mass to a force is a small and necessary step in a larger assessment, and the assessment itself requires the applicable requirements and accountable review.",
        ],
        links: [
          [
            "Previous lesson: coordinates and edge distance",
            "/learn/foundations/coordinates-and-clearance/",
          ],
          ["Read a tolerance range", "/learn/foundations/tolerance-range/"],
          [
            "Units, volume and a first mass estimate",
            "/learn/foundations/units-and-estimation/",
          ],
          ["Return to the Learn hub", "/learn/"],
        ],
      },
    ],
  },
  {
    path: "/learn/foundations/tolerance-range/",
    title:
      "Reading a tolerance range, stacking tolerances and clearance arithmetic.",
    eyebrow: "Learn · Foundations · Limits, stack-up and clearance",
    description:
      "How to calculate upper and lower limits, how bilateral and unilateral tolerances differ, how tolerances stack up across several parts, and how to work out the clearance between a hole and a pin.",
    status: "PREVIEW",
    action: "/learn/paths/",
    sections: [
      {
        heading: "What this lesson adds to the plus-or-minus example",
        body: "The earlier part of this lesson reads a 50.0 millimetre dimension with a plus-or-minus 0.5 tolerance as a range from 49.5 to 50.5 millimetres. This page extends that method: asymmetric callouts, a stack of several parts, and the clearance between two mating features.",
        paragraphs: [
          "The example is deliberately simple. A nominal size of 50.0 millimetres with an equal plus-or-minus tolerance of 0.5 millimetres gives a lower limit of 49.5 and an upper limit of 50.5, an interval 1.0 millimetre wide. A reading of 50.3 millimetres falls inside the interval and a reading of 50.7 falls above it. Every figure is illustrative and every step can be checked by hand.",
          "This lesson is teaching the notation and the arithmetic, and it is not an inspection instruction or an acceptance decision. Deciding whether a real part is acceptable needs the governing drawing, the specified measurement method, an understanding of measurement uncertainty and a documented disposition process, none of which is established here.",
          "The extension matters because a single tolerance is the easy case. Real assemblies stack several tolerances together, and a nominal clearance that looks comfortable can disappear entirely once the individual tolerances are combined. That is the situation where a learner who understands the range notation can see a problem that a learner reading only the nominal sizes cannot.",
          "Read the illustrations that follow as patterns. The arithmetic transfers to any dimension and any tolerance, and a reader who applies it to a real drawing carries the responsibility for using the correct revision, datum and method.",
        ],
      },
      {
        heading: "Upper and lower limits, calculated rather than assumed",
        body: "A tolerance defines a range, and the two limits of that range are found by one subtraction and one addition. Doing the arithmetic explicitly is what prevents a limit from being guessed.",
        paragraphs: [
          "For a nominal of 50.0 with a plus-or-minus 0.5, the lower limit is 50.0 minus 0.5, which is 49.5 millimetres, and the upper limit is 50.0 plus 0.5, which is 50.5 millimetres. The width of the interval is the upper limit minus the lower limit, which is 1.0 millimetre, and that width is also the total tolerance.",
          "Every line should carry its unit. A bare number cannot show whether it is a nominal size, a tolerance or a converted value, and dropping the unit is the most common way a range calculation becomes unreadable to a second person checking it. The unit is part of the statement rather than a label added at the end.",
          "The two limits are the only values needed to answer most questions about a dimension. A measured value is inside the range, below it or above it, and each answer leads to a different action. A learner does not need to compare the measured value to the nominal size at all, because the nominal is only the centre of the interval and carries no special status.",
          "Keeping the nominal visible is still useful for communication. A drawing quotes a nominal with a tolerance because the nominal is the size the design intends, and the limits describe how far from that intent a part may sit while still being acceptable. Both parts of the statement matter for different reasons.",
        ],
      },
      {
        heading: "Bilateral, unilateral and asymmetric tolerances",
        body: "A plus-or-minus value is only one form of tolerance. Two others appear on drawings often enough that a reader should recognise them without pausing.",
        paragraphs: [
          "A bilateral tolerance is equal in both directions, as in 50.0 plus or minus 0.5. The nominal sits at the centre of the range, and the two limits are equally distant from it. This is the form used in the earlier example and the easiest one to read.",
          "A unilateral tolerance applies in one direction only, as in 50.0 plus 0.2 and minus 0.0. The range runs from 50.0 to 50.2 millimetres and is 0.2 millimetres wide, and the nominal sits at the lower limit rather than at the centre. A hole is often given this form so that it is never smaller than nominal, which suits a clearance requirement.",
          "An asymmetric bilateral tolerance applies in both directions by different amounts, as in 50.0 plus 0.3 and minus 0.1. The range runs from 49.9 to 50.3 millimetres and is 0.4 millimetres wide. The nominal is not at the centre, and reading the width as twice the larger value would be an error.",
          "The distinction matters when limits are calculated, because the arithmetic depends on which form is in use. A reader who assumes every tolerance is symmetric will compute the wrong lower limit for a unilateral callout, and the error can be larger than the tolerance itself. The safe habit is to read the two values separately and compute the limits from them directly rather than from a remembered rule.",
        ],
      },
      {
        heading: "Tolerance, allowance and clearance are different words",
        body: "Three words are used around mating dimensions and they describe different things. Keeping them apart is what makes the arithmetic of a fit readable.",
        paragraphs: [
          "A tolerance is the permitted variation on a single dimension. It belongs to one feature and describes how far that feature may depart from its nominal size while remaining acceptable. A tolerance of plus or minus 0.1 on a 25 millimetre shaft is a statement about that shaft alone.",
          "An allowance is the intentional difference between the nominal sizes of two mating features. If a hole is nominally 10.0 millimetres and a pin is nominally 9.8 millimetres, the allowance is 0.2 millimetres, and it is chosen deliberately to produce a fit. The allowance is a design decision rather than a manufacturing variation.",
          "Clearance is the actual space between the two features once they are made. It depends on both the allowance and the tolerances, because the real hole and the real pin are each somewhere inside their own ranges. Clearance therefore varies, and the useful numbers are the minimum and the maximum over the whole permitted range.",
          "A reader who uses the words interchangeably will eventually compute a clearance from nominal sizes and treat it as guaranteed. It is not guaranteed, because the tolerance on each feature can reduce it. The next illustrations compute the range properly, which is the reason the distinction is drawn first.",
        ],
      },
      {
        heading: "Worked illustration: a tolerance stack, worst case",
        body: "The illustration below is labelled illustrative. It stacks four equal spacers and asks how much the total length can vary, which is the simplest form of a stack-up question.",
        paragraphs: [
          "Take four spacers, each nominally 8.0 millimetres with a bilateral tolerance of plus or minus 0.05 millimetres. The nominal stack is 32.0 millimetres. Each spacer may be 0.05 millimetres over or under, and if every one of them is at the same extreme, the total deviation is four times 0.05, which is 0.20 millimetres.",
          "The worst-case range is therefore 31.80 to 32.20 millimetres, and its width is 0.40 millimetres. The worst case is the conservative answer: it is the largest variation the stack can produce if every part happens to sit at the same end of its tolerance, and it does not require any assumption about how the parts are distributed.",
          "The arithmetic is a plain addition of the individual tolerances. Four tolerances of 0.05 sum to 0.20, and that sum is added to and subtracted from the nominal. For a stack of unequal tolerances the same rule applies, and the worst case is always the sum of the individual tolerance magnitudes regardless of how many parts are involved.",
          "The illustration assumes the spacers are independent and that the stack length is the sum of their individual lengths. A real assembly might have a clearance that absorbs some variation, or a joint that adds its own contribution, and either would change the arithmetic. The worst case shown here is the property of this chosen stack rather than of any real assembly.",
        ],
      },
      {
        heading:
          "Worked illustration: a root-sum-square comparison and its assumption",
        body: "The illustration below is labelled illustrative. It shows a second way to combine the same four tolerances, and it states the assumption that makes the second method different.",
        paragraphs: [
          "The worst case for the four spacers was 0.20 millimetres, obtained by adding the four tolerances of 0.05. A root-sum-square estimate treats the four tolerances as independent and combines them as the square root of the sum of their squares. The sum of the squares is four times 0.0025, which is 0.01, and its square root is 0.10 millimetres.",
          "That gives a range of 31.90 to 32.10 millimetres, which is half the width of the worst case. The two methods answer different questions. The worst case is the largest variation that is possible; the root-sum-square figure is a statement about the likely variation if the individual dimensions vary independently and randomly around their nominal values.",
          "The assumption is doing the work, and it is an assumption about a process rather than a fact about these parts. If the four spacers were made on one machine in one batch, their deviations might be correlated rather than independent, and the root-sum-square figure would then understate the variation. Treating it as a guarantee of fit would be a mistake.",
          "The honest reading is that the root-sum-square figure is a useful comparison and the worst case is the safe bound. A learner can use the second to see how much the first is conservative by, and should use the first when the consequence of an interference fit is serious. Neither figure accounts for thermal expansion, surface finish or deflection, any of which can exceed the tolerance being combined.",
        ],
      },
      {
        heading: "Worked illustration: clearance between a hole and a pin",
        body: "The illustration below is labelled illustrative. It computes the minimum and maximum clearance between two mating features, which is the question a tolerance range is usually asked to answer.",
        paragraphs: [
          "Take a hole of nominal 10.0 millimetres with a unilateral tolerance of plus 0.1 and minus 0.0, so its limits are 10.0 to 10.1 millimetres. Take a pin of nominal 9.8 millimetres with a tolerance of plus 0.0 and minus 0.1, so its limits are 9.7 to 9.8 millimetres. The nominal allowance is 10.0 minus 9.8, which is 0.2 millimetres.",
          "The minimum clearance occurs with the smallest hole and the largest pin: 10.0 minus 9.8, which is 0.2 millimetres. The maximum clearance occurs with the largest hole and the smallest pin: 10.1 minus 9.7, which is 0.4 millimetres. The clearance therefore ranges from 0.2 to 0.4 millimetres, and the range is 0.2 millimetres wide, which is the sum of the two tolerances.",
          "The minimum is the number that decides whether the assembly works. If a design needs at least 0.15 millimetres of clearance, this pair satisfies it, because the worst case is 0.2. If the design needed 0.25 millimetres, the pair would fail in the worst case even though the nominal allowance of 0.2 is already below that figure and the maximum clearance of 0.4 looks comfortable.",
          "The illustration assumes both features are within their stated limits and that clearance is the only thing that matters. A real assembly also depends on the shape and position of the features, the surface finish and the temperature, and a clearance calculation says nothing about whether the joint will perform its function under load.",
        ],
      },
      {
        heading: "Why a tighter tolerance costs more",
        body: "A tolerance is not free. Reducing the permitted variation usually requires more care in manufacture and more care in measurement, and both of those have a cost.",
        paragraphs: [
          "A wide tolerance can often be met by a process that is not finely controlled. A narrow one may require a different process, a slower one, or additional operations to bring the feature within the limit. The relationship between tolerance and cost is not linear, and the cost tends to rise sharply as the tolerance approaches the limit of what a process can hold.",
          "Measurement has its own cost. Confirming that a feature lies within a narrow tolerance requires an instrument capable of resolving that range and a method that is repeatable. A tolerance narrower than the measurement uncertainty cannot be verified, which means a drawing can specify something that cannot be confirmed rather than something that cannot be made.",
          "A tolerance also has to be justified by the function. A dimension that carries no functional requirement can often be given a wide tolerance without any loss, and a dimension that does carry one needs a tolerance derived from what the part must do. Copying a tight tolerance from a similar drawing is a common way to add cost without adding capability.",
          "This section describes a general relationship and does not give process capability figures. Actual limits depend on the material, the process, the tooling and the machine, and a real design would need the advice of the people who will make the part rather than a rule from a lesson page.",
        ],
      },
      {
        heading: "Practice cases, with the arithmetic shown",
        body: "Work each case before reading the answer. The arithmetic is written out so that the limits, the stack and the clearance can each be checked.",
        paragraphs: [
          "First case: a nominal of 25.0 millimetres with a bilateral tolerance of plus or minus 0.2. The limits are 24.8 and 25.2 millimetres, and the range is 0.4 millimetres wide. Second case: a nominal of 40.0 millimetres with a unilateral tolerance of plus 0.0 and minus 0.5. The limits are 39.5 and 40.0 millimetres, and the range is 0.5 millimetres wide, with the nominal sitting at the upper limit rather than at the centre.",
          "Third case: three spacers each nominally 10.0 millimetres with a bilateral tolerance of plus or minus 0.1. The nominal stack is 30.0 millimetres, and the worst case adds three times 0.1, which is 0.30 millimetres, giving a range of 29.70 to 30.30 millimetres. The root-sum-square comparison combines three tolerances of 0.1, whose squares sum to 0.03, and the square root of 0.03 is about 0.173 millimetres, giving a range of roughly 29.83 to 30.17 millimetres.",
          "Fourth case: a hole of nominal 12.0 millimetres with a tolerance of plus 0.2 and minus 0.0, so its limits are 12.0 to 12.2, mating with a pin of nominal 11.8 millimetres with a tolerance of plus 0.0 and minus 0.1, so its limits are 11.7 to 11.8. The minimum clearance is 12.0 minus 11.8, which is 0.2 millimetres, and the maximum is 12.2 minus 11.7, which is 0.5 millimetres.",
        ],
      },
      {
        heading: "What this lesson does not establish",
        body: "This lesson teaches tolerance notation and the arithmetic of ranges. It is not a validated engineering result and it does not establish that any part is acceptable.",
        paragraphs: [
          "It does not establish an inspection instruction, an acceptance decision or a disposition for any part. A real decision needs the governing drawing revision, the specified datum, the measurement method, the instrument and an uncertainty budget, and none of those is supplied by the arithmetic on this page.",
          "It does not establish that the root-sum-square figure is valid for any particular process. That method depends on an assumption of independent variation, and a real assembly may violate it. The worst case remains the safe bound, and the statistical figure is offered only as a comparison.",
          "It does not establish any standard, fit designation or rule for edge distance and clearance. The one-diameter margins and the fit examples here are illustrative, and a real design would follow the applicable standard and the advice of a responsible engineer.",
          "It does not establish the cost, the manufacturability or the process capability of any tolerance. The relationship between tolerance and cost described above is general, and real limits depend on the material, the process and the equipment that will actually be used.",
        ],
        links: [
          [
            "Previous lesson: mass and weight",
            "/learn/foundations/mass-and-weight/",
          ],
          [
            "Coordinates and edge distance",
            "/learn/foundations/coordinates-and-clearance/",
          ],
          ["See the eight learning tracks", "/learn/paths/"],
          ["Return to the Learn hub", "/learn/"],
        ],
      },
    ],
  },
];

/**
 * Depth content for the Learn cluster and the ZylForge Learn product page.
 *
 * Seven routes — /learn/android/, /learn/ios/, /learn/tools/, /learn/ai-tutor/,
 * /learn/institutions/, /learn/educators/ and /products/zylforge-learn/ — were
 * short stubs between roughly 150 and 224 words, most of them sharing the same
 * three-section shape. Each entry here replaces that stub with structure
 * specific to the question the route answers.
 *
 * Claim discipline is the same as the rest of the site. Engineering is in
 * development, ZylCode is planned, Learn is an educational preview, and
 * Services are human-delivered work beginning with a scope review. Nothing
 * here claims a store listing, a signed build, an accreditation, a partner
 * institution, a connected model, a released tool, a price or a date. Every
 * worked example is labelled illustrative, and every limit is stated in the
 * same paragraph as the claim it bounds.
 */
import type { PageContent } from "../types";

export const learnDepth: PageContent[] = [
  {
    path: "/learn/android/",
    title: "The Android preview, and the learning it is meant to support.",
    eyebrow: "Learn · Android educational preview",
    description:
      "What the Android educational preview is for, what it deliberately leaves out, and why a preview of learning software is not a store listing, a signed public release or a device support commitment.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "What the Android preview is for",
        body: "The Android direction exists to test one question: whether measurement and estimation can be taught usefully on a device a learner already carries, away from a desk and away from a browser tab.",
        paragraphs: [
          "The preview is educational software in the plain sense. It is a place to meet an idea, work through an example with numbers and units attached, try a practice case and check an answer against a stated method. The subject matter is deliberately narrow: length, area, volume, mass, tolerance and the arithmetic that connects them. Those are the ideas a learner needs before any tool becomes useful rather than mysterious.",
          "A device changes the shape of a lesson more than its content. A phone is with the learner at the bench, in the workshop, on a site visit or on a train. A worked example that can be opened in those places is more likely to be used than one that waits for a desktop session, and use is the precondition for learning. That is the argument for a mobile direction, and it is an argument about access rather than about capability.",
          "The preview is also a way to discover what does not work. Touch targets, text scaling, small screens and interrupted sessions stress a lesson differently from a browser window. Some of those stresses will produce design lessons worth keeping. None of them, on its own, says anything about whether a learner understood the material; that requires a study this preview has not been part of and could not describe.",
          "Read what follows as a description of intent and of present limits. The Android direction is an educational preview. It is not a released application, and nothing here should be read as a statement that a learner can install it today.",
        ],
        items: [
          "Meeting a concept with a worked example attached",
          "Practising estimation with stated units",
          "Checking an answer against a published method",
          "Reading a boundary before trusting a number",
        ],
      },
      {
        heading: "Why a device changes the learning",
        body: "Portability is usually described as convenience. For measurement and estimation it is closer to a change in the kind of practice a learner can actually do.",
        paragraphs: [
          "Estimation is a skill learned by repetition in context. A learner who estimates the mass of a plate at a desk is doing something slightly different from a learner who estimates it while standing next to the plate. The second learner can measure the real thing and compare, which closes the loop between a guess and a check. A phone makes that loop available in the place where the question arises.",
          "The counter-argument is equally real. A phone session is easily interrupted, the screen is small for a diagram, and a learner working on a phone has fewer ways to lay out a calculation than one at a desk. Those are not reasons to avoid the platform. They are reasons to design short, self-contained exercises rather than long reading, and to treat every lesson as something that may be abandoned halfway through.",
          "There is also a data question. A lesson that works offline, or mostly offline, behaves differently from one that depends on a live service. This page does not claim a particular offline scope for the preview. It notes only that the question has to be answered before a learner depends on the app in a workshop with poor signal, and that answering it is part of what the preview stage is for.",
        ],
        items: [
          "Useful for a short practice case between other work",
          "Useful for checking a value against a real object nearby",
          "Poor for a long reading session or a large diagram",
          "Poor as the only record of what a learner has studied",
        ],
      },
      {
        heading: "What is deliberately limited in the preview",
        body: "A preview is honest only if its limits are named. Several of the limits below are deliberate, not temporary gaps waiting to be quietly filled.",
        paragraphs: [
          "The educational geometry in the preview illustrates ideas. Some operations approximate a construction rather than reproducing it exactly, and an illustration of a shape is not a measured model of a part. Nothing in the preview is a validated computation, a solver result, a tolerance assessment or a safety decision. Those boundaries are not caveats added for the website; they describe what educational software of this kind can responsibly do.",
          "The preview also does not carry a device support matrix. Different Android versions, screen sizes, input methods and accessibility settings behave differently, and no tested list of supported devices has been established. A learner reading this page should not infer that any particular phone is known to work, and should not infer that a device that happens to run the preview is a supported one.",
          "Finally, the preview is not connected to an institution, a course or a qualification. It does not issue a credential, it does not record progress for anyone other than the learner in front of it, and it does not report to a teacher. Those are separate directions with their own requirements, and none of them is established here.",
        ],
        items: [
          "No validated engineering computation",
          "No solver, tolerance sign-off or safety decision",
          "No published device support list",
          "No credential, cohort record or teacher reporting",
        ],
      },
      {
        heading: "Measurement and estimation on a phone screen",
        body: "The example below is illustrative. It is not a learner result, not a measured outcome and not a real part. It exists to show the kind of exercise the preview is aimed at, and its numbers are chosen so the arithmetic can be checked by hand.",
        paragraphs: [
          "Suppose a learner is asked to estimate the mass of a mild steel plate measuring 300 mm by 200 mm by 6 mm. The volume is 0.300 metres times 0.200 metres times 0.006 metres, which is 0.00036 cubic metres. Taking a density of about 7850 kilograms per cubic metre, the mass is roughly 2.8 kilograms. A learner can sanity-check that figure against a known plate of similar size before trusting it, which is the habit the exercise is really teaching.",
          "The point of the exercise is not the number. It is the sequence: write the dimensions with units, convert to consistent units, compute the volume, apply a density that carries its own unit, and check the order of magnitude. A learner who can reproduce that sequence can do it for a plate the preview has never seen, which is the difference between learning a value and learning a method.",
          "The illustrative figure depends on assumptions the exercise should state: that the plate is flat and of nominal thickness, that the density is representative of the grade, and that no coating or hole changes the volume meaningfully. If those assumptions are not stated, the number looks more exact than it is. Stating them is part of the lesson, not a footnote to it.",
        ],
        items: [
          "Dimensions written with units before any arithmetic",
          "All lengths converted to the same unit",
          "Volume computed and checked for order of magnitude",
          "Density applied with its unit, and its source named",
          "Assumptions written down beside the result",
        ],
      },
      {
        heading: "What a learning session is meant to contain",
        body: "A lesson that ends at a definition has not taught estimation. The preview is aimed at a session with five parts, each of which exists to close a specific gap.",
        paragraphs: [
          "It begins with a concept stated plainly, in the learner's terms, with no appeal to a tool. It continues with a worked example that carries units through every step, so the arithmetic can be followed rather than admired. It then offers a practice case the learner works alone, followed by an answer that shows the method rather than only the result. That order matters, because an answer given before an attempt replaces practice with reading.",
          "The fifth part is a boundary: a short statement of what the example does not establish. A learner who has just computed a mass should know that the computation did not approve a part, did not account for every real-world variable and does not replace a drawing. A lesson that omits that statement teaches a habit of over-trusting the last number it produced, which is the opposite of what an engineering education is for.",
          "This structure is a direction, not a description of a released interactive tool library. No complete set of interactive web tools is offered yet, and the preview does not itself provide the full five-part session for every topic. The structure is what the material is being built towards, and it is stated here so that a future tool can be measured against it rather than judged by appearance.",
        ],
        items: [
          "Concept in plain language",
          "Worked example with units at every step",
          "Practice case worked alone",
          "Answer that shows the method",
          "Boundary statement on what the example does not prove",
        ],
      },
      {
        heading: "The distribution position, stated plainly",
        body: "The honest position on distribution is short, and it is better stated plainly than left to inference.",
        paragraphs: [
          "There is no store listing. No install badge, download link or marketplace page is offered as available. A learner cannot obtain the preview from this website, and this page is not a release announcement. A route existing on a website says that a page exists, not that software does.",
          "There is no signed public release. A build that a person could install on their own device, with the provenance and signing that implies, has not been established as a public artefact. The Android direction is a source direction and an educational preview, and the distinction between those two things and a shipped app is the whole point of the sentence.",
          "There is no device support matrix and no institution deployment. No list of tested devices is published, and no school, college or training provider has been established as running the preview. Where a later section of this site describes an institution path, that path begins with a conversation and a separate review, not with an installed app.",
          "Stating these absences is not a formality. A preview described without them invites a reader to assume a download exists somewhere, and the cost of that assumption falls on the reader who goes looking and finds nothing.",
        ],
        items: [
          "No store listing or install badge",
          "No signed public release",
          "No device support matrix",
          "No institution deployment",
        ],
      },
      {
        heading: "Accessibility and device variation as first-order concerns",
        body: "On a phone, accessibility is not a feature added after the lesson works. It shapes whether the lesson works at all for a large share of learners.",
        paragraphs: [
          "Text scaling, contrast, touch-target size, input method and screen-reader behaviour all change how a lesson is experienced. A diagram that is legible at the default setting may be unusable at a large text size, and a calculation laid out across a wide row may not reflow on a narrow screen. These are design constraints that have to be met before a lesson can be called usable, not improvements applied afterwards if there is time.",
          "The variation across devices compounds the problem. A lesson that behaves well on one phone may behave poorly on another with a different aspect ratio or a different Android version. Without a tested device list, no claim about accessibility on any specific device can be supported, and this page does not make one. It states the concern and leaves the measurement for a stage that can produce it.",
          "What can be said is that accessibility and device variation are treated as first-order concerns in the direction, because a learning tool that excludes learners is not doing the job it was built for. The specific tests, devices and assistive technologies have not been run and are not reported here. A later accessibility record would be the place to find them if they are.",
        ],
        items: [
          "Text scaling without clipping or overlap",
          "Contrast that holds at large and small text sizes",
          "Touch targets usable without precise aim",
          "Screen-reader order that follows the lesson",
          "Layouts that reflow on a narrow screen",
        ],
      },
      {
        heading: "How the preview relates to the web lessons and the product",
        body: "The Android preview is one part of a larger Learn direction, and its relationship to the other parts is worth stating so that none of them is mistaken for another.",
        paragraphs: [
          "The web lessons are readable in a browser and are independent of any app installation. They carry the worked examples, practice and checks that this page describes in principle. The Android direction is an attempt to carry a comparable experience to a device, not a replacement for the web material and not a different curriculum. A learner who reads the web lesson has not missed a step by not having the app.",
          "ZylForge Learn is the product direction that contains both. Its status is an educational preview, and its platform directions have separate states: Android is an educational preview with a source direction, while iOS is in development with its distribution not established. None of those states is a released application, and the product page states the same limits as the platform pages rather than a broader version of them.",
          "Keeping the pieces distinct matters because it is easy to read a product page, a platform page and a lesson as one claim. They are three claims with three different scopes, and the honest reading is the narrowest one that each page actually supports. Where a page is silent about something, that silence is not an assurance that the thing exists.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes an educational preview and the learning it is meant to support. It does not describe a released application, and it makes no claim about a capability a learner can use today.",
        paragraphs: [
          "It does not establish that the Android preview is available to install, on any store or by any other route. It does not establish a signed public release, a device support matrix or a tested offline scope. It does not establish that any institution, course or provider uses it, or that any learner has used it in a classroom.",
          "It does not establish that the educational geometry, the worked examples or the arithmetic in the preview have been validated for engineering use. They are teaching material. An educational model does not approve a part for manufacture, and nothing here should be read as a design, tolerance or safety decision.",
          "It does not establish a learning outcome. No study has measured whether a learner using the preview understands more than one who does not, and no figure of that kind is offered. The illustrative example is labelled precisely so that it cannot be mistaken for a measured result.",
          "It does not establish a release date, a price or a support commitment. Those would require a released product, an agreed scope and a decision that has not been made. Until then, the Android direction remains an educational preview with the limits stated above.",
        ],
        links: [
          ["Read the Learn hub", "/learn/"],
          [
            "Work through the first web lesson",
            "/learn/foundations/units-and-estimation/",
          ],
          ["Check the iOS development status", "/learn/ios/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/learn/ios/",
    title: "The iOS direction, and the obligations it has not yet met.",
    eyebrow: "Learn · iOS development status",
    description:
      "What the iOS learning direction is intended to become, the platform obligations that would have to be met before any distribution, and why an in-development direction is not a TestFlight build or a store listing.",
    status: "PLANNED",
    action: "/releases/",
    sections: [
      {
        heading: "The intended iOS learning experience",
        body: "The iOS direction is aimed at the same learning problem as the Android preview: meeting measurement and estimation on a device the learner carries, with worked examples, practice and checks that fit a short session.",
        paragraphs: [
          "The intended experience follows the same five-part shape described elsewhere in the Learn material. A concept is stated in plain language, a worked example carries units through every step, a practice case is worked alone, an answer shows the method, and a boundary states what the example does not establish. The subject matter is the arithmetic of length, area, volume and mass, which is the ground a learner needs before a tool becomes useful.",
          "The repository includes SwiftUI education source, adaptive colour definitions and typography oriented towards Dynamic Type. Those are implementation foundations. They are not evidence of a completed application, and they are not evidence that the intended experience works on any device. Source that exists and software that runs are two different states, and this page describes the first.",
          "This page therefore describes a direction rather than a product. It sets out what the iOS experience is meant to do, what would have to be true before it could be offered to a learner, and what remains unestablished. It does not claim that any part of the experience is available, and it does not imply that a build is close to release.",
        ],
      },
      {
        heading: "What a native platform direction implies",
        body: "Choosing a native direction rather than a shared one is a decision with consequences, and those consequences are part of what has to be met before a release.",
        paragraphs: [
          "A native approach gives access to platform behaviour that a shared layer tends to approximate: the platform's own accessibility features, its text scaling, its performance characteristics and its conventions for storage and interruption. For a learning app, that access is valuable because a lesson that respects the platform's accessibility settings is more likely to be usable by more learners.",
          "The cost is duplication. A native direction means a second codebase, a second testing path and a second set of platform obligations, and the two platforms can drift apart unless the learning content is kept deliberately aligned. The material that matters for learning — the concepts, the worked examples, the checks — should be the same on both. The way a learner interacts with it should follow each platform's own conventions.",
          "This page does not claim that a particular implementation is complete, that a component library is shared, or that the two platforms behave identically. It records that a native direction has been chosen and that the obligations that follow from that choice are not yet met. Which of them are hardest is a judgement the work will make, not this page.",
        ],
      },
      {
        heading: "Platform obligations before any distribution",
        body: "Distribution on a mobile platform is not a button. It is a set of obligations that have to be met and evidenced before a build can reach a learner.",
        paragraphs: [
          "The obligations are familiar to anyone who has shipped on a mobile platform: a reproducible signed build, a review process that can reject the app, accurate privacy declarations, a device and OS coverage record, an accessibility review, and a distribution record that says what was released and when. Each is a gate rather than a formality, and a build that fails any of them does not reach a learner.",
          "This page names the obligations because naming them is the honest way to describe an in-development platform. It would be easy to write a page that talks only about the intended experience and leaves the reader to assume the rest is a matter of time. That reading would be wrong, and the obligations are the reason.",
          "None of these obligations is established for iOS here. There is no signed build, no completed review, no filed privacy declaration and no device coverage record. The direction is in development, and this page states the work that remains rather than implying that it has been done.",
        ],
        items: [
          "A reproducible signed build",
          "A platform review that can reject the app",
          "Accurate privacy declarations",
          "A device and OS coverage record",
          "An accessibility review",
          "A distribution record naming what was released",
        ],
      },
      {
        heading: "Signing, provisioning and why they are not a formality",
        body: "Signing is what ties a build to an accountable publisher and lets a device verify that the software it runs came from that publisher unchanged.",
        paragraphs: [
          "Without signing, there is no way for a device to distinguish a build that came from its publisher from one that has been altered. Provisioning is the related mechanism that decides which devices are permitted to run a build during development and testing. Together they are what make a distribution claim meaningful, because they connect a running copy of the software to a source that can be identified.",
          "The practical consequence is that a build can exist without being distributable. Source can compile, a development copy can run on a controlled device, and yet no signed artefact exists that could be offered to a learner. The two states are easy to conflate in prose and impossible to conflate on a device, which is exactly why this page does not claim a signed build.",
          "No signed iOS build is claimed here. No provisioning profile, no release certificate and no distribution artefact are described as existing. What exists is a direction and some implementation source, and neither of those is a signed build.",
        ],
      },
      {
        heading: "Privacy declarations and the data a learning app touches",
        body: "A learning app touches data that a platform requires an app to declare: what is collected, why it is collected, where it goes and how long it is kept.",
        paragraphs: [
          "A learning app can hold progress, answers to practice cases, preferences and, if accounts exist, identity data. Each of those categories changes the declaration. A version that keeps everything on the device has a different privacy position from one that synchronises to a server, and the difference is not a detail to be settled later; it determines what the app must declare and what a learner is entitled to know before using it.",
          "The direction has to decide whether progress is local-only, whether it is attached to an account, and whether any part of a session leaves the device. Those decisions come before the declaration, and the declaration comes before distribution. This page does not claim that any of those decisions has been made.",
          "It also does not describe what data the iOS app would collect, because no such description has been reviewed. A privacy declaration that has not been filed and reviewed is not a privacy position, and this page does not present one. Where a later privacy page exists, it will be the source for what is actually declared.",
        ],
      },
      {
        heading: "Device coverage and the testing it would require",
        body: "Apple devices vary in screen size, operating-system version, text-scaling setting and input method, and a claim about a platform has to say which of those were tested.",
        paragraphs: [
          "Simulator testing and physical-device testing answer different questions. A simulator is useful for layout, logic and a first pass at accessibility behaviour. It does not exercise the camera, the real performance of a device, the behaviour of a large text setting on a small screen, or the way a session is interrupted by a call. A distribution claim rests on physical-device evidence as well as simulator evidence.",
          "No tested device list exists for the iOS direction. There is no record of which screen sizes, which OS versions or which accessibility settings were exercised. Without that record, no claim about device coverage can be supported, and this page does not make one. A reader should not infer that any particular iPhone or iPad is known to work.",
          "This absence is stated rather than hidden because it is the kind of gap that is easy to leave implicit. A page that describes an intended experience without naming the untested devices invites the reader to fill the gap with an assumption, and the assumption would be generous.",
        ],
        items: [
          "No tested screen-size list",
          "No tested OS-version list",
          "No physical-device evidence recorded",
          "No accessibility-settings test record",
        ],
      },
      {
        heading: "How iOS and Android stay consistent without being identical",
        body: "Two platform directions raise a question: should the learning experience be the same on both, or should each platform be allowed its own shape?",
        paragraphs: [
          "The answer that serves learning best is that the content should be consistent and the interaction should follow each platform. A learner who moves between an Android device and an iPhone should meet the same concepts, the same worked examples and the same checks, because those carry the learning. They should not have to relearn how to navigate, because that is friction that does not teach anything.",
          "Consistency of content is a discipline rather than a mechanism. It means the worked examples are authored once and presented on each platform, and that a change to an example is a change to the material rather than a change to one app. This page does not claim that such a shared content pipeline exists, and it does not claim that the two platforms currently present identical material.",
          "The reason to state this here is that a future reader will want to know whether the two platforms are the same. They are intended to be the same in what they teach and different in how they are operated, and neither the shared material nor the platform-specific interaction is established today.",
        ],
      },
      {
        heading: "How a reader should treat an in-development platform",
        body: "An in-development direction is a statement about work, not about availability, and it should be read that way.",
        paragraphs: [
          "A route existing on a website is not evidence that software exists. A page describing an intended experience is not evidence that the experience is available. A repository containing source is not evidence that a build runs, and a build that runs is not evidence that a signed artefact exists. Each of those steps is a real step, and this page is careful to say which one the iOS direction has reached.",
          "It has reached the stage of a direction and some implementation source. It has not reached a signed build, a review, a declaration or a device coverage record, and it has not reached distribution. No date is offered for reaching them, because a date without a plan and an owner would be a promise the work cannot keep.",
          "What a reader can do meanwhile is real. The web lessons are readable now, the Android preview is an educational preview with its own stated limits, and the release record is the place to look for any change in status. A change in status would be recorded there rather than announced by a page quietly softening its wording.",
        ],
      },
      {
        heading: "What would change on this page if a build existed",
        body: "A status page is only useful if a reader can tell what would change it. For the iOS direction the changes are specific, and each one would be recorded rather than implied.",
        paragraphs: [
          "The first change would be a signed, reproducible build, with the provenance that signing provides. Until that exists, no distribution claim is supportable, and this page would say so regardless of how much implementation work had been done. A build that runs is not the same thing as an artefact that can be offered.",
          "The second would be a device and operating-system coverage record: which devices, which versions and which accessibility settings were exercised, including the ones that were not. A coverage record that lists only the devices that worked is not a coverage record, and it would be of little use to an institution deciding what to depend on.",
          "The third would be a reviewed privacy declaration, stating what the app collects, why it collects it, where it goes and how long it is kept. Without that, a learner could not make an informed choice about using the app and an institution could not assess it against its own obligations.",
          "The fourth would be an accessibility review run with assistive technology rather than asserted in prose. Only after that would this page describe the experience as usable rather than intended, because usable is a claim that rests on evidence and intended is a claim that rests on a plan.",
          "Until those exist, this page describes a direction. When one of them is met, the release record is where it would appear first, and this page would change to match that record rather than lead it.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes an in-development platform direction. It does not describe a released application, and it makes no claim about availability on any device.",
        paragraphs: [
          "It does not establish that an iOS build exists, that it is signed, or that it could be installed by anyone. It does not establish a TestFlight invitation, an App Store listing, a download, a subscription or a release-date commitment. None of those is offered, and none should be inferred from the existence of this page.",
          "It does not establish that the intended learning experience works, or that it has been tested on any device. No device coverage, accessibility or performance evidence is reported here. The implementation source described is a foundation, not a demonstration that the experience is complete or correct.",
          "It does not establish a privacy position. No declaration has been filed and reviewed, and this page does not describe what data an iOS build would collect, because that description does not yet exist in a reviewed form.",
          "It does not establish parity with the Android preview. The two platforms are intended to teach the same material and are not claimed to present it identically today, and neither is a released application.",
        ],
        links: [
          ["Read the Learn hub", "/learn/"],
          ["Check the Android preview status", "/learn/android/"],
          ["Review the release record", "/releases/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/learn/tools/",
    title: "What a trustworthy engineering tool has to say about itself.",
    eyebrow: "Learn · Calculators and reference tools",
    description:
      "The standard a trustworthy engineering calculator or reference tool has to meet — stated units, stated assumptions, visible working, stated limits and a result that can be checked by hand — and the honest position that no tool is released.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "What makes an engineering tool trustworthy",
        body: "A calculator is easy to build and hard to trust. The difference is rarely the arithmetic. It is everything the tool says about the arithmetic it is doing.",
        paragraphs: [
          "A trustworthy tool is transparent in five ways. It states the units it works in. It states the assumptions its calculation rests on. It shows its working rather than only its result. It states the limits of what the result can support. And it lets a reader reproduce the result by hand, at least in principle, so that the tool is a convenience rather than an authority.",
          "An untrustworthy tool does the opposite by omission. It returns a number formatted to several decimal places, in units the reader has to guess, resting on assumptions the reader never sees, presented as if the number were a fact. The formatting is what makes it dangerous, because precision reads as accuracy to almost everyone.",
          "This page is about the standard rather than about a product. It describes what an educational calculator or reference tool would have to do to be worth using, and it states plainly that no such tool is released on this site. The standard is written down here so that a future tool can be held to it, and so that a reader can judge one when it appears.",
        ],
        items: [
          "State the units it works in",
          "State the assumptions it rests on",
          "Show the working, not only the result",
          "State the limits of the result",
          "Allow the result to be checked by hand",
        ],
      },
      {
        heading: "State the units before the answer",
        body: "The single most common way an engineering calculation goes wrong is a unit that was assumed rather than stated, and a tool that hides its units invites exactly that error.",
        paragraphs: [
          "Consider an illustrative example. A tool is asked for the mass of a bar and returns the number 12.6. It does not say whether the result is in kilograms or pounds, and it does not say whether the dimensions it was given were read in millimetres or inches. A reader who assumes kilograms and millimetres gets one answer; a reader who assumes pounds and inches gets a different one, and both readers have the same confidence in the tool.",
          "A trustworthy tool removes that ambiguity at the input, not the output. It asks for dimensions with their unit attached, it asks for the density with its unit attached, and it returns the result with its unit attached. It never asks a reader to remember which convention was in force. If it has a default, it states the default on the same line as the field.",
          "The example above is illustrative and deliberately incomplete, because the point is the omission rather than the number. No tool described on this page is released, so the example shows the class of error that the standard is designed to prevent.",
        ],
      },
      {
        heading: "State the assumptions a calculation rests on",
        body: "Every engineering result rests on assumptions, and a tool that does not surface them is asking the reader to trust a judgement they cannot see.",
        paragraphs: [
          "A mass estimate assumes a density, and that density assumes a material grade and a temperature. A volume calculation assumes a shape, and the shape assumes that the real part matches it. A tolerance figure assumes a process and a measurement method. None of these assumptions is unreasonable, and all of them are invisible unless the tool chooses to show them.",
          "The test is simple. A reader should be able to look at a result and see, without leaving the tool, what had to be true for the result to hold. If the tool assumed a nominal thickness, the reader should know. If it assumed a density of 7850 kilograms per cubic metre, that figure should be on the screen with its unit, not buried in documentation the reader will never open.",
          "An educational tool should go further and make the assumptions part of the lesson. A learner who sees the density and its unit learns that the number is a choice rather than a fact. A learner who never sees it learns to treat the output of software as authoritative, which is the habit the whole standard exists to prevent.",
        ],
        items: [
          "Material density and its unit",
          "Whether a thickness is nominal or measured",
          "Whether a shape is idealised",
          "Whether allowances such as coating are included",
          "Which standard, if any, a figure comes from",
        ],
      },
      {
        heading: "Show the working, not only the result",
        body: "A result a reader cannot follow is a result a reader cannot check, and an unchecked result is not much better than a guess.",
        paragraphs: [
          "Showing the working means the tool displays the intermediate quantities as well as the final one. For a mass calculation it would show the volume, the density and the multiplication, each with its unit. A reader can then see that the volume has units of cubic metres, that the density has units of kilograms per cubic metre, and that the units cancel to leave kilograms. That cancellation is a check in itself.",
          "The working also makes an error visible. If a reader sees a volume with the wrong order of magnitude, the mistake is caught before the final number is trusted. If the tool shows only the result, the same mistake passes through unnoticed, because there is nothing to compare it against.",
          "A tool that shows its working is also a better teaching tool, because the method is the thing worth learning. A learner who can reproduce the sequence can apply it to a case the tool has never seen. A learner who has only the answer has learned a value, not a method.",
        ],
      },
      {
        heading: "State the limits of a result",
        body: "A result has a boundary, and a trustworthy tool states it in the same place as the result rather than leaving it to the reader to discover.",
        paragraphs: [
          "The limits take a predictable form. The result is an estimate rather than a measurement, so it carries the uncertainty of its inputs. It applies to an idealised shape, so a real part may differ. It does not account for every variable, so it is a starting point rather than a conclusion. And it is not an approval of anything, because a calculation is not a decision.",
          "An educational tool should state these limits plainly beside the output. A short line such as an estimate based on nominal dimensions and a stated density, not a measurement, not a manufacturing approval, does more for a learner than a page of caveats elsewhere. The limit has to travel with the number, because the number is what gets copied and used.",
          "Stating the limit in the same paragraph as the claim is a discipline this whole site follows, and it applies most sharply to a tool. A tool that returns a number without a boundary is teaching a reader to over-trust it, which is a worse outcome than returning no number at all.",
        ],
      },
      {
        heading: "Check the result by hand",
        body: "The final test of a trustworthy tool is that its result can be reproduced by a person with a pencil, at least to the accuracy the decision needs.",
        paragraphs: [
          "This is a demanding standard, and it is deliberately so. It rules out tools whose method is hidden behind a computation a reader cannot follow, and it rules out tools whose result depends on data the reader cannot see. What remains is a tool that is a convenience: it saves arithmetic, and it does not ask for trust it has not earned.",
          "The check does not have to be exact. An order-of-magnitude check catches the errors that matter most: a unit that did not convert, a factor of a thousand, a dimension entered twice. A reader who can say that the answer is plausible because the volume times the density should be around that size has done the check that keeps a tool honest.",
          "A tool designed for checking also designs for teaching. If the result can be checked by hand, the method can be learned by hand, and the tool becomes a place to practise rather than a place to get answers. That is the point of an educational tool, and it is why the standard is stated in terms of checkability rather than in terms of features.",
        ],
        items: [
          "Reproduce the volume from the dimensions",
          "Confirm the units cancel correctly",
          "Sanity-check the order of magnitude",
          "Compare against a known similar case",
        ],
      },
      {
        heading: "What an educational tool does not do",
        body: "The clearest way to describe an educational tool is to say what it is not, because the boundary is what keeps it useful rather than misleading.",
        paragraphs: [
          "An educational tool does not approve a part for manufacture. It does not certify a design, sign off a tolerance or replace a drawing. It does not tell a reader that a component is safe, that a joint will hold or that a process will work. Those are engineering decisions that rest on more than a calculation, and no calculator, however careful, can make them.",
          "An educational tool also does not replace a validated engineering package. A teaching calculator and a design tool with a verification record are different instruments with different scopes. The educational tool teaches a method and shows its assumptions; the engineering package carries the evidence of how its results were verified. Presenting the first as the second would be a category error.",
          "Stating this boundary is not a hedge added to protect the tool. It is the boundary that makes the tool honest. A learner who understands that a mass estimate is not a manufacturing approval has learned something that matters, and a tool that blurs the distinction has taught the wrong lesson even if its arithmetic is perfect.",
        ],
      },
      {
        heading: "The reference-tool direction and its current state",
        body: "The direction includes reference material as well as calculators: unit tables, common densities, tolerance guidance and the small facts a learner reaches for repeatedly.",
        paragraphs: [
          "A reference tool has the same obligations as a calculator, with one addition. A number in a table has a source, and a trustworthy table names it. A density figure without a standard, a tolerance figure without a process and a conversion without a defined convention are all the same failure: a value presented as if it were universal when it is not.",
          "The direction is to publish reference material that names its sources, states its units and dates its values, so that a reader can trace a figure back to where it came from. That is a higher bar than a list of numbers, and it is the bar the material would have to meet before it was published.",
          "The current state is that no such tool or reference library is released on this site. There is a direction, a standard and a set of web lessons that teach the reasoning behind the numbers. There is no interactive calculator, no published table and no downloadable reference, and this page does not claim otherwise.",
        ],
      },
      {
        heading: "How a lesson and a tool work together",
        body: "A tool and a lesson do different jobs, and the direction places the lesson first so that the tool has something worth supporting.",
        paragraphs: [
          "The lesson teaches the reasoning: what a unit is, how a dimension becomes a volume, why a density carries a unit and how a result is checked. The tool accelerates the arithmetic once that reasoning exists. Reversed, the tool substitutes for the reasoning and leaves the learner with an output they have no way to judge, which is the state the standard is written to avoid.",
          "An illustrative division of labour makes the point. A learner works the plate-mass example by hand first, following each step and checking that the units cancel. Only then does a tool repeat the calculation, and the learner's task is to compare the tool's result with their own and explain any difference. That comparison is the check that keeps the tool honest, and it only exists if the learner did the work first.",
          "The direction also means a tool should show the same working a learner would write, rather than a compressed result. If the tool's output cannot be laid beside the learner's by-hand work, the comparison is impossible and the check disappears. A tool designed for learning is therefore a tool that displays its intermediate quantities, not one that hides them behind a single number.",
          "This is a design principle rather than a released feature. No tool is released on this site, and the principle is stated so that a future tool can be judged against it rather than accepted on appearance.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes the standard a trustworthy tool would have to meet. It does not describe a released tool, and it makes no claim about any calculation a visitor can perform here.",
        paragraphs: [
          "It does not establish that any calculator, reference table or engineering tool is available on this site. No tool is released, and no download, web tool or app is offered. The standard is a specification, not a product announcement.",
          "It does not establish that an educational tool approves a part for manufacture, certifies a design or makes a safety decision. An educational tool does not approve a part for manufacture, and nothing described here should be read as engineering sign-off.",
          "It does not establish that any figure used as an example is a recommended value. The illustrative numbers are chosen to make the arithmetic checkable and are not a data source. A reader who needs a density, a tolerance or a conversion should consult a source appropriate to their work.",
          "It does not establish a release date, a price or a support commitment for any tool. Those would require a released product and an agreed scope, and neither exists for this direction.",
        ],
        links: [
          ["Read the Learn hub", "/learn/"],
          [
            "Work through the first web lesson",
            "/learn/foundations/units-and-estimation/",
          ],
          ["Review the AI tutoring direction", "/learn/ai-tutor/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/learn/ai-tutor/",
    title: "The tutoring direction, and why nothing here runs a model.",
    eyebrow: "Learn · AI tutoring direction",
    description:
      "What an AI tutor would have to get right before it could be trusted for learning — cite sources, admit uncertainty, refuse to certify and never invent a result — and the plain position that no model provider is connected on this site.",
    status: "PLANNED",
    action: "/assistant/",
    sections: [
      {
        heading: "The tutoring direction, and the shell that exists today",
        body: "The tutoring direction is a plan. What exists today on this website is a source-finding assistant: a local shell that helps a visitor locate approved pages, with no model provider connected.",
        paragraphs: [
          "The shell does a narrow and useful job. It takes a question, looks through the pages that have been written and reviewed, and points the visitor at the ones that may answer it. It does not generate an answer of its own, it does not call a model, and it does not reach the network. It is closer to an index with a friendly front than to a tutor.",
          "The tutoring direction is a larger ambition. It imagines a learner asking a question about a worked example and receiving an answer that is grounded in the material, cites the page it came from, admits when it does not know and refuses to certify anything. That is a genuinely useful thing to build, and it is a plan rather than a capability.",
          "This page is careful about the difference because the difference is easy to blur. A page describing an AI tutor can read as though the tutor exists. Nothing on this site runs a model, no network AI is activated, and no conversation a visitor has here is generated. The direction is stated so it can be judged, not so it can be assumed.",
        ],
      },
      {
        heading: "Why a local source-finding shell is not a tutor",
        body: "Finding a page and teaching a concept are different jobs, and a tool that does the first well should not be described as doing the second.",
        paragraphs: [
          "A source finder answers the question of where to look. It returns a page, and the page does the teaching. A tutor answers the question the learner actually asked, in the learner's terms, and connects it to the material. The first is a retrieval problem; the second involves understanding what the learner is confused about, which is a different and harder task.",
          "A source finder also cannot handle a question the material does not cover. It can only return pages that exist. A tutor that cannot answer would have to say so and explain the gap, which is a behaviour the shell was not built to have and does not have. The shell simply finds nothing, and finding nothing is not the same as admitting ignorance.",
          "Keeping the two apart is not pedantry. If the shell were described as a tutor, a learner would reasonably expect it to explain, correct and adapt, and it does none of those. Calling it what it is protects the learner from a reasonable expectation the tool cannot meet.",
        ],
      },
      {
        heading: "Cite the source or say nothing",
        body: "The first obligation of a tutor that could be trusted for learning is that every substantive answer points at a source the learner can read.",
        paragraphs: [
          "An uncited answer is unfalsifiable. A learner cannot check it, cannot see where it came from and cannot tell whether it is a summary of reviewed material or a plausible sentence assembled on the spot. For a subject where a wrong number can matter, that is not an acceptable basis for an answer.",
          "A cited answer is different in kind. It names the page, the lesson or the passage the answer rests on, so the learner can read the original, compare it with the answer and form a view. The citation also constrains the tutor, because an answer that cannot be tied to a source has to be withheld rather than improvised.",
          "This is a demanding standard, and it has a consequence worth stating: a tutor built to it will sometimes have nothing to say. That is the correct behaviour. An educational tool that invents a source, or cites a page that does not say what the answer claims, is worse than one that declines, because it teaches the learner to trust a citation without checking it.",
        ],
      },
      {
        heading: "Admitting uncertainty as a feature",
        body: "A tutor that never expresses doubt is not more confident than one that does. It is less honest, and the difference shows up exactly where a learner most needs help.",
        paragraphs: [
          "Uncertainty in engineering education is not a defect to be hidden. A result depends on assumptions, a figure depends on a standard, and a method depends on a context. A tutor that states its confidence and its assumptions is teaching the learner to think the same way. A tutor that answers every question with equal fluency teaches that everything it says carries equal weight, which is false.",
          "Admitting uncertainty also protects against the failure mode that matters most: a confident wrong answer. A learner cannot easily tell a correct answer from a plausible one, so the tutor's willingness to say it is unsure is the learner's main signal that a check is needed. Remove that signal and the learner has no way to triage what to trust.",
          "For a planned tutor, this means uncertainty is a designed behaviour rather than a fallback. The tutor would have to recognise the boundary of what its sources support and say so plainly, in the same answer, rather than presenting a guess with the same tone as a citation.",
        ],
        items: [
          "State confidence alongside the answer",
          "Name the assumptions the answer depends on",
          "Say when the sources do not cover the question",
          "Point the learner at a check rather than a conclusion",
        ],
      },
      {
        heading: "Refusing to certify, and why that is not evasive",
        body: "A tutor should refuse to certify a design, approve a part or declare a result correct. That refusal is a feature of an honest educational tool, not a limitation to be apologised for.",
        paragraphs: [
          "Certification is a judgement that rests on evidence, responsibility and scope. It says that a specific thing, under specific conditions, has been checked against specific criteria by someone accountable. A conversational tool has none of that. It has no evidence of the specific part, no accountability and no defined criteria, so it cannot certify anything, and a tool that appeared to would be misrepresenting what it is.",
          "Refusing is also the behaviour that keeps the tool educational. A learner who is told that a calculation is correct has learned to stop checking. A learner who is told that the method is sound but the result is the learner's to verify has learned something more durable. The refusal is a teaching move, not a bureaucratic one.",
          "An honest tutor would therefore say what it can and cannot do in plain language. It can explain a concept, work an example and point at a source. It cannot approve a design, sign off a tolerance or tell a learner that a number is safe to use. The boundary is stated before the learner relies on the tool rather than after.",
        ],
      },
      {
        heading: "Never invent a result, a value or a citation",
        body: "The most damaging failure for an educational tool is a fabricated answer, and the most damaging fabrication of all is a citation that looks real and is not.",
        paragraphs: [
          "A fabricated result is dangerous because it is indistinguishable, at a glance, from a correct one. A fabricated citation is worse, because it borrows the authority of a source the learner cannot easily check. A learner who trusts an invented citation has not only received a wrong answer; they have been taught that the tool's sources are reliable when they are not.",
          "A tutor that could be trusted would have to be built so that it can only draw on material that exists and has been reviewed, and so that it withholds rather than improvises when the material does not cover the question. That is a retrieval-boundary question rather than a wording question, and it is one of the reasons the direction is planned rather than delivered.",
          "This page itself is bound by the same rule. It does not quote a tutor, does not show an example exchange and does not describe a model's behaviour as though it had been observed. There is no model connected here, so there is no behaviour to report, and inventing one to illustrate the page would be the exact failure the page warns against.",
        ],
        items: [
          "No invented numerical result",
          "No invented source or citation",
          "No quoted exchange with a system that does not exist",
          "No description of model behaviour as observed fact",
        ],
      },
      {
        heading:
          "What a tutor would have to get right before it could be trusted",
        body: "The direction can be summarised as a list of obligations. Each is a condition that would have to be met before a tutor was worth using for learning.",
        paragraphs: [
          "It would have to draw only on reviewed sources, cite them so the learner can check, and refuse to answer from anywhere else. It would have to express uncertainty rather than project fluency. It would have to refuse to certify, approve or sign off anything. It would have to handle a wrong answer gracefully, including its own. And it would have to be honest about the boundary of its knowledge, in the answer, at the moment the learner needs to know.",
          "Each obligation is testable, which is what makes the list useful. A reviewer can ask whether an answer cited a real source, whether it stated its uncertainty, whether it refused an inappropriate request and whether it withheld when the sources did not support it. A tutor that fails those tests is not ready, however fluent it appears.",
          "The list is also a description of how far the direction still has to travel. None of these obligations has been met, because no tutor exists to meet them. The shell that exists today performs a much narrower job and does not claim these behaviours. The obligations are recorded so that a future implementation can be measured against them rather than judged by impression.",
        ],
        items: [
          "Draw only on reviewed sources",
          "Cite what it draws on",
          "Express uncertainty rather than fluency",
          "Refuse to certify or approve",
          "Withhold when sources do not support an answer",
        ],
      },
      {
        heading: "The provider boundary that is not crossed today",
        body: "A tutor that answered questions in natural language would depend on a model provider, and that dependence brings a set of boundaries that are not crossed on this site today.",
        paragraphs: [
          "Connecting a provider means deciding what is sent, where it goes, how long it is kept and who can see it. A learner's question, and any context attached to it, would leave the device. That is a privacy decision as much as a technical one, and it requires a reviewed contract before it can be made.",
          "It also means depending on a service that can change, fail or be withdrawn. A tutor built on a provider is only as available as that provider, and a learner who relies on it for study has a dependency the website should state rather than hide. None of this is a reason never to build a tutor; it is the set of questions a tutor would have to answer first.",
          "None of it is happening here. No model provider is connected, no network AI is activated, and no learner question is sent anywhere. The assistant on this site is a local source-finding shell. Where a provider is eventually involved, that will be a reviewed decision recorded on a trust page, not a quiet change to how a page behaves.",
        ],
      },
      {
        heading: "How a learner should treat an answer from any assistant",
        body: "A learner will meet assistant tools that answer fluently and carry no citations. A short set of habits protects them, and the tutoring direction is built so that those habits are the natural way to use it.",
        paragraphs: [
          "Treat every answer as a claim to be checked rather than a fact to be used. The more fluent the answer, the more this matters, because fluency is a property of language and not evidence of correctness. A confident sentence and a correct sentence are different things, and a learner who confuses them has handed their judgement to the tool.",
          "Look for the source. If an answer cites one, read it and see whether it says what the answer claims. If it cites nothing, the answer is not yet usable for study, and the learner should ask where it came from before relying on it. An uncited answer can still be a useful starting point; it is not a reference.",
          "Notice what the answer leaves out. A result without units, without assumptions and without a boundary is incomplete regardless of how smoothly it reads. Those omissions are the signal that the answer should not be carried into a decision, and they are easier to spot than an error in arithmetic.",
          "Keep a by-hand check within reach. A learner who can reproduce a result themselves is never dependent on a tool being right, and that independence is the aim of the whole Learn direction. The habits above are not a warning about a future tutor; they are how a learner should treat any assistant, including one that does not exist yet.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes a planned tutoring direction and the shell that exists today. It does not describe a working tutor, and it makes no claim that any model is connected.",
        paragraphs: [
          "It does not establish that an AI tutor exists, runs or is available. Nothing here runs a model, no network AI is activated, and no learner can hold a tutoring conversation on this site. The direction is a plan and is labelled as one.",
          "It does not establish that the assistant on this site tutors, explains or answers questions of its own. It is a local source-finding shell that points at approved pages. It does not generate content, does not call a provider and does not reach the network.",
          "It does not establish that any behaviour described as an obligation has been implemented or tested. No citation behaviour, uncertainty handling, refusal or withholding has been observed, because there is nothing to observe. The obligations are a specification for work that has not been done.",
          "It does not establish a provider, a model, a price, a date or a privacy position for a tutor. Those depend on decisions that have not been made and a contract that has not been reviewed.",
        ],
        links: [
          ["Read the Learn hub", "/learn/"],
          ["Read about the assistant", "/assistant/"],
          ["Review the reference-tool direction", "/learn/tools/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/learn/institutions/",
    title: "What a teaching institution would need before it could adopt this.",
    eyebrow: "Learn · Institutions and teaching organisations",
    description:
      "What a school, college or training provider would need from a learning platform — cohort administration, progress records, data handling, accessibility and licensing — and the honest position that none of it is an established offering.",
    status: "PREVIEW",
    action: "/contact/",
    sections: [
      {
        heading: "What a teaching institution would need first",
        body: "An institution adopting a learning platform is not a large version of an individual learner. It has obligations to its students, its staff and its regulator that an individual does not carry.",
        paragraphs: [
          "The obligations are predictable. A cohort has to be administered, so the platform needs to know who is in a group and who is responsible for them. Progress has to be visible, so the platform needs to record something and show it to the right people. Data has to be handled lawfully, so the platform needs a position on what it holds, where and for how long. Material has to be accessible, so the platform has to meet the institution's accessibility expectations. And use has to be licensed, so there is a question about what an institution is permitted to do with the material.",
          "Each of those is a requirement that exists before any lesson is taught, and each is a reason an institution cannot simply point students at a website. The website is a starting point for the material; it is not an administered course.",
          "This page describes what those requirements are, so that an institution can see the shape of the work, and it states plainly which parts are not established. Hosted courses, credentials, administration and institution pilots are not established offerings. A pilot would require separate review.",
        ],
        items: [
          "Cohort administration and named responsibility",
          "Progress records and who may see them",
          "A data-handling and retention position",
          "Accessibility that meets the institution's expectations",
          "A licensing position for institutional use",
        ],
      },
      {
        heading: "Cohort administration and the records it creates",
        body: "The moment a platform serves a class rather than a person, it creates records about people, and those records bring obligations that do not exist for an individual learner.",
        paragraphs: [
          "Cohort administration means enrolling learners, grouping them, assigning a teacher or facilitator and keeping that structure current as people join and leave. It means deciding who may see the group and who may change it. None of that is optional for an institution, because a class without a roster is not a class a teacher can run.",
          "The records that follow are the sensitive part. A roster names people. A progress record says something about each of them. Together they form a set of data about identifiable individuals, held by the platform on behalf of the institution, and the institution will need to know where that data lives and who can reach it before it agrees to use the platform.",
          "No cohort administration exists here. There is no roster, no grouping, no teacher assignment and no administrative view, because there is no hosted course to administer. This section describes what the direction would have to provide rather than what is offered.",
        ],
      },
      {
        heading: "Progress records and the question of who owns them",
        body: "A progress record is useful and delicate at the same time. It tells a teacher where a learner is, and it also creates a durable statement about that learner that someone has to own.",
        paragraphs: [
          "The useful part is obvious. A teacher who can see which learners have completed a practice case and which have not can direct attention where it is needed. A learner who can see their own progress can decide what to revisit. Both depend on the platform recording something and showing it to the right person.",
          "The delicate part is ownership. A record about a learner belongs, in different senses, to the learner, the teacher and the institution, and those interests can conflict. The platform has to decide who can see a record, who can export it, who can correct it and what happens to it when the learner leaves. Those are governance questions before they are features.",
          "Nothing here answers them. There is no progress record, no dashboard and no reporting, because there is no hosted course. The direction would have to settle ownership before it built the feature, not after, because a record created without a policy is a liability rather than a service.",
        ],
        items: [
          "Who can see a learner's record",
          "Who can export it and in what format",
          "Who can correct an error in it",
          "What happens to it when a learner leaves",
          "How long it is kept and why",
        ],
      },
      {
        heading: "Data handling and consent in an institutional setting",
        body: "In an institutional setting, consent is rarely a single checkbox. The institution has its own lawful basis for holding data, and the platform has to fit within it rather than beside it.",
        paragraphs: [
          "An institution will typically want to know what personal data the platform holds, why it holds it, where it is stored, who can access it and how long it is retained. It will want to know whether any data leaves the institution's control and whether any third party processes it. Those questions have to be answered before a platform is adopted, because the institution is accountable for the data even when a supplier holds it.",
          "Consent is part of the picture but not the whole of it. Some processing rests on the institution's own basis rather than on individual consent, and some, particularly for younger learners, involves additional care. The platform has to be able to describe its processing accurately so that the institution can place it correctly, and it has to be able to honour requests that follow from that placement.",
          "No such description exists here, because no hosted course exists. This page does not claim a data-handling position, a retention policy for learners or a consent mechanism. It records that these would have to be established before an institution could adopt anything, and that they have not been.",
        ],
      },
      {
        heading: "Accessibility as a procurement condition",
        body: "For many institutions, accessibility is not an aspiration. It is a condition of procurement, written into the requirements a supplier has to meet.",
        paragraphs: [
          "An institution often has a legal and ethical duty to make its teaching accessible, and that duty extends to the software it asks students to use. The requirements take a familiar form: text that scales, contrast that holds, keyboard or switch operation where relevant, screen-reader compatibility, and a stated position on what has been tested and what has not.",
          "The difficulty for a supplier is that accessibility has to be evidenced rather than asserted. An institution cannot accept a claim that a platform is accessible; it needs to know which devices, which assistive technologies and which settings were tested, and it needs the gaps stated as well as the successes. That is a record, not a sentence.",
          "No such record exists for the Learn direction, and this page does not claim one. The material and any future app would have to be tested and the results published before an institution could rely on them, and that testing has not been done.",
        ],
      },
      {
        heading: "Licensing, and what an agreement would have to cover",
        body: "Institutional use raises a licensing question that individual reading does not, and the answer would have to be an agreement rather than an assumption.",
        paragraphs: [
          "An individual reading a web lesson is doing one thing. An institution teaching from that lesson, copying it into a course pack, adapting it and distributing it to a class is doing several others, and each of those uses is a separate question. A licence would have to say what an institution may do with the material, what it may change and what it may not, and how the material may be shared with students.",
          "The agreement would also have to cover the platform rather than only the content: who supports it, what happens when something breaks, what the institution can expect in terms of availability and what the exit looks like if the arrangement ends. Those are ordinary commercial terms, and they are the reason an institutional path begins with a conversation rather than a download.",
          "No licence exists here, and nothing on this page should be read as one. The material is published to be read. Institutional use would require an agreement, and no such agreement is offered today.",
        ],
        items: [
          "What an institution may copy and distribute",
          "Whether material may be adapted, and how",
          "How students may access the material",
          "What support the institution can expect",
          "What happens when the arrangement ends",
        ],
      },
      {
        heading: "What a pilot would require before it could run",
        body: "A pilot is a small, bounded trial with a stated purpose, and it requires more preparation than its size suggests.",
        paragraphs: [
          "A pilot needs an agreed audience, so that everyone involved knows who is taking part and on what basis. It needs a stated objective, so that the trial has something to measure rather than an impression to collect. It needs an accessibility and safeguarding plan, because it involves learners. It needs a content review, so that the material is fit for the audience. It needs a support owner, so that a problem during the trial has somewhere to go. And it needs acceptance conditions, agreed in advance, so that the result can be judged against something other than enthusiasm.",
          "Each of those is a gate. A pilot that starts without them tends to produce an anecdote rather than a finding, and an anecdote is a poor basis for a decision about students. The preparation is what makes the result usable.",
          "No pilot is running, and none is offered. A pilot would require separate review, with its own objectives, plan and owners, and that review has not taken place. This section describes the preparation a pilot would need rather than a programme that exists.",
        ],
        items: [
          "An agreed audience and participation basis",
          "A stated objective and what would be measured",
          "An accessibility and safeguarding plan",
          "A content review for the audience",
          "A named support owner and acceptance conditions",
        ],
      },
      {
        heading: "What is not an established offering",
        body: "It is worth stating the absences directly, because an institutional reader is looking for a service and the honest answer is that the service does not exist yet.",
        paragraphs: [
          "There are no hosted courses. Nothing here enrols a cohort, schedules a class or delivers a sequence of lessons to a group. There are no credentials. Nothing here issues a certificate, a badge or a qualification, and nothing here is accredited. There is no administration: no rosters, no teacher accounts, no progress dashboards and no reporting.",
          "There are no institution pilots. No school, college, university or training provider is running a trial, and none has been established as a partner. Where this site names an institution path, it names a direction and a conversation, not a relationship. No institution is a partner, and no partnership should be inferred.",
          "What does exist is material that can be read and a direction that can be discussed. An institution can read the lessons, assess whether the approach fits its teaching and describe its needs. That is the honest starting point, and it is a smaller claim than the word platform usually carries.",
        ],
      },
      {
        heading: "What an institution should ask before any pilot",
        body: "An institution considering a pilot is entitled to ask direct questions and to receive direct answers. The list below is the set a supplier should be able to answer before a trial begins.",
        paragraphs: [
          "The first questions are about data: what is held, where it is stored, who can see it, how long it is kept and what happens to it at the end. A supplier who cannot answer those questions is not ready for a trial involving students, however good the teaching material is.",
          "The next questions are about accessibility: which devices, which assistive technologies and which settings were tested, and which gaps remain. A claim without a record is not an answer, and an institution that accepts one is carrying a risk it cannot see.",
          "Then come the operational questions: who supports the pilot, what happens when something breaks, what the exit looks like if the arrangement ends and what the institution is expected to provide. A pilot without a named support owner tends to stall at the first problem, which is usually a technical one rather than a pedagogical one.",
          "Finally, the objective: what the trial is meant to establish and what would count as a result. An institution that cannot state this in advance will collect an impression rather than a finding, and an impression is a poor basis for a decision about students.",
          "None of these questions has an answer today, because no pilot is running and no hosted course exists. They are listed so that an institution can see the standard a supplier would have to meet, and so that the absence of a pilot is visible rather than merely unmentioned.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes what an institution would need and states which parts are not established. It does not describe a service an institution can adopt today.",
        paragraphs: [
          "It does not establish that hosted courses, enrolment, credentials, accreditation or administration are available. None of them is an established offering, and no institution can adopt them here.",
          "It does not establish that any institution is a partner or is running a pilot. No institution is named, no pilot is running, and any pilot would require separate review with its own objectives, plan and owners.",
          "It does not establish a data-handling position, a retention policy or a consent mechanism for institutional learners. Those would have to be established before an institution could adopt anything, and they have not been.",
          "It does not establish a licence, a price, a support commitment or a date. Institutional use would require an agreement, and no agreement is offered. Nothing on this page should be read as a standing offer to an institution.",
        ],
        links: [
          ["Read the Learn hub", "/learn/"],
          ["Read the educator direction", "/learn/educators/"],
          ["Discuss an education question", "/contact/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/learn/educators/",
    title: "How an educator can use this material, and where it stops.",
    eyebrow: "Learn · Educators and classroom use",
    description:
      "How a teacher can use the published lessons in a classroom, adapt a worked example, check answers and assess understanding, and the honest position that no teaching product, marking service or curriculum mapping is published.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "How an educator can use this material today",
        body: "The published lessons can be read by anyone, and a teacher can use them in a classroom without asking permission, because reading and teaching from public material is what it is published for.",
        paragraphs: [
          "The material is written as a sequence: a concept in plain language, a worked example that carries units, a practice case and an answer that shows the method. A teacher can walk a class through the sequence, pause at the practice case while students attempt it, and then work the answer together. That use requires nothing from this site beyond a browser and a screen.",
          "A teacher can also use the material as a model rather than as content. The structure of a worked example, with units at every step and assumptions stated beside the result, is a pattern that can be applied to a subject the material does not cover. That is often the more durable use, because it teaches a method of presenting work rather than a specific set of numbers.",
          "What a teacher cannot do is rely on the material as an administered course. There is no enrolment, no progress record, no dashboard and no reporting. The material is a set of lessons, and the administration around a class remains the teacher's own.",
        ],
        items: [
          "Walk a class through a published lesson",
          "Pause at the practice case and work the answer together",
          "Use the example structure as a pattern for another subject",
          "Point students at the lessons for independent reading",
        ],
      },
      {
        heading: "Adapting a worked example for a class",
        body: "The worked examples are written to be adapted, and adapting one is a reasonable thing for a teacher to do, provided the assumptions travel with the numbers.",
        paragraphs: [
          "An illustrative example elsewhere on this site estimates the mass of a steel plate from its dimensions and a stated density. A teacher can change the dimensions, the material or the quantity to suit a class, and the arithmetic will follow. The change that matters is not the numbers; it is keeping the units and the assumptions visible when the numbers change.",
          "The temptation when adapting is to simplify by dropping the units, because they make the working longer and the class has limited time. That simplification removes the part of the exercise that teaches the most. A student who computes a volume without units has learned a procedure; a student who computes it with units has learned why the procedure works and how to catch it when it does not.",
          "A teacher adapting the material should also keep the boundary statement. An example that ends without saying what it does not establish teaches students to treat the last number as a conclusion. The boundary is short, and it is the part that turns an exercise into engineering education.",
        ],
      },
      {
        heading: "Assessment and what the material can support",
        body: "The material can support assessment that a teacher designs and marks. It does not provide assessment of its own, and it does not record anything.",
        paragraphs: [
          "A teacher can set the practice cases as classwork, mark them against the published method and give feedback. The material gives the method and the answer, which is enough for a teacher to assess a student's work against a stated standard rather than an impression. That is a genuine use, and it depends only on the material being readable.",
          "What the material cannot do is mark anything. There is no automatic marking, no answer checking by the platform and no score. A student working alone gets the published answer and has to compare their work with it, which is a self-checking exercise rather than an assessment. That is useful, and it is not the same as a marked submission.",
          "There is also no record of assessment. Nothing here stores a mark, reports a result or produces a grade. A teacher who wants a record keeps it in the institution's own system, as they would for any other classwork.",
        ],
      },
      {
        heading: "Answer checking and the risk of a plausible wrong answer",
        body: "The published answers show the method, and the reason they do is that a plausible wrong answer is the hardest kind of error for a student to catch alone.",
        paragraphs: [
          "A student who makes an arithmetic slip often produces a number that looks reasonable. Without a method to compare against, the student has no way to tell a small error from a large one. An answer that shows the steps lets the student find the step where their work diverges, which is a more useful form of feedback than a correct number on its own.",
          "The risk runs the other way as well. A student who sees only a final answer may assume their own working is wrong because the numbers differ, when in fact the difference is in an assumption. Showing the method makes the assumption visible, so a student can see that they used a different density or a different unit rather than simply getting the arithmetic wrong.",
          "This is why the material does not present answers as bare values. It is a deliberate teaching choice, and it is one a teacher can rely on when directing students to the lessons for independent study.",
        ],
        items: [
          "The answer shows each step, not only the result",
          "A divergence points at the step that differs",
          "An assumption difference is visible as such",
          "The check is a comparison of method, not of numbers",
        ],
      },
      {
        heading: "What is free to read and what would need an agreement",
        body: "There is a real distinction between reading the material and building a product or a course around it, and the distinction is worth stating plainly for a teacher.",
        paragraphs: [
          "The lessons are published to be read, and a teacher may read them, prepare from them and teach a class with them. That use needs nothing beyond a browser. It is the ordinary use of published educational material, and it is intended.",
          "What would need an agreement is use that distributes the material as part of a product or a service: bundling the lessons into a paid course, hosting them on an institutional platform, adapting them into a commercial offering or presenting them as part of a programme with a credential. Those uses go beyond reading and teaching, and they would require terms that do not exist today.",
          "No such agreement is offered here, and this page is not one. A teacher who is unsure whether a planned use falls on one side of the line or the other can describe it, and the answer will be an honest one rather than a licence granted by a web page.",
        ],
      },
      {
        heading: "Facilitator notes and the direction they would take",
        body: "A teacher preparing a lesson benefits from notes that say what students typically get wrong, and the material does not yet carry those notes.",
        paragraphs: [
          "Facilitator notes would do a specific job. They would name the misconception a lesson tends to produce, suggest where to pause, offer a second example for a class that needs one and give the teacher a sense of how long the material takes. That is knowledge a teacher builds over time, and writing it down would save the next teacher from rebuilding it.",
          "The direction is to publish notes of that kind alongside the lessons, so that the material is usable by a teacher who is not a subject specialist as well as by one who is. The notes would be teaching material rather than content, and they would have to be reviewed by someone who has actually taught the lesson rather than written by someone who has only designed it.",
          "No facilitator notes are published. The direction is stated here so that a teacher knows they are planned rather than absent by oversight, and so that the material can be judged against the intention when the notes appear.",
        ],
      },
      {
        heading: "Classroom feedback and how it would shape the material",
        body: "Material improves when the people teaching it report back, and the current lessons have not been through that loop with real classes.",
        paragraphs: [
          "A teacher who uses a lesson learns things the author cannot: which example confused the class, which practice case was too easy, which boundary statement a student challenged and which part ran long. That feedback is the raw material for a better version, and without it the material is a draft that has been read rather than a lesson that has been taught.",
          "The direction is to collect that feedback and let it shape the lessons, with a review that decides what to change rather than a habit of changing material on every comment. A lesson that shifts with each report is unstable, and a teacher needs a version to prepare against. The loop has to be deliberate to be useful.",
          "No such loop exists today. The lessons are published without a classroom deployment behind them, and this page does not claim that any class has used them. A teacher whose class works through a lesson is doing something the material has not yet been shaped by, and their report would be genuinely new information.",
        ],
        items: [
          "Which example confused the class",
          "Which practice case was too easy or too hard",
          "Which boundary statement prompted a challenge",
          "How long the lesson actually took",
        ],
      },
      {
        heading: "What a teacher-facing product would have to include",
        body: "A product built for teachers would be a different thing from the material that exists, and the difference is worth describing so that the current state is not mistaken for it.",
        paragraphs: [
          "A teacher-facing product would need class management, so that a teacher could see a group and assign work. It would need marking support, so that answers could be checked at scale. It would need progress views, so that a teacher could see where the class was. It would need curriculum mapping, so that the material could be placed against a syllabus. And it would need to meet the institution's accessibility and data requirements before any of it was used with students.",
          "Each of those is a substantial piece of work, and none of it exists. There is no class management, no marking, no progress view and no curriculum mapping. The material is a set of lessons, and a set of lessons is not a teaching product.",
          "Stating this is not a disclaimer attached to a product. It is the accurate description of what exists. A teacher can use the material well, and a teacher should not expect the surrounding product, because the surrounding product has not been built.",
        ],
        items: [
          "Class management and assignment",
          "Marking support at class scale",
          "Progress views for a teacher",
          "Curriculum mapping against a syllabus",
        ],
      },
      {
        heading: "Preparing a class without a teaching product",
        body: "A teacher can prepare and run a class from the published material without any teaching product, and it is worth describing how that works because it is the use that exists today.",
        paragraphs: [
          "Preparation begins with the lesson itself. The teacher reads the concept, works the example and attempts the practice case before the class does. Attempting it first is not optional: a teacher who has not worked the case cannot anticipate where the class will struggle, and the published answer is far more useful as a reference than as a first encounter.",
          "The lesson can then be delivered in the order it is written, with the practice case held back until the class has seen the example. The answer can be shared after the attempt rather than before, which preserves the part of the exercise that does the teaching. That order is the whole method, and it is easy to break by showing the answer too early.",
          "Adaptation follows if the class needs it. Dimensions, materials and quantities can be changed, provided the units and the assumptions travel with the numbers. The boundary statement should be kept even when the numbers change, because it is part of the teaching rather than a footnote to one example.",
          "What the teacher supplies is everything around the material: the class, the time, the marking and the record. None of that comes from this site, and a teacher planning a lesson should plan on providing it. The material is the lesson; the class is the teacher's.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes how a teacher can use published material and where that use stops. It does not describe a teaching product, and it makes no claim about classroom deployment.",
        paragraphs: [
          "It does not establish that any teacher-facing product, classroom dashboard, marking service or curriculum mapping is published. None of them exists, and nothing here should be read as an offer of one.",
          "It does not establish that any class, school or institution has used the material. No classroom deployment has taken place, and no feedback loop has shaped the lessons. The material is published to be read and taught from, and its use in a particular classroom is not something this page can claim.",
          "It does not establish accreditation, a qualification or a curriculum alignment. Nothing here is accredited, and no mapping to any syllabus has been produced or reviewed.",
          "It does not establish a licence for institutional or commercial use, a price or a support commitment. Those would require an agreement, and no agreement is offered. The free use described is reading and teaching from public material, and nothing more.",
        ],
        links: [
          ["Read the Learn hub", "/learn/"],
          [
            "Open the first web lesson",
            "/learn/foundations/units-and-estimation/",
          ],
          ["Read the institution direction", "/learn/institutions/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
  {
    path: "/products/zylforge-learn/",
    title:
      "The Learn product direction, stated as a thesis rather than a feature list.",
    eyebrow: "ZylForge Learn · Product direction",
    description:
      "The learning thesis behind ZylForge Learn — first principles, worked examples with units, practice, self-checking and stated boundaries — and the platform directions that carry it, each with its own status.",
    status: "PREVIEW",
    action: "/learn/foundations/units-and-estimation/",
    sections: [
      {
        heading: "The learning thesis behind ZylForge Learn",
        body: "ZylForge Learn is built on a single thesis: that a person learns engineering by working through examples until the reasoning becomes their own, and that software is useful only when it supports that work rather than replacing it.",
        paragraphs: [
          "The thesis has a practical consequence. A tool that returns an answer short-circuits the process that produces understanding. A tool that supports the process — by presenting a concept clearly, carrying a worked example through its steps, offering practice and letting a learner check their own work — does something a calculator cannot. ZylForge Learn is aimed at the second kind of tool.",
          "The thesis also explains the emphasis on boundaries. Engineering reasoning includes knowing the limit of a result: that an estimate is not a measurement, that a calculation is not an approval and that a method works within stated assumptions. A learning product that omits those limits teaches a habit that will fail in practice, however good its arithmetic is.",
          "ZylForge Learn is an educational preview. It is not a released product, and this page describes a direction and a set of intentions rather than a capability a learner can use today. The platform pages carry their own narrower statuses, and this page does not borrow a broader one.",
        ],
        items: [
          "Teach the reasoning, not only the result",
          "Carry units through every step",
          "Make practice the centre of the lesson",
          "Let a learner check their own work",
          "State the limit beside the result",
        ],
      },
      {
        heading: "First principles before tooling",
        body: "The product starts from first principles because a learner who understands the principles can use any tool, and a learner who only knows a tool is stranded when it changes.",
        paragraphs: [
          "First principles in this context are concrete: what a unit is and why it matters, how a dimension becomes a volume, how a volume and a density become a mass, how a tolerance describes a range rather than a value. These are the ideas underneath every engineering calculation, and they do not change when a package is replaced or a workflow is redesigned.",
          "Starting there also makes the software more honest. A lesson built on first principles can be checked by hand, so the learner is never asked to trust a result they cannot reproduce. A lesson built on a tool's output asks for exactly that trust, and it collapses when the tool is unavailable or wrong.",
          "The direction is not to avoid tools. It is to sequence them after understanding, so that a tool accelerates work the learner already knows how to do rather than substituting for knowledge they do not have. A learner who meets a tool after the principles can judge its output; one who meets it first cannot.",
        ],
      },
      {
        heading: "Worked examples with units and assumptions",
        body: "The worked example is the central object of the material. It is where the reasoning becomes visible, and it is designed to be followed rather than admired.",
        paragraphs: [
          "A worked example in this material carries units at every step and states its assumptions beside its result. An illustrative example elsewhere on this site estimates the mass of a steel plate from nominal dimensions and a stated density. The dimensions are written with units, the volume is computed with units, the density carries its unit and the units cancel to leave a mass. The assumptions, such as nominal thickness and a representative density, are stated rather than implied.",
          "The units are not decoration. They are the check. A learner who sees the units cancel correctly has a reason to believe the arithmetic, and a learner who sees them fail has found an error before it reaches a decision. An example without units removes the check and leaves only the number.",
          "The assumptions are the second half of the example. A result depends on what was taken as true, and stating that is part of the method rather than a caveat attached to it. The example is labelled illustrative precisely because it is teaching a method, not reporting a value.",
        ],
      },
      {
        heading: "Practice that is designed to be checked",
        body: "Practice is where understanding forms, and the material treats it as the centre of a lesson rather than an optional extra at the end.",
        paragraphs: [
          "The sequence is deliberate. A concept is presented, an example is worked, and then the learner attempts a case alone. Only after the attempt is the answer shown, and the answer shows the method rather than a bare value. That order matters, because an answer supplied before an attempt replaces practice with reading, and reading does not build the same understanding.",
          "The check is designed to be done by the learner. Because the answer shows the steps, a learner can compare their work with the method and find where the two diverge. That comparison is more useful than a pass or fail, because it tells the learner which step to revisit rather than only that something is wrong.",
          "This is a direction rather than a description of a released interactive library. No complete set of interactive practice tools is offered yet, and the material does not claim to provide the full sequence for every topic. The design is stated so that a future tool can be measured against it rather than judged by its appearance.",
        ],
        items: [
          "Concept presented in plain language",
          "Example worked with units at every step",
          "Practice attempted before the answer is shown",
          "Answer that shows the method, not only the value",
          "Check that points at the step to revisit",
        ],
      },
      {
        heading: "Stated boundaries as part of the lesson",
        body: "Every lesson ends with a boundary, and the boundary is a teaching element rather than a legal footnote.",
        paragraphs: [
          "The boundary says what the lesson does not establish. A mass estimate is not a measurement. A calculation is not an approval of a part for manufacture. An educational model is not a design decision. A worked example is not a delivered result. Each of those sentences does real work, because each one prevents a learner from drawing a conclusion the material does not support.",
          "Teaching boundaries also teaches a transferable habit. An engineer who states the limits of a result is more useful than one who presents it as a conclusion, because the first can be trusted with a decision and the second cannot. Building that habit into the lesson is the point, and it is why the boundary is stated in the same place as the result rather than on a separate page.",
          "This is the discipline the whole site follows, and it applies most sharply to learning material. A lesson that returns a number without a boundary teaches a learner to over-trust it, and that is a worse outcome than a lesson that returns no number at all.",
        ],
      },
      {
        heading: "The platform directions, and their separate statuses",
        body: "ZylForge Learn is a product direction that carries more than one platform, and each platform has its own state rather than a shared one.",
        paragraphs: [
          "The web lessons are readable now and do not depend on any app. The Android direction is an educational preview with a source direction, and it has its own limits: no store listing, no signed public release, no device support matrix and no institution deployment. The iOS direction is in development, with its distribution not established, and it has no signed build, no review and no device coverage record.",
          "Those states are deliberately different, because the work behind them is different. Presenting them as one status would either overstate the less advanced platform or understate the more advanced one, and both errors mislead a reader who is deciding what to depend on.",
          "The product page therefore does not carry a single platform claim. It points at each platform page for the status of that platform, and it states that none of them is a released application. Where a platform page is more cautious than this page, the platform page is the one to read.",
        ],
      },
      {
        heading:
          "Learn and Academy: two names, one direction, no hosted courses",
        body: "ZylForge Learn and ZylForge Academy are two names within one education direction, and neither name establishes a hosted course or an institutional account.",
        paragraphs: [
          "ZylForge Learn is the product learning workspace: the lessons, the worked examples and the platform directions that carry them. ZylForge Academy is the broader education-platform direction, imagined as a wider setting for teaching and learning. The names describe related experiences, and they do not describe separate released products.",
          "The distinction is worth making because the word academy carries an expectation. An academy is usually a place with enrolment, courses, instructors and a credential. None of those exists here. There is no enrolment, no hosted course, no instructor-led programme and no credential, and the name should not be read as implying them.",
          "What the names do signal is an intention to build learning material that could eventually sit in a larger education setting. That is a direction rather than a delivery, and this page states it as a direction. A reader who wants a course today will not find one, under either name.",
        ],
      },
      {
        heading: "What the product page is not",
        body: "A product page usually carries a feature list, a price and an availability statement. This one carries none of those, and the reason is that the product is not released.",
        paragraphs: [
          "There is no feature list because features describe a released build, and there is no released build. There is no price because pricing follows a released product and an agreed scope, and neither exists. There is no availability statement beyond the platform pages, because availability is exactly the thing that has not been established. Writing those sections anyway would fill a template and mislead a reader.",
          "What this page does instead is describe a thesis, a teaching method and a set of platform directions, each with its own honest status. That is the accurate content for a product at this stage. A page that looked like a product page while describing an unreleased product would be a claim the site cannot support, and the site does not make unhedged capability claims on any route.",
          "The page is also not a roadmap. It does not promise a date, a sequence or a milestone. A roadmap page, if one exists, describes uncertainty as uncertainty. This page describes what the product is trying to do and what it is not, and it leaves the timing to work that has not been done.",
        ],
        items: [
          "No feature list for an unreleased build",
          "No price for a product that is not sold",
          "No availability statement beyond the platform pages",
          "No date, milestone or delivery promise",
        ],
      },
      {
        heading: "What a learner is expected to bring",
        body: "A learning product works only if it is matched to what a learner already has, and the Learn direction assumes a modest but real starting point.",
        paragraphs: [
          "It assumes comfort with basic arithmetic and an ability to read a dimension with its unit. It assumes a willingness to attempt a case before seeing the answer, because the method depends on that order and an answer supplied early removes the practice. It assumes no prior knowledge of any particular software package, because the material starts from first principles rather than from a tool.",
          "It does not assume a workshop, a machine or a drawing. The worked examples use simple shapes and common materials so that a learner without access to a fabrication shop can still follow the reasoning. That is deliberate: the material is meant to be usable before a learner has the equipment the reasoning will eventually apply to, not only after.",
          "It also assumes a learner prepared to check their own work. The material gives the method and the answer, not a mark, so a learner who expects to be told whether they are right will find it less immediately satisfying than a course with a teacher. A learner willing to compare their work against the published method will get more from it, and the design is aimed at that learner.",
          "Stating the assumptions is part of the thesis rather than an aside. A product that describes what it teaches without describing who it assumes will mislead both the learner who is ready and the learner who is not.",
        ],
      },
      {
        heading: "What this page does not establish",
        body: "This page describes the Learn product direction. It does not describe a released product, and it makes no claim that a learner can use any part of it today.",
        paragraphs: [
          "It does not establish that ZylForge Learn is available, installable or purchasable. Learn is an educational preview, and the platform directions have their own narrower statuses. No store listing, signed build or download is offered here.",
          "It does not establish that the teaching method works, or that any learner has used it. No study has measured the effect of the material, and no classroom deployment is claimed. The worked examples are illustrative and are labelled as such.",
          "It does not establish that an educational model or a lesson approves a part for manufacture, certifies a design or makes a safety decision. Educational material does not approve a part for manufacture, and nothing here should be read as engineering sign-off.",
          "It does not establish a price, a release date, a support commitment or a hosted course. Learn and Academy are directions within one education effort, and neither name establishes a course, a credential or an institution account.",
        ],
        links: [
          ["Read the Learn hub", "/learn/"],
          ["Check the Android preview status", "/learn/android/"],
          ["Check the iOS development status", "/learn/ios/"],
          ["Read the site limitations", "/limitations/"],
        ],
      },
    ],
  },
];

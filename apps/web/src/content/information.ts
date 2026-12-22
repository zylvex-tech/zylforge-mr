import { section as s, type PageContent } from "./types";
export const informationPages: PageContent[] = [
  {
    path: "/solutions/",
    title: "Choose the work you need to move forward.",
    eyebrow: "Solutions",
    description:
      "Different teams need different evidence. Start with your work, then review the relevant product or service boundary.",
    sections: [
      s(
        "Engineers and fabricators",
        "Bring together requirements, drawings, material assumptions and workshop documentation. A fabrication brief or BOM request begins with scope review; engineering software remains in development. Confirm dimensions and approval responsibilities before any part is made.",
      ),
      s(
        "Developers and technical teams",
        "Explore the ZylCode workflow direction: understand a project, plan a change, inspect its behavior and retain verification evidence. No production download or autonomous correctness guarantee is offered.",
      ),
      s(
        "Learners and institutions",
        "Explore Android educational previews and the iOS learning direction. Institution administration, hosted courses and credentials are not established offerings. Describe the audience, subject and access requirements before discussing a pilot.",
      ),
    ],
    action: "/contact/",
  },
  {
    path: "/developers/",
    title: "Build on evidence you can inspect.",
    eyebrow: "Developers",
    description:
      "Integration starts with a version, a defined contract and a reproducible result. Public developer support is still being established.",
    sections: [
      s(
        "Integration boundaries",
        "The engineering repository contains geometry and file-processing work. Treat format coverage as version-specific. Define a small representative input, expected output and failure behavior before relying on an integration.",
      ),
      s(
        "No implied SDK release",
        "This page does not offer a stable public SDK, hosted API or supported plugin marketplace. Authentication, compatibility and support terms must be documented with an actual release. Do not send credentials through the contact form.",
      ),
      s(
        "A useful technical enquiry",
        "Describe the target platform, input format, intended operation and expected result. Include public reproduction steps where possible, but keep proprietary source and models out of the initial message. Ask for the relevant release and test evidence.",
      ),
    ],
    action: "/contact/",
  },
  {
    path: "/releases/",
    title: "Availability follows evidence.",
    eyebrow: "Release status",
    description:
      "A product name or repository entry is not a download. Distribution links will appear only with a reviewed release record.",
    sections: [
      s(
        "Engineering and ZylCode",
        "Engineering is in development. ZylCode is a planned workflow whose current cross-platform CI and runtime readiness were not independently established in this website audit. Neither has a verified public download on this site.",
      ),
      s(
        "Android and iOS",
        "Android has educational preview source; public distribution is not established here. iOS signed runtime and device acceptance remain pending. There are no verified store or TestFlight links to display.",
      ),
      s(
        "What a release record must show",
        "A meaningful release entry identifies version, date, supported platforms, installation route, known limitations and test/runtime evidence. Website build checks establish website behavior only. They do not validate the engineering or mobile products.",
        undefined,
        [
          ["Check whether anything is downloadable", "/downloads/"],
          ["Current product and service status", "/status/"],
        ],
      ),
    ],
    action: "/evidence/",
  },
  {
    path: "/roadmap/",
    title: "Direction, with the uncertainty left visible.",
    eyebrow: "Roadmap",
    description:
      "Planned work is a direction for review. It is not a delivery commitment, release date or promise of future compatibility.",
    sections: [
      s(
        "Connect the engineering record",
        "The direction brings requirements, geometry, analysis, manufacturing preparation and evidence into a coherent workflow. Each capability must be assessed independently before availability changes.",
      ),
      s(
        "Connect software and learning",
        "ZylCode proposes a reviewable software-development loop. Learn explores mobile engineering education, while Academy describes a broader education-platform direction. These plans do not establish cloud accounts, course availability or institutional administration.",
      ),
      s(
        "The next acceptance gates",
        "Priorities include reproducible product builds, real-device and installed-runtime journeys, accessible interaction, documented data boundaries and reviewed release artifacts. Dates and completion percentages are withheld where evidence is incomplete.",
      ),
    ],
    action: "/releases/",
  },
  {
    path: "/evidence/",
    title: "Show the result. State the limits.",
    eyebrow: "Evidence",
    description:
      "Source, tests and runtime observations answer different questions. A claim needs the evidence appropriate to what it promises.",
    sections: [
      s(
        "What this website establishes",
        "The local website audit examines source, documents, assets and website build behavior. Product runtime validation was not performed as part of that baseline. There is no gallery of verified solver results, production machine output or customer outcomes here.",
      ),
      s(
        "Read evidence in context",
        "Useful evidence identifies the product, version, platform, input, operation, observed result, date and limitations. A diagram explains a workflow; a screenshot shows a captured interface; neither alone proves engineering accuracy.",
      ),
      s(
        "Integrity is not certification",
        "A hash can help identify unchanged bytes. A signature can help establish a signing relationship. Neither certifies that the underlying engineering is correct or suitable for a safety-critical application.",
      ),
      s(
        "What is missing",
        "Verified product captures, benchmark artifacts, public distribution records and independently reviewed service samples remain pending. The workflow drawings on this site are explicitly conceptual.",
      ),
    ],
    action: "/limitations/",
  },
  {
    path: "/trust/",
    title: "Understand the boundary before you connect.",
    eyebrow: "Trust & data",
    description:
      "Local workflows, optional AI providers and communication channels have different data implications. Review the specific configuration.",
    sections: [
      s(
        "Local and connected work",
        "A local-first direction does not mean every operation is offline or that data never leaves a device. Provider requests may cross a network boundary. Confirm the selected tool and provider before using confidential designs or source code.",
      ),
      s(
        "Human engineering responsibility",
        "Review assumptions, inputs and results. A visual status, automated recommendation or generated document is not engineering approval. Machine-specific output and safety-critical decisions require suitable review before use.",
      ),
      s(
        "This website",
        "Fonts and page assets are bundled locally. Theme preference is stored in your browser when available. The enquiry form prepares a local draft and does not submit to a server; copying or saving it is an explicit user action. See the privacy notice for this limited website scope.",
        undefined,
        [
          ["Security and disclosure", "/security/"],
          ["Privacy summary", "/privacy/"],
        ],
      ),
    ],
    action: "/legal/privacy/",
  },
  {
    path: "/limitations/",
    title: "Know what has not been established.",
    eyebrow: "Limitations",
    description:
      "These boundaries are part of the product story. Do not infer release readiness from the appearance of this website.",
    sections: [
      s(
        "Engineering capability",
        "No universal import/export support, solver accuracy, real-time analysis, automatic approval, collision avoidance or machine readiness is asserted. Validate the selected version and workflow against relevant inputs and acceptance criteria.",
      ),
      s(
        "Mobile and software availability",
        "Android visualizations are educational previews. Authentication UI, purchases and provider behavior need runtime verification. iOS distribution is pending. ZylCode is not yet available as a public release.",
      ),
      s(
        "Commercial and legal scope",
        "Service capacity, final prices and turnaround need explicit agreement. This site does not accept payment or automatically commission work. No certification, trademark clearance or regulatory suitability is claimed.",
      ),
      s(
        "Visual material",
        "Workflow illustrations are concepts, not product captures or numerical results. Sample document structures contain no approved quantities. Published product material requires appropriate review.",
      ),
    ],
    action: "/contact/",
  },
  {
    path: "/company/",
    title: "Engineering Intelligence. Proven by Evidence.",
    eyebrow: "About ZylForge",
    description:
      "ZylForge is the Engineering OS product direction from Zylvex Technologies Limited. Engineered in Nigeria. Built for the world.",
    sections: [
      s(
        "One connected direction",
        "Engineering work spans software, physical design, manufacturing preparation and learning. ZylForge aims to connect those activities while keeping assumptions, review and evidence visible.",
      ),
      s(
        "A product of Zylvex Technologies",
        "ZylForge is a product identity, not a separate corporation. The parent relationship does not imply that every proposed product, service or platform is already released.",
      ),
      s(
        "How we describe progress",
        "Plans remain plans until verified. Public availability needs a reviewed release, and engineering capability needs evidence appropriate to the claim. Read the limitations and release pages before relying on a specific workflow.",
        undefined,
        [["Roles and responsible contacts", "/company/team/"]],
      ),
    ],
    action: "/company/zylvex-technologies/",
  },
  {
    path: "/company/zylvex-technologies/",
    title: "The company behind ZylForge.",
    eyebrow: "Zylvex Technologies Limited",
    description:
      "Zylvex Technologies is the parent identity behind the ZylForge Engineering OS direction.",
    sections: [
      s(
        "Product and company",
        "ZylForge connects a product family covering engineering, software-development workflows and technical learning. The canonical brand record identifies Zylvex Technologies Limited as the legal entity behind the product.",
      ),
      s(
        "Engineering work with context",
        "Our website separates intended direction from verified availability. An attractive interface or ambitious roadmap cannot substitute for reproducible results, reviewed scope or a documented acceptance process.",
      ),
      s(
        "Start a conversation",
        "Use the contact route for a product enquiry, institutional discussion or partnership brief. Describe the outcome you want and the constraints that matter. Initial enquiries should not contain passwords, confidential drawings or personal identity documents.",
      ),
    ],
    action: "/contact/",
  },
  {
    path: "/contact/",
    title: "Tell us what you want to build.",
    eyebrow: "Contact",
    description:
      "Prepare a concise enquiry about a product, learning need or partnership. This form prepares a draft in your browser and does not send messages.",
    sections: [
      s(
        "A useful first message",
        "Describe your role, intended outcome, target platform and timing. Keep confidential files and credentials out of the initial enquiry. For fabrication scope, use the quote form to include the project and deliverables.",
      ),
      s(
        "What happens here",
        "The form validates required fields and prepares text for you to copy or save. Nothing is sent, no ticket is created and no response time is promised. A verified delivery channel is required before this site can accept enquiries.",
      ),
    ],
    form: "contact",
  },
  {
    path: "/request-quote/",
    title: "Start with the brief.",
    eyebrow: "Request scope & quote",
    description:
      "Describe the project, available inputs and deliverables you need. Preparing a request does not place an order or reserve service capacity.",
    sections: [
      s(
        "Bring the essentials",
        "Include the intended use, dimensions or drawing availability, materials, quantities and desired date. Identify missing information instead of inventing production values. Scope and turnaround need explicit agreement.",
      ),
      s(
        "No payment or automatic booking",
        "Currency selection records your preference only. Prices, tax, delivery terms and acceptance criteria belong in an agreed quotation. This local form prepares a draft; it does not send a request or start a delivery period.",
      ),
    ],
    form: "quote",
  },
  {
    path: "/legal/privacy/",
    title: "Website privacy notice.",
    eyebrow: "Privacy",
    description:
      "This notice describes this website implementation. Product applications and external providers require their own reviewed privacy terms.",
    sections: [
      s(
        "What the page stores",
        "A theme choice may be saved in browser local storage under zf-theme. Clearing site data removes it. Enquiry fields remain in page memory and are lost on reload unless you explicitly copy, save or open an email draft.",
      ),
      s(
        "What the form does",
        "This candidate has no enabled submission endpoint, analytics integration or payment processing. It validates fields locally and prepares a text draft. Opening the optional email draft passes those details to your mail application; you review and send it yourself. No server submission occurs from this site. Hosting access logs and future delivery arrangements must be reviewed before public launch.",
      ),
      s(
        "Before publication",
        "The final controller contact, retention periods, processing basis and enquiry delivery arrangements need owner and legal review. Do not treat this implementation notice as the approved privacy policy for all ZylForge products.",
        undefined,
        [
          ["Cookie and storage inventory", "/legal/cookies/"],
          ["Accessibility approach and gaps", "/accessibility/"],
        ],
      ),
    ],
    action: "/contact/",
  },
  {
    path: "/legal/terms/",
    title: "Website use and service boundaries.",
    eyebrow: "Terms",
    description:
      "These review notes explain current website boundaries. Final public terms require approval before a public launch.",
    sections: [
      s(
        "Information and availability",
        "Product descriptions distinguish development direction from established availability. No download, future feature, delivery date or compatibility promise arises solely from this website.",
      ),
      s(
        "Service engagement",
        "Preparing an enquiry does not create a contract, payment obligation or engineering approval. Scope, price, timing, revision process and acceptance responsibilities must be explicitly agreed through an approved engagement process.",
      ),
      s(
        "Engineering decisions",
        "Conceptual diagrams and sample structures are informational. They are not certified designs or instructions authorizing fabrication. Applicable contractual terms, liability provisions and dispute arrangements remain subject to legal review.",
      ),
    ],
    action: "/limitations/",
  },
  {
    path: "/legal/eula/",
    title: "Product licensing follows the release.",
    eyebrow: "EULA · Pending release review",
    description:
      "No product license is granted by this website. A reviewed license agreement must accompany any distributed application.",
    sections: [
      s(
        "No agreement to accept here",
        "There is no download or activation flow on this site. Visiting a product overview does not establish a software entitlement, subscription or permission to redistribute application artifacts.",
      ),
      s(
        "Release-specific terms",
        "Supported platforms, permitted use, third-party components, updates and termination provisions need review for the actual distributed build. Do not infer these terms from a roadmap or a source-code listing.",
      ),
      s(
        "Before distribution",
        "The owner must approve the relevant legal documents and verify how users receive and accept them. Questions about a proposed deployment or institution pilot can be described through the contact route.",
      ),
    ],
    action: "/contact/",
  },
  {
    path: "/gallery/",
    title: "A visual gallery for ZylForge.",
    eyebrow: "Gallery",
    description:
      "Explore a curated collection of concept artwork, editorial material and future product captures, each clearly labelled for context.",
    sections: [
      s(
        "What the gallery will show",
        "The gallery brings together concept illustrations, editorial material and, when available, genuine product captures. Every item is labelled so artwork is not mistaken for a product screen or delivered result.",
      ),
      s(
        "Why some images wait",
        "Most artwork available today is concept illustration. It can support editorial storytelling, but it must never stand in for evidence of the product. Genuine desktop and mobile captures are being produced under a governed capture process before gallery publication.",
      ),
    ],
    action: "/evidence/",
  },
  {
    path: "/faq/",
    title: "Straight answers, kept current.",
    eyebrow: "FAQ",
    description:
      "Frequently asked questions about availability, evidence and boundaries. Answers restate the public claim position; they do not upgrade it.",
    sections: [
      s(
        "Can I download ZylForge today?",
        "No public download is offered by this website. Availability details will be published on the releases page. No release date is promised.",
      ),
      s(
        "What is actually running?",
        "ZylForge Engineering is in development. ZylCode and the iOS learning direction are coming later. The Android learning experience is an educational preview. Human-delivered services are agreed through scope review.",
      ),
      s(
        "Are the images on this site real product screenshots?",
        "Only where the caption says so and the media ledger classifies them as REAL_PRODUCT. Other images are concept illustrations or editorial media and are labelled accordingly.",
      ),
      s(
        "Do you publish prices or service terms?",
        "No prices appear on this site. Scope, deliverables and acceptance criteria belong in an agreed quotation prepared through the enquiry forms.",
      ),
    ],
    action: "/contact/",
  },
  {
    path: "/404/",
    title: "This page is not on the drawing.",
    eyebrow: "404 · Page not found",
    description:
      "The address may have changed or may not be part of this website. Use the navigation below to find a current route.",
    sections: [
      s(
        "Find a starting point",
        "Explore Engineering, ZylCode and Learn from the product navigation. The services pages describe scope requests for fabrication documentation and BOM or cut-list work.",
      ),
      s(
        "Looking for a release?",
        "The release page states what distribution evidence is available. A missing legacy download link is not a promise that the product is ready. If you need help identifying a workflow, prepare a contact enquiry.",
      ),
    ],
    action: "/",
  },
];

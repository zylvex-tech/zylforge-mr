import { useRef, useState } from "react";
import { PAGE_INDEX } from "../content/page-index";
import { InlineMotion } from "./InlineMotion";

export function SearchPage() {
  const [query, setQuery] = useState("");
  const term = query.trim().toLocaleLowerCase();
  const results = term
    ? PAGE_INDEX.filter(
        (p) =>
          p.path !== "/search/" &&
          `${p.title} ${p.description} ${p.eyebrow}`
            .toLocaleLowerCase()
            .includes(term),
      ).slice(0, 30)
    : [];
  return (
    <section className="interactive-block" aria-labelledby="search-title">
      <h2 id="search-title">Search public pages</h2>
      <label htmlFor="site-search">Product, audience or topic</label>
      <input
        id="site-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Try Engineering, Learn or privacy"
      />
      <p role="status">
        {term
          ? `${results.length} matching pages${results.length === 30 ? " shown" : ""}`
          : "Enter a topic to search this website."}
      </p>
      {term && results.length === 0 && (
        <p>
          No page matches that term. Try a product name or browse the resources
          directory.
        </p>
      )}
      <ul className="search-results">
        {results.map((p) => (
          <li key={p.path}>
            <a href={p.path}>
              <strong>{p.title}</strong>
              <span>{p.description}</span>
              <small>{p.status ?? p.eyebrow}</small>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

const gallery = [
  {
    title: "Fabrication brief workspace",
    categories: ["Fabrication"],
    kind: "Concept illustration",
    src: "/media/generated/job-pack-hero-editorial-v2.webp",
    alt: "Editorial concept of a steel bracket, caliper and fabrication drawings on a workshop table",
    caption: "Concept illustration",
  },
  {
    title: "Engineering workspace",
    categories: ["Product", "CAD"],
    kind: "Concept illustration",
    src: "/media/generated/engineering-workspace-editorial-v2.webp",
    alt: "Editorial concept of a machined bracket with a cyan geometry overlay in an engineering workspace",
    caption: "Concept illustration",
  },
  {
    title: "ZylCode workspace",
    categories: ["Product"],
    kind: "Concept illustration",
    src: "/media/generated/zylcode-workspace-editorial-v2.webp",
    alt: "Editorial concept of a dark software engineering workspace with a dependency map and verification panels",
    caption: "Concept illustration",
  },
  {
    title: "Practical measurement",
    categories: ["Education"],
    kind: "Concept illustration",
    src: "/media/generated/learn-workshop-editorial-v2.webp",
    alt: "Editorial concept of two learners measuring a metal fixture at a workshop bench",
    caption: "Concept illustration",
  },
  {
    title: "Engineering concept",
    categories: ["Engineering", "CAD"],
    kind: "Concept illustration",
    src: "/media/editorial/engineering-concept.png",
    alt: "Concept illustration of a machined bracket and a cyan wireframe echo",
    caption:
      "Generated editorial artwork. It does not show a ZylForge model or validated output.",
  },
  {
    title: "Learn measurement concept",
    categories: ["Education"],
    kind: "Concept illustration",
    src: "/media/editorial/learn-measurement-concept.png",
    alt: "Conceptual engineering study with metal samples, a ruler, a caliper and graph paper",
    caption:
      "Generated editorial artwork for the Learn section; it does not show a ZylForge product output or approved measurement.",
  },
  {
    title: "AERI workbench concept",
    categories: ["Education"],
    kind: "Concept illustration",
    src: "/media/editorial/aeri-workbench-concept.png",
    alt: "Concept scene of an unoccupied engineering learning workbench with tools and a small assembly",
    caption:
      "Generated concept scene. It does not document a real AERI event, participant or outcome.",
  },
  {
    title: "Services planning concept",
    categories: ["Fabrication"],
    kind: "Concept illustration",
    src: "/media/editorial/services-planning-concept.png",
    alt: "Conceptual fabrication planning scene with metal stock, a blank drawing, a bracket and measuring tools",
    caption:
      "Generated editorial scene, not an actual client job pack, approved drawing or service delivery record.",
  },
  {
    title: "Zylvex brand film",
    categories: ["Brand", "Motion"],
    kind: "Editorial film",
    src: "/media/video/zylvex-brand-film-poster.webp",
    alt: "Poster image for the Zylvex brand film",
    caption: "Brand film; its scenes do not establish product operation.",
  },
  {
    title: "Engineering laboratory study",
    categories: ["Brand"],
    kind: "Concept illustration",
    src: "/media/hero/engineering-laboratory-sunset.webp",
    alt: "Illustration of an engineer standing before a glazed laboratory wall at sunset",
    caption:
      "Generated editorial artwork. It does not depict a real ZylForge workplace, team member or event.",
  },
  {
    title: "Engineering team with robotics",
    categories: ["Brand", "Education"],
    kind: "Concept illustration",
    src: "/media/hero/engineering-team-robotics.webp",
    alt: "Illustration of a group examining a tracked robot on a terrace at sunset",
    caption:
      "Generated editorial scene. No real AERI programme, participant or institution is represented.",
  },
  {
    title: "Engineering pair review",
    categories: ["Engineering"],
    kind: "Concept illustration",
    src: "/media/hero/engineering-pair-review.webp",
    alt: "Illustration of two engineers reviewing a structure overlaid with a wireframe",
    caption:
      "Generated editorial artwork. The wireframe is decorative and is not a ZylForge model or solver output.",
  },
  {
    title: "Lattice structure study",
    categories: ["CAD", "Engineering"],
    kind: "Concept illustration",
    src: "/media/engineering/lattice-structure-study.webp",
    alt: "Illustration of a machined lattice structure with a cyan interior glow",
    caption:
      "Generated editorial artwork. It does not show a ZylForge geometry operation or a validated result.",
  },
  {
    title: "Robotic welding cell",
    categories: ["Fabrication"],
    kind: "Concept illustration",
    src: "/media/engineering/robotic-welding-cell.webp",
    alt: "Illustration of two robotic arms welding a steel chassis with sparks",
    caption:
      "Generated editorial scene of a generic industrial process, not a ZylForge workshop or a delivered job.",
  },
  {
    title: "Part lifecycle stages",
    categories: ["Fabrication", "CAD"],
    kind: "Concept illustration",
    src: "/media/engineering/part-lifecycle-stages.webp",
    alt: "Three-panel illustration of a metal block, a partly machined block and a finished component",
    caption:
      "Generated editorial triptych. A burnt-in caption strip naming a material grade and machining process was cropped away, so the image makes no capability statement.",
  },
  {
    title: "Students with AR visors",
    categories: ["Education"],
    kind: "Concept illustration",
    src: "/media/learn/students-ar-workshop.webp",
    alt: "Illustration of students examining a machine while wearing AR visors",
    caption:
      "Generated editorial scene. It is not a ZylForge Learn lesson, a device capture or a record of an institution pilot.",
  },
  {
    title: "Machining under coolant",
    categories: ["Fabrication"],
    kind: "Concept illustration",
    src: "/media/services/cnc-machining-coolant.webp",
    alt: "Illustration of a milling cutter cutting a bladed component under coolant",
    caption:
      "Generated editorial scene. It is not a ZylForge machine, a fabricated part or a customer deliverable.",
  },
  {
    title: "Campus prototyping yard",
    categories: ["Fabrication", "Education"],
    kind: "Concept illustration",
    src: "/media/services/institute-campus-prototyping.webp",
    alt: "Illustration of people working on a drone and robotic equipment on a campus at sunset",
    caption:
      "Generated editorial scene. No real facility, client engagement or delivered service is represented.",
  },
  {
    title: "Cleanroom assembly",
    categories: ["Fabrication"],
    kind: "Concept illustration",
    src: "/media/services/cleanroom-assembly.webp",
    alt: "Illustration of technicians in protective clothing assembling a large instrument in a cleanroom",
    caption:
      "Generated editorial scene of a generic precision-assembly environment, not a ZylForge project or space programme.",
  },
  {
    title: "Fabrication fixture concept",
    categories: ["Fabrication", "CAD"],
    kind: "Concept illustration",
    src: "/media/generated/zylforge-fabrication-hero-concept.webp",
    alt: "Generated concept scene of a steel fabrication fixture transitioning into cyan CAD geometry",
    caption:
      "Generated concept art. It is not a ZylForge product capture, validated model, customer fixture or delivered Job Pack.",
  },
  {
    title: "ZylCode spatial architecture concept",
    categories: ["Product"],
    kind: "Concept illustration",
    src: "/media/generated/zylcode-spatial-concept.webp",
    alt: "Generated concept scene of connected translucent software architecture blocks on a technical table",
    caption:
      "Generated concept art for a planned direction. It is not an interface, repository capture, execution record or released capability.",
  },
];
/**
 * Production gallery taxonomy.
 *
 * `AI` is deliberately **not** listed. No AI-direction asset exists — the
 * `/products/zylforge-engineering/ai/` page is recorded as a media gap in the
 * page matrix — and a filter that can only ever render the empty state is
 * worse than no filter at all. It is added back when the briefed
 * `engineering-ai-review-boundary-v1.webp` is produced and approved, and not
 * before.
 *
 * Every category listed here has at least one item. That is asserted by the
 * browser gate, which walks each filter and fails on an empty result.
 */
const categories = [
  "All",
  "Product",
  "CAD",
  "Fabrication",
  "Education",
  "Engineering",
  "Brand",
  "Motion",
];
/**
 * Intrinsic pixel size per gallery source. Supplying width/height lets the
 * browser reserve the box before the image decodes, so the grid does not shift
 * as media arrives. Values are the real encoded sizes, not nominal ratios.
 */
const gallerySize: Record<string, [number, number]> = {
  "/media/generated/job-pack-hero-editorial-v2.webp": [1672, 941],
  "/media/generated/engineering-workspace-editorial-v2.webp": [1672, 941],
  "/media/generated/zylcode-workspace-editorial-v2.webp": [1672, 941],
  "/media/generated/learn-workshop-editorial-v2.webp": [1672, 941],
  "/media/editorial/engineering-concept.png": [1672, 941],
  "/media/editorial/learn-measurement-concept.png": [1672, 941],
  "/media/editorial/aeri-workbench-concept.png": [1672, 941],
  "/media/editorial/services-planning-concept.png": [1672, 941],
  "/media/video/zylvex-brand-film-poster.webp": [1920, 1080],
  "/media/hero/engineering-laboratory-sunset.webp": [1600, 894],
  "/media/hero/engineering-team-robotics.webp": [1600, 894],
  "/media/hero/engineering-pair-review.webp": [1600, 894],
  "/media/engineering/lattice-structure-study.webp": [1600, 894],
  "/media/engineering/robotic-welding-cell.webp": [1600, 894],
  "/media/engineering/part-lifecycle-stages.webp": [1600, 814],
  "/media/learn/students-ar-workshop.webp": [1600, 894],
  "/media/services/cnc-machining-coolant.webp": [1600, 894],
  "/media/services/institute-campus-prototyping.webp": [1600, 894],
  "/media/services/cleanroom-assembly.webp": [1600, 894],
  "/media/generated/zylforge-fabrication-hero-concept.webp": [1600, 640],
  "/media/generated/zylcode-spatial-concept.webp": [1440, 810],
};

export function GalleryPage() {
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<(typeof gallery)[number] | null>(
    null,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  // `categories` is an array because several items genuinely sit on more than
  // one axis — a machined fixture is both CAD and Fabrication. The old
  // `Concepts` branch is gone with its category: every item here is concept
  // art except the brand film, so it filtered almost nothing.
  const shown = gallery.filter(
    (item) => category === "All" || item.categories.includes(category),
  );
  function open(item: (typeof gallery)[number], button: HTMLButtonElement) {
    opener.current = button;
    setSelected(item);
    dialog.current?.showModal();
  }
  const publicCaption = (item: (typeof gallery)[number]) =>
    item.kind.startsWith("Concept") ? "Concept illustration" : item.caption;
  return (
    <section className="interactive-block" aria-labelledby="gallery-title">
      <h2 id="gallery-title">Gallery</h2>
      <p>
        A collection of visual studies from across ZylForge. Concept imagery is
        labelled clearly; product captures appear when a release can support
        them.
      </p>
      <div className="filter-row" role="group" aria-label="Gallery category">
        {categories.map((name) => (
          <button
            key={name}
            type="button"
            className={name === category ? "active" : ""}
            aria-pressed={name === category}
            onClick={() => setCategory(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {shown.length === 0 && (
        <p role="status">
          No reviewed media in {category} yet. The media shot list records what
          needs to be captured.
        </p>
      )}
      <div className="media-grid">
        {shown.map((item) => (
          <figure key={item.title}>
            <button
              type="button"
              aria-label={`View ${item.title}`}
              onClick={(e) => open(item, e.currentTarget)}
            >
              <img
                src={item.src}
                alt={item.alt}
                width={gallerySize[item.src]?.[0]}
                height={gallerySize[item.src]?.[1]}
                loading="lazy"
              />
            </button>
            <figcaption>
              <strong>{item.title}</strong>
              <span>{item.kind}</span>
              <p>{publicCaption(item)}</p>
            </figcaption>
          </figure>
        ))}
      </div>
      {/*
        The ZylCode clip carries an owner verdict of GALLERY_ONLY, which is a
        hard constraint rather than a preference: `InlineMotion` refuses to
        render it on any other surface. This gallery is the only place it is
        permitted to appear, so if it is not rendered here it is rendered
        nowhere — which is exactly what had happened before this placement.
      */}
      <InlineMotion id="zylcode" surface="gallery" />
      <dialog
        ref={dialog}
        className="gallery-dialog"
        onClose={() => {
          setSelected(null);
          opener.current?.focus();
        }}
        aria-label={selected?.title ?? "Media details"}
      >
        {selected && (
          <div>
            <button
              type="button"
              className="dialog-close"
              onClick={() => dialog.current?.close()}
            >
              Close
            </button>
            <img src={selected.src} alt={selected.alt} />
            <h3>{selected.title}</h3>
            <p>
              {selected.kind} · {publicCaption(selected)}
            </p>
          </div>
        )}
      </dialog>
    </section>
  );
}

const faqs: {
  category: string;
  question: string;
  answer: string;
  source: string;
}[] = [
  {
    category: "General",
    question: "What is ZylForge?",
    answer:
      "ZylForge is the Engineering OS product direction of Zylvex Technologies Limited. The website describes Engineering, ZylCode, Learn and Services with separate availability boundaries.",
    source: "/products/",
  },
  {
    category: "Engineering",
    question: "Can I use a model for manufacture?",
    answer:
      "A model alone does not establish fitness, safety or approval. Check the specific release, operation, assumptions and responsible review before fabrication.",
    source: "/products/zylforge-engineering/",
  },
  {
    category: "ZylCode",
    question: "Is ZylCode available to download?",
    answer:
      "A verified public download is not offered here. Follow the releases page for version and distribution evidence.",
    source: "/releases/",
  },
  {
    category: "Learn",
    question: "Is Learn an engineering validator?",
    answer:
      "No. Learning previews explain concepts and are distinct from validated desktop engineering output.",
    source: "/products/zylforge-learn/",
  },
  {
    category: "Android",
    question: "Where can I get the Android app?",
    answer:
      "This site does not present a verified store distribution link. The Android page explains the educational preview and release boundary.",
    source: "/learn/android/",
  },
  {
    category: "iOS",
    question: "Is the iOS app released?",
    answer:
      "No signed distribution is established on this site. The iOS page describes the planned learning direction.",
    source: "/learn/ios/",
  },
  {
    category: "Services",
    question: "How do I request a fabrication job pack?",
    answer:
      "Prepare your scope, inputs and desired deliverables. The current form makes a local draft; a human must agree work and terms.",
    source: "/services/fabrication-job-pack/",
  },
  {
    category: "Job Packs",
    question: "When is turnaround agreed?",
    answer:
      "No. Timing is subject to an accepted scope, source information, capacity and agreed conditions.",
    source: "/services/how-it-works/",
  },
  {
    category: "Pricing",
    question: "What does it cost?",
    answer:
      "No software price or automatic service rate is published here. Request a reviewed quotation for a defined scope.",
    source: "/pricing/",
  },
  {
    category: "Accounts",
    question: "Can I make an account?",
    answer:
      "Accounts are not active on this website preview. Contact us for a controlled access discussion.",
    source: "/releases/",
  },
  {
    category: "AI",
    question: "Will the assistant approve a design?",
    answer:
      "No. The website source finder and future assistant must not certify engineering results or replace human approval.",
    source: "/products/zylforge-engineering/ai/",
  },
  {
    category: "Data & Privacy",
    question: "Does an enquiry send my data?",
    answer:
      "The current form prepares a local draft. If you choose to open an email, review and send it yourself. Do not include confidential engineering files.",
    source: "/legal/privacy/",
  },
  {
    category: "Releases",
    question: "How will a public release be shown?",
    answer:
      "A meaningful release record should identify version, platform, installation route, tests and known limitations.",
    source: "/releases/",
  },
  {
    category: "Institutions",
    question: "Can an institution join a pilot?",
    answer:
      "You can prepare an enquiry describing the audience and proposed use. A pilot or multi-seat service is not established by that draft.",
    source: "/learn/institutions/",
  },
  {
    category: "AERI",
    question: "Is AERI a ZylForge product?",
    answer:
      "No. AERI is a Zylvex Technologies initiative with a proposed connection to ZylForge learning tools.",
    source: "/aeri/",
  },
  {
    category: "Support",
    question: "Where do I report a problem?",
    answer:
      "Use the support route to prepare a report with product, version, platform and steps to reproduce.",
    source: "/support/",
  },
];
export function FaqPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const shown = faqs.filter(
    (f) =>
      (category === "All" || f.category === category) &&
      `${f.question} ${f.answer}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <section className="interactive-block" aria-labelledby="faq-title">
      <h2 id="faq-title">Browse questions</h2>
      <label htmlFor="faq-search">Search questions</label>
      <input
        id="faq-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Try download, quote or privacy"
      />
      <div className="filter-row" role="group" aria-label="FAQ category">
        {["All", ...faqs.map((f) => f.category)].map((c) => (
          <button
            key={c}
            type="button"
            className={c === category ? "active" : ""}
            aria-pressed={c === category}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <p role="status">{shown.length} questions</p>
      {shown.length === 0 && (
        <p>No answer matches. Try another category or search term.</p>
      )}
      {shown.map((f) => (
        <details
          className="faq-item"
          key={f.category}
          id={`faq-${f.category.toLowerCase().replace(/[^a-z]+/g, "-")}`}
        >
          <summary>
            {f.question}
            <span>{f.category}</span>
          </summary>
          <p>
            {f.answer} <a href={f.source}>Read the source page →</a>
          </p>
        </details>
      ))}
    </section>
  );
}

const comparison = [
  [
    "Engineering",
    "Desktop design and review",
    "In development",
    "/products/zylforge-engineering/",
  ],
  [
    "ZylCode",
    "Software project workflow",
    "Coming later",
    "/products/zylcode/",
  ],
  [
    "Learn",
    "Educational concepts",
    "Educational preview · Android; iOS coming later",
    "/products/zylforge-learn/",
  ],
  [
    "Services",
    "Human-reviewed fabrication briefs",
    "Scope agreed during review",
    "/services/",
  ],
];
export function ComparisonPage() {
  return (
    <section className="interactive-block" aria-labelledby="compare-title">
      <h2 id="compare-title">Choose by task and current status</h2>
      <div className="comparison-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Direction</th>
              <th scope="col">Use</th>
              <th scope="col">Current boundary</th>
              <th scope="col">Details</th>
            </tr>
          </thead>
          <tbody>
            {comparison.map(([name, use, status, href]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{use}</td>
                <td>{status}</td>
                <td>
                  <a href={href}>Explore {name}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

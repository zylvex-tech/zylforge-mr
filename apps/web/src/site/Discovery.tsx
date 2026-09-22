import { useRef, useState } from "react";
import { pages } from "../content/pages";

export function SearchPage() {
  const [query, setQuery] = useState("");
  const term = query.trim().toLocaleLowerCase();
  const results = term
    ? pages
        .filter(
          (p) =>
            p.path !== "/search/" &&
            `${p.title} ${p.description} ${p.eyebrow}`
              .toLocaleLowerCase()
              .includes(term),
        )
        .slice(0, 30)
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
    title: "Engineering concept",
    category: "Engineering",
    kind: "Concept illustration",
    src: "/media/editorial/engineering-concept.png",
    alt: "Concept illustration of a machined bracket and a cyan wireframe echo",
    caption:
      "Generated editorial artwork. It does not show a ZylForge model or validated output.",
  },
  {
    title: "Learn measurement concept",
    category: "Learn",
    kind: "Concept illustration",
    src: "/media/editorial/learn-measurement-concept.png",
    alt: "Conceptual engineering study with metal samples, a ruler, a caliper and graph paper",
    caption:
      "Generated editorial artwork for the Learn section; it does not show a ZylForge product output or approved measurement.",
  },
  {
    title: "AERI workbench concept",
    category: "AERI",
    kind: "Concept illustration",
    src: "/media/editorial/aeri-workbench-concept.png",
    alt: "Concept scene of an unoccupied engineering learning workbench with tools and a small assembly",
    caption:
      "Generated concept scene. It does not document a real AERI event, participant or outcome.",
  },
  {
    title: "Services planning concept",
    category: "Services",
    kind: "Concept illustration",
    src: "/media/editorial/services-planning-concept.png",
    alt: "Conceptual fabrication planning scene with metal stock, a blank drawing, a bracket and measuring tools",
    caption:
      "Generated editorial scene, not an actual client job pack, approved drawing or service delivery record.",
  },
  {
    title: "Zylvex brand film",
    category: "Videos",
    kind: "Editorial film",
    src: "/media/video/zylvex-brand-film-poster.webp",
    alt: "Poster image for the Zylvex brand film",
    caption: "Brand film; its scenes do not establish product operation.",
  },
];
const categories = [
  "All",
  "Engineering",
  "Learn",
  "ZylCode",
  "Android",
  "iOS",
  "Services",
  "AERI",
  "Documents",
  "Videos",
  "Concepts",
  "Evidence",
];
export function GalleryPage() {
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<(typeof gallery)[number] | null>(
    null,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const shown = gallery.filter(
    (item) =>
      category === "All" ||
      item.category === category ||
      (category === "Concepts" && item.kind.startsWith("Concept")),
  );
  function open(item: (typeof gallery)[number], button: HTMLButtonElement) {
    opener.current = button;
    setSelected(item);
    dialog.current?.showModal();
  }
  return (
    <section className="interactive-block" aria-labelledby="gallery-title">
      <h2 id="gallery-title">Classified media</h2>
      <p>
        Every item identifies what it is. Product and device capture categories
        remain empty until their source, version and approval are recorded.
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
              <img src={item.src} alt={item.alt} loading="lazy" />
            </button>
            <figcaption>
              <strong>{item.title}</strong>
              <span>{item.kind}</span>
              <p>{item.caption}</p>
            </figcaption>
          </figure>
        ))}
      </div>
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
              {selected.kind} · {selected.caption}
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
    question: "Does 48 hours start when I submit a form?",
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
    "In development · UNVERIFIED",
    "/products/zylforge-engineering/",
  ],
  ["ZylCode", "Software project workflow", "PLANNED", "/products/zylcode/"],
  [
    "Learn",
    "Educational concepts",
    "PREVIEW · Android; iOS PLANNED",
    "/products/zylforge-learn/",
  ],
  [
    "Services",
    "Human-reviewed fabrication briefs",
    "Scope and capacity UNVERIFIED",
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

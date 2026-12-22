import styles from "./ServiceDetail.module.css";

const content = {
  "/services/how-it-works/": {
    label: "Service process",
    title: "A request becomes clearer in stages.",
    intro:
      "A Job Pack starts a structured conversation. Scope, timing, price and acceptance are agreed only after the relevant information has been reviewed.",
    steps: [
      [
        "Prepare",
        "Describe the part, quantity, material, key dimensions and what must be checked.",
      ],
      [
        "Review",
        "Identify missing decisions, assumptions and the information needed to define a responsible scope.",
      ],
      [
        "Agree",
        "Confirm the deliverables, responsibilities, timing and commercial terms for that specific job.",
      ],
      [
        "Assemble",
        "Organise the agreed document set and any requested review record.",
      ],
    ],
    boundary:
      "The website creates a local draft only. It does not upload files, accept an order, quote a price or confirm a delivery date.",
  },
  "/services/sample-deliverables/": {
    label: "Deliverables",
    title: "Choose documents that make the next decision easier.",
    intro:
      "The right pack depends on the job. These are examples of document types that may be agreed, not a promise that every job receives every item.",
    steps: [
      [
        "Drawing information",
        "Part identification, dimensions, notes and revision context for the agreed scope.",
      ],
      [
        "Material and process notes",
        "Material, finish, process or fabrication requirements where they are known and appropriate.",
      ],
      [
        "Lists and schedules",
        "Bills of materials, cut lists and assembly information when the scope needs them.",
      ],
      [
        "Inspection record",
        "Requested checks, acceptance information and any agreed handover record.",
      ],
    ],
    boundary:
      "No sample on this page represents a client document, delivered job, certified drawing or manufacturing approval.",
  },
  "/services/bom-cut-list/": {
    label: "BOM and cut lists",
    title: "Make quantities and material decisions visible.",
    intro:
      "A bill of materials or cut list can turn a loose assembly idea into a reviewable list of parts, stock and open questions.",
    steps: [
      [
        "Identify",
        "Name each agreed part or stock item and distinguish finished parts from purchased material.",
      ],
      [
        "Quantify",
        "Record quantities, units, material assumptions and any allowance that still needs confirmation.",
      ],
      [
        "Check",
        "Compare the list with drawings, interfaces and assembly intent before treating it as procurement information.",
      ],
      [
        "Release carefully",
        "Mark revision, scope and unresolved items so an old list is not mistaken for an approved one.",
      ],
    ],
    boundary:
      "A list is useful only for the agreed revision and scope. It is not an automatic purchasing instruction or stock guarantee.",
  },
  "/services/engineering-documentation/": {
    label: "Engineering documentation",
    title: "Keep the rationale alongside the drawing.",
    intro:
      "Engineering documentation helps reviewers understand what the part is for, what must be controlled, and which decisions still need approval.",
    steps: [
      [
        "Context",
        "State the requirement, operating environment, interfaces and owner of the design decision.",
      ],
      [
        "Definition",
        "Describe dimensions, material, finish, tolerances and any assembly or fabrication notes within the agreed scope.",
      ],
      [
        "Review",
        "Make assumptions, open questions and requested checks visible to the right reviewer.",
      ],
      [
        "Handover",
        "Record the revision and the included artefacts so a recipient can tell what they received.",
      ],
    ],
    boundary:
      "Documentation support does not replace responsible engineering review, certification, statutory obligations or supplier qualification.",
  },
  "/services/fabrication-planning/": {
    label: "Fabrication planning",
    title: "Plan the decisions before material is cut.",
    intro:
      "Planning connects the intended part to material, process, inspection and assembly considerations without pretending that every choice is known at the start.",
    steps: [
      [
        "Part intent",
        "Clarify function, interfaces, quantity, environment and the dimensions that truly matter.",
      ],
      [
        "Process options",
        "Consider cutting, machining, forming, welding, finishing and inspection options appropriate to the stated material and geometry.",
      ],
      [
        "Risk review",
        "Call out tolerance, access, distortion, finish, fit-up and evidence requirements that can alter the plan.",
      ],
      [
        "Scope",
        "Use the reviewed information to agree what will be prepared and what remains with the customer, fabricator or engineer.",
      ],
    ],
    boundary:
      "Planning guidance is not a promise of manufacturability, safety, availability, capacity or fixed lead time.",
  },
} as const;

export function ServiceDetail({ path }: { path: keyof typeof content }) {
  const page = content[path];
  return (
    <section className={styles.detail} aria-labelledby="service-detail-title">
      <div className={styles.intro}>
        <p className="eyebrow">{page.label}</p>
        <h2 id="service-detail-title">{page.title}</h2>
        <p>{page.intro}</p>
      </div>
      <ol>
        {page.steps.map(([title, body], index) => (
          <li key={title}>
            <span>0{index + 1} /</span>
            <div>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          </li>
        ))}
      </ol>
      <aside>
        <strong>Scope boundary</strong>
        <p>{page.boundary}</p>
        <a href="/services/fabrication-job-pack/">
          Prepare a local Job Pack brief →
        </a>
      </aside>
    </section>
  );
}

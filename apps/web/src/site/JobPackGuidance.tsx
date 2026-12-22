import styles from "./JobPackGuidance.module.css";

const guidance = [
  {
    number: "01",
    title: "What a useful pack contains",
    body: "A useful starting brief explains the part, the material, quantity, key dimensions and the intended environment. Add the information that affects how it is made: interfaces, critical tolerances, finish, inspection expectations and any known deadline.",
    items: [
      "Part purpose and the mating parts or space it must work with.",
      "A drawing, sketch or dimension list when one is available.",
      "Material, finish and quantity—or a note that you need advice.",
      "The dimensions, fits and surfaces that must be controlled.",
    ],
    image: "/media/generated/job-pack-hero-editorial-v2.webp",
    alt: "Concept illustration of a steel bracket beside a caliper and fabrication drawings",
    w: 1672,
    h: 941,
  },
  {
    number: "02",
    title: "How the request progresses",
    body: "The local builder helps you organise a first brief. You then choose whether to send it through an approved channel. A person reviews the scope, asks questions where information is missing, and confirms only the work that can be responsibly agreed.",
    items: [
      "Prepare and keep a copy of the brief in your browser.",
      "Send it yourself with any agreed supporting material.",
      "Review scope, feasibility, timing and commercial terms with a person.",
      "Begin work only after the job has been explicitly agreed.",
    ],
    image: "/media/generated/job-pack-journey-concept.webp",
    alt: "Concept illustration of a measured bracket with drawings and inspection tools",
    w: 1440,
    h: 576,
  },
  {
    number: "03",
    title: "What to decide before fabrication",
    body: "Not every answer needs to be final at the first conversation. Mark what is undecided, but call out the decisions that change the part: load path, mating dimensions, safety constraints, corrosion exposure, legal or industry requirements, and the evidence needed at handover.",
    items: [
      "Which dimensions are functional and which are simply overall size.",
      "Whether the material, process or finish is fixed or open to review.",
      "Whether a sample, first article or inspection record is needed.",
      "Who is responsible for final design approval and acceptance.",
    ],
    image: "/media/generated/engineering-workspace-editorial-v2.webp",
    alt: "Concept illustration of a machined bracket with a geometry overlay in an engineering workspace",
    w: 1672,
    h: 941,
  },
  {
    number: "04",
    title: "What a finished pack can help communicate",
    body: "The appropriate contents depend on the agreed scope. A Job Pack can organise manufacturing information; it does not replace professional judgement, safety review, supplier qualification or required certification.",
    items: [
      "Drawing and part identification information for the agreed scope.",
      "Material, finish, process and assembly notes where requested.",
      "A clear list of any inspection or handover records included.",
      "Open assumptions, exclusions and questions requiring approval.",
    ],
    image: "/media/services/cnc-machining-coolant.webp",
    alt: "Concept illustration of machining under coolant",
    w: 1600,
    h: 894,
  },
] as const;

export function JobPackGuidance() {
  return (
    <section className={styles.guidance} aria-labelledby="job-pack-guidance">
      <div className={styles.intro}>
        <p className="eyebrow">How to use the service</p>
        <h2 id="job-pack-guidance">
          More than a form: a clearer fabrication conversation.
        </h2>
        <p>
          Use the builder for the facts you have, then use these prompts to make
          the brief more useful to everyone reviewing the work.
        </p>
      </div>
      <div className={styles.cards}>
        {guidance.map((item) => (
          <article key={item.number} className={styles.card}>
            <figure>
              <img
                src={item.image}
                alt={item.alt}
                width={item.w}
                height={item.h}
                loading="lazy"
              />
              <figcaption>Concept illustration</figcaption>
            </figure>
            <div className={styles.copy}>
              <span>{item.number} /</span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <ul>
                {item.items.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

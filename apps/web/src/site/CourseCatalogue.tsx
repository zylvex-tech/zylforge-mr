import { learnResources } from "../content/learn-resources";
import styles from "./CourseCatalogue.module.css";

const tracks = [
  [
    "Engineering foundations",
    "Start with units, coordinates and mass before applying a result to a real part.",
    ["LR-001", "LR-002", "LR-003", "LR-017"],
  ],
  [
    "Fabrication preparation",
    "Turn an incomplete request into a reviewable discussion about material, process and records.",
    ["LR-004", "LR-005", "LR-009", "LR-010"],
  ],
  [
    "Engineering workflow",
    "Learn how geometry, analysis and manufacturing questions require stated boundaries.",
    ["LR-006", "LR-011", "LR-012", "LR-013"],
  ],
  [
    "Software and evidence",
    "Explore reviewable software-workflow concepts without implying a released ZylCode tool.",
    ["LR-008", "LR-014", "LR-016"],
  ],
] as const;

export function CourseCatalogue() {
  return (
    <section
      className={styles.catalogue}
      aria-labelledby="course-catalogue-title"
    >
      <div className={styles.intro}>
        <p className="eyebrow">Courses and learning paths</p>
        <h2 id="course-catalogue-title">
          Build understanding in a useful order.
        </h2>
        <p>
          Each published item stands on its own. These paths organise the
          current library; they are not accredited courses or a claim of
          completed platform delivery.
        </p>
      </div>
      <div className={styles.tracks}>
        {tracks.map(([title, detail, ids], index) => (
          <article key={title}>
            <span>0{index + 1} / PATH</span>
            <h3>{title}</h3>
            <p>{detail}</p>
            <ul>
              {ids.map((id) => {
                const item = learnResources.find(
                  (resource) => resource.id === id,
                );
                return (
                  item && (
                    <li key={id}>
                      <a href={item.href}>
                        {item.title}
                        <small>
                          {item.kind} · {item.duration}
                        </small>
                      </a>
                    </li>
                  )
                );
              })}
            </ul>
          </article>
        ))}
      </div>
      <aside>
        <strong>More learning is being prepared.</strong>
        <p>
          Future videos, downloadable worksheets and platform-specific guidance
          will appear here only after their files and supporting information
          have been reviewed.
        </p>
        <a href="/resources/">Browse all published resources →</a>
      </aside>
    </section>
  );
}

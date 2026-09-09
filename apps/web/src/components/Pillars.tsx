import styles from './Pillars.module.css'
import { IconGeometry, IconGovernance, IconSovereign, IconPipeline, type IconProps } from './icons'

type Pillar = {
  icon: (p: IconProps) => JSX.Element
  title: string
  body: string
  tags: string[]
}

const PILLARS: Pillar[] = [
  {
    icon: IconGeometry,
    title: 'Real geometry',
    body: 'A production OCCT 8.0.0 kernel powers parametric modelling and deterministic, verifiable measurements — not an approximation, the real B-rep.',
    tags: ['Parametric CAD', 'Tolerances', 'Provenance'],
  },
  {
    icon: IconGovernance,
    title: 'Fail-closed governance',
    body: 'AI never drives the machine directly. Every operation passes an HMAC-signed approval gate — if it is not approved, it does not run.',
    tags: ['HMAC gate', 'Human-approved'],
  },
  {
    icon: IconSovereign,
    title: 'Sovereign & local-first',
    body: 'Runs fully offline on your own hardware. No cloud dependency, no telemetry, no account. Your IP never leaves the device.',
    tags: ['Air-gapped', 'No cloud'],
  },
  {
    icon: IconPipeline,
    title: 'Idea → manufacture',
    body: 'One environment carries a part from model to FEA to CAM/G-code to a signed release — the full engineering spine, on one machine.',
    tags: ['FEA', 'CAM / G-code', 'Release cert'],
  },
]

export default function Pillars() {
  return (
    <section className="section" id="product">
      <div className="container">
        <div className={`${styles.head} reveal`}>
          <span className="eyebrow">The platform</span>
          <h2 className="section-title">An engineering OS, not another CAD add-on.</h2>
          <p className="section-lead">
            ZylForge is built physics-first and honest by design. It ships what it proves — and clearly
            marks what is still on the roadmap.
          </p>
        </div>

        <div className={styles.grid}>
          {PILLARS.map(({ icon: Icon, title, body, tags }, i) => (
            <article key={title} className={`glass ${styles.card} reveal`} style={{ transitionDelay: `${i * 60}ms` }}>
              <span className={styles.idx}>{String(i + 1).padStart(2, '0')}</span>
              <span className={styles.iconWrap}>
                <Icon size={26} />
              </span>
              <h3 className={styles.cardTitle}>{title}</h3>
              <p className={styles.cardBody}>{body}</p>
              <div className={styles.tags}>
                {tags.map((t) => (
                  <span key={t} className={styles.miniTag}>
                    {t}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

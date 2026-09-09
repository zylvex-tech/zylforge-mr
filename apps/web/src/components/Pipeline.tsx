import { Fragment } from 'react'
import styles from './Pipeline.module.css'
import {
  IconModel,
  IconAnalyse,
  IconDocument,
  IconMachine,
  IconRelease,
  type IconProps,
} from './icons'

type Step = {
  icon: (p: IconProps) => JSX.Element
  title: string
  desc: string
  status: 'shipped' | 'roadmap'
  statusLabel: string
}

const STEPS: Step[] = [
  {
    icon: IconModel,
    title: 'Model',
    desc: 'Parametric CAD on the OCCT kernel — real solids and features.',
    status: 'shipped',
    statusLabel: 'Shipped',
  },
  {
    icon: IconAnalyse,
    title: 'Analyse',
    desc: 'Linear-elastic FEA with verifiable stress and displacement results.',
    status: 'shipped',
    statusLabel: 'Shipped',
  },
  {
    icon: IconDocument,
    title: 'Document',
    desc: 'Technical drawings, BOM and cut-lists generated from the model.',
    status: 'roadmap',
    statusLabel: 'Roadmap',
  },
  {
    icon: IconMachine,
    title: 'Machine',
    desc: 'CAM toolpaths and post-processed G-code for the shop floor.',
    status: 'shipped',
    statusLabel: 'Shipped',
  },
  {
    icon: IconRelease,
    title: 'Release',
    desc: 'Ed25519-signed release certificate seals the verified result.',
    status: 'shipped',
    statusLabel: 'Shipped',
  },
]

export default function Pipeline() {
  return (
    <section className={`section section-hairline ${styles.wrap}`} id="pipeline">
      <div className={styles.bg} aria-hidden="true" />
      <div className="container">
        <div className="reveal" style={{ maxWidth: 760 }}>
          <span className="eyebrow">Idea → Manufacture</span>
          <h2 className="section-title">One spine, from concept to a signed part.</h2>
          <p className="section-lead">
            The whole engineering lifecycle lives in a single air-gapped environment. Each stage produces
            evidence the next stage can trust — and we mark what is shipped versus what is coming.
          </p>
        </div>

        <ol className={styles.track} aria-label="Engineering pipeline stages">
          <span className={styles.rail} aria-hidden="true" />
          <span className={styles.pulse} aria-hidden="true" />
          {STEPS.map(({ icon: Icon, title, desc, status, statusLabel }, i) => (
            <Fragment key={title}>
              <li className={`${styles.node} reveal`} style={{ transitionDelay: `${i * 70}ms` }}>
                <span className={styles.badge}>
                  <Icon size={26} />
                  <span className={styles.step}>{i + 1}</span>
                </span>
                <div className={`glass ${styles.card}`}>
                  <h3 className={styles.title}>{title}</h3>
                  <p className={styles.desc}>{desc}</p>
                  <span className={`${styles.status} ${styles[status]}`}>{statusLabel}</span>
                </div>
              </li>
            </Fragment>
          ))}
        </ol>
      </div>
    </section>
  )
}

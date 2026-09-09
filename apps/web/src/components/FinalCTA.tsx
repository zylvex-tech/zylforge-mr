import styles from './FinalCTA.module.css'
import { IconArrow, IconMail } from './icons'

export default function FinalCTA() {
  return (
    <section className={`section ${styles.wrap}`} id="request">
      <div className="container">
        <div className={`glass ${styles.panel} reveal`}>
          <div className={styles.panelGrid} aria-hidden="true" />
          <div className={styles.panelGlow} aria-hidden="true" />

          <span className={`eyebrow ${styles.eyebrow}`}>Request access</span>
          <h2 className={styles.title}>
            Bring <span className={styles.accent}>sovereign engineering</span> to your machine.
          </h2>
          <p className={styles.sub}>
            ZylForge is rolling out to engineering teams and universities. Tell us about your work and we
            will be in touch about early access.
          </p>

          <div className={styles.ctas}>
            <a
              className="btn btn-primary"
              href="mailto:contact@zylvex.tech?subject=ZylForge%20access%20request"
            >
              <IconMail size={18} />
              Request access
              <IconArrow className="btn-arrow" size={18} />
            </a>
            <a className="btn btn-ghost" href="#universities">
              For universities
            </a>
          </div>

          <div className={styles.meta}>
            <span>Local-first</span>
            <span>Air-gapped</span>
            <span>No account required</span>
          </div>
        </div>
      </div>
    </section>
  )
}

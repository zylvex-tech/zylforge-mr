import styles from './Hero.module.css'
import HoloStage from './HoloStage'
import { IconArrow } from './icons'

export default function Hero() {
  return (
    <section className={styles.hero} id="top">
      <div className={styles.bg} aria-hidden="true">
        <div className={styles.bgGrid} />
        <div className={styles.bgGlowA} />
        <div className={styles.bgGlowB} />
      </div>

      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <span className={styles.badge}>
            <span className={styles.badgePulse} />
            AI-native Engineering OS
          </span>

          <h1 className={styles.title}>
            From idea to manufacture — one <span className={styles.accent}>sovereign</span> engineering OS.
          </h1>

          <p className={styles.sub}>
            ZylForge runs parametric CAD, FEA, and CAM entirely on your own machine — air-gapped and
            AI-native. AI proposes, you approve, and a real geometry kernel proves every result.
          </p>

          <div className={styles.ctas}>
            <a className="btn btn-primary" href="#request">
              Request access
              <IconArrow className="btn-arrow" size={18} />
            </a>
            <a className="btn btn-ghost" href="#pipeline">
              See idea → manufacture
            </a>
          </div>

          <div className={styles.meta}>
            <span>Local-first</span>
            <span>Air-gapped</span>
            <span>OCCT 8.0.0 kernel</span>
            <span>Windows desktop</span>
          </div>
        </div>

        <div className={styles.stageWrap}>
          <HoloStage />
        </div>
      </div>

      <a className={styles.scrollHint} href="#trust" aria-label="Scroll to explore">
        <span>Scroll</span>
        <span className={styles.line} />
      </a>
    </section>
  )
}

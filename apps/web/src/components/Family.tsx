import styles from './Family.module.css'
import { IconForge, IconRocket, IconLab } from './icons'

export default function Family() {
  return (
    <section className="section section-hairline" id="zylvex">
      <div className="container">
        <div className={`${styles.head} reveal`}>
          <span className="eyebrow">The Zylvex family</span>
          <h2 className="section-title">Part of a larger engineering mission.</h2>
          <p className="section-lead">
            Zylvex Technologies builds infrastructure for autonomous engineering and digital ownership —
            world-class physical-AI engineering software, from Africa.
          </p>
        </div>

        <div className={styles.grid}>
          <article className={`glass ${styles.card} ${styles.current} reveal`}>
            <div className={styles.top}>
              <span className={styles.icon}>
                <IconForge size={26} />
              </span>
              <span className={styles.badge}>This product</span>
            </div>
            <h3 className={styles.name}>ZylForge</h3>
            <div className={styles.cat}>AI-native Engineering OS</div>
            <p className={styles.body}>
              Sovereign, air-gapped CAD / FEA / CAM on a real geometry kernel — idea to manufacture on one
              machine.
            </p>
          </article>

          <article className={`glass ${styles.card} ${styles.eagle} reveal`} style={{ transitionDelay: '70ms' }}>
            <div className={styles.top}>
              <span className={styles.icon}>
                <IconRocket size={26} />
              </span>
            </div>
            <h3 className={styles.name}>Eagle Rock</h3>
            <div className={styles.cat}>Aerothermal propulsion suite</div>
            <p className={styles.body}>
              Zylvex&apos;s propulsion programme — tools and analysis for aerothermal and propulsion
              engineering.
            </p>
          </article>

          <article className={`glass ${styles.card} ${styles.aeri} reveal`} style={{ transitionDelay: '140ms' }}>
            <div className={styles.top}>
              <span className={styles.icon}>
                <IconLab size={26} />
              </span>
            </div>
            <h3 className={styles.name}>AERI Initiative</h3>
            <div className={styles.cat}>University lab hardware</div>
            <p className={styles.body}>
              Hardware for university engineering labs — putting real, hands-on capability into the hands of
              students.
            </p>
          </article>
        </div>

        <p className={styles.footerline}>
          ZylForge is <strong>a Zylvex Technologies product</strong>.
          <a className={styles.zvxLink} href="https://zylvex.tech" target="_blank" rel="noreferrer">
            Explore Zylvex →
          </a>
        </p>
      </div>
    </section>
  )
}

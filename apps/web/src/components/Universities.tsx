import styles from './Universities.module.css'
import { IconOffline, IconUsers, IconApprove, IconKeys, type IconProps } from './icons'

type Feature = { icon: (p: IconProps) => JSX.Element; title: string; body: string }

const FEATURES: Feature[] = [
  {
    icon: IconOffline,
    title: 'Offline campus deployment',
    body: 'Stand up ZylForge across every lab from a local server. No internet required, and no student data leaves the campus.',
  },
  {
    icon: IconUsers,
    title: 'Real hands-on for students',
    body: 'Learners drive a production geometry kernel — real solids, real FEA, real G-code — instead of a disposable toy sandbox.',
  },
  {
    icon: IconApprove,
    title: 'Academic-integrity built in',
    body: 'Every AI contribution is attributed. Lecturers can see the AI-share behind any submission, so assessment stays honest.',
  },
  {
    icon: IconKeys,
    title: 'Institution RBAC',
    body: 'Role-based access for institutions, departments, lecturers and students — provisioned and governed centrally.',
  },
]

export default function Universities() {
  return (
    <section className="section section-hairline" id="universities">
      <div className="container">
        <div className={`${styles.head} reveal`}>
          <div className={styles.headText}>
            <span className="eyebrow">For universities</span>
            <h2 className="section-title">Runs on your campus — not someone else&apos;s cloud.</h2>
            <p className="section-lead">
              Train engineers on the real thing, offline, with sovereignty over every byte. Nigeria-forward
              by origin, and built to the same standard for engineering education anywhere.
            </p>
          </div>
          <span className={styles.flag}>
            <span className={styles.flagStripe} aria-hidden="true">
              <i style={{ background: '#008751' }} />
              <i style={{ background: '#ffffff' }} />
              <i style={{ background: '#008751' }} />
            </span>
            Built in Nigeria
          </span>
        </div>

        <div className={styles.grid}>
          {FEATURES.map(({ icon: Icon, title, body }, i) => (
            <article key={title} className={`glass ${styles.card} reveal`} style={{ transitionDelay: `${i * 60}ms` }}>
              <span className={styles.icon}>
                <Icon size={24} />
              </span>
              <div>
                <h3 className={styles.cardTitle}>{title}</h3>
                <p className={styles.cardBody}>{body}</p>
              </div>
            </article>
          ))}
        </div>

        <div className={`${styles.banner} reveal`}>
          <div className={styles.bannerText}>
            <div className={styles.bannerTitle}>One licence. Every lab. No data leaving your institution.</div>
            <div className={styles.bannerSub}>
              Built in Africa, for engineering education everywhere — sovereign infrastructure that scales
              from a single department to a national programme.
            </div>
          </div>
          <a className="btn btn-ghost" href="#request">
            Talk to us about campuses
          </a>
        </div>
      </div>
    </section>
  )
}

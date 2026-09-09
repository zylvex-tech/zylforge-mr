import styles from './Footer.module.css'
import { Wordmark } from './Logo'
import { IconMail, IconPin, IconPhone } from './icons'

const PRODUCT_LINKS = [
  { label: 'Product', href: '#product' },
  { label: 'Idea → Manufacture', href: '#pipeline' },
  { label: 'Governance', href: '#governance' },
  { label: 'For Universities', href: '#universities' },
]

const COMPANY_LINKS = [
  { label: 'Zylvex Technologies', href: 'https://zylvex.tech', external: true },
  { label: 'ZylForge', href: '#top', external: false },
  { label: 'Eagle Rock', href: '#zylvex', external: false },
  { label: 'AERI Initiative', href: '#zylvex', external: false },
]

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div className={styles.brandCol}>
            <Wordmark />
            <p className={styles.tagline}>
              The AI-native Engineering Operating System — sovereign, air-gapped, and honest by design.
              From idea to manufacture on your own machine.
            </p>
            <p className={styles.parent}>A Zylvex Technologies product.</p>
          </div>

          <nav className={styles.col} aria-label="Product">
            <div className={styles.colTitle}>Product</div>
            <div className={styles.list}>
              {PRODUCT_LINKS.map((l) => (
                <a key={l.label} href={l.href}>
                  {l.label}
                </a>
              ))}
            </div>
          </nav>

          <nav className={styles.col} aria-label="Company">
            <div className={styles.colTitle}>Company</div>
            <div className={styles.list}>
              {COMPANY_LINKS.map((l) =>
                l.external ? (
                  <a key={l.label} href={l.href} target="_blank" rel="noreferrer">
                    {l.label}
                  </a>
                ) : (
                  <a key={l.label} href={l.href}>
                    {l.label}
                  </a>
                ),
              )}
            </div>
          </nav>

          <div className={styles.col}>
            <div className={styles.colTitle}>Contact</div>
            <address className={styles.contact} style={{ fontStyle: 'normal' }}>
              <div className={styles.contactItem}>
                <IconMail size={18} />
                <a href="mailto:contact@zylvex.tech">contact@zylvex.tech</a>
              </div>
              <div className={styles.contactItem}>
                <IconPin size={18} />
                <span>
                  HQ: 4B5, Bonny Island,
                  <br />
                  Rivers State, Nigeria
                </span>
              </div>
              <div className={styles.contactItem}>
                <IconPhone size={18} />
                <a href="tel:+2348139151102">+234 (0) 813 915 1102</a>
              </div>
            </address>
          </div>
        </div>

        <div className={styles.bar}>
          <span>© 2026 Zylvex Technologies Limited. All rights reserved.</span>
          <span className={styles.barRight}>
            <span>Founder: Haroon Ahmed Amin</span>
            <a href="https://github.com/zylvex-tech" target="_blank" rel="noreferrer noopener">
              github.com/zylvex-tech
            </a>
          </span>
        </div>
      </div>
    </footer>
  )
}

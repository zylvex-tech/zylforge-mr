import { useEffect, useState } from 'react'
import styles from './Nav.module.css'
import { Wordmark } from './Logo'

const LINKS = [
  { label: 'Product', href: '#product' },
  { label: 'Idea → Manufacture', href: '#pipeline' },
  { label: 'For Universities', href: '#universities' },
  { label: 'Sovereignty', href: '#governance' },
  { label: 'Zylvex', href: '#zylvex' },
]

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`${styles.nav} ${scrolled ? styles.scrolled : ''}`}>
      <nav className={`container ${styles.inner}`} aria-label="Primary">
        <a className={styles.brand} href="#top" aria-label="ZylForge — home">
          <Wordmark />
        </a>

        <div className={styles.links}>
          {LINKS.map((l) => (
            <a key={l.href} className={styles.link} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>

        <div className={styles.right}>
          <a className={styles.cta} href="#request">
            Request access
          </a>
          <button
            className={styles.menuBtn}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            <span className={`${styles.burger} ${open ? styles.open : ''}`} />
          </button>
        </div>
      </nav>

      {open && (
        <div className={styles.mobile} id="mobile-menu">
          {LINKS.map((l) => (
            <a key={l.href} className={styles.mobileLink} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <a
            className={`${styles.cta} ${styles.mobileCta}`}
            href="#request"
            onClick={() => setOpen(false)}
          >
            Request access
          </a>
        </div>
      )}
    </header>
  )
}

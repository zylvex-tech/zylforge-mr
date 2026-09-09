import styles from './TrustStrip.module.css'
import { IconGeometry, IconOffline, IconApprove, IconSeal } from './icons'

const ITEMS = [
  { icon: IconGeometry, label: 'OCCT 8.0.0 kernel' },
  { icon: IconOffline, label: 'Air-gapped' },
  { icon: IconApprove, label: 'HMAC-approved' },
  { icon: IconSeal, label: 'Ed25519-signed' },
]

export default function TrustStrip() {
  return (
    <section className={styles.strip} id="trust" aria-label="Trust and verification">
      <div className={`container ${styles.row}`}>
        <span className={styles.label}>Proven by</span>
        {ITEMS.map(({ icon: Icon, label }, i) => (
          <div key={label} style={{ display: 'contents' }}>
            <span className={styles.item}>
              <Icon size={16} />
              {label}
            </span>
            {i < ITEMS.length - 1 && (
              <span className={styles.sep} aria-hidden="true">
                ·
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

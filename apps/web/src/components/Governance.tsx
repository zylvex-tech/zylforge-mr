import styles from './Governance.module.css'
import { IconCpu, IconApprove, IconSeal } from './icons'

export default function Governance() {
  return (
    <section className="section section-hairline" id="governance">
      <div className={`container ${styles.grid}`}>
        <div className={`${styles.copy} reveal`}>
          <span className="eyebrow">AI-native, but safe</span>
          <h2 className="section-title">AI proposes. You approve. The kernel proves.</h2>
          <p className="section-lead">
            ZylForge is fail-closed by architecture. The AI can suggest an operation, but it can never
            execute against geometry or a machine on its own. A human signs off, and only then does the
            deterministic kernel run and seal the result.
          </p>

          <blockquote className={styles.quote}>
            “ZylForge never lets AI touch the machine directly. Every operation is <span>human-approved</span>{' '}
            and <span>cryptographically sealed</span>.”
          </blockquote>
        </div>

        <div className={`${styles.diagram} reveal`} role="img" aria-label="Propose, approve, prove governance flow. Direct AI to machine is refused.">
          <div className={`glass ${styles.flowNode}`}>
            <span className={styles.nodeIcon}>
              <IconCpu size={24} />
            </span>
            <div>
              <div className={styles.nodeKicker}>01 · Propose</div>
              <div className={styles.nodeTitle}>AI drafts the operation</div>
              <div className={styles.nodeSub}>A candidate step — parameters, targets, intent.</div>
            </div>
          </div>

          <span className={styles.connector} aria-hidden="true" />

          <div className={`glass ${styles.flowNode} ${styles.gate}`}>
            <span className={styles.nodeIcon}>
              <IconApprove size={24} />
            </span>
            <div>
              <div className={styles.nodeKicker}>02 · Approve</div>
              <div className={styles.nodeTitle}>Human signs an HMAC gate</div>
              <div className={styles.nodeSub}>No signed token, no execution. The gate is mandatory.</div>
            </div>
          </div>

          <span className={styles.connector} aria-hidden="true" />

          <div className={`glass ${styles.flowNode} ${styles.prove}`}>
            <span className={styles.nodeIcon}>
              <IconSeal size={24} />
            </span>
            <div>
              <div className={styles.nodeKicker}>03 · Prove</div>
              <div className={styles.nodeTitle}>Kernel computes &amp; seals</div>
              <div className={styles.nodeSub}>OCCT runs deterministically; result is Ed25519-signed.</div>
            </div>
          </div>

          <div className={styles.refused}>
            <span className={styles.refusedMark} aria-hidden="true">
              ✕
            </span>
            <span>
              Direct <code>AI → machine</code> is refused by design. UNKNOWN is never a pass.
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

import { Logo } from '../Logo'

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer
      style={{
        background: 'var(--zf-surface-1)',
        borderTop: '1px solid var(--zf-border-default)',
        paddingTop: '64px',
        paddingBottom: '40px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Subtle brand glow line */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '80%',
          maxWidth: 900,
          height: 1,
          background: 'linear-gradient(90deg, transparent, var(--zf-accent), transparent)',
          opacity: 0.4,
        }}
        aria-hidden="true"
      />

      <div
        style={{
          maxWidth: 'var(--zf-container-wide)',
          margin: '0 auto',
          padding: '0 24px',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 40,
            marginBottom: 48,
          }}
        >
          {/* Col 1: Corporate Entity */}
          <div style={{ gridColumn: 'span 2' }}>
            <Logo size={32} showSubtitle={true} />
            <p
              style={{
                marginTop: 16,
                fontSize: '0.88rem',
                color: 'var(--zf-text-secondary)',
                lineHeight: 1.6,
                maxWidth: 380,
              }}
            >
              Build software. Engineer the physical world. ZylForge unifies mechanical CAD,
              finite element stress simulation, CAM manufacturing, and software intelligence.
            </p>

            <div style={{ marginTop: 20, fontSize: '0.82rem', fontFamily: 'var(--zf-font-mono)' }}>
              <div style={{ color: 'var(--zf-text-muted)', marginBottom: 4 }}>
                Governing Canonical Identity:
              </div>
              <div style={{ color: 'var(--zf-accent)', fontWeight: 600 }}>
                “Engineering Intelligence. Proven by Evidence.”
              </div>
              <div style={{ color: 'var(--zf-text-secondary)', marginTop: 2 }}>
                “Engineered in Nigeria. Built for the world.”
              </div>
            </div>
          </div>

          {/* Col 2: Products */}
          <div>
            <h4
              style={{
                fontSize: '0.78rem',
                fontFamily: 'var(--zf-font-mono)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--zf-text-primary)',
                marginBottom: 16,
              }}
            >
              Products
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <li>
                <a href="/products/zylforge-engineering/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  ZylForge Engineering
                </a>
              </li>
              <li>
                <a href="/products/zylcode/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  ZylCode Agent
                </a>
              </li>
              <li>
                <a href="/products/zylforge-learn/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  ZylForge Learn
                </a>
              </li>
              <li>
                <a href="/learn/android/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  Android Preview
                </a>
              </li>
              <li>
                <a href="/learn/ios/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  iOS SwiftUI (In Dev)
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Services */}
          <div>
            <h4
              style={{
                fontSize: '0.78rem',
                fontFamily: 'var(--zf-font-mono)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--zf-text-primary)',
                marginBottom: 16,
              }}
            >
              Services
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <li>
                <a href="/services/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  Services Overview
                </a>
              </li>
              <li>
                <a href="/services/fabrication-job-pack/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  48-Hr Fabrication Job Pack
                </a>
              </li>
              <li>
                <a href="/services/bom-cut-list/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  BOM & Cut Lists
                </a>
              </li>
              <li>
                <a href="/request-quote/" style={{ color: 'var(--zf-accent)', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600 }}>
                  Request a Quote →
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Trust & Transparency */}
          <div>
            <h4
              style={{
                fontSize: '0.78rem',
                fontFamily: 'var(--zf-font-mono)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--zf-text-primary)',
                marginBottom: 16,
              }}
            >
              Trust & Evidence
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <li>
                <a href="/evidence/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  Test Suites & Benchmarks
                </a>
              </li>
              <li>
                <a href="/trust/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  Local-First Security
                </a>
              </li>
              <li>
                <a href="/limitations/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  Known Limitations
                </a>
              </li>
              <li>
                <a href="/releases/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  Releases & Checksums
                </a>
              </li>
              <li>
                <a href="/roadmap/" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none', fontSize: '0.85rem' }}>
                  Strategic Roadmap
                </a>
              </li>
            </ul>
          </div>

          {/* Col 5: Contact & Routing */}
          <div>
            <h4
              style={{
                fontSize: '0.78rem',
                fontFamily: 'var(--zf-font-mono)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--zf-text-primary)',
                marginBottom: 16,
              }}
            >
              Communication
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.82rem', fontFamily: 'var(--zf-font-mono)' }}>
              <li>
                <a href="mailto:hello@zylforge.com" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none' }}>
                  hello@zylforge.com
                </a>
              </li>
              <li>
                <a href="mailto:services@zylforge.com" style={{ color: 'var(--zf-accent)', textDecoration: 'none' }}>
                  services@zylforge.com
                </a>
              </li>
              <li>
                <a href="mailto:support@zylforge.com" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none' }}>
                  support@zylforge.com
                </a>
              </li>
              <li>
                <a href="mailto:security@zylforge.com" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none' }}>
                  security@zylforge.com
                </a>
              </li>
              <li>
                <a href="mailto:privacy@zylforge.com" style={{ color: 'var(--zf-text-secondary)', textDecoration: 'none' }}>
                  privacy@zylforge.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal notice strip */}
        <div
          style={{
            borderTop: '1px solid var(--zf-border-subtle)',
            paddingTop: 24,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            fontSize: '0.78rem',
            color: 'var(--zf-text-muted)',
          }}
        >
          <div>
            © {currentYear} Zylvex Technologies Limited (RC 9864490). All rights reserved.
            <span style={{ display: 'block', fontSize: '0.72rem', marginTop: 4 }}>
              ZylForge is a product of Zylvex Technologies Limited. Incorporating in Nigeria. Built for the world.
            </span>
          </div>

          <div style={{ display: 'flex', gap: 20 }}>
            <a href="/legal/privacy/" style={{ color: 'var(--zf-text-muted)', textDecoration: 'none' }}>
              Privacy Policy
            </a>
            <a href="/legal/terms/" style={{ color: 'var(--zf-text-muted)', textDecoration: 'none' }}>
              Terms of Service
            </a>
            <a href="/legal/eula/" style={{ color: 'var(--zf-text-muted)', textDecoration: 'none' }}>
              EULA
            </a>
            <a href="https://zylvex.tech/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--zf-accent)', textDecoration: 'none' }}>
              Zylvex Technologies Parent ↗
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}

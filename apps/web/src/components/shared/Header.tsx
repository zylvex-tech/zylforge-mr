import { useState, useEffect } from 'react'
import { Logo } from '../Logo'
import { ThemeSelector } from '../ThemeSelector'
import { useRoute } from '../../router/Router'

interface NavItem {
  label: string
  href: string
  subItems?: { label: string; href: string; badge?: string }[]
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Products',
    href: '/products/zylforge-engineering/',
    subItems: [
      { label: 'ZylForge Engineering (CAD/CAM/FEA)', href: '/products/zylforge-engineering/' },
      { label: 'ZylCode (AI Code Agent)', href: '/products/zylcode/', badge: 'CI Pending' },
      { label: 'ZylForge Learn (Multi-Platform)', href: '/products/zylforge-learn/' },
    ],
  },
  {
    label: 'Services',
    href: '/services/',
    subItems: [
      { label: 'Services Overview', href: '/services/' },
      { label: '48-Hour Fabrication Job Pack', href: '/services/fabrication-job-pack/', badge: 'Commercial' },
      { label: 'BOM & Precision Cut List', href: '/services/bom-cut-list/' },
    ],
  },
  {
    label: 'Solutions',
    href: '/solutions/',
  },
  {
    label: 'Learn',
    href: '/products/zylforge-learn/',
    subItems: [
      { label: 'Learning Platform', href: '/products/zylforge-learn/' },
      { label: 'Android Preview', href: '/learn/android/', badge: 'Beta RC1' },
      { label: 'iOS SwiftUI', href: '/learn/ios/', badge: 'In Dev' },
    ],
  },
  {
    label: 'Developers',
    href: '/developers/',
  },
  {
    label: 'Trust & Evidence',
    href: '/evidence/',
    subItems: [
      { label: 'Verification & Benchmarks', href: '/evidence/' },
      { label: 'Local-First Security', href: '/trust/' },
      { label: 'Known Limitations', href: '/limitations/' },
      { label: 'Releases & Signatures', href: '/releases/' },
      { label: 'Strategic Roadmap', href: '/roadmap/' },
    ],
  },
  {
    label: 'Company',
    href: '/company/',
    subItems: [
      { label: 'About ZylForge', href: '/company/' },
      { label: 'Zylvex Technologies', href: '/company/zylvex-technologies/' },
      { label: 'Contact & Support', href: '/contact/' },
    ],
  },
]

export function Header() {
  const { currentPath, navigate } = useRoute()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close mobile menu on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false)
        setActiveDropdown(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 900,
        height: 'var(--zf-nav-h)',
        background: scrolled ? 'var(--zf-glass-bg)' : 'transparent',
        backdropFilter: scrolled ? 'var(--zf-glass-blur)' : 'none',
        borderBottom: scrolled ? '1px solid var(--zf-border-subtle)' : '1px solid transparent',
        transition: 'background var(--zf-dur-fast), border-color var(--zf-dur-fast)',
      }}
    >
      <div
        style={{
          maxWidth: 'var(--zf-container-wide)',
          margin: '0 auto',
          padding: '0 24px',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Brand Logo */}
        <Logo showSubtitle={false} size={28} />

        {/* Desktop Navigation Links */}
        <nav
          aria-label="Main Navigation"
          style={{
            display: 'none',
            alignItems: 'center',
            gap: 24,
          }}
          className="zf-desktop-nav"
        >
          {NAV_ITEMS.map((item) => {
            const hasChildren = item.subItems && item.subItems.length > 0
            const isOpen = activeDropdown === item.label
            const isCurrent = currentPath === item.href || (hasChildren && item.subItems?.some((s) => s.href === currentPath))

            return (
              <div
                key={item.label}
                style={{ position: 'relative' }}
                onMouseEnter={() => hasChildren && setActiveDropdown(item.label)}
                onMouseLeave={() => hasChildren && setActiveDropdown(null)}
              >
                {hasChildren ? (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    onClick={() => setActiveDropdown(isOpen ? null : item.label)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: isCurrent ? 'var(--zf-accent)' : 'var(--zf-text-secondary)',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      padding: '8px 0',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      transition: 'color var(--zf-dur-fast)',
                    }}
                    onFocus={() => setActiveDropdown(item.label)}
                  >
                    <span>{item.label}</span>
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform var(--zf-dur-fast)',
                        opacity: 0.7,
                      }}
                      aria-hidden="true"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                ) : (
                  <a
                    href={item.href}
                    style={{
                      color: isCurrent ? 'var(--zf-accent)' : 'var(--zf-text-secondary)',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      textDecoration: 'none',
                      padding: '8px 0',
                      transition: 'color var(--zf-dur-fast)',
                      display: 'inline-block',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = 'var(--zf-text-primary)'
                    }}
                    onMouseLeave={(e) => {
                      if (!isCurrent) e.currentTarget.style.color = 'var(--zf-text-secondary)'
                    }}
                  >
                    {item.label}
                  </a>
                )}

                {/* Submenu Dropdown */}
                {hasChildren && isOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 4px)',
                      left: -12,
                      width: 280,
                      background: 'var(--zf-surface-1)',
                      border: '1px solid var(--zf-border-strong)',
                      borderRadius: 'var(--zf-r-md)',
                      boxShadow: 'var(--zf-shadow-3)',
                      padding: '8px',
                      zIndex: 1000,
                      backdropFilter: 'var(--zf-glass-blur)',
                    }}
                  >
                    {item.subItems?.map((sub) => {
                      const isSubActive = currentPath === sub.href
                      return (
                        <a
                          key={sub.href}
                          href={sub.href}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 12px',
                            borderRadius: 'var(--zf-r-sm)',
                            textDecoration: 'none',
                            fontSize: '0.82rem',
                            color: isSubActive ? 'var(--zf-accent)' : 'var(--zf-text-primary)',
                            background: isSubActive ? 'var(--zf-surface-2)' : 'transparent',
                            transition: 'background var(--zf-dur-fast)',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'var(--zf-surface-2)'
                          }}
                          onMouseLeave={(e) => {
                            if (!isSubActive) e.currentTarget.style.background = 'transparent'
                          }}
                        >
                          <span>{sub.label}</span>
                          {sub.badge && (
                            <span
                              style={{
                                fontSize: '0.65rem',
                                fontFamily: 'var(--zf-font-mono)',
                                padding: '1px 6px',
                                borderRadius: 'var(--zf-r-pill)',
                                background: 'rgba(255, 255, 255, 0.08)',
                                border: '1px solid var(--zf-border-subtle)',
                                color: 'var(--zf-text-muted)',
                              }}
                            >
                              {sub.badge}
                            </span>
                          )}
                        </a>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Right action controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <ThemeSelector />

          <button
            type="button"
            onClick={() => navigate('/request-quote/')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'var(--zf-accent)',
              color: 'var(--zf-accent-contrast)',
              border: 'none',
              borderRadius: 'var(--zf-r-md)',
              padding: '8px 16px',
              fontSize: '0.82rem',
              fontFamily: 'var(--zf-font-display)',
              fontWeight: 700,
              letterSpacing: '0.02em',
              cursor: 'pointer',
              transition: 'opacity var(--zf-dur-fast), transform var(--zf-dur-fast)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.9'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1'
            }}
          >
            Get ZylForge
          </button>

          {/* Mobile hamburger toggle */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="zf-mobile-toggle"
            style={{
              display: 'none',
              background: 'transparent',
              border: '1px solid var(--zf-border-default)',
              borderRadius: 'var(--zf-r-md)',
              padding: 8,
              color: 'var(--zf-text-primary)',
              cursor: 'pointer',
              alignItems: 'center',
              justifyContent: 'center',
              width: 38,
              height: 38,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileMenuOpen ? (
                <path d="M18 6L6 18M6 6l12 12" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile drawer overlay */}
      {mobileMenuOpen && (
        <div
          style={{
            position: 'fixed',
            top: 'var(--zf-nav-h)',
            left: 0,
            right: 0,
            bottom: 0,
            background: 'var(--zf-surface-app)',
            zIndex: 890,
            overflowY: 'auto',
            padding: '24px 20px',
            borderTop: '1px solid var(--zf-border-default)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {NAV_ITEMS.map((item) => (
            <div key={item.label} style={{ borderBottom: '1px solid var(--zf-border-subtle)', paddingBottom: 12 }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--zf-text-primary)', marginBottom: 8 }}>
                {item.label}
              </div>
              {item.subItems ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingLeft: 12 }}>
                  {item.subItems.map((sub) => (
                    <a
                      key={sub.href}
                      href={sub.href}
                      onClick={() => setMobileMenuOpen(false)}
                      style={{
                        color: currentPath === sub.href ? 'var(--zf-accent)' : 'var(--zf-text-secondary)',
                        fontSize: '0.88rem',
                        textDecoration: 'none',
                        padding: '6px 0',
                      }}
                    >
                      {sub.label}
                    </a>
                  ))}
                </div>
              ) : (
                <a
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    color: currentPath === item.href ? 'var(--zf-accent)' : 'var(--zf-text-secondary)',
                    fontSize: '0.88rem',
                    textDecoration: 'none',
                    display: 'block',
                    paddingLeft: 12,
                  }}
                >
                  Overview
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Inline responsive style for navigation */}
      <style>{`
        @media (min-width: 960px) {
          .zf-desktop-nav {
            display: flex !important;
          }
          .zf-mobile-toggle {
            display: none !important;
          }
        }
        @media (max-width: 959px) {
          .zf-desktop-nav {
            display: none !important;
          }
          .zf-mobile-toggle {
            display: inline-flex !important;
          }
        }
      `}</style>
    </header>
  )
}

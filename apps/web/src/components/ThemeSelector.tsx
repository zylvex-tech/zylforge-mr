import { useState, useRef, useEffect } from 'react'
import { useTheme } from '../theme/ThemeProvider'
import { THEME_IDS, THEME_REGISTRY } from '../theme/themeRegistry'

export function ThemeSelector({ className }: { className?: string }) {
  const { theme, setTheme, metadata } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
    }
  }

  return (
    <div
      ref={menuRef}
      className={className}
      style={{ position: 'relative', display: 'inline-block' }}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Select website theme. Current theme: ${metadata.label}`}
        onClick={() => setIsOpen((prev) => !prev)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          background: 'var(--zf-surface-2)',
          color: 'var(--zf-text-primary)',
          border: '1px solid var(--zf-border-default)',
          borderRadius: 'var(--zf-r-md)',
          padding: '6px 12px',
          fontSize: '0.8rem',
          fontFamily: 'var(--zf-font-mono)',
          fontWeight: 500,
          cursor: 'pointer',
          transition: 'border-color var(--zf-dur-fast), background var(--zf-dur-fast)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'var(--zf-accent)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'var(--zf-border-default)'
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: metadata.previewColors[2],
            boxShadow: `0 0 8px ${metadata.previewColors[2]}66`,
            border: '1px solid rgba(255,255,255,0.2)',
          }}
          aria-hidden="true"
        />
        <span>{metadata.shortLabel}</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform var(--zf-dur-fast)',
            opacity: 0.7,
          }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Available theme choices"
          tabIndex={-1}
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 6px)',
            width: 260,
            background: 'var(--zf-surface-1)',
            border: '1px solid var(--zf-border-strong)',
            borderRadius: 'var(--zf-r-lg)',
            boxShadow: 'var(--zf-shadow-3)',
            padding: 8,
            zIndex: 1000,
            backdropFilter: 'var(--zf-glass-blur)',
          }}
        >
          <div
            style={{
              padding: '6px 10px',
              fontSize: '0.7rem',
              fontFamily: 'var(--zf-font-mono)',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: 'var(--zf-text-muted)',
              borderBottom: '1px solid var(--zf-border-subtle)',
              marginBottom: 4,
            }}
          >
            Eight-Theme System
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {THEME_IDS.map((id) => {
              const item = THEME_REGISTRY[id]
              const isSelected = id === theme

              return (
                <button
                  key={id}
                  role="option"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => {
                    setTheme(id)
                    setIsOpen(false)
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 'var(--zf-r-sm)',
                    background: isSelected ? 'var(--zf-accent-muted)' : 'transparent',
                    border: isSelected ? '1px solid var(--zf-accent)' : '1px solid transparent',
                    color: isSelected ? 'var(--zf-accent)' : 'var(--zf-text-primary)',
                    textAlign: 'left',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    transition: 'background var(--zf-dur-fast)',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.background = 'var(--zf-surface-2)'
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.background = 'transparent'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {/* Swatch chip */}
                    <div
                      style={{
                        display: 'flex',
                        width: 24,
                        height: 14,
                        borderRadius: 3,
                        overflow: 'hidden',
                        border: '1px solid var(--zf-border-subtle)',
                      }}
                      aria-hidden="true"
                    >
                      <span style={{ flex: 1, background: item.previewColors[0] }} />
                      <span style={{ flex: 1, background: item.previewColors[1] }} />
                      <span style={{ flex: 1, background: item.previewColors[2] }} />
                    </div>

                    <div>
                      <div style={{ fontWeight: isSelected ? 700 : 500 }}>
                        {item.label}
                      </div>
                      {item.isProvisional && (
                        <span
                          style={{
                            fontSize: '0.65rem',
                            fontFamily: 'var(--zf-font-mono)',
                            color: 'var(--zf-text-muted)',
                          }}
                        >
                          (Provisional Mobile)
                        </span>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: 'var(--zf-accent)',
                      }}
                    >
                      ✓
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

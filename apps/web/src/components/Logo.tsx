import type { CSSProperties } from 'react'

type WordmarkProps = {
  className?: string
  style?: CSSProperties
  withMark?: boolean
}

/** The ZylForge Z-glyph mark, recolored to the cyan-on-graphite brand. */
export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  const id = 'zf-mark'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="ZylForge mark"
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#18181b" />
          <stop offset="100%" stopColor="#09090b" />
        </linearGradient>
        <linearGradient id={`${id}-z`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fafafa" />
          <stop offset="100%" stopColor="#a1a1aa" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="64" height="64" rx="12" fill={`url(#${id}-bg)`} />
      <rect x="1.5" y="1.5" width="61" height="61" rx="10.5" fill="none" stroke="#3f3f46" />
      <path fill={`url(#${id}-z)`} d="M13 13h38v8.5L27.5 42.5H51V51H13v-8.5L36.5 21.5H13z" />
      <path
        fill="none"
        stroke="#00d4c8"
        strokeLinecap="round"
        strokeWidth="3"
        d="M20 17.5h22M22 46.5h22"
        opacity="0.9"
      />
    </svg>
  )
}

/** Wordmark: "ZYLFORGE" with a teal period — one family with the parent site. */
export function Wordmark({ className, style, withMark = true }: WordmarkProps) {
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        fontFamily: 'var(--zf-font-display)',
        fontWeight: 800,
        letterSpacing: '0.02em',
        fontSize: '1.05rem',
        textTransform: 'uppercase',
        color: 'var(--zf-text-1)',
        ...style,
      }}
    >
      {withMark && <Mark size={26} />}
      <span>
        ZYLFORGE<span style={{ color: 'var(--zf-accent)' }}>.</span>
      </span>
    </span>
  )
}

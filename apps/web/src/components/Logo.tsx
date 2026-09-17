import type { CSSProperties } from 'react'

export interface LogoProps {
  className?: string
  style?: CSSProperties
  size?: number
  variant?: 'full' | 'compact' | 'monochrome'
  showSubtitle?: boolean
  linkToHome?: boolean
}

/**
 * The ZylForge Z-glyph mark.
 * Scalable vector mark with gradient fills and teal/cyan laser guide rails.
 */
export function Mark({
  size = 28,
  className,
  style,
}: {
  size?: number
  className?: string
  style?: CSSProperties
}) {
  const id = 'zf-mark-svg'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      style={style}
      role="img"
      aria-label="ZylForge geometric Z mark"
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--zf-surface-panel-raised, #18181b)" />
          <stop offset="100%" stopColor="var(--zf-surface-app, #09090b)" />
        </linearGradient>
        <linearGradient id={`${id}-z`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--zf-text-primary, #fafafa)" />
          <stop offset="100%" stopColor="var(--zf-text-secondary, #a1a1aa)" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="64" height="64" rx="14" fill={`url(#${id}-bg)`} />
      <rect
        x="1.2"
        y="1.2"
        width="61.6"
        height="61.6"
        rx="12.8"
        fill="none"
        stroke="var(--zf-border-default, #3f3f46)"
        strokeWidth="1.5"
      />
      <path
        fill={`url(#${id}-z)`}
        d="M14 14h36v8.5L28.5 41.5H50V50H14v-8.5L35.5 22.5H14z"
      />
      <path
        fill="none"
        stroke="var(--zf-accent, #00d4c8)"
        strokeLinecap="round"
        strokeWidth="3.5"
        d="M21 18.5h22M23 45.5h22"
        opacity="0.95"
      />
    </svg>
  )
}

/**
 * ZylForge Wordmark & Brand Emblem.
 * Supports full corporate identity with "Engineering OS by Zylvex Technologies" attribution.
 */
export function Wordmark({
  className,
  style,
  withMark = true,
  showSubtitle = false,
}: {
  className?: string
  style?: CSSProperties
  withMark?: boolean
  showSubtitle?: boolean
}) {
  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        gap: showSubtitle ? 2 : 0,
        ...style,
      }}
    >
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
        {withMark && <Mark size={28} />}
        <span
          style={{
            fontFamily: 'var(--zf-font-display)',
            fontWeight: 900,
            letterSpacing: '0.04em',
            fontSize: '1.15rem',
            textTransform: 'uppercase',
            color: 'var(--zf-text-primary)',
            lineHeight: 1.1,
          }}
        >
          ZYLFORGE<span style={{ color: 'var(--zf-accent)' }}>.</span>
        </span>
      </div>

      {showSubtitle && (
        <span
          style={{
            fontFamily: 'var(--zf-font-mono)',
            fontSize: '0.62rem',
            fontWeight: 600,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--zf-text-muted)',
            paddingLeft: withMark ? 38 : 0,
          }}
        >
          Engineering OS by Zylvex
        </span>
      )}
    </div>
  )
}

/**
 * Universal Logo Component.
 */
export function Logo({
  className,
  style,
  size = 28,
  variant = 'full',
  showSubtitle = true,
  linkToHome = true,
}: LogoProps) {
  const content =
    variant === 'compact' ? (
      <Mark size={size} className={className} style={style} />
    ) : (
      <Wordmark
        className={className}
        style={style}
        showSubtitle={showSubtitle}
      />
    )

  if (linkToHome) {
    return (
      <a
        href="/"
        style={{ textDecoration: 'none', color: 'inherit', display: 'inline-block' }}
        aria-label="ZylForge — Engineering OS by Zylvex Technologies Home"
      >
        {content}
      </a>
    )
  }

  return content
}

export default Logo

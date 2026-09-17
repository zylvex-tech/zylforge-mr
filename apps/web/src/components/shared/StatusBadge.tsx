import { type CSSProperties } from 'react'

export type ClaimStatus =
  | 'AVAILABLE_SERVICE'
  | 'VERIFIED_DEVELOPMENT'
  | 'BETA'
  | 'PREVIEW'
  | 'PLANNED'
  | 'RESEARCH'
  | 'RETIRED'
  | 'LIMITATION'

interface StatusConfig {
  label: string
  bg: string
  border: string
  text: string
  dot: string
}

const STATUS_CONFIGS: Record<ClaimStatus, StatusConfig> = {
  AVAILABLE_SERVICE: {
    label: 'Available Service',
    bg: 'rgba(34, 197, 94, 0.12)',
    border: 'rgba(34, 197, 94, 0.35)',
    text: '#22c55e',
    dot: '#22c55e',
  },
  VERIFIED_DEVELOPMENT: {
    label: 'Verified Development',
    bg: 'rgba(0, 212, 200, 0.12)',
    border: 'rgba(0, 212, 200, 0.35)',
    text: '#00d4c8',
    dot: '#00d4c8',
  },
  BETA: {
    label: 'Beta Preview',
    bg: 'rgba(129, 140, 248, 0.12)',
    border: 'rgba(129, 140, 248, 0.35)',
    text: '#818cf8',
    dot: '#818cf8',
  },
  PREVIEW: {
    label: 'Technical Preview',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.35)',
    text: '#f59e0b',
    dot: '#f59e0b',
  },
  PLANNED: {
    label: 'Roadmap / Planned',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.35)',
    text: '#94a3b8',
    dot: '#94a3b8',
  },
  RESEARCH: {
    label: 'Research Prototype',
    bg: 'rgba(217, 70, 239, 0.12)',
    border: 'rgba(217, 70, 239, 0.35)',
    text: '#d946ef',
    dot: '#d946ef',
  },
  RETIRED: {
    label: 'Retired Claim',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.35)',
    text: '#ef4444',
    dot: '#ef4444',
  },
  LIMITATION: {
    label: 'Known Limitation',
    bg: 'rgba(249, 115, 22, 0.12)',
    border: 'rgba(249, 115, 22, 0.35)',
    text: '#f97316',
    dot: '#f97316',
  },
}

export function StatusBadge({
  status,
  label,
  style,
  className,
}: {
  status: ClaimStatus
  label?: string
  style?: CSSProperties
  className?: string
}) {
  const config = STATUS_CONFIGS[status] || STATUS_CONFIGS.PLANNED
  const displayLabel = label || config.label

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 10px',
        borderRadius: 'var(--zf-r-pill)',
        fontSize: '0.72rem',
        fontFamily: 'var(--zf-font-mono)',
        fontWeight: 600,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        background: config.bg,
        border: `1px solid ${config.border}`,
        color: config.text,
        lineHeight: 1.2,
        ...style,
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: config.dot,
          boxShadow: `0 0 6px ${config.dot}`,
        }}
        aria-hidden="true"
      />
      <span>{displayLabel}</span>
    </span>
  )
}

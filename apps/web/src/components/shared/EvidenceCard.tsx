import { type CSSProperties } from 'react'
import { StatusBadge, type ClaimStatus } from './StatusBadge'

export interface EvidenceCardProps {
  claimId: string
  title: string
  status: ClaimStatus
  summary: string
  sourcePath?: string
  testEvidence?: string
  runtimeEvidence?: string
  limitation?: string
  style?: CSSProperties
  className?: string
}

export function EvidenceCard({
  claimId,
  title,
  status,
  summary,
  sourcePath,
  testEvidence,
  runtimeEvidence,
  limitation,
  style,
  className,
}: EvidenceCardProps) {
  return (
    <div
      className={className}
      style={{
        background: 'var(--zf-surface-2)',
        border: '1px solid var(--zf-border-default)',
        borderRadius: 'var(--zf-r-lg)',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        position: 'relative',
        boxShadow: 'var(--zf-shadow-1)',
        transition: 'border-color var(--zf-dur-fast), transform var(--zf-dur-fast)',
        ...style,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              fontFamily: 'var(--zf-font-mono)',
              fontSize: '0.72rem',
              color: 'var(--zf-text-muted)',
              background: 'var(--zf-surface-1)',
              padding: '2px 8px',
              borderRadius: 'var(--zf-r-sm)',
              border: '1px solid var(--zf-border-subtle)',
            }}
          >
            {claimId}
          </span>
          <h3
            style={{
              margin: 0,
              fontSize: '1.05rem',
              fontWeight: 700,
              color: 'var(--zf-text-primary)',
              fontFamily: 'var(--zf-font-display)',
            }}
          >
            {title}
          </h3>
        </div>
        <StatusBadge status={status} />
      </div>

      <p
        style={{
          margin: 0,
          fontSize: '0.88rem',
          color: 'var(--zf-text-secondary)',
          lineHeight: 1.6,
        }}
      >
        {summary}
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 10,
          marginTop: 4,
          padding: '12px',
          background: 'var(--zf-surface-1)',
          borderRadius: 'var(--zf-r-md)',
          border: '1px solid var(--zf-border-subtle)',
          fontSize: '0.78rem',
          fontFamily: 'var(--zf-font-mono)',
        }}
      >
        {sourcePath && (
          <div>
            <span style={{ color: 'var(--zf-text-muted)', display: 'block', fontSize: '0.68rem', textTransform: 'uppercase' }}>
              Source Provenance
            </span>
            <span style={{ color: 'var(--zf-text-primary)', wordBreak: 'break-all' }}>{sourcePath}</span>
          </div>
        )}

        {testEvidence && (
          <div>
            <span style={{ color: 'var(--zf-text-muted)', display: 'block', fontSize: '0.68rem', textTransform: 'uppercase' }}>
              Test Verification
            </span>
            <span style={{ color: 'var(--zf-ok)' }}>✓ {testEvidence}</span>
          </div>
        )}

        {runtimeEvidence && (
          <div>
            <span style={{ color: 'var(--zf-text-muted)', display: 'block', fontSize: '0.68rem', textTransform: 'uppercase' }}>
              Runtime Verification
            </span>
            <span style={{ color: 'var(--zf-accent)' }}>{runtimeEvidence}</span>
          </div>
        )}
      </div>

      {limitation && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            fontSize: '0.78rem',
            color: 'var(--zf-warn)',
            background: 'rgba(245, 158, 11, 0.08)',
            padding: '10px 12px',
            borderRadius: 'var(--zf-r-sm)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
          }}
        >
          <span style={{ fontWeight: 700 }}>Boundary:</span>
          <span>{limitation}</span>
        </div>
      )}
    </div>
  )
}

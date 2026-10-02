import { useEffect, useRef, useState } from 'react';
import { useExperience } from '../contexts/ExperienceContext';
import './ExperienceModeSwitcher.css';

const MODES = [
  {
    id: 'guided' as const,
    label: 'Guided',
    description: 'Plain-language terminology, guidance panels, no advanced options.',
  },
  {
    id: 'professional' as const,
    label: 'Professional',
    description: 'Standard engineering terminology and the full everyday toolset.',
  },
  {
    id: 'expert' as const,
    label: 'Expert',
    description: 'Technical terminology, advanced options and shortcuts surfaced.',
  },
];

/**
 * Single Experience Mode control (replaces the previous three always-visible
 * buttons). Applies the FULL level change via setExperienceLevel so terminology,
 * guidance and advanced-option preferences propagate together — the old
 * setExperienceMode path left preferences stale, which is why the control
 * appeared unresponsive. Presentation-only by design: it never changes
 * authorization, capability, or role.
 */
const ExperienceModeSwitcher: React.FC = () => {
  const { experience, setExperienceLevel } = useExperience();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const current = MODES.find((mode) => mode.id === experience.mode) ?? MODES[1];

  useEffect(() => {
    if (!open) return;
    function onDocClick(event: MouseEvent): void {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent): void {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="experience-switcher" ref={rootRef}>
      <button
        type="button"
        className="experience-switcher-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Experience: ${current.label}. Change experience mode`}
        title={`Experience: ${current.label} — ${current.description}`}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="experience-switcher-label">Experience:</span>
        <span className="experience-switcher-value">{current.label}</span>
        <span className="experience-switcher-chevron" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="experience-menu" role="listbox" aria-label="Experience mode">
          {MODES.map((mode) => {
            const selected = mode.id === experience.mode;
            return (
              <button
                key={mode.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`experience-option${selected ? ' experience-option-selected' : ''}`}
                onClick={() => {
                  setExperienceLevel(mode.id);
                  setOpen(false);
                }}
              >
                <span className="experience-option-head">
                  <strong>{mode.label}</strong>
                  {selected && <span className="experience-option-check" aria-hidden="true">✓</span>}
                </span>
                <span className="experience-option-desc">{mode.description}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ExperienceModeSwitcher;

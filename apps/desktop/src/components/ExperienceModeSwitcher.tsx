import React from 'react';
import { useExperience } from '../contexts/ExperienceContext';

const ExperienceModeSwitcher: React.FC = () => {
  const { experience, setExperienceMode } = useExperience();

  const modes = [
    { id: 'guided' as const, label: 'Guided', icon: '🌱', description: 'Step-by-step guidance' },
    { id: 'professional' as const, label: 'Professional', icon: '⚙️', description: 'Standard engineering tools' },
    { id: 'expert' as const, label: 'Expert', icon: '🚀', description: 'Advanced features and shortcuts' }
  ];

  return (
    <div className="experience-mode-switcher">
      <div className="mode-switcher-label">
        <span>Experience Mode</span>
        <span className="current-mode">{modes.find(m => m.id === experience.mode)?.label}</span>
      </div>
      <div className="mode-switcher-options">
        {modes.map(mode => (
          <button
            key={mode.id}
            className={`mode-option ${experience.mode === mode.id ? 'active' : ''}`}
            onClick={() => setExperienceMode(mode.id)}
            title={mode.description}
          >
            <span className="mode-icon">{mode.icon}</span>
            <span className="mode-label">{mode.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default ExperienceModeSwitcher;

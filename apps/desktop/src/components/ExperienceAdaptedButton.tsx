import React from 'react';
import { useExperience, useTerminology, useAdvancedOptions, useGuidance } from '../contexts/ExperienceContext';

interface ExperienceAdaptedButtonProps {
  action: string;
  onClick: () => void;
  showAdvanced?: boolean;
  children?: React.ReactNode;
  className?: string;
}

const ExperienceAdaptedButton: React.FC<ExperienceAdaptedButtonProps> = ({
  action,
  onClick,
  showAdvanced = false,
  children,
  className = ''
}) => {
  const { experience } = useExperience();
  const getTerminology = useTerminology();
  const shouldShowAdvanced = useAdvancedOptions();
  const shouldShowGuidance = useGuidance();

  // Get adapted terminology for the action
  const adaptedAction = getTerminology(action);

  // Determine if this is an advanced feature
  const isAdvancedFeature = showAdvanced && !shouldShowAdvanced();

  // Determine if we should show guidance tooltip
  const showGuidanceTooltip = shouldShowGuidance() && experience.mode === 'guided';

  return (
    <div className="experience-adapted-button-container">
      <button
        className={`experience-button ${className} ${experience.mode} ${isAdvancedFeature ? 'advanced-hidden' : ''}`}
        onClick={onClick}
        disabled={isAdvancedFeature}
        title={showGuidanceTooltip ? `Click to ${adaptedAction}` : undefined}
      >
        {children || adaptedAction}
      </button>
      
      {isAdvancedFeature && (
        <div className="advanced-feature-badge">
          <span className="badge-icon">⚡</span>
          <span className="badge-text">Advanced</span>
        </div>
      )}
      
      {showGuidanceTooltip && (
        <div className="guidance-tooltip">
          <div className="tooltip-content">
            <p>{getTerminology(`Click to ${adaptedAction}`)}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExperienceAdaptedButton;

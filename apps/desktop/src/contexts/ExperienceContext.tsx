import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type ExperienceLevel = 'guided' | 'professional' | 'expert';

interface ExperienceState {
  level: ExperienceLevel;
  mode: ExperienceLevel;
  onboardingCompleted: boolean;
  preferences: {
    showTooltips: boolean;
    showGuidance: boolean;
    showAdvancedOptions: boolean;
    terminology: 'simple' | 'standard' | 'technical';
  };
}

interface ExperienceContextType {
  experience: ExperienceState;
  setExperienceLevel: (level: ExperienceLevel) => void;
  setExperienceMode: (mode: ExperienceLevel) => void;
  updatePreferences: (preferences: Partial<ExperienceState['preferences']>) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  getTerminology: (term: string) => string;
  shouldShowAdvancedOptions: () => boolean;
  shouldShowGuidance: () => boolean;
  shouldShowTooltips: () => boolean;
}

const ExperienceContext = createContext<ExperienceContextType | undefined>(undefined);

const DEFAULT_EXPERIENCE: ExperienceState = {
  level: 'guided',
  mode: 'guided',
  onboardingCompleted: false,
  preferences: {
    showTooltips: true,
    showGuidance: true,
    showAdvancedOptions: false,
    terminology: 'simple'
  }
};

// Terminology mapping for different experience levels
const TERMINOLOGY_MAP: Record<ExperienceLevel, Record<string, string>> = {
  guided: {
    'boolean operation': 'combine shapes',
    'extrusion': 'push out',
    'revolution': 'spin around',
    'fillet': 'round edges',
    'chamfer': 'bevel edges',
    ' loft': 'blend between shapes',
    'sweep': 'drag along path',
    'constraint': 'rule',
    'parameter': 'setting',
    'sketch': 'drawing',
    'feature': 'shape change',
    'body': 'solid object',
    'face': 'surface',
    'edge': 'line',
    'vertex': 'corner',
    'validation': 'check for problems',
    'watertightness': 'seal check',
    'manufacturing': 'making',
    'tolerance': 'precision',
    'assembly': 'put together',
    'mate': 'connect',
    'degree of freedom': 'movement direction'
  },
  professional: {
    'boolean operation': 'boolean operation',
    'extrusion': 'extrusion',
    'revolution': 'revolution',
    'fillet': 'fillet',
    'chamfer': 'chamfer',
    ' loft': 'loft',
    'sweep': 'sweep',
    'constraint': 'constraint',
    'parameter': 'parameter',
    'sketch': 'sketch',
    'feature': 'feature',
    'body': 'body',
    'face': 'face',
    'edge': 'edge',
    'vertex': 'vertex',
    'validation': 'validation',
    'watertightness': 'watertightness',
    'manufacturing': 'manufacturing',
    'tolerance': 'tolerance',
    'assembly': 'assembly',
    'mate': 'mate',
    'degree of freedom': 'degree of freedom'
  },
  expert: {
    'boolean operation': 'boolean op',
    'extrusion': 'extrude',
    'revolution': 'revolve',
    'fillet': 'fillet',
    'chamfer': 'chamfer',
    ' loft': 'loft',
    'sweep': 'sweep',
    'constraint': 'constraint',
    'parameter': 'param',
    'sketch': 'sketch',
    'feature': 'feat',
    'body': 'body',
    'face': 'face',
    'edge': 'edge',
    'vertex': 'vertex',
    'validation': 'validation',
    'watertightness': 'watertightness',
    'manufacturing': 'mfg',
    'tolerance': 'tol',
    'assembly': 'assembly',
    'mate': 'mate',
    'degree of freedom': 'DOF'
  }
};

export const ExperienceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [experience, setExperienceState] = useState<ExperienceState>(DEFAULT_EXPERIENCE);

  // Load experience state from localStorage on mount
  useEffect(() => {
    const savedExperience = localStorage.getItem('zylforge-experience');
    const savedMode = localStorage.getItem('zylforge-experience-mode');
    
    if (savedExperience) {
      try {
        const parsed = JSON.parse(savedExperience);
        setExperienceState(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error('Failed to parse saved experience state:', e);
      }
    }
    
    if (savedMode && ['guided', 'professional', 'expert'].includes(savedMode as ExperienceLevel)) {
      setExperienceState(prev => ({ 
        ...prev, 
        mode: savedMode as ExperienceLevel,
        level: savedMode as ExperienceLevel
      }));
    }
  }, []);

  // Save experience state to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('zylforge-experience', JSON.stringify(experience));
  }, [experience]);

  // Experience level controls presentation complexity (terminology, guidance,
  // advanced options). It does NOT control authorization, capability, or role.
  const setExperienceLevel = (level: ExperienceLevel) => {
    setExperienceState(prev => ({
      ...prev,
      level,
      mode: level,
      preferences: {
        ...prev.preferences,
        terminology: level === 'guided' ? 'simple' : level === 'professional' ? 'standard' : 'technical',
        showAdvancedOptions: level === 'expert',
        showGuidance: level === 'guided',
      }
    }));
  };

  const setExperienceMode = (mode: ExperienceLevel) => {
    setExperienceState(prev => ({ ...prev, mode }));
  };

  const updatePreferences = (preferences: Partial<ExperienceState['preferences']>) => {
    setExperienceState(prev => ({
      ...prev,
      preferences: { ...prev.preferences, ...preferences }
    }));
  };

  // The first-interaction flow marks completion here; this is the single owner
  // of the "onboardingCompleted" flag (mirrored on the discovery record for
  // resume/diagnostics, never treated as authorization).
  const completeOnboarding = () => {
    setExperienceState(prev => ({ ...prev, onboardingCompleted: true }));
  };

  const resetOnboarding = () => {
    setExperienceState(prev => ({ ...prev, onboardingCompleted: false }));
  };

  const getTerminology = (term: string): string => {
    const terminologyLevel = experience.preferences.terminology === 'simple' ? 'guided' :
                           experience.preferences.terminology === 'standard' ? 'professional' : 'expert';
    return TERMINOLOGY_MAP[terminologyLevel][term.toLowerCase()] || term;
  };

  const shouldShowAdvancedOptions = (): boolean => {
    return experience.preferences.showAdvancedOptions || experience.mode === 'expert';
  };

  const shouldShowGuidance = (): boolean => {
    return experience.preferences.showGuidance && experience.mode === 'guided';
  };

  const shouldShowTooltips = (): boolean => {
    return experience.preferences.showTooltips && experience.mode !== 'expert';
  };

  const value: ExperienceContextType = {
    experience,
    setExperienceLevel,
    setExperienceMode,
    updatePreferences,
    completeOnboarding,
    resetOnboarding,
    getTerminology,
    shouldShowAdvancedOptions,
    shouldShowGuidance,
    shouldShowTooltips
  };

  return (
    <ExperienceContext.Provider value={value}>
      {children}
    </ExperienceContext.Provider>
  );
};

export const useExperience = (): ExperienceContextType => {
  const context = useContext(ExperienceContext);
  if (!context) {
    throw new Error('useExperience must be used within an ExperienceProvider');
  }
  return context;
};

// Hook for getting terminology in components
export const useTerminology = () => {
  const { getTerminology } = useExperience();
  return getTerminology;
};

// Hook for checking if advanced options should be shown
export const useAdvancedOptions = () => {
  const { shouldShowAdvancedOptions } = useExperience();
  return shouldShowAdvancedOptions;
};

// Hook for checking if guidance should be shown
export const useGuidance = () => {
  const { shouldShowGuidance } = useExperience();
  return shouldShowGuidance;
};

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { SketchDocument } from '../components/engineering/SketchCanvas';

interface SketchContextType {
  currentSketch: SketchDocument | null;
  setCurrentSketch: (sketch: SketchDocument | null) => void;
}

const SketchContext = createContext<SketchContextType | undefined>(undefined);

export const SketchProvider: React.FC<{ children: ReactNode; initialSketch?: SketchDocument | null }> = ({
  children,
  initialSketch = null,
}) => {
  // initialSketch lets a caller (a test, or an app-level project restore) seed
  // the context before any screen mounts, so a restored document is the one a
  // mount-time reader sees.
  const [currentSketch, setCurrentSketch] = useState<SketchDocument | null>(initialSketch);

  return (
    <SketchContext.Provider value={{ currentSketch, setCurrentSketch }}>
      {children}
    </SketchContext.Provider>
  );
};

export const useSketch = (): SketchContextType => {
  const context = useContext(SketchContext);
  if (!context) {
    throw new Error('useSketch must be used within a SketchProvider');
  }
  return context;
};

export const useOptionalSketch = (): SketchContextType | null => {
  const context = useContext(SketchContext);
  return context ?? null;
};
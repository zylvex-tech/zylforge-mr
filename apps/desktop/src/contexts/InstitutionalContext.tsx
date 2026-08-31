import React, { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { InstitutionalContext, OrganisationType } from "../domain/institutionalContext";

interface InstitutionalContextState {
  context: InstitutionalContext | null;
  organisationType: OrganisationType | null;
}

interface InstitutionalContextValue {
  institutional: InstitutionalContextState;
  setInstitutionalContext: (
    context: InstitutionalContext | null,
    organisationType?: OrganisationType | null,
  ) => void;
}

const STORAGE_KEY = "zylforge-institutional-context";
const DEFAULT_STATE: InstitutionalContextState = {
  context: null,
  organisationType: null,
};

const InstitutionalContext = createContext<InstitutionalContextValue | undefined>(undefined);

export const InstitutionalContextProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [institutional, setInstitutional] = useState<InstitutionalContextState>(DEFAULT_STATE);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    try {
      const parsed = JSON.parse(saved) as Partial<InstitutionalContextState>;
      setInstitutional((previous) => ({ ...previous, ...parsed }));
    } catch (error) {
      console.error("Failed to parse saved institutional context:", error);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(institutional));
  }, [institutional]);

  const setInstitutionalContext = (
    context: InstitutionalContext | null,
    organisationType: OrganisationType | null = null,
  ) => {
    setInstitutional({ context, organisationType });
  };

  return (
    <InstitutionalContext.Provider value={{ institutional, setInstitutionalContext }}>
      {children}
    </InstitutionalContext.Provider>
  );
};

export const useInstitutionalContext = (): InstitutionalContextValue => {
  const value = useContext(InstitutionalContext);
  if (!value) {
    throw new Error("useInstitutionalContext must be used within an InstitutionalContextProvider");
  }
  return value;
};

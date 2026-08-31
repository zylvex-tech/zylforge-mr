import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { IntentId } from "../domain/firstInteraction";

// ZylForge IntentContext — the single owner of the user's first-interaction
// INTENT. Intent is a "why are you here?" descriptor; it is not authorization,
// not a role, not a capability, and not a theme. It persists independently under
// its own storage key and is read back by the orchestration flow.

const INTENT_STORAGE_KEY = "zylforge-intent";

interface IntentContextValue {
  intent: IntentId | null;
  setIntent: (intent: IntentId | null) => void;
  clearIntent: () => void;
}

const IntentContext = createContext<IntentContextValue | undefined>(undefined);

function isIntentId(value: unknown): value is IntentId {
  if (typeof value !== "string") return false;
  return (
    value === "learn" ||
    value === "design" ||
    value === "engineer" ||
    value === "analyse" ||
    value === "manufacture" ||
    value === "research" ||
    value === "teach" ||
    value === "manage" ||
    value === "explore" ||
    value === "other"
  );
}

function readIntent(): IntentId | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(INTENT_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return isIntentId(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function IntentProvider({ children }: { children: ReactNode }) {
  const [intent, setIntentState] = useState<IntentId | null>(readIntent);

  useEffect(() => {
    if (intent === null) {
      window.localStorage.removeItem(INTENT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(INTENT_STORAGE_KEY, JSON.stringify(intent));
    }
  }, [intent]);

  const setIntent = (value: IntentId | null) => setIntentState(value);
  const clearIntent = () => setIntentState(null);

  return (
    <IntentContext.Provider value={{ intent, setIntent, clearIntent }}>
      {children}
    </IntentContext.Provider>
  );
}

export function useIntent(): IntentContextValue {
  const value = useContext(IntentContext);
  if (!value) {
    throw new Error("useIntent must be used within an IntentProvider");
  }
  return value;
}
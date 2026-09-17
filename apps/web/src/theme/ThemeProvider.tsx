import { createContext, useContext, useEffect, useState, useMemo, type ReactNode } from 'react'
import {
  DEFAULT_THEME_ID,
  isThemeId,
  THEME_REGISTRY,
  THEME_STORAGE_KEY,
  type ThemeId,
  type ThemeMetadata,
} from './themeRegistry'

interface ThemeContextValue {
  theme: ThemeId
  metadata: ThemeMetadata
  setTheme: (id: ThemeId) => void
  cycleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function getInitialTheme(): ThemeId {
  if (typeof window === 'undefined') return DEFAULT_THEME_ID

  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (stored) {
      // Handle legacy theme ID migration if present
      if (stored === 'core') return 'forge'
      if (stored === 'light') return 'precision'
      if (stored === 'arctic') return 'blueprint'
      if (isThemeId(stored)) return stored
    }
  } catch {
    // LocalStorage inaccessible (e.g. private browsing)
  }

  // System preference fallback
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
    return 'precision'
  }

  return DEFAULT_THEME_ID
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(getInitialTheme)

  const setTheme = (newTheme: ThemeId) => {
    setThemeState(newTheme)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, newTheme)
    } catch {
      // Ignore write errors
    }
  }

  const cycleTheme = () => {
    const keys = Object.keys(THEME_REGISTRY) as ThemeId[]
    const nextIndex = (keys.indexOf(theme) + 1) % keys.length
    setTheme(keys[nextIndex])
  }

  // Sync with document element and metadata
  useEffect(() => {
    if (typeof document === 'undefined') return

    const root = document.documentElement
    root.dataset.theme = theme
    root.style.colorScheme = THEME_REGISTRY[theme].colorScheme

    // Update meta theme-color for mobile address bar
    const metaThemeColor = document.querySelector('meta[name="theme-color"]')
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', THEME_REGISTRY[theme].previewColors[0])
    }
  }, [theme])

  const value = useMemo(
    () => ({
      theme,
      metadata: THEME_REGISTRY[theme],
      setTheme,
      cycleTheme,
    }),
    [theme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return ctx
}

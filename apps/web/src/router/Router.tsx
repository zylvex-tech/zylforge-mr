import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ROUTES, type RouteDefinition } from './routes'

interface RouterContextValue {
  currentPath: string
  navigate: (path: string) => void
  route: RouteDefinition
}

const RouterContext = createContext<RouterContextValue | null>(null)

export function normalizePath(rawPath: string): string {
  // Strip hash and query parameters for route matching
  const base = rawPath.split('?')[0].split('#')[0]
  if (base === '' || base === '/') return '/'
  return base.endsWith('/') ? base : `${base}/`
}

function findRoute(pathname: string): RouteDefinition {
  const norm = normalizePath(pathname)
  for (const r of Object.values(ROUTES)) {
    if (r.path === norm) return r
  }
  return ROUTES.notFound
}

export function RouterProvider({
  children,
  initialPath,
}: {
  children: ReactNode
  initialPath?: string
}) {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (initialPath) return normalizePath(initialPath)
    if (typeof window !== 'undefined') return normalizePath(window.location.pathname)
    return '/'
  })

  const navigate = (path: string) => {
    const target = normalizePath(path)
    if (typeof window !== 'undefined' && target !== currentPath) {
      window.history.pushState({}, '', target)
      setCurrentPath(target)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handlePopState = () => {
      setCurrentPath(normalizePath(window.location.pathname))
      window.scrollTo({ top: 0, behavior: 'instant' })
    }

    const handleClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement).closest('a')
      if (
        anchor &&
        anchor.href &&
        anchor.host === window.location.host &&
        !anchor.hasAttribute('download') &&
        !anchor.target &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.shiftKey &&
        !e.defaultPrevented
      ) {
        const href = anchor.getAttribute('href')
        if (href && href.startsWith('/') && !href.startsWith('//')) {
          e.preventDefault()
          navigate(href)
        }
      }
    }

    window.addEventListener('popstate', handlePopState)
    document.addEventListener('click', handleClick)

    return () => {
      window.removeEventListener('popstate', handlePopState)
      document.removeEventListener('click', handleClick)
    }
  }, [currentPath])

  const route = findRoute(currentPath)

  return (
    <RouterContext.Provider value={{ currentPath, navigate, route }}>
      {children}
    </RouterContext.Provider>
  )
}

export function useRoute(): RouterContextValue {
  const ctx = useContext(RouterContext)
  if (!ctx) {
    throw new Error('useRoute must be used within a RouterProvider')
  }
  return ctx
}

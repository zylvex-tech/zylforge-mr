import { useEffect } from 'react'

export interface SEOHeadProps {
  title: string
  description: string
  canonicalPath?: string
  ogType?: 'website' | 'article' | 'product'
  schemaType?: 'Organization' | 'SoftwareApplication' | 'Product'
}

export function SEOHead({
  title,
  description,
  canonicalPath = '/',
  ogType = 'website',
  schemaType = 'SoftwareApplication',
}: SEOHeadProps) {
  const domain = 'https://www.zylforge.com'
  const fullCanonical = `${domain}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`

  useEffect(() => {
    if (typeof document === 'undefined') return

    // Update title
    document.title = title

    // Helper to set or create meta
    const setMeta = (name: string, content: string, isProperty = false) => {
      const selector = isProperty ? `meta[property="${name}"]` : `meta[name="${name}"]`
      let el = document.querySelector(selector)
      if (!el) {
        el = document.createElement('meta')
        if (isProperty) el.setAttribute('property', name)
        else el.setAttribute('name', name)
        document.head.appendChild(el)
      }
      el.setAttribute('content', content)
    }

    setMeta('description', description)
    setMeta('og:title', title, true)
    setMeta('og:description', description, true)
    setMeta('og:url', fullCanonical, true)
    setMeta('og:type', ogType, true)
    setMeta('twitter:title', title)
    setMeta('twitter:description', description)

    // Canonical link
    let linkCanonical = document.querySelector('link[rel="canonical"]')
    if (!linkCanonical) {
      linkCanonical = document.createElement('link')
      linkCanonical.setAttribute('rel', 'canonical')
      document.head.appendChild(linkCanonical)
    }
    linkCanonical.setAttribute('href', fullCanonical)

    // Schema.org JSON-LD
    let scriptSchema = document.querySelector('#zf-schema-jsonld') as HTMLScriptElement | null
    if (!scriptSchema) {
      scriptSchema = document.createElement('script')
      scriptSchema.id = 'zf-schema-jsonld'
      scriptSchema.type = 'application/ld+json'
      document.head.appendChild(scriptSchema)
    }

    const structuredData = {
      '@context': 'https://schema.org',
      '@type': schemaType,
      name: 'ZylForge',
      alternateName: 'ZylForge Engineering OS',
      url: fullCanonical,
      description,
      creator: {
        '@type': 'Organization',
        name: 'Zylvex Technologies Limited',
        url: 'https://zylvex.tech',
      },
      operatingSystem: 'Windows, macOS, Linux, Android, iOS',
      applicationCategory: 'EngineeringSoftware',
    }

    scriptSchema.textContent = JSON.stringify(structuredData)
  }, [title, description, fullCanonical, ogType, schemaType])

  return null
}

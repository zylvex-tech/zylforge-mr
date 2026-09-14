# ZylForge Website Technical Implementation Guide

**Date:** 2026-09-14  
**Status:** Technical implementation specification  
**Authority:** Architecture and deployment guide

---

## 1. Technical Architecture

### **Current State**
- **Public Site**: Separate `.html` documents with `style.css` and `app.js`
- **Local Site**: React SPA in `apps/web/src/App.tsx`
- **Hosting**: cPanel at `102.203.116.3`
- **DNS**: Apex + www both return 200 (no canonical)

### **Target State**
- **Static Multi-Page Site** served by cPanel
- **React Components** from `apps/web` reused
- **Proper Routing** with static HTML generation
- **SEO Canonical** with HTTPS www preferred

---

## 2. Build Pipeline

### **Phase 1: Static Site Generation**

```bash
# Current build (SPA only)
cd apps/web
npm run build
# Output: dist/ (SPA bundle)

# Target build (MPA with static HTML)
# Need to implement static generation
```

### **Implementation Options**

**Option A: Vite SSR Plugin**
- Install `vite-plugin-ssr` or `@vitejs/plugin-legacy`
- Generate static HTML for each route
- Keep React components for interactivity

**Option B: Custom Build Script**
- Create `build-static.js` that renders React to HTML
- Generate individual HTML files for each route
- Inject CSS/JS bundles

**Option C: Separate Static Generator**
- Use Astro, 11ty, or Hugo for static pages
- Embed React components where needed
- Hybrid approach

**Recommended: Option B** - Minimal dependencies, full control

---

## 3. File Structure

```
apps/web/
├── src/
│   ├── components/          # React components
│   ├── pages/               # Page components (new)
│   │   ├── Home.tsx
│   │   ├── Product.tsx
│   │   ├── Solutions.tsx
│   │   └── ...
│   ├── content/             # Content data (new)
│   │   ├── capabilities.ts
│   │   ├── evidence.ts
│   │   └── ...
│   └── styles/
│       └── tokens.css       # Design tokens
├── public/                  # Static assets
├── scripts/
│   └── build-static.js      # Static generator
└── dist/                    # Output (deployed to cPanel)
    ├── index.html
    ├── product/
    │   ├── index.html
    │   ├── capabilities/
    │   └── ...
    ├── solutions/
    ├── learn/
    ├── developers/
    ├── company/
    ├── assets/
    │   ├── css/
    │   ├── js/
    │   └── images/
    └── ...
```

---

## 4. Routing Strategy

### **Static Routes**
Each major section gets its own HTML file:

```
/ → index.html
/product/ → product/index.html
/product/capabilities/ → product/capabilities/index.html
/solutions/engineers/ → solutions/engineers/index.html
/solutions/universities/ → solutions/universities/index.html
/learn/ → learn/index.html
/learn/academy/ → learn/academy/index.html
/developers/ → developers/index.html
/company/ → company/index.html
/contact/ → contact/index.html
```

### **Dynamic Routes**
- `/blog/[slug]` - Generated from markdown/JSON
- `/docs/[section]` - Generated from documentation
- `/resources/workflows/[name]` - Generated from examples

### **Redirects**
```apache
# .htaccess for cPanel
Redirect 301 /about.html /company/
Redirect 301 /pricing.html /pricing/
Redirect 301 /features.html /product/capabilities/
# ... etc
```

---

## 5. Component Architecture

### **Layout Components**
```tsx
// src/components/Layout.tsx
export default function Layout({ children }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  )
}
```

### **Page Components**
```tsx
// src/pages/Home.tsx
export default function Home() {
  return (
    <Layout>
      <Hero />
      <TrustStrip />
      <WorkflowDemo />
      <AudienceRoutes />
      <Capabilities />
      <LearningEntry />
      <TrustSection />
      <CallToAction />
    </Layout>
  )
}
```

### **Content Components**
```tsx
// src/components/CapabilityCard.tsx
export default function CapabilityCard({ capability }) {
  return (
    <article className="capability-card">
      <StatusBadge status={capability.status} />
      <h3>{capability.name}</h3>
      <p>{capability.description}</p>
      <EvidenceList evidence={capability.evidence} />
      <LimitationsList limitations={capability.limitations} />
    </article>
  )
}
```

---

## 6. Content Data Structure

### **Capabilities Data**
```typescript
// src/content/capabilities.ts
export interface Capability {
  id: string
  name: string
  status: 'live' | 'partial' | 'planned' | 'blocked'
  verified: string        // Date string
  build: string          // Build/commit hash
  testCount: number      // Number of tests
  description: string
  evidence: string[]     // Evidence points
  limitations: string[]  // What's NOT working
  relatedGuides: string[]
}

export const capabilities: Capability[] = [
  {
    id: 'geometry',
    name: 'Parametric Modelling',
    status: 'live',
    verified: '2026-09-06',
    build: '9B53FF4A',
    testCount: 454,
    description: 'OCCT 8.0.0 kernel with 26 parametric operations',
    evidence: [
      '454 kernel tests passing',
      'HMAC-SHA256 approval gates',
      'Ed25519 release certificates'
    ],
    limitations: [
      'Assembly model is flat body registry only',
      'Sketch system uses inline parameters'
    ],
    relatedGuides: ['/docs/modelling', '/tutorials/first-part']
  },
  // ... more capabilities
]
```

### **Evidence Data**
```typescript
// src/content/evidence.ts
export interface Evidence {
  id: string
  capability: string
  type: 'test' | 'runtime' | 'file'
  content: string
  verified: string
  build: string
}

export const evidence: Evidence[] = [
  {
    id: 'geometry-tests',
    capability: 'geometry',
    type: 'test',
    content: '454 kernel tests passing',
    verified: '2026-09-06',
    build: '9B53FF4A'
  },
  // ... more evidence
]
```

---

## 7. Build Script Implementation

### **build-static.js**
```javascript
import { renderToString } from 'react-dom/server'
import { capabilities, evidence } from './src/content'
import Home from './src/pages/Home'
import Product from './src/pages/Product'
// ... more pages

const pages = [
  { path: '/', component: Home },
  { path: '/product/', component: Product },
  { path: '/product/capabilities/', component: Capabilities },
  // ... more pages
]

async function buildStatic() {
  for (const page of pages) {
    const html = renderToString(page.component())
    const fullHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${page.title} | ZylForge</title>
  <link rel="stylesheet" href="/assets/css/main.css">
</head>
<body>
  <div id="root">${html}</div>
  <script type="module" src="/assets/js/main.js"></script>
</body>
</html>
    `
    
    const dir = `dist${page.path}`
    await fs.mkdir(dir, { recursive: true })
    await fs.writeFile(`${dir}index.html`, fullHtml)
  }
}
```

---

## 8. SEO Implementation

### **Canonical URLs**
```html
<!-- In each HTML file -->
<link rel="canonical" href="https://www.zylforge.com/product/" />
<meta property="og:url" content="https://www.zylforge.com/product/" />
```

### **Sitemap Generation**
```javascript
// scripts/generate-sitemap.js
const pages = [
  { path: '/', changefreq: 'daily', priority: 1.0 },
  { path: '/product/', changefreq: 'weekly', priority: 0.9 },
  // ... more pages
]

function generateSitemap() {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  
  for (const page of pages) {
    xml += `  <url>
    <loc>https://www.zylforge.com${page.path}</loc>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>\n`
  }
  
  xml += '</urlset>'
  return xml
}
```

### **Redirects (.htaccess)**
```apache
# Force HTTPS www
RewriteEngine On
RewriteCond %{HTTPS} off [OR]
RewriteCond %{HTTP_HOST} !^www\.zylforge\.com$ [NC]
RewriteRule ^(.*)$ https://www.zylforge.com/$1 [L,R=301]

# Old page redirects
Redirect 301 /about.html /company/
Redirect 301 /pricing.html /pricing/
Redirect 301 /features.html /product/capabilities/
# ... more redirects
```

---

## 9. Performance Optimization

### **Critical CSS**
```html
<!-- Inline critical CSS -->
<style>
  /* Critical above-the-fold styles */
  :root {
    --z-bg: #09090B;
    --z-surface: #18181B;
    --z-teal: #00D4C8;
  }
  
  body {
    background: var(--z-bg);
    color: #FAFAFA;
    font-family: 'Inter', system-ui;
  }
</style>
```

### **Asset Optimization**
```javascript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          icons: ['lucide-react'],
        }
      }
    },
    cssCodeSplit: true,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true
      }
    }
  }
})
```

### **Image Optimization**
```html
<!-- Responsive images -->
<picture>
  <source srcset="/assets/images/hero.webp" type="image/webp">
  <source srcset="/assets/images/hero.jpg" type="image/jpeg">
  <img src="/assets/images/hero.jpg" alt="ZylForge Engineering Workbench" 
       loading="lazy" width="1200" height="600">
</picture>
```

---

## 10. Deployment Checklist

### **Pre-Deployment**
- [ ] All pages generated with correct HTML
- [ ] CSS/JS bundles optimized
- [ ] Images compressed and responsive
- [ ] Redirects configured in `.htaccess`
- [ ] Sitemap generated
- [ ] Robots.txt configured
- [ ] SSL certificate valid (HTTPS www)
- [ ] Canonical URLs set correctly

### **cPanel Configuration**
- [ ] Document root set to `dist/`
- [ ] PHP handler configured for contact form
- [ ] Mail handler configured
- [ ] Backup schedule verified
- [ ] Error pages configured (404, 500)

### **Post-Deployment**
- [ ] All pages load correctly
- [ ] Redirects work (old → new)
- [ ] Contact form submits successfully
- [ ] SEO canonical URLs correct
- [ ] Performance metrics acceptable
- [ ] Accessibility audit passed
- [ ] Mobile layout verified
- [ ] Cross-browser testing complete

---

## 11. Monitoring & Maintenance

### **Performance Monitoring**
- Lighthouse CI integration
- Core Web Vitals tracking
- Uptime monitoring
- Error tracking (Sentry or similar)

### **Content Updates**
- Weekly capability status updates
- Monthly evidence verification
- Quarterly full audit
- Real-time bug fixes

### **Backup Strategy**
- Daily automated backups
- Version control for all content
- Rollback procedure documented
- Recovery time objective: 4 hours

---

## 12. Future Enhancements

### **Phase 2 (After Launch)**
- Blog with markdown support
- Documentation with search
- Interactive API explorer
- Community forum integration

### **Phase 3 (Future)**
- User accounts (when backend ready)
- Project sharing (when collaboration ready)
- Live demos (when browser CAD ready)
- Real-time support chat (when support service ready)

---

*This technical guide ensures the ZylForge website is built correctly from the start, with proper architecture, performance, and maintainability. Every technical decision aligns with the "Repository is Truth" doctrine.*

# ZylForge Website Overhaul Plan — www.zylforge.com

---

## Problem Statement

The current www.zylforge.com is a generic marketing site that describes a product that does not match the actual codebase. Feature pages describe capabilities at a surface level ("Collaborate in real-time," "Generate professional G-code") without showing what ZylForge actually does, how it works, or why it is different from Fusion 360, SolidWorks, or FreeCAD.

The site needs to be rebuilt from scratch based on what ZylForge **actually is today**.

---

## Current Site Audit (www.zylforge.com)

| Page | Problem |
|------|---------|
| Home | Generic hero, no demo, no screenshots, no proof the product exists |
| CAD | Says "precision modelling" but doesn't mention OCCT 8.0.0, the actual 26 operations, or STEP export |
| AI | Says "AI-powered assistant" but doesn't mention the 27 AI tool calls, auto-mode system, or approval workflow |
| CAM | Says "professional G-code" but doesn't mention the 7 strategies, 10 tool types, or actual G-code output |
| Docs | Links to learning center but doesn't mention the 9 modules, 104 help files, or certification system |
| Pricing | Lists pricing tiers but doesn't explain what each tier actually includes at a technical level |

---

## New Site Architecture

### Pages

1. **Home** — Hero + live demo + feature grid + proof points
2. **Features** — Single page with deep technical detail for each feature category
3. **Academy** — Education system showcase with module previews
4. **Developers** — API docs, MCP tools, daemon endpoints, plugin system
5. **Enterprise** — Institutional governance, RBAC, audit chain, deployment options
6. **Pricing** — Honest tier breakdown with what you actually get
7. **About** — Company story, team, mission, contact
8. **Blog** — Technical posts about CAD, CAM, FEA, AI, engineering education

### Tech Stack

| Component | Recommendation | Why |
|-----------|---------------|-----|
| **Framework** | Next.js 15 (App Router) | SEO, SSR, image optimization, API routes |
| **Hosting** | Cloudflare Pages | Free, global CDN, Git-based deployment |
| **CMS** | MDX (local) or Sanity (hosted) | Blog posts and changelog in MDX, product pages in code |
| **Analytics** | Cloudflare Web Analytics | Privacy-first, no cookies, free |
| **Forms** | Cloudflare Workers + Resend | Contact forms, newsletter signup |
| **Domain** | zylforge.com (already registered) | Keep existing domain, migrate DNS to Cloudflare |
| **SSL** | Cloudflare (automatic) | Free, auto-renewing |

---

## Page-by-Page Content Plan

### 1. Home Page

**Hero Section:**
- Headline: "The engineering operating system. Local-first. AI-native. Open kernel."
- Subheadline: "CAD modelling, FEA simulation, CAM toolpaths, and AI assistance — all running on your machine with real OCCT geometry."
- Primary CTA: "Download for Windows/macOS/Linux"
- Secondary CTA: "Try the interactive demo"

**Proof Bar:**
- "543 kernel tests passing"
- "26 geometry operations"
- "68 material database"
- "27 AI tool calls"
- "Ed25519 release certificates"

**Feature Grid (6 cards):**
1. **Geometry Engine** — "Real OCCT 8.0.0 kernel. Box, cylinder, sphere, cone, torus, extrude, boolean, fillet, chamfer, loft, sweep, revolve, shell, hole, draft angle, patterns, mirror, and more."
2. **FEA Simulation** — "Sparse conjugate gradient solver. Box, cylinder, and prism meshing. von Mises stress, displacement, strain results. Boundary conditions: fixed, force, pressure."
3. **CAM Toolpaths** — "Contour, pocket, drill, facing, adaptive, and profile strategies. G-code with G0/G1/G2/G3 arcs. 7 materials × 2 tool materials. Feed rate optimization."
4. **AI Assistant** — "Chat with ZylForge in natural language. 27 AI tool calls for geometry, FEA, CAM, and export. Manual, Assisted, and Autonomous modes. Every action requires your approval."
5. **Release Certification** — "Ed25519-signed release certificates. Every measurement, every decision, every export is cryptographically bound. Audit trail for manufacturing compliance."
6. **Education Academy** — "9 learning modules covering CAD, CAM, FEA, materials, and engineering fundamentals. 104 help articles. In-app tutorial system with progress tracking."

**Social Proof Section:**
- Screenshot gallery of actual ZylForge interface (not mockups)
- Link to GitHub repository for code transparency
- "Built on open standards: OCCT, STEP AP214, Three.js, Rust, TypeScript"

### 2. Features Page

One section per feature category with:
- Technical description (what it actually does, not marketing speak)
- Code-level proof (test counts, operation names, API surface)
- Screenshot of the actual UI
- Status indicator: ✅ Production Ready | 🟡 Functional | 🟠 Partial | 🔴 Stubbed

**Sections:**
1. Geometry Engine (26 ops, 543 tests, OCCT 8.0.0)
2. FEA Simulation (sparse CG solver, 3 meshers, stress/displacement/strain)
3. CAM Manufacturing (7 strategies, G-code, feeds & speeds)
4. AI Assistant (27 tools, 3 autonomy levels, approval workflow)
5. Materials Database (68 materials, 7 properties each, 8 families)
6. Release Certificates (Ed25519, HMAC, SHA-256 fingerprinting)
7. Assembly System (mate constraints, Gauss-Seidel solver)
8. Sketch System (11 constraint types, Newton-Raphson solver)
9. Education Academy (9 modules, 104 docs, progress tracking)
10. Collaboration (WebRTC, CRDT sync, change broadcast)
11. Institutional Governance (RBAC, audit chain, policy engine)
12. Export & Interop (STEP AP214, STL, G-code, CSV measurement)

### 3. Academy Page

- Overview of the 9 learning modules
- Each module card shows: title, duration, difficulty, topics covered
- "Start Learning" CTA that opens the in-app academy
- Screenshots of the in-app learning interface
- Student testimonials (placeholder until real ones exist)
- University licensing section with link to Enterprise page

### 4. Developers Page

- API reference for the daemon (`GET /v1/health`, `POST /v1/fea/*`, `POST /v1/cam/*`, etc.)
- MCP tools listing (31 tools with descriptions)
- AI tool call schema reference (27 tools with parameter types)
- IPC command reference (70+ commands)
- TypeScript domain module reference
- Rust crate documentation link
- "Build on ZylForge" CTA for plugin developers

### 5. Enterprise Page

- Institutional governance features: RBAC, audit chain, policy engine
- Deployment options: local, on-premise, air-gapped
- Security features: HMAC-SHA256 approval tokens, Ed25519 signatures, PBKDF2 auth
- Compliance: ISO 3834 (partial), audit trail, release certification
- University features: grading, assignment management, LMS integration
- Contact form for enterprise inquiries

### 6. Pricing Page

| Tier | Price | What You Get |
|------|-------|-------------|
| **Community** | Free | Desktop app, 26 geometry ops, basic FEA/CAM, 9 learning modules, community support |
| **Professional** | $29/mo | Cloud sync, collaboration, advanced FEA (nonlinear), 4th-axis CAM, priority support |
| **Enterprise** | $99/mo | RBAC, audit chain, SSO, custom deployment, dedicated support |
| **Academy** | $499/yr per institution | Unlimited seats, grading, LMS integration, institutional governance |

### 7. About Page

- Company story: founded by Zylvex Tech, based in Nigeria
- Mission: democratize engineering software for Africa and the developing world
- Team (placeholder)
- Contact information
- Links to GitHub, LinkedIn, Twitter

### 8. Blog (Phase 2)

- Technical posts about CAD kernel development
- FEA solver implementation details
- CAM algorithm explanations
- AI integration architecture
- Engineering education methodology
- Release notes and changelog

---

## Migration Plan

### Phase 1: Foundation (Week 1–2)
1. Set up Next.js 15 project in `apps/website/`
2. Configure Cloudflare Pages deployment
3. Migrate DNS from LiteSpeed to Cloudflare
4. Build Home page with real screenshots
5. Build Features page with technical detail

### Phase 2: Content (Week 3–4)
1. Build Academy page with module previews
2. Build Developers page with API reference
3. Build Enterprise page
4. Build Pricing page with honest tier breakdown
5. Build About page

### Phase 3: Polish (Week 5–6)
1. Capture actual ZylForge screenshots for every feature
2. Write technical blog posts
3. Add contact form (Cloudflare Workers + Resend)
4. Set up Cloudflare Web Analytics
5. SEO optimization (meta tags, sitemap, robots.txt)
6. Performance optimization (Lighthouse 95+ target)

### Phase 4: Launch (Week 7)
1. Final review of all content
2. DNS cutover to Cloudflare Pages
3. SSL verification
4. Monitor analytics and fix issues
5. Announce on social media

---

## Content Guidelines

### Tone
- **Technical but accessible** — explain what things do, not just what they're called
- **Honest** — if something is partial or stubbed, say so with a roadmap for completion
- **Proof-driven** — every claim should be backed by a test count, a screenshot, or a code reference
- **No buzzwords** — "AI-powered" means nothing; "27 AI tool calls that can create geometry, run FEA, generate CAM, and export STEP files with HMAC-signed approval tokens" means everything

### What to AVOID
- ❌ "Cutting-edge" or "state-of-the-art" (every competitor says this)
- ❌ "Collaborate in real-time" without explaining how (WebRTC data channels + CRDT merge)
- ❌ "AI-powered" without explaining the 27 tool calls and approval workflow
- ❌ "Professional G-code" without showing actual G-code output
- ❌ Generic stock photos of engineers (use actual ZylForge screenshots)
- ❌ Pricing that doesn't explain what each tier actually includes

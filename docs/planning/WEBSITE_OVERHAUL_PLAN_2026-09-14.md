# ZylForge Website Overhaul Plan

**Date:** 2026-09-14
**Status:** Strategic Implementation Plan
**Authority:** Website architecture and deployment guide

---

## Executive Summary

Rebuild the ZylForge public website around **real engineering work, visible evidence, and clear routes for professionals and education**. Replace the current single-page architecture with substantive, multi-page experiences that honestly represent the product's capabilities while maintaining the established brand identity.

**Core Principle:** Every claim must be backed by evidence. Every capability must show its actual state (LIVE/PARTIAL/PLANNED). The website is the first engineering verification.

---

## 1. Current State Assessment

### **Critical Issues (Must Fix)**
1. **Public site differs from local React site** - Deploying local `dist` would lose existing pages and PHP contact service
2. **Sign In is a non-functional no-op** - No authentication backend exists
3. **Navigation overcrowded** - 11 links + 2 account buttons cause mobile overflow
4. **Fake engineering evidence** - Sandbox hardcodes safety factors (6.11), fake certificates, canned AI responses
5. **SEO inconsistencies** - Mixed HTTP/HTTPS, apex vs www both return 200
6. **Contact form unverified** - PHP integration untested, abuse controls unknown

### **Positive Foundations**
- Brand system established and documented (`BRAND.md`)
- Local React site builds successfully (`npm run build` passes)
- Mobile layout basics functional (menu expands)
- Design tokens defined in `tokens.css`
- Real product capabilities exist but aren't shown on website

---

## 2. Design Direction: "The Engineering Workbench, Explained"

### **Visual Philosophy**
- **Graphite surfaces** (#09090B, #18181B) with **teal accents** (#00D4C8)
- **Precise typography** - Inter for headings/body, JetBrains Mono for measurements
- **Large real product captures** - Authentic screenshots with actual data
- **Purposeful diagrams** - Engineering workflows, not decorative graphics
- **Motion with meaning** - Small transitions, respect reduced motion

### **Layout Principles**
- 1200px content maximum
- 12-column desktop grid
- Hero: 5 cols copy + 7 cols genuine product imagery
- Workflow panels instead of generic feature cards
- Reading pages: 65-75 character measure

---

## 3. Information Architecture

### **Primary Navigation**
**Product · Solutions · Learn · Developers · Company** + **Get ZylForge**

*Pricing under Product once actual offers confirmed. No Sign In until authentication flow verified.*

### **Page Structure**

#### **Home Page**
1. **Hero**: "Bring engineering intent into focus."
   - Real application capture of named sample part
   - Build caption with release version
   - Primary CTA: "Request Access" (until distributable)
   - Secondary CTA: "Explore the Workflow"

2. **Release availability**: Local operation, supported platforms
3. **Workflow demonstration**: One sample part through verified pipeline
4. **Audience routes**: Engineers/workshops | Universities/students
5. **Capability links**: With explicit limitations
6. **Learning/documentation entry points**
7. **Trust section**: Data boundaries, release evidence
8. **Action section**: Access/download/institution inquiry
9. **Footer**: Structured, legal links

#### **Product Section**
- **Overview**: Desktop environment, local/cloud boundaries, workflow map
- **Capability pages**: 
  - Modelling (OCCT kernel, 26 operations)
  - Analysis (FEA solver, linear elastic)
  - Manufacturing (CAM toolpath, G-code)
  - AI Assistance (27 tools, HMAC approval)
  - Documentation (Drawings, BOM, release certificates)

#### **Solutions Section**
- **Engineers & Workshops**: Part workflow, hardware requirements, file exchange
- **Universities**: Student/instructor journeys, deployment modes, training

#### **Learn Section**
- **Academy Overview**: Learning paths, sample lessons
- **Android Tutorial App**: Separate from desktop engineering tool
- **Documentation**: Installation, tutorials, capabilities/limits

#### **Developers Section**
- **Local Daemon/MCP**: Actual boundaries, setup, version compatibility
- **Integrations**: Verified connectors only
- **API Reference**: Real endpoints, not examples

#### **Company Section**
- **About**: Zylvex Technologies parent, mission
- **Contact**: Functional inquiry routes, response expectations
- **Support**: Searchable help, known issues
- **Legal**: Privacy, Terms (reviewed policies)

---

## 4. Migration Map for Existing Pages

### **26 Current Sitemap Pages → New Locations**

| Current Path | New Destination | Action |
|--------------|----------------|--------|
| `/index.html` | `/` | Rebuild as homepage |
| `/about.html` | `/company/` | Redirect + rebuild |
| `/pricing.html` | `/pricing/` | Pending owner confirmation |
| `/why-zylforge.html` | `/product/` | Redirect + rebuild |
| `/security.html` | `/trust/security/` | Redirect + rebuild |
| `/privacy-policy.html` | `/legal/privacy/` | Redirect + rebuild |
| `/terms-of-service.html` | `/legal/terms/` | Redirect + rebuild |
| `/features.html` | `/product/capabilities/` | Redirect + rebuild |
| `/features/fea-stress-engine.html` | `/product/analysis/` | Scope to actual solver |
| `/features/materials-library.html` | `/product/materials/` | Verified data/source |
| `/features/assembly-engine.html` | `/product/modelling/assemblies/` | Capability review first |
| `/features/nesting-optimizer.html` | `/product/manufacturing/` | Explicit scope/limits |
| `/features/gcode-postprocessor.html` | `/product/manufacturing/` | Postprocessor limits |
| `/features/merkle-release.html` | `/trust/release-evidence/` | Explain actual scheme |
| `/standards.html` | `/trust/engineering-scope/` | No implied certification |
| `/standards/iso-3834-wps.html` | Support article | Explicit limits |
| `/standards/api-6a-hydrotest.html` | Support article | Explicit limits |
| `/connectors.html` | `/developers/integrations/` | Verified status only |
| `/connectors/solidworks-inventor.html` | Compatibility article | Verified or limitation |
| `/connectors/api-docs.html` | `/docs/developers/` | Real documentation |
| `/gallery.html` | `/resources/workflows/` | Authentic examples |
| `/blog.html` | `/resources/articles/` | Real content |
| `/faq.html` | `/support/faq/` | Searchable help |
| `/academy.html` | `/academy/` | Learning paths |
| `/contact.html` | `/contact/` | Functional form |
| `/zylforge_web_app.html` | Retirement page | Point to real product |

**Critical:** Never redirect unsupported feature pages to unsupported new promises.

---

## 5. Visual & Interaction Specification

### **Color System (from BRAND.md)**
```css
--z-bg: #09090B          /* Page background */
--z-surface: #18181B      /* Card/surface */
--z-elevated: #27272A      /* Elevated surface */
--z-border: #3F3F46        /* Borders */
--z-text: #FAFAFA          /* Primary text */
--z-secondary: #A1A1AA     /* Secondary text */
--z-muted: #71717A         /* Muted text */
--z-teal: #00D4C8          /* Primary accent */
--z-teal-grad: #22D3EE     /* Gradient partner */
```

### **Typography**
- **Headings**: Space Grotesk (display), Inter (UI)
- **Body**: Inter 400-450, 1.5 line-height
- **Mono**: JetBrains Mono for measurements, hashes, G-code
- **Scale**: Display 56-72px desktop / 36-44px mobile, Body 16-18px

### **Interactive Elements**
- **Glass panels**: `backdrop-filter: blur(20px) saturate(180%)`
- **Accent glow**: `box-shadow: 0 0 30px rgba(0,212,200,0.15)`
- **Motion**: 150-400ms, `cubic-bezier(0.16, 1, 0.3, 1)`
- **Hover**: 1-2px lift, subtle teal glow

### **Mobile-First Design**
- Single column, logo + menu + primary action
- Menu closed by default, no hidden overflow
- Focus trapped in modal, Escape closes
- 320-430px + 200% zoom usable

### **Accessibility Target**
- WCAG 2.2 AA validation
- Semantic headings, visible focus
- Contrast testing, labelled forms
- Keyboard navigation, touch targets
- Announced errors

---

## 6. Content Strategy

### **Evidence-Based Claims Only**
Every capability must show:
- **Status**: LIVE / PARTIAL / SCAFFOLD / MOCK / PLANNED / BLOCKED
- **Evidence**: Test output, runtime verification, file:line references
- **Limitations**: What's NOT included or NOT working
- **Release Version**: When it was verified

### **Sample Workflow (Real)**
1. **Design**: Create box/cylinder (OCCT kernel)
2. **Evaluate**: Run FEA analysis (linear elastic solver)
3. **Prepare**: Generate CAM toolpath (2.5D milling)
4. **Document**: Create drawings, BOM, release certificate (Ed25519)

*Only show stages that are actually LIVE. Mark others as "Coming Soon" or "Planned".*

### **University Messaging (Nigeria Focus)**
- "Train engineers on the real thing — on your own campus, offline."
- "One licence. Every lab. No cloud, no data leaving Nigeria."
- "Built in Africa, for engineering education everywhere."

---

## 7. Architecture & Deployment

### **Technical Approach**
- **Static production output** - Served by current cPanel host
- **React components** from `apps/web` - Reuse design tokens
- **Multi-page architecture** - Each section gets own URL
- **Content ledger** - Typed data per capability with evidence

### **Build Pipeline**
1. `npm run build` in `apps/web`
2. Static HTML generation for each route
3. Asset optimization (images, fonts, CSS)
4. Deploy to cPanel hosting

### **Separation of Concerns**
- **Public site**: Marketing, documentation, education
- **Desktop app**: Engineering workbench (separate deployment)
- **Mobile app**: Android tutorial platform (separate)
- **API/MCP**: Internal services, NOT exposed to web

---

## 8. Implementation Phases

### **Phase 0: Inventory & Preparation**
- [ ] cPanel domain/root/zone inventory
- [ ] Verify actual document roots and redirects
- [ ] Identify PHP/mail handler ownership
- [ ] Confirm SSL/backup procedures

### **Phase 1: Content & Design System**
- [ ] Content ledger with evidence per capability
- [ ] Sitemap and redirect map
- [ ] Shared design system (tokens, components)
- [ ] Home/Product page templates

### **Phase 2: Core Pages**
- [ ] Home page with real workflow
- [ ] Product overview and capability pages
- [ ] Solutions (engineers/universities)
- [ ] Company/contact/support

### **Phase 3: Learning & Documentation**
- [ ] Academy overview and learning paths
- [ ] Documentation structure
- [ ] Developer integration pages

### **Phase 4: Trust & Verification**
- [ ] Security and trust pages
- [ ] Standards and compliance articles
- [ ] Release evidence documentation

### **Phase 5: Polish & Launch**
- [ ] Redirects from old pages
- [ ] SEO canonical/HTTPS setup
- [ ] Accessibility audit
- [ ] Performance optimization (LCP ≤2.5s, CLS ≤0.1, INP ≤200ms)
- [ ] Staging verification
- [ ] Production deployment with rollback plan

---

## 9. Success Metrics

### **Technical Performance**
- LCP ≤ 2.5s
- CLS ≤ 0.1
- INP ≤ 200ms
- No broken internal links
- No horizontal overflow at defined viewports

### **User Experience**
- Clear product understanding in 30 seconds
- Obvious next steps for each audience
- Evidence of real capabilities
- Trust through transparency

### **Business Goals**
- Engineers understand the value proposition
- Universities see deployment options
- Developers find integration paths
- Press/media can verify claims

---

## 10. Critical Constraints & Risks

### **Must Preserve**
- Mail-related DNS and service hostnames
- PHP contact form integration
- Existing SEO equity (redirects)
- Brand consistency with zylvex.tech

### **Must NOT Do**
- Claim capabilities not shipped
- Show fake engineering data
- Present SCAFFOLD/MOCK as LIVE
- Expose kernel secrets to web
- Replace cPanel vendor applications

### **Owner Decisions Required**
- Pricing and commercial terms
- Grant eligibility claims
- Download availability timeline
- Authentication backend selection
- Content approval for all claims

---

## 11. Next Steps

1. **Immediate**: Review this plan and provide feedback
2. **Week 1**: Complete Phase 0 (cPanel inventory)
3. **Week 2-3**: Phase 1 (content ledger, design system)
4. **Week 4-6**: Phase 2 (core pages)
5. **Week 7-8**: Phase 3-4 (learning, trust)
6. **Week 9-10**: Phase 5 (polish, launch)

**Timeline assumes owner availability for content review and cPanel access.**

---

*This plan follows the "Repository is Truth" doctrine. Every claim is backed by evidence from the codebase, documentation, or verified runtime behavior. The website will be the first engineering verification of ZylForge's public face.*

# ZylForge Education — Architecture Decision Records

> Canonical decisions to prevent future agents from reintroducing contradictions.
> Date: 2026-09-10

---

## ADR-001: Mobile Geometry Classification

**Status:** Accepted
**Date:** 2026-09-10

### Context

The mobile app has 23 modelling operations displayed in a Three.js WebView viewport. Previous documentation used inconsistent terminology ("kernel-backed", "authoritative preview", "real geometry") that could mislead users into thinking the mobile app performs authoritative engineering geometry computation.

### Decision

The canonical classification for mobile geometry operations is:

1. **THREE.JS GEOMETRY PREVIEW** — A real Three.js geometric construction produced locally on mobile. It may correspond conceptually to an operation supported by ZylForge OS. It is NOT authoritative engineering geometry. (6 operations: Extrude, Box, Cylinder, Sphere, Cone, Torus)

2. **EDUCATIONAL VISUALIZATION** — A conceptual/simplified visual demonstration. It must never be represented as engineering geometry. (17 operations: all others)

3. **KERNEL-VALIDATED RESULT** — RESERVED FOR FUTURE USE ONLY. This classification may only be used when a result has actually been computed/validated by the ZylForge engineering kernel. Not available on mobile.

### Consequences

- All UI, documentation, and code must use these exact terms
- Never use "kernel-backed", "authoritative preview", or "real engineering geometry" for mobile operations
- The OS kernel has OpenCASCADE/cadrum; the mobile app has NO geometry kernel

---

## ADR-002: Pricing is Illustrative Only

**Status:** Accepted
**Date:** 2026-09-10

### Context

Previous documentation contained specific prices ($9.99/mo, $49.99/yr/seat, Nigeria 40%, etc.) that could be mistaken for approved production prices.

### Decision

- All prices in documentation are ILLUSTRATIVE / PROPOSED ONLY
- No price is approved for production
- Future pricing must be server-controlled with support for: currency, region, store/channel, billing period, tax handling, promotions, institution contracts, effective dates, plan version
- Do NOT hard-code any price into product logic
- Do NOT infer purchasing region solely from Android device locale

### Consequences

- All architecture docs must mark prices as illustrative
- Entitlement architecture must support server-controlled pricing when implemented
- PPP adjustments are server-determined, not device-inferred

---

## ADR-003: Free Tier Must Be Genuinely Useful

**Status:** Accepted
**Date:** 2026-09-10

### Context

The free tier must provide real educational value, not be a crippled demo.

### Decision

The Free tier includes:
- Onboarding and orientation
- Selected introductory lessons across curriculum domains
- ONE complete foundational learning path overall (not per domain)
- All demonstrations and exercises within the free path
- Introductory Engineering Playground (3D viewport with all 23 operations)
- Selected reference/material content
- Quiz-based assessments (automatic grading)
- Local progress tracking
- Local evidence collection (HMAC-signed, not portable)
- Full offline capability for free content
- One sample practical project
- Light and dark themes

### Consequences

- Free tier is genuinely useful for self-learners
- Paywalls unlock depth, breadth, and proof — not core learning
- Institutions pay for control, not for content students can get free

---

## ADR-004: Mobile Does NOT Have a Geometry Kernel

**Status:** Accepted
**Date:** 2026-09-10

### Context

The mobile app uses Three.js in a WebView for 3D visualization. It does NOT have OpenCASCADE, cadrum, or any B-rep geometry engine.

### Decision

- Mobile has NO OpenCASCADE kernel
- Mobile has NO cadrum kernel
- Mobile has NO shared Rust geometry library
- Mobile has NO authoritative B-rep computation
- Mobile has NO current live kernel connection
- All mobile "geometry" is mesh-based Three.js output
- The OS kernel (desktop) has OpenCASCADE/cadrum for authoritative B-rep

### Consequences

- Never claim mobile performs authoritative geometry computation
- Never use "kernel-backed" for mobile operations
- Mobile-OS boundary is "shared concepts, not shared code"

---

## ADR-005: One ZylForge Identity (Future)

**Status:** Accepted (interfaces only, not implemented)
**Date:** 2026-09-10

### Context

The platform needs a unified identity model that works across mobile, desktop, and web.

### Decision

- ONE ZYLForge ID per person
- A person may have multiple simultaneous roles (Learner, Educator, Institution Admin, Professional, etc.)
- A person may have multiple memberships (University A, Training Centre B, Employer C)
- Institution SSO/OIDC/SAML must federate to the ZylForge identity, not replace it
- Core identity model: Identity, Person, Role, Organization, Membership, Institution, Cohort, Entitlement

### Consequences

- Do not create an Android-only identity silo
- Do not implement cloud authentication yet
- Define contracts/interfaces only where needed
- Mobile works fully without authentication (local-first)

---

## ADR-006: Curriculum Domain ≠ OS Capability

**Status:** Accepted
**Date:** 2026-09-10

### Context

The education taxonomy may include 20+ engineering domains (Mechanical, Civil, Electrical, etc.), but this does NOT mean ZylForge OS provides authoritative engineering software for every domain.

### Decision

- CURRICULUM DOMAIN describes what can be taught (educational taxonomy)
- CURRENT ZYLFORGE OS ENGINEERING CAPABILITY describes what the kernel can compute
- Do not label kernel support "FULL" merely because generic geometry exists
- The mobile app can teach any domain using educational visualizations and reference data
- Only domains with actual kernel support should claim "geometry preview" capability

### Consequences

- Domain support levels in documentation must be honest
- "Geometry preview" = Three.js mesh construction (mobile)
- "Educational visualization" = conceptual demo (mobile)
- "Kernel-validated" = actual B-rep computation (OS only, future)

---

## ADR-007: Content Requires Controlled Authoring

**Status:** Accepted
**Date:** 2026-09-10

### Context

The directive explicitly states: "Do NOT fill courses with generated filler. Curriculum content requires controlled authoring and review."

### Decision

- Content is NOT auto-generated
- Curriculum requires: subject matter expert authoring, peer review, pedagogical review, technical accuracy verification
- AI must not hallucinate engineering facts
- All engineering content requires human authoring and review
- Content is versioned and reviewed before publication

### Consequences

- Do not generate 27 shallow lessons
- Build the pipeline first, prove it with THREE production-quality lessons
- Quality over quantity

---

## ADR-008: No Payments Before Platform Contracts

**Status:** Accepted
**Date:** 2026-09-10

### Context

The directive states: "Do not implement payments or Institution backend before platform contracts are approved."

### Decision

- Do NOT implement: Google Play Billing, Stripe, USSD, bank transfer
- Do NOT implement: cloud sync, Pass, Earn, Market, certification marketplace
- Do NOT implement: institution backend, cloud authentication, subscriptions
- Preserve clean interfaces for future integration
- Architecture must be capable of adding payment/gating later

### Consequences

- All content currently accessible (no paywalls)
- Entitlement architecture is documented but not enforced
- Payment integration is future work requiring owner authorization

---

## ADR-009: Signing Identity is Development Only

**Status:** Accepted
**Date:** 2026-09-10

### Context

The current signing keystore is a development/test identity, not suitable for Play Store distribution.

### Decision

- Current signing identity is DEVELOPMENT/TEST only
- Never claim it is suitable for Play Store production signing
- Never print signing passwords in documentation or build output
- Keystore files are excluded from version control (*.keystore in .gitignore)
- Production Play App Signing migration requires owner authorization

### Consequences

- See `SIGNING_PROCEDURE.md` for production key migration procedure
- Build requires env vars: ZYLFORGE_KEYSTORE_PASSWORD, ZYLFORGE_KEY_PASSWORD
- No password fallback in build.gradle.kts

---

## ADR-010: Mobile ≠ Miniature OS

**Status:** Accepted
**Date:** 2026-09-10

### Context

ZylForge Mobile is NOT intended to become a miniature copy of ZylForge OS.

### Decision

- Primary purpose: LEARN → PRACTICE → PROJECT → ASSESS → PROVE → ADVANCE
- Mobile teaches; OS builds
- Mobile uses educational visualizations and Three.js geometry previews
- OS performs authoritative engineering geometry computation
- Shared concepts (operation names, classification system) but NOT shared code

### Consequences

- Tutorial steps clearly label what's mobile vs what's OS
- Mobile features are education-focused, not engineering-computation-focused
- Future convergence requires institution backend or cloud infrastructure

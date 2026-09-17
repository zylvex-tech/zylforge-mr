# ZylForge Website Implementation Baseline

**Audit Date:** 2026-09-17  
**Auditor:** Forensic Engineering Agent  
**Branch:** `feat/zylforge-web-v1`  
**Starting Commit:** `15c212a`  
**Status:** FORENSIC AUDIT RECORD — NOT A COMPLETION CLAIM

---

## 1. Executive Summary

This document establishes the pre-implementation baseline for the production-grade rebuild of **ZylForge.com**. 
ZylForge is an AI-native Engineering Operating System created by **Zylvex Technologies Limited** (RC 9864490, incorporated in Nigeria on 16 September 2026).

Prior to this work, a deep division existed between:
1. **The Live Site (`www.zylforge.com`):** A legacy multi-page static site served on cPanel (LiteSpeed) with 26 sitemap routes, referencing unevidenced claims (ISO 3834-2 / AS9100 certification, hardcoded sandbox FEA safety factors, non-functional auth modal, generic stock narratives).
2. **The Local Web Project (`apps/web`):** A single-page Vite + React 18 application with high-quality dark industrial styling, but lacking routing, lacking canonical multi-theme integration, lacking multi-page static HTML output, and containing placeholder metrics.
3. **The Engineering Core (`crates/kernel`, `apps/desktop`, `app`, `ios`):** A genuine OCCT 8.0.0 CAD/CAM B-rep kernel with 543+ passing tests, a Tauri desktop environment with 6 canonical themes, an Android tutorial application with 6 Compose palettes, and an in-development iOS architecture.

This baseline reconciles these layers into a verifiable, evidence-backed implementation plan.

---

## 2. Current Architecture & Dependencies

### 2.1 Technology Stack
- **Framework:** React 18.3.1
- **Bundler / Dev Server:** Vite 5.4.11 / 5.4.21
- **Language:** TypeScript 5.6.3 (`target: es2020`)
- **Styling:** CSS Modules + Semantic CSS Variables (`tokens.css`, `global.css`)
- **Fonts (Self-Hosted / Offline-Safe):** `@fontsource/inter` (^5.1.0), `@fontsource/jetbrains-mono` (^5.1.1)
- **Deployment Target:** Static files hosted on conventional cPanel Apache / LiteSpeed web server at `zylforge.com`.

### 2.2 Dependency Inventory (`apps/web/package.json`)
```json
{
  "dependencies": {
    "@fontsource/inter": "^5.1.0",
    "@fontsource/jetbrains-mono": "^5.1.1",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.3",
    "typescript": "^5.6.3",
    "vite": "^5.4.11"
  }
}
```

### 2.3 Build & Test Baseline
- **Typecheck Command:** `npm run typecheck` (`tsc -b`) — Verified passing.
- **Build Command:** `npm run build` (`tsc -b && vite build`) — Verified passing (build time ~13.4s, JS ~176 kB uncompressed / 56 kB gzip, CSS ~66 kB / 22 kB gzip).
- **Offline Safety:** Zero CDN dependencies. Fonts and assets are self-contained.

---

## 3. Existing Local Route & Component Inventory

Prior to this rebuild, `apps/web/src/App.tsx` rendered only a single page (`/`) with the following components:
- `Nav.tsx`: Header navigation with links (`#pipeline`, `#governance`, `#universities`, `#family`) and a "Request Access" CTA.
- `Hero.tsx`: Headline "From idea to manufacture. One sovereign engineering OS." with CTAs.
- `HoloStage.tsx`: Interactive SVG diagram representing CAD operations. *Finding: contained decorative placeholder numbers (diameter 48.00mm, safety factor 4.2x, hash `0x8f2a...c4b1`) that simulate solver outputs.*
- `TrustStrip.tsx`: Air-gapped and local-first trust indicators.
- `Pillars.tsx`: Three product pillars (Design, Verify, Manufacture).
- `Pipeline.tsx`: 7-stage workflow visualization.
- `Governance.tsx`: Institutional compliance and audit chain overview.
- `Universities.tsx`: Educational and research ecosystem.
- `Family.tsx`: Overview of the 4 platform editions (Individual, Professional, Enterprise, Education & Research).
- `FinalCTA.tsx`: Closing early-access intake.
- `Footer.tsx`: Corporate links and legal notice.

---

## 4. Theme System Audit & Cross-Platform Discrepancy

A forensic inspection of themes across the repository revealed significant discrepancies between platforms:

| Platform / Source | Canonical Themes Found | Details |
|---|---|---|
| **Desktop Application** (`apps/desktop/src/domain/theme.ts`) | **6 Themes:**<br>1. `forge`<br>2. `precision`<br>3. `blueprint`<br>4. `alloy`<br>5. `field`<br>6. `aurora` | - `forge`: Warm graphite and copper (`#d97706`).<br>- `precision`: Daylight white with technical blue (`#2563eb`).<br>- `blueprint`: Drafting blue (`#0c1e38` / `#60a5fa`).<br>- `alloy`: Slate & aluminium workstation (`#2e3238` / `#64748b`).<br>- `field`: Workshop amber (`#2d2820` / `#f59e0b`).<br>- `aurora`: Cyan & violet energy (`#16162e` / `#22d3ee`). |
| **Android Application** (`app/src/main/java/.../ui/theme/Theme.kt`) | **6 Palettes:**<br>1. `default`<br>2. `midnight`<br>3. `ocean`<br>4. `forest`<br>5. `sunset`<br>6. `rose` | - `default`: Zinc + Teal (`#00D4C8`).<br>- `midnight`: Indigo / Slate (`#6366F1`).<br>- `ocean`: Navy / Cyan (`#0284C7`).<br>- `forest`: Emerald / Green (`#059669`).<br>- `sunset`: Amber / Orange (`#D97706`).<br>- `rose`: Rose / Pink (`#E11D48`). |
| **iOS Application** (`ios/.../Theme/ZylForgeTheme.swift`) | **3 Modes:**<br>System, Light, Dark | System appearance tokens only; no named palette registry. |
| **Historical Docs** (`docs/design/THEME_SYSTEM.md`) | `core`, `arctic`, `blueprint`, `graphite`, `aurora`, `light` | Migrated in desktop `theme.ts` to `forge`, `precision`, etc. |
| **Existing Web** (`apps/web/src/styles/tokens.css`) | Single hardcoded theme | Zinc-950 base (`#09090b`), Teal (`#00d4c8`), Cyan (`#22d3ee`), Amber (`#f59e0b`). |

### Discrepancy Resolution & Eight-Theme System Strategy
Because neither desktop nor mobile natively defines exactly eight identical themes, we establish a **typed provisional 8-theme mapping** for the website that honors the brand foundation and bridges desktop and mobile:
1. **`zylforge` (Brand Default):** Zinc-950 canvas `#09090b`, Aurora Teal `#00D4C8`, Engineering Blue `#0066FF`, White text `#FAFAFA`.
2. **`forge` (Desktop Canonical):** Warm graphite `#1e1e20` and copper accent `#d97706`.
3. **`precision` (Desktop Canonical):** Daylight engineering surface `#f5f7fa` with high-contrast royal blue `#2563eb`.
4. **`blueprint` (Desktop Canonical):** Technical drafting blue `#0c1e38` with blueprint cyan `#60a5fa`.
5. **`alloy` (Desktop Canonical):** Neutral slate workstation `#2e3238` with steel blue `#64748b`.
6. **`field` (Desktop Canonical):** High-visibility workshop surface `#2d2820` with safety amber `#f59e0b`.
7. **`midnight` (Mobile Canonical):** Deep space indigo `#0f172a` with violet accents `#818cf8`.
8. **`ocean` (Mobile Canonical):** Maritime navy `#0c1222` with hydrodynamic cyan `#38bdf8`.

*Note: The remaining mobile palettes (`forest`, `sunset`, `rose`) remain catalogued in the token register as secondary alternatives.*

---

## 5. Live Public Site Audit & Migration Risks

Inspection of `https://www.zylforge.com/` and its `sitemap.xml` yielded:
- **26 Live URLs:** All responding HTTP 200 via Apache/cPanel.
- **Backend Dependency:** Public `app.js` posts contact inquiries to `send_mail.php`. Overwriting the document root with a blind SPA build would delete `send_mail.php` and break contact delivery.
- **DNS / Mail Co-location:** `zylforge.com` apex A record (`102.203.116.3`) is shared with MX, FTP, and cPanel services. Moving DNS or deleting cPanel records would take corporate email offline.
- **Routing Risk:** Traditional SPAs break on cPanel when users refresh a deep path (e.g. `/products/zylcode/`) because no physical directory or `.htaccess` fallback exists.

### Static Multi-Page Mitigation
The rebuild MUST output substantive `index.html` files inside subdirectories matching every route:
`dist/products/zylforge-engineering/index.html`, `dist/services/fabrication-job-pack/index.html`, etc.
This guarantees 100% cPanel compatibility, prevents 404s on page refresh, and delivers instant SEO indexing.

---

## 6. Unsupported Claims Identified for Removal/Correction

The following unsupported marketing claims found in legacy materials must NOT appear in the new release candidate:
1. **"Certified under ISO 3834-2 and AS9100":** Neither the repository nor any company asset possesses third-party accredited ISO or AS9100 certificates.
2. **"1,000 engineering modules, 50 autonomous agents":** Hyperbolic marketing copy; the actual kernel implements 26 geometry operations and 27 AI tool calls.
3. **"Certified flight hardware specifications produced automatically":** Untrue; real aerospace flight hardware requires licensed professional engineer sign-off and regulatory validation.
4. **"Instant Continuous FEA during sketching":** The current sparse CG solver runs on discrete mesh evaluation, not continuous instant background recalculation.
5. **"Verified Haas UMC-500 post-processor output":** G-code generator outputs standard G0/G1/G2/G3 paths; machine-specific kinematic collision validation on physical Haas machines is unverified.
6. **"ZylCode is production-ready":** Cross-platform CI is currently failing; ZylCode is in active development with release verification pending.
7. **"Google and GitHub authentication active in Android":** UI buttons exist in the Android client, but authentication backend integration is not deployed.

---

## 7. Implementation Roadmap

The implementation will proceed strictly through the following phases:
1. **Phase 1 & 2:** Forensic Baseline, Claim Matrix, and Legacy Redirect Map.
2. **Phase 3:** Brand & Production Logo SVG Assets.
3. **Phase 4:** 8-Theme System Infrastructure (`tokens.css`, `themes.css`, `ThemeProvider`, `ThemeSelector`).
4. **Phase 5:** Routing & Multi-Page Prerender Architecture (23 Routes).
5. **Phase 6:** Production Homepage (14 Ordered Sections).
6. **Phase 7:** Dedicated Product, Services, and Trust Pages.
7. **Phase 8:** Media Architecture, Asset Relocation, and Manifest.
8. **Phase 9:** Forms & Commercial Intake (Job Pack Quote, Contact).
9. **Phase 10 & 11:** Accessibility, Responsiveness, SEO, Sitemap, Robots.
10. **Phase 12:** Build & Test Verification.
11. **Phase 13 & 14:** Reviewable Git Commits and Final Implementation Report.

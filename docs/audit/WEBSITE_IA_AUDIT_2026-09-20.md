# WEBSITE INFORMATION ARCHITECTURE

| Field | Value |
|---|---|
| **Date** | 2026-09-20 |
| **Status** | Current state assessment + owner strategy |

---

## 1. OWNER WEBSITE STRATEGY

| Domain | Purpose | Content |
|---|---|---|
| `zylforge.com` | Commercial/product truth | Product pages, pricing, documentation, downloads |
| `zylvex.tech` | Corporate/ecosystem | Company info, AERI programme, partnerships |
| `zylvex.tech/aeri` | AERI primary | Authoritative AERI programme information |
| `zylforge.com/aeri` | AERI relationship | Links to authoritative programme |

---

## 2. CURRENT STATE (apps/web)

### Routes

| Route | Page | Status | Content |
|---|---|---|---|
| `/` | Home | 🟢 Restructured | "Real Product Proof" section with honest status labels |
| `/products` | Products | 🟡 Minimal | Product overview |
| `/products/engineering` | Engineering | 🟡 Minimal | Engineering product page |
| `/products/zylcode` | ZylCode | 🟡 Minimal | ZylCode product page |
| `/products/learn` | Learn | 🟡 Minimal | Learn product page |
| `/services` | Services | 🟡 Minimal | Services page |
| `/gallery` | Gallery | 🟡 Minimal | Gallery page |
| `/faq` | FAQ | 🟡 Minimal | FAQ page |
| `/contact` | Contact | 🟡 Minimal | Contact page |
| `/developers` | Developers | 🟡 Minimal | Developers page |
| `/company` | Company | 🟡 Minimal | Company page |

### Components

| Component | Status | Notes |
|---|---|---|
| Nav (mega-menu) | 🟢 Ported from A→B | Theme switcher, responsive |
| Footer | 🟢 Ported from A→B | 4-column layout |
| SiteLayout | 🟢 Exists | Wraps all pages |
| Theme system | 🟢 6 themes | Graphite, Forge Night, Cryogenic, Blueprint Lab, Titanium, Spectral |
| Reveal-on-scroll | 🟢 Exists | IntersectionObserver with reduced-motion support |
| Skip-to-content | 🟢 Exists | Accessibility |

### Build

| Metric | Value |
|---|---|
| Framework | React + Vite |
| Router | HashRouter (react-router-dom) |
| Styling | CSS Modules + themes.css |
| Build | `npx vite build` succeeds |
| TypeScript | `npx tsc -b` passes |
| Tests | `test:static` 3/3, `test:unit` 4/4 |

---

## 3. CONTENT ASSESSMENT

### Pages with Real Content
- **Home:** Restructured with "Real Product Proof" section — honest status labels
- **Nav:** Mega-menu with product categories
- **Footer:** 4-column layout with products, company, contact

### Pages with Minimal Content
- **Products:** Minimal implementation
- **Engineering:** Minimal implementation
- **ZylCode:** Minimal implementation
- **Learn:** Minimal implementation
- **Services:** Minimal implementation
- **Gallery:** Minimal implementation
- **FAQ:** Minimal implementation
- **Contact:** Minimal implementation
- **Developers:** Minimal implementation
- **Company:** Minimal implementation

### Missing Content
- Real product screenshots/video (media files exist in `media/REAL_PRODUCT/` but not integrated)
- Real documentation/help content
- Real pricing information
- Real competitive comparison
- Real customer testimonials
- Real case studies

---

## 4. RECOMMENDATIONS

### For the 20–30 September Execution Master Prompt

1. **Integrate real product media.** `media/REAL_PRODUCT/` contains screenshots — integrate them into the website.

2. **Add honest status labels to all product pages.** Use the STATUS_VOCABULARY.md definitions.

3. **Add real documentation/help content.** The kernel has extensive documentation — surface it on the website.

4. **Do not claim features that don't work.** Remove or gate non-functional claims.

5. **Focus on the core product vertical.** STEP import → geometry modification → STEP export → materials → documentation.

6. **Create `zylvex.tech/aeri` landing page.** Authoritative AERI programme information.

7. **Create `zylforge.com/aeri` relationship page.** Links to authoritative programme.

---

## 5. WEBSITE IA ARCHITECTURE (Recommended)

### zylforge.com (Commercial/Product)

```
/
├── /products
│   ├── /products/engineering
│   ├── /products/zylcode
│   ├── /products/learn
│   └── /products/cloud (future)
├── /pricing (future)
├── /documentation
│   ├── /docs/getting-started
│   ├── /docs/tutorials
│   ├── /docs/api
│   └── /docs/faq
├── /download
├── /gallery
├── /contact
├── /company
├── /developers
└── /aeri (relationship page → zylvex.tech/aeri)
```

### zylvex.tech (Corporate/Ecosystem)

```
/
├── /about
├── /team
├── /aeri (authoritative programme)
│   ├── /aeri/pillars
│   ├── /aeri/partners
│   ├── /aeri/impact
│   └── /aeri/contact
├── /careers
├── /press
└── /contact
```

---

## 6. DECISION LOG

| Decision | Rationale | Date |
|---|---|---|
| zylforge.com = commercial/product | Owner directive | 2026-09-20 |
| zylvex.tech = corporate/ecosystem | Owner directive | 2026-09-20 |
| AERI primary at zylvex.tech/aeri | Owner directive | 2026-09-20 |
| zylforge.com/aeri = relationship only | Owner directive | 2026-09-20 |

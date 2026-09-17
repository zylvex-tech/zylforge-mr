> **HISTORICAL / SUPERSEDED — 2026-09-16.** Earlier proposals are preserved below, not active instructions. [BRAND.md](brand/BRAND.md) is the sole canonical brand authority. Palettes, slogans, capabilities, and asset requests below are not current approval.

# ZylForge — Branding & Media Assets Document

---

## Part 1: Brand Identity

### Brand Name
**ZylForge** — "Zyl" from Zylvex (the company), "Forge" (to create, to shape metal, to build)

### Tagline Options
1. **"The engineering operating system"** — positioning statement (recommended primary)
2. **"Local-first. AI-native. Open kernel."** — technical differentiator
3. **"CAD, CAM, FEA — built on real geometry"** — capability statement
4. **"Engineering software that runs on your machine"** — local-first emphasis

### Brand Personality
- **Technical** — ZylForge is built for engineers who care about kernel correctness, not UI polish alone
- **Honest** — every claim is backed by code, tests, or screenshots
- **Local-first** — your data stays on your machine; cloud is optional, not required
- **African-born** — built in Nigeria, designed for the world, with a focus on accessibility and education
- **Open** — the kernel is real OCCT, the formats are standard (STEP, STL, G-code), the architecture is documented

### Brand Voice
- Use plain English, not marketing speak
- Lead with what things do, not what they're called
- Include proof points (test counts, operation names, API surface)
- Be honest about limitations — partial features are "partial," not "coming soon"
- Avoid: "cutting-edge," "state-of-the-art," "revolutionary," "game-changing"

---

## Part 2: Visual Identity

### Logo

**Primary Logo:** ZylForge mark + wordmark
- Mark: a stylized anvil or forge symbol combined with a geometric shape (representing CAD geometry)
- Wordmark: "ZylForge" in a technical, engineered typeface
- The mark should work at 16×16 (favicon), 32×32 (app icon), 128×128 (store icon), and scalable vector (print)

**Logo Variants:**
1. **Full logo** — mark + wordmark, horizontal layout (website header, documents)
2. **Stacked logo** — mark above wordmark, vertical layout (social media, app splash)
3. **Mark only** — icon/favicon (app icon, toolbar, tab icon)
4. **Wordmark only** — text-only (email signatures, legal documents)

**Logo Files Needed:**
- `logo.svg` — full vector logo (light background)
- `logo-dark.svg` — full vector logo (dark background)
- `logo-mark.svg` — icon/mark only
- `logo-wordmark.svg` — text only
- `logo-16.png` — 16×16 favicon
- `logo-32.png` — 32×32 favicon
- `logo-128.png` — 128×128 app icon
- `logo-512.png` — 512×512 store icon
- `logo-1024.png` — 1024×1024 (iOS App Store requirement)

### Color Palette

**Primary Colors:**
| Name | Hex | Usage |
|------|-----|-------|
| **ZylForge Blue** | `#0066FF` | Primary actions, links, active states |
| **ZylForge Dark** | `#0A0A0A` | Dark mode background, text on light |
| **ZylForge Light** | `#FAFAFA` | Light mode background, text on dark |

**Accent Colors:**
| Name | Hex | Usage |
|------|-----|-------|
| **Teal** | `#00D4C8` | Success states, "production ready" indicators |
| **Amber** | `#FFB800` | Warning states, "partial" indicators |
| **Red** | `#FF3B30` | Error states, "stubbed" indicators |
| **Purple** | `#8B5CF6` | AI features, "AI-assisted" indicators |

**Neutral Palette:**
| Name | Hex | Usage |
|------|-----|-------|
| **Gray-900** | `#111111` | Primary text (dark mode) |
| **Gray-700** | `#333333` | Primary text (light mode) |
| **Gray-500** | `#666666` | Secondary text |
| **Gray-300** | `#AAAAAA` | Borders, dividers |
| **Gray-100** | `#F5F5F5` | Card backgrounds (light mode) |
| **Gray-800** | `#1A1A1A` | Card backgrounds (dark mode) |

**Glass Token System (already implemented):**
The existing glass token system (`--zf-glass`, `--zf-glow`, `--zf-motion`) uses Zinc-950 + teal `#00D4C8`. This is the in-app design language and should be reflected in the website where appropriate.

### Typography

**Primary Typeface:** Inter (or similar geometric sans-serif)
- Headings: Inter Bold (700), 24–48px
- Body: Inter Regular (400), 16px
- Code: JetBrains Mono (or Fira Code), 14px
- Captions: Inter Medium (500), 14px

**Why Inter:** Free, open-source, excellent readability at all sizes, designed for screens, supports all required characters, widely used in technical products.

**Alternative:** If a more distinctive look is desired, consider **Space Grotesk** for headings (geometric, technical feel) paired with **Inter** for body text.

### Iconography

**Icon Set:** Lucide (open-source, MIT license, consistent stroke style)
- Already used in the desktop app (via `lucide-react`)
- 1,000+ icons covering all engineering and UI concepts
- Consistent 24×24 grid, 2px stroke

**Custom Icons Needed:**
- ZylForge-specific operations: extrude, boolean, fillet, chamfer, loft, sweep, revolve
- Engineering tools: calipers, protractor, gauge, micrometer
- Manufacturing: CNC mill, lathe, drill press, tool holder

---

## Part 3: App Branding

### Desktop App Identity

**App Name:** ZylForge
**Bundle ID:** `com.zylvex.zylforge` (macOS) / `com.zylvex.zylforge` (Windows)
**App Icon:** 1024×1024 PNG with the ZylForge mark, rendered in the primary blue on a rounded square background

**Splash Screen:**
- ZylForge mark centered
- "Loading kernel..." progress text below
- Subtle gradient background (dark blue to black)
- No animation (keeps startup fast)

**Window Title Bar:**
- Format: `{Project Name} — ZylForge`
- Example: `Bracket Assembly — ZylForge`

**About Dialog:**
- Logo
- Version number (semver)
- Build date
- Kernel version
- "Built by Zylvex Tech"
- Link to website and GitHub

### In-App Branding

**Header Bar:**
- ZylForge mark (left)
- Navigation tabs (center)
- User avatar/settings (right)
- Glass effect background (--zf-glass token)

**Sidebar:**
- Feature navigation icons
- Active state uses primary blue
- Glass effect on hover

**Status Bar (bottom):**
- Kernel status indicator
- Test count
- Memory usage
- Current tool/mode

---

## Part 4: Website Branding

### Design System

**Layout:**
- Max content width: 1200px
- Section padding: 80px top/bottom, 24px left/right
- Card padding: 32px
- Border radius: 12px (cards), 8px (buttons), 4px (inputs)

**Component Library:**
Use shadcn/ui components (already used in the desktop app) for consistency:
- Button (primary, secondary, ghost, destructive)
- Card (feature cards, pricing cards, testimonial cards)
- Input, Textarea, Select (forms)
- Badge (status indicators)
- Tabs (feature sections)
- Accordion (FAQ sections)

**Dark Mode:**
- Default to dark mode (matches the desktop app)
- Light mode toggle available
- Use the neutral palette defined above

### Page Templates

**Landing Page:**
- Full-width hero with gradient background
- Feature grid (3 columns on desktop, 1 on mobile)
- Proof bar (test counts, operation counts)
- Screenshot gallery
- CTA section

**Feature Page:**
- Split layout: text left, screenshot right
- Technical detail below
- Status indicator (✅🟡🟠🔴)
- "Learn more" link to docs

**Pricing Page:**
- 4-column pricing table
- Feature comparison matrix
- FAQ accordion below

**Blog Post:**
- Single column, max 720px width
- Author info, date, reading time
- Code blocks with syntax highlighting
- Inline images with captions

---

## Part 5: Media Assets Needed

### Screenshots (Priority: HIGH)

| Screenshot | Description | Where Used |
|------------|-------------|------------|
| **hero-desktop.png** | Full desktop app with a complex model loaded | Home hero, social media |
| **geometry-engine.png** | 3D viewport with a boolean/fillet operation in progress | Features page |
| **fea-results.png** | FEA stress visualization with color gradient | Features page |
| **cam-toolpath.png** | 3D viewport showing toolpath lines on a workpiece | Features page |
| **ai-chat.png** | AI assistant chat panel with a tool call being approved | Features page |
| **academy-modules.png** | Learning module list with progress indicators | Academy page |
| **release-cert.png** | Release certificate panel with signature verification | Features page |
| **assembly.png** | Assembly panel with component list and mate constraints | Features page |
| **materials-db.png** | Materials database browser with properties table | Features page |
| **dark-mode.png** | Full app in dark mode | Home page, social media |
| **light-mode.png** | Full app in light mode | Home page (alternative) |

### Videos (Priority: MEDIUM)

| Video | Length | Description | Where Used |
|-------|--------|-------------|------------|
| **product-demo.mp4** | 2–3 min | Walkthrough of creating a part from scratch: sketch → extrude → fillet → FEA → CAM → export | Home page hero |
| **ai-assistant.mp4** | 1–2 min | AI chat creating geometry with tool calls and approval workflow | Features page |
| **academy-preview.mp4** | 1 min | Quick tour of the learning modules | Academy page |
| **release-cert-flow.mp4** | 1 min | Creating and verifying a release certificate | Features page |

### Social Media Assets

| Asset | Size | Platform | Description |
|-------|------|----------|-------------|
| **og-image.png** | 1200×630 | Open Graph (all platforms) | Logo + tagline + screenshot |
| **twitter-card.png** | 1200×600 | Twitter/X | Logo + tagline + screenshot |
| **linkedin-cover.png** | 1584×396 | LinkedIn company page | Logo + "The engineering operating system" |
| **github-social.png** | 1280×640 | GitHub repository | Logo + feature grid + test counts |
| **instagram-post.png** | 1080×1080 | Instagram | Feature highlight with screenshot |
| **youtube-thumbnail.png** | 1280×720 | YouTube | Video thumbnails |

### Print Assets

| Asset | Size | Description |
|-------|------|-------------|
| **business-card.pdf** | 3.5×2 in | Zylvex Tech business card with ZylForge branding |
| **letterhead.pdf** | A4 | Company letterhead for formal correspondence |
| **pitch-deck-template.pptx** | 16:9 | Branded presentation template for institutional sales |
| **one-pager.pdf** | A4 | Single-page product overview for handouts |

### App Store Assets

| Asset | Size | Platform |
|-------|------|----------|
| **icon-1024.png** | 1024×1024 | macOS App Store, Windows Store |
| **screenshot-mac-1.png** | 2880×1800 | macOS App Store |
| **screenshot-mac-2.png** | 2880×1800 | macOS App Store |
| **screenshot-mac-3.png** | 2880×1800 | macOS App Store |
| **screenshot-win-1.png** | 1920×1080 | Windows Store |
| **screenshot-win-2.png** | 1920×1080 | Windows Store |
| **screenshot-win-3.png** | 1920×1080 | Windows Store |

---

## Part 6: Brand Guidelines

### Do's

- ✅ Use the ZylForge logo as provided (do not modify proportions, colors, or spacing)
- ✅ Use the official color palette for all ZylForge materials
- ✅ Use Inter or JetBrains Mono for all text (website, app, documents)
- ✅ Include proof points (test counts, operation names) in all marketing materials
- ✅ Use actual ZylForge screenshots, not mockups or stock photos
- ✅ Credit "Built by Zylvex Tech" on all materials
- ✅ Link to zylforge.com from all external materials

### Don'ts

- ❌ Do not alter the logo colors, proportions, or add effects (shadows, gradients, 3D)
- ❌ Do not use the logo on busy backgrounds without sufficient contrast
- ❌ Do not use generic engineering stock photos — use actual ZylForge screenshots
- ❌ Do not make claims that cannot be backed by code or tests
- ❌ Do not use "AI-powered" without explaining the 27 tool calls and approval workflow
- ❌ Do not use "cloud-native" — ZylForge is local-first; cloud is optional
- ❌ Do not compare directly to competitors by name (let the feature comparison speak for itself)

### Brand Protection

- Register "ZylForge" as a trademark (if not already done)
- Register "zylforge.com" domain (already done)
- Secure social media handles: @zylforge on Twitter/X, GitHub, LinkedIn, Instagram
- Register "Zylvex" as a company trademark

---

## Part 7: Asset Production Timeline

### Phase 1: Essentials (Week 1–2)
- [ ] Finalize logo design (mark + wordmark + icon)
- [ ] Export all logo variants (SVG, PNG at all sizes)
- [ ] Define color palette in design tokens
- [ ] Capture 11 screenshots from the running desktop app
- [ ] Create OG image and Twitter card

### Phase 2: Website Assets (Week 3–4)
- [ ] Create feature page screenshots (one per feature category)
- [ ] Record product demo video (2–3 min)
- [ ] Create LinkedIn and GitHub social images
- [ ] Design business card and letterhead

### Phase 3: App Store Assets (Week 5–6)
- [ ] Capture macOS App Store screenshots (2880×1800)
- [ ] Capture Windows Store screenshots (1920×1080)
- [ ] Create app store description text
- [ ] Record app preview videos (15–30 sec each)

### Phase 4: Marketing Materials (Week 7–8)
- [ ] Create pitch deck template
- [ ] Create one-pager PDF
- [ ] Record AI assistant demo video
- [ ] Record academy preview video
- [ ] Create Instagram/social media content batch

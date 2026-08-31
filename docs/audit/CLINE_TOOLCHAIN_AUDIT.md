# CLINE TOOLCHAIN AUDIT

**Date:** 2026-08-17
**Repository:** C:\Projects\zylforge-mr

---

## 1. CLINE ENVIRONMENT

| Property | Value | Status |
|----------|-------|--------|
| Cline version | Unknown (not exposed in repo) | UNVERIFIED |
| Active model | Unknown (not exposed in repo) | UNVERIFIED |
| Repository boundary | C:\Projects\zylforge-mr | VERIFIED |
| Adjacent repo untouched | C:\Projects\zylforgeforge | VERIFIED |

---

## 2. PROJECT SKILLS (.cline/skills/)

| Skill Name | Source | Purpose | Status |
|------------|--------|---------|--------|
| zylforge-core | Custom | Operating principles, evidence-driven dev | PRESENT |
| zylforge-audit | Custom | Repository/UI/architecture audits | PRESENT |
| zylforge-architecture | Custom | Architecture decisions | PRESENT |
| zylforge-uiux | Custom | Engineering UI/UX patterns | PRESENT |
| zylforge-design-system | Custom | Design tokens, component guidelines | PRESENT |
| zylforge-screen-scaffolding | Custom | Screen scaffolding patterns | PRESENT |
| zylforge-level-aware-ux | Custom | Guided/Professional/Expert adaptation | PRESENT |
| zylforge-authentication | Custom | Auth architecture | PRESENT |
| zylforge-education | Custom | Education vertical | PRESENT |
| zylforge-engineering-cad | Custom | CAD/geometry workflows | PRESENT |
| zylforge-ai-interaction | Custom | AI-native UX patterns | PRESENT |
| zylforge-mcp-tooling | Custom | MCP integration strategy | PRESENT |
| zylforge-visual-qa | Custom | Visual QA workflow | PRESENT |
| zylforge-accessibility | Custom | Accessibility compliance | PRESENT |
| zylforge-documentation | Custom | Documentation standards | PRESENT |
| zylforge-release-validation | Custom | Release validation | PRESENT |

**Note:** The master bootstrap prompt requested 15 specific core skills. All 15 are present in `.cline/skills/` with valid `SKILL.md` files and matching YAML frontmatter names.

---

## 3. GLOBAL SKILLS

### Kilo Global Skills (~/.kilocode/skills/)
43 skills available. Relevant to ZylForge:

| Skill | Relevance |
|-------|-----------|
| research | Internet research |
| code-review | Code review |
| tdd | Test-driven development |
| frontend-ui-engineering | UI implementation |
| security-and-hardening | Security |
| git-workflow-and-versioning | Git workflow |
| ... | 37 others |

### .claude/skills/ (22 skills)
Primarily Microsoft skills + TestSprite:

| Skill | Source |
|-------|--------|
| applicationinsights-web-ts | Microsoft |
| cloud-solution-architect | Microsoft |
| copilot-sdk | Microsoft |
| debugview | Microsoft |
| entra-agent-id | Microsoft |
| frontend-design-review | Microsoft |
| github-issue-creator | Microsoft |
| kql | Microsoft |
| mcp-builder | Microsoft |
| microsoft-docs | Microsoft |
| skill-creator | Microsoft |
| vercel-* (6 skills) | Microsoft |
| testsprite-onboard | Community |
| testsprite-verify | Community |

### .agents/skills/ (20 skills)
Microsoft skills (same family as .claude/skills).

### agent/skills/ (20 skills)
Microsoft skills (same family).

### .opencode/skills/ (15 skills)
OpenCode / Stitch skills:

| Skill | Purpose |
|-------|---------|
| code-to-design | Frontend → Stitch |
| design-md | Stitch project → DESIGN.md |
| enhance-prompt | UI prompt enhancement |
| extract-design-md | Source → DESIGN.md |
| extract-static-html | App → static HTML |
| generate-design | Text/image → Stitch design |
| manage-design-system | Stitch design system MCP |
| react-components | Stitch → React components |
| react-native | Stitch → React Native |
| react-vite-dashboard | Stitch → Vite dashboard |
| remotion | Stitch → walkthrough video |
| shadcn-ui | shadcn/ui guidance |
| stitch-loop | Iterative Stitch workflow |
| taste-design | Semantic DESIGN.md for Stitch |
| upload-to-stitch | Asset upload to Stitch |

---

## 4. MCP SERVERS

### Configured
| MCP | Config File | Status |
|-----|------------|--------|
| TestSprite | opencode.json | Configured (env: TESTSPRITE_API_KEY) |

### Available (built-in)
| MCP | Status |
|-----|--------|
| Filesystem | Available |
| Git | Available |
| Web/Documentation | Available |

### Not Configured
| MCP | Required | Priority |
|-----|---------|----------|
| Figma | YES | P1 |
| Stitch | YES | P1 |
| Playwright | YES | P1 |
| GitHub | NO | P2 |

---

## 5. CONNECTION STATUS

| MCP | Connected | Verified | Evidence |
|-----|-----------|----------|----------|
| Filesystem | YES (built-in) | YES | Active in this session |
| Git | YES (built-in) | YES | Active in this session |
| Web | YES (built-in) | YES | Active in this session |
| TestSprite | UNKNOWN | NO | Config present, no tools exposed this session |
| Figma | NO | NO | Not configured |
| Stitch | NO | NO | Not configured |
| Playwright | NO | NO | Not configured |
| GitHub | NO | NO | Not configured |

---

## 6. AUTHENTICATION REQUIREMENTS

| MCP | Auth Type | Secret Location | Cost |
|-----|-----------|-----------------|------|
| Figma | OAuth token | Environment variable | Free tier |
| Stitch | API key | Environment variable | Free (current) |
| GitHub | Personal access token | Environment variable | Free |
| TestSprite | API key | Environment variable | Free tier |
| Playwright | None | — | Free |

**No secrets are present in source code, Git, or markdown.**

---

## 7. FREE / PAID STRATEGY

| MCP | Free Option | Paid Required |
|-----|-------------|---------------|
| Filesystem | Yes | No |
| Git | Yes | No |
| Web | Yes | No |
| Playwright | Yes | No |
| Figma | Free beta | No |
| Stitch | Free (current) | Unknown future |
| GitHub | Free tier | No |
| Azure MCP | No | Yes (PAYG) |

---

## 8. DESIGN / UX / BROWSER SKILLS

| Category | Skills Available |
|----------|------------------|
| Design/UX | zylforge-design-system, zylforge-uiux, frontend-design-review, taste-design, design-md, extract-design-md |
| Browser/Testing | playwright (not connected), testsprite-onboard, testsprite-verify |
| Stitch | 15 OpenCode Stitch skills (blocked by missing MCP) |

---

## 9. RECOMMENDED TOOLCHAIN

**Immediate:**
1. Fix TypeScript build to unblock frontend work
2. Connect Stitch MCP (enables 15 design skills)
3. Connect Playwright MCP (enables visual QA)

**Next:**
4. Connect Figma MCP (design collaboration)
5. Configure GitHub MCP (issue tracking)

**Do NOT install:**
- Azure MCP (no Azure infrastructure)
- Blender MCP (no 3D workflow need yet)
- Unreal Engine MCP (future optional only)

---

## 10. UNAVAILABLE TOOLS

| Tool | Reason |
|------|--------|
| Stitch MCP | Not configured |
| Figma MCP | Not configured |
| Playwright MCP | Not configured |
| GitHub MCP | Not configured |
| Cline version info | Not exposed in repository |
| Active model info | Not exposed in repository |

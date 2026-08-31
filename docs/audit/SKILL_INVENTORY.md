# SKILL INVENTORY

**Date:** 2026-08-17
**Repository:** C:\Projects\zylforge-mr

---

## SUMMARY

> **Current authority:** `AUTHORITATIVE_CONTINUATION_AUDIT.md` and the filesystem. This inventory is retained as a historical inventory and its older name/count claims are not authoritative.

| Category | Current evidence | Status |
|----------|------------------|--------|
| ZylForge custom (`.cline/skills`) | 15 current `SKILL.md` files | AVAILABLE |
| OpenCode/Stitch (`.opencode/skills`) | 15 current `SKILL.md` files | AVAILABLE; Stitch-dependent skills BLOCKED |
| Claude/TestSprite (`.claude/skills`) | 2 current `SKILL.md` files | AVAILABLE |
| Agents/Microsoft (`.agents/skills`) | 20 current skill files plus agent mirror | AVAILABLE |
| Global Kilo | Not re-inventoried in this audit | UNVERIFIED |

The previous "16 requested core skills" and "115+ total unique" figures are not reproduced because the current filesystem names and overlapping mirrors do not support those totals without a deduplication methodology.

---

## ZYLFORGE CUSTOM SKILLS (`.cline/skills/`)

The current filesystem contains these 15 skill files:

| Name | Current evidence |
|------|------------------|
| zylforge-ai | PRESENT |
| zylforge-audit | PRESENT |
| zylforge-collaboration | PRESENT |
| zylforge-core | PRESENT |
| zylforge-design-system | PRESENT |
| zylforge-education | PRESENT |
| zylforge-engineering | PRESENT |
| zylforge-figma | PRESENT |
| zylforge-institutional | PRESENT |
| zylforge-mcp | PRESENT |
| zylforge-qa | PRESENT |
| zylforge-security | PRESENT |
| zylforge-stitch | PRESENT |
| zylforge-uiux | PRESENT |
| zylforge-xr | PRESENT |

The older skill names in previous sections of this document were not found as current `.cline/skills/<name>/SKILL.md` paths. They are historical labels, not current filesystem evidence.

---

## MICROSOFT SKILLS

### .claude/skills/ (22)
| Name | Purpose | ZylForge Relevance |
|------|---------|-------------------|
| applicationinsights-web-ts | RUM instrumentation | Medium (production monitoring) |
| cloud-solution-architect | Azure architecture | Low (no Azure infra) |
| continual-learning | Agent learning hooks | Medium |
| copilot-sdk | Copilot integration | Low (ZylForge has own AI) |
| debugview | Windows debug output | Medium (dev debugging) |
| deploy-to-vercel | Vercel deployment | Low (desktop-first) |
| entra-agent-id | Entra agent identities | Medium (institutional auth) |
| frontend-design-review | UI/UX review | High |
| github-issue-creator | GitHub issue authoring | Medium |
| kql | Kusto queries | Low (no ADX) |
| mcp-builder | MCP server creation | High |
| microsoft-docs | Microsoft docs lookup | Medium |
| podcast-generation | Podcast audio generation | Low |
| skill-creator | Skill authoring | High |
| testsprite-onboard | TestSprite setup | Medium |
| testsprite-verify | TestSprite verification | Medium |
| vercel-cli-with-tokens | Vercel CLI | Low |
| vercel-composition-patterns | React composition | High |
| vercel-optimize | React/Next.js perf | Medium |
| vercel-react-best-practices | React best practices | High |
| vercel-react-native-skills | React Native | Medium (future mobile) |
| vercel-react-view-transitions | View transitions | Medium |

### .agents/skills/ (20)
Same Microsoft family as above, minus TestSprite skills.

### agent/skills/ (20)
Same Microsoft family as above.

---

## OPENCODE / STITCH SKILLS (.opencode/skills/)

| Name | Purpose | MCP Required | Status |
|------|---------|--------------|--------|
| code-to-design | Frontend → Stitch | Stitch | BLOCKED |
| design-md | Stitch project → DESIGN.md | Stitch | BLOCKED |
| enhance-prompt | Prompt enhancement | Stitch | BLOCKED |
| extract-design-md | Source → DESIGN.md | Stitch | BLOCKED |
| extract-static-html | App → static HTML | Stitch | BLOCKED |
| generate-design | Design generation | Stitch | BLOCKED |
| manage-design-system | Design system MCP | Stitch | BLOCKED |
| react-components | Stitch → React | Stitch | BLOCKED |
| react-native | Stitch → React Native | Stitch | BLOCKED |
| react-vite-dashboard | Stitch → Vite dashboard | Stitch | BLOCKED |
| remotion | Stitch → video | Stitch | BLOCKED |
| shadcn-ui | shadcn/ui guidance | None | AVAILABLE |
| stitch-loop | Iterative Stitch | Stitch | BLOCKED |
| taste-design | Semantic DESIGN.md | Stitch | BLOCKED |
| upload-to-stitch | Asset upload | Stitch | BLOCKED |

**Status:** 14 of 15 Stitch skills are blocked by missing Stitch MCP configuration.

---

## GLOBAL KILO SKILLS (~/.kilocode/skills/)

43 skills available. High-relevance selections:

| Name | Relevance |
|------|-----------|
| research | High |
| code-review | High |
| tdd | High |
| frontend-ui-engineering | High |
| security-and-hardening | High |
| git-workflow-and-versioning | High |
| planning-and-task-breakdown | Medium |
| incremental-implementation | Medium |
| debugging-and-error-recovery | Medium |
| observability-and-instrumentation | Medium |

---

## SKILL GAPS

| Required Capability | Current Skill | Gap |
|---------------------|---------------|-----|
| Stitch MCP integration | zylforge-stitch (strategy only) | No connected MCP |
| Playwright MCP integration | zylforge-visual-qa (strategy only) | No connected MCP |
| Figma MCP integration | zylforge-figma (strategy only) | No connected MCP |
| Real AI inference | zylforge-ai (workflows only) | No backend |
| Education backend | zylforge-education (UI only) | No backend |
| Institutional backend | zylforge-institutional (UI only) | No backend |
| Frontend testing | zylforge-qa (strategy only) | No test runner configured |

# STITCH SKILL INTEGRATION

**Date:** 2026-08-17
**Repository:** C:\Projects\zylforge-mr

---

## 1. SOURCE OF TRUTH

| Item | Value |
|------|-------|
| Official Stitch skills repo | https://github.com/google-labs-code/stitch-skills |
| Official Stitch SDK repo | https://github.com/google-labs-code/stitch-sdk |
| Stitch MCP endpoint | https://stitch.googleapis.com/mcp |
| Local skills location | .opencode/skills/ |
| Cline skills location | .cline/skills/zylforge-stitch/ (strategy only) |

---

## 2. INSTALLED / ADAPTED SKILLS

### Installed (OpenCode)
15 skills are present in `.opencode/skills/`:

| Skill | Adapted? | Notes |
|-------|----------|-------|
| code-to-design | No | Direct from official repo |
| design-md | No | Direct from official repo |
| enhance-prompt | No | Direct from official repo |
| extract-design-md | No | Direct from official repo |
| extract-static-html | No | Direct from official repo |
| generate-design | No | Direct from official repo |
| manage-design-system | No | Direct from official repo |
| react-components | No | Direct from official repo |
| react-native | No | Direct from official repo |
| react-vite-dashboard | No | Direct from official repo |
| remotion | No | Direct from official repo |
| shadcn-ui | No | Direct from official repo |
| stitch-loop | No | Direct from official repo |
| taste-design | No | Direct from official repo |
| upload-to-stitch | No | Direct from official repo |

### Cline-adapted
No Cline-specific adaptation was required. The OpenCode skills are already compatible with Cline's skill format.

### ZylForge strategy skill
- `.cline/skills/zylforge-stitch/SKILL.md` — Provides ZylForge-specific Stitch workflow guidance (design system tokens, engineering UI patterns). Not an implementation skill; strategy only.

---

## 3. CAPABILITIES

| Workflow | Skill(s) | MCP Required |
|----------|----------|--------------|
| Generate UI from prompt | generate-design | Stitch |
| Edit existing design | generate-design | Stitch |
| Code → Stitch design | code-to-design, extract-static-html | Stitch |
| Stitch design → React | react-components, react-vite-dashboard | Stitch |
| Design system extraction | design-md, extract-design-md | Stitch |
| Design system management | manage-design-system | Stitch |
| Prompt enhancement | enhance-prompt | Stitch |
| Video walkthrough | remotion | Stitch |
| Asset upload | upload-to-stitch | Stitch |
| Iterative build | stitch-loop | Stitch |

---

## 4. DEPENDENCIES

| Dependency | Status |
|------------|--------|
| Stitch MCP server | NOT CONFIGURED |
| Stitch API key | NOT CONFIGURED |
| Stitch project | NOT CONFIGURED |
| Python/Node runtime for skills | Present (global) |

---

## 5. AUTHENTICATION

| Item | Value |
|------|-------|
| Auth type | Stitch API key |
| Recommended storage | Environment variable (`STITCH_API_KEY`) |
| Committed to Git | NO |
| Interactive auth required | YES (user must obtain key) |

---

## 6. LIMITATIONS

1. **MCP not connected:** All 14 Stitch-dependent skills are currently unusable.
2. **No Stitch project:** No project ID or context available.
3. **Free tier status:** Current free status is not guaranteed long-term; verify with official docs.
4. **Design system alignment:** Generated designs must be manually validated against ZylForge's `#0b0e14` / `#00b4d8` / `Inter` tokens.

---

## 7. VERIFICATION STATUS

| Check | Result |
|-------|--------|
| Skills present on disk | VERIFIED (15 files in .opencode/skills/) |
| Skills loadable by Cline | PARTIALLY VERIFIED (format is valid, but MCP required) |
| Stitch MCP reachable | UNVERIFIED (not configured) |
| API key configured | NOT PRESENT |
| Design generation tested | BLOCKED |

---

## 8. NEXT STEPS

1. Obtain Stitch API key.
2. Configure Stitch MCP in `.cline/mcp.json` or equivalent.
3. Verify `generate-design` returns a valid design.
4. Validate generated design against ZylForge design system.

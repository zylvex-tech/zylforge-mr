# MCP CAPABILITY MATRIX

**Date:** 2026-08-17
**Repository:** C:\Projects\zylforge-mr
**Current authority:** `AUTHORITATIVE_CONTINUATION_AUDIT.md`; this matrix records repository and CLI evidence only.

---

## MATRIX

| MCP | Purpose | Official Source | Transport | Authentication | Cost | Free Option | Required for ZylForge? | Priority | Status | Verification Evidence |
|-----|---------|-----------------|-----------|----------------|------|-------------|------------------------|----------|--------|-----------------------|
| Filesystem | Filesystem operations | Built-in | Local | None | Free | Yes | Yes | P0 | CONNECTED | Active in this session |
| Git | Git operations | Built-in | Local | None | Free | Yes | Yes | P0 | CONNECTED | Active in this session |
| Web/Documentation | Web search, URL retrieval | Built-in | Remote | None | Free | Yes | Yes | P0 | CONNECTED | Active in this session |
| TestSprite | Testing framework | Community | Local | API key | Free tier | Yes | No | P2 | AUTHENTICATED / NO PROJECT | `testsprite auth status` passed; `project list` returned zero projects |
| Stitch | Design generation, code-to-design | Google Labs | Remote | API key | Free (current) | Yes | Yes | P1 | BLOCKED | No config; `STITCH_API_KEY` unset |
| Figma | Design collaboration, component inspection | Figma | Remote | OAuth token | Free beta | Yes | Yes | P1 | BLOCKED | No config; `FIGMA_TOKEN` unset |
| Playwright | Browser automation, visual QA | Microsoft | Local (stdio) | None | Free | Yes | Yes | P1 | NOT INSTALLED / UNVERIFIED | executable not found; browser attach required interactive approval |
| GitHub | Issue tracking, collaboration | Microsoft | Remote | PAT | Free | Yes | No | P2 | BLOCKED | No config; `GITHUB_TOKEN` unset |
| Azure MCP | Azure services | Microsoft | Remote | Azure creds | PAYG | No | No | P3 | NOT REQUIRED | Not configured |
| Blender | 3D workflow | Community | Local | None | Free | Yes | No | P3 | FUTURE | Not configured |
| Unreal Engine | Immersive/XR | Epic | Local | UE creds | Free | Yes | No | P3 | FUTURE OPTIONAL | NOT PRESENT in repo |

---

## PRIORITY ACTION PLAN

### P0 — Already Available
- Filesystem, Git, Web: No action needed.

### P1 — High Priority (Configure Next)
1. **Stitch** — Unlocks 15 design skills. Endpoint: `https://stitch.googleapis.com/mcp`. Requires API key in environment variable.
2. **Figma** — Design collaboration. Endpoint: `https://mcp.figma.com/mcp`. Requires OAuth token.
3. **Playwright** — Visual QA. Command: `npx -y @playwright/mcp@latest`. No auth required.

### P2 — Medium Priority
4. **GitHub** — Issue tracking. Configure when GitHub integration is needed.

### P3 — Low / Future
5. Azure MCP — Only if Azure infrastructure adopted.
6. Blender — Only if 3D workflow needed.
7. Unreal Engine — Only if immersive/XR architecture explicitly requires it.

---

## SECURITY NOTES

- Never put secrets in source code, Git, or markdown.
- All API keys and tokens must be stored in environment variables.
- `.gitignore` should exclude local MCP config files with secrets.
- No secrets were found in the current repository.

---

## BLOCKERS

| Blocker | Impact | Resolution |
|---------|--------|------------|
| Stitch MCP not configured | 15 design skills unusable | Configure `https://stitch.googleapis.com/mcp` with API key |
| Figma MCP not configured | Design workflow incomplete | Configure `https://mcp.figma.com/mcp` with OAuth token |
| Playwright MCP not configured | No visual QA automation | Configure `npx -y @playwright/mcp@latest` |
| No MCP config file | No standard location for MCP settings | Create `.cline/mcp.json` or equivalent per Cline docs |

---

## COST SUMMARY

| Category | Count | Cost |
|----------|-------|------|
| Free (built-in) | 3 | $0 |
| Free (configurable) | 5 | $0 |
| Paid / Unknown future | 1 | PAYG / Unknown |
| Not required | 2 | $0 |

**Conclusion:** All required MCPs can be configured on free tiers.

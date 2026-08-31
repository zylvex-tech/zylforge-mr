# ZYLFORGE MCP INVENTORY

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr

---

## MCP CONFIGURATION STATUS

**No MCP configuration files found in repository.**
- No `.cline/` directory
- No `.clinerules` file
- No `.claude/` directory
- No MCP configuration in `.vscode/` (directory doesn't exist)
- No MCP configuration in package.json
- No MCP configuration in package-lock.json

---

## DISCOVERED MCP EVIDENCE

### TestSprite MCP
- **Location:** `testsprite_tests/tmp/mcp.log`
- **Status:** CONFIGURED BUT NOT CONNECTED
- **Evidence:** Log file exists, prior bootstrap logged
- **Tools Exposed:** None exposed in current session
- **Purpose:** Testing framework integration
- **Authentication:** TESTSPRITE_API_KEY present in environment
- **Cline Compatibility:** YES
- **Recommended Status:** KEEP - Useful for testing

---

## MCP SERVERS - INTEGRATION ASSESSMENT

### 1. FILESYSTEM
- **Source:** Built-in (Cascade)
- **Status:** AVAILABLE
- **Purpose:** Filesystem operations (read, write, list, search)
- **Authentication:** None required
- **Cost:** FREE
- **Maintenance:** Built-in
- **Cline Compatibility:** YES
- **Permissions:** Full filesystem access
- **Recommended Status:** CONNECTED (already available)

### 2. GIT
- **Source:** Built-in (Cascade)
- **Status:** AVAILABLE
- **Purpose:** Git operations (status, log, branch, commit)
- **Authentication:** None required (local repo)
- **Cost:** FREE
- **Maintenance:** Built-in
- **Cline Compatibility:** YES
- **Permissions:** Git repository access
- **Recommended Status:** CONNECTED (already available)

### 3. FIGMA
- **Source:** Official (https://developers.figma.com/docs/figma-mcp-server/)
- **Status:** NOT CONFIGURED
- **Purpose:** Design collaboration, components, variables, layout
- **Authentication:** Figma OAuth token required
- **Cost:** FREE (Figma free tier)
- **Maintenance:** Officially maintained
- **Cline Compatibility:** YES (VS Code supported)
- **Permissions:** Figma file access
- **Recommended Status:** CONFIGURE - High value for design workflow

### 4. GOOGLE STITCH
- **Source:** Official (https://github.com/google-labs-code/stitch-sdk)
- **Status:** NOT CONFIGURED
- **Purpose:** UI generation, design iteration, code-to-design workflows
- **Authentication:** Stitch API key required
- **Cost:** FREE (current)
- **Maintenance:** Officially maintained by Google Labs
- **Cline Compatibility:** YES (via MCP endpoint https://stitch.googleapis.com/mcp)
- **Permissions:** Stitch project access
- **Recommended Status:** CONFIGURE - Critical for ZylForge UI/UX workflow

### 5. PLAYWRIGHT
- **Source:** Microsoft MCP ecosystem
- **Status:** NOT CONFIGURED
- **Purpose:** Browser automation and testing
- **Authentication:** None required (local)
- **Cost:** FREE
- **Maintenance:** Officially maintained
- **Cline Compatibility:** YES
- **Permissions:** Browser automation
- **Recommended Status:** CONFIGURE - Important for UI testing and visual QA

### 6. GITHUB
- **Source:** Microsoft MCP ecosystem
- **Status:** NOT CONFIGURED
- **Purpose:** GitHub API integration (https://api.githubcopilot.com/mcp remote server)
- **Authentication:** GitHub token required
- **Cost:** FREE
- **Maintenance:** Officially maintained
- **Cline Compatibility:** YES
- **Permissions:** GitHub repository access
- **Recommended Status:** CONFIGURE - Useful for issue tracking and collaboration

### 7. AZURE MCP
- **Source:** Microsoft MCP ecosystem
- **Status:** NOT CONFIGURED
- **Purpose:** 48+ Azure services (Storage, KeyVault, Cosmos, SQL, etc.)
- **Authentication:** Azure credentials required
- **Cost:** PAYG (Azure services)
- **Maintenance:** Officially maintained
- **Cline Compatibility:** YES
- **Permissions:** Azure resource access
- **Recommended Status:** FUTURE - Not needed for current ZylForge architecture

### 8. WEB/DOCUMENTATION
- **Source:** Built-in (Cascade)
- **Status:** AVAILABLE
- **Purpose:** Web search, URL retrieval, documentation access
- **Authentication:** None required
- **Cost:** FREE
- **Maintenance:** Built-in
- **Cline Compatibility:** YES
- **Permissions:** Internet access
- **Recommended Status:** CONNECTED (already available)

### 9. BLENDER
- **Source:** Community (would need research)
- **Status:** NOT CONFIGURED
- **Purpose:** 3D modeling integration
- **Authentication:** None required (local)
- **Cost:** FREE
- **Maintenance:** Community maintained
- **Cline Compatibility:** UNKNOWN
- **Permissions:** Local Blender access
- **Recommended Status:** FUTURE - Not needed for current phase

### 10. UNREAL ENGINE
- **Source:** Epic Games (would need research)
- **Status:** NOT CONFIGURED
- **Purpose:** Real-time rendering, immersive experiences
- **Authentication:** Unreal Engine credentials
- **Cost:** FREE (Unreal Engine)
- **Maintenance:** Officially maintained
- **Cline Compatibility:** UNKNOWN
- **Permissions:** Unreal Engine project access
- **Recommended Status:** FUTURE OPTIONAL - Per architecture decision

---

## MCP CONFIGURATION FILES

### Standard MCP Configuration Locations (ALL ABSENT)
- `.cline/mcp.json` - Not found
- `.clinerules` - Not found
- `.claude/mcp.json` - Not found
- `package.json` (MCP config section) - Not found
- `.vscode/settings.json` - Not found (.vscode directory doesn't exist)

### TestSprite Configuration
- `testsprite_tests/tmp/config.json` - Present (TestSprite-specific)
- `testsprite_tests/tmp/mcp.log` - Present (TestSprite MCP log)

---

## MCP TOOL REGISTRY

| MCP Server | Source | Status | Priority | Cost | Authentication |
|------------|--------|--------|----------|------|----------------|
| Filesystem | Built-in | AVAILABLE | 1 | FREE | None |
| Git | Built-in | AVAILABLE | 2 | FREE | None |
| Web/Documentation | Built-in | AVAILABLE | 3 | FREE | None |
| TestSprite | Community | CONFIGURED BUT NOT CONNECTED | 4 | FREE | API Key |
| Figma | Official | NOT CONFIGURED | 5 | FREE | OAuth Token |
| Google Stitch | Official | NOT CONFIGURED | 6 | FREE | API Key |
| Playwright | Microsoft | NOT CONFIGURED | 7 | FREE | None |
| GitHub | Microsoft | NOT CONFIGURED | 8 | FREE | GitHub Token |
| Azure MCP | Microsoft | NOT CONFIGURED | 9 | PAYG | Azure Credentials |
| Blender | Community | NOT CONFIGURED | 10 | FREE | None |
| Unreal Engine | Epic | NOT CONFIGURED | 11 | FREE | UE Credentials |

---

## MCP STRATEGY RECOMMENDATIONS

### IMMEDIATE PHASE (NOW)
1. **Filesystem** - Already available, no action needed
2. **Git** - Already available, no action needed
3. **Web/Documentation** - Already available, no action needed
4. **TestSprite** - Already configured, verify connection

### HIGH PRIORITY (NEXT)
5. **Google Stitch** - Configure for UI/UX workflow (critical for design system)
6. **Figma** - Configure for design collaboration (complements Stitch)
7. **Playwright** - Configure for UI testing and visual QA

### MEDIUM PRIORITY (LATER)
8. **GitHub** - Configure for issue tracking and collaboration
9. **Blender** - Research and configure for 3D workflow integration

### LOW PRIORITY (FUTURE)
10. **Azure MCP** - Only if ZylForge adopts Azure infrastructure
11. **Unreal Engine** - Only if immersive/XR architecture requires it

---

## MCP CONFIGURATION REQUIREMENTS

### Google Stitch
- **Endpoint:** https://stitch.googleapis.com/mcp
- **Authentication:** Stitch API key
- **Configuration:** Add to MCP config file
- **Permissions:** Stitch project access
- **Security:** Store API key in environment variables, not in source control

### Figma
- **Endpoint:** https://mcp.figma.com/mcp (remote server)
- **Authentication:** Figma OAuth token
- **Configuration:** Add to MCP config file
- **Permissions:** Figma file access
- **Security:** Store OAuth token in environment variables

### Playwright
- **Transport:** Local (stdio)
- **Authentication:** None required
- **Configuration:** Add to MCP config file
- **Permissions:** Browser automation
- **Security:** No sensitive data required

---

## SECURITY CONSIDERATIONS

### API Keys and Secrets
- **Never commit API keys** to source control
- **Use environment variables** for all credentials
- **Add to .gitignore** any local configuration files with secrets
- **Document required environment variables** in project documentation

### MCP Server Trust
- **Prefer official MCP servers** (Figma, Stitch, Microsoft)
- **Research community servers** before integration
- **Verify maintenance status** and update frequency
- **Check license terms** and usage limits

### Permissions
- **Principle of least privilege** for MCP server access
- **Review requested permissions** before configuration
- **Audit MCP server capabilities** regularly

---

## MCP INTEGRATION BLOCKERS

### Current Blockers
1. **No MCP configuration file** - Need to create `.cline/mcp.json` or equivalent
2. **Stitch MCP not connected** - 15 Stitch skills require Stitch MCP
3. **Figma MCP not configured** - Design workflow incomplete
4. **No MCP configuration documentation** - Need to document setup process

### Required Actions
1. Create MCP configuration file structure
2. Configure Stitch MCP with API key
3. Configure Figma MCP with OAuth token
4. Document MCP setup process for developers
5. Add environment variable documentation

---

## MCP SKILL DEPENDENCIES

### Skills Requiring Stitch MCP
- code-to-design
- design-md
- enhance-prompt
- extract-design-md
- extract-static-html
- generate-design
- manage-design-system
- react-components
- react-native
- react-vite-dashboard
- remotion
- stitch-loop
- taste-design
- upload-to-stitch

**Total:** 15 skills unusable without Stitch MCP connection

### Skills Requiring Other MCP
- github-issue-creator (GitHub MCP)
- entra-agent-id (Microsoft/Azure MCP)
- applicationinsights-web-ts (Azure MCP)

---

## RECOMMENDED MCP CONFIGURATION ORDER

1. **Create MCP configuration file** - `.cline/mcp.json` or equivalent
2. **Configure TestSprite** - Verify existing connection works
3. **Configure Stitch MCP** - Critical for 15 design skills
4. **Configure Figma MCP** - Complement Stitch workflow
5. **Configure Playwright** - Enable UI testing
6. **Configure GitHub MCP** - Enable issue tracking
7. **Document setup** - Create developer setup guide

---

## COST ANALYSIS

### FREE MCP Servers
- Filesystem (built-in)
- Git (built-in)
- Web/Documentation (built-in)
- TestSprite (free tier)
- Figma (free tier)
- Google Stitch (currently free)
- Playwright (free)
- GitHub (free tier)
- Blender (free)
- Unreal Engine (free)

### PAID MCP Servers
- Azure MCP (PAYG - Azure services)

**Conclusion:** All high-priority MCP servers are free. No immediate cost concerns.

---

## MAINTENANCE CONSIDERATIONS

### Official MCP Servers (High Confidence)
- Figma (official)
- Google Stitch (Google Labs)
- Microsoft MCP ecosystem (official)
- Playwright (Microsoft)

### Community MCP Servers (Medium Confidence)
- TestSprite (community)
- Blender (would need research)
- Unreal Engine (would need research)

### Built-in MCP Servers (No Maintenance)
- Filesystem
- Git
- Web/Documentation

---

## FINAL MCP STATUS SUMMARY

| Category | Count | Status |
|----------|-------|--------|
| Available (Built-in) | 3 | CONNECTED |
| Configured but Not Connected | 1 | VERIFY |
| Not Configured (High Priority) | 3 | CONFIGURE |
| Not Configured (Medium Priority) | 1 | CONFIGURE LATER |
| Not Configured (Low Priority) | 3 | FUTURE |
| **TOTAL** | **11** | **6 require action** |

**Critical Path:** Configure Stitch MCP → Enables 15 design skills → Enables UI/UX workflow

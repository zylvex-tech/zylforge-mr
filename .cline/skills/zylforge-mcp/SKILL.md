# ZylForge MCP Skill

**Purpose:** Implement and maintain ZylForge MCP (Model Context Protocol) integration strategy and configuration.

## MCP Principles

**Security-First:**
- Never expose API keys
- Never commit secrets to Git
- Use environment variables
- Review permissions carefully
- Audit MCP server capabilities

**Evidence-Driven:**
- Verify MCP availability before configuration
- Test MCP connectivity
- Validate MCP capabilities
- Document MCP status

**Progressive Integration:**
- Start with built-in MCP servers
- Add high-priority MCP servers
- Expand to medium-priority MCP servers
- Consider low-priority MCP servers when justified

## MCP Priority

**Immediate (NOW):**
1. Filesystem (built-in, available)
2. Git (built-in, available)
3. Web/Documentation (built-in, available)

**High Priority (NEXT):**
4. Google Stitch - Critical for 15 design skills
5. Figma - Design collaboration
6. Playwright - Browser automation and testing

**Medium Priority (LATER):**
7. GitHub - Issue tracking and collaboration

**Low Priority (FUTURE):**
8. Azure MCP - Only if ZylForge adopts Azure infrastructure
9. Blender - 3D workflow integration
10. Unreal Engine - Only if immersive/XR architecture requires it

## MCP Configuration

**Configuration File:**
- Create MCP configuration file (.cline/mcp.json or equivalent)
- Document required environment variables
- Document authentication requirements
- Document permissions

**Security Considerations:**
- API keys in environment variables only
- Never commit secrets to Git
- Review requested permissions
- Audit MCP server capabilities
- Principle of least privilege

## MCP Candidates

**Filesystem:**
- Purpose: Filesystem operations
- Status: Built-in, available
- Cost: Free
- Authentication: None
- Permissions: Filesystem access
- Recommendation: Use immediately

**Git:**
- Purpose: Git operations
- Status: Built-in, available
- Cost: Free
- Authentication: Git credentials
- Permissions: Repository access
- Recommendation: Use immediately

**Web/Documentation:**
- Purpose: Web search, URL retrieval
- Status: Built-in, available
- Cost: Free
- Authentication: None
- Permissions: Network access
- Recommendation: Use immediately

**Google Stitch:**
- Purpose: Design generation and management
- Status: Not configured
- Cost: Free tier available
- Authentication: Stitch API key
- Permissions: Design API access
- Recommendation: Configure immediately (enables 15 design skills)

**Figma:**
- Purpose: Design collaboration
- Status: Not configured
- Cost: Free tier available
- Authentication: Figma OAuth token
- Permissions: Design API access
- Recommendation: Configure immediately

**Playwright:**
- Purpose: Browser automation and testing
- Status: Not configured
- Cost: Free
- Authentication: None
- Permissions: Browser control
- Recommendation: Configure immediately

**GitHub:**
- Purpose: Issue tracking and collaboration
- Status: Not configured
- Cost: Free
- Authentication: GitHub token
- Permissions: Repository access
- Recommendation: Configure when needed

**Azure MCP:**
- Purpose: Azure services integration
- Status: Not configured
- Cost: Paid
- Authentication: Azure credentials
- Permissions: Azure resource access
- Recommendation: Configure only if Azure infrastructure adopted

**Blender:**
- Purpose: 3D workflow integration
- Status: Not configured
- Cost: Free
- Authentication: None
- Permissions: Blender API access
- Recommendation: Configure when 3D workflow needed

**Unreal Engine:**
- Purpose: Immersive/XR integration
- Status: Not configured
- Cost: Paid
- Authentication: Unreal credentials
- Permissions: Unreal API access
- Recommendation: Configure only if XR architecture requires it

## MCP Implementation Plan

**Phase 1: Built-in MCP Servers**
- Verify Filesystem MCP availability
- Verify Git MCP availability
- Verify Web/Documentation MCP availability
- Document built-in MCP capabilities

**Phase 2: High-Priority MCP Servers**
- Configure Google Stitch MCP
- Configure Figma MCP
- Configure Playwright MCP
- Test MCP connectivity
- Document MCP capabilities

**Phase 3: Medium-Priority MCP Servers**
- Configure GitHub MCP when needed
- Test MCP connectivity
- Document MCP capabilities

**Phase 4: Low-Priority MCP Servers**
- Evaluate Azure MCP if Azure infrastructure adopted
- Configure Blender MCP if 3D workflow needed
- Configure Unreal Engine MCP if XR architecture requires it
- Test MCP connectivity
- Document MCP capabilities

## Usage

This skill should be invoked for:
- MCP configuration
- MCP security review
- MCP capability verification
- MCP integration planning
- MCP troubleshooting

## Dependencies

- zylforge-core (for evidence-driven development)
- MCP servers (various)
- Environment variables (for secrets)

## Examples

**MCP Configuration:**
1. Identify MCP server requirements
2. Check MCP availability
3. Review security considerations
4. Configure MCP server
5. Test MCP connectivity
6. Document MCP capabilities

**MCP Security Review:**
1. Review MCP server permissions
2. Check authentication requirements
3. Verify API key handling
4. Audit MCP capabilities
5. Document security considerations

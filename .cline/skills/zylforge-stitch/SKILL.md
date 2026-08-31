# ZylForge Stitch Skill

**Purpose:** Implement and maintain ZylForge integration with Google Stitch for design generation and management.

## Stitch Integration

**Official Resources:**
- Google Stitch Skills: https://github.com/google-labs-code/stitch-skills
- Google Stitch SDK: https://github.com/google-labs-code/stitch-sdk

**Purpose:**
- Design generation from text prompts
- Design editing with design system tokens
- Design variant creation
- Design system integration

## Stitch Workflow

**Design Generation:**
1. Research → Design brief
2. Stitch → Design generation
3. Critique → Design system refinement
4. Design system → Component implementation
5. Visual QA → Design verification

**Design Editing:**
1. Select design to edit
2. Apply design system tokens
3. Generate design variants
4. Review and refine
5. Export for implementation

## Stitch Configuration

**MCP Server:**
- Server: https://stitch.googleapis.com/mcp
- Authentication: Stitch API key
- Configuration: Add to MCP config file

**Security Considerations:**
- API key in environment variables only
- Never commit API key to Git
- Review Stitch permissions
- Audit Stitch capabilities

## Stitch Skills Integration

**Current Skills:**
- 15 OpenCode/Stitch skills available
- Skills require Stitch MCP connection
- Skills currently blocked by missing Stitch configuration

**Skill Categories:**
- Design workflow skills
- Design system skills
- Component generation skills
- Design editing skills

## Design System Integration

**ZylForge Design System:**
- Background: #0b0e14
- Accent: #00b4d8
- Primary text: #ffffff
- Secondary text: #94a3b8
- Typography: Inter

**Stitch Integration:**
- Provide design system tokens to Stitch
- Generate designs compliant with ZylForge design system
- Critique generated designs against ZylForge requirements
- Ensure engineering UI/UX patterns

## Usage

This skill should be invoked for:
- Stitch MCP configuration
- Design generation with Stitch
- Design editing with Stitch
- Design system integration with Stitch
- Design critique and refinement

## Dependencies

- zylforge-core (for evidence-driven development)
- zylforge-design-system (for design system tokens)
- zylforge-uiux (for engineering UI/UX patterns)
- Stitch MCP (requires configuration)

## Examples

**Design Generation:**
1. Create design brief
2. Provide design system tokens
3. Generate design with Stitch
4. Critique against ZylForge requirements
5. Refine design
6. Export for implementation

**Design Editing:**
1. Select existing design
2. Apply design system tokens
3. Generate variants
4. Review and refine
5. Export for implementation

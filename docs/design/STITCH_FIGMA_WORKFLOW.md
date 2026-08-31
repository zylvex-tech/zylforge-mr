# ZYLFORGE STITCH + FIGMA WORKFLOW

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Document design pipeline using Stitch and Figma for ZylForge

---

## DESIGN PIPELINE PHILOSOPHY

**Research → UX Specification → Stitch/Figma → Design Review → Design System → Implementation → Visual QA**

**Design Principles:**
- Evidence-driven design
- ZylForge-specific design system compliance
- Engineering UI/UX patterns
- Professional desktop software aesthetics
- Validation-driven workflows

**Design Quality:**
- Critique generated designs against ZylForge requirements
- Ensure design system compliance
- Verify engineering UI/UX patterns
- Maintain professional aesthetics
- Avoid generic SaaS or cyberpunk themes

---

## OFFICIAL RESOURCES

### Stitch Resources

**Stitch Skills:** https://github.com/google-labs-code/stitch-skills
**Stitch SDK:** https://github.com/google-labs-code/stitch-sdk

**Purpose:** Design generation and management using Google Stitch

### Figma Resources

**Figma MCP Documentation:** https://developers.figma.com/docs/figma-mcp-server/

**Purpose:** Design collaboration and management using Figma

---

## DESIGN WORKFLOW

### PHASE 1: RESEARCH

**Purpose:** Gather requirements and context

**Activities:**
- Review ZylForge design system specification
- Review engineering workspace specification
- Review AI interaction specification
- Review education UX architecture
- Review institutional UX architecture
- Review navigation architecture
- Review UI state architecture

**Deliverables:**
- Design brief
- Requirements document
- Context documentation

**Tools:**
- Design system specification (DESIGN_SYSTEM_SPEC.md)
- Engineering workspace specification (ENGINEERING_WORKSPACE_SPEC.md)
- AI interaction specification (AI_INTERACTION_SPEC.md)
- Education UX architecture (EDUCATION_UX_ARCHITECTURE.md)
- Institutional UX architecture (INSTITUTIONAL_UX_ARCHITECTURE.md)
- Navigation architecture (NAVIGATION_ARCHITECTURE.md)
- UI state architecture (UI_STATE_ARCHITECTURE.md)

---

### PHASE 2: UX SPECIFICATION

**Purpose:** Create detailed UX specifications

**Activities:**
- Define user flows
- Define screen layouts
- Define component requirements
- Define interaction patterns
- Define accessibility requirements
- Define responsive behavior

**Deliverables:**
- UX specification document
- Wireframes
- User flow diagrams
- Component specifications

**Tools:**
- Figma (for wireframes)
- Design documentation

---

### PHASE 3: STITCH/FIGMA

**Purpose:** Generate and refine designs using Stitch and Figma

**Activities:**
- Generate designs using Stitch
- Refine designs in Figma
- Apply design system tokens
- Create component library
- Document design patterns

**Deliverables:**
- High-fidelity designs
- Component library
- Design system documentation
- Design tokens

**Tools:**
- Stitch (for design generation)
- Figma (for design collaboration and refinement)
- Design system specification (for compliance)

---

### PHASE 4: DESIGN REVIEW

**Purpose:** Critique and validate designs against ZylForge requirements

**Activities:**
- Review designs against design system specification
- Verify engineering UI/UX patterns
- Check accessibility compliance
- Validate professional aesthetics
- Ensure no generic SaaS or cyberpunk themes

**Deliverables:**
- Design review report
- Design feedback
- Design revisions
- Approved designs

**Tools:**
- Design system specification (DESIGN_SYSTEM_SPEC.md)
- zylforge-uiux skill (for engineering UI/UX patterns)
- zylforge-design-system skill (for design system compliance)

---

### PHASE 5: DESIGN SYSTEM

**Purpose:** Integrate designs into ZylForge design system

**Activities:**
- Extract design tokens from designs
- Update design system specification
- Create component specifications
- Document design patterns
- Maintain design consistency

**Deliverables:**
- Updated design system specification
- Component specifications
- Design pattern documentation
- Design tokens

**Tools:**
- Design system specification (DESIGN_SYSTEM_SPEC.md)
- Component specifications
- Design pattern documentation

---

### PHASE 6: IMPLEMENTATION

**Purpose:** Implement designs in code

**Activities:**
- Implement components using design tokens
- Implement layouts using design patterns
- Implement interactions using UX specifications
- Implement accessibility features
- Implement responsive behavior

**Deliverables:**
- Implemented components
- Implemented layouts
- Implemented interactions
- Accessibility features
- Responsive behavior

**Tools:**
- React (frontend framework)
- Design tokens (CSS variables)
- Component library (shadcn/ui or custom)
- Accessibility tools (axe-core)

---

### PHASE 7: VISUAL QA

**Purpose:** Verify implementation matches designs

**Activities:**
- Visual regression testing
- Design system compliance testing
- Accessibility testing
- Responsive testing
- Cross-browser testing

**Deliverables:**
- Visual QA report
- Design compliance report
- Accessibility report
- Responsive report
- Cross-browser report

**Tools:**
- Playwright (for visual regression testing)
- axe-core (for accessibility testing)
- Design system specification (for compliance testing)

---

## STITCH WORKFLOW

### STITCH DESIGN GENERATION

**Purpose:** Generate designs using Stitch

**Activities:**
1. Create design brief
2. Provide design system tokens to Stitch
3. Generate design with Stitch
4. Critique against ZylForge requirements
5. Refine design
6. Export for implementation

**Stitch Integration:**
- Provide design system tokens (colors, typography, spacing, radius, borders, elevation)
- Provide engineering UI/UX patterns
- Provide component requirements
- Critique generated designs
- Ensure professional aesthetics

**Design System Tokens:**
- Background: #0b0e14
- Accent: #00b4d8 (use sparingly)
- Primary text: #ffffff
- Secondary text: #94a3b8
- Typography: Inter (UI), JetBrains Mono (code, measurements)

**Engineering UI/UX Patterns:**
- Precision-focused interface
- Engineering data density
- Validation-driven workflows
- Professional desktop software patterns
- Context-aware AI assistance

**Anti-Patterns to Avoid:**
- Generic SaaS dashboard aesthetics
- Consumer-focused UI patterns
- Overly playful or casual design
- Cyberpunk or sci-fi visual themes
- Chatbot-only AI interfaces

---

## FIGMA WORKFLOW

### FIGMA DESIGN COLLABORATION

**Purpose:** Collaborate on designs using Figma

**Activities:**
1. Import designs from Stitch (if applicable)
2. Create design system in Figma
3. Create component library
4. Collaborate with team
5. Review and iterate
6. Export for implementation

**Figma Integration:**
- Create design system file
- Create component library
- Document design patterns
- Collaborate with team
- Version control
- Design handoff

**Design System in Figma:**
- Color palette
- Typography scale
- Spacing scale
- Radius scale
- Border scale
- Elevation scale
- Component library
- Design patterns

---

## DESIGN CRITIQUE

### CRITIQUE CHECKLIST

**Design System Compliance:**
- [ ] Uses specified colors (background #0b0e14, accent #00b4d8, primary text #ffffff, secondary text #94a3b8)
- [ ] Uses specified typography (Inter for UI, JetBrains Mono for code)
- [ ] Uses semantic design tokens
- [ ] Avoids hard-coded colors
- [ ] Uses accent color sparingly

**Engineering UI/UX Patterns:**
- [ ] Precision-focused interface
- [ ] Engineering data density
- [ ] Validation-driven workflows
- [ ] Professional desktop software patterns
- [ ] Context-aware AI assistance

**Anti-Patterns:**
- [ ] Avoids generic SaaS dashboard aesthetics
- [ ] Avoids consumer-focused UI patterns
- [ ] Avoids overly playful or casual design
- [ ] Avoids cyberpunk or sci-fi visual themes
- [ ] Avoids chatbot-only AI interfaces

**Accessibility:**
- [ ] WCAG 2.1 AA compliance
- [ ] Sufficient color contrast
- [ ] Keyboard navigation
- [ ] Screen reader support
- [ ] Focus indicators

---

## DESIGN HANDOFF

### HANDOFF DELIVERABLES

**Design Files:**
- Figma design file
- Component library
- Design tokens
- Design patterns

**Documentation:**
- Design system specification
- Component specifications
- Design pattern documentation
- Accessibility documentation

**Implementation Assets:**
- Design tokens (CSS variables)
- Component specifications
- Design patterns
- Accessibility requirements

---

## MCP CONFIGURATION

### STITCH MCP

**Configuration:**
- MCP server: https://stitch.googleapis.com/mcp
- Authentication: Stitch API key (environment variable)
- Permissions: Design API access
- Security: API key in environment variables only

**Status:** NOT CONFIGURED
**Priority:** NEXT (High)
**Blocks:** 15 OpenCode/Stitch skills

### FIGMA MCP

**Configuration:**
- MCP server: Figma MCP server
- Authentication: Figma OAuth token (environment variable)
- Permissions: Design API access
- Security: OAuth token in environment variables only

**Status:** NOT CONFIGURED
**Priority:** NEXT (High)

---

## NEXT STEPS

1. **Configure Stitch MCP:** Configure Stitch MCP for design generation
2. **Configure Figma MCP:** Configure Figma MCP for design collaboration
3. **Create Design Brief:** Create design brief for first design task
4. **Generate Design with Stitch:** Generate first design using Stitch
5. **Critique Design:** Critique design against ZylForge requirements
6. **Refine Design in Figma:** Refine design in Figma
7. **Create Component Library:** Create component library in Figma
8. **Implement Design:** Implement design in code
9. **Visual QA:** Perform visual QA on implementation
10. **Iterate:** Iterate based on feedback

---

## CONCLUSION

The ZylForge Stitch + Figma workflow is defined as a 7-phase pipeline: Research → UX Specification → Stitch/Figma → Design Review → Design System → Implementation → Visual QA. The workflow emphasizes evidence-driven design, ZylForge-specific design system compliance, engineering UI/UX patterns, and professional desktop software aesthetics. Stitch is used for design generation with design system tokens and engineering patterns, while Figma is used for design collaboration and refinement. All designs are critiqued against ZylForge requirements before implementation, ensuring design system compliance and avoiding generic SaaS or cyberpunk themes.

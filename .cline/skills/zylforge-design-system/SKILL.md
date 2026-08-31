# ZylForge Design System Skill

**Purpose:** Enforce ZylForge visual identity and design system compliance across all UI components.

## Visual Identity

**Colors:**
- Background: #0b0e14
- Accent: #00b4d8 (use sparingly, not everywhere)
- Primary text: #ffffff
- Secondary text: #94a3b8

**Typography:**
- Inter for UI text
- JetBrains Mono for code, measurements

## Design Token Philosophy

**Semantic Design Tokens:**
- Use semantic tokens, not hard-coded colors
- Define tokens for: colors, typography, spacing, radius, borders, elevation, shadows, transitions
- Enable theme switching (dark/light)
- Support engineering-specific states

**Accent Color Usage:**
- Use accent color sparingly
- Do not use accent color everywhere
- Reserve for: primary actions, active states, important indicators
- Use semantic tokens for state-specific colors

## Engineering States

**Validation States:**
- Valid (success)
- Invalid (error)
- Warning (warning)
- Info (information)

**Interaction States:**
- Disabled
- Loading
- Selection
- Focus
- Hover
- Active

**System States:**
- Read-only
- Locked
- Permission denied
- Future/unavailable
- Backend not connected
- Coming soon
- Preview only

**Error States:**
- Error
- Critical error
- Recovery required

## Component Guidelines

**Typography:**
- Use Inter for body text, headings, labels
- Use JetBrains Mono for code, measurements, technical data
- Maintain appropriate hierarchy and contrast
- Ensure readability in dark environment

**Spacing:**
- Use consistent spacing tokens
- Maintain appropriate whitespace for engineering data density
- Balance information density with readability

**Borders and Radius:**
- Use consistent border radius tokens
- Maintain professional appearance
- Avoid overly rounded corners for engineering applications

**Elevation and Shadows:**
- Use subtle elevation for depth
- Maintain professional appearance
- Avoid excessive shadows

**Icons:**
- Use consistent icon set (Lucide recommended)
- Maintain appropriate sizing
- Ensure visibility in dark environment

## Component Categories

**Layout Components:**
- Containers, grids, panels
- Application shell
- Navigation structures
- Toolbars
- Status bars

**Typography Components:**
- Headings, body text, labels
- Code blocks
- Measurement displays
- Technical data displays

**Form Components:**
- Inputs, selects, dropdowns
- Buttons (primary, secondary, tertiary)
- Checkboxes, radio buttons
- Toggles, switches

**Data Display Components:**
- Tables, badges, metrics
- Cards, lists
- Charts, graphs
- Property inspectors

**Feedback Components:**
- Toasts, modals, alerts
- Notifications
- Progress indicators
- Loading states

**Navigation Components:**
- Menus, breadcrumbs, tabs
- Command palette
- Search interfaces
- Sidebar navigation

## Engineering-Specific Components

**Validation Indicators:**
- Validation status badges
- Error state indicators
- Warning state indicators
- Success state indicators

**Property Editors:**
- Numeric inputs with units
- Measurement displays
- Coordinate displays
- Parameter editors

**3D Viewport Components:**
- Viewport controls
- Camera controls
- Measurement tools
- Annotation tools

**AI Interface Components:**
- Intent input fields
- Proposal review panels
- Context indicators
- Tool execution displays

## Anti-Patterns

**AVOID:**
- Hard-coded colors throughout components
- Overuse of accent color
- Generic SaaS styling
- Consumer-focused aesthetics
- Cyberpunk visual themes
- Inconsistent spacing
- Inconsistent typography
- Missing accessibility attributes

**INSTEAD:**
- Use semantic design tokens
- Use accent color sparingly
- Professional engineering aesthetics
- Industrial design language
- Precision-focused design
- Consistent spacing tokens
- Consistent typography tokens
- Full accessibility compliance

## Accessibility

**WCAG 2.1 AA Compliance:**
- Sufficient color contrast
- Keyboard navigation
- Screen reader support
- Focus indicators
- ARIA attributes
- Semantic HTML

**Engineering-Specific Accessibility:**
- Screen reader support for engineering data
- Keyboard shortcuts for common engineering workflows
- High contrast mode support
- Text scaling support

## Usage

This skill should be invoked for:
- Design system compliance checks
- Component design reviews
- Visual design decisions
- Token usage verification
- Accessibility compliance checks

## Dependencies

- zylforge-core (for evidence-driven development)
- zylforge-uiux (for engineering UI/UX principles)
- ZylForge visual identity specification

## Examples

**Component Design:**
1. Use semantic design tokens for all styling
2. Apply appropriate engineering states
3. Ensure accessibility compliance
4. Verify design system compliance
5. Test in dark environment

**Token Usage:**
1. Use semantic tokens instead of hard-coded values
2. Apply appropriate state tokens
3. Maintain consistency across components
4. Enable theme switching support
5. Document token usage

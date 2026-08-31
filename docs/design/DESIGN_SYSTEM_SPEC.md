# ZYLFORGE DESIGN SYSTEM SPECIFICATION

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Define ZylForge visual identity, design tokens, and component specifications

---

## VISUAL IDENTITY

### Colors

**Background Colors:**
- Background Primary: #0b0e14 (dark background)
- Background Secondary: #151922 (secondary background)
- Background Tertiary: #1e2433 (tertiary background)

**Accent Colors:**
- Accent Primary: #00b4d8 (engineering blue)
- Accent Secondary: #0ea5e9 (secondary blue)
- Accent Tertiary: #38bdf8 (tertiary blue)

**Text Colors:**
- Text Primary: #ffffff (primary text)
- Text Secondary: #94a3b8 (secondary text)
- Text Tertiary: #64748b (tertiary text)
- Text Muted: #475569 (muted text)

**Semantic Colors:**
- Success: #10b981 (green)
- Warning: #f59e0b (amber)
- Error: #ef4444 (red)
- Info: #3b82f6 (blue)

### Typography

**Font Families:**
- Sans: Inter (UI text, headings, body)
- Mono: JetBrains Mono (code, measurements, technical data)

**Font Sizes:**
- XS: 0.75rem (12px)
- SM: 0.875rem (14px)
- Base: 1rem (16px)
- LG: 1.125rem (18px)
- XL: 1.25rem (20px)
- 2XL: 1.5rem (24px)
- 3XL: 1.875rem (30px)
- 4XL: 2.25rem (36px)

**Font Weights:**
- Light: 300
- Normal: 400
- Medium: 500
- Semibold: 600
- Bold: 700

**Line Heights:**
- Tight: 1.25
- Normal: 1.5
- Relaxed: 1.75

### Spacing

**Spacing Scale:**
- 0: 0
- 1: 0.25rem (4px)
- 2: 0.5rem (8px)
- 3: 0.75rem (12px)
- 4: 1rem (16px)
- 5: 1.25rem (20px)
- 6: 1.5rem (24px)
- 8: 2rem (32px)
- 10: 2.5rem (40px)
- 12: 3rem (48px)
- 16: 4rem (64px)
- 20: 5rem (80px)
- 24: 6rem (96px)

### Border Radius

**Radius Scale:**
- None: 0
- SM: 0.125rem (2px)
- Base: 0.25rem (4px)
- MD: 0.375rem (6px)
- LG: 0.5rem (8px)
- XL: 0.75rem (12px)
- 2XL: 1rem (16px)
- Full: 9999px

### Borders

**Border Widths:**
- Hairline: 1px
- Thin: 2px
- Base: 3px
- Thick: 4px

**Border Colors:**
- Border Default: #334155
- Border Light: #475569
- Border Dark: #1e293b

### Elevation

**Shadows:**
- SM: 0 1px 2px 0 rgba(0, 0, 0, 0.05)
- Base: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)
- MD: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)
- LG: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)
- XL: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)

---

## DESIGN TOKENS

### Color Tokens

```css
--color-background-primary: #0b0e14;
--color-background-secondary: #151922;
--color-background-tertiary: #1e2433;
--color-accent-primary: #00b4d8;
--color-accent-secondary: #0ea5e9;
--color-accent-tertiary: #38bdf8;
--color-text-primary: #ffffff;
--color-text-secondary: #94a3b8;
--color-text-tertiary: #64748b;
--color-text-muted: #475569;
--color-success: #10b981;
--color-warning: #f59e0b;
--color-error: #ef4444;
--color-info: #3b82f6;
```

### Typography Tokens

```css
--font-sans: 'Inter', sans-serif;
--font-mono: 'JetBrains Mono', monospace;
--font-size-xs: 0.75rem;
--font-size-sm: 0.875rem;
--font-size-base: 1rem;
--font-size-lg: 1.125rem;
--font-size-xl: 1.25rem;
--font-size-2xl: 1.5rem;
--font-size-3xl: 1.875rem;
--font-size-4xl: 2.25rem;
--font-weight-light: 300;
--font-weight-normal: 400;
--font-weight-medium: 500;
--font-weight-semibold: 600;
--font-weight-bold: 700;
--line-height-tight: 1.25;
--line-height-normal: 1.5;
--line-height-relaxed: 1.75;
```

### Spacing Tokens

```css
--spacing-0: 0;
--spacing-1: 0.25rem;
--spacing-2: 0.5rem;
--spacing-3: 0.75rem;
--spacing-4: 1rem;
--spacing-5: 1.25rem;
--spacing-6: 1.5rem;
--spacing-8: 2rem;
--spacing-10: 2.5rem;
--spacing-12: 3rem;
--spacing-16: 4rem;
--spacing-20: 5rem;
--spacing-24: 6rem;
```

### Radius Tokens

```css
--radius-none: 0;
--radius-sm: 0.125rem;
--radius-base: 0.25rem;
--radius-md: 0.375rem;
--radius-lg: 0.5rem;
--radius-xl: 0.75rem;
--radius-2xl: 1rem;
--radius-full: 9999px;
```

### Border Tokens

```css
--border-width-hairline: 1px;
--border-width-thin: 2px;
--border-width-base: 3px;
--border-width-thick: 4px;
--border-color-default: #334155;
--border-color-light: #475569;
--border-color-dark: #1e293b;
```

### Shadow Tokens

```css
--shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
--shadow-base: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1);
--shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
--shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);
--shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
```

---

## ENGINEERING STATES

### Validation States

**Valid (Success):**
- Color: #10b981 (green)
- Icon: Checkmark
- Text: "Valid"
- Usage: Geometry validation passed, constraint satisfied

**Invalid (Error):**
- Color: #ef4444 (red)
- Icon: X mark
- Text: "Invalid"
- Usage: Geometry validation failed, constraint violated

**Warning:**
- Color: #f59e0b (amber)
- Icon: Warning triangle
- Text: "Warning"
- Usage: Potential issue, non-critical validation issue

**Info:**
- Color: #3b82f6 (blue)
- Icon: Info circle
- Text: "Info"
- Usage: Informational message, guidance

### Interaction States

**Disabled:**
- Color: #475569 (muted text)
- Opacity: 0.5
- Cursor: not-allowed
- Usage: Component not available

**Loading:**
- Color: #00b4d8 (accent)
- Animation: Spinner
- Text: "Loading..."
- Usage: Component loading data

**Selection:**
- Background: #00b4d8 (accent)
- Text: #ffffff (white)
- Usage: Selected item, active state

**Focus:**
- Border: #00b4d8 (accent)
- Ring: 2px solid #00b4d8
- Usage: Component has focus

**Hover:**
- Background: #151922 (secondary background)
- Usage: Mouse hover over component

**Active:**
- Background: #00b4d8 (accent)
- Text: #ffffff (white)
- Usage: Component is active/pressed

### System States

**Read-Only:**
- Border: #475569 (muted)
- Background: #1e2433 (tertiary background)
- Cursor: default
- Usage: Component is read-only

**Locked:**
- Icon: Lock
- Color: #f59e0b (warning)
- Text: "Locked"
- Usage: Component is locked, cannot be modified

**Permission Denied:**
- Icon: Lock
- Color: #ef4444 (error)
- Text: "Permission Denied"
- Usage: User lacks permission

**Future/Unavailable:**
- Color: #64748b (tertiary text)
- Text: "Coming Soon" or "Not Available"
- Usage: Feature not yet implemented

**Backend Not Connected:**
- Color: #f59e0b (warning)
- Text: "Backend Not Connected"
- Usage: Backend service unavailable

**Preview Only:**
- Color: #3b82f6 (info)
- Text: "Preview Only"
- Usage: Feature in preview mode

### Error States

**Error:**
- Color: #ef4444 (red)
- Icon: Error icon
- Text: "Error"
- Usage: General error state

**Critical Error:**
- Color: #ef4444 (red)
- Icon: Critical error icon
- Text: "Critical Error"
- Usage: Critical system error

**Recovery Required:**
- Color: #f59e0b (warning)
- Text: "Recovery Required"
- Usage: User action required to recover

---

## COMPONENT SPECIFICATIONS

### Layout Components

**Container:**
- Max width: 100%
- Padding: spacing-4
- Background: background-primary
- Border: none
- Radius: none

**Grid:**
- Columns: 12
- Gap: spacing-4
- Responsive: Yes
- Mobile: 1 column
- Tablet: 6 columns
- Desktop: 12 columns

**Panel:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-4
- Shadow: shadow-base

**Card:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-md
- Padding: spacing-4
- Shadow: shadow-sm

### Typography Components

**Heading:**
- Font: font-sans
- Weight: font-weight-semibold
- Color: text-primary
- Line height: line-height-tight
- Sizes: font-size-2xl to font-size-4xl

**Body:**
- Font: font-sans
- Weight: font-weight-normal
- Color: text-primary
- Line height: line-height-normal
- Size: font-size-base

**Code:**
- Font: font-mono
- Weight: font-weight-normal
- Color: text-primary
- Background: background-tertiary
- Border: border-width-hairline border-color-default
- Radius: radius-sm
- Padding: spacing-2

**Measurement:**
- Font: font-mono
- Weight: font-weight-medium
- Color: accent-primary
- Size: font-size-sm

### Form Components

**Input:**
- Background: background-tertiary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-3
- Color: text-primary
- Focus: border-color-accent-primary
- Error: border-color-error

**Select:**
- Background: background-tertiary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-3
- Color: text-primary
- Focus: border-color-accent-primary

**Button (Primary):**
- Background: accent-primary
- Color: text-primary
- Border: none
- Radius: radius-base
- Padding: spacing-3 spacing-6
- Weight: font-weight-medium
- Hover: background-accent-secondary
- Active: background-accent-tertiary
- Disabled: background-muted, cursor-not-allowed

**Button (Secondary):**
- Background: transparent
- Color: accent-primary
- Border: border-width-hairline border-color-accent-primary
- Radius: radius-base
- Padding: spacing-3 spacing-6
- Weight: font-weight-medium
- Hover: background-secondary
- Active: background-tertiary
- Disabled: color-muted, cursor-not-allowed

**Checkbox:**
- Size: spacing-4
- Border: border-width-hairline border-color-default
- Radius: radius-sm
- Checked: background-accent-primary, border-accent-primary
- Focus: ring-accent-primary

**Radio:**
- Size: spacing-4
- Border: border-width-hairline border-color-default
- Radius: radius-full
- Checked: background-accent-primary, border-accent-primary
- Focus: ring-accent-primary

**Toggle:**
- Width: spacing-12
- Height: spacing-6
- Radius: radius-full
- Background: background-tertiary
- Border: border-width-hairline border-color-default
- On: background-accent-primary
- Focus: ring-accent-primary

### Data Display Components

**Table:**
- Background: background-primary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Header background: background-secondary
- Row hover: background-secondary
- Cell padding: spacing-3

**Badge:**
- Background: accent-primary
- Color: text-primary
- Radius: radius-full
- Padding: spacing-1 spacing-3
- Font size: font-size-xs
- Weight: font-weight-medium

**Metric:**
- Font: font-sans
- Weight: font-weight-semibold
- Color: text-primary
- Size: font-size-2xl
- Label: font-size-sm, color-text-secondary

**List:**
- Background: background-primary
- Border: none
- Radius: none
- Item padding: spacing-3
- Item hover: background-secondary

### Feedback Components

**Toast:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-md
- Padding: spacing-4
- Shadow: shadow-lg
- Success: border-color-success
- Error: border-color-error
- Warning: border-color-warning
- Info: border-color-info

**Modal:**
- Background: background-secondary
- Border: border-width-base border-color-default
- Radius: radius-lg
- Padding: spacing-6
- Shadow: shadow-xl
- Overlay: background-black, opacity-0.5

**Alert:**
- Background: background-tertiary
- Border: border-width-hairline
- Radius: radius-base
- Padding: spacing-4
- Success: border-color-success
- Error: border-color-error
- Warning: border-color-warning
- Info: border-color-info

**Progress Indicator:**
- Background: background-tertiary
- Border: none
- Radius: radius-full
- Height: spacing-2
- Fill: accent-primary
- Animation: progress

### Navigation Components

**Menu:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Item padding: spacing-3
- Item hover: background-tertiary
- Item active: background-accent-primary

**Breadcrumb:**
- Color: text-secondary
- Separator: "/"
- Active: color-text-primary
- Hover: color-accent-primary

**Tab:**
- Background: transparent
- Border: none
- Radius: radius-base
- Padding: spacing-3 spacing-6
- Active: border-bottom border-width-hairline border-color-accent-primary
- Hover: background-secondary

**Command Palette:**
- Background: background-secondary
- Border: border-width-base border-color-default
- Radius: radius-lg
- Padding: spacing-4
- Shadow: shadow-xl
- Input: background-tertiary

**Search:**
- Background: background-tertiary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-3
- Focus: border-color-accent-primary

**Sidebar:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Width: spacing-48
- Item padding: spacing-3
- Item hover: background-tertiary
- Item active: background-accent-primary

### Engineering-Specific Components

**Validation Indicator:**
- Size: spacing-3
- Radius: radius-full
- Valid: background-success
- Invalid: background-error
- Warning: background-warning
- Info: background-info

**Property Editor:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-4
- Label: font-size-sm, color-text-secondary
- Value: font-mono, color-text-primary

**Numeric Input:**
- Background: background-tertiary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-3
- Color: text-primary
- Unit: font-mono, color-text-secondary

**Coordinate Display:**
- Font: font-mono
- Color: accent-primary
- Size: font-size-sm
- Background: background-tertiary
- Border: border-width-hairline border-color-default
- Radius: radius-sm
- Padding: spacing-2

**Parameter Editor:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-4
- Label: font-size-sm, color-text-secondary
- Value: font-mono, color-text-primary
- Unit: font-mono, color-text-secondary

### 3D Viewport Components

**Viewport Controls:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-2
- Icon: color-text-primary
- Hover: background-tertiary

**Camera Controls:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-2
- Icon: color-text-primary
- Hover: background-tertiary

**Measurement Tools:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-2
- Icon: color-text-primary
- Hover: background-tertiary

**Annotation Tools:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-2
- Icon: color-text-primary
- Hover: background-tertiary

### AI Interface Components

**Intent Input:**
- Background: background-tertiary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-4
- Color: text-primary
- Placeholder: color-text-muted
- Focus: border-color-accent-primary

**Proposal Review:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-4
- Shadow: shadow-base

**Context Indicator:**
- Background: background-tertiary
- Border: border-width-hairline border-color-accent-primary
- Radius: radius-sm
- Padding: spacing-2
- Color: accent-primary
- Font size: font-size-xs

**Tool Execution:**
- Background: background-secondary
- Border: border-width-hairline border-color-default
- Radius: radius-base
- Padding: spacing-4
- Progress: accent-primary

**Validation Feedback:**
- Background: background-secondary
- Border: border-width-hairline
- Valid: border-color-success
- Invalid: border-color-error
- Warning: border-color-warning
- Radius: radius-base
- Padding: spacing-4

---

## ICONS

**Icon Set:** Lucide
**Icon Size:** spacing-4 (16px)
**Icon Color:** text-primary
**Icon Hover:** accent-primary

**Common Icons:**
- Checkmark (validation success)
- X mark (validation error)
- Warning triangle (warning)
- Info circle (info)
- Lock (locked/permission denied)
- Settings (settings)
- Menu (navigation)
- Search (search)
- Filter (filter)
- More (more options)

---

## ACCESSIBILITY

**WCAG 2.1 AA Compliance:**
- Color contrast ratio: 4.5:1 for normal text, 3:1 for large text
- Keyboard navigation: All interactive elements keyboard accessible
- Focus indicators: Visible focus indicators on all interactive elements
- Screen reader support: ARIA attributes on all interactive elements
- Text scaling: Text scales up to 200% without loss of content
- High contrast mode: Supports high contrast mode

**ARIA Attributes:**
- aria-label on all icon-only buttons
- aria-describedby on form inputs
- aria-live on dynamic content regions
- aria-expanded on expandable elements
- aria-selected on tab items
- role on custom interactive elements

**Keyboard Shortcuts:**
- Common engineering workflows keyboard accessible
- Custom keyboard shortcuts documented
- Keyboard shortcuts discoverable

---

## RESPONSIVE DESIGN

**Breakpoints:**
- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

**Mobile Strategy:**
- Single column layout
- Simplified navigation
- Touch-friendly targets (minimum 44px)
- Optimized for vertical scrolling

**Desktop Strategy:**
- Multi-column layout
- Hierarchical navigation
- Mouse-optimized interactions
- Optimized for horizontal and vertical scrolling

---

## ANIMATION

**Transitions:**
- Duration: 150ms (fast), 300ms (normal), 500ms (slow)
- Easing: ease-in-out
- Properties: opacity, transform, color

**Animations:**
- Fade in: opacity 0 → 1
- Fade out: opacity 1 → 0
- Slide up: transform translateY(10px) → translateY(0)
- Slide down: transform translateY(-10px) → translateY(0)
- Scale: transform scale(0.95) → scale(1)

**Animation Principles:**
- Subtle motion only
- No "cyberpunk" animations
- Professional animations only
- Performance-optimized (transform and opacity only)

---

## NEXT STEPS

1. **Implement Design Tokens:** Create CSS variables for all design tokens
2. **Create Component Library:** Implement components using design tokens
3. **Test Design System:** Test components against design system specification
4. **Document Usage:** Document component usage patterns
5. **Maintain Consistency:** Ensure all components follow design system

---

## CONCLUSION

The ZylForge design system is defined with specific colors, typography, spacing, radius, borders, elevation, and engineering states. The design system uses semantic design tokens rather than hard-coded colors, supports dark/light themes, and provides comprehensive component specifications for engineering-specific UI components. The design system enforces professional engineering aesthetics while supporting the full range of engineering states required for ZylForge's complex workflows.

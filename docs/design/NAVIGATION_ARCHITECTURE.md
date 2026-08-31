# ZYLFORGE NAVIGATION ARCHITECTURE

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Define hierarchical navigation structure for all 110 screens across TIER 0-7

---

## NAVIGATION PHILOSOPHY

**Hierarchical Navigation:**
- ZylForge → Domain → Sub-domain → Screen
- All tiers accessible through navigation
- Screens remain accessible even when backend not connected
- Command palette for discoverability
- Keyboard shortcuts for power users

**Navigation Principles:**
- Clear information hierarchy
- Discoverable navigation
- Keyboard-first navigation
- Context-aware navigation
- Permission-aware navigation

---

## NAVIGATION STRUCTURE

### TIER 0: PLATFORM FOUNDATION

**ZylForge → Workspace**
- Application shell
- Main navigation
- Project switcher
- Command palette
- Notifications
- User/account
- System status
- Help
- Onboarding
- Settings

**ZylForge → Public**
- Landing page
- Documentation
- Community

---

### TIER 1: CORE ENGINEERING

**ZylForge → Workspace → Engineering**
- Workspace (main engineering workspace)
- Project manager
- Geometry viewer
- Constraint editor
- Validation report
- Manufacturing feasibility
- Cost estimator
- Model tree
- Properties/inspector
- STEP workflows
- Geometry analysis
- Validation
- Watertightness
- Measurement
- Project management
- File management
- Engineering tools
- Export/import
- Engineering history

---

### TIER 2: AI ENGINEERING

**ZylForge → Workspace → AI**
- AI assistant
- Engineering copilot
- Intent interpretation
- AI actions
- Tool execution
- AI proposals
- Validation feedback
- Prompt/context management
- Model configuration
- AI history
- AI-generated engineering workflows

---

### TIER 3: EDUCATION

**ZylForge → Education**
- Education dashboard
- Institution management
- Faculty management
- Department management
- Program management
- Course management
- Class management
- Lesson editor
- Student dashboard
- Instructor dashboard
- Laboratory interface
- Assignment manager
- Assessment taker
- Portfolio viewer
- Competency tracker
- Certificate viewer
- AI tutor
- Learning analytics

**Education → Institution**
- Institution overview
- Organization structure
- Faculty list
- Department list
- Program list

**Education → Course**
- Course list
- Lesson list
- Assignment list
- Class list

**Education → Student**
- Enrolled courses
- Progress
- Deadlines
- Portfolio
- Competencies

**Education → Instructor**
- Teaching courses
- Student roster
- Grading queue
- Analytics

---

### TIER 4: INSTITUTIONAL

**ZylForge → Institution**
- Institution administration
- Organization management
- User management
- Role management
- Permission management
- Licensing
- Seat management
- Entitlement management
- Subscription management
- Institution settings
- Administration
- Usage analytics
- License management

**Institution → Organization**
- Faculty
- Departments
- Programs

**Institution → Users**
- User list
- Roles
- Permissions

**Institution → Licensing**
- Licenses
- Seats
- Entitlements
- Subscriptions

---

### TIER 5: COLLABORATION

**ZylForge → Collaboration**
- Teams
- Projects
- Shared workspaces
- Comments
- Annotations
- Reviews
- Approvals
- Activity
- Collaboration notifications
- Collaboration sessions
- Future real-time collaboration

**Collaboration → Teams**
- Team list
- Team members
- Team settings

**Collaboration → Projects**
- Project list
- Project members
- Project settings

**Collaboration → Workspaces**
- Workspace list
- Workspace members
- Workspace settings

---

### TIER 6: IMMERSIVE/XR

**ZylForge → Immersive**
- XR dashboard
- AR
- MR
- VR
- Spatial workspace
- Immersive laboratory
- Digital twin
- Spatial annotations
- Immersive learning
- XR device management
- Future multi-user spatial sessions

**Immersive → XR**
- Device management
- Session management
- Settings

**Immersive → Education**
- Immersive laboratory
- Immersive learning

---

### TIER 7: ECOSYSTEM/INTEGRATIONS

**ZylForge → Integrations**
- Plugins
- Plugin manager
- Extensions
- MCP
- Figma
- Stitch
- Git/GitHub
- Blender
- External CAD
- Import/export integrations
- API
- SDK
- Developer tools
- Integration marketplace/catalog

**Integrations → Plugins**
- Plugin list
- Plugin settings
- Plugin documentation

**Integrations → MCP**
- MCP server management
- MCP configuration
- MCP status

**Integrations → Design**
- Figma integration
- Stitch integration

**Integrations → Development**
- Git/GitHub integration
- Blender integration
- CAD integration
- API documentation
- SDK documentation
- Developer tools

---

## NAVIGATION COMPONENTS

### PRIMARY NAVIGATION (SIDEBAR)

**Purpose:** Main navigation structure
**Location:** Left sidebar (default) or top bar (alternative)
**Features:**
- Domain-based navigation
- Expandable sections
- Active state indication
- Keyboard navigation
- Collapsible sections

**UI Elements:**
- Domain headers (Workspace, Education, Institution, Collaboration, Immersive, Integrations)
- Navigation items with icons
- Expand/collapse controls
- Active state indicators
- Keyboard shortcut hints

**Navigation Items:**
- Workspace (TIER 1)
- Projects (TIER 1)
- Engineering (TIER 1)
- AI (TIER 2)
- Education (TIER 3)
- Institution (TIER 4)
- Collaboration (TIER 5)
- Immersive (TIER 6)
- Integrations (TIER 7)
- Administration (TIER 0, TIER 4)

---

### SECONDARY NAVIGATION (SUB-NAVIGATION)

**Purpose:** Sub-navigation within domains
**Location:** Below primary navigation or in separate panel
**Features:**
- Sub-domain navigation
- Breadcrumbs
- Tab navigation
- Filter controls

**UI Elements:**
- Sub-navigation items
- Breadcrumb trail
- Tab controls
- Filter controls
- Search input

**Secondary Navigation Examples:**
- Workspace → Engineering, AI
- Education → Institution, Courses, Students, Instructors
- Institution → Organization, Users, Licensing
- Collaboration → Teams, Projects, Workspaces
- Immersive → XR, AR, MR, VR
- Integrations → Plugins, MCP, Design, Development

---

### COMMAND PALETTE

**Purpose:** Quick navigation and command execution
**Location:** Global (keyboard shortcut: Cmd/Ctrl + K)
**Features:**
- Command search
- Action execution
- Quick navigation
- Keyboard-first interface
- Command history
- Command suggestions
- Context-aware commands

**UI Elements:**
- Command input field
- Command list with keyboard shortcuts
- Command descriptions
- Command categories
- Active command highlighting
- Keyboard shortcut hints
- Command history

**Command Categories:**
- Navigation commands (go to screen)
- Action commands (execute action)
- Settings commands (open settings)
- Help commands (open help)

---

### PROJECT SWITCHER

**Purpose:** Switch between engineering projects
**Location:** Top bar or sidebar
**Features:**
- Project list display
- Project search
- Project creation
- Project selection
- Recent projects
- Project metadata display
- Project status indicator

**UI Elements:**
- Project dropdown
- Project list
- Search input
- Create project button
- Recent projects section
- Project metadata (name, created date, last modified)
- Project status indicator (active, archived)

---

### BREADCRUMBS

**Purpose:** Display navigation path
**Location:** Below header or in secondary navigation
**Features:**
- Path display
- Clickable breadcrumbs
- Current page indication
- Truncation for long paths

**UI Elements:**
- Breadcrumb trail
- Clickable breadcrumb items
- Current page indicator
- Separator (/)

**Breadcrumb Examples:**
- ZylForge → Workspace → Engineering → Geometry Viewer
- ZylForge → Education → Courses → Course Management → Lesson Editor
- ZylForge → Institution → Users → User Management

---

### TAB NAVIGATION

**Purpose:** Tab-based navigation within screens
**Location:** Within screen content
**Features:**
- Tab display
- Active tab indication
- Tab switching
- Tab close (if applicable)

**UI Elements:**
- Tab list
- Active tab indicator
- Tab content panels
- Close button (if applicable)

**Tab Examples:**
- Geometry Viewer: View, Properties, Validation
- AI Assistant: Chat, Proposals, History
- Course Management: Courses, Lessons, Assignments

---

## NAVIGATION STATES

### ACTIVE STATE

**Indication:** Highlighted navigation item
**Color:** Accent color (#00b4d8)
**Icon:** Filled icon
**Background:** Secondary background (#151922)

### HOVER STATE

**Indication:** Hover effect on navigation item
**Color:** Text color change
**Icon:** Icon color change
**Background:** Tertiary background (#1e2433)

### DISABLED STATE

**Indication:** Grayed out navigation item
**Color:** Muted text (#475569)
**Icon:** Grayed out icon
**Background:** Transparent
**Cursor:** not-allowed

### EXPANDED STATE

**Indication:** Expanded navigation section
**Icon:** Chevron down
**Children:** Visible sub-navigation items

### COLLAPSED STATE

**Indication:** Collapsed navigation section
**Icon:** Chevron right
**Children:** Hidden sub-navigation items

---

## NAVIGATION PERMISSIONS

### PERMISSION-AWARE NAVIGATION

**Principle:** Navigation items respect user permissions

**Permission Levels:**
- Public: Available to all users
- Authenticated: Available to authenticated users
- Student: Available to students
- Instructor: Available to instructors
- Admin: Available to administrators
- XR Capability: Available to users with XR capability

**Permission Handling:**
- Hide navigation items if user lacks permission
- Show "Permission denied" message if user navigates to restricted screen
- Provide permission upgrade option if applicable

---

## NAVIGATION KEYBOARD SHORTCUTS

### GLOBAL SHORTCUTS

- Cmd/Ctrl + K: Command palette
- Cmd/Ctrl + S: Save
- Cmd/Ctrl + Z: Undo
- Cmd/Ctrl + Shift + Z: Redo
- Cmd/Ctrl + F: Search
- Cmd/Ctrl + /: Settings
- Cmd/Ctrl + N: New project
- Cmd/Ctrl + O: Open project
- Cmd/Ctrl + W: Close current screen

### NAVIGATION SHORTCUTS

- Cmd/Ctrl + 1: Workspace
- Cmd/Ctrl + 2: Projects
- Cmd/Ctrl + 3: Engineering
- Cmd/Ctrl + 4: AI
- Cmd/Ctrl + 5: Education
- Cmd/Ctrl + 6: Institution
- Cmd/Ctrl + 7: Collaboration
- Cmd/Ctrl + 8: Immersive
- Cmd/Ctrl + 9: Integrations
- Cmd/Ctrl + 0: Administration

---

## NAVIGATION RESPONSIVENESS

### DESKTOP NAVIGATION

**Layout:** Left sidebar + top bar
**Features:** Full navigation
**Interactions:** Mouse and keyboard

### TABLET NAVIGATION

**Layout:** Collapsible sidebar + top bar
**Features:** Simplified navigation
**Interactions:** Touch and keyboard

### MOBILE NAVIGATION

**Layout:** Bottom navigation bar + hamburger menu
**Features:** Simplified navigation
**Interactions:** Touch only

---

## NAVIGATION BACKEND DEPENDENCIES

### BACKEND-AWARE NAVIGATION

**Principle:** Navigation respects backend availability

**Backend Status Indicators:**
- If backend available: Normal navigation
- If backend not available: Show "Backend not connected" message
- If feature not implemented: Show "Coming soon" message

**Navigation Behavior:**
- Allow navigation to screens even if backend not connected
- Show appropriate status markers
- Provide placeholder states for unimplemented features

---

## NEXT STEPS

1. **Implement Primary Navigation:** Create React component for primary navigation
2. **Implement Secondary Navigation:** Create React component for secondary navigation
3. **Implement Command Palette:** Create React component for command palette
4. **Implement Project Switcher:** Create React component for project switcher
5. **Implement Breadcrumbs:** Create React component for breadcrumbs
6. **Implement Tab Navigation:** Create React component for tab navigation
7. **Implement Navigation State Management:** Create state management for navigation
8. **Implement Permission-Aware Navigation:** Create permission checking logic
9. **Implement Keyboard Shortcuts:** Create keyboard shortcut handling
10. **Implement Responsive Navigation:** Create responsive navigation layouts

---

## CONCLUSION

The ZylForge navigation architecture is defined with hierarchical navigation structure for all 110 screens across TIER 0-7. Navigation includes primary navigation (sidebar), secondary navigation (sub-navigation), command palette, project switcher, breadcrumbs, and tab navigation. Navigation respects user permissions, backend availability, and responsive design. All screens remain accessible through navigation even when backend is not connected, with appropriate status markers.

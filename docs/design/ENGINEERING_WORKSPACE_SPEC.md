# ZYLFORGE ENGINEERING WORKSPACE SPECIFICATION

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Define and scaffold the ZylForge Engineering Workspace with 13 core components

---

## ENGINEERING WORKSPACE OVERVIEW

**Purpose:** Main engineering workspace for ZylForge MR
**Users:** Engineers, CAD users, manufacturing professionals
**Context:** AI-native engineering operating system
**Key Differentiation:** Engineering intelligence, not CAD modeling

**Workspace Philosophy:**
- Precision-focused interface
- Engineering data density
- Validation-driven workflows
- AI-assisted operations
- Professional desktop software patterns

---

## COMPONENT 1: APPLICATION SHELL

**Purpose:** Main application container for ZylForge
**Location:** Root of application
**Navigation Location:** None (root container)

**Features:**
- Window management (title bar, window controls)
- Theme switching (dark/light)
- Application-wide settings access
- Global keyboard shortcuts
- Application state management
- Error boundary
- Loading states
- Offline indicator

**UI Elements:**
- Title bar with application name and project name
- Window controls (minimize, maximize, close)
- Theme toggle (dark/light)
- Settings button
- Status indicator (online/offline)
- Loading indicator (when applicable)

**Backend Dependencies:**
- User session
- Application settings
- Theme preferences

**Current Implementation:** PARTIALLY_CONNECTED (current inline HTML shell)
**UI State:** SCAFFOLDED
**Data State:** PARTIALLY_CONNECTED
**Logic State:** PARTIALLY_CONNECTED

**Status Markers:**
- If backend not connected: "Application shell only - backend required"
- If loading: "Loading application..."
- If offline: "Offline mode - limited functionality"

---

## COMPONENT 2: MAIN NAVIGATION

**Purpose:** Primary navigation structure for ZylForge
**Location:** Application shell (left sidebar or top bar)
**Navigation Location:** Application shell

**Features:**
- Hierarchical navigation
- Domain-based navigation (Workspace, Projects, Engineering, AI, Education, Collaboration, Immersive, Integrations, Administration)
- Secondary navigation per domain
- Active state indication
- Collapsible sections
- Keyboard navigation
- Search/command palette access

**UI Elements:**
- Navigation tree structure
- Domain headers
- Navigation items with icons
- Active state indicators
- Expand/collapse controls
- Search/command palette button
- Keyboard shortcut hints

**Backend Dependencies:**
- User permissions
- Navigation configuration
- Domain availability

**Current Implementation:** PLANNED
**UI State:** PLANNED
**Data State:** PLANNED
**Logic State:** PLANNED

**Status Markers:**
- If navigation not configured: "Navigation not configured"
- If domain not available: "Domain not available"
- If permission denied: "Permission denied"

---

## COMPONENT 3: PROJECT SWITCHER

**Purpose:** Switch between engineering projects
**Location:** Application shell (top bar or sidebar)
**Navigation Location:** Application shell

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

**Backend Dependencies:**
- Project data
- User permissions
- Project metadata

**Current Implementation:** PLANNED
**UI State:** PLANNED
**Data State:** PLANNED
**Logic State:** PLANNED

**Status Markers:**
- If no projects: "No projects - create your first project"
- If backend not connected: "Project management not available"
- If permission denied: "Permission denied"

---

## COMPONENT 4: COMMAND/SEARCH PALETTE

**Purpose:** Command palette and search interface for quick navigation and actions
**Location:** Global (keyboard shortcut: Cmd/Ctrl + K)
**Navigation Location:** Global shortcut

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

**Backend Dependencies:**
- Command registry
- User permissions
- Context data

**Current Implementation:** PLANNED
**UI State:** PLANNED
**Data State:** PLANNED
**Logic State:** PLANNED

**Status Markers:**
- If command registry empty: "No commands available"
- If backend not connected: "Command palette not available"

---

## COMPONENT 5: ENGINEERING VIEWPORT

**Purpose:** 3D geometry visualization and manipulation
**Location:** Workspace (main area)
**Navigation Location:** Workspace

**Features:**
- 3D geometry rendering
- Camera controls (orbit, pan, zoom)
- Measurement tools
- Annotation tools
- Selection tools
- View modes (shaded, wireframe, etc.)
- Display settings
- Performance optimization

**UI Elements:**
- 3D viewport canvas
- Camera control buttons
- Measurement tool buttons
- Annotation tool buttons
- Selection tool buttons
- View mode dropdown
- Display settings panel
- Performance indicator

**Backend Dependencies:**
- Geometry kernel (OCCT 8.0.0)
- 3D rendering engine
- Geometry data

**Current Implementation:** PLANNED (3D visualization not implemented)
**UI State:** PLANNED
**Data State:** PLANNED
**Logic State:** PLANNED

**Status Markers:**
- If no geometry loaded: "No geometry loaded - load a STEP file"
- If 3D rendering not available: "3D viewport not available - backend required"
- If performance issues: "Performance warning - reduce complexity"

---

## COMPONENT 6: MODEL TREE

**Purpose:** Display geometry hierarchy and structure
**Location:** Workspace (left panel)
**Navigation Location:** Workspace

**Features:**
- Geometry hierarchy display
- Tree navigation
- Expand/collapse controls
- Selection highlighting
- Search/filter
- Metadata display
- Context menu

**UI Elements:**
- Tree view structure
- Expand/collapse controls
- Selection highlighting
- Search input
- Filter controls
- Metadata panel
- Context menu

**Backend Dependencies:**
- Geometry kernel
- Geometry data
- Hierarchy data

**Current Implementation:** PLANNED
**UI State:** PLANNED
**Data State:** PLANNED
**Logic State:** PLANNED

**Status Markers:**
- If no geometry loaded: "No geometry - model tree empty"
- If backend not connected: "Model tree not available - backend required"

---

## COMPONENT 7: PROPERTIES/INSPECTOR

**Purpose:** Display and edit geometry properties
**Location:** Workspace (right panel)
**Navigation Location:** Workspace

**Features:**
- Property display
- Property editing
- Numeric inputs with units
- Coordinate display
- Parameter editing
- Validation status
- Lock/unlock properties
- Property history

**UI Elements:**
- Property list
- Numeric inputs with units
- Coordinate displays
- Parameter editors
- Validation status indicators
- Lock/unlock controls
- Property history panel
- Edit/save/cancel buttons

**Backend Dependencies:**
- Geometry kernel
- Geometry data
- Property data

**Current Implementation:** PLANNED
**UI State:** PLANNED
**Data State:** PLANNED
**Logic State:** PLANNED

**Status Markers:**
- If no geometry selected: "No geometry selected - select geometry to view properties"
- If property read-only: "Property locked - cannot edit"
- If backend not connected: "Properties not available - backend required"

---

## COMPONENT 8: VALIDATION PANEL

**Purpose:** Display validation results and issues
**Location:** Workspace (bottom panel or right panel)
**Navigation Location:** Workspace

**Features:**
- Validation status display
- Issue list
- Issue details
- Issue severity
- Auto-fix suggestions
- Validation history
- Export validation report

**UI Elements:**
- Validation status indicator
- Issue list with severity
- Issue details panel
- Auto-fix suggestions
- Validation history
- Export report button
- Re-validate button

**Backend Dependencies:**
- Validation engine
- Geometry data
- Validation rules

**Current Implementation:** PARTIALLY_CONNECTED (current watertightness check)
**UI State:** SCAFFOLDED
**Data State:** PARTIALLY_CONNECTED
**Logic State:** PARTIALLY_CONNECTED

**Status Markers:**
- If no validation run: "No validation run - click to validate"
- If validation passed: "Validation passed - no issues found"
- If validation failed: "Validation failed - X issues found"
- If backend not connected: "Validation not available - backend required"

---

## COMPONENT 9: AI ASSISTANT

**Purpose:** AI-powered engineering assistance
**Location:** Workspace (right panel or floating panel)
**Navigation Location:** Workspace

**Features:**
- Natural language intent input
- AI proposal display
- Proposal review
- Tool execution display
- Validation feedback
- Context awareness
- AI history
- Confidence scores

**UI Elements:**
- Intent input field
- AI proposal panel
- Proposal review controls (approve/reject/modify)
- Tool execution display
- Validation feedback panel
- Context indicator
- AI history panel
- Confidence score display

**Backend Dependencies:**
- AI runtime
- EIM (Engineering Intent Model)
- Geometry data
- Context data

**Current Implementation:** PARTIALLY_CONNECTED (current AI panel mock)
**UI State:** SCAFFOLDED
**Data State:** PARTIALLY_CONNECTED
**Logic State:** PARTIALLY_CONNECTED

**Status Markers:**
- If AI not available: "AI not available - backend required"
- If AI processing: "AI processing..."
- If proposal ready: "Proposal ready for review"
- If backend not connected: "AI assistant not available - backend required"

---

## COMPONENT 10: FILE/PROJECT PANEL

**Purpose:** File and project management
**Location:** Workspace (left panel or separate panel)
**Navigation Location:** Workspace

**Features:**
- File browser
- Project files
- Recent files
- File operations (create, delete, rename, move)
- File metadata
- File search
- File preview

**UI Elements:**
- File tree
- File list
- File operations buttons
- File metadata panel
- Search input
- Recent files section
- File preview panel

**Backend Dependencies:**
- File system
- Project data
- File metadata

**Current Implementation:** PLANNED
**UI State:** PLANNED
**Data State:** PLANNED
**Logic State:** PLANNED

**Status Markers:**
- If no files: "No files - create or import files"
- If backend not connected: "File management not available - backend required"

---

## COMPONENT 11: STATUS BAR

**Purpose:** Display application and engineering status
**Location:** Application shell (bottom bar)
**Navigation Location:** Application shell

**Features:**
- Kernel version display
- Last operation status
- Memory usage
- Performance indicator
- Connection status
- Notification indicator
- User profile

**UI Elements:**
- Kernel version label
- Last operation status
- Memory usage indicator
- Performance indicator
- Connection status indicator
- Notification indicator
- User profile button

**Backend Dependencies:**
- Kernel status
- System monitoring
- User session

**Current Implementation:** PARTIALLY_CONNECTED (current status bar in inline HTML)
**UI State:** SCAFFOLDED
**Data State:** PARTIALLY_CONNECTED
**Logic State:** PARTIALLY_CONNECTED

**Status Markers:**
- If kernel not connected: "Kernel not connected"
- If operation in progress: "Operation in progress..."
- If memory high: "High memory usage - consider closing files"

---

## COMPONENT 12: NOTIFICATIONS

**Purpose:** Display system and engineering notifications
**Location:** Application shell (notification center)
**Navigation Location:** Application shell

**Features:**
- Notification list
- Notification types (info, warning, error, success)
- Notification actions
- Notification history
- Notification settings
- Clear notifications

**UI Elements:**
- Notification list
- Notification type indicators
- Notification actions
- Notification history panel
- Settings button
- Clear all button

**Backend Dependencies:**
- Notification service
- User preferences

**Current Implementation:** PLANNED
**UI State:** PLANNED
**Data State:** PLANNED
**Logic State:** PLANNED

**Status Markers:**
- If no notifications: "No notifications"
- If backend not connected: "Notifications not available - backend required"

---

## COMPONENT 13: SETTINGS

**Purpose:** Application and engineering settings
**Location:** Application shell (settings panel or modal)
**Navigation Location:** Application shell

**Features:**
- Application settings
- Theme settings
- Keyboard shortcuts
- Display settings
- Performance settings
- AI settings
- Integration settings
- About information

**UI Elements:**
- Settings categories
- Setting controls (toggles, inputs, dropdowns)
- Save/cancel buttons
- Reset to defaults button
- About information panel

**Backend Dependencies:**
- Settings data
- User preferences
- Integration configuration

**Current Implementation:** PLANNED
**UI State:** PLANNED
**Data State:** PLANNED
**Logic State:** PLANNED

**Status Markers:**
- If backend not connected: "Settings not available - backend required"
- If settings not saved: "Settings not saved - click to save"

---

## WORKSPACE LAYOUT

**Default Layout:**
- Top: Title bar, project switcher, theme toggle, settings
- Left: Navigation, model tree, file/project panel
- Center: Engineering viewport
- Right: Properties/inspector, AI assistant, validation panel
- Bottom: Status bar

**Alternative Layouts:**
- Compact layout (collapsed panels)
- Fullscreen viewport (maximized viewport)
- Custom layout (user-configurable)

---

## WORKSPACE STATES

**Empty State:**
- No geometry loaded
- No project selected
- Display: "Welcome to ZylForge - load a STEP file or create a project"

**Loading State:**
- Geometry loading
- AI processing
- Validation running
- Display: Loading indicator with progress

**Error State:**
- Geometry load failed
- AI processing failed
- Validation failed
- Display: Error message with recovery options

**Success State:**
- Geometry loaded successfully
- AI proposal approved
- Validation passed
- Display: Success message with next steps

---

## WORKSPACE INTERACTIONS

**Drag and Drop:**
- STEP file drag-drop to viewport
- File drag-drop to file panel
- Component drag-drop to model tree

**Keyboard Shortcuts:**
- Cmd/Ctrl + K: Command palette
- Cmd/Ctrl + S: Save
- Cmd/Ctrl + Z: Undo
- Cmd/Ctrl + Shift + Z: Redo
- Cmd/Ctrl + F: Search
- Cmd/Ctrl + /: Settings

**Context Menus:**
- Right-click on geometry: Context menu (properties, validation, etc.)
- Right-click on file: Context menu (open, delete, rename, etc.)
- Right-click on panel: Context menu (panel-specific actions)

---

## NEXT STEPS

1. **Implement Application Shell:** Create React component for application shell
2. **Implement Main Navigation:** Create React component for navigation
3. **Implement Project Switcher:** Create React component for project switching
4. **Implement Command Palette:** Create React component for command/search
5. **Implement Engineering Viewport:** Create React component for 3D viewport (future)
6. **Implement Model Tree:** Create React component for model tree
7. **Implement Properties/Inspector:** Create React component for properties
8. **Implement Validation Panel:** Create React component for validation
9. **Implement AI Assistant:** Create React component for AI assistant
10. **Implement File/Project Panel:** Create React component for file management
11. **Implement Status Bar:** Create React component for status bar
12. **Implement Notifications:** Create React component for notifications
13. **Implement Settings:** Create React component for settings

---

## CONCLUSION

The ZylForge Engineering Workspace is defined with 13 core components, each with specific features, UI elements, backend dependencies, and status markers. The workspace follows professional desktop software patterns with engineering data density, precision-focused interface, and validation-driven workflows. All components are designed to be scaffolded first, then connected to backend functionality progressively, with explicit status markers when backend is not available.

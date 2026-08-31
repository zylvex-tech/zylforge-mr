# ZYLFORGE SCREEN REGISTRY

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Machine-readable and human-readable registry of all 91 screens + 6 UI components with lifecycle states

**Audit Status:** AUDITED - See SCREEN_REGISTRY_AUDIT.md for detailed classification
**Last Update:** Added Help/Documentation system screens (Batch 1 correction)

---

## SCREEN LIFECYCLE STATES

**PLANNED** - Screen identified and planned
**DESIGNED** - Visual design complete
**SCAFFOLDED** - Basic UI structure exists
**NAVIGABLE** - Screen accessible through navigation
**PARTIALLY_CONNECTED** - Some backend logic connected
**CONNECTED** - Full backend logic connected
**TESTED** - Testing complete
**PRODUCTION_READY** - Ready for production deployment

---

## TIER 0 — PLATFORM FOUNDATION

### SCREEN-001: Landing Page
**ID:** SCREEN-001
**Tier:** TIER 0
**Name:** Landing Page
**Route:** /
**Persona:** Public
**Purpose:** Product overview, features, pricing
**Navigation location:** Public
**Required permissions:** None
**Backend dependency:** None
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None

### SCREEN-002: Documentation
**ID:** SCREEN-002
**Tier:** TIER 0
**Name:** Documentation
**Route:** /docs
**Persona:** Public
**Purpose:** User guides, API docs
**Navigation location:** Public
**Required permissions:** None
**Backend dependency:** None
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** None

### SCREEN-003: Community
**ID:** SCREEN-003
**Tier:** TIER 0
**Name:** Community
**Route:** /community
**Persona:** Public
**Purpose:** Forums, discussions, support
**Navigation location:** Public
**Required permissions:** None
**Backend dependency:** Community backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** Community backend

### SCREEN-004: Application Shell
**ID:** SCREEN-004
**Tier:** TIER 0
**Name:** Application Shell
**Route:** /app
**Persona:** All users
**Purpose:** Main application container
**Navigation location:** Root
**Required permissions:** Authenticated
**Backend dependency:** User session
**Current implementation state:** PARTIALLY_CONNECTED (inline HTML exists)
**UI state:** SCAFFOLDED
**Data state:** PARTIALLY_CONNECTED
**Logic state:** PARTIALLY_CONNECTED
**Priority:** P0
**Dependencies:** Authentication

### SCREEN-005: Main Navigation
**ID:** SCREEN-005
**Tier:** TIER 0
**Name:** Main Navigation
**Route:** /app/nav
**Persona:** All users
**Purpose:** Primary navigation structure
**Navigation location:** Application shell
**Required permissions:** Authenticated
**Backend dependency:** User permissions
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P0
**Dependencies:** Application shell, authentication
**Classification:** UI COMPONENT (not a standalone screen)

### SCREEN-006: Project Switcher
**ID:** SCREEN-006
**Tier:** TIER 0
**Name:** Project Switcher
**Route:** /app/projects/switch
**Persona:** All users
**Purpose:** Switch between projects
**Navigation location:** Application shell
**Required permissions:** Authenticated
**Backend dependency:** Project data
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Application shell, project management
**Classification:** UI COMPONENT (not a standalone screen)

### SCREEN-007: Command Palette
**ID:** SCREEN-007
**Tier:** TIER 0
**Name:** Command Palette
**Route:** /app/command
**Persona:** All users
**Purpose:** Command/search interface
**Navigation location:** Global shortcut
**Required permissions:** Authenticated
**Backend dependency:** Command registry
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Application shell
**Classification:** UI COMPONENT (OVERLAY - not a standalone screen)

### SCREEN-008: Notifications
**ID:** SCREEN-008
**Tier:** TIER 0
**Name:** Notifications
**Route:** /app/notifications
**Persona:** All users
**Purpose:** Notification center
**Navigation location:** Application shell
**Required permissions:** Authenticated
**Backend dependency:** Notification service
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Application shell
**Classification:** UI COMPONENT (DRAWER/OVERLAY - not a standalone screen)

### SCREEN-009: User/Account Surfaces
**ID:** SCREEN-009
**Tier:** TIER 0
**Name:** User/Account Surfaces
**Route:** /app/account
**Persona:** All users
**Purpose:** User profile, settings
**Navigation location:** Application shell
**Required permissions:** Authenticated
**Backend dependency:** User data
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Application shell, authentication

### SCREEN-010: System Status
**ID:** SCREEN-010
**Tier:** TIER 0
**Name:** System Status
**Route:** /app/status
**Persona:** All users
**Purpose:** System health, performance
**Navigation location:** Application shell
**Required permissions:** Authenticated
**Backend dependency:** System monitoring
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-011: Tutorials
**ID:** SCREEN-011
**Tier:** TIER 0
**Name:** Tutorials
**Route:** /help/tutorials
**Persona:** All users
**Purpose:** Interactive tutorials for learning ZylForge
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-012: Learning Center
**ID:** SCREEN-012
**Tier:** TIER 0
**Name:** Learning Center
**Route:** /help/learning
**Persona:** All users
**Purpose:** Central hub for learning resources
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-013: User Guide
**ID:** SCREEN-013
**Tier:** TIER 0
**Name:** User Guide
**Route:** /help/user-guide
**Persona:** All users
**Purpose:** Comprehensive user guide
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-014: Engineering Manuals
**ID:** SCREEN-014
**Tier:** TIER 0
**Name:** Engineering Manuals
**Route:** /help/engineering-manuals
**Persona:** All users
**Purpose:** Engineering-oriented references
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-015: Documentation Hub
**ID:** SCREEN-015
**Tier:** TIER 0
**Name:** Documentation
**Route:** /help/documentation
**Persona:** All users
**Purpose:** Documentation hub
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-016: API Documentation
**ID:** SCREEN-016
**Tier:** TIER 0
**Name:** API Documentation
**Route:** /help/api-docs
**Persona:** All users
**Purpose:** API documentation
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-017: Keyboard Shortcuts
**ID:** SCREEN-017
**Tier:** TIER 0
**Name:** Keyboard Shortcuts
**Route:** /help/shortcuts
**Persona:** All users
**Purpose:** Keyboard shortcut reference
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-018: Command Reference
**ID:** SCREEN-018
**Tier:** TIER 0
**Name:** Command Reference
**Route:** /help/commands
**Persona:** All users
**Purpose:** Command reference
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-019: AI Assistant Guide
**ID:** SCREEN-019
**Tier:** TIER 0
**Name:** AI Assistant Guide
**Route:** /help/ai-guide
**Persona:** All users
**Purpose:** AI assistant guide
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-020: Engineering Concepts
**ID:** SCREEN-020
**Tier:** TIER 0
**Name:** Engineering Concepts
**Route:** /help/concepts
**Persona:** All users
**Purpose:** Engineering concepts reference
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-021: Education Guide
**ID:** SCREEN-021
**Tier:** TIER 0
**Name:** Education Guide
**Route:** /help/education
**Persona:** All users
**Purpose:** Education platform guide
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-022: What's New
**ID:** SCREEN-022
**Tier:** TIER 0
**Name:** What's New
**Route:** /help/whats-new
**Persona:** All users
**Purpose:** Latest updates and features
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-023: Release Notes
**ID:** SCREEN-023
**Tier:** TIER 0
**Name:** Release Notes
**Route:** /help/release-notes
**Persona:** All users
**Purpose:** Version history and changes
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-024: Troubleshooting
**ID:** SCREEN-024
**Tier:** TIER 0
**Name:** Troubleshooting
**Route:** /help/troubleshooting
**Persona:** All users
**Purpose:** Common issues and solutions
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-025: Diagnostics
**ID:** SCREEN-025
**Tier:** TIER 0
**Name:** Diagnostics
**Route:** /help/diagnostics
**Persona:** All users
**Purpose:** System information and status
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** System info
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PARTIALLY_CONNECTED
**Logic state:** SCAFFOLDED
**Priority:** P2
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-026: Report Problem
**ID:** SCREEN-026
**Tier:** TIER 0
**Name:** Report a Problem
**Route:** /help/report
**Persona:** All users
**Purpose:** Submit bug reports and issues
**Navigation location:** Help menu
**Required permissions:** Public
**Backend dependency:** Support system
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-027: About ZylForge
**ID:** SCREEN-027
**Tier:** TIER 0
**Name:** About ZylForge
**Route:** /help/about
**Persona:** All users
**Purpose:** About ZylForge information
**Navigation location:** Help
**Required permissions:** None
**Backend dependency:** None
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED
**Data state:** CONNECTED
**Logic state:** CONNECTED
**Priority:** P2
**Dependencies:** Help
**Classification:** UI COMPONENT (not a standalone screen)

### SCREEN-028: Onboarding
**ID:** SCREEN-028
**Tier:** TIER 0
**Name:** Onboarding
**Route:** /app/onboarding
**Persona:** New users
**Purpose:** User onboarding flow
**Navigation location:** First-time users
**Required permissions:** New user
**Backend dependency:** User data
**Current implementation state:** PLANNED
**UI state:** SCAFFOLDED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** None
**Classification:** SCREEN

### SCREEN-029: Settings
**ID:** SCREEN-029
**Tier:** TIER 0
**Name:** Settings
**Route:** /app/settings
**Persona:** All users
**Purpose:** Application settings
**Navigation location:** Application shell
**Required permissions:** Authenticated
**Backend dependency:** User data
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Application shell

### SCREEN-127: Intent Discovery
**ID:** SCREEN-127
**Tier:** TIER 0
**Name:** Intent Discovery
**Route:** /onboarding/intent
**Persona:** All users
**Purpose:** Intent-based first interaction and experience level detection
**Navigation location:** First screen for new users, accessible from Help
**Required permissions:** None (guest and authenticated)
**Backend dependency:** None (local state only)
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P0
**Dependencies:** Application shell

### SCREEN-128: Welcome
**ID:** SCREEN-128
**Tier:** TIER 0
**Name:** Welcome
**Route:** /onboarding/welcome
**Persona:** All users
**Purpose:** Welcome screen and onboarding entry point
**Navigation location:** First screen for new users
**Required permissions:** None (guest and authenticated)
**Backend dependency:** None
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P0
**Dependencies:** Application shell

### SCREEN-129: Sign In
**ID:** SCREEN-129
**Tier:** TIER 0
**Name:** Sign In
**Route:** /auth/signin
**Persona:** All users
**Purpose:** User authentication
**Navigation location:** Accessible from application menu and guest navigation
**Required permissions:** None (unauthenticated access)
**Backend dependency:** Authentication backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P0
**Dependencies:** Application shell

### SCREEN-130: Sign Up
**ID:** SCREEN-130
**Tier:** TIER 0
**Name:** Sign Up
**Route:** /auth/signup
**Persona:** All users
**Purpose:** New user registration
**Navigation location:** Accessible from Sign In and guest navigation
**Required permissions:** None (unauthenticated access)
**Backend dependency:** Authentication backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P0
**Dependencies:** Application shell

### SCREEN-131: Forgot Password
**ID:** SCREEN-131
**Tier:** TIER 0
**Name:** Forgot Password
**Route:** /auth/forgot-password
**Persona:** All users
**Purpose:** Password recovery
**Navigation location:** Accessible from Sign In
**Required permissions:** None (unauthenticated access)
**Backend dependency:** Authentication backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Sign In

### SCREEN-132: Email Verification
**ID:** SCREEN-132
**Tier:** TIER 0
**Name:** Email Verification
**Route:** /auth/verify-email
**Persona:** All users
**Purpose:** Email verification after registration
**Navigation location:** Redirected from Sign Up
**Required permissions:** None (unauthenticated access)
**Backend dependency:** Authentication backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Sign Up

### SCREEN-133: SSO Configuration
**ID:** SCREEN-133
**Tier:** TIER 0
**Name:** SSO Configuration
**Route:** /auth/sso
**Persona:** Institutional users
**Purpose:** Single sign-on for institutional users
**Navigation location:** Accessible from Sign In (institutional context)
**Required permissions:** None (unauthenticated access)
**Backend dependency:** Authentication backend, SSO backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Sign In

### SCREEN-134: Workspace Switcher
**ID:** SCREEN-134
**Tier:** TIER 0
**Name:** Workspace Switcher
**Route:** /workspaces/switch
**Persona:** Authenticated users
**Purpose:** Switch between workspaces
**Navigation location:** Application menu and project switcher
**Required permissions:** Authenticated
**Backend dependency:** Workspace backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Application shell, authentication
**Classification:** UI COMPONENT (not a standalone screen)

---

## TIER 1 — CORE ENGINEERING

### SCREEN-030: Workspace
**ID:** SCREEN-030
**Tier:** TIER 1
**Name:** Workspace
**Route:** /app/workspace
**Persona:** Engineers
**Purpose:** Main engineering workspace
**Navigation location:** Main navigation
**Required permissions:** Authenticated
**Backend dependency:** Project data, geometry kernel
**Current implementation state:** PARTIALLY_CONNECTED (current single-screen workspace)
**UI state:** SCAFFOLDED
**Data state:** PARTIALLY_CONNECTED
**Logic state:** PARTIALLY_CONNECTED
**Priority:** P0
**Dependencies:** Application shell, project switcher

### SCREEN-031: Project Manager
**ID:** SCREEN-031
**Tier:** TIER 1
**Name:** Project Manager
**Route:** /app/projects
**Persona:** Engineers
**Purpose:** Project list, creation, management
**Navigation location:** Main navigation
**Required permissions:** Authenticated
**Backend dependency:** Project data
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Application shell

### SCREEN-032: Geometry Viewer
**ID:** SCREEN-032
**Tier:** TIER 1
**Name:** Geometry Viewer
**Route:** /app/geometry/viewer
**Persona:** Engineers
**Purpose:** 3D geometry visualization
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** Geometry kernel, 3D rendering
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Workspace, geometry kernel

### SCREEN-033: Constraint Editor
**ID:** SCREEN-033
**Tier:** TIER 1
**Name:** Constraint Editor
**Route:** /app/constraints/editor
**Persona:** Engineers
**Purpose:** Constraint definition and editing
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** EIM, constraint engine
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Workspace, EIM

### SCREEN-034: Validation Report
**ID:** SCREEN-034
**Tier:** TIER 1
**Name:** Validation Report
**Route:** /app/validation/report
**Persona:** Engineers
**Purpose:** Validation results and issues
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** Validation engine
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Workspace, validation engine

### SCREEN-035: Manufacturing Feasibility
**ID:** SCREEN-035
**Tier:** TIER 1
**Name:** Manufacturing Feasibility
**Route:** /app/manufacturing/feasibility
**Persona:** Engineers
**Purpose:** DFM analysis and recommendations
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** Manufacturing engine
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Workspace, manufacturing engine

### SCREEN-036: Cost Estimator
**ID:** SCREEN-036
**Tier:** TIER 1
**Name:** Cost Estimator
**Route:** /app/manufacturing/cost
**Persona:** Engineers
**Purpose:** Cost calculation and breakdown
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** Cost engine
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Workspace, cost engine

### SCREEN-037: Model Tree
**ID:** SCREEN-037
**Tier:** TIER 1
**Name:** Model Tree
**Route:** /app/geometry/tree
**Persona:** Engineers
**Purpose:** Geometry hierarchy display
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** Geometry kernel
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Workspace, geometry kernel
**Classification:** UI COMPONENT (not a standalone screen)

### SCREEN-038: Properties/Inspector
**ID:** SCREEN-038
**Tier:** TIER 1
**Name:** Properties/Inspector
**Route:** /app/geometry/properties
**Persona:** Engineers
**Purpose:** Geometry property editing
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** Geometry kernel
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Workspace, geometry kernel
**Classification:** UI COMPONENT (not a standalone screen)

### SCREEN-039: STEP Workflows
**ID:** SCREEN-039
**Tier:** TIER 1
**Name:** STEP Workflows
**Route:** /app/geometry/step
**Persona:** Engineers
**Purpose:** STEP file import/export workflows
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** STEP parser, geometry kernel
**Current implementation state:** PARTIALLY_CONNECTED (current STEP loading)
**UI state:** SCAFFOLDED
**Data state:** PARTIALLY_CONNECTED
**Logic state:** PARTIALLY_CONNECTED
**Priority:** P1
**Dependencies:** Workspace, STEP parser

### SCREEN-040: Geometry Analysis
**ID:** SCREEN-040
**Tier:** TIER 1
**Name:** Geometry Analysis
**Route:** /app/geometry/analysis
**Persona:** Engineers
**Purpose:** Geometry measurement and analysis
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** Geometry kernel
**Current implementation state:** PARTIALLY_CONNECTED (current metrics display)
**UI state:** SCAFFOLDED
**Data state:** PARTIALLY_CONNECTED
**Logic state:** PARTIALLY_CONNECTED
**Priority:** P1
**Dependencies:** Workspace, geometry kernel

### SCREEN-041: Validation
**ID:** SCREEN-041
**Tier:** TIER 1
**Name:** Validation
**Route:** /app/validation
**Persona:** Engineers
**Purpose:** Geometry validation interface
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** Validation engine
**Current implementation state:** PARTIALLY_CONNECTED (current watertightness check)
**UI state:** SCAFFOLDED
**Data state:** PARTIALLY_CONNECTED
**Logic state:** PARTIALLY_CONNECTED
**Priority:** P1
**Dependencies:** Workspace, validation engine

### SCREEN-042: Watertightness
**ID:** SCREEN-042
**Tier:** TIER 1
**Name:** Watertightness
**Route:** /app/validation/watertightness
**Persona:** Engineers
**Purpose:** Watertightness validation
**Navigation location:** Validation
**Required permissions:** Authenticated
**Backend dependency:** Geometry kernel
**Current implementation state:** PARTIALLY_CONNECTED (current watertightness check)
**UI state:** SCAFFOLDED
**Data state:** PARTIALLY_CONNECTED
**Logic state:** PARTIALLY_CONNECTED
**Priority:** P1
**Dependencies:** Validation, geometry kernel

### SCREEN-043: Measurement
**ID:** SCREEN-043
**Tier:** TIER 1
**Name:** Measurement
**Route:** /app/geometry/measurement
**Persona:** Engineers
**Purpose:** Geometry measurement tools
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** Geometry kernel
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Workspace, geometry kernel

### SCREEN-044: Project Management
**ID:** SCREEN-044
**Tier:** TIER 1
**Name:** Project Management
**Route:** /app/projects/manage
**Persona:** Engineers
**Purpose:** Project CRUD operations
**Navigation location:** Project manager
**Required permissions:** Authenticated
**Backend dependency:** Project data
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Project manager

### SCREEN-045: File Management
**ID:** SCREEN-045
**Tier:** TIER 1
**Name:** File Management
**Route:** /app/files
**Persona:** Engineers
**Purpose:** File browser and management
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** File system
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Workspace

### SCREEN-046: Engineering Tools
**ID:** SCREEN-046
**Tier:** TIER 1
**Name:** Engineering Tools
**Route:** /app/tools
**Persona:** Engineers
**Purpose:** Engineering tool palette
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** Tool registry
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Workspace

### SCREEN-047: Export/Import
**ID:** SCREEN-047
**Tier:** TIER 1
**Name:** Export/Import
**Route:** /app/files/export-import
**Persona:** Engineers
**Purpose:** File export/import interface
**Navigation location:** File management
**Required permissions:** Authenticated
**Backend dependency:** File system, geometry kernel
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** File management, geometry kernel

### SCREEN-048: Engineering History
**ID:** SCREEN-048
**Tier:** TIER 1
**Name:** Engineering History
**Route:** /app/history
**Persona:** Engineers
**Purpose:** Parametric history graph
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** History engine
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Workspace, history engine

---

## TIER 2 — AI ENGINEERING

### SCREEN-049: AI Assistant
**ID:** SCREEN-049
**Tier:** TIER 2
**Name:** AI Assistant
**Route:** /app/ai/assistant
**Persona:** Engineers
**Purpose:** AI chat interface for engineering help
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** AI runtime
**Current implementation state:** PARTIALLY_CONNECTED (current AI panel mock)
**UI state:** SCAFFOLDED
**Data state:** PARTIALLY_CONNECTED
**Logic state:** PARTIALLY_CONNECTED
**Priority:** P1
**Dependencies:** Workspace, AI runtime

### SCREEN-050: Engineering Copilot
**ID:** SCREEN-050
**Tier:** TIER 2
**Name:** Engineering Copilot
**Route:** /app/ai/copilot
**Persona:** Engineers
**Purpose:** AI-powered engineering assistance
**Navigation location:** Workspace
**Required permissions:** Authenticated
**Backend dependency:** AI runtime
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** Workspace, AI runtime

### SCREEN-051: Intent Interpretation
**ID:** SCREEN-051
**Tier:** TIER 2
**Name:** Intent Interpretation
**Route:** /app/ai/intent
**Persona:** Engineers
**Purpose:** Natural language to EIM interface
**Navigation location:** AI assistant
**Required permissions:** Authenticated
**Backend dependency:** AI runtime, EIM
**Current implementation state:** PARTIALLY_CONNECTED (current NL→EIM mock)
**UI state:** SCAFFOLDED
**Data state:** PARTIALLY_CONNECTED
**Logic state:** PARTIALLY_CONNECTED
**Priority:** P1
**Dependencies:** AI assistant, AI runtime, EIM

### SCREEN-052: AI Actions
**ID:** SCREEN-052
**Tier:** TIER 2
**Name:** AI Actions
**Route:** /app/ai/actions
**Persona:** Engineers
**Purpose:** AI-proposed actions interface
**Navigation location:** AI assistant
**Required permissions:** Authenticated
**Backend dependency:** AI runtime
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** AI assistant, AI runtime

### SCREEN-053: Tool Execution
**ID:** SCREEN-053
**Tier:** TIER 2
**Name:** Tool Execution
**Route:** /app/ai/tools
**Persona:** Engineers
**Purpose:** AI tool execution interface
**Navigation location:** AI assistant
**Required permissions:** Authenticated
**Backend dependency:** AI runtime, tool registry
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** AI assistant, AI runtime

### SCREEN-054: AI Proposals
**ID:** SCREEN-054
**Tier:** TIER 2
**Name:** AI Proposals
**Route:** /app/ai/proposals
**Persona:** Engineers
**Purpose:** AI proposal preview and approval
**Navigation location:** AI assistant
**Required permissions:** Authenticated
**Backend dependency:** AI runtime
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** AI assistant, AI runtime

### SCREEN-055: Validation Feedback
**ID:** SCREEN-055
**Tier:** TIER 2
**Name:** Validation Feedback
**Route:** /app/ai/validation-feedback
**Persona:** Engineers
**Purpose:** AI validation result display
**Navigation location:** AI assistant
**Required permissions:** Authenticated
**Backend dependency:** AI runtime, validation engine
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P1
**Dependencies:** AI assistant, AI runtime, validation engine

### SCREEN-056: Prompt/Context Management
**ID:** SCREEN-056
**Tier:** TIER 2
**Name:** Prompt/Context Management
**Route:** /app/ai/context
**Persona:** Engineers
**Purpose:** AI prompt and context management
**Navigation location:** AI assistant
**Required permissions:** Authenticated
**Backend dependency:** AI runtime
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** AI assistant, AI runtime

### SCREEN-057: Model Configuration
**ID:** SCREEN-057
**Tier:** TIER 2
**Name:** Model Configuration
**Route:** /app/ai/model
**Persona:** Engineers, Administrators
**Purpose:** AI model configuration
**Navigation location:** Settings
**Required permissions:** Admin
**Backend dependency:** AI runtime
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Settings, AI runtime

### SCREEN-058: AI History
**ID:** SCREEN-058
**Tier:** TIER 2
**Name:** AI History
**Route:** /app/ai/history
**Persona:** Engineers
**Purpose:** AI interaction history
**Navigation location:** AI assistant
**Required permissions:** Authenticated
**Backend dependency:** AI runtime
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** AI assistant, AI runtime

### SCREEN-059: AI-Generated Engineering Workflows
**ID:** SCREEN-059
**Tier:** TIER 2
**Name:** AI-Generated Engineering Workflows
**Route:** /app/ai/workflows
**Persona:** Engineers
**Purpose:** AI-generated workflow templates
**Navigation location:** AI assistant
**Required permissions:** Authenticated
**Backend dependency:** AI runtime
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** AI assistant, AI runtime

---

## TIER 3 — EDUCATION

### SCREEN-060: Education Dashboard
**ID:** SCREEN-060
**Tier:** TIER 3
**Name:** Education Dashboard
**Route:** /app/education
**Persona:** Students, Instructors
**Purpose:** Education overview and navigation
**Navigation location:** Main navigation
**Required permissions:** Education role
**Backend dependency:** Education backend
**Current implementation state:** SCAFFOLDED
**UI state:** SCAFFOLDED (Learning Experience landing)
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Application shell, authentication
**Note:** Phase 3 — the `/app/education` landing now renders the Course → Concept → Engineering Object → 3D Model → Experiment → Observation → Analysis → Assessment learning path. Only the 3D Model step is LIVE (OCCT workbench); all other stages remain honestly labelled.

### SCREEN-061: Institution Management
**ID:** SCREEN-061
**Tier:** TIER 3
**Name:** Institution Management
**Route:** /app/education/institution
**Persona:** Administrators
**Purpose:** Institution overview and management
**Navigation location:** Education dashboard
**Required permissions:** Admin
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Education dashboard, education backend

### SCREEN-062: Faculty Management
**ID:** SCREEN-062
**Tier:** TIER 3
**Name:** Faculty Management
**Route:** /app/education/faculty
**Persona:** Administrators
**Purpose:** Faculty management
**Navigation location:** Institution management
**Required permissions:** Admin
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Institution management, education backend

### SCREEN-063: Department Management
**ID:** SCREEN-063
**Tier:** TIER 3
**Name:** Department Management
**Route:** /app/education/department
**Persona:** Administrators
**Purpose:** Department management
**Navigation location:** Faculty management
**Required permissions:** Admin
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Faculty management, education backend

### SCREEN-064: Program Management
**ID:** SCREEN-064
**Tier:** TIER 3
**Name:** Program Management
**Route:** /app/education/program
**Persona:** Administrators
**Purpose:** Program management
**Navigation location:** Department management
**Required permissions:** Admin
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Department management, education backend

### SCREEN-065: Course Management
**ID:** SCREEN-065
**Tier:** TIER 3
**Name:** Course Management
**Route:** /app/education/course
**Persona:** Instructors, Administrators
**Purpose:** Course creation and management
**Navigation location:** Program management
**Required permissions:** Instructor, Admin
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Program management, education backend

### SCREEN-066: Class Management
**ID:** SCREEN-066
**Tier:** TIER 3
**Name:** Class Management
**Route:** /app/education/class
**Persona:** Instructors
**Purpose:** Class management
**Navigation location:** Course management
**Required permissions:** Instructor
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Course management, education backend

### SCREEN-067: Lesson Editor
**ID:** SCREEN-067
**Tier:** TIER 3
**Name:** Lesson Editor
**Route:** /app/education/lesson
**Persona:** Instructors
**Purpose:** Lesson content creation
**Navigation location:** Course management
**Required permissions:** Instructor
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Course management, education backend

### SCREEN-068: Student Dashboard
**ID:** SCREEN-068
**Tier:** TIER 3
**Name:** Student Dashboard
**Route:** /app/education/student
**Persona:** Students
**Purpose:** Student learning interface
**Navigation location:** Education dashboard
**Required permissions:** Student
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Education dashboard, education backend

### SCREEN-069: Instructor Dashboard
**ID:** SCREEN-069
**Tier:** TIER 3
**Name:** Instructor Dashboard
**Route:** /app/education/instructor
**Persona:** Instructors
**Purpose:** Instructor teaching interface
**Navigation location:** Education dashboard
**Required permissions:** Instructor
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Education dashboard, education backend

### SCREEN-070: Laboratory Interface
**ID:** SCREEN-070
**Tier:** TIER 3
**Name:** Laboratory Interface
**Route:** /app/education/laboratory
**Persona:** Students, Instructors
**Purpose:** Engineering laboratory workspace
**Navigation location:** Student dashboard, Instructor dashboard
**Required permissions:** Student, Instructor
**Backend dependency:** Education backend, geometry kernel
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Student dashboard, instructor dashboard, education backend, geometry kernel

### SCREEN-071: Assignment Manager
**ID:** SCREEN-071
**Tier:** TIER 3
**Name:** Assignment Manager
**Route:** /app/education/assignment
**Persona:** Instructors
**Purpose:** Assignment creation and grading
**Navigation location:** Course management
**Required permissions:** Instructor
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Course management, education backend

### SCREEN-072: Assessment Taker
**ID:** SCREEN-072
**Tier:** TIER 3
**Name:** Assessment Taker
**Route:** /app/education/assessment
**Persona:** Students
**Purpose:** Take assessments
**Navigation location:** Student dashboard
**Required permissions:** Student
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Student dashboard, education backend

### SCREEN-073: Portfolio Viewer
**ID:** SCREEN-073
**Tier:** TIER 3
**Name:** Portfolio Viewer
**Route:** /app/education/portfolio
**Persona:** Students, Instructors
**Purpose:** View student portfolios
**Navigation location:** Student dashboard
**Required permissions:** Student, Instructor
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Student dashboard, education backend

### SCREEN-074: Competency Tracker
**ID:** SCREEN-074
**Tier:** TIER 3
**Name:** Competency Tracker
**Route:** /app/education/competency
**Persona:** Students, Instructors
**Purpose:** Track student competencies
**Navigation location:** Student dashboard, Instructor dashboard
**Required permissions:** Student, Instructor
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Student dashboard, instructor dashboard, education backend

### SCREEN-075: Certificate Viewer
**ID:** SCREEN-075
**Tier:** TIER 3
**Name:** Certificate Viewer
**Route:** /app/education/certificate
**Persona:** Students
**Purpose:** View earned certificates
**Navigation location:** Student dashboard
**Required permissions:** Student
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** Student dashboard, education backend

### SCREEN-076: AI Tutor
**ID:** SCREEN-076
**Tier:** TIER 3
**Name:** AI Tutor
**Route:** /app/education/tutor
**Persona:** Students
**Purpose:** AI-powered tutoring
**Navigation location:** Student dashboard, Laboratory interface
**Required permissions:** Student
**Backend dependency:** Education backend, AI runtime
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Student dashboard, laboratory interface, education backend, AI runtime

### SCREEN-077: Learning Analytics
**ID:** SCREEN-077
**Tier:** TIER 3
**Name:** Learning Analytics
**Route:** /app/education/analytics
**Persona:** Instructors, Administrators
**Purpose:** Student performance analytics
**Navigation location:** Instructor dashboard
**Required permissions:** Instructor, Admin
**Backend dependency:** Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Instructor dashboard, education backend

---

## TIER 4 — INSTITUTIONAL

### SCREEN-078: Institution Administration
**ID:** SCREEN-078
**Tier:** TIER 4
**Name:** Institution Administration
**Route:** /app/institution
**Persona:** Administrators
**Purpose:** Institution overview and management
**Navigation location:** Main navigation
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Application shell, authentication

### SCREEN-079: Organization Management
**ID:** SCREEN-079
**Tier:** TIER 4
**Name:** Organization Management
**Route:** /app/institution/organization
**Persona:** Administrators
**Purpose:** Organization structure management
**Navigation location:** Institution administration
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Institution administration, institutional backend

### SCREEN-080: User Management
**ID:** SCREEN-080
**Tier:** TIER 4
**Name:** User Management
**Route:** /app/institution/users
**Persona:** Administrators
**Purpose:** User and role management
**Navigation location:** Institution administration
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Institution administration, institutional backend

### SCREEN-081: Role Management
**ID:** SCREEN-081
**Tier:** TIER 4
**Name:** Role Management
**Route:** /app/institution/roles
**Persona:** Administrators
**Purpose:** Role definition and assignment
**Navigation location:** Institution administration
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Institution administration, institutional backend

### SCREEN-082: Permission Management
**ID:** SCREEN-082
**Tier:** TIER 4
**Name:** Permission Management
**Route:** /app/institution/permissions
**Persona:** Administrators
**Purpose:** Permission configuration
**Navigation location:** Institution administration
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Institution administration, institutional backend

### SCREEN-083: Licensing
**ID:** SCREEN-083
**Tier:** TIER 4
**Name:** Licensing
**Route:** /app/institution/licensing
**Persona:** Administrators
**Purpose:** License management
**Navigation location:** Institution administration
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Institution administration, institutional backend

### SCREEN-084: Seat Management
**ID:** SCREEN-084
**Tier:** TIER 4
**Name:** Seat Management
**Route:** /app/institution/seats
**Persona:** Administrators
**Purpose:** Seat allocation and tracking
**Navigation location:** Licensing
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Licensing, institutional backend

### SCREEN-085: Entitlement Management
**ID:** SCREEN-085
**Tier:** TIER 4
**Name:** Entitlement Management
**Route:** /app/institution/entitlements
**Persona:** Administrators
**Purpose:** Entitlement configuration
**Navigation location:** Licensing
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Licensing, institutional backend

### SCREEN-086: Subscription Management
**ID:** SCREEN-086
**Tier:** TIER 4
**Name:** Subscription Management
**Route:** /app/institution/subscription
**Persona:** Administrators
**Purpose:** Subscription management
**Navigation location:** Institution administration
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Institution administration, institutional backend

### SCREEN-087: Institution Settings
**ID:** SCREEN-087
**Tier:** TIER 4
**Name:** Institution Settings
**Route:** /app/institution/settings
**Persona:** Administrators
**Purpose:** Institution configuration
**Navigation location:** Institution administration
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Institution administration, institutional backend

### SCREEN-088: Administration
**ID:** SCREEN-088
**Tier:** TIER 4
**Name:** Administration
**Route:** /app/institution/admin
**Persona:** Administrators
**Purpose:** Administrative functions
**Navigation location:** Institution administration
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Institution administration, institutional backend

### SCREEN-089: Usage Analytics
**ID:** SCREEN-089
**Tier:** TIER 4
**Name:** Usage Analytics
**Route:** /app/institution/analytics
**Persona:** Administrators
**Purpose:** Institution usage analytics
**Navigation location:** Institution administration
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Institution administration, institutional backend

### SCREEN-090: License Management
**ID:** SCREEN-090
**Tier:** TIER 4
**Name:** License Management
**Route:** /app/institution/license
**Persona:** Administrators
**Purpose:** License configuration and monitoring
**Navigation location:** Licensing
**Required permissions:** Admin
**Backend dependency:** Institutional backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Licensing, institutional backend
**Classification:** DUPLICATE - Merge with SCREEN-067 (Licensing)

---

## TIER 5 — COLLABORATION

### SCREEN-091: Teams
**ID:** SCREEN-091
**Tier:** TIER 5
**Name:** Teams
**Route:** /app/collaboration/teams
**Persona:** All users
**Purpose:** Team management
**Navigation location:** Main navigation
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Application shell, authentication

### SCREEN-092: Projects
**ID:** SCREEN-092
**Tier:** TIER 5
**Name:** Projects
**Route:** /app/collaboration/projects
**Persona:** All users
**Purpose:** Shared project management
**Navigation location:** Teams
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Teams, collaboration backend
**Classification:** DUPLICATE - Merge with SCREEN-015 (Project Manager)

### SCREEN-093: Shared Workspaces
**ID:** SCREEN-093
**Tier:** TIER 5
**Name:** Shared Workspaces
**Route:** /app/collaboration/workspaces
**Persona:** All users
**Purpose:** Shared workspace management
**Navigation location:** Projects
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Projects, collaboration backend

### SCREEN-094: Comments
**ID:** SCREEN-094
**Tier:** TIER 5
**Name:** Comments
**Route:** /app/collaboration/comments
**Persona:** All users
**Purpose:** Comments on projects
**Navigation location:** Shared workspaces
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Shared workspaces, collaboration backend

### SCREEN-095: Annotations
**ID:** SCREEN-095
**Tier:** TIER 5
**Name:** Annotations
**Route:** /app/collaboration/annotations
**Persona:** All users
**Purpose:** Geometry annotations
**Navigation location:** Shared workspaces
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Shared workspaces, collaboration backend

### SCREEN-096: Reviews
**ID:** SCREEN-096
**Tier:** TIER 5
**Name:** Reviews
**Route:** /app/collaboration/reviews
**Persona:** All users
**Purpose:** Design reviews
**Navigation location:** Shared workspaces
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Shared workspaces, collaboration backend

### SCREEN-097: Approvals
**ID:** SCREEN-097
**Tier:** TIER 5
**Name:** Approvals
**Route:** /app/collaboration/approvals
**Persona:** All users
**Purpose:** Approval workflows
**Navigation location:** Shared workspaces
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Shared workspaces, collaboration backend

### SCREEN-098: Activity
**ID:** SCREEN-098
**Tier:** TIER 5
**Name:** Activity
**Route:** /app/collaboration/activity
**Persona:** All users
**Purpose:** Activity feed
**Navigation location:** Main navigation
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Application shell, collaboration backend

### SCREEN-099: Collaboration Notifications
**ID:** SCREEN-099
**Tier:** TIER 5
**Name:** Collaboration Notifications
**Route:** /app/collaboration/notifications
**Persona:** All users
**Purpose:** Collaboration-specific notifications
**Navigation location:** Activity
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Activity, collaboration backend

### SCREEN-100: Collaboration Sessions
**ID:** SCREEN-100
**Tier:** TIER 5
**Name:** Collaboration Sessions
**Route:** /app/collaboration/sessions
**Persona:** All users
**Purpose:** Real-time collaboration sessions
**Navigation location:** Shared workspaces
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** Shared workspaces, collaboration backend
**Classification:** FUTURE SCREEN (Real-time collaboration not yet implemented)

### SCREEN-101: Future Real-Time Collaboration
**ID:** SCREEN-101
**Tier:** TIER 5
**Name:** Future Real-Time Collaboration
**Route:** /app/collaboration/realtime
**Persona:** All users
**Purpose:** Future real-time collaboration features
**Navigation location:** Collaboration sessions
**Required permissions:** Authenticated
**Backend dependency:** Collaboration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** Collaboration sessions, collaboration backend
**Classification:** FUTURE SCREEN (Real-time collaboration not yet implemented)

---

## TIER 6 — IMMERSIVE/XR

### SCREEN-102: XR Dashboard
**ID:** SCREEN-102
**Tier:** TIER 6
**Name:** XR Dashboard
**Route:** /app/xr
**Persona:** XR users
**Purpose:** XR overview and navigation
**Navigation location:** Main navigation
**Required permissions:** Authenticated, XR capability
**Backend dependency:** XR backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** Application shell, authentication
**Classification:** FUTURE SCREEN (XR not yet implemented)

### SCREEN-103: AR
**ID:** SCREEN-103
**Tier:** TIER 6
**Name:** AR
**Route:** /app/xr/ar
**Persona:** XR users
**Purpose:** Augmented reality interface
**Navigation location:** XR dashboard
**Required permissions:** Authenticated, XR capability
**Backend dependency:** XR backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** XR dashboard, XR backend
**Classification:** FUTURE SCREEN (AR not yet implemented)

### SCREEN-104: MR
**ID:** SCREEN-104
**Tier:** TIER 6
**Name:** MR
**Route:** /app/xr/mr
**Persona:** XR users
**Purpose:** Mixed reality interface
**Navigation location:** XR dashboard
**Required permissions:** Authenticated, XR capability
**Backend dependency:** XR backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** XR dashboard, XR backend
**Classification:** FUTURE SCREEN (MR not yet implemented)

### SCREEN-105: VR
**ID:** SCREEN-105
**Tier:** TIER 6
**Name:** VR
**Route:** /app/xr/vr
**Persona:** XR users
**Purpose:** Virtual reality interface
**Navigation location:** XR dashboard
**Required permissions:** Authenticated, XR capability
**Backend dependency:** XR backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** XR dashboard, XR backend
**Classification:** FUTURE SCREEN (VR not yet implemented)

### SCREEN-106: Spatial Workspace
**ID:** SCREEN-106
**Tier:** TIER 6
**Name:** Spatial Workspace
**Route:** /app/xr/spatial
**Persona:** XR users
**Purpose:** Spatial computing workspace
**Navigation location:** XR dashboard
**Required permissions:** Authenticated, XR capability
**Backend dependency:** XR backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** XR dashboard, XR backend
**Classification:** FUTURE SCREEN (Spatial computing not yet implemented)

### SCREEN-107: Immersive Laboratory
**ID:** SCREEN-107
**Tier:** TIER 6
**Name:** Immersive Laboratory
**Route:** /app/xr/laboratory
**Persona:** Students, Instructors
**Purpose:** Immersive engineering laboratory
**Navigation location:** XR dashboard
**Required permissions:** Authenticated, XR capability, Education role
**Backend dependency:** XR backend, Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** XR dashboard, XR backend, Education backend
**Classification:** FUTURE SCREEN (Immersive laboratory not yet implemented)

### SCREEN-108: Digital Twin
**ID:** SCREEN-108
**Tier:** TIER 6
**Name:** Digital Twin
**Route:** /app/xr/digital-twin
**Persona:** Engineers
**Purpose:** Digital twin visualization
**Navigation location:** XR dashboard
**Required permissions:** Authenticated, XR capability
**Backend dependency:** XR backend, Geometry kernel
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** XR dashboard, XR backend, Geometry kernel
**Classification:** FUTURE SCREEN (Digital twin not yet implemented)

### SCREEN-109: Spatial Annotations
**ID:** SCREEN-109
**Tier:** TIER 6
**Name:** Spatial Annotations
**Route:** /app/xr/annotations
**Persona:** XR users
**Purpose:** Spatial annotation tools
**Navigation location:** Spatial workspace
**Required permissions:** Authenticated, XR capability
**Backend dependency:** XR backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** Spatial workspace, XR backend
**Classification:** FUTURE SCREEN (Spatial annotations not yet implemented)

### SCREEN-110: Immersive Learning
**ID:** SCREEN-110
**Tier:** TIER 6
**Name:** Immersive Learning
**Route:** /app/xr/learning
**Persona:** Students, Instructors
**Purpose:** Immersive learning experiences
**Navigation location:** XR dashboard
**Required permissions:** Authenticated, XR capability, Education role
**Backend dependency:** XR backend, Education backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** XR dashboard, XR backend, Education backend
**Classification:** FUTURE SCREEN (Immersive learning not yet implemented)

---

## TIER 7 — ECOSYSTEM/INTEGRATIONS

### SCREEN-111: XR Device Management
**ID:** SCREEN-111
**Tier:** TIER 6
**Name:** XR Device Management
**Route:** /app/xr/devices
**Persona:** Administrators, XR users
**Purpose:** XR device management
**Navigation location:** XR dashboard
**Required permissions:** Admin, XR capability
**Backend dependency:** XR backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** XR dashboard, XR backend
**Classification:** FUTURE SCREEN (XR device management not yet implemented)

### SCREEN-112: Future Multi-User Spatial Sessions
**ID:** SCREEN-112
**Tier:** TIER 6
**Name:** Future Multi-User Spatial Sessions
**Route:** /app/xr/multiuser
**Persona:** XR users
**Purpose:** Multi-user spatial collaboration
**Navigation location:** XR dashboard
**Required permissions:** Authenticated, XR capability
**Backend dependency:** XR backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** XR dashboard, XR backend
**Classification:** FUTURE SCREEN (Multi-user spatial sessions not yet implemented)

### SCREEN-113: Plugins
**ID:** SCREEN-113
**Tier:** TIER 7
**Name:** Plugins
**Route:** /app/plugins
**Persona:** All users
**Purpose:** Plugin overview
**Navigation location:** Main navigation
**Required permissions:** Authenticated
**Backend dependency:** Plugin backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** Application shell, authentication

### SCREEN-114: Plugin Manager
**ID:** SCREEN-114
**Tier:** TIER 7
**Name:** Plugin Manager
**Route:** /app/plugins/manager
**Persona:** All users
**Purpose:** Plugin installation and management
**Navigation location:** Plugins
**Required permissions:** Authenticated
**Backend dependency:** Plugin backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** Plugins, plugin backend

### SCREEN-115: Extensions
**ID:** SCREEN-115
**Tier:** TIER 7
**Name:** Extensions
**Route:** /app/plugins/extensions
**Persona:** All users
**Purpose:** Extension management
**Navigation location:** Plugins
**Required permissions:** Authenticated
**Backend dependency:** Plugin backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** Plugins, plugin backend

### SCREEN-116: MCP
**ID:** SCREEN-116
**Tier:** TIER 7
**Name:** MCP
**Route:** /app/integrations/mcp
**Persona:** Developers, Administrators
**Purpose:** MCP server management
**Navigation location:** Main navigation
**Required permissions:** Admin
**Backend dependency:** MCP backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** Application shell, authentication

### SCREEN-117: Figma
**ID:** SCREEN-117
**Tier:** TIER 7
**Name:** Figma
**Route:** /app/integrations/figma
**Persona:** Designers, Developers
**Purpose:** Figma integration
**Navigation location:** Integrations
**Required permissions:** Authenticated
**Backend dependency:** Figma backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** MCP, Figma backend

### SCREEN-118: Stitch
**ID:** SCREEN-118
**Tier:** TIER 7
**Name:** Stitch
**Route:** /app/integrations/stitch
**Persona:** Designers, Developers
**Purpose:** Stitch integration
**Navigation location:** Integrations
**Required permissions:** Authenticated
**Backend dependency:** Stitch backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** MCP, Stitch backend

### SCREEN-119: Git/GitHub
**ID:** SCREEN-119
**Tier:** TIER 7
**Name:** Git/GitHub
**Route:** /app/integrations/git
**Persona:** Developers
**Purpose:** Git/GitHub integration
**Navigation location:** Integrations
**Required permissions:** Authenticated
**Backend dependency:** Git backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P2
**Dependencies:** MCP, Git backend

### SCREEN-120: Blender
**ID:** SCREEN-120
**Tier:** TIER 7
**Name:** Blender
**Route:** /app/integrations/blender
**Persona:** 3D artists, Engineers
**Purpose:** Blender integration
**Navigation location:** Integrations
**Required permissions:** Authenticated
**Backend dependency:** Blender backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** MCP, Blender backend
**Classification:** FUTURE SCREEN (Blender integration not yet implemented)

### SCREEN-121: External CAD
**ID:** SCREEN-121
**Tier:** TIER 7
**Name:** External CAD
**Route:** /app/integrations/cad
**Persona:** Engineers
**Purpose:** External CAD integration
**Navigation location:** Integrations
**Required permissions:** Authenticated
**Backend dependency:** CAD backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** MCP, CAD backend
**Classification:** FUTURE SCREEN (External CAD integration not yet implemented)

### SCREEN-122: Import/Export Integrations
**ID:** SCREEN-122
**Tier:** TIER 7
**Name:** Import/Export Integrations
**Route:** /app/integrations/import-export
**Persona:** Engineers
**Purpose:** Import/export format integrations
**Navigation location:** Integrations
**Required permissions:** Authenticated
**Backend dependency:** Integration backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** MCP, integration backend
**Classification:** FUTURE SCREEN (Import/export integrations not yet implemented)

### SCREEN-123: API
**ID:** SCREEN-123
**Tier:** TIER 7
**Name:** API
**Route:** /app/integrations/api
**Persona:** Developers
**Purpose:** API documentation and management
**Navigation location:** Integrations
**Required permissions:** Authenticated
**Backend dependency:** API backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** MCP, API backend

### SCREEN-124: SDK
**ID:** SCREEN-124
**Tier:** TIER 7
**Name:** SDK
**Route:** /app/integrations/sdk
**Persona:** Developers
**Purpose:** SDK documentation and management
**Navigation location:** Integrations
**Required permissions:** Authenticated
**Backend dependency:** SDK backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** MCP, SDK backend

### SCREEN-125: Developer Tools
**ID:** SCREEN-125
**Tier:** TIER 7
**Name:** Developer Tools
**Route:** /app/integrations/developer-tools
**Persona:** Developers
**Purpose:** Developer tool integration
**Navigation location:** Integrations
**Required permissions:** Authenticated
**Backend dependency:** Developer backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** MCP, developer backend

### SCREEN-126: Integration Marketplace/Catalog
**ID:** SCREEN-126
**Tier:** TIER 7
**Name:** Integration Marketplace/Catalog
**Route:** /app/integrations/marketplace
**Persona:** All users
**Purpose:** Integration marketplace
**Navigation location:** Integrations
**Required permissions:** Authenticated
**Backend dependency:** Marketplace backend
**Current implementation state:** PLANNED
**UI state:** PLANNED
**Data state:** PLANNED
**Logic state:** PLANNED
**Priority:** P3
**Dependencies:** MCP, marketplace backend
**Classification:** FUTURE SCREEN (Integration marketplace not yet implemented)

---

## SCREEN SUMMARY

**Total Entries:** 126 (original 110 + 8 new identity/onboarding screens)
**Confirmed Unique Screens:** 99 (original 91 + 8 new identity/onboarding screens)
**UI Components (not screens):** 7 (original 6 + 1 new Workspace Switcher)
**Duplicates:** 2
**Future Screens:** 14
**Total Distinct Product Surfaces:** 99 screens + 7 UI components = 106 total

**Tier Breakdown (Updated):**
- TIER 0 (Platform Foundation): SCREEN-001 through SCREEN-134 (30 screens + 5 UI components = 35 total)
- TIER 1 (Core Engineering): SCREEN-030 through SCREEN-048 (16 screens + 2 UI components = 18 total)
- TIER 2 (AI Engineering): SCREEN-049 through SCREEN-059 (11 screens)
- TIER 3 (Education): SCREEN-060 through SCREEN-077 (18 screens)
- TIER 4 (Institutional): SCREEN-078 through SCREEN-090 (12 screens + 1 duplicate = 13 total)
- TIER 5 (Collaboration): SCREEN-091 through SCREEN-101 (8 screens + 1 duplicate + 2 future = 11 total)
- TIER 6 (Immersive/XR): SCREEN-102 through SCREEN-112 (11 future screens)
- TIER 7 (Ecosystem/Integrations): SCREEN-113 through SCREEN-126 (9 screens + 4 future = 13 total)

**Classification Breakdown:**
- SCREEN: 99 confirmed unique screens (increased from 91)
- UI COMPONENT: 7 reusable components (not standalone screens)
- DUPLICATE: 2 screens to merge with parent screens
- FUTURE SCREEN: 14 screens to scaffold with "COMING SOON" markers

**Implementation State Breakdown:**
- PLANNED: 76 screens (original 68 + 8 new identity/onboarding screens)
- SCAFFOLDED: 20 screens (17 new Help screens + 3 existing)
- PARTIALLY_CONNECTED: 3 screens (current implementation)
- CONNECTED: 0 screens
- TESTED: 0 screens
- PRODUCTION_READY: 0 screens

**Priority Breakdown:**
- P0 (Blocking foundation): 7 screens (original 3 + 4 new identity/onboarding screens)
- P1 (Core product): 27 screens (original 25 + 2 new identity/onboarding screens)
- P2 (Important): 63 screens
- P3 (Future): 32 screens

**Registry Status:** Screen IDs have been renumbered to resolve conflicts. All 99 screens now have unique IDs. 8 new identity/onboarding screens have been registered. See REGISTRY_VALIDATION.md for details.

---

## NOTES

**Screen Count Adjustment:** Original megaplan listed 94 screens. This registry has been audited and corrected to 78 confirmed unique screens + 6 UI components = 84 total distinct product surfaces (reduced from original 94).

**Audit Status:** See SCREEN_REGISTRY_AUDIT.md for detailed classification of all 110 entries.

**Current Implementation:** 3 screens are partially connected (Application shell, Workspace with geometry/AI panels). These represent the current single-screen workspace implementation.

**All Confirmed Screens Must Be Scaffolded:** Per the execution gate instructions, all 78 confirmed unique screens should eventually be scaffolded, navigable, and visually designed, even if backend functionality is not yet connected.

**Future Screens:** 14 screens are marked as future functionality and should be scaffolded with "COMING SOON" or "FUTURE FEATURE" markers.

**Tiers are Organizational Groups:** Tiers are for organization, not UI availability gates. All tiers should have UI/UX surfaces available.

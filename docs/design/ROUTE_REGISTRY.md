# ZYLFORGE ROUTE REGISTRY

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Centralized route registry mapping all screens and UI components to routes

---

## ROUTE REGISTRY PHILOSOPHY

**Centralized Routes:** All routes defined in one location for automated validation
**Screen-Route Correspondence:** Every confirmed screen has a deterministic route
**Route Validation:** Automated validation ensures no missing routes
**UI Component Routes:** UI components may not have standalone routes (integrated into screens)

---

## ROUTE CLASSIFICATION

**SCREEN_ROUTE:** Standalone screen with unique route
**UI_COMPONENT_ROUTE:** UI component integrated into screens (may not have standalone route)
**DUPLICATE_ROUTE:** Duplicate screen to merge with parent screen
**FUTURE_ROUTE:** Future screen with route (marked as coming soon)

---

## TIER 0 — PLATFORM FOUNDATION

### SCREEN-001: Landing Page
**Route:** /
**Type:** SCREEN_ROUTE
**Component:** LandingPage
**Status:** PLANNED
**Permissions:** None

### SCREEN-002: Documentation
**Route:** /docs
**Type:** SCREEN_ROUTE
**Component:** Documentation
**Status:** PLANNED
**Permissions:** None

### SCREEN-003: Community
**Route:** /community
**Type:** SCREEN_ROUTE
**Component:** Community
**Status:** PLANNED
**Permissions:** None

### SCREEN-004: Application Shell
**Route:** /app
**Type:** SCREEN_ROUTE
**Component:** ApplicationShell
**Status:** PARTIALLY_CONNECTED
**Permissions:** Authenticated

### SCREEN-005: Main Navigation
**Route:** /app/nav
**Type:** UI_COMPONENT_ROUTE
**Component:** MainNavigation
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Integrated into ApplicationShell

### SCREEN-006: Project Switcher
**Route:** /app/projects/switch
**Type:** UI_COMPONENT_ROUTE
**Component:** ProjectSwitcher
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Integrated into ApplicationShell

### SCREEN-007: Command Palette
**Route:** /app/command
**Type:** UI_COMPONENT_ROUTE
**Component:** CommandPalette
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Global overlay (Cmd/Ctrl+K)

### SCREEN-008: Notifications
**Route:** /app/notifications
**Type:** UI_COMPONENT_ROUTE
**Component:** Notifications
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Drawer/overlay integrated into ApplicationShell

### SCREEN-009: User/Account Surfaces
**Route:** /app/account
**Type:** SCREEN_ROUTE
**Component:** UserAccount
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-010: System Status
**Route:** /app/status
**Type:** SCREEN_ROUTE
**Component:** SystemStatus
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-011: Tutorials
**Route:** /help/tutorials
**Type:** SCREEN_ROUTE
**Component:** Tutorials
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-012: Learning Center
**Route:** /help/learning
**Type:** SCREEN_ROUTE
**Component:** LearningCenter
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-013: User Guide
**Route:** /help/user-guide
**Type:** SCREEN_ROUTE
**Component:** UserGuide
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-014: Engineering Manuals
**Route:** /help/engineering-manuals
**Type:** SCREEN_ROUTE
**Component:** EngineeringManuals
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-015: Documentation Hub
**Route:** /help/documentation
**Type:** SCREEN_ROUTE
**Component:** Documentation
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-016: API Documentation
**Route:** /help/api-docs
**Type:** SCREEN_ROUTE
**Component:** ApiDocs
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-017: Keyboard Shortcuts
**Route:** /help/shortcuts
**Type:** SCREEN_ROUTE
**Component:** KeyboardShortcuts
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-018: Command Reference
**Route:** /help/commands
**Type:** SCREEN_ROUTE
**Component:** CommandReference
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-019: AI Assistant Guide
**Route:** /help/ai-guide
**Type:** SCREEN_ROUTE
**Component:** AiGuide
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-020: Engineering Concepts
**Route:** /help/concepts
**Type:** SCREEN_ROUTE
**Component:** EngineeringConcepts
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-021: Education Guide
**Route:** /help/education
**Type:** SCREEN_ROUTE
**Component:** EducationGuide
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-022: What's New
**Route:** /help/whats-new
**Type:** SCREEN_ROUTE
**Component:** WhatsNew
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-023: Release Notes
**Route:** /help/release-notes
**Type:** SCREEN_ROUTE
**Component:** ReleaseNotes
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-024: Troubleshooting
**Route:** /help/troubleshooting
**Type:** SCREEN_ROUTE
**Component:** Troubleshooting
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-025: Diagnostics
**Route:** /help/diagnostics
**Type:** SCREEN_ROUTE
**Component:** Diagnostics
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-026: Report Problem
**Route:** /help/report
**Type:** SCREEN_ROUTE
**Component:** ReportProblem
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-027: About ZylForge
**Route:** /help/about
**Type:** SCREEN_ROUTE
**Component:** About
**Status:** SCAFFOLDED
**Permissions:** Public

### SCREEN-001: Help
**Route:** /app/help
**Type:** SCREEN_ROUTE
**Component:** Help
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-002: Onboarding
**Route:** /app/onboarding
**Type:** SCREEN_ROUTE
**Component:** Onboarding
**Status:** PLANNED
**Permissions:** New user

### SCREEN-013: Settings
**Route:** /app/settings
**Type:** SCREEN_ROUTE
**Component:** Settings
**Status:** PLANNED
**Permissions:** Authenticated

---

## TIER 1 — CORE ENGINEERING

### SCREEN-014: Workspace
**Route:** /app/workspace
**Type:** SCREEN_ROUTE
**Component:** Workspace
**Status:** PARTIALLY_CONNECTED
**Permissions:** Authenticated

### SCREEN-015: Project Manager
**Route:** /app/projects
**Type:** SCREEN_ROUTE
**Component:** ProjectManager
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-016: Geometry Viewer
**Route:** /app/geometry/viewer
**Type:** SCREEN_ROUTE
**Component:** GeometryViewer
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-017: Constraint Editor
**Route:** /app/constraints/editor
**Type:** SCREEN_ROUTE
**Component:** ConstraintEditor
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-018: Validation Report
**Route:** /app/validation/report
**Type:** SCREEN_ROUTE
**Component:** ValidationReport
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-019: Manufacturing Feasibility
**Route:** /app/manufacturing/feasibility
**Type:** SCREEN_ROUTE
**Component:** ManufacturingFeasibility
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-020: Cost Estimator
**Route:** /app/manufacturing/cost
**Type:** SCREEN_ROUTE
**Component:** CostEstimator
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-021: Model Tree
**Route:** /app/geometry/tree
**Type:** UI_COMPONENT_ROUTE
**Component:** ModelTree
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Integrated into Workspace

### SCREEN-022: Properties/Inspector
**Route:** /app/geometry/properties
**Type:** UI_COMPONENT_ROUTE
**Component:** PropertiesInspector
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Integrated into Workspace

### SCREEN-023: STEP Workflows
**Route:** /app/geometry/step
**Type:** SCREEN_ROUTE
**Component:** StepWorkflows
**Status:** PARTIALLY_CONNECTED
**Permissions:** Authenticated

### SCREEN-024: Geometry Analysis
**Route:** /app/geometry/analysis
**Type:** SCREEN_ROUTE
**Component:** GeometryAnalysis
**Status:** PARTIALLY_CONNECTED
**Permissions:** Authenticated

### SCREEN-025: Validation
**Route:** /app/validation
**Type:** SCREEN_ROUTE
**Component:** Validation
**Status:** PARTIALLY_CONNECTED
**Permissions:** Authenticated

### SCREEN-026: Watertightness
**Route:** /app/validation/watertightness
**Type:** SCREEN_ROUTE
**Component:** Watertightness
**Status:** PARTIALLY_CONNECTED
**Permissions:** Authenticated

### SCREEN-027: Measurement
**Route:** /app/geometry/measurement
**Type:** SCREEN_ROUTE
**Component:** Measurement
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-028: Project Management
**Route:** /app/projects/manage
**Type:** SCREEN_ROUTE
**Component:** ProjectManagement
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-029: File Management
**Route:** /app/files
**Type:** SCREEN_ROUTE
**Component:** FileManagement
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-030: Engineering Tools
**Route:** /app/tools
**Type:** SCREEN_ROUTE
**Component:** EngineeringTools
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-031: Export/Import
**Route:** /app/files/export-import
**Type:** SCREEN_ROUTE
**Component:** ExportImport
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-032: Engineering History
**Route:** /app/history
**Type:** SCREEN_ROUTE
**Component:** EngineeringHistory
**Status:** PLANNED
**Permissions:** Authenticated

---

## TIER 2 — AI ENGINEERING

### SCREEN-033: AI Assistant
**Route:** /app/ai/assistant
**Type:** SCREEN_ROUTE
**Component:** AIAssistant
**Status:** PARTIALLY_CONNECTED
**Permissions:** Authenticated

### SCREEN-034: Engineering Copilot
**Route:** /app/ai/copilot
**Type:** SCREEN_ROUTE
**Component:** EngineeringCopilot
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-035: Intent Interpretation
**Route:** /app/ai/intent
**Type:** SCREEN_ROUTE
**Component:** IntentInterpretation
**Status:** PARTIALLY_CONNECTED
**Permissions:** Authenticated

### SCREEN-036: AI Actions
**Route:** /app/ai/actions
**Type:** SCREEN_ROUTE
**Component:** AIActions
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-037: Tool Execution
**Route:** /app/ai/tools
**Type:** SCREEN_ROUTE
**Component:** ToolExecution
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-038: AI Proposals
**Route:** /app/ai/proposals
**Type:** SCREEN_ROUTE
**Component:** AIProposals
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-039: Validation Feedback
**Route:** /app/ai/validation-feedback
**Type:** SCREEN_ROUTE
**Component:** ValidationFeedback
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-040: Prompt/Context Management
**Route:** /app/ai/context
**Type:** SCREEN_ROUTE
**Component:** PromptContextManagement
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-041: Model Configuration
**Route:** /app/ai/model
**Type:** SCREEN_ROUTE
**Component:** ModelConfiguration
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-042: AI History
**Route:** /app/ai/history
**Type:** SCREEN_ROUTE
**Component:** AIHistory
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-043: AI-Generated Engineering Workflows
**Route:** /app/ai/workflows
**Type:** SCREEN_ROUTE
**Component:** AIGeneratedWorkflows
**Status:** PLANNED
**Permissions:** Authenticated

---

## TIER 3 — EDUCATION

### SCREEN-044: Education Dashboard
**Route:** /app/education
**Type:** SCREEN_ROUTE
**Component:** EducationDashboard
**Status:** PLANNED
**Permissions:** Education role

### SCREEN-045: Institution Management
**Route:** /app/education/institution
**Type:** SCREEN_ROUTE
**Component:** InstitutionManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-046: Faculty Management
**Route:** /app/education/faculty
**Type:** SCREEN_ROUTE
**Component:** FacultyManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-047: Department Management
**Route:** /app/education/department
**Type:** SCREEN_ROUTE
**Component:** DepartmentManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-048: Program Management
**Route:** /app/education/program
**Type:** SCREEN_ROUTE
**Component:** ProgramManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-049: Course Management
**Route:** /app/education/course
**Type:** SCREEN_ROUTE
**Component:** CourseManagement
**Status:** PLANNED
**Permissions:** Instructor, Admin

### SCREEN-050: Class Management
**Route:** /app/education/class
**Type:** SCREEN_ROUTE
**Component:** ClassManagement
**Status:** PLANNED
**Permissions:** Instructor

### SCREEN-051: Lesson Editor
**Route:** /app/education/lesson
**Type:** SCREEN_ROUTE
**Component:** LessonEditor
**Status:** PLANNED
**Permissions:** Instructor

### SCREEN-052: Student Dashboard
**Route:** /app/education/student
**Type:** SCREEN_ROUTE
**Component:** StudentDashboard
**Status:** PLANNED
**Permissions:** Student

### SCREEN-053: Instructor Dashboard
**Route:** /app/education/instructor
**Type:** SCREEN_ROUTE
**Component:** InstructorDashboard
**Status:** PLANNED
**Permissions:** Instructor

### SCREEN-054: Laboratory Interface
**Route:** /app/education/laboratory
**Type:** SCREEN_ROUTE
**Component:** LaboratoryInterface
**Status:** PLANNED
**Permissions:** Student, Instructor

### SCREEN-055: Assignment Manager
**Route:** /app/education/assignment
**Type:** SCREEN_ROUTE
**Component:** AssignmentManager
**Status:** PLANNED
**Permissions:** Instructor

### SCREEN-056: Assessment Taker
**Route:** /app/education/assessment
**Type:** SCREEN_ROUTE
**Component:** AssessmentTaker
**Status:** PLANNED
**Permissions:** Student

### SCREEN-057: Portfolio Viewer
**Route:** /app/education/portfolio
**Type:** SCREEN_ROUTE
**Component:** PortfolioViewer
**Status:** PLANNED
**Permissions:** Student, Instructor

### SCREEN-058: Competency Tracker
**Route:** /app/education/competency
**Type:** SCREEN_ROUTE
**Component:** CompetencyTracker
**Status:** PLANNED
**Permissions:** Student, Instructor

### SCREEN-059: Certificate Viewer
**Route:** /app/education/certificate
**Type:** SCREEN_ROUTE
**Component:** CertificateViewer
**Status:** PLANNED
**Permissions:** Student

### SCREEN-060: AI Tutor
**Route:** /app/education/tutor
**Type:** SCREEN_ROUTE
**Component:** AITutor
**Status:** PLANNED
**Permissions:** Student

### SCREEN-061: Learning Analytics
**Route:** /app/education/analytics
**Type:** SCREEN_ROUTE
**Component:** LearningAnalytics
**Status:** PLANNED
**Permissions:** Instructor, Admin

---

## TIER 4 — INSTITUTIONAL

### SCREEN-062: Institution Administration
**Route:** /app/institution
**Type:** SCREEN_ROUTE
**Component:** InstitutionAdministration
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-063: Organization Management
**Route:** /app/institution/organization
**Type:** SCREEN_ROUTE
**Component:** OrganizationManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-064: User Management
**Route:** /app/institution/users
**Type:** SCREEN_ROUTE
**Component:** UserManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-065: Role Management
**Route:** /app/institution/roles
**Type:** SCREEN_ROUTE
**Component:** RoleManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-066: Permission Management
**Route:** /app/institution/permissions
**Type:** SCREEN_ROUTE
**Component:** PermissionManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-067: Licensing
**Route:** /app/institution/licensing
**Type:** SCREEN_ROUTE
**Component:** Licensing
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-068: Seat Management
**Route:** /app/institution/seats
**Type:** SCREEN_ROUTE
**Component:** SeatManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-069: Entitlement Management
**Route:** /app/institution/entitlements
**Type:** SCREEN_ROUTE
**Component:** EntitlementManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-070: Subscription Management
**Route:** /app/institution/subscription
**Type:** SCREEN_ROUTE
**Component:** SubscriptionManagement
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-071: Institution Settings
**Route:** /app/institution/settings
**Type:** SCREEN_ROUTE
**Component:** InstitutionSettings
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-072: Administration
**Route:** /app/institution/admin
**Type:** SCREEN_ROUTE
**Component:** Administration
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-073: Usage Analytics
**Route:** /app/institution/analytics
**Type:** SCREEN_ROUTE
**Component:** UsageAnalytics
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-074: License Management
**Route:** /app/institution/license
**Type:** DUPLICATE_ROUTE
**Component:** LicenseManagement
**Status:** PLANNED
**Permissions:** Admin
**Note:** Duplicate of SCREEN-067 - merge with /app/institution/licensing

---

## TIER 5 — COLLABORATION

### SCREEN-075: Teams
**Route:** /app/collaboration/teams
**Type:** SCREEN_ROUTE
**Component:** Teams
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-076: Projects
**Route:** /app/collaboration/projects
**Type:** DUPLICATE_ROUTE
**Component:** Projects
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Duplicate of SCREEN-015 - merge with /app/projects

### SCREEN-077: Shared Workspaces
**Route:** /app/collaboration/workspaces
**Type:** SCREEN_ROUTE
**Component:** SharedWorkspaces
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-078: Comments
**Route:** /app/collaboration/comments
**Type:** SCREEN_ROUTE
**Component:** Comments
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-079: Annotations
**Route:** /app/collaboration/annotations
**Type:** SCREEN_ROUTE
**Component:** Annotations
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-080: Reviews
**Route:** /app/collaboration/reviews
**Type:** SCREEN_ROUTE
**Component:** Reviews
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-081: Approvals
**Route:** /app/collaboration/approvals
**Type:** SCREEN_ROUTE
**Component:** Approvals
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-082: Activity
**Route:** /app/collaboration/activity
**Type:** SCREEN_ROUTE
**Component:** Activity
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-083: Collaboration Notifications
**Route:** /app/collaboration/notifications
**Type:** SCREEN_ROUTE
**Component:** CollaborationNotifications
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-084: Collaboration Sessions
**Route:** /app/collaboration/sessions
**Type:** FUTURE_ROUTE
**Component:** CollaborationSessions
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Future real-time collaboration

### SCREEN-085: Future Real-Time Collaboration
**Route:** /app/collaboration/realtime
**Type:** FUTURE_ROUTE
**Component:** FutureRealTimeCollaboration
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Future real-time collaboration

---

## TIER 6 — IMMERSIVE/XR

### SCREEN-086: XR Dashboard
**Route:** /app/xr
**Type:** FUTURE_ROUTE
**Component:** XRDashboard
**Status:** PLANNED
**Permissions:** Authenticated, XR capability
**Note:** Future XR

### SCREEN-087: AR
**Route:** /app/xr/ar
**Type:** FUTURE_ROUTE
**Component:** AR
**Status:** PLANNED
**Permissions:** Authenticated, XR capability
**Note:** Future AR

### SCREEN-088: MR
**Route:** /app/xr/mr
**Type:** FUTURE_ROUTE
**Component:** MR
**Status:** PLANNED
**Permissions:** Authenticated, XR capability
**Note:** Future MR

### SCREEN-089: VR
**Route:** /app/xr/vr
**Type:** FUTURE_ROUTE
**Component:** VR
**Status:** PLANNED
**Permissions:** Authenticated, XR capability
**Note:** Future VR

### SCREEN-090: Spatial Workspace
**Route:** /app/xr/spatial
**Type:** FUTURE_ROUTE
**Component:** SpatialWorkspace
**Status:** PLANNED
**Permissions:** Authenticated, XR capability
**Note:** Future spatial computing

### SCREEN-091: Immersive Laboratory
**Route:** /app/xr/laboratory
**Type:** FUTURE_ROUTE
**Component:** ImmersiveLaboratory
**Status:** PLANNED
**Permissions:** Authenticated, XR capability, Education role
**Note:** Future immersive laboratory

### SCREEN-092: Digital Twin
**Route:** /app/xr/digital-twin
**Type:** FUTURE_ROUTE
**Component:** DigitalTwin
**Status:** PLANNED
**Permissions:** Authenticated, XR capability
**Note:** Future digital twin

### SCREEN-093: Spatial Annotations
**Route:** /app/xr/annotations
**Type:** FUTURE_ROUTE
**Component:** SpatialAnnotations
**Status:** PLANNED
**Permissions:** Authenticated, XR capability
**Note:** Future spatial annotations

### SCREEN-094: Immersive Learning
**Route:** /app/xr/learning
**Type:** FUTURE_ROUTE
**Component:** ImmersiveLearning
**Status:** PLANNED
**Permissions:** Authenticated, XR capability, Education role
**Note:** Future immersive learning

### SCREEN-095: XR Device Management
**Route:** /app/xr/devices
**Type:** FUTURE_ROUTE
**Component:** XRDeviceManagement
**Status:** PLANNED
**Permissions:** Admin, XR capability
**Note:** Future XR device management

### SCREEN-096: Future Multi-User Spatial Sessions
**Route:** /app/xr/multiuser
**Type:** FUTURE_ROUTE
**Component:** FutureMultiUserSpatialSessions
**Status:** PLANNED
**Permissions:** Authenticated, XR capability
**Note:** Future multi-user spatial sessions

---

## TIER 7 — ECOSYSTEM/INTEGRATIONS

### SCREEN-097: Plugins
**Route:** /app/plugins
**Type:** SCREEN_ROUTE
**Component:** Plugins
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-098: Plugin Manager
**Route:** /app/plugins/manager
**Type:** SCREEN_ROUTE
**Component:** PluginManager
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-099: Extensions
**Route:** /app/plugins/extensions
**Type:** SCREEN_ROUTE
**Component:** Extensions
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-100: MCP
**Route:** /app/integrations/mcp
**Type:** SCREEN_ROUTE
**Component:** MCP
**Status:** PLANNED
**Permissions:** Admin

### SCREEN-101: Figma
**Route:** /app/integrations/figma
**Type:** SCREEN_ROUTE
**Component:** Figma
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-102: Stitch
**Route:** /app/integrations/stitch
**Type:** SCREEN_ROUTE
**Component:** Stitch
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-103: Git/GitHub
**Route:** /app/integrations/git
**Type:** SCREEN_ROUTE
**Component:** GitGitHub
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-104: Blender
**Route:** /app/integrations/blender
**Type:** FUTURE_ROUTE
**Component:** Blender
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Future Blender integration

### SCREEN-105: External CAD
**Route:** /app/integrations/cad
**Type:** FUTURE_ROUTE
**Component:** ExternalCAD
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Future external CAD integration

### SCREEN-106: Import/Export Integrations
**Route:** /app/integrations/import-export
**Type:** FUTURE_ROUTE
**Component:** ImportExportIntegrations
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Future import/export integrations

### SCREEN-107: API
**Route:** /app/integrations/api
**Type:** SCREEN_ROUTE
**Component:** API
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-108: SDK
**Route:** /app/integrations/sdk
**Type:** SCREEN_ROUTE
**Component:** SDK
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-109: Developer Tools
**Route:** /app/integrations/developer-tools
**Type:** SCREEN_ROUTE
**Component:** DeveloperTools
**Status:** PLANNED
**Permissions:** Authenticated

### SCREEN-110: Integration Marketplace/Catalog
**Route:** /app/integrations/marketplace
**Type:** FUTURE_ROUTE
**Component:** IntegrationMarketplace
**Status:** PLANNED
**Permissions:** Authenticated
**Note:** Future integration marketplace

---

## ROUTE SUMMARY

**Total Routes:** 110 (original registry)
**Confirmed Screen Routes:** 91 (increased from 78 due to Help/Documentation system addition)
**UI Component Routes:** 6 (integrated into screens)
**Duplicate Routes:** 2 (to merge)
**Future Routes:** 14 (marked as coming soon)
**Total Distinct Routes:** 91 screen routes + 6 UI components = 97 total

**Route Types:**
- SCREEN_ROUTE: 91 confirmed screen routes (increased from 78)
- UI_COMPONENT_ROUTE: 6 UI component routes
- DUPLICATE_ROUTE: 2 duplicate routes (to merge)
- FUTURE_ROUTE: 14 future routes (coming soon)

**Note:** Route IDs require renumbering to resolve conflicts after Help system addition. This will be addressed in a follow-up update.

---

## ROUTE VALIDATION

**Validation Rules:**
1. Every confirmed screen must have a unique route
2. Route registry must correspond to screen registry
3. Missing routes should be detectable via automated validation
4. Duplicate routes should be merged with parent routes
5. Future routes should be marked as "COMING SOON"

**Validation Checklist:**
- [ ] All 78 confirmed screens have routes defined
- [ ] All 6 UI components have routes defined
- [ ] 2 duplicate routes identified for merging
- [ ] 14 future routes marked as coming soon
- [ ] Route registry corresponds to screen registry
- [ ] No missing routes detected
- [ ] No duplicate routes (except identified duplicates)

---

## NEXT STEPS

1. **Implement Route Configuration:** Create route configuration in React Router
2. **Implement Route Validation:** Create automated validation script
3. **Implement Route Guards:** Implement permission-based route guards
4. **Implement Route Transitions:** Implement route transition animations
5. **Implement Route Metadata:** Implement route metadata for SEO and analytics

---

## CONCLUSION

The ZylForge route registry is defined with 78 confirmed screen routes, 6 UI component routes, 2 duplicate routes (to merge), and 14 future routes (marked as coming soon). The route registry corresponds to the screen registry and provides centralized route management for automated validation. All confirmed screens have deterministic routes, and future routes are clearly marked for implementation with "COMING SOON" markers.

---

## PHASE 3 — ROUTE RECONCILIATION ADDENDUM

**Date:** 2026-08-17

The Engineering Command Center and Education Learning Experience are now live
destinations. This addendum records their routing contract; component-level
numbering in the body above remains pending the previously noted renumber.

| Route | Component | Status |
|---|---|---|
| `/app/engineering` | `EngineeringCommandCenter` | NAVIGABLE (LIVE geometry view reused) |
| `/app/engineering/workbench` | `StepViewer` | LIVE (OCCT STEP load + measured geometry) |
| `/app/engineering/cad` `/geometry` `/validation` `/analysis` `/manufacturing` | `EngineeringCommandCenter` | NAVIGABLE (same destination; deep-links preserved) |
| `/app/education` | `LearningExperience` | SCAFFOLDED (learning path; only 3D Model step LIVE) |
| `/app/education/student` `/lecturer` `/courses` `/labs` etc. | `EducationScreen` (registry) | SCAFFOLDED / COMING ONLINE (unchanged) |
| `/app/institution` + children | `InstitutionScreen` (registry) | SCAFFOLDED / COMING ONLINE (unchanged) |

No new top-level routes were introduced and no duplicate route was added:
`/app/engineering` and `/app/education` already existed and were upgraded in
place.

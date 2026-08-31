# ZYLFORGE MEGAPLAN

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Architecture:** Rust workspace + Tauri 2 + TypeScript frontend + OCCT 8.0.0
**Time Horizon:** 12+ months (multi-horizon roadmap)

---

## 1. EXECUTIVE SUMMARY

ZylForge MR is an AI-native Engineering Intelligence Operating System built on a deterministic geometry kernel (OCCT 8.0.0), a probabilistic AI agent layer, and a Tauri 2 desktop interface. The platform translates human intent into physically valid, manufacturable reality through engineering intelligence workflows.

**Current State:** Phase 1 complete - Real geometry kernel with isolated STEP ingestion, 20/20 tests passing, basic Tauri desktop UI.

**Strategic Pivot:** Do not build "Autodesk + AI." Build "Engineering Intelligence Operating System" that binds geometry, intent, validation, and manufacturing through a semantic layer.

**Product Vision:** ZylForge becomes the missing semantic and transactional layer between engineering intent and physical realization - the Engineering Intelligence Operating System (EI-OS).

**Key Differentiators:**
- Physics-first geometry kernel (OCCT 8.0.0, deterministic)
- Isolated STEP parsing (robustness boundary)
- AI-native engineering workflows (intent → validation → manufacturing)
- Offline-first architecture (no cloud dependency for core)
- Future verticals: Education, Institutional SaaS, Immersive/XR

**Immediate Priority:** Stabilize current architecture, establish design system, build component architecture, then expand to education vertical.

---

## 2. CURRENT VERIFIED STATE

### Repository Identity
- **Architecture:** Rust workspace + Tauri 2 + TypeScript frontend + OCCT 8.0.0
- **Workspace Members:** 3 (kernel, step-parser, desktop/src-tauri)
- **Geometry Kernel:** Real OCCT 8.0.0 implementation (not mock)
- **Tests:** 20/20 passing (7 geometry, 6 parser, 1 EIM, 2 AI, 3 sync, 1 init)
- **Git State:** Branch master, HEAD 9fdd060, tag phase-1-complete
- **Uncommitted Changes:** 3 modified files + 4 untracked files + audit directory

### Kernel Status
**Geometry:** IMPLEMENTED (real OCCT 8.0.0, 7/7 tests passing)
**AI:** MOCK (Phase 0a, real inference planned)
**EIM:** STRUCTURAL (data structures, no validation logic)
**Sync:** IMPLEMENTED (Automerge CRDT, 3/3 tests passing)

### Frontend Status
**Framework:** Vite + TypeScript + Tauri 2
**UI:** Single-screen workspace (inline HTML/CSS/JS)
**Components:** None (empty directories)
**Routing:** None (single-page application)
**State Management:** Ad-hoc (JavaScript variables)
**Design System:** CSS variables only (no component library)

### Skills
**Total:** 35 skills (20 Microsoft + 15 OpenCode/Stitch)
**Critical:** frontend-design-review, mcp-builder, skill-creator, generate-design, code-to-design, react-components
**Dependency:** 15 Stitch skills require Stitch MCP (not configured)

### MCP
**Available:** Filesystem, Git, Web/Documentation (built-in)
**Configured but Not Connected:** TestSprite
**Not Configured (High Priority):** Google Stitch, Figma, Playwright
**Not Configured (Medium Priority):** GitHub

### Education
**Status:** ABSENT (only aspirational mentions in research document)

### Immersive/XR
**Status:** ABSENT (only aspirational mentions in research document)

### Unreal Engine
**Status:** ABSENT (0 files match "unreal" in source code)

---

## 3. PRODUCT VISION

### Mission
ZylForge is an AI-native Engineering Intelligence Operating System that translates human intent into physically valid, manufacturable reality by integrating a deterministic engineering kernel, a multi-agent AI system, and a spatial computing interface with a global manufacturing and knowledge marketplace.

### Vision Statement
Become the Engineering Intelligence Operating System (EI-OS) that binds geometry, intent, validation, and manufacturing through a semantic layer - the missing link between engineering intent and physical realization.

### Product Philosophy
**Physics-First:** Every value comes from deterministic kernel computation, never fabricated.
**Robustness-First:** All user input runs in isolated processes, crashes contained.
**Offline-First:** Core functionality works without cloud dependency.
**AI-Native:** AI is not a chatbot - it's an intent interpretation and proposal engine.
**Semantic-First:** Engineering intent is represented as structured data, not just geometry.

### Target Users
**Primary:** Professional engineers, CAD users, manufacturing professionals
**Secondary:** Students (education vertical), Institutions (SaaS vertical)
**Future:** XR users (immersive vertical), Developers (plugin ecosystem)

### Market Position
**Not:** Better CAD tool (cannot compete with Autodesk/Siemens)
**Yes:** Semantic layer above CAD, intelligence layer between intent and manufacturing
**Differentiation:** Engineering intelligence, not geometry modeling

---

## 4. PRODUCT ARCHITECTURE

### Platform Architecture

```
                    ZylForge Platform
                           |
             +-------------+-------------+
             |             |             |
       Engineering     Education      Immersive
       ZylForge MR     ZylForge Edu    ZylForge XR
             |             |             |
             +-------------+-------------+
                           |
                    Shared Platform
                           |
       +---------+---------+---------+---------+
       |         |         |         |         |
       AI     Identity   Projects  Geometry  Validation
       |
       +---------+---------+---------+---------+
       |
   Organizations
   Permissions
   Licensing
   Plugins
   Collaboration
   Analytics
```

### Technology Stack
**Backend:** Rust workspace (kernel, step-parser, desktop/src-tauri)
**Frontend:** TypeScript + Vite + Tauri 2
**Geometry:** OCCT 8.0.0 via cadrum 0.8.16
**Sync:** Automerge CRDT
**AI:** Local inference (planned) + Cloud (optional)
**Desktop:** Tauri 2 (cross-platform)
**Future:** Web (optional), Mobile (optional), XR (optional)

### Architecture Principles
1. **Preserve Rust Foundation** - No reason to replace Rust
2. **Preserve OCCT** - Proven geometry kernel
3. **Preserve Tauri** - Appropriate for desktop-first
4. **Preserve Isolated Parser** - Critical robustness boundary
5. **Evolution Evidence-Driven** - Change only when justified

---

## 5. ZYLFORGE MR ARCHITECTURE

### Current Architecture (Phase 1)
**Workspace:** 3 members
- `crates/kernel` - Geometry kernel (OCCT 8.0.0)
- `crates/step-parser` - Isolated STEP ingestion binary
- `apps/desktop/src-tauri` - Tauri desktop app backend

### Kernel Modules
**Geometry (REAL):**
- OCCT 8.0.0 via cadrum 0.8.16
- Isolated parser (child process containment)
- Real volume, surface area, bounding box, watertightness
- 7/7 geometry tests passing

**AI (MOCK):**
- Phase 0a mock (no real inference)
- Template-based NL→EIM conversion
- 2/2 AI tests passing

**EIM (STRUCTURAL):**
- Data structures implemented
- No validation logic
- 1/1 EIM test passing

**Sync (REAL):**
- Automerge CRDT synchronization
- 3/3 sync tests passing

### Frontend Architecture
**Current:** Inline HTML/CSS/JS (monolithic)
**Planned:** Component-based architecture (React/Vue/Svelte)
**State Management:** Ad-hoc (JavaScript variables) → Library (Redux/Zustand/Pinia)
**Routing:** None → Router (React Router/Vue Router)
**Design System:** CSS variables only → Component library (shadcn/ui)

### IPC Bridge
**Current Commands (3):**
1. `get_kernel_status()` - Get kernel version
2. `load_step_file(path)` - Load STEP file
3. `nl_to_intent(prompt)` - Convert NL to EIM

**Planned Commands:**
- EIM validation
- Manufacturing feasibility
- Cost estimation
- Project management
- Collaboration sync

---

## 6. AI ARCHITECTURE

### Current AI Status
**Implementation:** MOCK (Phase 0a)
**Function:** Template-based NL→EIM conversion
**Output:** Structured JSON with requirements, constraints, metadata
**Limitation:** No real inference, fixed template output

### Planned AI Architecture
**Phase 2 (Real Inference):**
- Local inference (llama.cpp or similar)
- Engineering-specific model fine-tuning
- Intent → Context → Interpretation → Proposal → Preview → Approval → Execution → Validation → Result

**AI Workflow:**
1. **Intent:** User provides natural language description
2. **Context:** AI analyzes current geometry, constraints, manufacturing capabilities
3. **Interpretation:** AI converts NL to structured EIM
4. **Proposal:** AI proposes geometry changes, constraints, validation
5. **Preview:** User sees what will happen before execution
6. **Approval:** User approves or modifies proposal
7. **Execution:** Kernel executes approved changes
8. **Validation:** Kernel validates result against constraints
9. **Result:** User sees validated result

**AI Agents:**
- Geometry Agent (shape manipulation)
- Constraint Agent (validation rules)
- Manufacturing Agent (feasibility checking)
- Cost Agent (estimation)
- Optimization Agent (parameter tuning)

### AI Constraints
**Physics-First:** AI must respect engineering constraints
**Deterministic Validation:** Kernel validates AI proposals
**No Fabricated Values:** All geometry values from kernel
**Transparent Confidence:** AI confidence scores clearly labeled

---

## 7. UI/UX STRATEGY

### Design Philosophy
**Not:** Generic SaaS dashboard
**Yes:** AI-Native Engineering Operating System

**Visual Character:**
- Precision
- Clarity
- Engineering intelligence
- Physical-world awareness
- Validation
- Professionalism
- Confidence

### Base Visual System
**Colors:**
- Primary: #0b0e14 (dark background)
- Accent: #00b4d8 (engineering blue)
- Text: #ffffff (high contrast)
- Dim: #94a3b8 (secondary text)

**Typography:**
- Sans: Inter (UI text)
- Mono: JetBrains Mono (code, measurements)

**Design Principles:**
- Subtle motion only
- No "AI cyberpunk" aesthetics
- Overuse accent color avoided
- Industrial aesthetic appropriate for engineering

### UI Architecture
**Current:** Single-screen workspace
**Planned:** Multi-screen application with routing
**Component Framework:** React/Vue/Svelte (to be decided)
**Component Library:** shadcn/ui or custom
**State Management:** Redux/Zustand/Pinia (to be decided)
**Routing:** React Router/Vue Router (to be decided)

### Accessibility
**Target:** WCAG 2.1 AA (Grade B)
**Current:** Partial (ARIA attributes, keyboard navigation)
**Planned:** Full WCAG compliance, screen reader support, keyboard shortcuts

---

## 8. DESIGN SYSTEM

### Current Design System
**Status:** CSS variables only (no component library)
**Location:** `apps/desktop/src/styles.css`
**Tokens:** Colors, typography, spacing, border radius
**Theme:** Dark/light themes with CSS variables

### Planned Design System
**Component Library:** shadcn/ui or custom component library
**Design Tokens:** Extended (shadows, transitions, animations)
**Component Categories:**
- Layout (containers, grids, panels)
- Typography (headings, body, code)
- Forms (inputs, buttons, selects)
- Data display (tables, badges, metrics)
- Feedback (toasts, modals, alerts)
- Navigation (menus, breadcrumbs, tabs)

### Design System Workflow
**Tools:** Google Stitch + Figma
**Process:**
1. Research → Design brief
2. Stitch/Figma → Design generation
3. Critique → Design system refinement
4. Design system → Component implementation
5. Visual QA → Design verification

### Design System Documentation
**Location:** `docs/design/DESIGN.md`
**Content:** Tokens, components, patterns, guidelines

---

## 9. COMPLETE SCREEN INVENTORY

### PUBLIC
1. **Landing Page** - Product overview, features, pricing
2. **Documentation** - User guides, API docs
3. **Community** - Forums, discussions, support

### ENGINEERING
4. **Workspace** - Main engineering workspace (current screen)
5. **Project Manager** - Project list, creation, management
6. **Geometry Viewer** - 3D geometry visualization
7. **Constraint Editor** - Constraint definition and editing
8. **Validation Report** - Validation results and issues
9. **Manufacturing Feasibility** - DFM analysis and recommendations
10. **Cost Estimator** - Cost calculation and breakdown

### AI
11. **Intent Editor** - Natural language to EIM interface
12. **AI Assistant** - AI chat interface for engineering help
13. **Proposal Preview** - Preview AI proposals before execution
14. **Agent Dashboard** - AI agent status and configuration

### PROJECTS
15. **Project Dashboard** - Project overview and status
16. **File Manager** - File browser and management
17. **Version History** - Parametric history graph
18. **Collaboration** - Real-time collaboration interface
19. **Comments** - Comments and discussions

### MANUFACTURING
20. **Machine Selector** - Select manufacturing machines
21. **Process Planner** - Plan manufacturing processes
22. **Material Selector** - Select materials and suppliers
23. **Supplier Directory** - Browse suppliers and capabilities
24. **Order Management** - Manage manufacturing orders

### VALIDATION
25. **Validation Dashboard** - Overview of validation status
26. **Rule Editor** - Define validation rules
27. **Issue Tracker** - Track validation issues
28. **Compliance Report** - Generate compliance reports

### COLLABORATION
29. **Team Dashboard** - Team overview and management
30. **User Management** - Add/remove users, permissions
31. **Activity Feed** - Recent activity and changes
32. **Notifications** - Notifications and alerts

### EDUCATION
33. **Institution Dashboard** - Institution overview and management
34. **Course Manager** - Course creation and management
35. **Lesson Editor** - Lesson content creation
36. **Student Dashboard** - Student learning interface
37. **Instructor Dashboard** - Instructor teaching interface
38. **Laboratory Interface** - Engineering laboratory interface
39. **Assignment Manager** - Assignment creation and grading
40. **Assessment Taker** - Take assessments
41. **Portfolio Viewer** - View student portfolios
42. **Competency Tracker** - Track student competencies
43. **Certificate Viewer** - View earned certificates

### INSTITUTION ADMIN
44. **Registration** - Institution registration
45. **Verification** - Institution verification
46. **License Management** - License and seat management
47. **Billing** - Billing and payment
48. **Settings** - Institution settings
49. **Faculty Management** - Faculty and department management
50. **Program Management** - Program and course management
51. **Analytics** - Institution analytics and reports

### INSTRUCTOR
52. **Course Creation** - Create new courses
53. **Curriculum Design** - Design curriculum
54. **Lesson Creation** - Create lesson content
55. **Laboratory Setup** - Set up engineering laboratories
56. **Assignment Creation** - Create assignments
57. **Grading** - Grade student work
58. **Analytics** - Student performance analytics
59. **AI Teaching Assistant** - AI-powered teaching assistant

### STUDENT
60. **Course Enrollment** - Enroll in courses
61. **Lesson Viewer** - View lesson content
62. **Laboratory Workspace** - Engineering laboratory workspace
63. **Assignment Submission** - Submit assignments
64. **Assessment Taking** - Take assessments
65. **Portfolio Building** - Build engineering portfolio
66. **Competency Tracking** - Track competencies
67. **Certificate Viewing** - View earned certificates
68. **AI Tutor** - AI-powered tutoring

### IMMERSIVE
69. **XR Workspace** - Spatial computing workspace
70. **3D Viewer** - Immersive 3D geometry viewer
71. **Spatial Annotations** - Spatial annotation tools
72. **Collaborative Session** - Multi-user immersive session
73. **Instructor Demo** - Immersive instructor demonstrations

### DEVELOPER
74. **API Documentation** - API reference and examples
75. **Plugin Manager** - Plugin installation and management
76. **SDK Documentation** - SDK reference and examples
77. **Webhook Configuration** - Webhook setup and management
78. **Integration Hub** - Third-party integrations

### PLUGINS
79. **Plugin Store** - Browse and install plugins
80. **Plugin Editor** - Create and edit plugins
81. **Plugin Settings** - Configure plugins

### INTEGRATIONS
82. **CAD Import** - Import from CAD systems
83. **CAD Export** - Export to CAD systems
84. **LMS Integration** - Learning Management System integration
85. **SIS Integration** - Student Information System integration
86. **Cloud Storage** - Cloud storage integration

### SETTINGS
87. **User Settings** - User preferences and settings
88. **Application Settings** - Application configuration
89. **Keyboard Shortcuts** - Keyboard shortcut configuration
90. **Theme Settings** - Theme customization

### ACCOUNT
91. **Profile** - User profile
92. **Security** - Security settings
93. **Billing** - Billing and payment
94. **Subscription** - Subscription management

---

## 10. ENGINEERING WORKFLOWS

### Current Workflows
**STEP Ingestion:**
1. User selects STEP file (drag-drop or path)
2. Tauri IPC: load_step_file(path)
3. Rust: GeometryEngine::load_step(path)
4. Spawn child: zylforge-step-parser
5. Child: OCCT via cadrum
6. Child: JSON stdout (ShapeData)
7. Parent: Parse JSON
8. Parent: ShapeHandle (plain data)
9. Parent: Geometry calculations
10. Tauri IPC: JSON response
11. Frontend: Display geometry values

**AI Intent (Mock):**
1. User enters NL prompt
2. Tauri IPC: nl_to_intent(prompt)
3. Rust: AiRuntime::nl_to_eim(prompt)
4. [MOCK] Generate structured EIM JSON
5. Tauri IPC: JSON response
6. Frontend: Display engineering intent

### Planned Workflows
**Engineering Design:**
1. Define requirements (natural language or structured)
2. AI interprets intent → EIM
3. AI proposes geometry changes
4. User previews and approves
5. Kernel executes changes
6. Kernel validates result
7. User sees validated result

**Manufacturing Feasibility:**
1. User selects geometry
2. System analyzes geometry for DFM rules
3. System checks against machine capabilities
4. System estimates cost
5. User sees feasibility report

**Collaboration:**
1. User shares project
2. Automerge CRDT sync
3. Collaborators see changes
4. Real-time collaboration
5. Conflict resolution

---

## 11. EDUCATION PRODUCT

### Education Vertical Status
**Current:** ABSENT (only aspirational mentions)
**Planned:** First-class vertical built on engineering platform

### Education Architecture
**Platform:** Built on ZylForge MR engineering platform
**Shared:** Geometry kernel, AI workflows, validation engine
**Education-Specific:** Institution management, courses, students, instructors, assessments

### Education Product Model
```
                    ZylForge Platform
                           |
             +-------------+-------------+
             |             |             |
       Engineering     Education      Immersive
       ZylForge MR     ZylForge Edu    ZylForge XR
             |             |             |
             +-------------+-------------+
                           |
                    Shared Platform
                           |
       +---------+---------+---------+---------+
       |         |         |         |         |
       AI     Identity   Projects  Geometry  Validation
```

### Education Features
**Institution Management:**
- Registration and verification
- Organization profile
- Administrators
- Faculties and departments
- Programs and courses
- Instructors and students
- Cohorts and enrollment
- Licenses and seats
- Billing and licensing state
- Permissions and analytics
- Institution settings

**Student Experience:**
- Dashboard
- Courses and lessons
- Engineering workspace
- CAD projects
- Laboratories
- Assignments and assessments
- AI tutor
- Engineering assistant
- Feedback
- Competency tracking
- Project portfolio
- Certificates
- Collaboration
- Future XR learning

**Instructor Experience:**
- Dashboard
- Courses and curriculum
- Lesson creation
- Engineering laboratories
- Assignments and assessment
- Grading and rubrics
- Student projects
- Feedback
- Analytics
- AI teaching assistant
- Classroom management
- Future immersive classroom controls

### Engineering Education Philosophy
**Core Philosophy:** Learn by doing engineering
**Workflow:**
1. Student receives engineering problem
2. Student creates/imports CAD model
3. Geometry analysis
4. Constraints
5. Validation
6. AI explanation
7. Correction
8. Re-validation
9. Instructor review
10. Assessment
11. Engineering portfolio

**Differentiator:** ZylForge Education exploits actual engineering capabilities of ZylForge MR - students learn by interacting with real engineering models and systems.

---

## 12. INSTITUTION ARCHITECTURE

### Institution Hierarchy
```
Institution
    |
    +-- University
    +-- Polytechnic
    +-- College of Education
    +-- Technical Institute
    +-- Training Organization
    |
    +-- Faculties
          |
          +-- Departments
                 |
                 +-- Programs
                        |
                        +-- Courses
                               |
                               +-- Classes
                                      |
                                      +-- Instructors
                                      +-- Students
```

### Institution Administration
**Registration:**
- Institution registration form
- Verification process
- Organization profile
- Administrator accounts

**Hierarchy Management:**
- Faculties
- Departments
- Programs
- Courses
- Classes
- Instructors
- Students
- Cohorts
- Enrollment
- Seats
- Licenses
- Billing/licensing state
- Permissions
- Analytics
- Institution settings

### Data Model
**Entities:**
- Institution
- Faculty
- Department
- Program
- Course
- Class
- Instructor
- Student
- Enrollment
- License
- Seat
- Cohort
- Assignment
- Assessment
- Competency
- Certificate
- Portfolio

---

## 13. STUDENT EXPERIENCE

### Student Dashboard
**Overview:**
- Enrolled courses
- Current progress
- Upcoming deadlines
- Recent activity
- Competency tracking
- Portfolio preview

### Course Navigation
**Structure:**
- Course list
- Lesson navigation
- Progress tracking
- Completion status

### Engineering Workspace
**Features:**
- CAD project creation
- Geometry analysis
- Constraint definition
- Validation
- AI assistance
- Collaboration

### Laboratory Interface
**Features:**
- Engineering laboratory setup
- Guided exercises
- Real-time feedback
- AI tutor
- Instructor monitoring

### Assignment Workflow
**Process:**
1. Receive assignment
2. Open engineering workspace
3. Complete engineering task
4. Submit work
5. Receive feedback
6. View grade
7. Update portfolio

### Assessment Taking
**Features:**
- Assessment interface
- Time limits
- Question types (multiple choice, engineering tasks)
- Auto-grading
- Instructor grading

### AI Tutor
**Features:**
- Natural language help
- Engineering explanations
- Step-by-step guidance
- Concept reinforcement
- Personalized learning

### Competency Tracking
**Features:**
- Competency matrix
- Progress visualization
- Skill gaps
- Recommended learning

### Portfolio Building
**Features:**
- Project showcase
- Competency evidence
- Certificate display
- Sharing capabilities

---

## 14. INSTRUCTOR EXPERIENCE

### Instructor Dashboard
**Overview:**
- Course list
- Student roster
- Assignment queue
- Grading queue
- Analytics overview
- AI assistant status

### Course Management
**Features:**
- Course creation
- Curriculum design
- Lesson creation
- Resource management
- Student enrollment
- Progress tracking

### Laboratory Setup
**Features:**
- Laboratory configuration
- Exercise creation
- Template projects
- Automated grading
- Real-time monitoring

### Assignment Creation
**Features:**
- Assignment definition
- Engineering tasks
- Rubrics
- Due dates
- Release scheduling

### Grading
**Features:**
- Grading interface
- Rubric application
- Feedback tools
- AI-assisted grading
- Gradebook

### Analytics
**Features:**
- Student performance
- Class statistics
- Competency tracking
- Learning outcomes
- Intervention alerts

### AI Teaching Assistant
**Features:**
- AI-powered grading assistance
- Student question answering
- Personalized feedback
- Learning analytics
- Intervention suggestions

### Classroom Management
**Features:**
- Student roster
- Attendance tracking
- Communication tools
- Group management
- Future immersive classroom controls

---

## 15. LICENSING

### Licensing Models
**Institution License:**
- Per-institution licensing
- Seat-based pricing
- Tiered plans (Basic, Pro, Enterprise)
- Annual billing

**Department License:**
- Per-department licensing
- Seat-based pricing
- Institution-level billing

**Course/Class License:**
- Per-course licensing
- Student-based pricing
- Institution-level billing

**Student License:**
- Individual student licensing
- Subscription-based
- Monthly/annual plans

**Educator License:**
- Individual educator licensing
- Subscription-based
- Monthly/annual plans

**Trial/Demo:**
- Free trial period
- Limited seats
- Feature restrictions

**Institutional Deployment:**
- On-premises deployment
- Custom licensing
- Enterprise pricing

### Licensing Features
**Seat Management:**
- Seat allocation
- Seat tracking
- Seat expiration
- Seat reclamation

**License Verification:**
- Online verification
- Offline grace period
- License renewal

**Billing:**
- Usage-based billing
- Tiered pricing
- Annual contracts
- Payment processing (future)

---

## 16. AUTHENTICATION/AUTHORIZATION

### Authentication Strategy
**Options:**
- Custom authentication
- Microsoft Entra ID
- Auth0
- Other providers

**Recommended:** Microsoft Entra ID for institutional integration

### User Types
**Roles:**
- Administrator (institution)
- Instructor
- Student
- Developer
- Guest

### Permissions
**Scope-based:**
- Institution-level permissions
- Course-level permissions
- Project-level permissions
- Resource-level permissions

### Authorization Model
**RBAC (Role-Based Access Control):**
- Role definitions
- Permission assignments
- Role inheritance
- Permission checks

### Authentication Flow
**Institution Users:**
1. Institution authentication (Entra ID)
2. SSO to ZylForge
3. Role assignment
4. Access granted

**Individual Users:**
1. Email/password or SSO
2. Email verification
3. Account creation
4. Access granted

---

## 17. COLLABORATION

### Collaboration Features
**Real-time Collaboration:**
- Multi-user editing
- Real-time sync
- Conflict resolution
- Presence indicators

**Project Sharing:**
- Share projects
- Permission management
- Access control
- Expiration

**Comments and Discussions:**
- Comments on projects
- Discussions on geometry
- @mentions
- Notifications

**Version History:**
- Parametric history graph
- Branch and merge
- Rollback
- Comparison

### Collaboration Architecture
**Sync Engine:** Automerge CRDT
**Conflict Resolution:** Automatic + manual
**Presence:** WebSocket-based
**Notifications:** In-app + email (future)

---

## 18. IMMERSIVE/XR STRATEGY

### Current Status
**Status:** ABSENT (only aspirational mentions)
**Planned:** Future optional integration

### XR Vision
**Spatial Computing Interface:**
- Immersive 3D geometry viewer
- Spatial annotations
- Haptic input (Z-Pencil concept)
- Collaborative XR sessions
- Instructor demonstrations
- Multi-user engineering sessions

### XR Technologies
**Options:**
- WebXR (browser-based)
- OpenXR (cross-platform)
- Platform-specific (Meta Quest, Apple Vision Pro, etc.)

### XR Use Cases
**Education:**
- Immersive laboratories
- Spatial learning
- Collaborative classrooms
- Instructor demonstrations

**Engineering:**
- Spatial geometry inspection
- Collaborative design reviews
- Training simulations
- Remote assistance

### XR Integration Strategy
**Phase 6 (Horizon 6):** Immersive/XR development
**Architecture:** External integration via API/SDK/MCP/Export
**Not Current Dependency:** Unreal Engine not required for current architecture

---

## 19. UNREAL FUTURE INTEGRATION

### Current Status
**Status:** ABSENT (0 files match "unreal" in source code)
**Decision:** Future optional integration

### Unreal Integration Strategy
**Purpose:** High-fidelity rendering, immersive experiences
**Architecture:** External integration via API/SDK/MCP/Export

**Possible Future Architecture:**
```
ZylForge MR
      |
      | API / SDK / MCP / Export
      |
      +------> Unreal Engine
      |
      +------> Blender
      |
      +------> Web/XR
      |
      +------> Other visualization engines
```

### Integration Points
**Export Formats:**
- STEP export
- OBJ export
- FBX export
- Custom format

**API Integration:**
- REST API
- WebSocket
- MCP server

**SDK Integration:**
- C++ SDK
- Python SDK
- Rust SDK

### Unreal Use Cases
**High-fidelity rendering:** Photorealistic visualization
**Immersive experiences:** VR/AR/MR applications
**Real-time collaboration:** Multi-user sessions
**Training simulations:** Engineering training

### Unreal Decision
**Not Current Dependency:** Unreal not required for current architecture
**Future Optional:** May be added if immersive/XR architecture requires it
**No Implementation:** Do not implement Unreal in current phase

---

## 20. MCP STRATEGY

### MCP Priority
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

### MCP Configuration
**Required Actions:**
1. Create MCP configuration file (`.cline/mcp.json` or equivalent)
2. Configure Stitch MCP with API key
3. Configure Figma MCP with OAuth token
4. Configure Playwright MCP
5. Document MCP setup process

### MCP Security
**API Keys:**
- Never commit to source control
- Use environment variables
- Document required environment variables

**Permissions:**
- Principle of least privilege
- Review requested permissions
- Audit MCP server capabilities

---

## 21. AGENT SKILLS

### Current Skills
**Total:** 35 skills (20 Microsoft + 15 OpenCode/Stitch)

### Skill Architecture
**ZylForge-Specific Skills (to be created):**
- zylforge-core - Core engineering workflows
- zylforge-uiux - ZylForge UI/UX patterns
- zylforge-design-system - Design system guidelines
- zylforge-engineering - Engineering-specific workflows
- zylforge-ai - AI agent workflows
- zylforge-education - Education workflows
- zylforge-xr - Immersive/XR workflows
- zylforge-mcp - MCP integration patterns
- zylforge-stitch - Stitch integration patterns
- zylforge-figma - Figma integration patterns
- zylforge-qa - Quality assurance patterns

### Skill Organization
**Modular:** Each skill focused on specific domain
**Progressive:** Skills build on each other
**Reusable:** Common patterns extracted to shared skills

### Skill Creation
**Tool:** skill-creator (Microsoft skill)
**Process:**
1. Define skill scope
2. Write skill documentation
3. Implement skill logic
4. Test skill
5. Document skill usage

---

## 22. STITCH/FIGMA WORKFLOW

### Official Resources
**Stitch:**
- https://github.com/google-labs-code/stitch-skills
- https://github.com/google-labs-code/stitch-sdk

**Figma:**
- https://developers.figma.com/docs/figma-mcp-server/

### Design Workflow
**Process:**
1. Research → Design brief
2. Stitch/Figma → Design generation
3. Critique → Design system refinement
4. Design system → Component implementation
5. Visual QA → Design verification

### Stitch Integration
**MCP Server:** https://stitch.googleapis.com/mcp
**Authentication:** Stitch API key
**Configuration:** Add to MCP config file

### Figma Integration
**MCP Server:** Figma MCP server
**Authentication:** Figma OAuth token
**Configuration:** Add to MCP config file

### Design Input
**Generated designs treated as design input**, not automatically production-ready code
**Review required** before implementation
**Design system compliance** enforced

---

## 23. TESTING STRATEGY

### Current Testing
**Rust Tests:** 20/20 passing (unit + integration)
**Frontend Tests:** None
**E2E Tests:** None

### Planned Testing
**Rust Tests:**
- Unit tests (continue)
- Integration tests (expand)
- Property-based tests (add)

**Frontend Tests:**
- Unit tests (Jest/Vitest)
- Component tests (React Testing Library / Vue Test Utils)
- E2E tests (Playwright)

**Visual Tests:**
- Visual regression tests (Playwright + Percy)
- Design system compliance tests
- Accessibility tests (Axe)

**Performance Tests:**
- Load tests
- Performance benchmarks
- Memory leak detection

### Test Coverage
**Target:** 80%+ code coverage
**Critical Paths:** 100% coverage
**UI Components:** 90%+ coverage

---

## 24. VISUAL QA

### Visual QA Strategy
**Tools:** Playwright + visual regression
**Process:**
1. Capture baseline screenshots
2. Run visual regression tests
3. Review visual diffs
4. Approve or reject changes
5. Update baselines

### Design System Compliance
**Automated Checks:**
- Design token usage
- Component API compliance
- Accessibility compliance
- Responsive design compliance

### Manual QA
**Design Reviews:**
- Design system compliance
- Aesthetic quality
- Accessibility
- Responsive design

---

## 25. SECURITY

### Security Principles
**Offline-First:** Core functionality works without cloud
**Local-First:** Data stored locally by default
**Encrypted:** Data encrypted at rest and in transit
**Authenticated:** All access authenticated
**Authorized:** Role-based access control

### Security Measures
**Authentication:**
- Strong password policies
- Multi-factor authentication (optional)
- SSO support (Entra ID)

**Authorization:**
- Role-based access control
- Scope-based permissions
- Resource-level permissions

**Data Protection:**
- Encryption at rest
- Encryption in transit
- Secure key storage
- API key management

**Input Validation:**
- All user input validated
- Sanitization of user input
- SQL injection prevention
- XSS prevention

**Audit Logging:**
- Access logging
- Change logging
- Security event logging

---

## 26. DATA ARCHITECTURE

### Current Data Storage
**Local Storage:** Automerge CRDT (sync engine)
**No Database:** No persistent database layer

### Planned Data Architecture
**Local Storage:**
- Automerge CRDT (sync)
- SQLite (local database)
- File system (projects, assets)

**Cloud Storage (Optional):**
- PostgreSQL (relational data)
- MongoDB (document data)
- S3 (assets storage)
- Cloud storage (backup)

### Data Models
**Engineering:**
- Projects
- Geometry
- EIM
- Constraints
- Validation results

**Education:**
- Institutions
- Courses
- Students
- Instructors
- Assignments
- Assessments
- Competencies
- Portfolios
- Certificates

### Sync Architecture
**Offline-First:** Automerge CRDT
**Conflict Resolution:** Automatic + manual
**Cloud Sync:** Optional (for collaboration)

---

## 27. API STRATEGY

### Current API
**IPC Bridge:** Tauri commands (3)
**No REST API:** No external API

### Planned API
**REST API:**
- Project management
- User management
- Collaboration
- Education (institutional)

**WebSocket API:**
- Real-time collaboration
- Presence
- Notifications

**MCP Server:**
- External tool integration
- Plugin ecosystem

### API Documentation
**OpenAPI/Swagger:** API specification
**Interactive Docs:** Swagger UI or similar
**SDK:** Client SDKs (TypeScript, Python, Rust)

---

## 28. PLUGIN ARCHITECTURE

### Plugin System
**Status:** ABSENT
**Planned:** Plugin ecosystem for extensibility

### Plugin Types
**Geometry Plugins:**
- Custom geometry operations
- Specialized validation rules
- Manufacturing process plugins

**AI Plugins:**
- Custom AI agents
- Specialized inference models
- Domain-specific workflows

**Integration Plugins:**
- CAD system integrations
- Cloud service integrations
- Third-party tool integrations

### Plugin Architecture
**Plugin API:** Well-defined plugin interface
**Plugin Manager:** Plugin installation and management
**Plugin Store:** Plugin marketplace (future)
**Sandboxing:** Plugin isolation for security

---

## 29. DEPLOYMENT

### Current Deployment
**Desktop:** Tauri 2 desktop application
**Build:** Manual build
**Distribution:** Manual

### Planned Deployment
**Desktop:**
- Automated builds (CI/CD)
- Signed installers
- Auto-updates
- Multi-platform (Windows, macOS, Linux)

**Web (Optional):**
- Web application deployment
- CDN distribution
- Progressive Web App (PWA)

**Cloud (Optional):**
- Cloud services for collaboration
- Cloud services for education
- Cloud services for AI inference

### CI/CD
**Current:** None
**Planned:** GitHub Actions or similar
**Pipeline:**
- Build
- Test
- Lint
- Security scan
- Package
- Deploy

---

## 30. COST STRATEGY

### Development Costs
**Personnel:** Engineering, design, QA
**Infrastructure:** Development tools, cloud services
**Third-Party Services:** MCP services, cloud services

### Operational Costs
**Cloud Services:** Optional (offline-first architecture)
- Collaboration (if cloud sync enabled)
- AI inference (if cloud inference used)
- Education (if cloud services used)

### Pricing Strategy
**Engineering:**
- Free tier (individual)
- Pro tier (professional)
- Enterprise tier (institutional)

**Education:**
- Institution licensing
- Per-seat pricing
- Tiered plans

### Cost Optimization
**Offline-First:** Minimize cloud dependency
**Local Inference:** Minimize AI inference costs
**Efficient Architecture:** Optimize resource usage

---

## 31. DEVELOPMENT HORIZONS

### Horizon 0: Current Baseline / Stabilization
**Duration:** 0-1 months
**Goals:**
- Fix uncommitted changes
- Stabilize current architecture
- Establish baseline tests
- Document current state

**Deliverables:**
- Clean Git state
- Comprehensive test suite
- Architecture documentation
- UI baseline documentation

### Horizon 1: Core ZylForge MR Product
**Duration:** 1-3 months
**Goals:**
- Implement component architecture
- Establish design system
- Add routing
- Implement state management
- Add authentication
- Add database layer

**Deliverables:**
- Component framework (React/Vue/Svelte)
- Design system (shadcn/ui or custom)
- Routing system
- State management library
- Authentication system
- Database schema
- Multi-screen application

### Horizon 2: AI-Native Engineering Workflows
**Duration:** 3-6 months
**Goals:**
- Implement real AI inference
- Complete EIM validation logic
- Wire Automerge sync to UI
- Add API layer
- Implement frontend testing
- Establish CI/CD pipeline

**Deliverables:**
- Real AI inference (local or cloud)
- EIM validation engine
- Collaboration features
- REST API
- Frontend test suite
- CI/CD pipeline

### Horizon 3: ZylForge Education
**Duration:** 6-12 months
**Goals:**
- Implement education vertical
- Institution management
- Course management
- Student experience
- Instructor experience
- Licensing system

**Deliverables:**
- Education data model
- Institution administration
- Course management
- Student dashboard
- Instructor dashboard
- Licensing system
- Assessment system
- Portfolio system

### Horizon 4: Institutional SaaS / Licensing
**Duration:** 12-18 months
**Goals:**
- Institutional SaaS features
- Advanced licensing
- Billing integration
- Analytics
- Multi-tenant architecture

**Deliverables:**
- Institutional SaaS platform
- Advanced licensing
- Billing integration
- Analytics dashboard
- Multi-tenant architecture

### Horizon 5: Collaboration and Ecosystem
**Duration:** 18-24 months
**Goals:**
- Advanced collaboration
- Plugin ecosystem
- Third-party integrations
- Marketplace

**Deliverables:**
- Advanced collaboration features
- Plugin system
- Plugin store
- Third-party integrations
- Marketplace

### Horizon 6: Immersive/XR
**Duration:** 24-36 months
**Goals:**
- Immersive/XR interface
- Spatial computing
- 3D visualization
- Collaborative XR sessions

**Deliverables:**
- XR interface
- 3D geometry viewer
- Spatial annotations
- Collaborative XR sessions
- Instructor demonstrations

### Horizon 7: External Engines/Integrations
**Duration:** 36+ months
**Goals:**
- Unreal Engine integration (optional)
- Blender integration
- External visualization engines
- Advanced integrations

**Deliverables:**
- Unreal Engine integration (if required)
- Blender integration
- External engine integrations
- Advanced integration ecosystem

---

## 32. DEPENDENCIES

### Current Dependencies
**Rust:**
- cadrum 0.8.16 (OCCT 8.0.0)
- serde 1.0
- serde_json 1.0
- thiserror 1.0
- anyhow 1.0
- automerge 0.5
- uuid 1.8
- log 0.4
- env_logger 0.11

**Frontend:**
- Vite
- TypeScript
- Tauri 2.0.0-beta.24
- @tauri-apps/api
- @tauri-apps/plugin-shell

### Planned Dependencies
**Frontend Framework:** React/Vue/Svelte (to be decided)
**State Management:** Redux/Zustand/Pinia (to be decided)
**Routing:** React Router/Vue Router (to be decided)
**Component Library:** shadcn/ui or custom
**Database:** SQLite/PostgreSQL/MongoDB (to be decided)
**Authentication:** Entra ID/Auth0/Custom (to be decided)
**Testing:** Jest/Vitest, Playwright, React Testing Library/Vue Test Utils
**CI/CD:** GitHub Actions or similar

### MCP Dependencies
**Stitch MCP:** Google Stitch API key
**Figma MCP:** Figma OAuth token
**Playwright MCP:** No authentication required
**GitHub MCP:** GitHub token

---

## 33. RISKS

### Technical Risks
**OCCT Dependency:** Vendor lock-in, maintenance burden
**AI Inference:** Cost, performance, model quality
**Component Framework Choice:** Wrong choice could require rework
**State Management Choice:** Wrong choice could require rework
**Database Choice:** Wrong choice could require rework
**Authentication Choice:** Wrong choice could require rework

### Business Risks
**Market Competition:** Autodesk, Siemens, other CAD vendors
**Adoption Risk:** Engineers resistant to new tools
**Education Market:** Competition from existing LMS platforms
**Pricing Risk:** Pricing model not competitive
**Cost Risk:** AI inference costs too high

### Execution Risks
**Scope Creep:** Too many features, not enough focus
**Technical Debt:** Fast development leads to debt
**Team Size:** Not enough engineers for ambitious roadmap
**Timeline:** Unrealistic timeline expectations
**Resource Constraints:** Limited budget, limited team

### Mitigation Strategies
**Technical:**
- Prototype before committing to framework choices
- Modular architecture to allow swapping
- Extensive testing before release
- Documentation for all decisions

**Business:**
- Focus on unique differentiation (engineering intelligence)
- Start with niche market (emerging markets)
- Flexible pricing model
- Cost optimization (offline-first)

**Execution:**
- Phased delivery (horizons)
- Prioritize core features first
- Regular retrospectives
- Transparent communication

---

## 34. TECHNICAL DEBT

### Current Technical Debt
**Frontend:** Monolithic inline HTML/CSS/JS
**No Component Architecture:** Need to refactor to components
**No Routing:** Need to add routing
**No State Management:** Need to add state management library
**No Testing:** Need to add frontend tests
**No CI/CD:** Need to add CI/CD pipeline
**Mock AI:** Need to implement real AI inference
**Partial EIM:** Need to complete EIM validation logic

### Planned Debt Reduction
**Horizon 1:** Refactor to component architecture
**Horizon 1:** Add routing
**Horizon 1:** Add state management
**Horizon 1:** Add authentication
**Horizon 1:** Add database
**Horizon 2:** Implement real AI inference
**Horizon 2:** Complete EIM validation
**Horizon 2:** Add frontend tests
**Horizon 2:** Add CI/CD

---

## 35. ACCEPTANCE CRITERIA

### Horizon 0 Acceptance Criteria
- [ ] Git state clean (no uncommitted changes)
- [ ] 20/20 tests passing
- [ ] Architecture documentation complete
- [ ] UI baseline documentation complete
- [ ] Megaplan complete

### Horizon 1 Acceptance Criteria
- [ ] Component framework implemented
- [ ] Design system established
- [ ] Routing implemented
- [ ] State management implemented
- [ ] Authentication implemented
- [ ] Database schema implemented
- [ ] Multi-screen application working
- [ ] Frontend tests passing
- [ ] CI/CD pipeline working

### Horizon 2 Acceptance Criteria
- [ ] Real AI inference implemented
- [ ] EIM validation logic complete
- [ ] Collaboration features working
- [ ] REST API implemented
- [ ] Frontend test suite comprehensive
- [ ] CI/CD pipeline comprehensive

### Horizon 3 Acceptance Criteria
- [ ] Education data model implemented
- [ ] Institution administration working
- [ ] Course management working
- [ ] Student dashboard working
- [ ] Instructor dashboard working
- [ ] Licensing system working
- [ ] Assessment system working
- [ ] Portfolio system working

---

## 36. FUTURE RESEARCH

### AI Research
**Neuro-Symbolic AI:** Hybrid LLM + solver approach
**Engineering-Specific Models:** Fine-tuned models for engineering
**Local Inference:** Efficient local AI inference
**Multi-Agent Systems:** Specialized AI agents

### Geometry Research
**Advanced Validation:** More sophisticated validation rules
**Parametric Modeling:** Parametric history graph
**Generative Design:** AI-generated geometry
**Topology Optimization:** AI-optimized geometry

### Education Research
**Learning Analytics:** Advanced learning analytics
**Adaptive Learning:** Personalized learning paths
**AI Tutoring:** Advanced AI tutoring systems
**Competency Modeling:** Sophisticated competency models

### XR Research
**Spatial Computing:** Advanced spatial interfaces
**Haptic Feedback:** Precision haptic input
**Collaborative XR:** Multi-user XR sessions
**Training Simulations:** Engineering training simulations

---

## 37. OPEN QUESTIONS

### Technical Questions
**Component Framework:** React, Vue, or Svelte?
**State Management:** Redux, Zustand, or Pinia?
**Routing:** React Router or Vue Router?
**Database:** SQLite, PostgreSQL, or MongoDB?
**Authentication:** Entra ID, Auth0, or custom?
**AI Inference:** Local or cloud?
**AI Model:** Which model for engineering?
**Testing Framework:** Jest or Vitest?

### Business Questions
**Pricing Model:** What pricing model for engineering?
**Pricing Model:** What pricing model for education?
**Market Focus:** Which market segment first?
**Distribution:** How to distribute desktop app?
**Monetization:** How to monetize?

### Architecture Questions
**Web vs Desktop:** Should we build web version?
**Mobile:** Should we build mobile app?
**XR:** Should we invest in XR?
**Unreal:** Should we integrate Unreal?
**Cloud:** Should we use cloud services?

---

## RECOMMENDED NEXT EXECUTION PHASE

### Immediate Next Phase: Horizon 0 (Stabilization)

**Duration:** 0-1 months

**Goal:** Stabilize current architecture before building new features

**Tasks:**
1. **Fix Uncommitted Changes**
   - Commit or revert modified files
   - Add untracked files to gitignore or commit
   - Clean Git state

2. **Establish Baseline Tests**
   - Ensure 20/20 tests continue passing
   - Add test coverage reporting
   - Document test strategy

3. **Document Current State**
   - Architecture documentation (complete)
   - UI baseline documentation (complete)
   - Skill inventory (complete)
   - MCP inventory (complete)

4. **Megaplan Review**
   - Review megaplan with stakeholders
   - Adjust based on feedback
   - Prioritize features

### After Horizon 0: Horizon 1 (Core Product)

**Duration:** 1-3 months

**Goal:** Establish component architecture and design system

**Critical Path:**
1. Choose component framework (React/Vue/Svelte)
2. Implement component architecture
3. Establish design system (shadcn/ui or custom)
4. Add routing
5. Add state management
6. Add authentication
7. Add database layer

**Decision Points:**
- Component framework choice (research + prototype)
- State management choice (research + prototype)
- Database choice (research + prototype)
- Authentication choice (research + prototype)

### Success Criteria
**Horizon 0:**
- Clean Git state
- 20/20 tests passing
- Comprehensive documentation

**Horizon 1:**
- Component architecture working
- Design system established
- Routing working
- State management working
- Authentication working
- Database layer working
- Multi-screen application working

### Risk Mitigation
**Framework Choice:** Prototype before committing
**State Management:** Prototype before committing
**Database:** Prototype before committing
**Authentication:** Prototype before committing

---

## CONCLUSION

ZylForge MR is a solid foundation with a real geometry kernel (OCCT 8.0.0), robust architecture (Rust + Tauri), and clear differentiation (engineering intelligence, not CAD modeling). The platform is ready for evolution through phased development, starting with stabilization, then component architecture, then AI-native workflows, then education vertical, then immersive/XR.

**Key Principle:** Preserve the solid Rust/OCCT/Tauri foundation while evolving the frontend, AI, and ecosystem layers.

**Immediate Action:** Complete Horizon 0 (stabilization), then proceed with Horizon 1 (component architecture and design system).

**Long-Term Vision:** Become the Engineering Intelligence Operating System (EI-OS) that binds geometry, intent, validation, and manufacturing through a semantic layer.

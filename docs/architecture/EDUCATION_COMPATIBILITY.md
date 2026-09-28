# ZYLFORGE EDUCATION COMPATIBILITY ARCHITECTURE

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Education compatibility foundation for institutional and learning scenarios

---

## ARCHITECTURAL PRINCIPLES

**Shared Engineering Workspace:** Education and professional users share the same engineering workspace. Education-specific features are additional layers, not separate workspaces.

**Role-Based Adaptation:** The UI adapts based on user role (student/instructor) within the same workspace context.

**Institutional Context:** Educational institutions have specific contexts (seat limits, licensing, SSO integration) that overlay the base workspace.

**Progressive Enhancement:** Education features are additive layers that enhance the base engineering workspace without duplicating functionality.

---

## EDUCATION ENTITY MODEL

### Institution Structure

```
Institution
├── Faculty
│   ├── Department
│   │   ├── Program
│   │   └── Course
├── Students
├── Instructors
└── Administrators
```

### Course Structure

```
Course
├── Class
│   ├── Students
│   ├── Assignments
│   ├── Projects
│   └── Assessments
├── Learning Materials
└── Progress Tracking
```

### Assessment Structure

```
Assessment
├── Questions
├── Rubric
├── Submission
└── Grading
```

---

## CURRENT ARCHITECTURE READINESS

### RoleContext (READY)

**Supported Roles:**
- `student` - Student role for learning scenarios
- `instructor` - Instructor role for teaching scenarios
- `engineer` - Professional engineer role
- `administrator` - Administrative role
- `developer` - Developer role

**Institutional Context:**
```typescript
interface InstitutionalContext {
  institutionId: string;
  institutionName: string;
  plan: 'education' | 'enterprise';
  seatLimit: number;
  seatUsage: number;
}
```

**Education-Specific Functions:**
- `hasRole('student')` - Check if user is a student
- `hasRole('instructor')` - Check if user is an instructor
- `isInstitutional()` - Check if in institutional context
- `getSeatAvailability()` - Get available seats

### CapabilityContext (READY)

**Education-Specific Capabilities:**
```typescript
interface PermissionSet {
  // ... existing capabilities
  canManageAssignments: boolean;  // Education-specific
  canGradeAssignments: boolean;   // Education-specific
}
```

**Default Permission Sets:**
- `student` - Limited to assigned projects, can submit assignments
- `instructor` - Can manage assignments, grade submissions, view analytics
- `owner/admin` - Full access including education management

**Honest scope (2026-09-23):** this is capability *state* — persisted defaults
and read queries only. Nothing in the desktop app gates a UI action or an IPC
command on these values (local-first, no runtime roles). The hard-coded
`useCan*` placeholder hooks were removed on 2026-09-23; role → permission
mapping yields defaults, not enforcement.

### WorkspaceContext (READY)

**Workspace Types:**
- `personal` - Individual user workspace
- `institutional` - Educational institution workspace
- `collaborative` - Team workspace

**Education Workspace Support:**
- Institutional workspaces can be created
- Workspace roles support student/instructor assignments
- Workspace isolation maintains course boundaries

### AuthenticationContext (READY)

**SSO Integration:**
- `authProvider: 'sso'` - Supports institutional SSO
- Ready for SAML/OIDC integration
- Institutional authentication flows

---

## EDUCATION-SPECIFIC UI ADAPTATIONS

### Student Experience Adaptations

**Navigation:**
- Show Education Dashboard (SCREEN-060) alongside Workspace
- Access to Laboratory Interface (SCREEN-070)
- Access to AI Tutor (SCREEN-076)
- Access to Assignment Manager (SCREEN-071)
- Access to Assessment Taker (SCREEN-072)

**Onboarding:**
- Include education-specific onboarding steps
- Highlight learning-focused features
- Explain assignment submission workflow

**Terminology:**
- Use learning-focused language
- Adapt engineering terms for educational context
- Provide learning-oriented tooltips

**Features:**
- Assignment submission interface
- Progress tracking visualization
- Learning analytics dashboard
- Collaborative project work

**Restrictions:**
- Limited to assigned projects
- Cannot create new projects without permission
- Cannot manage workspace settings

### Instructor Experience Adaptations

**Navigation:**
- Show Instructor Dashboard (SCREEN-069) alongside Workspace
- Access to Course Management (SCREEN-065)
- Access to Lesson Editor (SCREEN-067)
- Access to Assignment Manager (SCREEN-071)
- Access to Learning Analytics (SCREEN-077)

**Onboarding:**
- Include instructor-specific onboarding steps
- Highlight course management features
- Explain grading and assessment workflow

**Terminology:**
- Use teaching-focused language
- Adapt engineering terms for instructional context
- Provide instructor-oriented tooltips

**Features:**
- Course creation and management
- Assignment creation and distribution
- Student progress monitoring
- Grading and assessment tools
- Learning analytics and reporting

**Capabilities:**
- Full project access within courses
- Can create and manage assignments
- Can grade student submissions
- Can view learning analytics

---

## SHARED ENGINEERING WORKSPACE MODEL

### Core Engineering Workspace (SHARED)

**All Users Share:**
- Geometry creation tools
- Validation tools
- Manufacturing feasibility analysis
- Cost estimation
- STEP workflows
- Geometry analysis

**Education Layer (ADDITIVE):**
- Assignment management
- Progress tracking
- Assessment tools
- Learning analytics
- Course management

### Data Isolation

**Workspace-Level Isolation:**
- Projects are workspace-scoped
- Students only see projects in their courses
- Instructors see all projects in their courses
- Personal workspaces remain private

**Course-Level Isolation:**
- Assignments are course-scoped
- Progress is course-scoped
- Assessments are course-scoped

### Access Control

**Student Access:**
- Can view projects in enrolled courses
- Can edit assigned projects
- Can submit assignments
- Cannot access other students' work

**Instructor Access:**
- Can view all projects in their courses
- Can create and manage assignments
- Can grade submissions
- Can manage course settings

**Administrator Access:**
- Can manage institution settings
- Can manage seat licenses
- Can manage user accounts

---

## EDUCATION SCREEN INTEGRATION

### Education Screens (TIER 3)

**SCREEN-060: Education Dashboard**
- Student/instructor landing page
- Course list and progress
- Assignment overview
- Quick access to learning features

**SCREEN-061: Course Catalog**
- Browse available courses
- Course enrollment
- Course information

**SCREEN-062: Course Detail**
- Course syllabus
- Learning objectives
- Instructor information
- Enrollment options

**SCREEN-063: Course Enrollment**
- Enrollment form
- Seat availability check
- Payment/license verification

**SCREEN-064: My Courses**
- Enrolled courses list
- Progress tracking
- Quick access to course materials

**SCREEN-065: Course Management**
- Create/edit courses
- Manage course content
- Manage enrollments
- Course settings

**SCREEN-066: Lesson Editor**
- Create/edit lessons
- Add learning materials
- Lesson sequencing
- Resource management

**SCREEN-067: Lesson Viewer**
- View lesson content
- Learning materials access
- Progress tracking
- Interactive elements

**SCREEN-068: Learning Materials**
- Material library
- Resource management
- Material categorization
- Access control

**SCREEN-069: Instructor Dashboard**
- Course overview
- Student progress
- Assignment grading queue
- Learning analytics

**SCREEN-070: Laboratory Interface**
- Guided engineering exercises
- Step-by-step tutorials
- Interactive learning modules
- Skill assessment

**SCREEN-071: Assignment Manager**
- Create assignments
- Distribute to students
- Track submissions
- Manage deadlines

**SCREEN-072: Assessment Taker**
- Take assessments
- Submit answers
- View results
- Feedback display

**SCREEN-073: Assessment Manager**
- Create assessments
- Define rubrics
- Schedule assessments
- Grade submissions

**SCREEN-074: Gradebook**
- View student grades
- Calculate final grades
- Export grade reports
- Grade analytics

**SCREEN-075: Progress Tracker**
- Student progress visualization
- Learning path tracking
- Skill development metrics
- Completion certificates

**SCREEN-076: AI Tutor**
- AI-powered learning assistance
- Concept explanations
- Problem-solving guidance
- Personalized learning paths

**SCREEN-077: Learning Analytics**
- Student performance analytics
- Course engagement metrics
- Learning outcome analysis
- Predictive insights

---

## INSTITUTIONAL INTEGRATION

### SSO Integration

**Current Support:**
- `authProvider: 'sso'` in AuthenticationContext
- SSOConfiguration screen (SCREEN-133)
- Institution selection interface

**Future Requirements:**
- SAML 2.0 integration
- OIDC integration
- Institutional authentication flows
- Seat-based authentication

### Seat Management

**Current Support:**
- `seatLimit` and `seatUsage` in InstitutionalContext
- `getSeatAvailability()` function in RoleContext
- Seat availability checks

**Future Requirements:**
- Real-time seat synchronization
- Seat license management
- Over-capacity handling
- Seat assignment policies

### Licensing

**Current Support:**
- `plan: 'education' | 'enterprise'` in InstitutionalContext
- Workspace-level plan tracking

**Future Requirements:**
- License tier management
- Feature-based licensing
- Usage-based licensing
- License compliance enforcement

---

## EDUCATION WORKFLOW ARCHITECTURE

### Student Workflow

```
Student Login (SSO)
 ↓
Education Dashboard
 ↓
Select Course
 ↓
View Course Content
 ↓
Complete Lesson
 ↓
Work on Assignment
 ↓
Use Engineering Tools (Shared Workspace)
 ↓
Submit Assignment
 ↓
View Progress
 ↓
Take Assessment
 ↓
View Grade
 ↓
Receive Certificate
```

### Instructor Workflow

```
Instructor Login (SSO)
 ↓
Instructor Dashboard
 ↓
Create Course
 ↓
Add Lessons
 ↓
Create Assignments
 ↓
Distribute to Students
 ↓
Monitor Progress
 ↓
Grade Submissions
 ↓
View Analytics
 ↓
Adjust Course Content
 ↓
Publish Results
```

### Administrator Workflow

```
Administrator Login (SSO)
 ↓
Institutional Settings
 ↓
Manage Seats
 ↓
Manage Users
 ↓
Manage Courses
 ↓
Monitor Usage
 ↓
Generate Reports
 ↓
Manage Licenses
```

---

## EDUCATION UI ADAPTATION PATTERNS

### Navigation Adaptation

**Base Navigation (All Users):**
- Application Menu
- Main Navigation
- Project Switcher

**Education Navigation (Students):**
- Education Dashboard (primary)
- Course List
- Assignment Queue
- Progress Tracker

**Education Navigation (Instructors):**
- Instructor Dashboard (primary)
- Course Management
- Assignment Manager
- Gradebook
- Learning Analytics

### Terminology Adaptation

**Engineering Terms → Education Terms:**
- "Project" → "Assignment" (in course context)
- "Validation" → "Quality Check" (for students)
- "Manufacturing" → "Production" (for students)
- "Geometry" → "Model" (for students)

**Experience Mode Adaptation:**
- Guided mode: Learning-focused guidance
- Professional mode: Standard engineering terms
- Expert mode: Technical terms (for advanced students)

### Feature Adaptation

**Base Features (All Users):**
- Geometry creation
- Validation tools
- Manufacturing analysis
- Cost estimation

**Education Features (Students):**
- Assignment submission
- Progress tracking
- AI Tutor assistance
- Learning analytics

**Education Features (Instructors):**
- Course management
- Assignment creation
- Student monitoring
- Grading tools
- Analytics dashboard

---

## AUTHORIZATION MODEL FOR EDUCATION

### Capability-Based Authorization

**Student Capabilities:**
```typescript
{
  canViewProjects: true,           // In assigned courses
  canEditProjects: true,           // Assigned projects only
  canDeleteProjects: false,        // No deletion
  canInviteMembers: false,         // No invitation
  canManageSettings: false,       // No settings
  canRunValidation: true,          // Yes
  canExportData: false,           // No export
  canViewAnalytics: false,        // No analytics
  canManageAssignments: false,    // No assignment management
  canGradeAssignments: false       // No grading
}
```

**Instructor Capabilities:**
```typescript
{
  canViewProjects: true,           // All course projects
  canEditProjects: true,           // All course projects
  canDeleteProjects: true,        // Course projects
  canInviteMembers: false,         // No invitation (institution-managed)
  canManageSettings: true,        // Course settings
  canRunValidation: true,          // Yes
  canExportData: true,           // Yes
  canViewAnalytics: true,        // Yes
  canManageAssignments: true,    // Yes
  canGradeAssignments: true      // Yes
}
```

**Authorization Pattern:**
```typescript
// CORRECT (capability-based)
if (hasCapability('assignment', 'submit')) {
  // Allow assignment submission
}

if (hasCapability('analytics', 'view')) {
  // Show learning analytics
}

// INCORRECT (role-based)
if (user.role === 'student') {
  // Allow student actions
}
```

---

## EDUCATION DATA MODEL

### Course Data Structure

```typescript
interface Course {
  id: string;
  name: string;
  description: string;
  instructorId: string;
  institutionId: string;
  enrolledStudents: string[];
  lessons: Lesson[];
  assignments: Assignment[];
  settings: CourseSettings;
}

interface Lesson {
  id: string;
  courseId: string;
  title: string;
  content: string;
  materials: LearningMaterial[];
  order: number;
  prerequisites: string[];
}

interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  dueDate: Date;
  projects: string[];
  rubric: Rubric;
  submissions: Submission[];
}

interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  projectId: string;
  submittedAt: Date;
  grade: number | null;
  feedback: string;
}
```

### Progress Data Structure

```typescript
interface StudentProgress {
  studentId: string;
  courseId: string;
  lessonsCompleted: string[];
  assignmentsSubmitted: string[];
  skillsAcquired: Skill[];
  overallProgress: number;
  lastActivity: Date;
}

interface LearningAnalytics {
  courseId: string;
  studentEngagement: EngagementMetrics;
  completionRates: CompletionMetrics;
  performanceMetrics: PerformanceMetrics;
  timeSpent: TimeMetrics;
}
```

---

## EDUCATION BACKEND REQUIREMENTS

### Authentication Backend
- Institutional SSO (SAML/OIDC)
- Seat-based authentication
- Role-based access control
- Session management for educational contexts

### Course Management Backend
- Course CRUD operations
- Lesson management
- Enrollment management
- Progress tracking
- Assignment distribution

### Assignment Backend
- Assignment creation and distribution
- Submission collection
- Rubric-based grading
- Plagiarism detection
- Deadline management

### Analytics Backend
- Learning analytics computation
- Engagement metrics
- Performance metrics
- Predictive analytics
- Reporting and export

### Licensing Backend
- Seat license management
- Feature-based licensing
- Usage tracking
- Compliance enforcement
- Billing integration

---

## EDUCATION COMPATIBILITY VALIDATION

### Architecture Readiness Checklist

- [x] RoleContext supports student/instructor roles
- [x] CapabilityContext supports education-specific capabilities
- [x] WorkspaceContext supports institutional workspace type
- [x] AuthenticationContext supports SSO integration
- [x] Institutional context documented in RoleContext
- [x] Seat management functions available
- [x] Shared engineering workspace model documented
- [x] Education screen inventory documented
- [x] UI adaptation patterns documented
- [x] Authorization model documented
- [x] Data model documented
- [x] Backend requirements documented

### Current Limitations

**No Backend Integration:**
- Course management not implemented
- Assignment system not implemented
- Progress tracking not implemented
- Analytics not implemented
- SSO not implemented (UI only)

**Missing Education Contexts:**
- CourseContext (course management)
- AssignmentContext (assignment management)
- ProgressContext (progress tracking)
- AnalyticsContext (learning analytics)

**Testing Required:**
- Student workflow not tested
- Instructor workflow not tested
- Multi-course scenarios not tested
- Seat management not tested
- SSO integration not tested

---

## EDUCATION COMPATIBILITY CONCLUSION

### Overall Assessment: READY

**Architecture Readiness:** The current architecture is ready for education features
- Role system supports education roles
- Capability system supports education permissions
- Workspace system supports institutional workspaces
- Authentication system supports SSO
- Shared engineering workspace model is sound

**Implementation Status:** Foundation ready, backend integration required
- All necessary state contexts are in place
- UI adaptation patterns are documented
- Screen inventory is complete
- Data model is designed

**Next Steps:**
1. Implement CourseContext for course management
2. Implement AssignmentContext for assignment system
3. Implement ProgressContext for progress tracking
4. Implement backend integration for education features
5. Implement education-specific UI adaptations
6. Test education workflows end-to-end

**Phase 2H Status:** Education compatibility architecture foundation is READY

**Ready for:** Phase 2I (Core Engineering Screens) with education awareness

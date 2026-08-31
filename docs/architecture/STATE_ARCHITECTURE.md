# ZYLFORGE STATE ARCHITECTURE

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Unified state architecture for identity, experience, workspace, and product domains

---

## ARCHITECTURAL PRINCIPLES

**Single Source of Truth:** Each state domain has exactly one authoritative source. No duplicate state ownership.

**Domain Independence:** State domains are independent where appropriate. Experience preferences persist independently from authentication.

**Clear Boundaries:** State domains have clear boundaries and defined interfaces. No hidden coupling between domains.

**Guest-First Foundation:** Guest state is a first-class citizen, not a degraded authenticated state.

**User ≠ Workspace:** User identity and workspace context are separate domains with clear separation.

**Capability-Based Authorization:** Authorization is based on capabilities, not simple role checks.

---

## STATE DOMAINS

### 1. Authentication Domain

**Source of Truth:** AuthenticationContext (React Context + localStorage)

**Responsibilities:**
- User authentication state
- Session management
- Auth provider tracking
- Profile information

**State:**
```typescript
interface AuthenticationState {
  isAuthenticated: boolean;
  userId: string | null;
  email: string | null;
  displayName: string | null;
  avatar: string | null;
  authProvider: 'email' | 'google' | 'github' | 'microsoft' | 'sso' | null;
  lastLogin: Date | null;
}
```

**Persistence:** localStorage (key: `zylforge-auth`)

**Lifecycle:**
- Guest → Authenticated (sign in/sign up)
- Authenticated → Guest (sign out)
- Does NOT clear experience preferences on sign out

**Dependencies:** None (independent domain)

---

### 2. Experience Domain

**Source of Truth:** ExperienceContext (React Context + localStorage)

**Responsibilities:**
- Experience level (guided/professional/expert)
- Experience mode
- UI preferences (tooltips, guidance, advanced options)
- Terminology preferences

**State:**
```typescript
interface ExperienceState {
  level: ExperienceLevel;
  mode: ExperienceLevel;
  onboardingCompleted: boolean;
  preferences: {
    showTooltips: boolean;
    showGuidance: boolean;
    showAdvancedOptions: boolean;
    terminology: 'simple' | 'standard' | 'technical';
  };
}
```

**Persistence:** localStorage (key: `zylforge-experience`)

**Lifecycle:**
- Persists independently from authentication
- Survives sign out/sign in cycles
- Can be changed without affecting authentication

**Dependencies:** None (independent domain)

**Critical Rule:** Authentication signOut MUST NOT clear experience state

---

### 3. Workspace Domain

**Source of Truth:** WorkspaceContext (React Context + localStorage, future: backend)

**Responsibilities:**
- Current workspace context
- Available workspaces
- Workspace roles per workspace
- Workspace-specific settings

**State:**
```typescript
interface WorkspaceState {
  currentWorkspaceId: string | null;
  availableWorkspaces: Workspace[];
  workspaceRoles: Record<string, WorkspaceRole>;
  defaultWorkspaceId: string | null;
}

interface Workspace {
  id: string;
  name: string;
  type: 'personal' | 'institutional' | 'collaborative';
  ownerId: string;
  memberCount: number;
  plan: 'free' | 'professional' | 'enterprise';
  createdAt: Date;
}

type WorkspaceRole = 'owner' | 'admin' | 'member' | 'guest';
```

**Persistence:** localStorage (key: `zylforge-workspace`), future: backend sync

**Lifecycle:**
- Guest: No workspace (demo mode)
- Authenticated: One or more workspaces
- Workspace switching: Changes current context, not user identity

**Dependencies:** Authentication (requires userId for workspace ownership)

**Critical Rule:** User ≠ Workspace. Single user can belong to multiple workspaces.

---

### 4. Capability Domain

**Source of Truth:** CapabilityContext (React Context, future: backend)

**Responsibilities:**
- User capabilities in current workspace
- Permission evaluation
- Authorization checks

**State:**
```typescript
interface CapabilityState {
  currentCapabilities: Capability[];
  workspacePermissions: Record<string, PermissionSet>;
}

interface Capability {
  resource: string;
  action: string;
  granted: boolean;
  scope: 'global' | 'workspace' | 'project';
}

interface PermissionSet {
  canCreateProjects: boolean;
  canEditProjects: boolean;
  canDeleteProjects: boolean;
  canInviteMembers: boolean;
  canManageSettings: boolean;
  canRunValidation: boolean;
  canExportData: boolean;
}
```

**Persistence:** Computed from user + workspace + role (future: backend)

**Lifecycle:**
- Recomputed on workspace change
- Recomputed on role change
- Cached for performance

**Dependencies:** Authentication, Workspace, Role

**Critical Rule:** Authorization MUST be capability-based, not role-based. Use `hasCapability(resource, action)` not `user.role === 'admin'`.

---

### 5. Role Domain

**Source of Truth:** RoleContext (React Context, future: backend)

**Responsibilities:**
- User roles per workspace
- Institutional context
- Role assignment

**State:**
```typescript
interface RoleState {
  currentRole: UserRole | null;
  availableRoles: UserRole[];
  institutionalContext: InstitutionalContext | null;
}

type UserRole = 
  | 'student'
  | 'instructor'
  | 'engineer'
  | 'administrator'
  | 'developer';

interface InstitutionalContext {
  institutionId: string;
  institutionName: string;
  plan: 'education' | 'enterprise';
  seatLimit: number;
  seatUsage: number;
}
```

**Persistence:** localStorage (key: `zylforge-roles`), future: backend sync

**Lifecycle:**
- Role is workspace-specific
- Same user can have different roles in different workspaces
- Institutional context applies to institutional workspaces

**Dependencies:** Authentication, Workspace

**Critical Rule:** User ≠ Role. Role is contextual to workspace, not a user property.

---

### 6. Preferences Domain

**Source of Truth:** PreferencesContext (React Context + localStorage, future: backend)

**Responsibilities:**
- User preferences (theme, language, timezone)
- Notification preferences
- Accessibility preferences

**State:**
```typescript
interface PreferencesState {
  theme: 'light' | 'dark' | 'system';
  language: string;
  timezone: string;
  units: 'metric' | 'imperial';
  notifications: NotificationPreferences;
  accessibility: AccessibilityPreferences;
}

interface NotificationPreferences {
  email: boolean;
  push: boolean;
  inApp: boolean;
  categories: Record<string, boolean>;
}

interface AccessibilityPreferences {
  fontSize: 'small' | 'medium' | 'large';
  highContrast: boolean;
  reducedMotion: boolean;
  screenReader: boolean;
}
```

**Persistence:** localStorage (key: `zylforge-preferences`), future: backend sync

**Lifecycle:**
- Persists independently from authentication
- Survives sign out/sign in cycles
- Can be changed without affecting other domains

**Dependencies:** None (independent domain)

---

### 7. Onboarding Domain

**Source of Truth:** OnboardingContext (React Context + localStorage)

**Responsibilities:**
- Onboarding progress tracking
- Completed steps
- Contextual hints
- Onboarding state

**State:**
```typescript
interface OnboardingState {
  currentStep: OnboardingStep | null;
  completedSteps: OnboardingStep[];
  skippedSteps: OnboardingStep[];
  progress: number; // 0-100
  lastActivity: Date | null;
  contextualHints: ContextualHint[];
}

type OnboardingStep = 
  | 'welcome'
  | 'intent-discovery'
  | 'workspace-creation'
  | 'first-geometry'
  | 'first-validation'
  | 'first-collaboration'
  | 'help-discovery'
  | 'complete';

interface ContextualHint {
  id: string;
  screen: string;
  element: string;
  title: string;
  content: string;
  dismissible: boolean;
  priority: 'low' | 'medium' | 'high';
  shown: boolean;
}
```

**Persistence:** localStorage (key: `zylforge-onboarding`)

**Lifecycle:**
- Per-user, not per-workspace
- Can be reset if needed
- Optional cloud backup

**Dependencies:** Authentication (user-scoped)

---

### 8. Guest Data Domain

**Source of Truth:** GuestDataContext (React Context + localStorage)

**Responsibilities:**
- Guest-created projects
- Guest preferences
- Guest work state
- Migration to authenticated state

**State:**
```typescript
interface GuestDataState {
  projects: GuestProject[];
  preferences: GuestPreferences;
  workState: GuestWorkState;
  migrationStatus: 'none' | 'pending' | 'completed' | 'failed';
}

interface GuestProject {
  id: string;
  name: string;
  createdAt: Date;
  data: any; // Project data
}

interface GuestPreferences {
  // Guest-specific preferences subset
}

interface GuestWorkState {
  // Current work state
}
```

**Persistence:** localStorage (key: `zylforge-guest-data`)

**Lifecycle:**
- Created during guest exploration
- Migrated to authenticated state on sign-up
- Cleared after successful migration
- Labeled as "LOCAL DEMO PERSISTENCE" (not cloud sync)

**Dependencies:** None (guest-specific)

**Critical Rule:** Guest data must be clearly distinguished from authenticated user data. No false claims of cloud sync.

---

## STATE DOMAIN RELATIONSHIPS

```
                    ZylForge Identity
                           │
                     ┌─────┴─────┐
                     │           │
                   User      Authentication
                     │
          ┌──────────┼───────────┐
          │          │           │
     Experience   Preferences  Capabilities
          │
    Guided / Pro / Expert
          │
       Workspace
          │
    ┌─────┼─────┬─────────┐
    │     │     │         │
 Personal University Company Research
    │     │     │         │
    └─────┴─────┴─────────┘
              │
        Active Context
              │
      ┌───────┼────────┐
      │       │        │
 Engineering  AI   Education
```

**State Ownership Rules:**
1. Authentication owns authentication state only
2. Experience owns experience state only
3. Workspace owns workspace state only
4. Capabilities owns authorization logic only
5. No domain owns another domain's state
6. Cross-domain communication via explicit interfaces

---

## GUEST → ACCOUNT TRANSITION LIFECYCLE

### Guest Phase
```
GUEST
 ↓
Explore ZylForge (no auth required)
 ↓
Try Demo (local storage only)
 ↓
Create local projects (labeled: LOCAL DEMO PERSISTENCE)
 ↓
Set experience preferences (independent of auth)
```

### Transition Phase
```
GUEST DECIDES TO SIGN UP
 ↓
Initiate Sign Up
 ↓
Enter credentials
 ↓
Email verification
 ↓
MIGRATION TRIGGERED
 ↓
Guest data identified
 ↓
User prompted: "Migrate your demo work?"
 ↓
If yes: Migrate guest projects to new user account
 ↓
If no: Discard guest data (clear localStorage)
```

### Authenticated Phase
```
AUTHENTICATED USER
 ↓
Select workspace (personal or institutional)
 ↓
Enter ZylForge with full capabilities
 ↓
Guest data now authenticated user data
 ↓
Experience preferences preserved
 ↓
Workspace context established
```

**Critical Rules:**
1. Guest data must be clearly labeled as "LOCAL DEMO PERSISTENCE"
2. No false claims of cloud sync during guest phase
3. Migration must be explicit (user choice)
4. Experience preferences survive transition
5. No destructive transitions without user consent

---

## EXPERIENCE PERSISTENCE INDEPENDENCE

**Requirement:** Experience level, mode, and preferences must persist independently from authentication.

**Current Implementation:**
- ExperienceContext stores state in localStorage
- AuthenticationContext should NOT clear experience state on signOut

**Test Cases:**
1. User sets experience to "Expert mode"
2. User signs out
3. User signs back in
4. Experience should still be "Expert mode"

5. Guest user sets experience to "Guided mode"
6. Guest signs up
7. New authenticated user should have "Guided mode"

**Implementation Rule:**
```typescript
// CORRECT
const signOut = () => {
  setAuthentication(DEFAULT_AUTHENTICATION);
  localStorage.removeItem('zylforge-auth');
  // DO NOT remove experience state
  // localStorage.removeItem('zylforge-experience'); // WRONG
};

// INCORRECT (current bug in AuthenticationContext.tsx line 79)
const signOut = () => {
  setAuthentication(DEFAULT_AUTHENTICATION);
  localStorage.removeItem('zylforge-auth');
  localStorage.removeItem('zylforge-intent');
  localStorage.removeItem('zylforge-experience-mode'); // VIOLATES INDEPENDENCE
};
```

---

## USER ≠ ROLE ≠ CAPABILITY

### User
**Question:** Who is the person?
**Domain:** Authentication
**Example:** John (john@example.com)

### Role
**Question:** What role do they have in a particular workspace?
**Domain:** Role
**Example:** Student in University Engineering Lab workspace

### Capability
**Question:** What are they actually allowed to do?
**Domain:** Capability
**Example:** Can view models, edit assigned projects, run validation, submit assignment

**Critical Implementation Rule:**
```typescript
// WRONG
if (user.role === 'student') {
  // Allow student actions
}

// CORRECT
if (hasCapability('project', 'edit')) {
  // Allow project editing
}

if (hasCapability('validation', 'run')) {
  // Allow validation
}
```

**Multi-Workspace Example:**
```
User: John
├── Personal Workspace
│   ├── Role: Owner
│   └── Capabilities: Full access
├── University Engineering Lab
│   ├── Role: Student
│   └── Capabilities: View, edit assigned, validate, submit
└── Company Workspace
    ├── Role: Engineer
    └── Capabilities: View, edit, validate, export
```

---

## USER ≠ WORKSPACE ARCHITECTURE

### User Identity
**Domain:** Authentication
**Scope:** Global (across all workspaces)
**Properties:** userId, email, displayName, avatar

### Workspace Context
**Domain:** Workspace
**Scope:** Per-workspace
**Properties:** workspaceId, workspaceName, workspaceType, workspaceRole

**Critical Architecture Rule:**
- One user can belong to multiple workspaces
- Workspace is a context, not a user property
- Workspace switching changes context, not user identity
- Workspace isolation in data and permissions

**Future Workspace Properties:**
- Identity (workspace-specific branding)
- Members (user list)
- Roles (role assignments)
- Permissions (capability grants)
- Projects (workspace-scoped projects)
- Resources (workspace-scoped resources)
- Settings (workspace-specific settings)
- Licensing (workspace-specific licenses)
- Billing (workspace-specific billing)
- Integrations (workspace-specific integrations)

---

## EDUCATION READINESS

### Required Education Entities
**Institution**
- Faculty
- Department

**People**
- Instructor
- Student

**Course Structure**
- Course
- Class
- Assignment
- Project
- Assessment
- Learning Material

**Progress Tracking**
- Progress
- Certification
- License

### Architecture Readiness
**Current State:**
- Role domain supports 'student' and 'instructor' roles
- Workspace domain supports institutional workspace type
- Capability domain can support education-specific capabilities
- Institutional context in Role domain

**Future Requirements:**
- Course management domain
- Assignment tracking domain
- Learning analytics domain
- Assessment domain

**Shared Engineering Workspace:**
- Education and professional users share the same engineering workspace
- Education-specific features are additional layers, not separate workspaces
- Engineering tools remain consistent across all contexts

---

## AUTHENTICATION UX FLOW

### Intended Flow
```
DISCOVER
 ↓ (Intent Discovery)
UNDERSTAND
 ↓ (Welcome)
CHOOSE
 ↓ (Intent Discovery → Sign Up/Sign In)
OPTIONALLY EXPLORE
 ↓ (Guest Demo)
AUTHENTICATE WHEN NEEDED
 ↓ (Sign In/Sign Up)
SELECT WORKSPACE
 ↓ (Workspace Switcher)
ENTER ZYLFORGE
 ↓ (Workspace with appropriate context)
```

### Screen Sequence
1. **Welcome** (SCREEN-128) - Value proposition, quick start
2. **Intent Discovery** (SCREEN-127) - Understand goals and experience
3. **Guest Demo** (optional) - Explore without auth
4. **Sign In/Sign Up** (SCREEN-129/130) - Authentication
5. **Email Verification** (SCREEN-132) - Verify email
6. **Workspace Selection** (SCREEN-134) - Choose workspace
7. **Workspace Entry** (SCREEN-030) - Enter with context

### Flow Consistency
- All screens feel connected, not unrelated
- Clear progression from discovery to productive use
- Guest mode is a first-class path, not an afterthought
- Workspace selection is explicit, not implicit

---

## ONBOARDING SIMPLICITY

### Progressive Discovery Principle
**Ask only what is necessary, when necessary.**

### What NOT to ask all at once
- Name (can be inferred from email)
- Age (not relevant)
- Profession (inferred from context)
- Company (workspace-specific)
- Experience (intent discovery covers this)
- Industry (not relevant initially)
- Education (inferred from workspace type)
- Goals (intent discovery covers this)

### What to ask progressively
1. **Intent Discovery:** What do you want to do? What's your experience level? What's your context?
2. **Workspace Creation:** What type of workspace? What name?
3. **First Action Context:** What are you working on?

### Onboarding Steps
1. Welcome (value proposition)
2. Intent Discovery (3 questions only)
3. Workspace Creation (if needed)
4. First Geometry (contextual guidance)
5. Help Discovery (optional)

**Total questions: 3-5 maximum**

---

## SECURITY BOUNDARIES

### UI Authorization vs Backend Authorization

**UI Authorization (Current):**
- Hidden buttons
- Disabled buttons
- Frontend route guards
- Capability checks

**Backend Authorization (Future):**
- Server-side permission enforcement
- API endpoint authorization
- Database access control
- Workspace isolation enforcement

**Critical Rule:**
- UI authorization is for UX, not security
- Backend must enforce permissions independently
- Never trust frontend authorization for security

**Documentation Requirement:**
- Clearly label UI authorization as "UX-only"
- Document future backend authorization requirements
- No security claims without backend enforcement

---

## STATE PERSISTENCE STRATEGY

### localStorage (Current)
**Purpose:** Guest data, preferences, experience mode
**Scope:** Browser-local only
**Label:** "LOCAL DEMO PERSISTENCE" for guest data
**Sync:** No cloud sync currently

### Session Storage
**Purpose:** Temporary session state
**Scope:** Browser session only
**Sync:** No persistence across sessions

### Cloud Storage (Future)
**Purpose:** User data, workspaces, projects
**Scope:** Account-scoped
**Sync:** Real-time sync across devices
**Implementation:** Backend API required

### Cache
**Purpose:** Frequently accessed data
**Scope:** Performance optimization
**TTL:** Configurable time-to-live
**Sync:** Invalidated from source of truth

---

## CURRENT ARCHITECTURAL ISSUES

### Issue 1: AuthenticationContext clears experience mode on signOut
**Location:** AuthenticationContext.tsx line 79
**Problem:** `localStorage.removeItem('zylforge-experience-mode')` violates experience independence
**Fix Required:** Remove experience cleanup from signOut
**Priority:** HIGH

### Issue 2: No WorkspaceContext exists
**Problem:** Workspace state not centralized
**Fix Required:** Create WorkspaceContext
**Priority:** HIGH

### Issue 3: No CapabilityContext exists
**Problem:** Authorization not capability-based
**Fix Required:** Create CapabilityContext
**Priority:** HIGH

### Issue 4: No RoleContext exists
**Problem:** Role management not centralized
**Fix Required:** Create RoleContext
**Priority:** MEDIUM

### Issue 5: Guest data not clearly labeled
**Problem:** Guest projects might be confused with cloud projects
**Fix Required:** Clear labeling as "LOCAL DEMO PERSISTENCE"
**Priority:** MEDIUM

---

## FUTURE BACKEND REQUIREMENTS

### Authentication Backend
- User account management
- Email/password authentication
- OAuth providers (Google, GitHub, Microsoft)
- SSO (SAML/OIDC)
- Session management
- Token refresh

### Workspace Backend
- Workspace CRUD operations
- Member management
- Role assignment
- Permission enforcement
- Workspace isolation
- Billing integration

### Capability Backend
- Permission evaluation
- Role-based access control
- Capability grants
- Audit logging

### Education Backend
- Institution management
- Course management
- Assignment tracking
- Learning analytics
- Assessment grading
- License management

---

## STATE ARCHITECTURE VALIDATION CHECKLIST

- [ ] Each state domain has single source of truth
- [ ] No duplicate state ownership
- [ ] Experience persists independently from authentication
- [ ] User ≠ Workspace architecture clear
- [ ] User ≠ Role ≠ Capability architecture clear
- [ ] Guest data clearly labeled
- [ ] Guest → Account migration explicit
- [ ] UI authorization vs backend authorization documented
- [ ] Education readiness verified
- [ ] Onboarding simplicity maintained
- [ ] Authentication UX flow consistent
- [ ] State persistence strategy documented
- [ ] Future backend requirements documented

---

## NEXT STEPS

1. **Fix AuthenticationContext:** Remove experience cleanup from signOut
2. **Create WorkspaceContext:** Centralize workspace state
3. **Create CapabilityContext:** Implement capability-based authorization
4. **Create RoleContext:** Centralize role management
5. **Create GuestDataContext:** Clearly label guest data
6. **Update AuthenticationContext:** Fix signOut bug
7. **Create FOUNDATION_REVIEW.md:** Document review findings
8. **Proceed to Phase 2G:** Multi-workspace architecture

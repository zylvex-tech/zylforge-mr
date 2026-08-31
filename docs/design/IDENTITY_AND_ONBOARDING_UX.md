# ZYLFORGE IDENTITY AND ONBOARDING UX ARCHITECTURE

**Date:** 2026-08-16
**Repository:** C:\Projects\zylforge-mr
**Purpose:** Cross-cutting identity and onboarding UI state architecture

---

## ARCHITECTURAL PRINCIPLES

**Cross-Cutting Foundation:** Identity and onboarding are not merely additional screens but a foundational UI state architecture that permeates the entire application. Every screen must be aware of and adapt to identity and onboarding state.

**Guest-First Discovery:** Users can discover and explore ZylForge capabilities without authentication. Authentication is required only for persistent workspaces, collaboration, and advanced features.

**User ≠ Workspace:** A single user can belong to multiple workspaces (personal, institutional, collaborative). The UI must clearly distinguish between user identity and workspace context.

**Experience Level Awareness:** The UI adapts terminology, complexity, and guidance based on the user's experience level (Guided, Professional, Expert).

**Progressive Disclosure:** Onboarding is not a one-time modal but a progressive, contextual journey that adapts to user actions and learning progress.

---

## UI STATE ARCHITECTURE

### Core Identity State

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

### Experience Level State

```typescript
type ExperienceLevel = 'guided' | 'professional' | 'expert';

interface ExperienceState {
  level: ExperienceLevel;
  mode: 'guided' | 'professional' | 'expert';
  onboardingCompleted: boolean;
  preferences: {
    showTooltips: boolean;
    showGuidance: boolean;
    showAdvancedOptions: boolean;
    terminology: 'simple' | 'standard' | 'technical';
  };
}
```

### Workspace Context State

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

### Onboarding State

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

### Role and Permissions State

```typescript
interface RoleState {
  currentRole: UserRole | null;
  availableRoles: UserRole[];
  permissions: Permission[];
  institutionalContext: InstitutionalContext | null;
}

type UserRole = 
  | 'student'
  | 'instructor'
  | 'engineer'
  | 'administrator'
  | 'developer';

interface Permission {
  resource: string;
  action: string;
  granted: boolean;
}

interface InstitutionalContext {
  institutionId: string;
  institutionName: string;
  plan: 'education' | 'enterprise';
  seatLimit: number;
  seatUsage: number;
}
```

### Preferences State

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

---

## SCREEN ADAPTATION PATTERNS

### Guest Mode Adaptations

**Navigation:** Show limited navigation (Home, Features, Help, Sign In)
**Workspace:** Show "Try Demo" button instead of workspace switcher
**Actions:** Allow geometry viewing and validation in demo mode
**Persistence:** Show "Sign in to save" prompts for actions requiring persistence

### Guided Mode Adaptations

**Terminology:** Use simple, approachable language (e.g., "Make solid" instead of "Create boolean operation")
**UI Complexity:** Hide advanced options by default, show "Advanced" toggle
**Guidance:** Display contextual tooltips and step-by-step guidance
**Feedback:** Provide more detailed, explanatory feedback messages

### Professional Mode Adaptations

**Terminology:** Use standard engineering terminology
**UI Complexity:** Show standard options without excessive simplification
**Guidance:** Provide optional tooltips on-demand
**Feedback:** Provide concise, action-oriented feedback

### Expert Mode Adaptations

**Terminology:** Use technical terminology and keyboard shortcuts
**UI Complexity:** Show all options including advanced features
**Guidance:** Minimal guidance, assume familiarity
**Feedback:** Provide technical, detailed feedback

---

## ONBOARDING FLOW ARCHITECTURE

### Intent-Based First Interaction

**SCREEN-127: Intent Discovery** (new screen to be registered)
- **Purpose:** Lightweight discovery interface to understand user's intent
- **Route:** /onboarding/intent
- **Persona:** All users (guest and authenticated)
- **Navigation:** First screen for new users, accessible from Help
- **Questions:** 
  - "What do you want to do today?" (Design, Validate, Learn, Collaborate)
  - "What's your experience level?" (Beginner, Intermediate, Advanced)
  - "What's your context?" (Student, Professional, Hobbyist)
- **Outcome:** Sets ExperienceState and routes to appropriate starting screen

### Progressive Onboarding Steps

**Step 1: Welcome** (SCREEN-128)
- Show value proposition and quick start options
- Allow guest exploration or sign-up

**Step 2: Intent Discovery** (SCREEN-127)
- Understand user's goals and experience level
- Set initial ExperienceState

**Step 3: Workspace Creation** (SCREEN-031)
- Guide through workspace setup
- Explain workspace vs user distinction

**Step 4: First Geometry** (SCREEN-030)
- Guide through first geometry operation
- Contextual tooltips and guidance

**Step 5: First Validation** (SCREEN-041)
- Guide through first validation check
- Explain validation results

**Step 6: Help Discovery** (SCREEN-011)
- Introduce Help system
- Show relevant resources based on intent

**Step 7: Completion** (SCREEN-128)
- Celebrate completion
- Offer next steps and resources

---

## AUTHENTICATION UX ARCHITECTURE

### Authentication Screens

**SCREEN-129: Sign In** (new screen to be registered)
- **Route:** /auth/signin
- **Purpose:** User authentication
- **Methods:** Email/password, Google, GitHub, Microsoft, SSO
- **Features:** Remember me, forgot password, create account link

**SCREEN-130: Sign Up** (new screen to be registered)
- **Route:** /auth/signup
- **Purpose:** New user registration
- **Fields:** Email, password, display name
- **Features:** Terms acceptance, email verification

**SCREEN-131: Forgot Password** (new screen to be registered)
- **Route:** /auth/forgot-password
- **Purpose:** Password recovery
- **Flow:** Email → Reset link → New password

**SCREEN-132: Email Verification** (new screen to be registered)
- **Route:** /auth/verify-email
- **Purpose:** Email verification after registration
- **Flow:** Send code → Enter code → Verify

**SCREEN-133: SSO Configuration** (new screen to be registered)
- **Route:** /auth/sso
- **Purpose:** Single sign-on for institutional users
- **Features:** Institution selection, SAML/OIDC flow

### Authentication State Management

**Unauthenticated State:**
- Show guest navigation
- Allow limited functionality
- Prompt for authentication when needed
- Preserve guest work in local storage

**Authenticated State:**
- Show full navigation
- Enable all features
- Sync work to cloud
- Show user avatar and workspace switcher

**Authentication Transition:**
- Preserve guest work on sign-up
- Migrate local work to cloud
- Show success feedback
- Update navigation and UI state

---

## MULTI-WORKSPACE ARCHITECTURE

### Workspace Switching

**SCREEN-134: Workspace Switcher** (new screen to be registered)
- **Route:** /workspaces/switch
- **Purpose:** Switch between workspaces
- **Features:** Workspace list, create new, join workspace
- **Context:** Available from application menu and project switcher

**Workspace Creation Flow:**
1. Select workspace type (personal, institutional, collaborative)
2. Name and configure workspace
3. Invite members (if collaborative)
4. Set default workspace

**Workspace Context Awareness:**
- Every screen shows current workspace context
- Workspace switcher always accessible
- Workspace-specific permissions enforced
- Workspace isolation in data and state

---

## EDUCATION COMPATIBILITY ARCHITECTURE

### Student Experience Adaptations

**Navigation:** Show Education Dashboard (SCREEN-060) alongside Workspace
**Onboarding:** Include education-specific onboarding steps
**Terminology:** Use learning-focused language
**Features:** Highlight Laboratory Interface (SCREEN-070), AI Tutor (SCREEN-076)
**Assessment:** Integrate with Assignment Manager (SCREEN-071) and Assessment Taker (SCREEN-072)

### Instructor Experience Adaptations

**Navigation:** Show Instructor Dashboard (SCREEN-069) alongside Workspace
**Onboarding:** Include instructor-specific onboarding steps
**Features:** Highlight Course Management (SCREEN-065), Lesson Editor (SCREEN-067)
**Analytics:** Show Learning Analytics (SCREEN-077)
**Assessment:** Integrate with Assignment Manager (SCREEN-071) and grading

### Institutional Context

**SSO Integration:** Use institutional SSO for authentication
**Seat Management:** Enforce seat limits (SCREEN-084)
**Role Management:** Assign institutional roles (SCREEN-081)
**Licensing:** Show institutional plan and entitlements (SCREEN-083, SCREEN-085)

---

## STATE MANAGEMENT ARCHITECTURE

### Global State Store

```typescript
interface GlobalState {
  authentication: AuthenticationState;
  experience: ExperienceState;
  workspace: WorkspaceState;
  onboarding: OnboardingState;
  roles: RoleState;
  preferences: PreferencesState;
}
```

### State Persistence

**Local Storage:** Guest work, preferences, theme
**Session Storage:** Temporary session state
**Cloud Storage:** User data, workspaces, projects (authenticated)
**Cache:** Frequently accessed data with TTL

### State Synchronization

**Authentication State:** Synced with backend on auth changes
**Workspace State:** Synced with backend on workspace changes
**Preferences State:** Synced with backend on preference changes
**Onboarding State:** Local storage with optional cloud backup

---

## MISSING SCREENS TO REGISTER

The following screens need to be added to SCREEN_REGISTRY.md:

1. **SCREEN-127: Intent Discovery** - Intent-based first interaction
2. **SCREEN-128: Welcome** - Welcome and onboarding entry point
3. **SCREEN-129: Sign In** - Authentication screen
4. **SCREEN-130: Sign Up** - Registration screen
5. **SCREEN-131: Forgot Password** - Password recovery
6. **SCREEN-132: Email Verification** - Email verification
7. **SCREEN-133: SSO Configuration** - Institutional SSO
8. **SCREEN-134: Workspace Switcher** - Workspace switching interface

These screens will be registered in Phase 2E (Authentication UX scaffold).

---

## IMPLEMENTATION PRIORITIES

**Phase 2B (Current):** Define state architecture and adaptation patterns
**Phase 2C:** Implement intent-based discovery (SCREEN-127)
**Phase 2D:** Implement experience layer adaptations
**Phase 2E:** Register and scaffold authentication screens
**Phase 2F:** Implement guest-first discovery
**Phase 2G:** Implement multi-workspace architecture
**Phase 2H:** Implement education compatibility

---

## TESTING CONSIDERATIONS

**State Transitions:** Test all authentication and workspace state transitions
**Guest Mode:** Test guest functionality and upgrade path
**Experience Modes:** Test all three experience modes with different user types
**Onboarding Flow:** Test complete onboarding flow for each user type
**Multi-Workspace:** Test workspace switching and context isolation
**Education:** Test student and instructor specific adaptations

---

## ACCESSIBILITY CONSIDERATIONS

**Screen Reader:** Ensure all identity and onboarding screens are screen reader compatible
**Keyboard Navigation:** Full keyboard navigation for all authentication flows
**High Contrast:** Support high contrast mode for all identity screens
**Font Scaling:** Support font scaling for onboarding content
**Reduced Motion:** Support reduced motion for onboarding animations

---

## NOTES

**Cross-Cutting Nature:** This architecture affects every screen in the application. Implementation must be coordinated across all phases of Batch 2.

**Progressive Enhancement:** Start with basic identity state, progressively add experience level, workspace, and onboarding features.

**Guest-First Priority:** Ensure guest mode provides meaningful discovery before requiring authentication.

**Experience Level Default:** Default to Guided mode for new users, allow manual adjustment.

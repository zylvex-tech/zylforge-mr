# ZylForge — Route & Screen Matrix (21 September 2026)

## Route Architecture

- **Router:** HashRouter (react-router-dom)
- **Shell:** ApplicationShell wraps all `/app/*` and `/help/*` routes via `<Outlet />`
- **Boot:** DesktopBootRedirect → `/app/engineering/workbench`

## Complete Route → Component Mapping

| # | Route | Component | Nav Entry | Direct Link | Loading | Empty | Error | AI Context | Status |
|---|-------|-----------|-----------|-------------|---------|-------|-------|------------|--------|
| 1 | / | Navigate → /app/engineering/workbench | — | Yes | — | — | — | — | LIVE |
| 2 | /auth/signin | SignIn | Help menu | Yes | — | — | — | N/A | PARTIAL |
| 3 | /auth/signup | SignUp | — | Yes | — | — | — | N/A | PARTIAL |
| 4 | /auth/forgot-password | ForgotPassword | — | Yes | — | — | — | N/A | PARTIAL |
| 5 | /auth/sso | SSOConfiguration | — | Yes | — | — | — | N/A | PARTIAL |
| 6 | /auth/verify-email | EmailVerification | — | Yes | — | — | — | N/A | PARTIAL |
| 7 | /welcome | AdaptiveFirstInteraction | — | Yes | — | — | — | N/A | PARTIAL |
| 8 | /help | ApplicationShell > Tutorials | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 9 | /help/tutorials | Tutorials | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 10 | /help/learning | LearningCenter | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 11 | /help/learning/:topic | LearningPathPage | LearningCenter links | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 12 | /help/user-guide | UserGuide | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 13 | /help/manuals | EngineeringManuals | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 14 | /help/documentation | Documentation | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 15 | /help/api | ApiDocs | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 16 | /help/shortcuts | KeyboardShortcuts | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 17 | /help/commands | CommandReference | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 18 | /help/ai-guide | AiGuide | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 19 | /help/concepts | EngineeringConcepts | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 20 | /help/education | EducationGuide | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 21 | /help/whats-new | WhatsNew | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 22 | /help/release-notes | ReleaseNotes | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 23 | /help/troubleshooting | Troubleshooting | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 24 | /help/diagnostics | Diagnostics | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 25 | /help/report | ReportProblem | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 26 | /help/about | About | Help menu | Yes | Suspense | — | ErrorBoundary | N/A | LIVE |
| 27-38 | /help/{category}/:topic | HelpArticlePage | Help links | Yes | Suspense | HelpUnavailablePage | ErrorBoundary | N/A | LIVE |
| 39 | /app | Navigate → /app/workspace | — | Yes | — | — | — | — | LIVE |
| 40 | /app/workspace | WorkspaceScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 41 | /app/projects | ProjectsScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 42 | /app/engineering | EngineeringCommandCenter | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 43 | /app/engineering/workbench | StepViewer | Go menu, boot | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 44 | /app/engineering/evaluation | ConstraintEvaluationScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 45 | /app/engineering/decisions | DecisionWorkspaceScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 46 | /app/engineering/modelling | ModellingScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 47 | /app/engineering/sketch | SketchScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 48 | /app/engineering/release | ReleaseCertificateScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 49 | /app/engineering/cad | EngineeringCommandCenter | — | Yes | — | — | — | ROUTE-ONLY | ALIAS |
| 50 | /app/engineering/geometry | EngineeringCommandCenter | — | Yes | — | — | — | ROUTE-ONLY | ALIAS |
| 51 | /app/engineering/validation | EngineeringCommandCenter | — | Yes | — | — | — | ROUTE-ONLY | ALIAS |
| 52 | /app/engineering/analysis | FeaScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 53 | /app/engineering/manufacturing | CamScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 54 | /app/engineering/production | ManufacturingScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 55 | /app/engineering/package | EngineeringPackageScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 56 | /app/engineering/materials | MaterialsScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 57 | /app/engineering/machines | MachinesScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 58 | /app/engineering/standards | StandardsScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 59 | /app/engineering/assembly | AssemblyScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 60 | /app/engineering/viewport | ViewportScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 61 | /app/ai | AiEngineerRoute | Go menu | Yes | Suspense | — | — | FULL | LIVE |
| 62 | /app/ai/assistant | AiEngineerRoute | — | Yes | Suspense | — | — | FULL | ALIAS |
| 63 | /app/ai/agents | AiEngineerRoute | — | Yes | Suspense | — | — | FULL | ALIAS |
| 64 | /app/ai/models | AiEngineerRoute | — | Yes | Suspense | — | — | FULL | ALIAS |
| 65 | /app/education | LearningExperience | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 66 | /app/education/modules | ModuleLibrary | Education links | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 67 | /app/education/modules/:moduleId | ModulePlayer | ModuleLibrary links | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 68 | /app/education/engineering | EducationScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 69 | /app/education/student | EducationScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 70 | /app/education/lecturer | EducationScreen | — | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 71 | /app/education/lecturer/submission-review | SubmissionReviewScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 72 | /app/learn | LearnHome | — | Yes | — | — | — | ROUTE-ONLY | IMPLEMENTED |
| 73 | /app/learn/path/:pathSlug | LearnPathView | LearnHome links | Yes | — | — | — | ROUTE-ONLY | IMPLEMENTED |
| 74 | /app/learn/lesson/:lessonId | LearnLessonView | LearnPathView links | Yes | — | — | — | ROUTE-ONLY | IMPLEMENTED |
| 75+ | dynamic education routes | EducationScreen | Education links | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 80+ | dynamic institution routes | InstitutionScreen | Institution links | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 90 | /app/institution | InstitutionScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 91 | /app/collaboration | CollaborationScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | STUB |
| 92 | /app/collaboration/teams | CollaborationScreen | — | Yes | — | — | — | ROUTE-ONLY | ALIAS |
| 93 | /app/xr | XrScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | PARTIAL |
| 94 | /app/integrations | IntegrationsScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 95 | /app/integrations/mcp | IntegrationsScreen | — | Yes | — | — | — | ROUTE-ONLY | ALIAS |
| 96 | /app/admin | AdministrationScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 97 | /app/settings | SettingsScreen | Go menu | Yes | — | — | — | ROUTE-ONLY | LIVE |
| 98 | * | NotFoundPage | — | Yes | — | — | — | N/A | LIVE |

## Orphaned/Dead Routes

| Route | Issue |
|-------|-------|
| /app/engineering/cad | Identical to /app/engineering — redundant alias |
| /app/engineering/geometry | Identical to /app/engineering — redundant alias |
| /app/engineering/validation | Identical to /app/engineering — redundant alias |
| /app/ai/assistant | Identical to /app/ai — no differentiated content |
| /app/ai/agents | Identical to /app/ai — no differentiated content |
| /app/ai/models | Identical to /app/ai — no differentiated content |
| /app/collaboration/teams | Identical to /app/collaboration — no differentiated content |
| /app/integrations/mcp | Identical to /app/integrations — no differentiated content |

## Navigation Entry Points

| Nav Type | Items | Source |
|----------|-------|--------|
| Primary nav (top) | 11 items | productRegistry → primaryNavigationCommands() |
| Application menu | 9 menus, 57+ items | productRegistry → commandsForMenu() |
| Command palette | ~31 items | productRegistry → PALETTE_COMMANDS |
| Help menu (in Application menu) | 17 items | productRegistry Help placement |
| Education links | Dynamic from EDUCATION_SCREENS | educationScreens.ts registry |

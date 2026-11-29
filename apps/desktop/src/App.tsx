import { lazy, Suspense } from "react";
import { HashRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import ApplicationShell from "./components/ApplicationShell";
import SplashGate from "./components/SplashGate";
import DesktopBootRedirect from "./components/DesktopBootRedirect";
import StepViewer from "./components/StepViewer";
import AdaptiveFirstInteraction from "./components/AdaptiveFirstInteraction";
import SignIn from "./components/SignIn";
import SignUp from "./components/SignUp";
import ForgotPassword from "./components/ForgotPassword";
import SSOConfiguration from "./components/SSOConfiguration";
import EmailVerification from "./components/EmailVerification";

// Help screens
import Tutorials from "./components/help/Tutorials";
import LearningCenter from "./components/help/LearningCenter";
import LearningPathPage from "./components/help/LearningPathPage";
import UserGuide from "./components/help/UserGuide";
import EngineeringManuals from "./components/help/EngineeringManuals";
import Documentation from "./components/help/Documentation";
import ApiDocs from "./components/help/ApiDocs";
import KeyboardShortcuts from "./components/help/KeyboardShortcuts";
import CommandReference from "./components/help/CommandReference";
import AiGuide from "./components/help/AiGuide";
import EngineeringConcepts from "./components/help/EngineeringConcepts";
import EducationGuide from "./components/help/EducationGuide";
import WhatsNew from "./components/help/WhatsNew";
import ReleaseNotes from "./components/help/ReleaseNotes";
import Troubleshooting from "./components/help/Troubleshooting";
import Diagnostics from "./components/help/Diagnostics";
import ReportProblem from "./components/help/ReportProblem";
import About from "./components/help/About";
import HelpArticlePage from "./components/help/HelpArticlePage";
import NotFoundPage from "./components/NotFoundPage";
import SettingsScreen from "./components/screens/SettingsScreen";

// Domain screens
import {
  WorkspaceScreen,
  ProjectsScreen,
  CollaborationScreen,
  XrScreen,
  IntegrationsScreen,
  AdministrationScreen,
} from "./components/screens/DomainScreens";

// Engineering Command Center (the professional/expert engineering destination)
import EngineeringCommandCenter from "./components/engineering/EngineeringCommandCenter";
import ConstraintEvaluationScreen from "./components/engineering/ConstraintEvaluationScreen";
import DecisionWorkspaceScreen from "./components/engineering/DecisionWorkspaceScreen";
import ModellingScreen from "./components/engineering/ModellingScreen";
import SubmissionReviewScreen from "./components/education/SubmissionReviewScreen";
import ReleaseCertificateScreen from "./components/engineering/ReleaseCertificateScreen";
import MaterialsScreen from "./components/engineering/MaterialsScreen";
import MachinesScreen from "./components/engineering/MachinesScreen";
import StandardsScreen from "./components/engineering/StandardsScreen";
import ViewportScreen from "./components/viewport/ViewportScreen";
import FeaScreen from "./components/engineering/FeaScreen";
import CamScreen from "./components/engineering/CamScreen";
import ManufacturingScreen from "./components/engineering/ManufacturingScreen";
import EngineeringPackageScreen from "./components/engineering/EngineeringPackageScreen";
import SketchScreen from "./components/engineering/SketchScreen";
import AssemblyScreen from "./components/engineering/AssemblyScreen";

// Education product vertical (first-class) + Institution administration
import EducationScreen from "./screens/education/EducationScreen";
import InstitutionScreen from "./screens/education/InstitutionScreen";
import LearningExperience from "./screens/education/LearningExperience";
import StudioLessonRoute from "./screens/education/StudioLessonRoute";
import ModuleLibrary from "./components/education/ModuleLibrary";
import ModulePlayer from "./components/education/ModulePlayer";
import { EDUCATION_SCREENS } from "./screens/education/educationScreens";

// ZylForge Learn — first-class learning experience
import LearnHome from "./screens/learn/LearnHome";
import LearnPathView from "./screens/learn/LearnPathView";
import LearnLessonView from "./screens/learn/LearnLessonView";

// Every education + institution screen is generated from the canonical registry
// so SCREEN ID → ROUTE → COMPONENT can never drift apart.
const educationRoutes = EDUCATION_SCREENS.filter((s) => s.group !== "institution");
const institutionRoutes = EDUCATION_SCREENS.filter((s) => s.group === "institution");

// Providers
import { AuthenticationProvider } from "./contexts/AuthenticationContext";
import { IntentProvider } from "./contexts/IntentContext";
import { WorkspaceProvider } from "./contexts/WorkspaceContext";
import { SketchProvider } from "./contexts/SketchContext";
import { ExperienceProvider } from "./contexts/ExperienceContext";
import { CapabilityProvider } from "./contexts/CapabilityContext";
import { RoleProvider } from "./contexts/RoleContext";
import { GuestDataProvider } from "./contexts/GuestDataContext";
import { InstitutionalContextProvider } from "./contexts/InstitutionalContext";
import { ThemeProvider } from "./contexts/ThemeContext";

// The AI Engineer surface is owned by the dedicated AI slice (a lazy-loaded
// default export from components/ai/AiEngineer). It is loaded on demand so the
// shell never bundles it eagerly, and a failure inside that slice cannot block
// the rest of the application.
const AiEngineer = lazy(() => import("./components/ai/AiEngineer"));

function AiEngineerRoute() {
  return (
    <Suspense fallback={<div className="ai-engineer-loading">Loading AI Engineer…</div>}>
      <AiEngineer />
    </Suspense>
  );
}

function App() {
  // The desktop app boots straight into the live Engineering Workbench so the
  // first thing a user sees is real OCCT geometry. The browser build keeps the
  // adaptive onboarding entry (the kernel is desktop-only).
  // Local Engineering Mode is the default entry. Hosted identity is optional
  // and must never block offline CAD workflows.
  const bootTarget = "/app/engineering/workbench";
  return (
    <SplashGate>
    <Router>
      {/* Desktop cold-boot guarantee: always land on the live workbench on a
          fresh launch, even if WebView2 restores a stale route hash. No-op in
          the browser build. */}
      <DesktopBootRedirect />
      <ThemeProvider>
        <AuthenticationProvider>
        <IntentProvider>
        <WorkspaceProvider>
          <SketchProvider>
            <ExperienceProvider>
            <CapabilityProvider>
              <RoleProvider>
                <GuestDataProvider>
                  <InstitutionalContextProvider>
                    <Routes>
                    {/* Unauthenticated entry: adaptive experience discovery
                        (browser) or the live workbench (desktop). */}
                    <Route path="/" element={<Navigate to={bootTarget} replace />} />

                    {/* Auth */}
                    <Route path="/auth/signin" element={<SignIn />} />
                    <Route path="/auth/signup" element={<SignUp />} />
                    <Route path="/auth/forgot-password" element={<ForgotPassword />} />
                    <Route path="/auth/sso" element={<SSOConfiguration />} />
                    <Route path="/auth/verify-email" element={<EmailVerification />} />

                    {/* Adaptive first interaction: intent → experience → role/context
                        → organisation → workspace → adaptive result */}
                    <Route path="/welcome" element={<AdaptiveFirstInteraction />} />

                    {/* Help — rendered inside the application shell so every help
                        page keeps the top navigation and an always-present way back.
                        (Previously standalone: Learning topic pages had no shell and
                        no route back to the app — the founder's original gap.) */}
                    <Route path="/help" element={<ApplicationShell />}>
                      <Route index element={<Tutorials />} />
                      <Route path="tutorials" element={<Tutorials />} />
                      <Route path="learning" element={<LearningCenter />} />
                      <Route path="learning/:topic" element={<LearningPathPage />} />
                      <Route path="user-guide" element={<UserGuide />} />
                      <Route path="manuals" element={<EngineeringManuals />} />
                      <Route path="documentation" element={<Documentation />} />
                      <Route path="api" element={<ApiDocs />} />
                      <Route path="shortcuts" element={<KeyboardShortcuts />} />
                      <Route path="commands" element={<CommandReference />} />
                      <Route path="ai-guide" element={<AiGuide />} />
                      <Route path="concepts" element={<EngineeringConcepts />} />
                      <Route path="education" element={<EducationGuide />} />
                      <Route path="whats-new" element={<WhatsNew />} />
                      <Route path="release-notes" element={<ReleaseNotes />} />
                      <Route path="troubleshooting" element={<Troubleshooting />} />
                      <Route path="diagnostics" element={<Diagnostics />} />
                      <Route path="report" element={<ReportProblem />} />
                      <Route path="about" element={<About />} />
                      {/* Help topic routes resolve to real docs/help/{category}
                          articles when they exist (HelpArticlePage →
                          MarkdownHelpPanel); topics that are still planned
                          resolve to the explicit HelpUnavailablePage instead of
                          a silent empty screen. */}
                      <Route path="tutorials/:topic" element={<HelpArticlePage category="tutorials" />} />
                      <Route path="user-guide/:topic" element={<HelpArticlePage category="user-guide" />} />
                      <Route path="manuals/:topic" element={<HelpArticlePage category="manuals" />} />
                      <Route path="documentation/:topic" element={<HelpArticlePage category="documentation" />} />
                      <Route path="api/:topic" element={<HelpArticlePage category="api" />} />
                      <Route path="commands/:topic" element={<HelpArticlePage category="commands" />} />
                      <Route path="ai-guide/:topic" element={<HelpArticlePage category="ai-guide" />} />
                      <Route path="concepts/:topic" element={<HelpArticlePage category="concepts" />} />
                      <Route path="constraints/:topic" element={<HelpArticlePage category="constraints" />} />
                      <Route path="education/:topic" element={<HelpArticlePage category="education" />} />
                      <Route path="troubleshooting/:topic" element={<HelpArticlePage category="troubleshooting" />} />
                      <Route path="report/:topic" element={<HelpArticlePage category="report" />} />
                    </Route>

                    {/* Application shell + full information architecture */}
                    <Route path="/app" element={<ApplicationShell />}>
                      <Route index element={<Navigate to="/app/workspace" replace />} />

                      {/* Workspace + projects */}
                      <Route path="workspace" element={<WorkspaceScreen />} />
                      <Route path="projects" element={<ProjectsScreen />} />

                      {/* Engineering — the Command Center is the single destination.
                          The workbench remains a direct deep-link to the live OCCT view. */}
                      <Route path="engineering" element={<EngineeringCommandCenter />} />
                      <Route path="engineering/workbench" element={<StepViewer autoLoadSample />} />
                      <Route path="engineering/evaluation" element={<ConstraintEvaluationScreen />} />
                      <Route path="engineering/decisions" element={<DecisionWorkspaceScreen />} />
                      <Route path="engineering/modelling" element={<ModellingScreen />} />
                      <Route path="engineering/sketch" element={<SketchScreen />} />
                      <Route path="engineering/release" element={<ReleaseCertificateScreen />} />
                      <Route
                        path="education/lecturer/submission-review"
                        element={<SubmissionReviewScreen />}
                      />
                      <Route path="engineering/cad" element={<Navigate to="/app/engineering" replace />} />
                      <Route path="engineering/geometry" element={<Navigate to="/app/engineering" replace />} />
                      <Route path="engineering/validation" element={<Navigate to="/app/engineering" replace />} />
                      <Route path="engineering/analysis" element={<FeaScreen />} />
                      <Route path="engineering/manufacturing" element={<CamScreen />} />
                      <Route path="engineering/production" element={<ManufacturingScreen />} />
                      <Route path="engineering/package" element={<EngineeringPackageScreen />} />
                      <Route path="engineering/materials" element={<MaterialsScreen />} />
                      <Route path="engineering/machines" element={<MachinesScreen />} />
                      <Route path="engineering/standards" element={<StandardsScreen />} />
                      <Route path="engineering/assembly" element={<AssemblyScreen />} />
                      <Route path="engineering/viewport" element={<ViewportScreen />} />

                      {/* AI — the AI Engineer slice (owned by the dedicated AI
                          subagent) renders for every AI route. */}
                      <Route path="ai" element={<AiEngineerRoute />} />
                      <Route path="ai/assistant" element={<Navigate to="/app/ai" replace />} />
                      <Route path="ai/agents" element={<Navigate to="/app/ai" replace />} />
                      <Route path="ai/models" element={<Navigate to="/app/ai" replace />} />

                      {/* Education — the first-class learning experience is the
                          `/app/education` landing; the remaining registered screens
                          (student, lecturer, courses, labs, engineering education)
                          are generated from the canonical registry. */}
                      <Route path="education" element={<LearningExperience />} />
                      <Route path="education/lesson/:lessonId" element={<StudioLessonRoute />} />
                      <Route path="education/modules" element={<ModuleLibrary />} />
                      <Route path="education/modules/:moduleId" element={<ModulePlayer />} />
                      <Route path="education/engineering" element={<EducationScreen />} />
                      <Route path="education/student" element={<EducationScreen />} />
                      <Route path="education/lecturer" element={<EducationScreen />} />

                      {/* ZylForge Learn — the interactive engineering education platform */}
                      <Route path="learn" element={<LearnHome />} />
                      <Route path="learn/path/:pathSlug" element={<LearnPathView />} />
                      <Route path="learn/lesson/:lessonId" element={<LearnLessonView />} />

                      {educationRoutes
                        .filter((s) => s.route !== "/app/education")
                        .map((s) => {
                          const childPath = s.route.replace(/^\/app\//, "");
                          return <Route key={s.id} path={childPath} element={<EducationScreen />} />;
                        })}

                      {/* Institution — generated from the canonical screen registry
                          (`/app/institution` is INS-001). */}
                      <Route path="institution" element={<InstitutionScreen />} />
                      {institutionRoutes.map((s) => {
                        const childPath = s.route.replace(/^\/app\//, "");
                        return <Route key={s.id} path={childPath} element={<InstitutionScreen />} />;
                      })}

                      {/* Collaboration */}
                      <Route path="collaboration" element={<CollaborationScreen />} />
                      <Route path="collaboration/teams" element={<CollaborationScreen />} />

                      {/* XR */}
                      <Route path="xr" element={<XrScreen />} />

                      {/* Integrations */}
                      <Route path="integrations" element={<IntegrationsScreen />} />
                      <Route path="integrations/mcp" element={<IntegrationsScreen />} />

                      {/* Administration */}
                      <Route path="admin" element={<AdministrationScreen />} />
                      <Route path="settings" element={<SettingsScreen />} />
                    </Route>

                    {/* Fallback */}
                    <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </InstitutionalContextProvider>
                </GuestDataProvider>
              </RoleProvider>
            </CapabilityProvider>
          </ExperienceProvider>
          </SketchProvider>
        </WorkspaceProvider>
        </IntentProvider>
        </AuthenticationProvider>
      </ThemeProvider>
    </Router>
    </SplashGate>
  );
}

export default App;

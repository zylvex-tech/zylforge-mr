package com.zylvex.zylforgetutorial.ui.navigation

import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.automirrored.filled.Help
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.Architecture
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Psychology
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.ViewInAr
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.zylvex.zylforgetutorial.data.PreferencesViewModel
import com.zylvex.zylforgetutorial.data.ProgressViewModel
import com.zylvex.zylforgetutorial.data.SubscriptionViewModel
import com.zylvex.zylforgetutorial.data.education.ContentRepository
import com.zylvex.zylforgetutorial.domain.education.GamificationEngine
import com.zylvex.zylforgetutorial.ui.screens.HelpScreen
import com.zylvex.zylforgetutorial.ui.screens.InstitutionScreen
import com.zylvex.zylforgetutorial.ui.screens.MaterialsScreen
import com.zylvex.zylforgetutorial.ui.screens.ModellingDemoScreen
import com.zylvex.zylforgetutorial.ui.screens.EngineeringToolsScreen
import com.zylvex.zylforgetutorial.ui.screens.ChallengeScreen
import com.zylvex.zylforgetutorial.ui.screens.SettingsScreen
import com.zylvex.zylforgetutorial.ui.screens.TutorialStepsScreen
import com.zylvex.zylforgetutorial.ui.screens.WelcomeScreen
import com.zylvex.zylforgetutorial.ui.screens.ai.AiTutorScreen
import com.zylvex.zylforgetutorial.ui.screens.auth.AuthScreen
import com.zylvex.zylforgetutorial.ui.screens.education.AchievementsScreen
import com.zylvex.zylforgetutorial.ui.screens.education.HelpGuideScreen
import com.zylvex.zylforgetutorial.ui.screens.education.LearningPathScreen
import com.zylvex.zylforgetutorial.ui.screens.education.LessonViewerScreen
import com.zylvex.zylforgetutorial.ui.screens.education.MyProgressScreen
import com.zylvex.zylforgetutorial.ui.screens.subscription.SubscriptionScreen
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc900
import org.koin.compose.koinInject

enum class Screen(val route: String, val label: String, val icon: ImageVector) {
    Welcome("welcome", "Home", Icons.Filled.Home),
    Tutorial("tutorial", "Features", Icons.Filled.School),
    Modelling("modelling", "Modelling", Icons.Filled.ViewInAr),
    Materials("materials", "Materials", Icons.Filled.Architecture),
    Tools("tools", "Tools", Icons.Filled.Calculate),
    Challenges("challenges", "Challenges", Icons.Filled.Psychology),
    Settings("settings", "Settings", Icons.Filled.Settings),
    Institution("institution", "Governance", Icons.Filled.Security),
    Help("help/{path}", "Help", Icons.AutoMirrored.Filled.Help),
    HelpGuide("helpguide", "Help Guide", Icons.AutoMirrored.Filled.MenuBook),
    LearningPath("learn", "Learn", Icons.Filled.School),
    LessonViewer("lesson/{lessonId}", "Lesson", Icons.Filled.School),
    MyProgress("progress", "Progress", Icons.Filled.BarChart),
    Achievements("achievements", "Achievements", Icons.Filled.EmojiEvents),
    AiTutor("aitutor", "AI Tutor", Icons.AutoMirrored.Filled.Chat),
    Auth("auth", "Sign In", Icons.Filled.Person),
    Subscription("subscription", "Subscribe", Icons.Filled.Star),
    ;

    companion object {
        fun fromRoute(route: String?): Screen? = entries.firstOrNull {
            route == it.route || route?.startsWith(it.route.substringBefore("/")) == true
        }
    }
}

private val bottomBarScreens = setOf(
    Screen.LearningPath.route,
    Screen.Modelling.route,
    Screen.Tools.route,
    Screen.Challenges.route,
    Screen.Settings.route,
)

@Composable
fun ZylForgeNavGraph(
    navController: NavHostController = rememberNavController(),
    prefsViewModel: PreferencesViewModel? = null,
    progressViewModel: ProgressViewModel? = null,
    subscriptionViewModel: SubscriptionViewModel? = null,
) {
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route

    val showBottomBar = currentRoute in bottomBarScreens

    // Inject gamification engine
    val gamificationEngine: GamificationEngine = koinInject()

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(
                    containerColor = MaterialTheme.colorScheme.surfaceVariant,
                    contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                ) {
                    listOf(Screen.LearningPath, Screen.Modelling, Screen.Tools, Screen.Challenges, Screen.Settings).forEach { screen ->
                        NavigationBarItem(
                            selected = currentRoute == screen.route,
                            onClick = {
                                navController.navigate(screen.route) {
                                    popUpTo(Screen.Tutorial.route) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = { Icon(screen.icon, contentDescription = screen.label) },
                            label = { Text(screen.label) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = MaterialTheme.colorScheme.primary,
                                selectedTextColor = MaterialTheme.colorScheme.primary,
                                unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                indicatorColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.12f),
                            ),
                        )
                    }
                }
            }
        },
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = Screen.Welcome.route,
            modifier = Modifier.padding(innerPadding),
            enterTransition = {
                fadeIn(tween(300)) + slideIntoContainer(AnimatedContentTransitionScope.SlideDirection.Start, tween(300))
            },
            exitTransition = {
                fadeOut(tween(200)) + slideOutOfContainer(AnimatedContentTransitionScope.SlideDirection.Start, tween(200))
            },
            popEnterTransition = {
                fadeIn(tween(300)) + slideIntoContainer(AnimatedContentTransitionScope.SlideDirection.End, tween(300))
            },
            popExitTransition = {
                fadeOut(tween(200)) + slideOutOfContainer(AnimatedContentTransitionScope.SlideDirection.End, tween(200))
            },
        ) {
            composable(Screen.Welcome.route) {
                WelcomeScreen(
                    onStartTutorial = {
                        navController.navigate(Screen.Tutorial.route) {
                            popUpTo(Screen.Welcome.route) { inclusive = true }
                        }
                    },
                    onSkipToApp = {
                        navController.navigate(Screen.LearningPath.route) {
                            popUpTo(Screen.Welcome.route) { inclusive = true }
                        }
                    },
                )
            }
            composable(Screen.Tutorial.route) {
                TutorialStepsScreen(
                    onNavigateToDemo = { navController.navigate(Screen.Modelling.route) },
                    prefsViewModel = prefsViewModel,
                    onNavigateToHelp = { doc -> navController.navigate("help/$doc") },
                )
            }
            composable(Screen.Modelling.route) {
                ModellingDemoScreen()
            }
            composable(Screen.Materials.route) {
                MaterialsScreen(onBack = { navController.popBackStack() })
            }
            composable(Screen.Tools.route) {
                EngineeringToolsScreen(onBack = { navController.popBackStack() })
            }
            composable(Screen.Challenges.route) {
                ChallengeScreen(onBack = { navController.popBackStack() })
            }
            composable(Screen.Settings.route) {
                SettingsScreen(
                    prefsViewModel = prefsViewModel,
                    onNavigateToInstitution = { navController.navigate(Screen.Institution.route) },
                    onResetOnboarding = {
                        prefsViewModel?.resetOnboarding()
                        navController.navigate(Screen.Welcome.route) {
                            popUpTo(Screen.Welcome.route) { inclusive = true }
                        }
                    },
                    onNavigateToLearn = { navController.navigate(Screen.LearningPath.route) },
                    onNavigateToHelpGuide = { navController.navigate(Screen.HelpGuide.route) },
                    onNavigateToAuth = { navController.navigate(Screen.Auth.route) },
                    onNavigateToMaterials = { navController.navigate(Screen.Materials.route) },
                    onNavigateToSubscription = { navController.navigate(Screen.Subscription.route) },
                    onNavigateToProgress = { navController.navigate(Screen.MyProgress.route) },
                    onNavigateToModelling = { navController.navigate(Screen.Modelling.route) },
                    onNavigateToTools = { navController.navigate(Screen.Tools.route) },
                    onNavigateToAchievements = { navController.navigate(Screen.Achievements.route) },
                )
            }
            composable(Screen.LearningPath.route) {
                val context = LocalContext.current
                val contentRepo = ContentRepository(context)
                val pkg = contentRepo.load()
                if (pkg != null) {
                    LearningPathScreen(
                        path = pkg.path,
                        courses = pkg.courses,
                        modules = pkg.modules,
                        lessons = pkg.lessons,
                        onBack = { navController.popBackStack() },
                        onNavigateToLesson = { lessonId ->
                            navController.navigate("lesson/$lessonId")
                        },
                        onNavigateToProgress = {
                            navController.navigate(Screen.MyProgress.route)
                        },
                    )
                } else {
                    // Fallback if content fails to load
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text("Failed to load learning content", color = ZfZinc400)
                    }
                }
            }
            composable(
                route = Screen.LessonViewer.route,
                arguments = listOf(
                    androidx.navigation.navArgument("lessonId") {
                        type = androidx.navigation.NavType.StringType
                    },
                ),
            ) { backStackEntry ->
                val lessonId = backStackEntry.arguments?.getString("lessonId") ?: return@composable
                val context = LocalContext.current
                val contentRepo = ContentRepository(context)
                val pkg = contentRepo.load()
                val lesson = pkg?.lessons?.find { it.id == lessonId }
                if (lesson != null) {
                    // Find the module and course IDs for progress tracking
                    val module = pkg.modules.find { it.id == lesson.moduleId }
                    val course = module?.let { m -> pkg.courses.find { it.id == m.courseId } }
                    val pathId = course?.pathId ?: pkg.path.id
                    val courseId = course?.id ?: ""
                    val moduleId = module?.id ?: ""

                    LessonViewerScreen(
                        lesson = lesson,
                        onBack = { navController.popBackStack() },
                        onNavigateToDemo = { opName ->
                            navController.navigate(Screen.Modelling.route)
                        },
                        onComplete = { navController.popBackStack() },
                        onSectionProgress = { sectionIndex, completedSections ->
                            progressViewModel?.updateLessonProgress(
                                pathId = pathId,
                                courseId = courseId,
                                moduleId = moduleId,
                                lessonId = lesson.id,
                                sectionIndex = sectionIndex,
                                sectionsCompleted = completedSections,
                                totalSections = lesson.sections.size,
                            )
                        },
                        gamificationEngine = gamificationEngine,
                    )
                } else {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text("Lesson not found: $lessonId", color = ZfZinc400)
                    }
                }
            }
            composable(Screen.MyProgress.route) {
                val context = LocalContext.current
                val contentRepo = ContentRepository(context)
                val pkg = contentRepo.load()
                val progressMap by (progressViewModel?.pathProgressMap?.collectAsState(emptyMap()) ?: remember { mutableStateOf(emptyMap()) })
                if (pkg != null) {
                    MyProgressScreen(
                        path = pkg.path,
                        courses = pkg.courses,
                        modules = pkg.modules,
                        lessons = pkg.lessons,
                        pathProgress = progressMap[pkg.path.id],
                        onBack = { navController.popBackStack() },
                        onNavigateToLesson = { lessonId ->
                            navController.navigate("lesson/$lessonId")
                        },
                    )
                } else {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text("Failed to load content", color = ZfZinc400)
                    }
                }
            }
            composable(Screen.Achievements.route) {
                val playerState by gamificationEngine.playerState.collectAsState()
                val unlockedBadges by gamificationEngine.unlockedBadges.collectAsState()
                val courseProgress by gamificationEngine.courseProgress.collectAsState()
                val accuracy = gamificationEngine.getAccuracy()

                AchievementsScreen(
                    playerState = playerState,
                    unlockedBadges = unlockedBadges,
                    courseProgress = courseProgress,
                    accuracy = accuracy,
                    onBack = { navController.popBackStack() },
                )
            }
            composable(Screen.Institution.route) {
                InstitutionScreen(
                    prefsViewModel = prefsViewModel,
                    onNavigateBack = { navController.popBackStack() },
                )
            }
            composable(Screen.HelpGuide.route) {
                HelpGuideScreen(
                    onNavigateBack = { navController.popBackStack() },
                    onNavigateToDoc = { doc -> navController.navigate("help/$doc") },
                )
            }
            composable(Screen.AiTutor.route) {
                AiTutorScreen(
                    onNavigateBack = { navController.popBackStack() },
                    onNavigateToModelling = { navController.navigate(Screen.Modelling.route) },
                    onNavigateToLesson = { lessonId -> navController.navigate("lesson/$lessonId") },
                )
            }
            composable(Screen.Auth.route) {
                AuthScreen(
                    onNavigateBack = { navController.popBackStack() },
                    onAuthSuccess = { navController.popBackStack() },
                )
            }
            composable(Screen.Subscription.route) {
                val currentTier = subscriptionViewModel?.currentTier?.value
                    ?: SubscriptionViewModel.Tier.FREE
                SubscriptionScreen(
                    currentTier = currentTier,
                    onUpgrade = { tier ->
                        subscriptionViewModel?.upgradeTo(tier)
                        navController.popBackStack()
                    },
                    onNavigateBack = { navController.popBackStack() },
                    onRestorePurchases = { /* In production: restore from Google Play */ },
                )
            }
            composable(Screen.Materials.route) {
                MaterialsScreen(onBack = { navController.popBackStack() })
            }
            composable(
                route = Screen.Help.route,
                arguments = listOf(
                    androidx.navigation.navArgument("path") {
                        type = androidx.navigation.NavType.StringType
                        defaultValue = "concepts/geometry-basics"
                    },
                ),
            ) { backStackEntry ->
                val docPath = backStackEntry.arguments?.getString("path") ?: "concepts/geometry-basics"
                HelpScreen(docPath = docPath, onNavigateBack = { navController.popBackStack() })
            }
        }
    }
}

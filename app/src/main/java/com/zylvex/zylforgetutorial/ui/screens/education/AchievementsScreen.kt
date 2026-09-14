package com.zylvex.zylforgetutorial.ui.screens.education

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.domain.education.*
import com.zylvex.zylforgetutorial.ui.theme.*

/**
 * Achievements screen showing player stats, badges, streaks, and progress.
 *
 * Enhanced with:
 *   - Tiered messaging based on content level
 *   - Animated streak fire effect
 *   - Critical thinking stats
 *   - Badge tier organization
 *   - Encouraging messages
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AchievementsScreen(
    playerState: PlayerState,
    unlockedBadges: List<UnlockedBadge>,
    courseProgress: Map<String, GamificationCourseProgress>,
    accuracy: Float,
    onBack: () -> Unit,
) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Achievements") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = ZfZinc900,
                    titleContentColor = ZfZinc100,
                ),
            )
        },
        containerColor = ZfZinc950,
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
        ) {
            // ── XP & Level Card ─────────────────────────────────────
            XPCard(playerState)

            Spacer(Modifier.height(16.dp))

            // ── Streak Card with animation ──────────────────────────
            StreakCard(playerState)

            Spacer(Modifier.height(16.dp))

            // ── Stats Grid ──────────────────────────────────────────
            StatsGrid(playerState, accuracy)

            Spacer(Modifier.height(16.dp))

            // ── Critical Thinking Stats ─────────────────────────────
            CriticalThinkingStats(playerState, accuracy)

            Spacer(Modifier.height(16.dp))

            // ── Badge Gallery (tiered) ──────────────────────────────
            BadgeGallery(unlockedBadges)

            Spacer(Modifier.height(16.dp))

            // ── Course Progress ─────────────────────────────────────
            if (courseProgress.isNotEmpty()) {
                CourseProgressSection(courseProgress)
            }

            Spacer(Modifier.height(16.dp))

            // ── Encouragement ───────────────────────────────────────
            EncouragementCard(playerState)
        }
    }
}

@Composable
private fun XPCard(playerState: PlayerState) {
    val xpForNext = remember(playerState.totalXP) {
        GamificationEngine.LEVEL_THRESHOLDS
            .firstOrNull { it.first > playerState.totalXP }
            ?.first ?: playerState.totalXP
    }
    val progress = remember(playerState.totalXP) {
        val currentThreshold = GamificationEngine.LEVEL_THRESHOLDS.last { playerState.totalXP >= it.first }.first
        val nextThreshold = GamificationEngine.LEVEL_THRESHOLDS.firstOrNull { it.first > playerState.totalXP }?.first ?: playerState.totalXP
        if (nextThreshold > currentThreshold) {
            (playerState.totalXP - currentThreshold).toFloat() / (nextThreshold - currentThreshold).toFloat()
        } else 1f
    }

    val animatedProgress by animateFloatAsState(
        targetValue = progress,
        animationSpec = tween(1000),
        label = "xpProgress",
    )

    Card(
        colors = CardDefaults.cardColors(containerColor = ZfZinc800),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(20.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(56.dp)
                        .clip(CircleShape)
                        .background(ZfTeal.copy(alpha = 0.15f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = "${playerState.level}",
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.Bold,
                        color = ZfTeal,
                    )
                }
                Spacer(Modifier.width(16.dp))
                Column {
                    Text(
                        text = playerState.levelName,
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = ZfZinc100,
                    )
                    Text(
                        text = "${playerState.totalXP} XP",
                        style = MaterialTheme.typography.bodyLarge,
                        color = ZfTeal,
                    )
                }
            }

            Spacer(Modifier.height(16.dp))

            // XP Progress bar
            Column {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        text = "${playerState.totalXP} XP",
                        style = MaterialTheme.typography.bodySmall,
                        color = ZfZinc400,
                    )
                    Text(
                        text = "$xpForNext XP",
                        style = MaterialTheme.typography.bodySmall,
                        color = ZfZinc400,
                    )
                }
                Spacer(Modifier.height(4.dp))
                LinearProgressIndicator(
                    progress = { animatedProgress },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(8.dp)
                        .clip(RoundedCornerShape(4.dp)),
                    color = ZfTeal,
                    trackColor = ZfZinc700,
                )
            }
        }
    }
}

@Composable
private fun StreakCard(playerState: PlayerState) {
    val infiniteTransition = rememberInfiniteTransition(label = "streakFire")
    val fireScale by infiniteTransition.animateFloat(
        initialValue = 1.0f,
        targetValue = 1.2f,
        animationSpec = infiniteRepeatable(
            animation = tween(1000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "fireScale",
    )

    val fireAlpha by infiniteTransition.animateFloat(
        initialValue = 0.7f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(
            animation = tween(800, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "fireAlpha",
    )

    Card(
        colors = CardDefaults.cardColors(containerColor = ZfZinc800),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(20.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier.size(48.dp),
            ) {
                // Fire glow effect
                if (playerState.currentStreak > 0) {
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .alpha(fireAlpha * 0.3f)
                            .background(
                                Brush.radialGradient(
                                    colors = listOf(
                                        MaterialTheme.colorScheme.error.copy(alpha = 0.5f),
                                        MaterialTheme.colorScheme.error.copy(alpha = 0f),
                                    )
                                ),
                                shape = CircleShape,
                            )
                    )
                }
                Icon(
                    imageVector = Icons.Filled.LocalFireDepartment,
                    contentDescription = null,
                    tint = if (playerState.currentStreak > 0) MaterialTheme.colorScheme.error else ZfZinc600,
                    modifier = Modifier
                        .size(40.dp)
                        .graphicsLayer {
                            scaleX = if (playerState.currentStreak > 0) fireScale else 1f
                            scaleY = if (playerState.currentStreak > 0) fireScale else 1f
                        },
                )
            }
            Spacer(Modifier.width(16.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Current Streak",
                    style = MaterialTheme.typography.bodyMedium,
                    color = ZfZinc400,
                )
                Text(
                    text = "${playerState.currentStreak} days",
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold,
                    color = if (playerState.currentStreak > 0) MaterialTheme.colorScheme.error else ZfZinc500,
                )
                if (playerState.currentStreak > 0) {
                    Text(
                        text = getStreakEncouragement(playerState.currentStreak),
                        style = MaterialTheme.typography.bodySmall,
                        color = ZfZinc400,
                    )
                }
            }
            Column(horizontalAlignment = Alignment.End) {
                Text(
                    text = "Best",
                    style = MaterialTheme.typography.bodySmall,
                    color = ZfZinc400,
                )
                Text(
                    text = "${playerState.longestStreak} days",
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = ZfZinc300,
                )
            }
        }
    }
}

private fun getStreakEncouragement(streak: Int): String {
    return when {
        streak >= 30 -> "Incredible dedication! 🔥🔥🔥"
        streak >= 14 -> "Two weeks strong! 🔥🔥"
        streak >= 7 -> "One week streak! 🔥"
        streak >= 3 -> "Building consistency! ✨"
        else -> "Keep it going! 💫"
    }
}

@Composable
private fun StatsGrid(playerState: PlayerState, accuracy: Float) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        StatCard(
            label = "Lessons",
            value = "${playerState.lessonsCompleted.size}",
            icon = Icons.Filled.MenuBook,
            modifier = Modifier.weight(1f),
        )
        StatCard(
            label = "Questions",
            value = "${playerState.questionsAnswered}",
            icon = Icons.Filled.Quiz,
            modifier = Modifier.weight(1f),
        )
        StatCard(
            label = "Accuracy",
            value = "${(accuracy * 100).toInt()}%",
            icon = Icons.Filled.GpsFixed,
            modifier = Modifier.weight(1f),
        )
    }
}

@Composable
private fun CriticalThinkingStats(playerState: PlayerState, accuracy: Float) {
    Card(
        colors = CardDefaults.cardColors(containerColor = ZfZinc800),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(
                text = "Critical Thinking",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = ZfZinc100,
            )
            Spacer(Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column {
                    Text(
                        text = "Perfect Scores",
                        style = MaterialTheme.typography.bodySmall,
                        color = ZfZinc400,
                    )
                    Text(
                        text = "${playerState.perfectLessons.size}",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = ZfTeal,
                    )
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = "Exercises",
                        style = MaterialTheme.typography.bodySmall,
                        color = ZfZinc400,
                    )
                    Text(
                        text = "${playerState.exercisesCompleted.size}",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = ZfTeal,
                    )
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        text = "High Accuracy",
                        style = MaterialTheme.typography.bodySmall,
                        color = ZfZinc400,
                    )
                    Text(
                        text = "${playerState.highAccuracyQuizzes}",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = ZfTeal,
                    )
                }
            }
        }
    }
}

@Composable
private fun StatCard(
    label: String,
    value: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    modifier: Modifier = Modifier,
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = ZfZinc800),
        modifier = modifier,
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Icon(icon, contentDescription = null, tint = ZfTeal, modifier = Modifier.size(24.dp))
            Spacer(Modifier.height(4.dp))
            Text(
                text = value,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = ZfZinc100,
            )
            Text(
                text = label,
                style = MaterialTheme.typography.bodySmall,
                color = ZfZinc500,
            )
        }
    }
}

@Composable
private fun BadgeGallery(unlockedBadges: List<UnlockedBadge>) {
    Text(
        text = "Badges",
        style = MaterialTheme.typography.titleMedium,
        fontWeight = FontWeight.Bold,
        color = ZfZinc100,
        modifier = Modifier.padding(bottom = 12.dp),
    )

    val unlockedIds = unlockedBadges.map { it.badgeId }.toSet()

    // Group badges by tier
    val beginnerBadges = GamificationEngine.ALL_BADGES.filter { it.tier == ContentLevel.BEGINNER }
    val intermediateBadges = GamificationEngine.ALL_BADGES.filter { it.tier == ContentLevel.INTERMEDIATE }
    val advancedBadges = GamificationEngine.ALL_BADGES.filter { it.tier == ContentLevel.ADVANCED }

    Card(
        colors = CardDefaults.cardColors(containerColor = ZfZinc800),
        modifier = Modifier
            .fillMaxWidth()
            .animateContentSize(),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Beginner badges
            BadgeTierSection("Beginner", beginnerBadges, unlockedIds)

            Spacer(Modifier.height(12.dp))

            // Intermediate badges
            BadgeTierSection("Intermediate", intermediateBadges, unlockedIds)

            Spacer(Modifier.height(12.dp))

            // Advanced badges
            BadgeTierSection("Advanced", advancedBadges, unlockedIds)
        }
    }
}

@Composable
private fun BadgeTierSection(
    tierName: String,
    badges: List<Badge>,
    unlockedIds: Set<String>,
) {
    Text(
        text = tierName,
        style = MaterialTheme.typography.titleSmall,
        fontWeight = FontWeight.SemiBold,
        color = ZfTeal,
        modifier = Modifier.padding(bottom = 8.dp),
    )

    badges.forEach { badge ->
        val isUnlocked = badge.id in unlockedIds
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = badge.icon,
                style = MaterialTheme.typography.titleLarge,
                modifier = Modifier.width(40.dp),
            )
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = badge.name,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = if (isUnlocked) ZfZinc100 else ZfZinc500,
                )
                Text(
                    text = badge.description,
                    style = MaterialTheme.typography.bodySmall,
                    color = if (isUnlocked) ZfZinc400 else ZfZinc600,
                )
            }
            if (isUnlocked) {
                Icon(
                    imageVector = Icons.Filled.CheckCircle,
                    contentDescription = "Unlocked",
                    tint = ZfTeal,
                    modifier = Modifier.size(20.dp),
                )
            } else {
                Icon(
                    imageVector = Icons.Filled.Lock,
                    contentDescription = "Locked",
                    tint = ZfZinc600,
                    modifier = Modifier.size(20.dp),
                )
            }
        }
        if (badge != badges.last()) {
            HorizontalDivider(color = ZfZinc700, thickness = 0.5.dp)
        }
    }
}

@Composable
private fun CourseProgressSection(courseProgress: Map<String, GamificationCourseProgress>) {
    Text(
        text = "Course Progress",
        style = MaterialTheme.typography.titleMedium,
        fontWeight = FontWeight.Bold,
        color = ZfZinc100,
        modifier = Modifier.padding(bottom = 12.dp),
    )

    Card(
        colors = CardDefaults.cardColors(containerColor = ZfZinc800),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            courseProgress.forEach { (courseId, progress) ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = courseId.replace("-", " ").replaceFirstChar { it.uppercase() },
                        style = MaterialTheme.typography.bodyMedium,
                        color = ZfZinc200,
                        modifier = Modifier.weight(1f),
                    )
                    if (progress.isCompleted) {
                        Icon(
                            imageVector = Icons.Filled.CheckCircle,
                            contentDescription = "Completed",
                            tint = ZfTeal,
                            modifier = Modifier.size(18.dp),
                        )
                    } else {
                        Text(
                            text = "${progress.lessonsCompleted.size} lessons",
                            style = MaterialTheme.typography.bodySmall,
                            color = ZfZinc400,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun EncouragementCard(playerState: PlayerState) {
    val message = when {
        playerState.totalXP >= 5000 -> "You've achieved ZylForge Legend status! 👑"
        playerState.totalXP >= 2500 -> "Grand Master! Your dedication is inspiring! 🌟"
        playerState.totalXP >= 1000 -> "Fellow engineer! You're mastering the craft! ⚙️"
        playerState.totalXP >= 500 -> "Principal Engineer! Keep pushing boundaries! 🚀"
        playerState.totalXP >= 200 -> "Senior Engineer! Your skills are growing! 💪"
        playerState.totalXP >= 100 -> "Engineer! You're building expertise! 🏗️"
        playerState.totalXP >= 50 -> "Apprentice → Engineer soon! Keep learning! 📚"
        else -> "Welcome to ZylForge! Start your engineering journey! 🌱"
    }

    Card(
        colors = CardDefaults.cardColors(containerColor = ZfZinc800),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                text = message,
                style = MaterialTheme.typography.bodyLarge,
                color = ZfZinc200,
            )
        }
    }
}

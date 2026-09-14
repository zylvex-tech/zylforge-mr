package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.material.icons.automirrored.filled.Help
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Engineering
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.ViewInAr
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zylvex.zylforgetutorial.data.PreferencesRepository
import com.zylvex.zylforgetutorial.data.PreferencesViewModel
import com.zylvex.zylforgetutorial.security.EgressGuard
import com.zylvex.zylforgetutorial.ui.theme.ForestPalette
import com.zylvex.zylforgetutorial.ui.theme.MidnightPalette
import com.zylvex.zylforgetutorial.ui.theme.OceanPalette
import com.zylvex.zylforgetutorial.ui.theme.RosePalette
import com.zylvex.zylforgetutorial.ui.theme.SunsetPalette
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc700
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc800
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950
import com.zylvex.zylforgetutorial.BuildConfig
import kotlinx.coroutines.launch

/**
 * Modern settings screen with glassmorphic cards, section icons,
 * and clean visual hierarchy.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(
    prefsViewModel: PreferencesViewModel?,
    onNavigateToInstitution: () -> Unit,
    onResetOnboarding: () -> Unit,
    onNavigateToLearn: () -> Unit = {},
    onNavigateToHelpGuide: () -> Unit = {},
    onNavigateToAuth: () -> Unit = {},
    onNavigateToMaterials: () -> Unit = {},
    onNavigateToSubscription: () -> Unit = {},
    onNavigateToProgress: () -> Unit = {},
    onNavigateToTools: () -> Unit = {},
    onNavigateToAchievements: () -> Unit = {},
    onNavigateToModelling: () -> Unit = {},
) {
    val themeMode: PreferencesRepository.ThemeMode =
        prefsViewModel?.themeMode?.value ?: PreferencesRepository.ThemeMode.System
    val themePalette: PreferencesRepository.ThemePalette =
        prefsViewModel?.themePalette?.value ?: PreferencesRepository.ThemePalette.Default
    val egressEnabled: Boolean = prefsViewModel?.egressEnabled?.value ?: false
    var lastSignature by remember { mutableStateOf<String?>(null) }
    var installSalt by remember { mutableStateOf("loading...") }
    val coroutineScope = rememberCoroutineScope()

    LaunchedEffect(Unit) {
        installSalt = prefsViewModel?.getOrCreateInstallSalt() ?: "no-vm"
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ZfZinc950),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 16.dp)
                .verticalScroll(rememberScrollState()),
        ) {
            Spacer(Modifier.height(16.dp))

            // Header
            Text(
                text = "Settings",
                style = MaterialTheme.typography.headlineMedium.copy(fontWeight = FontWeight.Bold),
                color = ZfZinc200,
            )
            Text(
                text = "Customise your ZylForge experience",
                style = MaterialTheme.typography.bodyMedium,
                color = ZfZinc700,
            )

            Spacer(Modifier.height(24.dp))

            // ── Quick Actions ─────────────────────────────────────
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                QuickActionCard(
                    icon = Icons.Filled.Person,
                    label = "Account",
                    onClick = onNavigateToAuth,
                    modifier = Modifier.weight(1f),
                )
                QuickActionCard(
                    icon = Icons.Filled.BarChart,
                    label = "Progress",
                    onClick = onNavigateToProgress,
                    modifier = Modifier.weight(1f),
                )
                QuickActionCard(
                    icon = Icons.Filled.EmojiEvents,
                    label = "Achievements",
                    onClick = onNavigateToAchievements,
                    modifier = Modifier.weight(1f),
                )
            }
            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                QuickActionCard(
                    icon = Icons.Filled.Calculate,
                    label = "Tools",
                    onClick = onNavigateToTools,
                    modifier = Modifier.weight(1f),
                )
                QuickActionCard(
                    icon = Icons.Filled.ViewInAr,
                    label = "Modelling",
                    onClick = onNavigateToModelling,
                    modifier = Modifier.weight(1f),
                )
                QuickActionCard(
                    icon = Icons.Filled.Engineering,
                    label = "Materials",
                    onClick = onNavigateToMaterials,
                    modifier = Modifier.weight(1f),
                )
            }

            Spacer(Modifier.height(20.dp))

            // ── Appearance ────────────────────────────────────────
            SettingsSection(title = "Appearance", icon = Icons.Filled.AutoAwesome) {
                Text(
                    "Display Mode",
                    style = MaterialTheme.typography.labelMedium,
                    color = ZfZinc400,
                )
                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    ThemeOption("System", themeMode == PreferencesRepository.ThemeMode.System) {
                        prefsViewModel?.setThemeMode(PreferencesRepository.ThemeMode.System)
                    }
                    ThemeOption("Light", themeMode == PreferencesRepository.ThemeMode.Light) {
                        prefsViewModel?.setThemeMode(PreferencesRepository.ThemeMode.Light)
                    }
                    ThemeOption("Dark", themeMode == PreferencesRepository.ThemeMode.Dark) {
                        prefsViewModel?.setThemeMode(PreferencesRepository.ThemeMode.Dark)
                    }
                }

                Spacer(Modifier.height(16.dp))
                Text(
                    "Colour Theme",
                    style = MaterialTheme.typography.labelMedium,
                    color = ZfZinc400,
                )
                Spacer(Modifier.height(8.dp))

                data class PaletteOption(
                    val palette: PreferencesRepository.ThemePalette,
                    val label: String,
                    val colors: List<Color>,
                )
                val palettes = listOf(
                    PaletteOption(PreferencesRepository.ThemePalette.Default, "ZylForge", listOf(Color(0xFF09090B), Color(0xFF00D4C8))),
                    PaletteOption(PreferencesRepository.ThemePalette.Midnight, "Midnight", listOf(MidnightPalette.background, MidnightPalette.primary)),
                    PaletteOption(PreferencesRepository.ThemePalette.Ocean, "Ocean", listOf(OceanPalette.background, OceanPalette.primary)),
                    PaletteOption(PreferencesRepository.ThemePalette.Forest, "Forest", listOf(ForestPalette.background, ForestPalette.primary)),
                    PaletteOption(PreferencesRepository.ThemePalette.Sunset, "Sunset", listOf(SunsetPalette.background, SunsetPalette.primary)),
                    PaletteOption(PreferencesRepository.ThemePalette.Rose, "Rose", listOf(RosePalette.background, RosePalette.primary)),
                )

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    palettes.forEach { opt ->
                        PaletteChip(
                            label = opt.label,
                            colors = opt.colors,
                            selected = themePalette == opt.palette,
                            onClick = { prefsViewModel?.setThemePalette(opt.palette) },
                        )
                    }
                }
            }

            Spacer(Modifier.height(16.dp))

            // ── AI Configuration ────────────────────────────────────
            SettingsSection(title = "AI Configuration", icon = Icons.Filled.AutoAwesome) {
                Column {
                    Text(
                        "AI Provider",
                        style = MaterialTheme.typography.labelMedium,
                        color = ZfZinc400,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = if (BuildConfig.AI_API_KEY.isNotBlank()) {
                            "${BuildConfig.AI_PROVIDER.uppercase()} • ${BuildConfig.AI_MODEL}"
                        } else {
                            "Offline mode (keyword engine)"
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        color = ZfZinc200,
                    )
                    if (BuildConfig.AI_API_KEY.isBlank()) {
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "Set AI_API_KEY in local.properties to enable LLM tutor",
                            style = MaterialTheme.typography.bodySmall,
                            color = ZfZinc700,
                        )
                    }
                    if (BuildConfig.AI_API_KEY.isNotBlank()) {
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "Base URL: ${BuildConfig.AI_BASE_URL}",
                            style = MaterialTheme.typography.bodySmall,
                            color = ZfZinc700,
                        )
                    }
                }
            }

            Spacer(Modifier.height(16.dp))

            // ── Subscription ──────────────────────────────────────
            SettingsSection(title = "Subscription", icon = Icons.Filled.Star) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(onClick = onNavigateToSubscription)
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Upgrade to Pro", style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold), color = ZfZinc200)
                        Text("Unlock all features, unlimited AI tutor, and more", style = MaterialTheme.typography.bodySmall, color = ZfZinc700)
                    }
                    Icon(Icons.Filled.Star, null, tint = ZfTeal, modifier = Modifier.size(20.dp))
                }
            }

            Spacer(Modifier.height(16.dp))

            // ── Data Sovereignty ──────────────────────────────────
            SettingsSection(title = "Data Sovereignty", icon = if (egressEnabled) Icons.Filled.LockOpen else Icons.Filled.Lock) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (egressEnabled) "External egress ENABLED" else "Sovereign mode (no egress)",
                            style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                            color = ZfZinc200,
                        )
                        Text(
                            text = "When sovereign mode is on, the app blocks all outbound requests.",
                            style = MaterialTheme.typography.bodySmall,
                            color = ZfZinc700,
                        )
                    }
                    Switch(
                        checked = egressEnabled,
                        onCheckedChange = {
                            prefsViewModel?.setEgressEnabled(it)
                            coroutineScope.launch {
                                val salt = prefsViewModel?.getOrCreateInstallSalt() ?: "no-vm"
                                EgressGuard.configure(it, salt)
                            }
                        },
                        colors = SwitchDefaults.colors(
                            checkedTrackColor = ZfTeal,
                        ),
                    )
                }
                Spacer(Modifier.height(8.dp))
                TextButton(onClick = {
                    lastSignature = EgressGuard.sign("settings-demo-${System.currentTimeMillis()}")
                }) {
                    Text("Generate HMAC signature sample", color = ZfTeal)
                }
                lastSignature?.let {
                    Text(
                        text = "sig: ${it.take(32)}…",
                        style = MaterialTheme.typography.labelSmall,
                        color = ZfZinc700,
                    )
                }
            }

            Spacer(Modifier.height(16.dp))

            // ── Learning & Resources ─────────────────────────────
            SettingsSection(title = "Learning & Resources", icon = Icons.AutoMirrored.Filled.MenuBook) {
                SettingsNavigationItem(
                    icon = Icons.AutoMirrored.Filled.MenuBook,
                    title = "Help Guide",
                    subtitle = "Comprehensive guide to all features",
                    onClick = onNavigateToHelpGuide,
                )
                Spacer(Modifier.height(8.dp))
                SettingsNavigationItem(
                    icon = Icons.AutoMirrored.Filled.Help,
                    title = "Browse Learning Content",
                    subtitle = "Explore courses and lessons",
                    onClick = onNavigateToLearn,
                )
                Spacer(Modifier.height(8.dp))
                SettingsNavigationItem(
                    icon = Icons.Filled.Engineering,
                    title = "Materials Library",
                    subtitle = "Engineering material properties",
                    onClick = onNavigateToMaterials,
                )
            }

            Spacer(Modifier.height(16.dp))

            // ── Governance ────────────────────────────────────────
            SettingsSection(title = "Governance", icon = Icons.Filled.Security) {
                SettingsNavigationItem(
                    icon = Icons.Filled.Security,
                    title = "Institution Dashboard",
                    subtitle = "RBAC, audit trails, and governance policies",
                    onClick = onNavigateToInstitution,
                )
            }

            Spacer(Modifier.height(16.dp))

            // ── Learning Preferences ─────────────────────────────
            SettingsSection(title = "Learning Preferences", icon = Icons.Filled.AutoAwesome) {
                var soundEnabled by remember { mutableStateOf(true) }
                var hapticEnabled by remember { mutableStateOf(true) }
                var streakReminder by remember { mutableStateOf(true) }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Sound Effects", style = MaterialTheme.typography.bodyMedium, color = ZfZinc200)
                        Text("Play sounds on XP gain and level up", style = MaterialTheme.typography.bodySmall, color = ZfZinc700)
                    }
                    Switch(checked = soundEnabled, onCheckedChange = { soundEnabled = it },
                        colors = SwitchDefaults.colors(checkedTrackColor = ZfTeal))
                }
                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Haptic Feedback", style = MaterialTheme.typography.bodyMedium, color = ZfZinc200)
                        Text("Vibrate on interactions", style = MaterialTheme.typography.bodySmall, color = ZfZinc700)
                    }
                    Switch(checked = hapticEnabled, onCheckedChange = { hapticEnabled = it },
                        colors = SwitchDefaults.colors(checkedTrackColor = ZfTeal))
                }
                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Streak Reminders", style = MaterialTheme.typography.bodyMedium, color = ZfZinc200)
                        Text("Get reminded to maintain your streak", style = MaterialTheme.typography.bodySmall, color = ZfZinc700)
                    }
                    Switch(checked = streakReminder, onCheckedChange = { streakReminder = it },
                        colors = SwitchDefaults.colors(checkedTrackColor = ZfTeal))
                }
            }

            Spacer(Modifier.height(16.dp))

            // ── Tutorial ─────────────────────────────────────────
            SettingsSection(title = "Tutorial", icon = Icons.Filled.Refresh) {
                TextButton(onClick = onResetOnboarding) {
                    Icon(Icons.Filled.Refresh, null, tint = ZfZinc400, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Restart tutorial from the beginning", color = ZfZinc400)
                }
            }

            Spacer(Modifier.height(24.dp))

            // App version
            Text(
                text = "ZylForge Education v1.1.0 • BUILD ${BuildConfig.VERSION_CODE}",
                style = MaterialTheme.typography.labelSmall,
                color = ZfZinc700.copy(alpha = 0.5f),
                modifier = Modifier.fillMaxWidth().padding(bottom = 4.dp),
            )
            Text(
                text = "© 2026 Zylvex Technologies • zylvex.com",
                style = MaterialTheme.typography.labelSmall,
                color = ZfZinc700.copy(alpha = 0.4f),
                modifier = Modifier.fillMaxWidth().padding(bottom = 16.dp),
            )
        }
    }
}

@Composable
private fun QuickActionCard(
    icon: ImageVector,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Card(
        onClick = onClick,
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.5f)),
        modifier = modifier,
    ) {
        Column(
            modifier = Modifier.padding(16.dp).fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .background(ZfTeal.copy(alpha = 0.1f), CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = ZfTeal, modifier = Modifier.size(20.dp))
            }
            Spacer(Modifier.height(8.dp))
            Text(
                label,
                style = MaterialTheme.typography.labelMedium,
                color = ZfZinc200,
            )
        }
    }
}

@Composable
private fun SettingsSection(
    title: String,
    icon: ImageVector,
    content: @Composable () -> Unit,
) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(
            containerColor = ZfZinc800.copy(alpha = 0.3f),
        ),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(icon, null, tint = ZfTeal, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                    color = ZfTeal,
                )
            }
            Spacer(Modifier.height(12.dp))
            content()
        }
    }
}

@Composable
private fun SettingsNavigationItem(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, null, tint = ZfTeal, modifier = Modifier.size(20.dp))
        Spacer(Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyMedium, color = ZfZinc200)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = ZfZinc700)
        }
    }
}

@Composable
private fun ThemeOption(label: String, selected: Boolean, onClick: () -> Unit) {
    val background = if (selected) ZfTeal.copy(alpha = 0.2f) else ZfZinc800
    val contentColor = if (selected) ZfTeal else ZfZinc400
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(10.dp))
            .background(background)
            .clickable(onClick = onClick)
            .padding(horizontal = 18.dp, vertical = 10.dp),
    ) {
        Text(text = label, color = contentColor, style = MaterialTheme.typography.labelMedium)
    }
}

@Composable
private fun PaletteChip(
    label: String,
    colors: List<Color>,
    selected: Boolean,
    onClick: () -> Unit,
) {
    val borderModifier = if (selected) {
        Modifier.border(2.dp, ZfTeal, RoundedCornerShape(12.dp))
    } else {
        Modifier.border(1.dp, ZfZinc700.copy(alpha = 0.3f), RoundedCornerShape(12.dp))
    }

    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(12.dp))
            .then(borderModifier)
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy((-4).dp)) {
            colors.forEach { color ->
                Box(
                    modifier = Modifier
                        .size(16.dp)
                        .clip(CircleShape)
                        .background(color)
                        .border(1.dp, ZfZinc700.copy(alpha = 0.3f), CircleShape),
                )
            }
        }
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = if (selected) ZfTeal else ZfZinc400,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
        )
    }
}

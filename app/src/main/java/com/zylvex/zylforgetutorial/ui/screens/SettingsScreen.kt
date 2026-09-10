package com.zylvex.zylforgetutorial.ui.screens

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
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Star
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zylvex.zylforgetutorial.data.PreferencesRepository
import com.zylvex.zylforgetutorial.data.PreferencesViewModel
import com.zylvex.zylforgetutorial.security.EgressGuard
import com.zylvex.zylforgetutorial.ui.theme.ForestPalette
import com.zylvex.zylforgetutorial.ui.theme.MidnightPalette
import com.zylvex.zylforgetutorial.ui.theme.OceanPalette
import com.zylvex.zylforgetutorial.ui.theme.SunsetPalette
import kotlinx.coroutines.launch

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
) {
    val themeMode: PreferencesRepository.ThemeMode =
        prefsViewModel?.themeMode?.value ?: PreferencesRepository.ThemeMode.System
    val themePalette: PreferencesRepository.ThemePalette =
        prefsViewModel?.themePalette?.value ?: PreferencesRepository.ThemePalette.Default
    val egressEnabled: Boolean = prefsViewModel?.egressEnabled?.value ?: false
    var lastSignature by remember { mutableStateOf<String?>(null) }
    var installSalt by remember { mutableStateOf("loading...") }
    val coroutineScope = rememberCoroutineScope()

    // Load persisted install salt once
    LaunchedEffect(Unit) {
        installSalt = prefsViewModel?.getOrCreateInstallSalt() ?: "no-vm"
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp)
                .verticalScroll(rememberScrollState()),
        ) {
            Text(
                text = "Settings",
                style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                color = MaterialTheme.colorScheme.onBackground,
            )
            Spacer(Modifier.height(16.dp))

            // ── Account ────────────────────────────────────────────
            SettingsCard(title = "Account") {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        Icons.Filled.Person,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(24.dp),
                    )
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Sign in to sync progress",
                            style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Text(
                            text = "Save your learning progress across devices",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    TextButton(onClick = onNavigateToAuth) {
                        Text("Sign In", color = MaterialTheme.colorScheme.primary)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // ── Appearance: Mode ────────────────────────────────────
            SettingsCard(title = "Appearance") {
                Text(
                    "Display Mode",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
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
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.height(8.dp))

                // Palette selector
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
                )

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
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

            Spacer(Modifier.height(12.dp))

            // ── Data Sovereignty ────────────────────────────────────
            SettingsCard(title = "Data Sovereignty") {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        if (egressEnabled) Icons.Filled.LockOpen else Icons.Filled.Lock,
                        null,
                        tint = if (egressEnabled) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(24.dp),
                    )
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (egressEnabled) "External egress ENABLED" else "Sovereign mode (no egress)",
                            style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Text(
                            text = "When sovereign mode is on, the app blocks all outbound requests and signs nothing.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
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
                            checkedTrackColor = MaterialTheme.colorScheme.primary,
                        ),
                    )
                }
                Spacer(Modifier.height(8.dp))
                TextButton(onClick = {
                    lastSignature = EgressGuard.sign("settings-demo-${System.currentTimeMillis()}")
                }) {
                    Icon(Icons.Filled.Refresh, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Generate HMAC signature sample", color = MaterialTheme.colorScheme.primary)
                }
                lastSignature?.let {
                    Text(
                        text = "sig: ${it.take(32)}…",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            Spacer(Modifier.height(12.dp))

            // ── Help & Resources ───────────────────────────────────
            SettingsCard(title = "Help & Resources") {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(onClick = onNavigateToHelpGuide)
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.AutoMirrored.Filled.MenuBook, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Help Guide", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurface)
                        Text("Comprehensive guide to all features", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(onClick = onNavigateToLearn)
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.AutoMirrored.Filled.Help, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Browse Learning Content", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurface)
                        Text("Explore courses and lessons", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // ── Subscription ──────────────────────────────────────
            SettingsCard(title = "Subscription") {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(onClick = onNavigateToSubscription)
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Filled.Star, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Upgrade to Pro", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurface)
                        Text("Unlock all features, unlimited AI tutor, and more", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // ── Governance ─────────────────────────────────────────
            SettingsCard(title = "Governance") {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(onClick = onNavigateToInstitution)
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Filled.Security, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Institution Dashboard", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurface)
                        Text("RBAC, audit trails, and governance policies", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // ── Tutorial ───────────────────────────────────────────
            SettingsCard(title = "Tutorial") {
                TextButton(onClick = onResetOnboarding) {
                    Icon(Icons.Filled.Refresh, null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Restart tutorial from the beginning", color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }

            Spacer(Modifier.height(24.dp))

            // App version
            Text(
                text = "ZylForge Education v1.1.0",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f),
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun SettingsCard(title: String, content: @Composable () -> Unit) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
        ),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                color = MaterialTheme.colorScheme.primary,
            )
            Spacer(Modifier.height(12.dp))
            content()
        }
    }
}

@Composable
private fun ThemeOption(label: String, selected: Boolean, onClick: () -> Unit) {
    val background = if (selected) MaterialTheme.colorScheme.primary.copy(alpha = 0.2f) else MaterialTheme.colorScheme.surfaceVariant
    val contentColor = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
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
        Modifier.border(2.dp, MaterialTheme.colorScheme.primary, RoundedCornerShape(12.dp))
    } else {
        Modifier.border(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.3f), RoundedCornerShape(12.dp))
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
        // Colour swatches
        Row(horizontalArrangement = Arrangement.spacedBy((-4).dp)) {
            colors.forEach { color ->
                Box(
                    modifier = Modifier
                        .size(16.dp)
                        .clip(CircleShape)
                        .background(color)
                        .border(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.3f), CircleShape),
                )
            }
        }
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
        )
    }
}

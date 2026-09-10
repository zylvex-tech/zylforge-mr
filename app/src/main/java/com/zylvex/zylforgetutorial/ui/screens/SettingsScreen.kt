package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zylvex.zylforgetutorial.data.PreferencesRepository
import com.zylvex.zylforgetutorial.data.PreferencesViewModel
import com.zylvex.zylforgetutorial.security.EgressGuard
import com.zylvex.zylforgetutorial.ui.theme.ZfGlassDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc700
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc800
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc900
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950

@Composable
fun SettingsScreen(
    prefsViewModel: PreferencesViewModel?,
    onNavigateToInstitution: () -> Unit,
    onResetOnboarding: () -> Unit,
    onNavigateToLearn: () -> Unit = {},
) {
    val themeMode: PreferencesRepository.ThemeMode =
        prefsViewModel?.themeMode?.value ?: PreferencesRepository.ThemeMode.System
    val egressEnabled: Boolean = prefsViewModel?.egressEnabled?.value ?: false
    var lastSignature by remember { mutableStateOf<String?>(null) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(ZfZinc950, ZfGlassDark, ZfZinc950))),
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
                color = ZfZinc200,
            )
            Spacer(Modifier.height(16.dp))

            // Theme selector
            SettingsCard(title = "Appearance") {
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
            }

            Spacer(Modifier.height(12.dp))

            // Egress / sovereignty policy — real enforcement via EgressGuard
            SettingsCard(title = "Data Sovereignty") {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        if (egressEnabled) Icons.Filled.LockOpen else Icons.Filled.Lock,
                        null,
                        tint = if (egressEnabled) ZfZinc400 else ZfTeal,
                        modifier = Modifier.size(24.dp),
                    )
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (egressEnabled) "External egress ENABLED" else "Sovereign mode (no egress)",
                            style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                            color = ZfZinc200,
                        )
                        Text(
                            text = "When sovereign mode is on, the app blocks all outbound requests and signs nothing.",
                            style = MaterialTheme.typography.bodySmall,
                            color = ZfZinc400,
                        )
                    }
                    Switch(
                        checked = egressEnabled,
                        onCheckedChange = {
                            prefsViewModel?.setEgressEnabled(it)
                            EgressGuard.configure(it, "demo-install-salt")
                        },
                        colors = SwitchDefaults.colors(
                            checkedTrackColor = ZfTeal,
                            checkedThumbColor = ZfZinc950,
                            uncheckedTrackColor = ZfZinc700,
                        ),
                    )
                }
                Spacer(Modifier.height(8.dp))
                TextButton(onClick = {
                    lastSignature = EgressGuard.sign("settings-demo-${System.currentTimeMillis()}")
                }) {
                    Icon(Icons.Filled.Refresh, null, tint = ZfTeal, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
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

            Spacer(Modifier.height(12.dp))

            // Institution governance entry
            SettingsCard(title = "Governance") {
                TextButton(onClick = onNavigateToInstitution) {
                    Icon(Icons.Filled.Settings, null, tint = ZfTeal, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Open institution demo dashboard", color = ZfTeal)
                }
            }

            Spacer(Modifier.height(12.dp))

            // Onboarding reset
            SettingsCard(title = "Tutorial") {
                TextButton(onClick = onResetOnboarding) {
                    Icon(Icons.Filled.Refresh, null, tint = ZfZinc400, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Restart tutorial from the beginning", color = ZfZinc400)
                }
            }
        }
    }
}

@Composable
private fun SettingsCard(title: String, content: @Composable () -> Unit) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.6f)),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                color = ZfTealDark,
            )
            Spacer(Modifier.height(12.dp))
            content()
        }
    }
}

@Composable
private fun ThemeOption(label: String, selected: Boolean, onClick: () -> Unit) {
    val background = if (selected) ZfTeal.copy(alpha = 0.2f) else ZfZinc900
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

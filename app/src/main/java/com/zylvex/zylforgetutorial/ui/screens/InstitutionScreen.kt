package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zylvex.zylforgetutorial.data.PreferencesViewModel
import com.zylvex.zylforgetutorial.security.HmacAuditChain
import com.zylvex.zylforgetutorial.ui.theme.ZfGlassDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc700
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc800
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc900
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950

private const val INSTITUTION_SALT = "governance-demo-salt"

/**
 * Institution governance demo dashboard.
 *
 * Builds a real HMAC-chained audit trail of workshop actions and verifies its
 * integrity on every render. Demonstrates the production governance claim: role
 * assignments, operation approvals, and submission attestations are append-only
 * and cryptographically linked. Tapping "Simulate tamper" intentionally mutates
 * an early entry so the UI shows the chain breaking at that index — proving the
 * verification is live, not cosmetic.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun InstitutionScreen(
    prefsViewModel: PreferencesViewModel?,
    onNavigateBack: () -> Unit,
) {
    val chain = remember { mutableStateListOf<HmacAuditChain.Entry>() }
    var report by remember { mutableStateOf(HmacAuditChain.verify(emptyList(), INSTITUTION_SALT)) }
    var tampered by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        prefsViewModel?.markInstitutionDemoOpened()
        if (chain.isEmpty()) {
            listOf(
                "role:assign" to "Educator → Workshop Admin (policy=rbac.v2)",
                "op:approve" to "Extrude bracket_v2 (HMAC gate passed)",
                "op:approve" to "Boolean subtract housing (HMAC gate passed)",
                "release:certify" to "Ed25519 release certificate issued (zylforge-verify)",
                "provenance:attach" to "Per-feature academic origin bound to fingerprint",
            ).forEach { (action, payload) ->
                chain.add(HmacAuditChain.append(chain, "governance.engine", action, payload, INSTITUTION_SALT))
            }
            report = HmacAuditChain.verify(chain, INSTITUTION_SALT)
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                title = { Text("Institution Governance", color = MaterialTheme.colorScheme.onSurface) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = MaterialTheme.colorScheme.onSurface)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = ZfZinc950),
            )
        },
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .background(Brush.verticalGradient(listOf(ZfZinc950, ZfGlassDark, ZfZinc950))),
        ) {
            Column(modifier = Modifier.fillMaxSize().padding(24.dp)) {
                // Integrity banner
                Card(
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(
                        containerColor = if (report.intact) ZfTeal.copy(alpha = 0.12f) else ZfZinc800.copy(alpha = 0.8f),
                    ),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(
                            if (report.intact) Icons.Filled.CheckCircle else Icons.Filled.Warning,
                            null,
                            tint = if (report.intact) ZfTeal else ZfZinc400,
                            modifier = Modifier.size(28.dp),
                        )
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text(
                                text = if (report.intact) "Audit chain intact" else "Audit chain BROKEN at entry ${report.brokenAtIndex}",
                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                color = if (report.intact) ZfTeal else ZfZinc200,
                            )
                            Text(
                                text = "${report.verifiedCount}/${chain.size} entries verified · head ${report.headHash.take(12)}…",
                                style = MaterialTheme.typography.bodySmall,
                                color = ZfZinc400,
                            )
                        }
                    }
                }

                Spacer(Modifier.height(12.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    ActionButton("Add entry", ZfTeal) {
                        chain.add(
                            HmacAuditChain.append(
                                chain,
                                "educator",
                                "op:approve",
                                "Approve revision ${chain.size + 1}",
                                INSTITUTION_SALT,
                            ),
                        )
                        report = HmacAuditChain.verify(chain, INSTITUTION_SALT)
                        tampered = false
                    }
                    ActionButton(if (tampered) "Heal chain" else "Simulate tamper", ZfZinc700) {
                        if (!tampered && chain.size > 1) {
                            // Mutate an early payload to break the chain.
                            val target = 1
                            val e = chain[target]
                            chain[target] = e.copy(payload = e.payload + " [TAMPERED]")
                            report = HmacAuditChain.verify(chain, INSTITUTION_SALT)
                            tampered = true
                        } else if (tampered) {
                            // Rebuild from scratch to heal.
                            chain.clear()
                            listOf(
                                "role:assign" to "Educator → Workshop Admin (policy=rbac.v2)",
                                "op:approve" to "Extrude bracket_v2 (HMAC gate passed)",
                                "op:approve" to "Boolean subtract housing (HMAC gate passed)",
                                "release:certify" to "Ed25519 release certificate issued (zylforge-verify)",
                                "provenance:attach" to "Per-feature academic origin bound to fingerprint",
                            ).forEach { (action, payload) ->
                                chain.add(HmacAuditChain.append(chain, "governance.engine", action, payload, INSTITUTION_SALT))
                            }
                            report = HmacAuditChain.verify(chain, INSTITUTION_SALT)
                            tampered = false
                        }
                    }
                }

                Spacer(Modifier.height(12.dp))

                LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(chain) { entry ->
                        AuditRow(entry = entry, broken = tampered && chain.indexOf(entry) == 1)
                    }
                }
            }
        }
    }
}

@Composable
private fun AuditRow(entry: HmacAuditChain.Entry, broken: Boolean) {
    Card(
        shape = RoundedCornerShape(10.dp),
        colors = CardDefaults.cardColors(
            containerColor = if (broken) ZfZinc800.copy(alpha = 0.9f) else ZfZinc800.copy(alpha = 0.55f),
        ),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(
                if (broken) Icons.Filled.Warning else Icons.Filled.Security,
                null,
                tint = if (broken) ZfZinc400 else ZfTeal,
                modifier = Modifier.size(20.dp),
            )
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "#${entry.id}  ${entry.action}",
                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                    color = ZfZinc200,
                )
                Text(
                    text = entry.payload,
                    style = MaterialTheme.typography.bodySmall,
                    color = ZfZinc400,
                )
                Text(
                    text = "hash ${entry.hash.take(16)}…",
                    style = MaterialTheme.typography.labelSmall,
                    color = ZfZinc700,
                )
            }
        }
    }
}

@Composable
private fun ActionButton(label: String, color: androidx.compose.ui.graphics.Color, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(10.dp))
            .background(color.copy(alpha = 0.18f))
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 10.dp),
    ) {
        Text(text = label, color = color, style = MaterialTheme.typography.labelMedium)
    }
}

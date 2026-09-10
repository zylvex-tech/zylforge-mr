package com.zylvex.zylforgetutorial.ui.screens.subscription

import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.data.SubscriptionViewModel
import com.zylvex.zylforgetutorial.ui.components.DemoModeBanner

/**
 * Subscription/paywall screen showing tier comparison and upgrade options.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SubscriptionScreen(
    currentTier: SubscriptionViewModel.Tier,
    onUpgrade: (SubscriptionViewModel.Tier) -> Unit,
    onNavigateBack: () -> Unit,
    onRestorePurchases: () -> Unit,
) {
    var selectedTier by remember { mutableStateOf(SubscriptionViewModel.Tier.PRO) }
    var billingPeriod by remember { mutableStateOf(BillingPeriod.MONTHLY) }

    /** Static feature lookup — avoids needing a ViewModel instance in composable scope. */
    fun featuresFor(tier: SubscriptionViewModel.Tier): SubscriptionViewModel.TierFeatures = when (tier) {
        SubscriptionViewModel.Tier.FREE -> SubscriptionViewModel.TierFeatures(
            maxLearningPaths = 1, maxLessonsPerPath = 8, aiTutorMessagesPerDay = 10,
            exportFormats = listOf("STL"), offlineAccess = true,
            prioritySupport = false, institutionGovernance = false, customBranding = false,
        )
        SubscriptionViewModel.Tier.PRO -> SubscriptionViewModel.TierFeatures(
            maxLearningPaths = Int.MAX_VALUE, maxLessonsPerPath = Int.MAX_VALUE, aiTutorMessagesPerDay = 200,
            exportFormats = listOf("STL", "STEP", "OBJ", "3MF"), offlineAccess = true,
            prioritySupport = true, institutionGovernance = false, customBranding = false,
        )
        SubscriptionViewModel.Tier.ENTERPRISE -> SubscriptionViewModel.TierFeatures(
            maxLearningPaths = Int.MAX_VALUE, maxLessonsPerPath = Int.MAX_VALUE, aiTutorMessagesPerDay = Int.MAX_VALUE,
            exportFormats = listOf("STL", "STEP", "OBJ", "3MF", "IGES", "JT"), offlineAccess = true,
            prioritySupport = true, institutionGovernance = true, customBranding = true,
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Choose Your Plan") },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Color.Transparent,
                ),
            )
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Spacer(Modifier.height(16.dp))

            Text(
                "Unlock the full ZylForge experience",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center,
            )
            Text(
                "Choose the plan that fits your learning journey",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(top = 4.dp),
            )

            Spacer(Modifier.height(16.dp))

            DemoModeBanner(
                message = "Demo mode — no real purchases. Subscription state resets on app restart.",
                modifier = Modifier.padding(horizontal = 8.dp),
            )

            Spacer(Modifier.height(16.dp))

            // Billing period toggle
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surfaceVariant,
                modifier = Modifier.fillMaxWidth(0.7f),
            ) {
                Row(modifier = Modifier.padding(4.dp)) {
                    BillingChip("Monthly", billingPeriod == BillingPeriod.MONTHLY) {
                        billingPeriod = BillingPeriod.MONTHLY
                    }
                    BillingChip("Yearly (Save 33%)", billingPeriod == BillingPeriod.YEARLY) {
                        billingPeriod = BillingPeriod.YEARLY
                    }
                }
            }

            Spacer(Modifier.height(20.dp))

            // Tier cards
            SubscriptionViewModel.Tier.entries.forEach { tier ->
                val isCurrentTier = tier == currentTier
                val isSelected = tier == selectedTier

                TierCard(
                    tier = tier,
                    price = if (billingPeriod == BillingPeriod.MONTHLY) tier.monthlyPrice else tier.yearlyPrice,
                    isCurrentTier = isCurrentTier,
                    isSelected = isSelected,
                    features = featuresFor(tier),
                    onClick = { selectedTier = tier },
                )
                Spacer(Modifier.height(12.dp))
            }

            Spacer(Modifier.height(8.dp))

            // Upgrade button
            if (selectedTier != currentTier && selectedTier != SubscriptionViewModel.Tier.FREE) {
                Button(
                    onClick = { onUpgrade(selectedTier) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.primary,
                    ),
                ) {
                    Text(
                        "Upgrade to ${selectedTier.label}",
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 16.sp,
                    )
                }
            }

            Spacer(Modifier.height(8.dp))

            // Restore purchases
            TextButton(onClick = onRestorePurchases) {
                Text("Restore purchases", color = MaterialTheme.colorScheme.onSurfaceVariant)
            }

            // Fine print
            Text(
                "Subscriptions auto-renew. Cancel anytime in Google Play. " +
                "By subscribing you agree to our Terms of Service and Privacy Policy.",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f),
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
            )

            Spacer(Modifier.height(24.dp))
        }
    }
}

private enum class BillingPeriod { MONTHLY, YEARLY }

@Composable
private fun BillingChip(label: String, selected: Boolean, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(10.dp))
            .background(if (selected) MaterialTheme.colorScheme.primary.copy(alpha = 0.2f) else Color.Transparent)
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 8.dp),
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
        )
    }
}

@Composable
private fun TierCard(
    tier: SubscriptionViewModel.Tier,
    price: String,
    isCurrentTier: Boolean,
    isSelected: Boolean,
    features: SubscriptionViewModel.TierFeatures,
    onClick: () -> Unit,
) {
    val borderColor = when {
        isCurrentTier -> MaterialTheme.colorScheme.primary
        isSelected -> MaterialTheme.colorScheme.primary.copy(alpha = 0.5f)
        else -> MaterialTheme.colorScheme.outline.copy(alpha = 0.2f)
    }
    val containerColor = if (isSelected)
        MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.7f)
    else
        MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.3f)

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .animateContentSize()
            .border(2.dp, borderColor, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = containerColor),
    ) {
        Column(modifier = Modifier.padding(20.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            tier.label,
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                        )
                        if (tier == SubscriptionViewModel.Tier.PRO) {
                            Spacer(Modifier.width(8.dp))
                            Surface(
                                shape = RoundedCornerShape(6.dp),
                                color = MaterialTheme.colorScheme.primary,
                            ) {
                                Text(
                                    "POPULAR",
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onPrimary,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                        if (isCurrentTier) {
                            Spacer(Modifier.width(8.dp))
                            Surface(
                                shape = RoundedCornerShape(6.dp),
                                color = MaterialTheme.colorScheme.primaryContainer,
                            ) {
                                Text(
                                    "CURRENT",
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onPrimaryContainer,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    }
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        price,
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.primary,
                    )
                }
            }

            Spacer(Modifier.height(12.dp))

            // Feature list
            val featureItems = buildList {
                add("${if (features.maxLearningPaths == Int.MAX_VALUE) "Unlimited" else features.maxLearningPaths} learning paths")
                add("${features.aiTutorMessagesPerDay} AI tutor messages/day")
                add("Export: ${features.exportFormats.joinToString(", ")}")
                if (features.offlineAccess) add("Full offline access")
                if (features.prioritySupport) add("Priority support")
                if (features.institutionGovernance) add("Institution governance")
                if (features.customBranding) add("Custom branding")
            }

            featureItems.forEach { feature ->
                Row(
                    modifier = Modifier.padding(vertical = 2.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        Icons.Filled.Check,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(16.dp),
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(
                        feature,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

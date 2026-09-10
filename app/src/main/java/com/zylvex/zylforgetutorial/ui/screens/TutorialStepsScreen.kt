package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Architecture
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Engineering
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.Hub
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Straighten
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.ViewInAr
import androidx.compose.material3.TextButton
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zylvex.zylforgetutorial.ui.theme.ZfGlassDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc700
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc800
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950
import androidx.compose.runtime.LaunchedEffect
import com.zylvex.zylforgetutorial.data.PreferencesViewModel

private val tutorialSteps = listOf(
    TutorialStep(
        index = 0,
        title = "3D Modelling Engine",
        description = "23 CAD operations available — 6 produce Three.js geometry previews on mobile, 17 are educational visualizations. The ZylForge OS desktop kernel provides authoritative B-rep geometry via OpenCASCADE for production engineering.",
        icon = Icons.Filled.ViewInAr,
        helpDoc = "topology",
        details = listOf(
            "6 Three.js geometry previews: extrude, box, cylinder, sphere, cone, torus",
            "17 educational visualizations: revolve, loft, sweep, boolean, fillet, chamfer, and more",
            "Every operation classified and labeled in the UI",
            "NOT authoritative engineering geometry (mobile mesh only)",
            "ZylForge OS kernel: full B-rep with OpenCASCADE (desktop)",
        ),
    ),
    TutorialStep(
        index = 1,
        title = "AI Engineer Assistant",
        description = "Natural-language design assistant on the ZylForge OS desktop. AI tools execute against the engineering kernel with HMAC-signed approval gates. The mobile app provides educational learning, not AI modelling.",
        icon = Icons.Filled.AutoAwesome,
        helpDoc = null,
        details = listOf(
            "ZylForge OS: voice & text input for design intent",
            "ZylForge OS: multi-step plan generation with AI",
            "ZylForge OS: 3 autonomy levels: Manual / Assisted / Autonomous",
            "ZylForge OS: HMAC-signed approval gate on every operation",
            "Mobile: educational content and guided exercises (not AI modelling)",
        ),
    ),
    TutorialStep(
        index = 2,
        title = "Measurement & Inspection",
        description = "Dimensional metrology on the ZylForge OS desktop: distances, angles, diameters and wall-thickness with tolerance-aware reporting. The mobile app teaches measurement concepts but does not perform authoritative geometry measurement.",
        icon = Icons.Filled.Straighten,
        helpDoc = "watertightness",
        details = listOf(
            "ZylForge OS: point-to-point & edge-to-edge distance",
            "ZylForge OS: face angle & dihedral measurement",
            "ZylForge OS: diameter & radius inspection",
            "ZylForge OS: wall-thickness and draft-angle checks",
            "Mobile: measurement concepts and exercises (educational only)",
        ),
    ),
    TutorialStep(
        index = 3,
        title = "Engineering Package",
        description = "Generate orthographic drawings, bill of materials, cut lists, and assembly instructions on the ZylForge OS desktop. The mobile app teaches documentation concepts.",
        icon = Icons.Filled.Engineering,
        helpDoc = "geometry-basics",
        details = listOf(
            "ZylForge OS: orthographic projection generation",
            "ZylForge OS: automatic BOM with mass = volume × density",
            "ZylForge OS: cut list from linear features",
            "ZylForge OS: assembly step sequencing",
            "Mobile: documentation concepts and exercises",
        ),
    ),
    TutorialStep(
        index = 4,
        title = "Materials Library",
        description = "Browse mechanical properties for steel, aluminium, titanium, composites and more. Reference data available on mobile for learning.",
        icon = Icons.Filled.Architecture,
        helpDoc = null,
        details = listOf(
            "Density, yield strength, UTS, Poisson ratio",
            "Young's modulus & thermal conductivity",
            "Search & filter by property range",
            "Reference data for learning (mobile)",
            "ZylForge OS: per-feature material assignment (desktop)",
        ),
    ),
    TutorialStep(
        index = 5,
        title = "Education Engine",
        description = "Interactive learning modules for students and institutions — from geometry basics to advanced engineering concepts, with persistent progress tracking. This is what the mobile app delivers.",
        icon = Icons.Filled.School,
        helpDoc = "geometry-basics",
        details = listOf(
            "Guided tutorials with progress tracking",
            "3D viewport with 23 classified operations",
            "Topology & watertightness concepts",
            "Offline-first: learn anywhere, no internet required",
            "Quiz-based assessments with automatic grading",
        ),
    ),
    TutorialStep(
        index = 6,
        title = "Institution Governance",
        description = "Role-based access control, HMAC-keyed audit chain, and submission attestation for academic & defence use on the ZylForge OS desktop. Mobile integration seams are defined but not implemented.",
        icon = Icons.Filled.Security,
        helpDoc = null,
        details = listOf(
            "ZylForge OS: workshop RBAC with policy engine",
            "ZylForge OS: audit chain with cryptographic integrity",
            "ZylForge OS: Ed25519 release certificates (zylforge-verify)",
            "ZylForge OS: per-feature academic provenance tracking",
            "Mobile: integration seams defined (SyncPort, GradePort, EvidencePort)",
        ),
    ),
    TutorialStep(
        index = 7,
        title = "Universal MCP Bridge",
        description = "Connect ZylForge OS desktop to any MCP-compatible AI agent. 31 tools expose the full engineering capability with an approval_required envelope. Mobile app does not use MCP.",
        icon = Icons.Filled.Hub,
        helpDoc = null,
        details = listOf(
            "ZylForge OS: 31 MCP tools across the engineering stack",
            "ZylForge OS: read + propose-only operation model",
            "ZylForge OS: approval-required envelope on every write",
            "ZylForge OS: provenance hash bound to model fingerprint",
            "Mobile: does not connect to MCP (no kernel to execute against)",
        ),
    ),
)

@Composable
fun TutorialStepsScreen(
    onNavigateToDemo: (String) -> Unit,
    prefsViewModel: PreferencesViewModel? = null,
    onNavigateToHelp: (String) -> Unit = {},
) {
    var currentStep by rememberSaveable { mutableIntStateOf(0) }
    val step = tutorialSteps[currentStep]

    // Persist the furthest step reached so the tutorial resumes after a restart.
    LaunchedEffect(currentStep) {
        prefsViewModel?.recordTutorialStep(currentStep)
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(ZfZinc950, ZfGlassDark, ZfZinc950))),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
        ) {
            // Header
            Text(
                text = "ZylForge Features",
                style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                color = ZfZinc200,
            )
            Spacer(Modifier.height(8.dp))

            // Progress bar
            LinearProgressIndicator(
                progress = { (currentStep + 1).toFloat() / tutorialSteps.size },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(4.dp)
                    .clip(RoundedCornerShape(2.dp)),
                color = ZfTeal,
                trackColor = ZfZinc800,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "${currentStep + 1} of ${tutorialSteps.size}",
                style = MaterialTheme.typography.labelSmall,
                color = ZfZinc400,
            )

            Spacer(Modifier.height(24.dp))

            // Animated step content
            AnimatedContent(
                targetState = currentStep,
                transitionSpec = {
                    (fadeIn(tween(300)) + slideInHorizontally(tween(300)) { it / 4 }) togetherWith
                        (fadeOut(tween(200)) + slideOutHorizontally(tween(200)) { -it / 4 })
                },
                label = "stepTransition",
            ) { stepIndex ->
                val s = tutorialSteps[stepIndex]
                StepCard(
                    step = s,
                    onNavigateToDemo = onNavigateToDemo,
                    onOpenHelp = { doc -> onNavigateToHelp(doc) },
                )
            }

            Spacer(Modifier.weight(1f))

            // Navigation buttons
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                FilledIconButton(
                    onClick = { currentStep = (currentStep - 1).coerceAtLeast(0) },
                    enabled = currentStep > 0,
                    shape = CircleShape,
                    colors = IconButtonDefaults.filledIconButtonColors(
                        containerColor = ZfZinc800,
                        contentColor = ZfZinc200,
                        disabledContainerColor = ZfZinc800.copy(alpha = 0.4f),
                        disabledContentColor = ZfZinc700,
                    ),
                ) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, "Previous")
                }

                // Dot indicators
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    repeat(tutorialSteps.size) { i ->
                        Box(
                            modifier = Modifier
                                .size(if (i == currentStep) 10.dp else 6.dp)
                                .clip(CircleShape)
                                .background(if (i == currentStep) ZfTeal else ZfZinc700),
                        )
                    }
                }

                FilledIconButton(
                    onClick = {
                        if (currentStep < tutorialSteps.size - 1) currentStep++
                    },
                    enabled = currentStep < tutorialSteps.size - 1,
                    shape = CircleShape,
                    colors = IconButtonDefaults.filledIconButtonColors(
                        containerColor = ZfTeal,
                        contentColor = ZfZinc950,
                        disabledContainerColor = ZfZinc800.copy(alpha = 0.4f),
                        disabledContentColor = ZfZinc700,
                    ),
                ) {
                    Icon(Icons.AutoMirrored.Filled.ArrowForward, "Next")
                }
            }
        }
    }
}

@Composable
private fun StepCard(
    step: TutorialStep,
    onNavigateToDemo: (String) -> Unit,
    onOpenHelp: (String) -> Unit,
) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.6f)),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(24.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(48.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(ZfTealDark.copy(alpha = 0.2f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(step.icon, null, tint = ZfTeal, modifier = Modifier.size(28.dp))
                }
                Spacer(Modifier.width(16.dp))
                Column {
                    Text(
                        text = step.title,
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                        color = ZfZinc200,
                    )
                }
            }

            Spacer(Modifier.height(16.dp))

            Text(
                text = step.description,
                style = MaterialTheme.typography.bodyMedium,
                color = ZfZinc400,
                lineHeight = MaterialTheme.typography.bodyMedium.lineHeight,
            )

            Spacer(Modifier.height(16.dp))

            step.details.forEach { detail ->
                Row(
                    modifier = Modifier.padding(vertical = 3.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        Icons.Filled.CheckCircle,
                        contentDescription = null,
                        tint = ZfTeal,
                        modifier = Modifier.size(16.dp),
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = detail,
                        style = MaterialTheme.typography.bodySmall,
                        color = ZfZinc200,
                    )
                }
            }

            // "Learn more" deep link into the bundled help docs.
            if (step.helpDoc != null) {
                Spacer(Modifier.height(12.dp))
                TextButton(onClick = { onOpenHelp(step.helpDoc) }) {
                    Icon(Icons.Filled.Fingerprint, null, tint = ZfTeal, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Learn more", color = ZfTeal)
                }
            }
        }
    }
}

package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.Canvas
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
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.foundation.Image
import androidx.compose.material.icons.filled.Engineering
import androidx.compose.material.icons.filled.PrecisionManufacturing
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.ViewInAr
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.ui.res.painterResource
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTealLight
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc700
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950

/**
 * Modern welcome screen with NASA-inspired dark aesthetic,
 * animated grid background, glowing branding, and feature highlights.
 */
@Composable
fun WelcomeScreen(
    onStartTutorial: () -> Unit,
    onSkipToApp: () -> Unit = {},
) {
    val infiniteTransition = rememberInfiniteTransition(label = "pulse")
    val glowAlpha by infiniteTransition.animateFloat(
        initialValue = 0.3f,
        targetValue = 0.8f,
        animationSpec = infiniteRepeatable(
            animation = tween(2000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "glowAlpha",
    )

    val rotateY by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(20000, easing = LinearEasing),
        ),
        label = "rotateY",
    )

    var showFeatures by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        kotlinx.coroutines.delay(800)
        showFeatures = true
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ZfZinc950),
    ) {
        // Animated grid lines background (NASA-style)
        Canvas(modifier = Modifier.fillMaxSize()) {
            val step = 40.dp.toPx()
            val gridColor = ZfTealDark.copy(alpha = 0.06f)
            var x = 0f
            while (x < size.width) {
                drawLine(gridColor, Offset(x, 0f), Offset(x, size.height), strokeWidth = 0.5f)
                x += step
            }
            var y = 0f
            while (y < size.height) {
                drawLine(gridColor, Offset(0f, y), Offset(size.width, y), strokeWidth = 0.5f)
                y += step
            }
        }

        // Radial gradient overlay
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.radialGradient(
                        colors = listOf(
                            ZfTeal.copy(alpha = 0.04f),
                            ZfZinc950.copy(alpha = 0.0f),
                        ),
                        radius = 800f,
                    ),
                ),
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Spacer(Modifier.weight(0.5f))

            // Glowing 3D icon with rotation
            Box(contentAlignment = Alignment.Center) {
                // Outer glow
                Canvas(modifier = Modifier.size(140.dp)) {
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(ZfTeal.copy(alpha = glowAlpha * 0.5f), ZfTeal.copy(alpha = 0f)),
                            center = center,
                            radius = size.minDimension / 2,
                        ),
                    )
                }
                // Inner glow
                Canvas(modifier = Modifier.size(100.dp)) {
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(ZfTeal.copy(alpha = glowAlpha), ZfTeal.copy(alpha = 0f)),
                            center = center,
                            radius = size.minDimension / 2,
                        ),
                    )
                }
                // Icon with subtle rotation
                Box(
                    modifier = Modifier
                        .size(80.dp)
                        .graphicsLayer {
                            rotationY = rotateY * 0.1f
                            cameraDistance = 12f * density
                        },
                    contentAlignment = Alignment.Center,
                ) {
                    Image(
                        painter = painterResource(id = com.zylvex.zylforgetutorial.R.drawable.zylforge_logo),
                        contentDescription = "ZylForge logo",
                        modifier = Modifier.size(72.dp),
                    )
                }
            }

            Spacer(Modifier.height(32.dp))

            // Brand name
            Text(
                text = "ZylForge",
                style = MaterialTheme.typography.displayLarge.copy(
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 4.sp,
                ),
                color = ZfTeal,
            )

            Spacer(Modifier.height(4.dp))

            // Version badge
            Text(
                text = "ENGINEERING EDUCATION PLATFORM",
                style = MaterialTheme.typography.labelSmall.copy(
                    letterSpacing = 3.sp,
                    fontWeight = FontWeight.Medium,
                ),
                color = ZfZinc700,
            )

            Spacer(Modifier.height(8.dp))

            Text(
                text = "by Zylvex Technologies",
                style = MaterialTheme.typography.titleMedium,
                color = ZfZinc400,
            )

            Spacer(Modifier.height(32.dp))

            Text(
                text = "Master CAD, simulation & manufacturing\nwith an AI-powered engineering tutor",
                style = MaterialTheme.typography.bodyLarge,
                color = ZfZinc400,
                textAlign = TextAlign.Center,
                lineHeight = 24.sp,
            )

            Spacer(Modifier.height(48.dp))

            // Feature highlights (animated in)
            AnimatedVisibility(
                visible = showFeatures,
                enter = fadeIn(tween(600)) + slideInVertically(tween(600)) { it / 2 },
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceEvenly,
                ) {
                    FeatureHighlight(
                        icon = Icons.Filled.Engineering,
                        label = "23 CAD\nOperations",
                    )
                    FeatureHighlight(
                        icon = Icons.Filled.AutoAwesome,
                        label = "AI-Powered\nTutor",
                    )
                    FeatureHighlight(
                        icon = Icons.Filled.PrecisionManufacturing,
                        label = "40+\nMaterials",
                    )
                    FeatureHighlight(
                        icon = Icons.Filled.School,
                        label = "30-Lesson\nCurriculum",
                    )
                }
            }

            Spacer(Modifier.weight(1f))

            // CTA buttons
            Button(
                onClick = onStartTutorial,
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = ZfTeal,
                    contentColor = ZfZinc950,
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(56.dp),
            ) {
                Icon(Icons.Filled.School, contentDescription = null, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(8.dp))
                Text(
                    text = "Start Learning",
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                )
            }

            Spacer(Modifier.height(12.dp))

            OutlinedButton(
                onClick = onSkipToApp,
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = ZfZinc400),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text(
                    text = "Explore the App",
                    style = MaterialTheme.typography.titleSmall,
                )
            }

            Spacer(Modifier.height(16.dp))

            Text(
                text = "v1.1.0 • DEVELOPMENT BUILD",
                style = MaterialTheme.typography.labelSmall,
                color = ZfZinc700,
            )
        }
    }
}

@Composable
private fun FeatureHighlight(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.width(72.dp),
    ) {
        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(CircleShape)
                .background(ZfTeal.copy(alpha = 0.1f)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                icon,
                contentDescription = null,
                tint = ZfTeal,
                modifier = Modifier.size(22.dp),
            )
        }
        Spacer(Modifier.height(6.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = ZfZinc400,
            textAlign = TextAlign.Center,
            lineHeight = 14.sp,
        )
    }
}

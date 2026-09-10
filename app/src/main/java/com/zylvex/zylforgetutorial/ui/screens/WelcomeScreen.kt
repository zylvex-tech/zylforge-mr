package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ViewInAr
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.ui.theme.ZfGlassDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950

@Composable
fun WelcomeScreen(onStartTutorial: () -> Unit) {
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

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(ZfZinc950, ZfGlassDark, ZfZinc950),
                )
            ),
    ) {
        // Subtle grid lines background
        Canvas(modifier = Modifier.fillMaxSize()) {
            val step = 40.dp.toPx()
            val gridColor = ZfTealDark.copy(alpha = 0.08f)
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

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            // Glowing icon
            Box(contentAlignment = Alignment.Center) {
                Canvas(modifier = Modifier.size(120.dp)) {
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(ZfTeal.copy(alpha = glowAlpha), ZfTeal.copy(alpha = 0f)),
                            center = center,
                            radius = size.minDimension / 2,
                        ),
                    )
                }
                Icon(
                    imageVector = Icons.Filled.ViewInAr,
                    contentDescription = "ZylForge logo",
                    modifier = Modifier.size(64.dp),
                    tint = ZfTeal,
                )
            }

            Spacer(Modifier.height(24.dp))

            Text(
                text = "ZylForge",
                style = MaterialTheme.typography.displayLarge.copy(
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 2.sp,
                ),
                color = ZfTeal,
            )

            Spacer(Modifier.height(8.dp))

            Text(
                text = "by Zylvex Technologies",
                style = MaterialTheme.typography.titleMedium,
                color = ZfZinc400,
            )

            Spacer(Modifier.height(24.dp))

            Text(
                text = "The sovereign engineering platform\nfor CAD, simulation & manufacturing",
                style = MaterialTheme.typography.bodyLarge,
                color = ZfZinc400,
                textAlign = TextAlign.Center,
                lineHeight = 24.sp,
            )

            Spacer(Modifier.height(48.dp))

            Button(
                onClick = onStartTutorial,
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = ZfTeal,
                    contentColor = ZfZinc950,
                ),
                modifier = Modifier
                    .size(width = 240.dp, height = 56.dp),
            ) {
                Text(
                    text = "Start Tutorial",
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                )
            }
        }
    }
}

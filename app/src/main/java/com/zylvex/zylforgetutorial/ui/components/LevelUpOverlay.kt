package com.zylvex.zylforgetutorial.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.domain.education.LevelUpEvent
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTealLight
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc100
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc900
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950
import kotlinx.coroutines.delay

/**
 * Full-screen level-up celebration overlay.
 *
 * Shows level name with glowing animation.
 * Auto-dismisses after 3 seconds or on tap.
 */
@Composable
fun LevelUpOverlay(
    levelUpEvent: LevelUpEvent?,
    onDismiss: () -> Unit,
) {
    var isVisible by remember { mutableStateOf(false) }

    LaunchedEffect(levelUpEvent) {
        if (levelUpEvent != null) {
            isVisible = true
            delay(3000)
            isVisible = false
            delay(300)
            onDismiss()
        }
    }

    AnimatedVisibility(
        visible = isVisible && levelUpEvent != null,
        enter = fadeIn(tween(500)) + scaleIn(tween(500), initialScale = 0.8f),
        exit = fadeOut(tween(300)) + scaleOut(tween(300), targetScale = 1.2f),
    ) {
        levelUpEvent?.let { event ->
            LevelUpContent(event, onDismiss)
        }
    }
}

@Composable
private fun LevelUpContent(event: LevelUpEvent, onDismiss: () -> Unit) {
    val infiniteTransition = rememberInfiniteTransition(label = "levelUpGlow")
    val glowAlpha by infiniteTransition.animateFloat(
        initialValue = 0.2f,
        targetValue = 0.6f,
        animationSpec = infiniteRepeatable(
            animation = tween(1500, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "glowAlpha",
    )

    val rotateY by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(8000, easing = LinearEasing),
        ),
        label = "rotateY",
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ZfZinc950.copy(alpha = 0.95f))
            .clickable { onDismiss() },
        contentAlignment = Alignment.Center,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            // Glowing level icon
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier.size(120.dp),
            ) {
                // Outer glow
                Box(
                    modifier = Modifier
                        .size(120.dp)
                        .alpha(glowAlpha)
                        .background(
                            Brush.radialGradient(
                                colors = listOf(
                                    ZfTeal.copy(alpha = 0.6f),
                                    ZfTeal.copy(alpha = 0f),
                                )
                            ),
                            shape = CircleShape,
                        )
                )

                // Inner circle
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .size(80.dp)
                        .background(
                            Brush.linearGradient(
                                colors = listOf(ZfTeal, ZfTealDark)
                            ),
                            shape = CircleShape,
                        )
                        .graphicsLayer {
                            rotationY = rotateY
                        },
                ) {
                    Icon(
                        imageVector = Icons.Filled.EmojiEvents,
                        contentDescription = null,
                        tint = ZfZinc950,
                        modifier = Modifier.size(40.dp),
                    )
                }
            }

            Spacer(Modifier.height(24.dp))

            Text(
                text = "LEVEL UP!",
                color = ZfTealLight,
                fontSize = 32.sp,
                fontWeight = FontWeight.Bold,
            )

            Spacer(Modifier.height(8.dp))

            Text(
                text = event.levelName,
                color = ZfZinc100,
                fontSize = 24.sp,
                fontWeight = FontWeight.SemiBold,
            )

            Spacer(Modifier.height(16.dp))

            Text(
                text = "Level ${event.newLevel}",
                color = ZfTeal,
                fontSize = 18.sp,
            )

            Spacer(Modifier.height(32.dp))

            Text(
                text = "Tap to continue",
                color = ZfZinc100.copy(alpha = 0.6f),
                fontSize = 14.sp,
            )
        }
    }
}

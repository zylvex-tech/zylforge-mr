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
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.domain.education.BadgeUnlockEvent
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTealLight
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc100
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc900
import kotlinx.coroutines.delay

/**
 * Badge unlock notification that slides in from the bottom.
 *
 * Shows badge icon, name, and description.
 * Auto-dismisses after 4 seconds.
 */
@Composable
fun BadgeUnlockToast(
    badgeUnlockEvent: BadgeUnlockEvent?,
    onDismiss: () -> Unit,
) {
    var isVisible by remember { mutableStateOf(false) }

    LaunchedEffect(badgeUnlockEvent) {
        if (badgeUnlockEvent != null) {
            isVisible = true
            delay(4000)
            isVisible = false
            delay(300)
            onDismiss()
        }
    }

    AnimatedVisibility(
        visible = isVisible && badgeUnlockEvent != null,
        enter = fadeIn(tween(300)) + slideInVertically(tween(500)) { it },
        exit = fadeOut(tween(300)) + slideOutVertically(tween(300)) { it },
    ) {
        badgeUnlockEvent?.let { event ->
            BadgeUnlockContent(event)
        }
    }
}

@Composable
private fun BadgeUnlockContent(event: BadgeUnlockEvent) {
    val infiniteTransition = rememberInfiniteTransition(label = "badgeGlow")
    val glowAlpha by infiniteTransition.animateFloat(
        initialValue = 0.3f,
        targetValue = 0.7f,
        animationSpec = infiniteRepeatable(
            animation = tween(1500, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "glowAlpha",
    )

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 32.dp),
        contentAlignment = Alignment.BottomCenter,
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(
                    Brush.horizontalGradient(
                        colors = listOf(
                            ZfTeal.copy(alpha = glowAlpha * 0.4f),
                            ZfTealDark.copy(alpha = glowAlpha * 0.3f),
                        )
                    )
                )
                .padding(16.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
            ) {
                // Badge icon
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .size(56.dp)
                        .background(
                            Brush.radialGradient(
                                colors = listOf(
                                    ZfTeal.copy(alpha = 0.3f),
                                    ZfTeal.copy(alpha = 0.1f),
                                )
                            ),
                            shape = RoundedCornerShape(12.dp),
                        ),
                ) {
                    Text(
                        text = event.badgeIcon,
                        fontSize = 28.sp,
                    )
                }

                Spacer(Modifier.width(16.dp))

                Column {
                    Text(
                        text = "Badge Unlocked!",
                        color = ZfTealLight,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = event.badgeName,
                        color = ZfZinc100,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }
    }
}

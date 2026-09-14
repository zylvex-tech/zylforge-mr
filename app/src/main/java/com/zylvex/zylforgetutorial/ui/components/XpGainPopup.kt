package com.zylvex.zylforgetutorial.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.domain.education.ContentLevel
import com.zylvex.zylforgetutorial.domain.education.XpGainEvent
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTealLight
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950
import kotlinx.coroutines.delay

/**
 * Floating XP gain popup that animates upward and fades out.
 *
 * Shows XP amount and source with a glowing effect.
 * Auto-dismisses after 2 seconds.
 */
@Composable
fun XpGainPopup(
    xpGainEvent: XpGainEvent?,
    onDismiss: () -> Unit,
) {
    var isVisible by remember { mutableStateOf(false) }

    LaunchedEffect(xpGainEvent) {
        if (xpGainEvent != null) {
            isVisible = true
            delay(2000)
            isVisible = false
            delay(300)
            onDismiss()
        }
    }

    AnimatedVisibility(
        visible = isVisible && xpGainEvent != null,
        enter = fadeIn(tween(300)) + slideInVertically(tween(500)) { it / 2 },
        exit = fadeOut(tween(300)) + slideOutVertically(tween(300)) { -it / 2 },
    ) {
        xpGainEvent?.let { event ->
            XpGainContent(event)
        }
    }
}

@Composable
private fun XpGainContent(event: XpGainEvent) {
    val infiniteTransition = rememberInfiniteTransition(label = "xpGlow")
    val glowAlpha by infiniteTransition.animateFloat(
        initialValue = 0.3f,
        targetValue = 0.8f,
        animationSpec = infiniteRepeatable(
            animation = tween(1000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "glowAlpha",
    )

    val scale by animateFloatAsState(
        targetValue = if (true) 1.1f else 1.0f,
        animationSpec = tween(300),
        label = "scale",
    )

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 32.dp),
        contentAlignment = Alignment.Center,
    ) {
        Box(
            modifier = Modifier
                .clip(RoundedCornerShape(16.dp))
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            ZfTeal.copy(alpha = glowAlpha * 0.3f),
                            ZfTealDark.copy(alpha = glowAlpha * 0.2f),
                        )
                    )
                )
                .padding(16.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    imageVector = Icons.Filled.AutoAwesome,
                    contentDescription = null,
                    tint = ZfTealLight,
                    modifier = Modifier.size(24.dp),
                )
                Spacer(Modifier.width(12.dp))
                Column {
                    Text(
                        text = "+${event.amount} XP",
                        color = ZfTealLight,
                        fontSize = 24.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = getGainSourceText(event),
                        color = ZfTeal,
                        fontSize = 14.sp,
                    )
                }
            }
        }
    }
}

private fun getGainSourceText(event: XpGainEvent): String {
    return when {
        event.source.startsWith("question") -> "Question correct!"
        event.source.startsWith("lesson") -> "Lesson completed!"
        event.source.startsWith("exercise") -> "Exercise completed!"
        event.source.startsWith("course") -> "Course completed!"
        event.source.startsWith("streak") -> "Streak bonus!"
        else -> event.source
    }
}

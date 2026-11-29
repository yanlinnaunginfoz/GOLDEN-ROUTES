package com.goldenroutes.nativeapp

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp

/**
 * Lightweight native 2D character portrait. This is an animated placeholder,
 * not a 3D model; the separate 3D asset/rendering stage remains future work.
 */
@Composable
internal fun CharacterPortrait(characterIndex: Int, modifier: Modifier = Modifier) {
    val transition = rememberInfiniteTransition(label = "character-idle")
    val bob = transition.animateFloat(
        initialValue = -2.5f,
        targetValue = 2.5f,
        animationSpec = infiniteRepeatable(tween(1200), repeatMode = RepeatMode.Reverse),
        label = "idle-bob"
    )
    val clothes = when (characterIndex) {
        0 -> Color(0xFFB64F62)
        1 -> Color(0xFF397A91)
        else -> Color(0xFF638B58)
    }
    val hair = when (characterIndex) {
        0 -> Color(0xFF25202A)
        1 -> Color(0xFF30271F)
        else -> Color(0xFF39302B)
    }
    Canvas(modifier.width(104.dp).height(124.dp)) {
        val cx = size.width / 2f
        val shift = bob.value * density
        val headRadius = size.width * 0.205f
        val headCenter = Offset(cx, size.height * 0.31f + shift)
        // shoulders and torso
        drawRoundRect(
            color = clothes,
            topLeft = Offset(size.width * 0.20f, size.height * 0.57f + shift),
            size = Size(size.width * 0.60f, size.height * 0.39f),
            cornerRadius = androidx.compose.ui.geometry.CornerRadius(24f * density)
        )
        // neck and face
        drawRoundRect(
            color = Color(0xFFE4B18D),
            topLeft = Offset(cx - 7f * density, size.height * 0.45f + shift),
            size = Size(14f * density, 17f * density),
            cornerRadius = androidx.compose.ui.geometry.CornerRadius(5f * density)
        )
        drawCircle(Color(0xFFEBC09D), headRadius, headCenter)
        // hair cap and side locks
        drawArc(
            color = hair,
            startAngle = 180f,
            sweepAngle = 180f,
            useCenter = true,
            topLeft = Offset(headCenter.x - headRadius, headCenter.y - headRadius * 0.96f),
            size = Size(headRadius * 2f, headRadius * 1.65f)
        )
        drawCircle(hair, headRadius * 0.22f, Offset(headCenter.x - headRadius * 0.82f, headCenter.y + 1f * density))
        drawCircle(hair, headRadius * 0.22f, Offset(headCenter.x + headRadius * 0.82f, headCenter.y + 1f * density))
        // eyes and a friendly smile
        val eyeY = headCenter.y + 1f * density
        drawCircle(Color(0xFF332A28), 1.7f * density, Offset(cx - 7f * density, eyeY))
        drawCircle(Color(0xFF332A28), 1.7f * density, Offset(cx + 7f * density, eyeY))
        drawArc(
            color = Color(0xFF9C4E4E),
            startAngle = 15f,
            sweepAngle = 150f,
            useCenter = false,
            topLeft = Offset(cx - 7f * density, headCenter.y + 5f * density),
            size = Size(14f * density, 8f * density),
            style = Stroke(width = 1.5f * density)
        )
        // subtle outfit detail
        drawCircle(Color(0xFFFFD27A), 3f * density, Offset(cx, size.height * 0.68f + shift))
    }
}

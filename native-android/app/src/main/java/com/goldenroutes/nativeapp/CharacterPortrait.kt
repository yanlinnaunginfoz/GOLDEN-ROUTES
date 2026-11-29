package com.goldenroutes.nativeapp

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp

/** Original, lightweight 2D illustrated Myanmar NPC with a subtle idle animation. */
@Composable
internal fun CharacterPortrait(characterIndex: Int, modifier: Modifier = Modifier) {
    val transition = rememberInfiniteTransition(label = "npc-idle")
    val bob = transition.animateFloat(
        initialValue = -1.5f,
        targetValue = 1.5f,
        animationSpec = infiniteRepeatable(tween(1400), repeatMode = RepeatMode.Reverse),
        label = "npc-bob"
    )
    val blink = transition.animateFloat(
        initialValue = 1f,
        targetValue = 0.12f,
        animationSpec = infiniteRepeatable(
            animation = tween(110, delayMillis = 2600),
            repeatMode = RepeatMode.Reverse
        ),
        label = "npc-blink"
    )
    val skin = when (characterIndex) {
        0 -> Color(0xFFE7B995)
        1 -> Color(0xFFDCA982)
        else -> Color(0xFFD7A47F)
    }
    val shirt = when (characterIndex) {
        0 -> Color(0xFFB64F62)
        1 -> Color(0xFF397A91)
        else -> Color(0xFF638B58)
    }
    val longyi = when (characterIndex) {
        0 -> Color(0xFF72517E)
        1 -> Color(0xFF554C43)
        else -> Color(0xFF80634C)
    }
    val hair = when (characterIndex) {
        0 -> Color(0xFF28212A)
        1 -> Color(0xFF30271F)
        else -> Color(0xFF39302B)
    }
    val accent = Color(0xFFFFD27A)

    Canvas(modifier = modifier) {
        val unit = size.minDimension / 180f
        val cx = size.width / 2f
        val bobY = bob.value * unit
        fun p(x: Float, y: Float) = Offset(cx + x * unit, y * unit + bobY)
        fun rect(left: Float, top: Float, right: Float, bottom: Float) =
            Offset(cx + left * unit, top * unit + bobY) to
                Size((right - left) * unit, (bottom - top) * unit)

        // Longyi and feet
        val skirt = rect(-34f, 119f, 34f, 163f)
        drawRoundRect(longyi, skirt.first, skirt.second, CornerRadius(10f * unit))
        drawLine(accent.copy(alpha = .75f), p(-29f, 127f), p(29f, 127f), 2f * unit)
        drawRoundRect(Color(0xFF3D4148), rect(-31f, 158f, -5f, 174f).first,
            rect(-31f, 158f, -5f, 174f).second, CornerRadius(5f * unit))
        drawRoundRect(Color(0xFF3D4148), rect(5f, 158f, 31f, 174f).first,
            rect(5f, 158f, 31f, 174f).second, CornerRadius(5f * unit))

        // Arms behind the torso
        drawRoundRect(skin, rect(-49f, 75f, -30f, 124f).first,
            rect(-49f, 75f, -30f, 124f).second, CornerRadius(10f * unit))
        drawRoundRect(skin, rect(30f, 75f, 49f, 124f).first,
            rect(30f, 75f, 49f, 124f).second, CornerRadius(10f * unit))

        // Shirt, collar and longyi waistband
        drawRoundRect(shirt, rect(-39f, 68f, 39f, 126f).first,
            rect(-39f, 68f, 39f, 126f).second, CornerRadius(15f * unit))
        drawRoundRect(skin, rect(-10f, 54f, 10f, 77f).first,
            rect(-10f, 54f, 10f, 77f).second, CornerRadius(5f * unit))
        drawLine(accent, p(-14f, 79f), p(14f, 79f), 2f * unit)
        drawCircle(accent, 4f * unit, p(20f, 88f))
        drawRoundRect(longyi, rect(-34f, 119f, 34f, 129f).first,
            rect(-34f, 119f, 34f, 129f).second, CornerRadius(4f * unit))

        // Face, ears and hair
        drawCircle(skin, 6f * unit, p(-25f, 40f))
        drawCircle(skin, 6f * unit, p(25f, 40f))
        drawRoundRect(skin, rect(-23f, 15f, 23f, 61f).first,
            rect(-23f, 15f, 23f, 61f).second, CornerRadius(17f * unit))
        drawArc(hair, 180f, 180f, true,
            Offset(cx - 24f * unit, 10f * unit + bobY),
            Size(48f * unit, 37f * unit))
        drawRoundRect(hair, rect(-23f, 29f, -17f, 50f).first,
            rect(-23f, 29f, -17f, 50f).second, CornerRadius(4f * unit))
        drawRoundRect(hair, rect(17f, 29f, 23f, 50f).first,
            rect(17f, 29f, 23f, 50f).second, CornerRadius(4f * unit))
        if (characterIndex == 2) {
            drawCircle(hair, 10f * unit, p(0f, 14f))
            drawCircle(accent, 3f * unit, p(0f, 14f))
        } else if (characterIndex == 1) {
            drawRoundRect(hair, rect(-13f, 4f, 13f, 17f).first,
                rect(-13f, 4f, 13f, 17f).second, CornerRadius(6f * unit))
        }

        // Eyes, nose and smile
        val eyeHeight = 39f + (1f - blink.value) * 2f
        drawLine(Color(0xFF342A27), p(-12f, eyeHeight), p(-7f, eyeHeight), 2f * unit)
        drawLine(Color(0xFF342A27), p(7f, eyeHeight), p(12f, eyeHeight), 2f * unit)
        drawCircle(Color(0xFFB77B66), 1.5f * unit, p(0f, 45f))
        drawArc(Color(0xFF9D5552), 15f, 150f, false,
            Offset(cx - 7f * unit, 45f * unit + bobY),
            Size(14f * unit, 8f * unit), style = Stroke(1.5f * unit))
    }
}

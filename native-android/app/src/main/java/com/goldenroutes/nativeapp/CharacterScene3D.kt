package com.goldenroutes.nativeapp

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/**
 * Compatibility wrapper retained for older call sites.
 * Character presentation is now entirely native 2D Compose; no 3D renderer.
 */
@Composable
internal fun CharacterScene3D(modelAsset: String, modifier: Modifier = Modifier) {
    val index = when {
        modelAsset.contains("mae_thazin") -> 0
        modelAsset.contains("ko_aung_khant") -> 1
        else -> 2
    }
    CharacterPortrait(characterIndex = index, modifier = modifier)
}

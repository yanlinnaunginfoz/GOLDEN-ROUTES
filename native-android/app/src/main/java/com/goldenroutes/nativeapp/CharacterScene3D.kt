package com.goldenroutes.nativeapp

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import io.github.sceneview.math.Position
import io.github.sceneview.SceneView
import io.github.sceneview.rememberModelInstance

/**
 * Native Filament renderer for the original, bundled Myanmar NPC GLB models.
 * Model paths are generated reproducibly by tools/generate_npc_glb.py.
 */
@Composable
internal fun CharacterScene3D(
    modelAsset: String,
    modifier: Modifier = Modifier
) {
    SceneView(modifier = modifier) {
        rememberModelInstance(modelLoader, modelAsset)?.let { instance ->
            ModelNode(
                modelInstance = instance,
                scaleToUnits = 1.8f,
                centerOrigin = Position(0f, 0f, 0f),
                autoAnimate = false
            )
        }
    }
}

package com.goldenroutes.nativeapp

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import io.github.sceneview.SceneView
import io.github.sceneview.rememberModelInstance

/**
 * Native Filament/SceneView renderer for bundled GLB character assets.
 *
 * The caller must pass an app-local asset path such as
 * "models/mae_thazin.glb". Keep CharacterPortrait as the graceful 2D
 * fallback until all production character assets are present and verified.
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
                scaleToUnits = 1.0f,
                autoAnimate = true
            )
        }
    }
}

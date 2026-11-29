# GOLDEN ROUTES — Native 3D Character Assets

## Renderer and assets

The Android app uses SceneView 4.18.0 (Filament) inside Jetpack Compose. It is a native Android rendering surface and does not use WebView.

The reproducible asset generator is `tools/generate_npc_glb.py`. The native Android workflow runs it before Gradle, generating these bundled glTF 2.0 binary models:

- `app/src/main/assets/models/mae_thazin.glb` — မေသဇင်
- `app/src/main/assets/models/ko_aung_khant.glb` — ကိုအောင်ခန့်
- `app/src/main/assets/models/daw_khin_yi.glb` — ဒေါ်ခင်ရီ

The models are original low-poly, static 3D character meshes with distinct Myanmar-inspired clothing palettes and accessories. They are not rigged and do not yet contain skeletal idle/walk animations. The renderer therefore keeps animation playback disabled. They can be replaced by higher-detail, rigged GLB production models later without changing the NPC screen contract.

## Automated asset checks

`tools/test_npc_glb.py` validates the generated files as GLB 2.0 containers before Android compilation. It checks chunk headers and lengths, glTF structure, mesh/material presence, buffer bounds, vertex/index consistency, finite coordinates, accessor bounds and distinct NPC palettes. The native workflow runs this check after model generation, and is triggered by changes to either the Android project or the model generator/tests.

## Integration and verification

- [x] Native SceneView/Filament dependency on the AGP 8 / Kotlin 2.2 / Java 17 compatible 4.18.0 release.
- [x] Reproducible Python standard-library GLB generator (no third-party Python dependency).
- [x] Separate original GLB models for all three Myanmar NPCs.
- [x] NPC cards load the corresponding GLB in a native SceneView viewport.
- [x] Automated structural validation of all generated GLB assets in CI.
- [ ] Verify rendering, camera framing, touch/orbit behavior, memory use and performance on a physical Android device.
- [ ] Upgrade the static meshes to rigged models with idle and dialogue gestures.

SceneView 4.18.0 is intentionally used with the existing AGP 8 toolchain. Newer SceneView 4.7x releases require a newer Android/Kotlin/JDK toolchain and must not be substituted without upgrading the project toolchain.

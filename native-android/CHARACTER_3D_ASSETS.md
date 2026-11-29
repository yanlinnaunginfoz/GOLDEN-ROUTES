# GOLDEN ROUTES — Native 3D Character Assets

## Renderer

The Android app now includes SceneView 4.18.0, a Jetpack Compose + Filament renderer. It is a native Android rendering surface; it does not use WebView. The integration entry point is `CharacterScene3D.kt`.

This project deliberately stays on the AGP 8 / Kotlin 2.2 / Java 17 toolchain for this first integration. SceneView 4.18.0 is the compatible 4.x release for that toolchain. Do not upgrade to SceneView 4.6x without also upgrading to compileSdk 37, AGP 9.4+, Kotlin 2.3+, and JDK/JVM 21.

## Required bundled assets

Place optimized, self-contained GLB files here:

- `app/src/main/assets/models/mae_thazin.glb` — မေသဇင်
- `app/src/main/assets/models/ko_aung_khant.glb` — ကိုအောင်ခန့်
- `app/src/main/assets/models/daw_khin_yi.glb` — ဒေါ်ခင်ရီ

Requirements:

- GLB/glTF 2.0; prefer one self-contained GLB per character.
- Include a humanoid mesh, PBR materials, and at least one looping idle animation.
- Neutral standing pose, feet at ground origin, forward-facing +Z.
- Apply transforms before export; target approximately 1.6–1.8 metres tall.
- Keep each model reasonably optimized for mid-range Android devices; target under 8 MB per GLB.
- Use original or commercially redistributable assets and record the source/license beside the asset.

## Integration status

- [x] Add native SceneView/Filament dependency and Compose renderer entry point.
- [x] Keep the existing Canvas portrait as a safe fallback during asset production.
- [ ] Create and review the three original Myanmar NPC GLB assets.
- [ ] Add the GLBs to the assets folder and connect the renderer to the NPC cards.
- [ ] Verify animation, touch/orbit behavior, memory use, and APK size on a physical Android device.

The 3D renderer integration is groundwork only until the three GLB files are supplied and verified. The existing visible NPC portraits remain 2D for now.

# GOLDEN ROUTES — Native 2D Game

GOLDEN ROUTES is moving to a focused native 2D presentation. The Android client uses Kotlin, Jetpack Compose and Material 3. It does not use WebView, SceneView or a 3D rendering dependency.

## 2D character presentation

The three Myanmar NPCs are drawn as original vector-style 2D illustrations directly on Compose Canvas. The portraits include distinct clothing and hair palettes, face details, longyi, and subtle idle/breathing motion. This keeps the app lightweight and avoids the black model viewport shown by the earlier experimental 3D stage.

## Existing game systems

- Six Myanmar trading hubs and six tradable goods.
- Myanmar kyat wallet and city-specific game prices.
- Weighted average purchase cost basis and realized profit/loss.
- Inventory value and unrealized profit/loss.
- Delivery missions, travel costs, NPC dialogue and trust.
- SharedPreferences save/load and save normalization.
- Native Android UI; no embedded web page.

## Next production work

- Add a dedicated 2D gameplay scene with tappable location map, player avatar and visible route progress.
- Add sprite-sheet character animations for walk, idle, talk and delivery.
- Add richer market/shop scenes, item illustrations, sound and haptics.
- Add save migration tests and device-size/accessibility checks.
- Test the release build and gameplay on physical Android devices.

The 2D portraits are native vector illustrations, not imported photographs. Current city prices and travel fares are game-balance values, not live market prices or real transport fares.

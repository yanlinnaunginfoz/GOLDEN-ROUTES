# GOLDEN ROUTES — Release Readiness Checklist

This checklist separates automated checks from manual playtesting. Do not call the game release-ready until all required items are verified.

## Automated
- [x] TypeScript project build (npm run build) passes in GitHub Actions.
- [x] Production bundle is uploaded as a workflow artifact.
- [x] PWA manifest, app icon, and offline service worker are present.
- [x] Automated unit tests cover market goods and pricing, average-cost profit accounting, save migration, cargo capacity/load/unload and malformed save-state guards, business finance settlement, campaign progression, deterministic rival simulation, warehouse delivery, recurring logistics, and invalid-input guards.
- [ ] Browser smoke tests cover all screens and critical actions (requires deployed/browser session).
- [ ] Lighthouse/PWA audit completed on a deployed HTTPS build.
- [ ] Capacitor Android debug APK workflow completes and artifact is downloadable (CI verification pending).

## Manual gameplay
- [ ] Create a trader profile in each of the three save slots.
- [ ] Export and import a save; confirm all profile, market (including migrated average cost), fleet, business, campaign, and rival state survives.
- [ ] Buy and sell every good in all six cities; confirm price and event calculations.
- [ ] Load cargo to capacity, reject excess loading, unload, travel, and sell after arrival.
- [ ] Purchase, upgrade, repair, and switch each vehicle type.
- [ ] Establish, upgrade, staff, dismiss staff, advance days, and withdraw business treasury.
- [ ] Complete all eight campaign chapters and verify Free Trading unlock.
- [ ] Advance multiple days and verify rival standings persist and change.
- [ ] Test on a narrow Android screen and a desktop browser.
- [ ] Install the PWA, load once online, then verify the app shell starts offline.
- [ ] Install the debug APK on an Android device and verify app launch, save persistence, and touch controls.

## Remaining before a full public release
- [ ] Replace emoji placeholders with original character and vehicle artwork.
- [ ] Add richer character dialogue scenes, music, sound effects, and accessibility settings.
- [ ] Improve rival AI to trade individual goods and react to market supply/demand.
- [ ] Add vehicle-specific cargo restrictions and route/mode restrictions.
- [ ] Complete full economy balancing and cross-system anti-exploit playthroughs.
- [ ] Package and verify a native Android build.
- [ ] Design and implement online multiplayer only after offline play is stable.

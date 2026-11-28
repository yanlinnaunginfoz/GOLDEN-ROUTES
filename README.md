# GOLDEN ROUTES
## The Myanmar Trading Adventure

An offline-first trading adventure prototype with fictionalized gameplay market hubs inspired by Myanmar.

## Current prototype — Phase 9
- React + TypeScript + Vite application shell
- Phaser 3 interactive stylized trade-network map
- Six selectable cities: Yangon, Mandalay, Bagan, Pathein, Taunggyi, Mawlamyine
- Trader/company identity and browser-local save
- 20 fictional game goods, city-specific market prices, buy/sell and inventory
- Three selectable transport modes: cargo boat, cargo truck, cargo train
- Route quote estimates for game distance, journey duration, fare, and carrying capacity
- Journey dispatch deducts fare, plays an animated travel scene, updates current city on arrival, and reports a seeded journey event
- Save version 8 provides three independent offline save slots, migrates the previous single-profile save into slot 1, and supports JSON export/import backups
- Each slot stores trader/company identity, market, fleet, cargo, business, campaign progress, visited cities, and world day in this browser
- Starter cargo truck is owned from the beginning; boat and train can be purchased in the garage
- Garage supports active vehicle selection and one-unit cargo loading/unloading with capacity checks
- Vehicle condition decreases after journeys; garage repairs restore condition for a coin cost, and zero-condition vehicles cannot dispatch
- Vehicle upgrades increase cargo capacity through five levels
- Company management: five business types, levels 1–5, employee roles, salaries, hiring fees, staff dismissal, and daily income/expense settlement
- Manual world-day progression updates business treasury, tracks operating deficits, and stores the current day in the selected save slot
- Positive company treasury funds can be withdrawn into the player's trading wallet
- Eight-chapter story campaign with mentor dialogue, objectives, chapter rewards, progress tracking, and Free Trading unlock
- Visited cities and campaign progress are saved independently in each offline slot
- City market quotes vary by in-game day using repeatable seeded price movement
- Rotating city/category market events add demand bonuses and are applied consistently to buy/sell quotes
- Offline rival traders simulate daily profit/loss, reputation, trade volume, and city movement; rival standings are viewable in-game

## Install on Android / use offline
- Deploy the built site over HTTPS, open it in Chrome on Android, then choose Install app / Add to Home screen from the browser menu.
- The service worker caches the app shell and same-origin game assets after the first successful online load. The first visit still requires internet.
- Save slots remain in browser storage on that device; uninstalling or clearing site data may remove saves. Export/backup is planned.

## Run locally
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
npm run preview
```

## Gameplay notes and limitations
- All prices, demand multipliers, route distances, speeds, costs, and journey times are fictional game-balance values, not real-world market or transport information.
- The map is a stylized gameplay illustration, not a navigational map or statement of real transport availability.
- Vehicle purchase prices, capacities, and condition are fictional gameplay balance values. Repair, upgrades, vehicle-specific cargo bays, and mode-specific route restrictions are future work.
- Journey event selection is deterministic for repeatable prototype behavior; weather simulation and persistent world-time progression are future work.
- Save data is stored in this browser only. Clearing browser data or using another browser/device can remove it. Cloud backup and cross-device sync are future work.
- Online multiplayer, animated journeys, full quest dialogue scenes, and native Android APK packaging are not implemented yet. The web app can be installed as a PWA.

## Roadmap
1. Rival AI traders, richer narrative scenes, rival goods-level trading behavior, and player-driven market shocks
2. Save export/import, vehicle upgrades, vehicle-specific cargo bays, and journey animation
3. Balance and exploit testing for trading, business income, and vehicle economy
4. Mobile UI polish, accessibility, and offline asset packaging
5. Evaluate online features after the offline core is stable

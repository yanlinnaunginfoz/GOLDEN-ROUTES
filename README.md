# GOLDEN ROUTES
## The Myanmar Trading Adventure

An offline-first trading adventure prototype with fictionalized gameplay market hubs inspired by Myanmar.

## Current prototype — Phase 6
- React + TypeScript + Vite application shell
- Phaser 3 interactive stylized trade-network map
- Six selectable cities: Yangon, Mandalay, Bagan, Pathein, Taunggyi, Mawlamyine
- Trader/company identity and browser-local save
- 20 fictional game goods, city-specific market prices, buy/sell and inventory
- Three selectable transport modes: cargo boat, cargo truck, cargo train
- Route quote estimates for game distance, journey duration, fare, and carrying capacity
- Journey dispatch deducts fare, updates current city, and reports a seeded journey event
- Save version 6 provides three independent offline save slots and migrates the previous single-profile save into slot 1
- Each slot stores trader/company identity, market, fleet, cargo, and current city in this browser
- Starter cargo truck is owned from the beginning; boat and train can be purchased in the garage
- Garage supports active vehicle selection and one-unit cargo loading/unloading with capacity checks
- Vehicle condition decreases after journeys; garage repairs restore condition for a coin cost, and zero-condition vehicles cannot dispatch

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
- Save data is stored in this browser only. Clearing browser data or using another browser/device can remove it. Multiple save slots and export/backup are future work.
- Online multiplayer, story campaign, and business management are not implemented yet.

## Roadmap
1. Save export/import, vehicle upgrades, vehicle-specific cargo bays, and journey animation/events
2. Versioned multiple save slots and story campaign
3. Warehouses, trading posts, workshops, and business management
4. Balance testing and automated production build checks
5. Evaluate online features after the offline core is stable

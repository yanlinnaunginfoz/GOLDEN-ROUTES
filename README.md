# GOLDEN ROUTES
## The Myanmar Trading Adventure

An offline-first trading adventure prototype with fictionalized gameplay market hubs inspired by Myanmar.

## Current prototype — Phase 4
- React + TypeScript + Vite application shell
- Phaser 3 interactive stylized trade-network map
- Six selectable cities: Yangon, Mandalay, Bagan, Pathein, Taunggyi, Mawlamyine
- Trader/company identity and browser-local save
- 20 fictional game goods, city-specific market prices, buy/sell and inventory
- Three selectable transport modes: cargo boat, cargo truck, cargo train
- Route quote estimates for game distance, journey duration, fare, and carrying capacity
- Journey dispatch deducts fare, updates current city, and reports a seeded journey event
- Save version 3 stores current city and market state in this browser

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
- Boat, truck, and train are currently transport choices in the prototype; cargo capacity is displayed but cargo loading, owned vehicles, and route-specific mode restrictions are not implemented.
- Journey event selection is deterministic for repeatable prototype behavior; weather simulation and persistent world-time progression are future work.
- Save data is stored in this browser only. Clearing browser data or using another browser/device can remove it. Multiple save slots and export/backup are future work.
- Online multiplayer, story campaign, and business management are not implemented yet.

## Roadmap
1. Cargo loading, vehicle ownership, upgrades, and journey animation/events
2. Versioned multiple save slots and story campaign
3. Warehouses, trading posts, workshops, and business management
4. Balance testing and automated production build checks
5. Evaluate online features after the offline core is stable

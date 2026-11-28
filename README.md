# GOLDEN ROUTES
## The Myanmar Trading Adventure

An offline-first trading adventure prototype with fictionalized gameplay market hubs inspired by Myanmar.

## Current prototype — Phase 3
- React + TypeScript + Vite application shell
- Phaser 3 interactive stylized trade-network map
- Six selectable cities: Yangon, Mandalay, Bagan, Pathein, Taunggyi, Mawlamyine
- Animated route line and boat marker from Yangon to the selected city
- Trader and company identity setup
- 20 fictional game goods across Food, Agriculture, Handicrafts, Machinery, and Luxury categories
- City-specific buy/sell price differences for trade opportunities
- Buy and sell one unit at a time
- Wallet, inventory counts, transaction counter, and approximate realized profit
- Version 2 browser-local save data with profile, selected city, wallet, inventory, and trade stats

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
- All prices and city demand multipliers are fictional game-balance values, not current real-world market prices.
- City specialities are gameplay themes, not verified statements about current trade availability.
- The map is a stylized gameplay illustration, not a navigational map. The route animation does not calculate real distance, travel time, fares, fuel, or transport availability.
- Trading is currently local to the selected city screen; goods remain in the player's shared inventory and can be sold in another city to explore price differences.
- Save data is stored in this browser only. Clearing browser data, using another browser/device, or uninstalling a packaged app may remove it. Export/backup and multiple save slots are future work.
- The market currently uses stable deterministic quotes for repeatable play; live market fluctuations and time-based events are not implemented.
- Vehicles, actual travel, story missions, business management, and online multiplayer are not implemented yet.

## Roadmap
1. Transport types, route costs, travel time, cargo capacity, and journey events
2. Versioned save slots and story campaign
3. Warehouses, trading posts, workshops, and business management
4. Balance testing and automated production build checks
5. Evaluate online features after the offline core is stable

# GOLDEN ROUTES
## The Myanmar Trading Adventure

An offline-first trading adventure prototype set across six fictionalized gameplay market hubs in Myanmar.

## Current prototype — Phase 2
- React + TypeScript + Vite application shell
- Phaser 3 interactive Myanmar trade-network map
- Six selectable city markers: Yangon, Mandalay, Bagan, Pathein, Taunggyi, Mawlamyine
- Animated route line and boat marker from the Yangon home port to the selected city
- Trader and company name setup
- Browser-local profile persistence, including the selected city
- Responsive destination information panel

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

## Current limitations
- The map is a stylized gameplay illustration, not a navigational or geographically precise map.
- The route animation is a visual prototype; it does not yet calculate distance, travel time, fares, fuel, or road/rail/river availability.
- City specialties are fictional gameplay themes, not live market data.
- Market transactions, vehicles, story missions, and online multiplayer are not implemented yet.
- Save data is currently stored in this browser only. Clearing browser data or changing devices can remove it.

## Roadmap
1. City markets, goods, prices, and trading transactions
2. Transport types, route costs, travel time, and journey events
3. Versioned save slots and story campaign
4. Business management and trading empire
5. Evaluate online features after the offline core is stable

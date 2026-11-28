import { GOODS, cityPrice } from "./economy";
import { marketEventForDay, marketEventMultiplier } from "./marketEvents";

export type RivalTrader = {
  id: string; name: string; company: string; wallet: number; reputation: number;
  currentCity: string; trades: number; inventory?: Record<string, number>;
  goodsBought?: number; goodsSold?: number; lastTrade?: string;
};
export type RivalMarketActivity = { day: number; city: string; goodId: string; action: "buy" | "sell"; quantity: number };
export type RivalState = { traders: RivalTrader[]; lastSimulatedDay: number; activity?: RivalMarketActivity[] };

export const INITIAL_RIVALS: RivalState = {
  lastSimulatedDay: 1, activity: [],
  traders: [
    { id: "ko-zaw-min", name: "Ko Zaw Min", company: "Golden Peacock Trading", wallet: 14500, reputation: 12, currentCity: "Mandalay", trades: 0, inventory: {} },
    { id: "daw-hnin-ei", name: "Daw Hnin Ei", company: "Irrawaddy Merchants", wallet: 11800, reputation: 18, currentCity: "Pathein", trades: 0, inventory: {} },
    { id: "min-khant", name: "Min Khant", company: "Highland Star Logistics", wallet: 9200, reputation: 8, currentCity: "Taunggyi", trades: 0, inventory: {} }
  ]
};
const RIVAL_CITIES = ["Yangon", "Mandalay", "Bagan", "Pathein", "Taunggyi", "Mawlamyine"];
const quoteFor = (goodId: string, city: string, day: number) => {
  const good = GOODS.find(item => item.id === goodId);
  if (!good) return 0;
  const event = marketEventForDay(day);
  return Math.max(1, Math.round(cityPrice(good, city, day) * marketEventMultiplier(event, good, city)));
};

/** Recent rival orders nudge only the matching city's matching good, capped at +/-10%. */
export function rivalMarketMultiplier(state: Pick<RivalState, "activity">, goodId: string, city: string, day: number): number {
  const recent = (state.activity ?? []).filter(entry => entry.goodId === goodId && entry.city === city && entry.day <= day && entry.day > day - 7);
  const netUnits = recent.reduce((total, entry) => total + (entry.action === "buy" ? entry.quantity : -entry.quantity), 0);
  return 1 + Math.max(-0.1, Math.min(0.1, netUnits * 0.015));
}

/** Deterministic offline rival trading with a bounded seven-day market activity ledger. */
export function simulateRivalDays(state: RivalState, day: number): RivalState {
  const elapsed = Math.max(0, day - state.lastSimulatedDay);
  if (!elapsed) return state;
  let activity = [...(state.activity ?? [])].filter(entry => entry.day > day - 6 && entry.day <= day);
  const traders = state.traders.map((savedTrader, index) => {
    let trader: RivalTrader = {
      ...savedTrader, inventory: { ...(savedTrader.inventory ?? {}) },
      goodsBought: savedTrader.goodsBought ?? 0, goodsSold: savedTrader.goodsSold ?? 0,
      lastTrade: savedTrader.lastTrade ?? "No recent trade"
    };
    for (let offset = 1; offset <= elapsed; offset++) {
      const currentDay = state.lastSimulatedDay + offset;
      const seed = (currentDay * 9301 + (index + 1) * 49297) % 233280;
      const holdings = GOODS
        .filter(good => (trader.inventory?.[good.id] ?? 0) > 0)
        .map(good => ({ good, price: quoteFor(good.id, trader.currentCity, currentDay) }))
        .filter(item => item.price >= item.good.basePrice * 1.06)
        .sort((a, b) => (b.price / b.good.basePrice) - (a.price / a.good.basePrice));
      const sale = holdings[seed % Math.max(1, holdings.length)];
      if (sale && holdings.length) {
        const quantity = Math.min(trader.inventory?.[sale.good.id] ?? 0, 1 + (seed % 3));
        const revenue = sale.price * quantity;
        trader = {
          ...trader, wallet: trader.wallet + revenue,
          reputation: trader.reputation + (sale.price > sale.good.basePrice * 1.2 ? 2 : 1),
          trades: trader.trades + 1, goodsSold: (trader.goodsSold ?? 0) + quantity,
          inventory: { ...trader.inventory, [sale.good.id]: (trader.inventory?.[sale.good.id] ?? 0) - quantity },
          lastTrade: `Sold ${quantity} ${sale.good.name} in ${trader.currentCity}`
        };
        activity.push({ day: currentDay, city: trader.currentCity, goodId: sale.good.id, action: "sell", quantity });
      } else {
        const affordable = GOODS.map(good => ({ good, price: quoteFor(good.id, trader.currentCity, currentDay) }))
          .filter(item => item.price <= item.good.basePrice * 0.98 && item.price <= trader.wallet)
          .sort((a, b) => (a.price / a.good.basePrice) - (b.price / b.good.basePrice));
        const candidates = affordable.length ? affordable : GOODS
          .map(good => ({ good, price: quoteFor(good.id, trader.currentCity, currentDay) }))
          .filter(item => item.price <= trader.wallet)
          .sort((a, b) => (a.price / a.good.basePrice) - (b.price / b.good.basePrice));
        const purchase = candidates[seed % Math.max(1, candidates.length)];
        if (purchase && candidates.length) {
          const quantity = Math.min(1 + (seed % 3), Math.floor(trader.wallet / purchase.price), 12 - (trader.inventory?.[purchase.good.id] ?? 0));
          if (quantity > 0) {
            trader = {
              ...trader, wallet: trader.wallet - purchase.price * quantity,
              trades: trader.trades + 1, goodsBought: (trader.goodsBought ?? 0) + quantity,
              inventory: { ...trader.inventory, [purchase.good.id]: (trader.inventory?.[purchase.good.id] ?? 0) + quantity },
              lastTrade: `Bought ${quantity} ${purchase.good.name} in ${trader.currentCity}`
            };
            activity.push({ day: currentDay, city: trader.currentCity, goodId: purchase.good.id, action: "buy", quantity });
          }
        }
      }
      if (currentDay % 2 === 0) {
        const cityIndex = RIVAL_CITIES.indexOf(trader.currentCity);
        trader = { ...trader, currentCity: RIVAL_CITIES[(Math.max(0, cityIndex) + index + 1) % RIVAL_CITIES.length] };
      }
    }
    return trader;
  });
  activity = activity.filter(entry => entry.day > day - 6).slice(-300);
  return { traders, lastSimulatedDay: day, activity };
}

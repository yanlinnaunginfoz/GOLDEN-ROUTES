export type GoodsCategory = "Food" | "Agriculture" | "Handicrafts" | "Machinery" | "Luxury";
export type Good = { id: string; name: string; category: GoodsCategory; basePrice: number; icon: string; demand: Partial<Record<string, number>> };

export const GOODS: Good[] = [
  { id:"rice",name:"Rice Sack",category:"Food",basePrice:120,icon:"🌾",demand:{Pathein:0.72,Yangon:1.12,Mawlamyine:1.08} },
  { id:"fish",name:"Dried Fish",category:"Food",basePrice:180,icon:"🐟",demand:{Mawlamyine:0.72,Mandalay:1.18,Taunggyi:1.12,Dawei:0.82,Sittwe:0.88,Inle:1.08} },
  { id:"tea-leaf",name:"Tea Leaves",category:"Agriculture",basePrice:240,icon:"🍃",demand:{Taunggyi:0.7,Yangon:1.2,Pathein:1.08,Inle:0.82,Dawei:1.08} },
  { id:"coffee",name:"Coffee Beans",category:"Agriculture",basePrice:310,icon:"☕",demand:{Taunggyi:0.72,Yangon:1.18,Mandalay:1.12,Inle:0.84} },
  { id:"mango",name:"Dried Mango",category:"Food",basePrice:160,icon:"🥭",demand:{Mandalay:0.82,Yangon:1.16,Mawlamyine:1.1} },
  { id:"sesame",name:"Sesame Seeds",category:"Agriculture",basePrice:210,icon:"🌱",demand:{Bagan:0.78,Yangon:1.15,Pathein:1.08,Dawei:0.86,Sittwe:0.9,Inle:1.08} },
  { id:"lacquer",name:"Lacquerware",category:"Handicrafts",basePrice:520,icon:"🏺",demand:{Bagan:0.68,Yangon:1.22,Mandalay:1.08} },
  { id:"umbrella",name:"Pathein Umbrella",category:"Handicrafts",basePrice:390,icon:"☂️",demand:{Pathein:0.7,Yangon:1.2,Taunggyi:1.12} },
  { id:"silk",name:"Silk Fabric",category:"Handicrafts",basePrice:650,icon:"🧵",demand:{Mandalay:0.72,Yangon:1.18,Mawlamyine:1.1} },
  { id:"puppet",name:"Wooden Puppet",category:"Handicrafts",basePrice:460,icon:"🎭",demand:{Mandalay:0.78,Bagan:1.08,Yangon:1.16} },
  { id:"pottery",name:"Clay Pottery",category:"Handicrafts",basePrice:230,icon:"🏺",demand:{Bagan:0.76,Taunggyi:1.12,Yangon:1.08} },
  { id:"silver",name:"Silverware",category:"Luxury",basePrice:880,icon:"🥈",demand:{Mandalay:0.82,Yangon:1.18,Taunggyi:1.12} },
  { id:"jade",name:"Jade Ornament",category:"Luxury",basePrice:1250,icon:"💎",demand:{Mandalay:0.85,Yangon:1.2,Mawlamyine:1.1} },
  { id:"rubber",name:"Raw Rubber",category:"Agriculture",basePrice:340,icon:"🟤",demand:{Mawlamyine:0.72,Yangon:1.16,Mandalay:1.12,Dawei:0.78,Sittwe:0.86,Inle:1.1} },
  { id:"wood",name:"Teak Planks",category:"Agriculture",basePrice:570,icon:"🪵",demand:{Mawlamyine:0.9,Yangon:1.2,Pathein:1.12} },
  { id:"spice",name:"Mountain Spices",category:"Food",basePrice:280,icon:"🌶️",demand:{Taunggyi:0.72,Yangon:1.18,Pathein:1.1,Inle:0.8,Dawei:1.08,Sittwe:1.12} },
  { id:"fabric",name:"Cotton Fabric",category:"Handicrafts",basePrice:300,icon:"🧶",demand:{Yangon:0.92,Mandalay:1.12,Bagan:1.08} },
  { id:"tools",name:"Farm Tools",category:"Machinery",basePrice:740,icon:"🛠️",demand:{Yangon:0.92,Pathein:1.16,Taunggyi:1.12} },
  { id:"radio",name:"Portable Radio",category:"Machinery",basePrice:980,icon:"📻",demand:{Yangon:0.9,Taunggyi:1.18,Bagan:1.14} },
  { id:"lantern",name:"Brass Lantern",category:"Luxury",basePrice:430,icon:"🏮",demand:{Bagan:0.82,Mandalay:1.12,Yangon:1.08} }
];

export type MarketTransaction = { id: string; day: number; city: string; goodId: string; goodName: string; action: "buy" | "sell"; quantity: number; unitPrice: number; total: number; walletAfter: number };

export type MarketState = {
  wallet: number;
  inventory: Record<string, number>;
  totalProfit: number;
  transactions: number;
  history?: MarketTransaction[];
  /** Average acquisition price per inventory unit, retained across saves. */
  costBasis?: Record<string, number>;
};

export const INITIAL_MARKET: MarketState = {
  wallet: 10000,
  inventory: { rice: 5, "tea-leaf": 2 },
  totalProfit: 0,
  transactions: 0,
  costBasis: { rice: 120, "tea-leaf": 240 }
};

/** Adds a completed player trade while keeping the save history bounded. */
export function recordMarketTransaction(state: MarketState, entry: MarketTransaction): MarketState {
  return {
    ...state,
    transactions: state.transactions + 1,
    history: [entry, ...(state.history ?? [])].slice(0, 100)
  };
}

export function cityPrice(good: Good, city: string, day = 1): number {
  const local = good.demand[city] ?? 1;
  // Stable daily variation: same city/good/day always produces the same quote.
  const seed = [...(good.id + city)].reduce((sum, char) => sum + char.charCodeAt(0), day * 17);
  const variation = 0.94 + ((seed * 9301 + 49297) % 1000) / 1000 * 0.12;
  return Math.max(1, Math.round(good.basePrice * local * variation));
}

/** Weighted-average unit acquisition price after a purchase. */
export function applyPurchaseCostBasis(state: MarketState, goodId: string, quantity: number, unitPrice: number): MarketState {
  if (!goodId || !Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(unitPrice) || unitPrice < 0) return state;
  const units = quantity;
  if (units <= 0 || !Number.isSafeInteger(units)) return state;
  const oldQuantity = Math.max(0, Math.floor(state.inventory[goodId] ?? 0));
  const oldBasis = state.costBasis?.[goodId] ?? GOODS.find(g => g.id === goodId)?.basePrice ?? unitPrice;
  const nextQuantity = oldQuantity + units;
  if (!Number.isSafeInteger(nextQuantity) || nextQuantity <= 0 || !Number.isFinite(oldBasis) || oldBasis < 0) return state;
  const average = ((oldQuantity * oldBasis) + (units * unitPrice)) / nextQuantity;
  if (!Number.isFinite(average)) return state;
  return { ...state, costBasis: { ...(state.costBasis ?? {}), [goodId]: average } };
}

/** Decrements inventory on sale and removes stale cost basis when stock is exhausted. */
export function applySaleCostBasis(state: MarketState, goodId: string, quantity: number): MarketState {
  if (!goodId || !Number.isSafeInteger(quantity) || quantity <= 0) return state;
  const units = quantity;
  if (units <= 0) return state;
  const owned = Math.max(0, Math.floor(state.inventory?.[goodId] ?? 0));
  if (units > owned) return state;
  const remaining = owned - units;
  const inventory = { ...state.inventory, [goodId]: remaining };
  const costBasis = { ...(state.costBasis ?? {}) };
  if (remaining === 0) delete costBasis[goodId];
  return { ...state, inventory, costBasis };
}

/** Realized profit based on weighted-average acquisition cost rather than catalogue price. */
export function saleProfitAtAverageCost(state: MarketState, goodId: string, quantity: number, revenue: number): number {
  if (!goodId || !Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(revenue) || revenue < 0) return 0;
  const average = state.costBasis?.[goodId] ?? GOODS.find(g => g.id === goodId)?.basePrice ?? 0;
  if (!Number.isFinite(average) || average < 0) return 0;
  const cost = average * quantity;
  return Number.isFinite(cost) ? revenue - cost : 0;
}

/** Normalize legacy save market fields; missing cost basis is seeded from the good's base price. */
export function migrateMarketState(input?: Partial<MarketState> | null): MarketState {
  const source = input ?? {};
  const rawInventory = source.inventory && typeof source.inventory === "object" ? source.inventory : INITIAL_MARKET.inventory;
  const inventory: Record<string, number> = {};
  for (const [id, count] of Object.entries(rawInventory)) inventory[id] = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  const rawBasis = source.costBasis && typeof source.costBasis === "object" ? source.costBasis : {};
  const costBasis: Record<string, number> = {};
  for (const [id, count] of Object.entries(inventory)) {
    if (count > 0) {
      const fallback = GOODS.find(g => g.id === id)?.basePrice ?? 0;
      const basis = rawBasis[id];
      costBasis[id] = Number.isFinite(basis) && basis >= 0 ? basis : fallback;
    }
  }
  return {
    ...INITIAL_MARKET,
    ...source,
    wallet: Number.isFinite(source.wallet) ? Math.max(0, source.wallet as number) : INITIAL_MARKET.wallet,
    totalProfit: Number.isFinite(source.totalProfit) ? source.totalProfit as number : 0,
    transactions: Number.isFinite(source.transactions) ? Math.max(0, Math.floor(source.transactions as number)) : 0,
    inventory,
    costBasis,
    history: Array.isArray(source.history) ? source.history.filter((entry): entry is MarketTransaction => !!entry && typeof entry.id === "string" && Number.isFinite(entry.day) && typeof entry.city === "string" && typeof entry.goodId === "string" && typeof entry.goodName === "string" && (entry.action === "buy" || entry.action === "sell") && Number.isFinite(entry.quantity) && entry.quantity > 0 && Number.isFinite(entry.unitPrice) && entry.unitPrice >= 0 && Number.isFinite(entry.total) && entry.total >= 0 && Number.isFinite(entry.walletAfter) && entry.walletAfter >= 0).slice(0, 100) : []
  };
}

/** Formats game currency consistently as Myanmar kyat without decimals. */
export function formatMMK(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return safeAmount.toLocaleString("en-US") + " ကျပ်";
}

/** Current inventory acquisition value, using each good's weighted-average cost basis. */
export function inventoryCostValue(state: MarketState): number {
  return Object.entries(state.inventory ?? {}).reduce((total, [id, quantity]) => {
    const units = Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 0;
    const basis = state.costBasis?.[id] ?? GOODS.find(g => g.id === id)?.basePrice ?? 0;
    return total + units * (Number.isFinite(basis) && basis >= 0 ? basis : 0);
  }, 0);
}

/** Audits the bounded ledger without assuming entries are trustworthy or complete. */
export function summarizeMarketLedger(history?: MarketTransaction[]) {
  const entries = Array.isArray(history) ? history : [];
  return entries.reduce((summary, entry) => {
    if (!entry || (entry.action !== "buy" && entry.action !== "sell") || !Number.isFinite(entry.total) || entry.total < 0 || !Number.isFinite(entry.quantity) || entry.quantity <= 0) return summary;
    if (entry.action === "buy") { summary.buyCount++; summary.buyValue += entry.total; }
    else { summary.sellCount++; summary.sellValue += entry.total; }
    return summary;
  }, { buyCount: 0, sellCount: 0, buyValue: 0, sellValue: 0 });
}

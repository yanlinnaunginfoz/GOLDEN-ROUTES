export type GoodsCategory = "Food" | "Agriculture" | "Handicrafts" | "Machinery" | "Luxury";
export type Good = { id: string; name: string; category: GoodsCategory; basePrice: number; icon: string; demand: Partial<Record<string, number>> };

export const GOODS: Good[] = [
  { id:"rice",name:"Rice Sack",category:"Food",basePrice:120,icon:"🌾",demand:{Pathein:0.72,Yangon:1.12,Mawlamyine:1.08} },
  { id:"fish",name:"Dried Fish",category:"Food",basePrice:180,icon:"🐟",demand:{Mawlamyine:0.72,Mandalay:1.18,Taunggyi:1.12} },
  { id:"tea-leaf",name:"Tea Leaves",category:"Agriculture",basePrice:240,icon:"🍃",demand:{Taunggyi:0.7,Yangon:1.2,Pathein:1.08} },
  { id:"coffee",name:"Coffee Beans",category:"Agriculture",basePrice:310,icon:"☕",demand:{Taunggyi:0.72,Yangon:1.18,Mandalay:1.12} },
  { id:"mango",name:"Dried Mango",category:"Food",basePrice:160,icon:"🥭",demand:{Mandalay:0.82,Yangon:1.16,Mawlamyine:1.1} },
  { id:"sesame",name:"Sesame Seeds",category:"Agriculture",basePrice:210,icon:"🌱",demand:{Bagan:0.78,Yangon:1.15,Pathein:1.08} },
  { id:"lacquer",name:"Lacquerware",category:"Handicrafts",basePrice:520,icon:"🏺",demand:{Bagan:0.68,Yangon:1.22,Mandalay:1.08} },
  { id:"umbrella",name:"Pathein Umbrella",category:"Handicrafts",basePrice:390,icon:"☂️",demand:{Pathein:0.7,Yangon:1.2,Taunggyi:1.12} },
  { id:"silk",name:"Silk Fabric",category:"Handicrafts",basePrice:650,icon:"🧵",demand:{Mandalay:0.72,Yangon:1.18,Mawlamyine:1.1} },
  { id:"puppet",name:"Wooden Puppet",category:"Handicrafts",basePrice:460,icon:"🎭",demand:{Mandalay:0.78,Bagan:1.08,Yangon:1.16} },
  { id:"pottery",name:"Clay Pottery",category:"Handicrafts",basePrice:230,icon:"🏺",demand:{Bagan:0.76,Taunggyi:1.12,Yangon:1.08} },
  { id:"silver",name:"Silverware",category:"Luxury",basePrice:880,icon:"🥈",demand:{Mandalay:0.82,Yangon:1.18,Taunggyi:1.12} },
  { id:"jade",name:"Jade Ornament",category:"Luxury",basePrice:1250,icon:"💎",demand:{Mandalay:0.85,Yangon:1.2,Mawlamyine:1.1} },
  { id:"rubber",name:"Raw Rubber",category:"Agriculture",basePrice:340,icon:"🟤",demand:{Mawlamyine:0.72,Yangon:1.16,Mandalay:1.12} },
  { id:"wood",name:"Teak Planks",category:"Agriculture",basePrice:570,icon:"🪵",demand:{Mawlamyine:0.9,Yangon:1.2,Pathein:1.12} },
  { id:"spice",name:"Mountain Spices",category:"Food",basePrice:280,icon:"🌶️",demand:{Taunggyi:0.72,Yangon:1.18,Pathein:1.1} },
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
};

export const INITIAL_MARKET: MarketState = {
  wallet: 10000,
  inventory: { rice: 5, "tea-leaf": 2 },
  totalProfit: 0,
  transactions: 0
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

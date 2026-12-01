import type { GoodsCategory } from "./economy";
export type MarketEvent = { title: string; description: string; category: GoodsCategory | "all"; city: string | "all"; multiplier: number };
const EVENTS: MarketEvent[] = [
  { title: "Harvest Festival", description: "Food demand rises as local markets prepare for celebrations.", category: "Food", city: "Mandalay", multiplier: 1.22 },
  { title: "Highland Tea Fair", description: "Agricultural goods attract extra buyers in the Shan Highlands.", category: "Agriculture", city: "Taunggyi", multiplier: 1.25 },
  { title: "Craftsmen's Week", description: "Traditional craft orders increase around the central trade towns.", category: "Handicrafts", city: "Bagan", multiplier: 1.2 },
  { title: "Port Supply Contract", description: "Machinery and equipment are in demand at the main port.", category: "Machinery", city: "Yangon", multiplier: 1.18 },
  { title: "Coastal Trade Fair", description: "Luxury and imported goods draw more attention along the southern coast.", category: "Luxury", city: "Mawlamyine", multiplier: 1.2 },
  { title: "Dawei Cashew Buyers", description: "Agricultural buyers compete for southern harvest supplies.", category: "Agriculture", city: "Dawei", multiplier: 1.2 },
  { title: "Sittwe Coastal Rice Orders", description: "Food wholesalers increase orders for coastal rice deliveries.", category: "Food", city: "Sittwe", multiplier: 1.19 },
  { title: "Inle Lake Produce Fair", description: "Highland growers attract extra buyers for fresh produce.", category: "Agriculture", city: "Inle", multiplier: 1.23 },
  { title: "Quiet Market Day", description: "A calm trading day with no special demand changes.", category: "all", city: "all", multiplier: 1 }
];
export function marketEventForDay(day: number): MarketEvent {
  return EVENTS[Math.abs(day - 1) % EVENTS.length];
}
export function marketEventMultiplier(event: MarketEvent, good: { category: GoodsCategory }, city: string): number {
  const categoryMatches = event.category === "all" || event.category === good.category;
  const cityMatches = event.city === "all" || event.city === city;
  return categoryMatches && cityMatches ? event.multiplier : 1;
}

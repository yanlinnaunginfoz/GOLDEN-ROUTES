export type TransportMode = "boat" | "truck" | "train";
export type TransportOption = { id: TransportMode; name: string; icon: string; speed: number; costPerKm: number; capacity: number; label: string };
export const TRANSPORTS: TransportOption[] = [
  { id:"boat",name:"Cargo Boat",icon:"🚢",speed:32,costPerKm:3,capacity:800,label:"Low cost • High capacity" },
  { id:"truck",name:"Cargo Truck",icon:"🚚",speed:55,costPerKm:6,capacity:300,label:"Flexible • Medium speed" },
  { id:"train",name:"Cargo Train",icon:"🚆",speed:70,costPerKm:4,capacity:600,label:"Fast • Bulk cargo" }
];

// Fictional game-balance distances, not real-world route measurements or service claims.
const ROUTE_KM: Record<string, number> = {
  "Yangon|Pathein":180,"Yangon|Mandalay":630,"Yangon|Bagan":610,
  "Yangon|Taunggyi":590,"Yangon|Mawlamyine":300,
  "Pathein|Bagan":430,"Pathein|Mandalay":650,"Pathein|Taunggyi":690,"Pathein|Mawlamyine":420,
  "Bagan|Mandalay":180,"Bagan|Taunggyi":340,"Bagan|Mawlamyine":610,
  "Mandalay|Taunggyi":240,"Mandalay|Mawlamyine":700,"Taunggyi|Mawlamyine":650
};
export function routeDistance(from: string, to: string): number {
  if (from === to) return 0;
  return ROUTE_KM[`${from}|${to}`] ?? ROUTE_KM[`${to}|${from}`] ?? 500;
}
export function journeyQuote(from: string, to: string, mode: TransportMode) {
  const vehicle = TRANSPORTS.find(item => item.id === mode)!;
  const km = routeDistance(from,to);
  const hours = Math.max(1,Math.ceil(km / vehicle.speed));
  const fare = Math.ceil(km * vehicle.costPerKm);
  return { km, hours, fare, capacity: vehicle.capacity, vehicle };
}
export function journeyEvent(seed: number): { title: string; description: string; fareMultiplier: number } {
  const events = [
    { title:"Clear Skies",description:"A smooth journey. Your convoy keeps to schedule.",fareMultiplier:1 },
    { title:"Market Stop",description:"A roadside market offers a useful trading tip.",fareMultiplier:1 },
    { title:"Heavy Rain",description:"Rain slows the journey and adds a small operating cost.",fareMultiplier:1.15 },
    { title:"Busy Checkpoint",description:"Traffic causes a delay and extra handling fees.",fareMultiplier:1.1 }
  ];
  return events[Math.abs(seed) % events.length];
}

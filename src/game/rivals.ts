export type RivalTrader = { id: string; name: string; company: string; wallet: number; reputation: number; currentCity: string; trades: number; };
export type RivalState = { traders: RivalTrader[]; lastSimulatedDay: number };
export const INITIAL_RIVALS: RivalState = {
  lastSimulatedDay: 1,
  traders: [
    { id: "ko-zaw-min", name: "Ko Zaw Min", company: "Golden Peacock Trading", wallet: 14500, reputation: 12, currentCity: "Mandalay", trades: 0 },
    { id: "daw-hnin-ei", name: "Daw Hnin Ei", company: "Irrawaddy Merchants", wallet: 11800, reputation: 18, currentCity: "Pathein", trades: 0 },
    { id: "min-khant", name: "Min Khant", company: "Highland Star Logistics", wallet: 9200, reputation: 8, currentCity: "Taunggyi", trades: 0 }
  ]
};
const RIVAL_CITIES = ["Yangon", "Mandalay", "Bagan", "Pathein", "Taunggyi", "Mawlamyine"];
export function simulateRivalDays(state: RivalState, day: number): RivalState {
  const elapsed = Math.max(0, day - state.lastSimulatedDay);
  if (!elapsed) return state;
  const traders = state.traders.map((trader, index) => {
    let wallet = trader.wallet;
    let reputation = trader.reputation;
    let trades = trader.trades;
    let currentCity = trader.currentCity;
    for (let offset = 1; offset <= elapsed; offset++) {
      const currentDay = state.lastSimulatedDay + offset;
      const seed = (currentDay * 9301 + (index + 1) * 49297) % 233280;
      const profit = (seed % 1000) - 250;
      wallet = Math.max(0, wallet + profit);
      reputation = Math.max(0, reputation + (profit > 250 ? 2 : profit < 0 ? -1 : 1));
      trades += 1 + (seed % 3);
      if (currentDay % 2 === 0) currentCity = RIVAL_CITIES[(RIVAL_CITIES.indexOf(currentCity) + index + 1) % RIVAL_CITIES.length];
    }
    return { ...trader, wallet, reputation, trades, currentCity };
  });
  return { traders, lastSimulatedDay: day };
}

export type CampaignMetric = "trades" | "wallet" | "visitedCities" | "businesses" | "employees" | "vehicles" | "cargo";
export type CampaignChapter = {
  id: number;
  title: string;
  mentor: string;
  story: string;
  objective: string;
  metric: CampaignMetric;
  target: number;
  reward: number;
};
export const CAMPAIGN_CHAPTERS: CampaignChapter[] = [
  { id: 1, title: "A Small Beginning", mentor: "U Ba Than", story: "Your mentor gives you a modest starting fund and asks you to prove that careful trading can build a lasting company.", objective: "Complete 3 market transactions", metric: "trades", target: 3, reward: 1200 },
  { id: 2, title: "The Road to Mandalay", mentor: "Captain Aung Kyaw", story: "A new route opens toward the central markets. Learn to move goods between cities instead of selling everything at home.", objective: "Visit 2 different cities", metric: "visitedCities", target: 2, reward: 1800 },
  { id: 3, title: "A Growing Reputation", mentor: "May Thiri", story: "May Thiri sees an opportunity to turn your small operation into a recognizable trading name.", objective: "Grow your wallet to 15,000 coins", metric: "wallet", target: 15000, reward: 2200 },
  { id: 4, title: "Store the Harvest", mentor: "U Ba Than", story: "A reliable warehouse will protect your stock and help prepare for larger contracts.", objective: "Establish 1 business", metric: "businesses", target: 1, reward: 2500 },
  { id: 5, title: "A Team of Your Own", mentor: "May Thiri", story: "The company is growing too quickly for one trader. Bring in a specialist to keep the operation organized.", objective: "Hire 2 employees", metric: "employees", target: 2, reward: 3000 },
  { id: 6, title: "Across the River", mentor: "Captain Aung Kyaw", story: "Long-distance contracts require a larger carrier. Invest in a second vehicle and expand your reach.", objective: "Own 2 vehicles", metric: "vehicles", target: 2, reward: 3500 },
  { id: 7, title: "The Trade Network", mentor: "Ko Zaw Min", story: "Your rival has noticed your progress. Build a stronger network and prove your company can compete.", objective: "Visit 4 different cities", metric: "visitedCities", target: 4, reward: 4500 },
  { id: 8, title: "Golden Routes", mentor: "U Ba Than", story: "The mentor's final challenge is simple: create a company that can stand on its own across the Golden Land.", objective: "Establish 3 businesses and carry 10 cargo units", metric: "businesses", target: 3, reward: 8000 }
];
export type CampaignState = { chapterIndex: number; completed: number[] };
export const INITIAL_CAMPAIGN: CampaignState = { chapterIndex: 0, completed: [] };
export type CampaignStats = { trades: number; wallet: number; visitedCities: number; businesses: number; employees: number; vehicles: number; cargo: number };
export function campaignProgress(chapter: CampaignChapter, stats: CampaignStats): number {
  if (chapter.id === 8) return Math.min(1, Math.min(stats.businesses / 3, stats.cargo / 10));
  return Math.min(1, (stats[chapter.metric] ?? 0) / chapter.target);
}
export function campaignComplete(chapter: CampaignChapter, stats: CampaignStats): boolean {
  return campaignProgress(chapter, stats) >= 1;
}

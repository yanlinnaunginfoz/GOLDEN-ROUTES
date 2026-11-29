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
  { id: 3, title: "A Growing Reputation", mentor: "မေသဇင်", story: "မေသဇင် sees an opportunity to turn your small operation into a recognizable trading name.", objective: "Grow your wallet to 15,000 coins", metric: "wallet", target: 15000, reward: 2200 },
  { id: 4, title: "Store the Harvest", mentor: "U Ba Than", story: "A reliable warehouse will protect your stock and help prepare for larger contracts.", objective: "Establish 1 business", metric: "businesses", target: 1, reward: 2500 },
  { id: 5, title: "A Team of Your Own", mentor: "မေသဇင်", story: "The company is growing too quickly for one trader. Bring in a specialist to keep the operation organized.", objective: "Hire 2 employees", metric: "employees", target: 2, reward: 3000 },
  { id: 6, title: "Across the River", mentor: "Captain Aung Kyaw", story: "Long-distance contracts require a larger carrier. Invest in a second vehicle and expand your reach.", objective: "Own 2 vehicles", metric: "vehicles", target: 2, reward: 3500 },
  { id: 7, title: "The Trade Network", mentor: "Ko Zaw Min", story: "Your rival has noticed your progress. Build a stronger network and prove your company can compete.", objective: "Visit 4 different cities", metric: "visitedCities", target: 4, reward: 4500 },
  { id: 8, title: "Golden Routes", mentor: "U Ba Than", story: "The mentor's final challenge is simple: create a company that can stand on its own across the Golden Land.", objective: "Establish 3 businesses and carry 10 cargo units", metric: "businesses", target: 3, reward: 8000 }
];
export type CampaignState = { chapterIndex: number; completed: number[]; storyReputation?: number; storyChoices?: Record<number, string>; relationships?: Record<string, number>; completedMissions?: string[]; claimedMissionEvents?: string[]; activeContract?: { id: string; acceptedDay: number; delivered: number }; completedContracts?: string[] };
export const INITIAL_CAMPAIGN: CampaignState = { chapterIndex: 0, completed: [], storyReputation: 0, storyChoices: {}, relationships: { "U Ba Than": 0, "မေသဇင်": 0, "Captain Aung Kyaw": 0, "Ko Zaw Min": 0 } };

const TRUST_BUILDING_CHOICES = new Set(["careful", "cost", "records", "demand", "trading", "storage", "accounts", "operations", "capacity", "flexibility", "trust", "legacy"]);
export function recordStoryChoice(state: CampaignState, chapterId: number, choiceId: string): CampaignState {
  const choices = state.storyChoices ?? {};
  if (choices[chapterId]) return state;
  const character = chapterId === 1 || chapterId === 4 || chapterId === 8 ? "U Ba Than" : chapterId === 2 || chapterId === 6 ? "Captain Aung Kyaw" : chapterId === 3 || chapterId === 5 ? "မေသဇင်" : "Ko Zaw Min";
  const relationships = state.relationships ?? INITIAL_CAMPAIGN.relationships!;
  const delta = TRUST_BUILDING_CHOICES.has(choiceId) ? 2 : -1;
  return {
    ...state,
    storyChoices: { ...choices, [chapterId]: choiceId },
    storyReputation: (state.storyReputation ?? 0) + (delta > 0 ? 2 : 1),
    relationships: { ...relationships, [character]: Math.max(-5, Math.min(10, (relationships[character] ?? 0) + delta)) }
  };
}
export function completeCampaignChapter(state: CampaignState, chapterId: number): CampaignState {
  if (state.completed.includes(chapterId)) return state;
  return { ...state, chapterIndex: Math.max(state.chapterIndex, chapterId), completed: [...state.completed, chapterId] };
}
export function relationshipStatus(score: number): string {
  if (score >= 7) return "Trusted ally";
  if (score >= 3) return "Good standing";
  if (score <= -2) return "Strained";
  return "Getting to know you";
}
export type CampaignStats = { trades: number; wallet: number; visitedCities: number; businesses: number; employees: number; vehicles: number; cargo: number };
export function campaignProgress(chapter: CampaignChapter, stats: CampaignStats): number {
  if (chapter.id === 8) return Math.min(1, Math.min(stats.businesses / 3, stats.cargo / 10));
  return Math.min(1, (stats[chapter.metric] ?? 0) / chapter.target);
}
export function campaignComplete(chapter: CampaignChapter, stats: CampaignStats): boolean {
  return campaignProgress(chapter, stats) >= 1;
}

export type CampaignEnding = { title: string; description: string };
export function campaignEnding(state: CampaignState): CampaignEnding {
  const reputation = state.storyReputation ?? 0;
  if (reputation >= 14) return { title: "THE GOLDEN LEGACY", description: "Your thoughtful decisions earned lasting trust. မေသဇင်, U Ba Than and even former rivals unite behind a trading network built to endure." };
  if (reputation >= 9) return { title: "A TRUSTED TRADING NETWORK", description: "Your company earns respect across the routes. Your partners stand with you, while Ko Zaw Min accepts you as a worthy competitor." };
  return { title: "A HARD-WON EMPIRE", description: "You built a powerful company through bold decisions. Some relationships remain strained, but your ambition has changed the trading world." };
}

/** A one-time chapter reward bonus based on earned relationship trust. */
export function campaignRelationshipRewardBonus(state: CampaignState, baseReward: number): number {
  const values = Object.values(state.relationships ?? {}).filter(value => Number.isFinite(value));
  const trust = values.reduce((sum, value) => sum + Math.max(0, Math.min(10, value)), 0);
  const rate = Math.min(0.25, trust * 0.01);
  const reward = Number.isFinite(baseReward) ? Math.max(0, baseReward) : 0;
  return Math.floor(reward * rate);
}

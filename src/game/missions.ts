import type { CampaignMetric, CampaignStats, CampaignState } from "./campaign";

export type CharacterMission = {
  id: string;
  character: string;
  title: string;
  description: string;
  metric: CampaignMetric;
  target: number;
  reward: number;
  relationshipReward: number;
  unlockChapter: number;
};

export const CHARACTER_MISSIONS: CharacterMission[] = [
  { id: "uba-first-contract", character: "U Ba Than", title: "The First Five Deals", description: "Complete five market transactions to prove your trading discipline.", metric: "trades", target: 5, reward: 1400, relationshipReward: 2, unlockChapter: 0 },
  { id: "may-market-network", character: "မေသဇင်", title: "A Wider Market", description: "Visit three different cities and compare their opportunities.", metric: "visitedCities", target: 3, reward: 1800, relationshipReward: 2, unlockChapter: 1 },
  { id: "captain-second-carrier", character: "Captain Aung Kyaw", title: "Ready for the Long Route", description: "Own two vehicles so the fleet can handle more contracts.", metric: "vehicles", target: 2, reward: 2200, relationshipReward: 2, unlockChapter: 2 },
  { id: "zaw-min-business-rivalry", character: "Ko Zaw Min", title: "A Serious Competitor", description: "Establish two businesses and show that your company is built to last.", metric: "businesses", target: 2, reward: 2600, relationshipReward: 2, unlockChapter: 4 }
];

export function characterMissionProgress(mission: CharacterMission, stats: CampaignStats): number {
  return Math.min(1, (stats[mission.metric] ?? 0) / mission.target);
}

export function characterMissionAvailable(mission: CharacterMission, state: CampaignState): boolean {
  return (state.chapterIndex ?? 0) >= mission.unlockChapter && !(state.completedMissions ?? []).includes(mission.id);
}

export function claimCharacterMission(state: CampaignState, mission: CharacterMission): CampaignState {
  if ((state.completedMissions ?? []).includes(mission.id)) return state;
  const relationships = state.relationships ?? {};
  return {
    ...state,
    completedMissions: [...(state.completedMissions ?? []), mission.id],
    relationships: { ...relationships, [mission.character]: Math.min(10, (relationships[mission.character] ?? 0) + mission.relationshipReward) }
  };
}

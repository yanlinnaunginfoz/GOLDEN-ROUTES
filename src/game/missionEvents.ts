import type { CampaignStats, CampaignState } from "./campaign";

export type MissionEventMetric = "trades" | "visitedCities" | "cargo";
export type MissionEvent = {
  id: string;
  day: number;
  kind: "weather" | "shortage" | "rival-contract";
  title: string;
  description: string;
  city: string;
  goodId?: string;
  metric: MissionEventMetric;
  target: number;
  reward: number;
  relationship: string;
  relationshipReward: number;
};

const EVENT_ROTATION: Omit<MissionEvent, "id" | "day">[] = [
  { kind: "weather", title: "Monsoon Road Watch", description: "Heavy rain threatens the Bagan route. Deliver cargo safely to earn the convoy bonus.", city: "Bagan", metric: "cargo", target: 3, reward: 900, relationship: "Captain Aung Kyaw", relationshipReward: 1 },
  { kind: "shortage", title: "Pathein Rice Shortage", description: "Local rice stocks are tight. Complete two market transactions to secure an emergency supply contract.", city: "Pathein", goodId: "rice", metric: "trades", target: 2, reward: 1100, relationship: "U Ba Than", relationshipReward: 1 },
  { kind: "rival-contract", title: "Zaw Min's Challenge", description: "Ko Zaw Min is pursuing new customers. Visit another city and prove your network can reach them first.", city: "Mandalay", metric: "visitedCities", target: 2, reward: 1300, relationship: "Ko Zaw Min", relationshipReward: 1 }
];

export function missionEventForDay(day: number): MissionEvent {
  const safeDay = Math.max(1, Math.floor(day));
  const event = EVENT_ROTATION[(safeDay - 1) % EVENT_ROTATION.length];
  return { ...event, id: `day-${safeDay}-${event.kind}`, day: safeDay };
}

export function missionEventProgress(event: MissionEvent, stats: CampaignStats): number {
  return Math.min(1, Math.max(0, stats[event.metric] / event.target));
}

export function missionEventClaimed(state: CampaignState, event: MissionEvent): boolean {
  return (state.claimedMissionEvents ?? []).includes(event.id);
}

export function claimMissionEvent(state: CampaignState, event: MissionEvent, stats: CampaignStats): CampaignState {
  if (missionEventClaimed(state, event) || missionEventProgress(event, stats) < 1) return state;
  const relationships = state.relationships ?? {};
  return {
    ...state,
    claimedMissionEvents: [...(state.claimedMissionEvents ?? []), event.id].slice(-100),
    relationships: { ...relationships, [event.relationship]: Math.min(10, (relationships[event.relationship] ?? 0) + event.relationshipReward) }
  };
}

export function missionEventPriceMultiplier(event: MissionEvent, city: string, goodId: string): number {
  return event.kind === "shortage" && event.city === city && event.goodId === goodId ? 1.25 : 1;
}

export function missionEventJourneyMultiplier(event: MissionEvent, destination: string): number {
  return event.kind === "weather" && event.city === destination ? 1.15 : 1;
}

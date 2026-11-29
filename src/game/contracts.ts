import type { CampaignState } from "./campaign";

export type TradeContract = {
  id: string;
  title: string;
  city: string;
  goodId: string;
  goodName: string;
  target: number;
  reward: number;
  relationship: string;
  rival: string;
  description: string;
  relationshipRequired?: number;
};

export const TRADE_CONTRACTS: TradeContract[] = [
  { id: "yangon-rice-relief", title: "Delta Rice Supply", city: "Yangon", goodId: "rice", goodName: "Rice Sack", target: 3, reward: 1800, relationship: "U Ba Than", rival: "Daw Hnin Ei", description: "Supply three units of rice to the Yangon trading hub." },
  { id: "mandalay-tea-order", title: "Highland Tea Order", city: "Mandalay", goodId: "tea-leaf", goodName: "Tea Leaves", target: 3, reward: 2400, relationship: "မေသဇင်", rival: "Min Khant", description: "Deliver three units of tea leaves to Mandalay before the rival network does." },
  { id: "bagan-craft-deal", title: "Bagan Craft Partnership", city: "Bagan", goodId: "lacquer", goodName: "Lacquerware", target: 2, reward: 3200, relationship: "Ko Zaw Min", rival: "Ko Zaw Min", description: "Complete a two-unit lacquerware order in Bagan and beat Ko Zaw Min's offer." },
  { id: "mandalay-supply-network", title: "Mandalay Supply Network", city: "Mandalay", goodId: "fabric", goodName: "Cotton Fabric", target: 4, reward: 4200, relationship: "မေသဇင်", rival: "Min Khant", description: "Build a dependable cotton fabric supply in Mandalay.", relationshipRequired: 3 },
  { id: "yangon-port-expansion", title: "Port Expansion Shipment", city: "Yangon", goodId: "spice", goodName: "Spices", target: 5, reward: 5000, relationship: "U Ba Than", rival: "Daw Hnin Ei", description: "Secure a large spice order through trusted Yangon contacts.", relationshipRequired: 5 },
  { id: "bagan-legacy-order", title: "Legacy Artisan Order", city: "Bagan", goodId: "lacquer", goodName: "Lacquerware", target: 4, reward: 6500, relationship: "Ko Zaw Min", rival: "Ko Zaw Min", description: "A respected partnership opens a major artisan shipment.", relationshipRequired: 7 }
];

export function activeTradeContract(state: CampaignState): TradeContract | undefined {
  return TRADE_CONTRACTS.find(contract => contract.id === state.activeContract?.id);
}

export function acceptTradeContract(state: CampaignState, contractId: string, day: number): CampaignState {
  const contract = TRADE_CONTRACTS.find(item => item.id === contractId);
  if (!contract || state.activeContract || (state.completedContracts ?? []).includes(contractId)) return state;
  return { ...state, activeContract: { id: contractId, acceptedDay: day, delivered: 0 } };
}

export function recordContractSale(state: CampaignState, city: string, goodId: string, quantity = 1): CampaignState {
  const contract = activeTradeContract(state);
  const active = state.activeContract;
  if (!contract || !active || contract.city !== city || contract.goodId !== goodId || quantity <= 0) return state;
  return { ...state, activeContract: { ...active, delivered: Math.min(contract.target, active.delivered + quantity) } };
}

export function tradeContractProgress(state: CampaignState): number {
  const contract = activeTradeContract(state);
  if (!contract || !state.activeContract) return 0;
  return Math.min(1, state.activeContract.delivered / contract.target);
}

export function tradeContractClaimed(state: CampaignState, contractId: string): boolean {
  return (state.completedContracts ?? []).includes(contractId);
}

export function claimTradeContract(state: CampaignState): CampaignState {
  const contract = activeTradeContract(state);
  const active = state.activeContract;
  if (!contract || !active || active.delivered < contract.target) return state;
  const relationships = state.relationships ?? {};
  return {
    ...state,
    activeContract: undefined,
    completedContracts: [...(state.completedContracts ?? []), contract.id].slice(-100),
    storyReputation: (state.storyReputation ?? 0) + 1,
    relationships: { ...relationships, [contract.relationship]: Math.min(10, (relationships[contract.relationship] ?? 0) + 1) }
  };
}

/** Relationship with the contract partner increases payout, capped at 20%. */
export function contractRelationshipBonus(state: CampaignState, contract: TradeContract): number {
  const score = Math.max(0, Math.min(10, state.relationships?.[contract.relationship] ?? 0));
  const reward = Math.max(0, Number.isFinite(contract.reward) ? contract.reward : 0);
  return Math.floor(reward * Math.min(0.2, score * 0.02));
}

export function contractUnlocked(state: CampaignState, contract: TradeContract): boolean { const required = Math.max(0, contract.relationshipRequired ?? 0); const trust = state.relationships?.[contract.relationship] ?? 0; return Number.isFinite(trust) && trust >= required; }

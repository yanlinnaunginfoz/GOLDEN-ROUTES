import { describe, expect, it } from "vitest";
import { GOODS, INITIAL_MARKET, cityPrice, recordMarketTransaction, applyPurchaseCostBasis, applySaleCostBasis, saleProfitAtAverageCost, migrateMarketState, formatMMK, inventoryCostValue, summarizeMarketLedger } from "../src/game/economy";
import { INITIAL_FLEET, cargoUnits, loadCargo, unloadCargo } from "../src/game/fleet";
import { INITIAL_BUSINESS, advanceBusinessDay, businessDailyExpenses, businessDailyIncome, businessCitySpecialtyBonus } from "../src/game/business";
import { CAMPAIGN_CHAPTERS, campaignComplete, campaignProgress, campaignEnding, recordStoryChoice, completeCampaignChapter, relationshipStatus, INITIAL_CAMPAIGN } from "../src/game/campaign";
import { INITIAL_RIVALS, rivalMarketMultiplier, simulateRivalDays } from "../src/game/rivals";
import { marketEventForDay, marketEventMultiplier } from "../src/game/marketEvents";
import { journeyQuote } from "../src/game/transport";
import { getChapterDialogue, getDialogueNode } from "../src/game/dialogue";
import { CHARACTER_MISSIONS, characterMissionAvailable, characterMissionProgress, claimCharacterMission } from "../src/game/missions";
import { missionEventForDay, missionEventProgress, missionEventClaimed, claimMissionEvent, missionEventPriceMultiplier, missionEventJourneyMultiplier } from "../src/game/missionEvents";
import { TRADE_CONTRACTS, activeTradeContract, acceptTradeContract, recordContractSale, tradeContractProgress, tradeContractClaimed, claimTradeContract, contractRelationshipBonus, contractUnlocked } from "../src/game/contracts";

describe("market economy", () => {
  it("defines twenty unique goods with positive base prices", () => {
    expect(GOODS).toHaveLength(20);
    expect(new Set(GOODS.map(g => g.id)).size).toBe(20);
    expect(GOODS.every(g => g.basePrice > 0)).toBe(true);
  });
  it("returns stable, positive city quotes", () => {
    const rice = GOODS.find(g => g.id === "rice")!;
    expect(cityPrice(rice, "Yangon", 4)).toBe(cityPrice(rice, "Yangon", 4));
    expect(cityPrice(rice, "Yangon", 4)).toBeGreaterThan(0);
    expect(cityPrice(rice, "Pathein", 4)).not.toBe(cityPrice(rice, "Yangon", 4));
  });
  it("formats Myanmar kyat consistently and safely", () => {
    expect(formatMMK(1234567.6)).toBe("1,234,568 ကျပ်");
    expect(formatMMK(-2500)).toBe("-2,500 ကျပ်");
    expect(formatMMK(Number.NaN)).toBe("0 ကျပ်");
  });
  it("calculates held inventory acquisition value from weighted-average cost", () => {
    const state = { ...INITIAL_MARKET, inventory: { rice: 5, "tea-leaf": 2, mystery: -3 }, costBasis: { rice: 125, "tea-leaf": 240 } };
    expect(inventoryCostValue(state)).toBe(5 * 125 + 2 * 240);
    expect(inventoryCostValue({ ...state, inventory: { rice: 0 } })).toBe(0);
  });
  it("ignores fractional, unsafe, or overflowing purchase quantities", () => {
    const state = { ...INITIAL_MARKET, inventory: { rice: 0 }, costBasis: {} };
    expect(applyPurchaseCostBasis(state, "rice", 0.5, 120)).toBe(state);
    expect(applyPurchaseCostBasis(state, "rice", 1.5, 120)).toBe(state);
    expect(applyPurchaseCostBasis(state, "rice", Number.MAX_SAFE_INTEGER + 1, 120)).toBe(state);
    expect(applyPurchaseCostBasis(state, "rice", 1, Number.MAX_VALUE)).toBe(state);
    expect(applyPurchaseCostBasis(state, "rice", 1, 120.5)).toBe(state);
  });
  it("updates weighted-average cost basis on purchases and calculates realized profit", () => {
    const bought = applyPurchaseCostBasis({ ...INITIAL_MARKET, inventory: { rice: 2 }, costBasis: { rice: 100 } }, "rice", 2, 200);
    expect(bought.costBasis?.rice).toBe(150);
    expect(saleProfitAtAverageCost(bought, "rice", 2, 400)).toBe(100);
    expect(saleProfitAtAverageCost(bought, "rice", 1, 150)).toBe(0);
  });
  it("reduces sold inventory and clears basis when stock is exhausted", () => {
    const state = { ...INITIAL_MARKET, inventory: { rice: 2 }, costBasis: { rice: 150 } };
    expect(applySaleCostBasis(state, "rice", 1)).toMatchObject({ inventory: { rice: 1 }, costBasis: { rice: 150 } });
    expect(applySaleCostBasis(state, "rice", 2)).toMatchObject({ inventory: { rice: 0 }, costBasis: {} });
    expect(applySaleCostBasis(state, "rice", 3)).toBe(state);
    expect(applySaleCostBasis(state, "rice", 0)).toBe(state);
    expect(applySaleCostBasis(state, "rice", 1.5)).toBe(state);
    expect(saleProfitAtAverageCost(state, "rice", 1.5, 100)).toBe(0);
    expect(saleProfitAtAverageCost(state, "rice", 1, -1)).toBe(0);
  });
  it("starts with the intended player funds and stock", () => {
    expect(INITIAL_MARKET.wallet).toBe(10000);
    expect(INITIAL_MARKET.inventory.rice).toBe(5);
  });
});

describe("player transaction history", () => {
  it("audits buy and sell turnover and skips invalid ledger records", () => {
    const entries:any[] = [{action:"buy",total:100,quantity:1},{action:"sell",total:150,quantity:1},{action:"sell",total:-5,quantity:2},{action:"buy",total:NaN,quantity:1}];
    expect(summarizeMarketLedger(entries)).toEqual({buyCount:1,sellCount:1,buyValue:100,sellValue:150});
  });
  it("sanitizes malformed transaction history during save migration", () => {
    const valid = { id: "1", day: 1, city: "Yangon", goodId: "rice", goodName: "Rice Sack", action: "buy" as const, quantity: 1, unitPrice: 120, total: 120, walletAfter: 9880 };
    const migrated = migrateMarketState({ ...INITIAL_MARKET, history: [valid, { ...valid, total: -1 }, { ...valid, action: "bad" }, null] as any });
    expect(migrated.history).toEqual([valid]);
  });
  it("records newest trades first and increments the transaction counter", () => {
    const entry = { id: "1-1-rice-buy", day: 1, city: "Yangon", goodId: "rice", goodName: "Rice Sack", action: "buy" as const, quantity: 1, unitPrice: 120, total: 120, walletAfter: 9880 };
    const next = recordMarketTransaction(INITIAL_MARKET, entry);
    expect(next.transactions).toBe(1);
    expect(next.history).toEqual([entry]);
  });
  it("keeps only the latest one hundred ledger entries", () => {
    const history = Array.from({ length: 100 }, (_, i) => ({ id: String(i), day: 1, city: "Yangon", goodId: "rice", goodName: "Rice Sack", action: "buy" as const, quantity: 1, unitPrice: 120, total: 120, walletAfter: 9000 }));
    const state = { ...INITIAL_MARKET, history };
    const newest = { ...history[0], id: "newest" };
    const next = recordMarketTransaction(state, newest);
    expect(next.history).toHaveLength(100);
    expect(next.history?.[0].id).toBe("newest");
    expect(next.history?.some(item => item.id === "99")).toBe(false);
  });
});

describe("fleet and cargo", () => {
  it("loads only available goods and remaining capacity", () => {
    const result = loadCargo(INITIAL_FLEET, { rice: 500 }, "rice", 500);
    expect(result).not.toBeNull();
    expect(cargoUnits(result!.fleet.cargo)).toBe(300);
    expect(result!.inventory.rice).toBe(200);
    expect(loadCargo(result!.fleet, result!.inventory, "rice", 1)).toBeNull();
  });
  it("rejects invalid quantities and unloads no more than carried", () => {
    expect(loadCargo(INITIAL_FLEET, { rice: 5 }, "rice", -3)).toBeNull();
    const loaded = loadCargo(INITIAL_FLEET, { rice: 5 }, "rice", 4)!;
    const unloaded = unloadCargo(loaded.fleet, loaded.inventory, "rice", 99)!;
    expect(unloaded.fleet.cargo.rice).toBe(0);
    expect(unloaded.inventory.rice).toBe(5);
  });
});

describe("business finance", () => {
  it("starts with no income or expenses", () => {
    expect(businessDailyIncome(INITIAL_BUSINESS)).toBe(0);
    expect(businessDailyExpenses(INITIAL_BUSINESS)).toBe(0);
  });
  it("rewards businesses established in their city specialist trade", () => {
    expect(businessCitySpecialtyBonus("port-office", "Yangon")).toBe(0.15);
    expect(businessCitySpecialtyBonus("workshop", "Bagan")).toBe(0.15);
    expect(businessCitySpecialtyBonus("warehouse", "Dawei")).toBe(0.15);
    expect(businessCitySpecialtyBonus("port-office", "Inle")).toBe(0);
    const specialist = { ...INITIAL_BUSINESS, buildings: [{ id: "workshop", type: "workshop" as const, name: "Workshop", level: 1, city: "Inle" }] };
    const generic = { ...INITIAL_BUSINESS, buildings: [{ id: "workshop", type: "workshop" as const, name: "Workshop", level: 1 }] };
    expect(businessDailyIncome(specialist)).toBe(276);
    expect(businessDailyIncome(generic)).toBe(240);
  });
  it("settles exactly the elapsed days and does not double collect", () => {
    const state = {
      ...INITIAL_BUSINESS,
      buildings: [{ id: "tp-1", type: "trading-post" as const, name: "Trading Post", level: 1 }],
      employees: [{ id: "m-1", role: "manager" as const, name: "Manager", salary: 90 }]
    };
    const settled = advanceBusinessDay(state, 4);
    expect(settled.treasury).toBe((businessDailyIncome(state) - businessDailyExpenses(state)) * 3);
    expect(advanceBusinessDay(settled, 4).treasury).toBe(settled.treasury);
    expect(businessDailyExpenses(state)).toBe(110);
  });
  it("never moves the settlement cursor backwards", () => {
    const state = { ...INITIAL_BUSINESS, lastCollectedDay: 8, treasury: 500 };
    const olderDay = advanceBusinessDay(state, 3);
    expect(olderDay.lastCollectedDay).toBe(8);
    expect(olderDay.treasury).toBe(500);
    expect(advanceBusinessDay(olderDay, 9).lastCollectedDay).toBe(9);
  });
});

describe("campaign progression", () => {
  it("has eight chapters and tracks regular objective completion", () => {
    expect(CAMPAIGN_CHAPTERS).toHaveLength(8);
    const chapter = CAMPAIGN_CHAPTERS[0];
    expect(campaignProgress(chapter, { trades: 2, wallet: 0, visitedCities: 0, businesses: 0, employees: 0, vehicles: 0, cargo: 0 })).toBeCloseTo(2 / 3);
    expect(campaignComplete(chapter, { trades: 3, wallet: 0, visitedCities: 0, businesses: 0, employees: 0, vehicles: 0, cargo: 0 })).toBe(true);
  });
  it("requires both three businesses and ten cargo units for the finale", () => {
    const finalChapter = CAMPAIGN_CHAPTERS[7];
    const stats = { trades: 0, wallet: 0, visitedCities: 0, businesses: 3, employees: 0, vehicles: 0, cargo: 9 };
    expect(campaignComplete(finalChapter, stats)).toBe(false);
    expect(campaignProgress(finalChapter, { ...stats, cargo: 10 })).toBe(1);
  });
});

describe("events and transport quotes", () => {
  it("cycles market events deterministically and applies only matching bonuses", () => {
    const event = marketEventForDay(1);
    expect(marketEventForDay(1)).toEqual(event);
    expect(marketEventMultiplier(event, { category: "Food" }, "Mandalay")).toBe(1.22);
    expect(marketEventMultiplier(event, { category: "Luxury" }, "Mandalay")).toBe(1);
  });
  it("applies local market events in Dawei, Sittwe and Inle", () => { const agriculture={category:"Agriculture" as const};const food={category:"Food" as const};expect(marketEventMultiplier(marketEventForDay(6),agriculture,"Dawei")).toBe(1.2);expect(marketEventMultiplier(marketEventForDay(7),food,"Sittwe")).toBe(1.19);expect(marketEventMultiplier(marketEventForDay(8),agriculture,"Inle")).toBe(1.23);expect(marketEventMultiplier(marketEventForDay(6),agriculture,"Yangon")).toBe(1); });
  it("returns positive transport quotes with the selected mode capacity", () => {
    const quote = journeyQuote("Yangon", "Mandalay", "truck");
    expect(quote.km).toBeGreaterThan(0);
    expect(quote.fare).toBeGreaterThan(0);
    expect(quote.capacity).toBe(300);
  });
  it("allows onward journeys from Mandalay to every other playable city", () => {
    const cities = ["Yangon", "Mandalay", "Bagan", "Taunggyi", "Mawlamyine", "Dawei", "Sittwe", "Inle"];
    const destinations = cities.filter(city => city !== "Mandalay");
    expect(destinations).toHaveLength(7);
    for (const destination of destinations) {
      for (const mode of ["boat", "truck", "train"] as const) {
        const quote = journeyQuote("Mandalay", destination, mode);
        expect(quote.km, destination + " distance").toBeGreaterThan(0);
        expect(quote.hours, destination + " duration").toBeGreaterThan(0);
        expect(quote.fare, destination + " fare").toBeGreaterThan(0);
      }
    }
  });
});

describe("offline rival simulation", () => {
  it("advances once per elapsed day and is deterministic", () => {
    const first = simulateRivalDays(INITIAL_RIVALS, 5);
    const second = simulateRivalDays(INITIAL_RIVALS, 5);
    expect(first).toEqual(second);
    expect(first.lastSimulatedDay).toBe(5);
    expect(first.traders.every(r => r.trades > 0)).toBe(true);
  });
  it("does not change state when the requested day has already been simulated", () => {
    const advanced = simulateRivalDays(INITIAL_RIVALS, 3);
    expect(simulateRivalDays(advanced, 3)).toBe(advanced);
  });
  it("executes real goods purchases and persists rival inventory", () => {
    const advanced = simulateRivalDays(INITIAL_RIVALS, 5);
    expect(advanced.traders.some(r => (r.goodsBought ?? 0) > 0)).toBe(true);
    expect(advanced.traders.every(r => Object.values(r.inventory ?? {}).every(quantity => quantity >= 0))).toBe(true);
    expect(advanced.traders.every(r => typeof r.lastTrade === "string")).toBe(true);
  });
  it("records city-and-good-specific rival market pressure and lets it expire after seven days", () => {
    const activity = [
      { day: 4, city: "Yangon", goodId: "rice", action: "buy" as const, quantity: 2 },
      { day: 4, city: "Mandalay", goodId: "rice", action: "buy" as const, quantity: 4 },
      { day: 4, city: "Yangon", goodId: "tea-leaves", action: "buy" as const, quantity: 3 },
      { day: 4, city: "Yangon", goodId: "rice", action: "sell" as const, quantity: 1 }
    ];
    const state = { ...INITIAL_RIVALS, activity };
    expect(rivalMarketMultiplier(state, "rice", "Yangon", 4)).toBe(1.015);
    expect(rivalMarketMultiplier(state, "rice", "Mandalay", 4)).toBe(1.06);
    expect(rivalMarketMultiplier(state, "tea-leaves", "Yangon", 4)).toBe(1.045);
    expect(rivalMarketMultiplier(state, "rice", "Yangon", 11)).toBe(1);
  });
  it("caps rival price impact and keeps recent activity bounded", () => {
    const activity = Array.from({ length: 30 }, (_, index) => ({ day: index + 1, city: "Yangon", goodId: "rice", action: "buy" as const, quantity: 12 }));
    expect(rivalMarketMultiplier({ activity }, "rice", "Yangon", 30)).toBe(1.1);
    const advanced = simulateRivalDays({ ...INITIAL_RIVALS, activity }, 40);
    expect(advanced.activity?.every(entry => entry.day > 33)).toBe(true);
    expect((advanced.activity ?? []).length).toBeLessThanOrEqual(300);
  });
  it("upgrades older saves without rival inventory fields", () => {
    const legacy = {
      lastSimulatedDay: 1,
      traders: INITIAL_RIVALS.traders.map(({ inventory, goodsBought, goodsSold, lastTrade, ...trader }) => trader)
    };
    const advanced = simulateRivalDays(legacy, 3);
    expect(advanced.traders.every(r => r.inventory && typeof r.goodsBought === "number" && typeof r.goodsSold === "number")).toBe(true);
  });
});

describe("campaign story dialogue", () => {
  it("provides a dialogue graph for all eight campaign chapters", () => {
    expect(Array.from({ length: 8 }, (_, index) => getChapterDialogue(index + 1)).every(Boolean)).toBe(true);
  });
  it("keeps every dialogue choice and continuation linked to a valid node", () => {
    for (let chapterId = 1; chapterId <= 8; chapterId += 1) {
      const dialogue = getChapterDialogue(chapterId)!;
      expect(getDialogueNode(dialogue, dialogue.opening)).toBeDefined();
      for (const node of Object.values(dialogue.nodes)) {
        expect(node.speaker.length).toBeGreaterThan(0);
        expect(node.text.length).toBeGreaterThan(20);
        if (node.next) expect(dialogue.nodes[node.next]).toBeDefined();
        for (const choice of node.choices ?? []) expect(dialogue.nodes[choice.next]).toBeDefined();
      }
    }
  });
  it("offers meaningful branching choices before each chapter conclusion", () => {
    for (let chapterId = 1; chapterId <= 8; chapterId += 1) {
      const dialogue = getChapterDialogue(chapterId)!;
      const opening = getDialogueNode(dialogue, dialogue.opening)!;
      expect(opening.choices).toHaveLength(2);
      expect(opening.choices?.[0].next).not.toBe(opening.choices?.[1].next);
    }
  });
});

describe("campaign story reputation", () => {
  it("rewards thoughtful choices more than aggressive choices", () => {
    const thoughtful = recordStoryChoice(INITIAL_CAMPAIGN, 1, "careful");
    const bold = recordStoryChoice(INITIAL_CAMPAIGN, 1, "bold");
    expect(thoughtful.storyReputation).toBe(2);
    expect(bold.storyReputation).toBe(1);
    expect(thoughtful.storyChoices?.[1]).toBe("careful");
  });
  it("records only the first choice for each chapter", () => {
    const first = recordStoryChoice(INITIAL_CAMPAIGN, 1, "careful");
    const second = recordStoryChoice(first, 1, "bold");
    expect(second).toBe(first);
    expect(second.storyReputation).toBe(2);
    expect(second.storyChoices?.[1]).toBe("careful");
  });
  it("keeps choices and reputation across different chapters", () => {
    const first = recordStoryChoice(INITIAL_CAMPAIGN, 1, "careful");
    const second = recordStoryChoice(first, 2, "speed");
    expect(second.storyChoices).toEqual({ 1: "careful", 2: "speed" });
    expect(second.storyReputation).toBe(3);
  });
});

describe("campaign relationships and chapter completion", () => {
  it("changes the relationship with the chapter character based on the choice", () => {
    const kind = recordStoryChoice(INITIAL_CAMPAIGN, 3, "records");
    const harsh = recordStoryChoice(INITIAL_CAMPAIGN, 3, "pressure");
    expect(kind.relationships?.["မေသဇင်"]).toBe(2);
    expect(harsh.relationships?.["မေသဇင်"]).toBe(-1);
    expect(relationshipStatus(8)).toBe("Trusted ally");
    expect(relationshipStatus(-3)).toBe("Strained");
  });
  it("preserves reputation, choices and relationships when a chapter is claimed", () => {
    const chosen = recordStoryChoice(INITIAL_CAMPAIGN, 1, "careful");
    const completed = completeCampaignChapter(chosen, 1);
    expect(completed.chapterIndex).toBe(1);
    expect(completed.completed).toEqual([1]);
    expect(completed.storyReputation).toBe(2);
    expect(completed.storyChoices).toEqual({ 1: "careful" });
    expect(completed.relationships?.["U Ba Than"]).toBe(2);
  });
  it("does not award the same chapter completion twice", () => {
    const completed = completeCampaignChapter(completeCampaignChapter(INITIAL_CAMPAIGN, 1), 1);
    expect(completed.completed).toEqual([1]);
  });
});

describe("character missions", () => {
  const stats = { trades: 5, wallet: 12000, visitedCities: 3, businesses: 2, employees: 0, vehicles: 2, cargo: 0 };
  it("defines four character-specific missions with meaningful rewards", () => {
    expect(CHARACTER_MISSIONS).toHaveLength(4);
    expect(new Set(CHARACTER_MISSIONS.map(mission => mission.id)).size).toBe(4);
    expect(CHARACTER_MISSIONS.every(mission => mission.reward > 0 && mission.target > 0)).toBe(true);
  });
  it("unlocks missions by campaign progress and tracks objective progress", () => {
    const mayMission = CHARACTER_MISSIONS.find(mission => mission.id === "may-market-network")!;
    expect(characterMissionAvailable(mayMission, INITIAL_CAMPAIGN)).toBe(false);
    expect(characterMissionAvailable(mayMission, { ...INITIAL_CAMPAIGN, chapterIndex: 1 })).toBe(true);
    expect(characterMissionProgress(mayMission, stats)).toBe(1);
  });
  it("claims a mission once and improves the relevant character relationship", () => {
    const mission = CHARACTER_MISSIONS[0];
    const claimed = claimCharacterMission(INITIAL_CAMPAIGN, mission);
    expect(claimed.completedMissions).toEqual([mission.id]);
    expect(claimed.relationships?.["U Ba Than"]).toBe(2);
    expect(claimCharacterMission(claimed, mission)).toBe(claimed);
  });
});

describe("reputation-based campaign endings", () => {
  it("unlocks three distinct endings at reputation thresholds", () => {
    expect(campaignEnding({ ...INITIAL_CAMPAIGN, storyReputation: 4 }).title).toBe("A HARD-WON EMPIRE");
    expect(campaignEnding({ ...INITIAL_CAMPAIGN, storyReputation: 10 }).title).toBe("A TRUSTED TRADING NETWORK");
    expect(campaignEnding({ ...INITIAL_CAMPAIGN, storyReputation: 14 }).title).toBe("THE GOLDEN LEGACY");
  });
  it("builds enough reputation for the best ending through thoughtful choices", () => {
    let state = INITIAL_CAMPAIGN;
    for (let chapter = 1; chapter <= 8; chapter += 1) state = recordStoryChoice(state, chapter, "careful");
    expect(state.storyReputation).toBe(16);
    expect(campaignEnding(state).title).toBe("THE GOLDEN LEGACY");
  });
});

describe("daily campaign mission events", () => {
  it("rotates deterministic weather, shortage and rival contracts by world day", () => {
    expect(missionEventForDay(1).kind).toBe("weather");
    expect(missionEventForDay(2).kind).toBe("shortage");
    expect(missionEventForDay(3).kind).toBe("rival-contract");
    expect(missionEventForDay(4).title).toBe(missionEventForDay(1).title);
    expect(missionEventForDay(2).id).toBe("day-2-shortage");
  });
  it("applies shortage prices and monsoon route costs only to the affected destination", () => {
    const rain = missionEventForDay(1);
    const shortage = missionEventForDay(2);
    expect(missionEventJourneyMultiplier(rain, "Bagan")).toBe(1.15);
    expect(missionEventJourneyMultiplier(rain, "Yangon")).toBe(1);
    expect(missionEventPriceMultiplier(shortage, "Pathein", "rice")).toBe(1.25);
    expect(missionEventPriceMultiplier(shortage, "Yangon", "rice")).toBe(1);
    expect(missionEventPriceMultiplier(shortage, "Pathein", "tea-leaves")).toBe(1);
  });
  it("tracks event objectives and grants rewards and relationship only once", () => {
    const event = missionEventForDay(3);
    const incomplete = { trades: 0, wallet: 5000, visitedCities: 1, businesses: 0, employees: 0, vehicles: 1, cargo: 0 };
    const complete = { ...incomplete, visitedCities: 2 };
    expect(missionEventProgress(event, incomplete)).toBe(0.5);
    expect(missionEventProgress(event, complete)).toBe(1);
    const claimed = claimMissionEvent(INITIAL_CAMPAIGN, event, complete);
    expect(missionEventClaimed(claimed, event)).toBe(true);
    expect(claimed.relationships?.["Ko Zaw Min"]).toBe(1);
    expect(claimMissionEvent(claimed, event, complete)).toBe(claimed);
    expect(claimMissionEvent(INITIAL_CAMPAIGN, event, incomplete)).toBe(INITIAL_CAMPAIGN);
  });
});

describe("competitive trade contracts", () => {
  it("offers valid goods and allows only one active contract", () => {
    expect(TRADE_CONTRACTS).toHaveLength(6);
    expect(TRADE_CONTRACTS.every(contract => GOODS.some(good => good.id === contract.goodId))).toBe(true);
    const accepted = acceptTradeContract(INITIAL_CAMPAIGN, TRADE_CONTRACTS[0].id, 4);
    expect(activeTradeContract(accepted)?.id).toBe(TRADE_CONTRACTS[0].id);
    expect(acceptTradeContract(accepted, TRADE_CONTRACTS[1].id, 4)).toBe(accepted);
  });
  it("counts only sales of the contracted good in the contracted city", () => {
    let state = acceptTradeContract(INITIAL_CAMPAIGN, "mandalay-tea-order", 5);
    state = recordContractSale(state, "Yangon", "tea-leaf");
    state = recordContractSale(state, "Mandalay", "rice");
    expect(state.activeContract?.delivered).toBe(0);
    state = recordContractSale(state, "Mandalay", "tea-leaf", 2);
    expect(state.activeContract?.delivered).toBe(2);
    expect(tradeContractProgress(state)).toBeCloseTo(2 / 3);
    state = recordContractSale(state, "Mandalay", "tea-leaf", 5);
    expect(state.activeContract?.delivered).toBe(3);
    expect(tradeContractProgress(state)).toBe(1);
  });
  it("pays contract reward, reputation and relationship once", () => {
    let state = acceptTradeContract(INITIAL_CAMPAIGN, "bagan-craft-deal", 7);
    state = recordContractSale(state, "Bagan", "lacquer", 2);
    const completed = claimTradeContract(state);
    expect(tradeContractClaimed(completed, "bagan-craft-deal")).toBe(true);
    expect(completed.activeContract).toBeUndefined();
    expect(completed.storyReputation).toBe(1);
    expect(completed.relationships?.["Ko Zaw Min"]).toBe(1);
    expect(claimTradeContract(completed)).toBe(completed);
    expect(acceptTradeContract(completed, "bagan-craft-deal", 8)).toBe(completed);
  });
});

import { INITIAL_LOGISTICS, dispatchShipment, advanceLogisticsDay, totalWarehouseUnits, warehouseCapacity, withdrawWarehouseGoods, createRecurringRoute, advanceLogisticsOperations, setRecurringRouteActive } from "../src/game/logistics";

describe("warehouse and automated logistics", () => {
  it("dispatches available stock, charges the operating cost and reserves vehicle capacity", () => {
    const result = dispatchShipment(INITIAL_LOGISTICS, INITIAL_FLEET, { rice: 8 }, {
      id: "shipment-1", from: "Yangon", to: "Mandalay", goodId: "rice", quantity: 4,
      day: 1, durationDays: 2, operatingCost: 120, capacity: 500, wallet: 1000
    });
    expect(result?.inventory.rice).toBe(4);
    expect(result?.wallet).toBe(880);
    expect(result?.state.shipments[0].status).toBe("in-transit");
    expect(dispatchShipment(INITIAL_LOGISTICS, INITIAL_FLEET, { rice: 8 }, {
      id: "bad", from: "Yangon", to: "Yangon", goodId: "rice", quantity: 4,
      day: 1, durationDays: 1, operatingCost: 10, capacity: 500, wallet: 1000
    })).toBeNull();
  });
  it("delivers automatically on arrival and does not deliver twice", () => {
    const sent = dispatchShipment(INITIAL_LOGISTICS, INITIAL_FLEET, { rice: 5 }, {
      id: "shipment-2", from: "Yangon", to: "Bagan", goodId: "rice", quantity: 3,
      day: 1, durationDays: 2, operatingCost: 50, capacity: 500, wallet: 1000
    })!;
    const early = advanceLogisticsDay(sent.state, 2, 500);
    expect(early.shipments[0].status).toBe("in-transit");
    const arrived = advanceLogisticsDay(early, 3, 500);
    expect(arrived.warehouses.Bagan.rice).toBe(3);
    expect(arrived.shipments[0].status).toBe("delivered");
    expect(advanceLogisticsDay(arrived, 3, 500)).toBe(arrived);
    expect(totalWarehouseUnits(arrived)).toBe(3);
  });
  it("holds overflow until storage space is available and supports withdrawal", () => {
    expect(warehouseCapacity(2)).toBe(1000);
    const sent = dispatchShipment(INITIAL_LOGISTICS, INITIAL_FLEET, { rice: 5 }, {
      id: "shipment-3", from: "Yangon", to: "Pathein", goodId: "rice", quantity: 5,
      day: 1, durationDays: 1, operatingCost: 20, capacity: 500, wallet: 500
    })!;
    const full = advanceLogisticsDay(sent.state, 2, 2);
    expect(full.warehouses.Pathein.rice).toBe(2);
    expect(full.shipments[0].status).toBe("awaiting-storage");
    const space = withdrawWarehouseGoods(full, "Pathein", "rice", 2)!;
    const partial = advanceLogisticsDay(space.state, 3, 2);
    expect(partial.warehouses.Pathein.rice).toBe(2);
    expect(partial.shipments[0].status).toBe("awaiting-storage");
    const moreSpace = withdrawWarehouseGoods(partial, "Pathein", "rice", 2)!;
    const completed = advanceLogisticsDay(moreSpace.state, 4, 2);
    expect(completed.warehouses.Pathein.rice).toBe(1);
    expect(completed.shipments[0].status).toBe("delivered");
    expect(withdrawWarehouseGoods(completed, "Pathein", "rice", 1)?.quantity).toBe(1);
  });
  it("rejects dispatch without funds, goods or a serviceable vehicle", () => {
    const request = { id: "invalid", from: "Yangon", to: "Mandalay", goodId: "rice", quantity: 1, day: 1, durationDays: 1, operatingCost: 100, capacity: 500, wallet: 50 };
    expect(dispatchShipment(INITIAL_LOGISTICS, INITIAL_FLEET, { rice: 2 }, request)).toBeNull();
    expect(dispatchShipment(INITIAL_LOGISTICS, INITIAL_FLEET, {}, { ...request, wallet: 500 })).toBeNull();
    const broken = { ...INITIAL_FLEET, vehicles: INITIAL_FLEET.vehicles.map(v => ({ ...v, condition: 0 })) };
    expect(dispatchShipment(INITIAL_LOGISTICS, broken, { rice: 2 }, { ...request, wallet: 500 })).toBeNull();
  });
});

describe("recurring logistics routes", () => {
  const route = { id: "route-rice", from: "Yangon", to: "Mandalay", goodId: "rice", quantity: 2, vehicleId: "starter-truck", intervalDays: 3, durationDays: 1, operatingCost: 30, nextDispatchDay: 2, active: true };
  it("creates valid routes and rejects duplicate or invalid routes", () => {
    const state = { ...INITIAL_LOGISTICS, routes: [] };
    const created = createRecurringRoute(state, route)!;
    expect(created.routes).toHaveLength(1);
    expect(createRecurringRoute(created, route)).toBeNull();
    expect(createRecurringRoute(state, { ...route, from: route.to })).toBeNull();
  });
  it("automatically dispatches from warehouse stock on its schedule", () => {
    const state = createRecurringRoute({ ...INITIAL_LOGISTICS, warehouses: { Yangon: { rice: 5 } }, routes: [] }, route)!;
    const result = advanceLogisticsOperations(state, 2, 500, INITIAL_FLEET, 100);
    expect(result.dispatched).toEqual(["route-rice"]);
    expect(result.wallet).toBe(70);
    expect(result.state.warehouses.Yangon.rice).toBe(3);
    expect(result.state.shipments[0].arrivalDay).toBe(3);
    expect(result.state.routes[0].nextDispatchDay).toBe(5);
    expect(advanceLogisticsOperations(result.state, 2, 500, INITIAL_FLEET, 70).state).toBe(result.state);
  });
  it("reserves each vehicle for only one shipment in a daily dispatch pass", () => {
    const second = { ...route, id: "route-tea", goodId: "tea-leaf", quantity: 1 };
    const state = createRecurringRoute(
      createRecurringRoute({ ...INITIAL_LOGISTICS, warehouses: { Yangon: { rice: 4, "tea-leaf": 2 } }, routes: [] }, route)!,
      second
    )!;
    const result = advanceLogisticsOperations(state, 2, 500, INITIAL_FLEET, 200);
    expect(result.dispatched).toEqual(["route-rice"]);
    expect(result.state.shipments).toHaveLength(1);
    expect(result.state.routes.find(item => item.id === "route-tea")?.nextDispatchDay).toBe(3);
    expect(result.state.warehouses.Yangon["tea-leaf"]).toBe(2);
  });
  it("does not dispatch recurring loads larger than vehicle capacity or malformed costs", () => {
    const oversized = { ...route, quantity: 301 };
    const state = createRecurringRoute({ ...INITIAL_LOGISTICS, warehouses: { Yangon: { rice: 500 } }, routes: [] }, oversized)!;
    const result = advanceLogisticsOperations(state, 2, 500, INITIAL_FLEET, 500);
    expect(result.dispatched).toHaveLength(0);
    expect(result.wallet).toBe(500);
    expect(result.state.warehouses.Yangon.rice).toBe(500);
    const malformed = { ...route, operatingCost: Number.NaN };
    const badState = { ...INITIAL_LOGISTICS, warehouses: { Yangon: { rice: 5 } }, routes: [malformed] };
    const badResult = advanceLogisticsOperations(badState, 2, 500, INITIAL_FLEET, 500);
    expect(badResult.dispatched).toHaveLength(0);
    expect(Number.isFinite(badResult.wallet)).toBe(true);
  });
  it("waits for stock or funds and retries on the following day", () => {
    const state = createRecurringRoute({ ...INITIAL_LOGISTICS, warehouses: { Yangon: { rice: 1 } }, routes: [] }, route)!;
    const noStock = advanceLogisticsOperations(state, 2, 500, INITIAL_FLEET, 100);
    expect(noStock.dispatched).toHaveLength(0);
    expect(noStock.state.routes[0].nextDispatchDay).toBe(3);
    const withStock = { ...noStock.state, warehouses: { Yangon: { rice: 4 } } };
    const noFunds = advanceLogisticsOperations(withStock, 3, 500, INITIAL_FLEET, 0);
    expect(noFunds.dispatched).toHaveLength(0);
    expect(noFunds.state.routes[0].nextDispatchDay).toBe(4);
    const paused = setRecurringRouteActive(noFunds.state, "route-rice", false);
    expect(advanceLogisticsOperations(paused, 4, 500, INITIAL_FLEET, 100).dispatched).toHaveLength(0);
  });
});


describe("logistics input hardening", () => {
  it("rejects non-finite and invalid manual shipment values without mutating stock or funds", () => {
    const base = { id: "safe", from: "Yangon", to: "Mandalay", goodId: "rice", quantity: 1, day: 1, durationDays: 1, operatingCost: 10, capacity: 300, wallet: 100 };
    for (const request of [
      { ...base, quantity: Number.NaN },
      { ...base, operatingCost: Number.POSITIVE_INFINITY },
      { ...base, wallet: Number.NaN },
      { ...base, capacity: 0 },
      { ...base, durationDays: 0 },
      { ...base, day: Number.NaN }
    ]) {
      expect(dispatchShipment(INITIAL_LOGISTICS, INITIAL_FLEET, { rice: 3 }, request)).toBeNull();
    }
  });
  it("rejects malformed recurring routes and ignores invalid logistics clock inputs", () => {
    const route = { id: "safe-route", from: "Yangon", to: "Bagan", goodId: "rice", quantity: 1, vehicleId: "starter-truck", intervalDays: 3, durationDays: 1, operatingCost: 10, nextDispatchDay: 2, active: true };
    expect(createRecurringRoute(INITIAL_LOGISTICS, { ...route, quantity: Number.NaN })).toBeNull();
    expect(createRecurringRoute(INITIAL_LOGISTICS, { ...route, intervalDays: 0 })).toBeNull();
    expect(createRecurringRoute(INITIAL_LOGISTICS, { ...route, operatingCost: Number.POSITIVE_INFINITY })).toBeNull();
    expect(advanceLogisticsDay(INITIAL_LOGISTICS, Number.NaN, 500)).toBe(INITIAL_LOGISTICS);
    expect(advanceLogisticsDay(INITIAL_LOGISTICS, 2, Number.NaN)).toBe(INITIAL_LOGISTICS);
    expect(advanceLogisticsOperations(INITIAL_LOGISTICS, Number.NaN, 500, INITIAL_FLEET, 100).state).toBe(INITIAL_LOGISTICS);
  });
  it("rejects invalid warehouse withdrawals and treats invalid capacity as zero", () => {
    const stocked = { ...INITIAL_LOGISTICS, warehouses: { Yangon: { rice: 4 } } };
    expect(withdrawWarehouseGoods(stocked, "Yangon", "rice", Number.NaN)).toBeNull();
    expect(withdrawWarehouseGoods(stocked, "Yangon", "rice", -1)).toBeNull();
    expect(warehouseCapacity(Number.NaN)).toBe(0);
    expect(totalWarehouseUnits({ ...stocked, warehouses: { Yangon: { rice: Number.NaN } } })).toBe(0);
  });
});

describe("cargo malformed-state protection", () => {
  it("ignores malformed cargo counts and falls back when a fleet has no vehicles", () => {
    expect(cargoUnits({ rice: 4, fish: Number.NaN, tea: -8, coffee: Number.POSITIVE_INFINITY, mango: 1.9 })).toBe(5);
    expect(cargoUnits({ rice: Number.NaN, tea: -1 })).toBe(0);
    const emptyFleet = { ...INITIAL_FLEET, vehicles: [], selectedVehicleId: "missing" };
    expect(loadCargo(emptyFleet, { rice: 10 }, "rice", 4)?.fleet.cargo.rice).toBe(4);
  });
  it("rejects malformed stock, quantities, and vehicle capacity without corrupting inventory", () => {
    expect(loadCargo(INITIAL_FLEET, { rice: Number.NaN }, "rice", 2)).toBeNull();
    expect(loadCargo(INITIAL_FLEET, { rice: 4 }, "rice", Number.POSITIVE_INFINITY)).toBeNull();
    const invalidCapacity = { ...INITIAL_FLEET, vehicles: [{ ...INITIAL_FLEET.vehicles[0], capacity: Number.NaN }] };
    expect(loadCargo(invalidCapacity, { rice: 4 }, "rice", 2)).toBeNull();
    const malformedCargo = { ...INITIAL_FLEET, cargo: { rice: Number.NaN } };
    const loaded = loadCargo(malformedCargo, { rice: 3 }, "rice", 2);
    expect(loaded?.fleet.cargo.rice).toBe(2);
    expect(loaded?.inventory.rice).toBe(1);
  });
  it("sanitizes malformed carried stock and destination inventory during unloading", () => {
    const fleet = { ...INITIAL_FLEET, cargo: { rice: Number.POSITIVE_INFINITY } };
    expect(unloadCargo(fleet, { rice: 2 }, "rice", 1)).toBeNull();
    const valid = { ...INITIAL_FLEET, cargo: { rice: 3 } };
    const result = unloadCargo(valid, { rice: Number.NaN }, "rice", 2);
    expect(result?.fleet.cargo.rice).toBe(1);
    expect(result?.inventory.rice).toBe(2);
    expect(unloadCargo(valid, {}, "rice", Number.NaN)).toBeNull();
  });
});

describe("average cost accounting and save migration", () => {
  it("uses weighted-average acquisition cost for buys and realized sales", () => {
    const market = { ...INITIAL_MARKET, inventory: { rice: 2 }, costBasis: { rice: 100 } };
    const bought = applyPurchaseCostBasis(market, "rice", 1, 160);
    expect(bought.costBasis?.rice).toBe(120);
    expect(saleProfitAtAverageCost(bought, "rice", 1, 150)).toBe(30);
    expect(saleProfitAtAverageCost(bought, "rice", 2, 300)).toBe(60);
  });
  it("decrements stock on sale and clears basis only when fully liquidated", () => {
    const market = { ...INITIAL_MARKET, inventory: { rice: 2 }, costBasis: { rice: 150 } };
    const partial = applySaleCostBasis(market, "rice", 1);
    expect(partial.inventory.rice).toBe(1);
    expect(partial.costBasis?.rice).toBe(150);
    const soldOut = applySaleCostBasis(market, "rice", 2);
    expect(soldOut.inventory.rice).toBe(0);
    expect(soldOut.costBasis?.rice).toBeUndefined();
    expect(applySaleCostBasis(market, "rice", 3)).toBe(market);
    expect(applySaleCostBasis(market, "rice", 0)).toBe(market);
  });
  it("migrates older saves and safely normalizes malformed market values", () => {
    const migrated = migrateMarketState({ wallet: Number.NaN, inventory: { rice: 3.8, fish: -4, tea: Number.NaN }, transactions: Number.NaN } as any);
    expect(migrated.wallet).toBe(INITIAL_MARKET.wallet);
    expect(migrated.inventory.rice).toBe(3);
    expect(migrated.inventory.fish).toBe(0);
    expect(migrated.costBasis?.rice).toBe(120);
    expect(migrated.transactions).toBe(0);
    expect(migrateMarketState({ inventory: { rice: 1 }, costBasis: { rice: 250 } }).costBasis?.rice).toBe(250);
  });
});

import { CITY_QUESTS, cityQuestProgress, cityQuestReady, claimCityQuest, cityReputationLevel, INITIAL_CITY_QUEST_STATE } from "../src/game/cityQuests";
import { stopsForCity } from "../src/game/cityExplore";
describe("city NPC quests and local reputation", () => {
 it("provides one distinct quest per city and valid objectives",()=>{expect(CITY_QUESTS).toHaveLength(9);expect(new Set(CITY_QUESTS.map(q=>q.id)).size).toBe(9);expect(CITY_QUESTS.every(q=>q.objective>0&&q.reward>0&&q.reputation>0)).toBe(true);});
 it("provides local discovery stops and a distinct quest for all eight core cities",()=>{const cities=["Yangon","Mandalay","Bagan","Taunggyi","Mawlamyine","Dawei","Sittwe","Inle"];expect(cities.every(city=>CITY_QUESTS.some(q=>q.city===city)&&stopsForCity(city).length>=2)).toBe(true);});
 it("progresses from city stop discovery and only becomes claimable at its objective",()=>{const q=CITY_QUESTS[0];const stops=["yangon-0"];expect(cityQuestProgress(q,stops)).toBe(1);expect(cityQuestReady(q,stops,INITIAL_CITY_QUEST_STATE)).toBe(false);expect(cityQuestReady(q,[...stops,"yangon-1"],INITIAL_CITY_QUEST_STATE)).toBe(true);});
 it("claims once, awards reputation and safely handles duplicate claims",()=>{const q=CITY_QUESTS[0];const explored=["yangon-0","yangon-1"];const claimed=claimCityQuest(q,INITIAL_CITY_QUEST_STATE,explored);expect(claimed.claimed).toContain(q.id);expect(claimed.reputation.Yangon).toBe(2);expect(claimCityQuest(q,claimed,explored)).toBe(claimed);expect(cityReputationLevel(8)).toBe("Community Champion");expect(cityReputationLevel(0)).toBe("Newcomer");});
});

import { cityReputationBuyDiscount, reputationAdjustedPurchasePrice } from "../src/game/cityQuests";
describe("reputation purchase discount",()=>{it("applies progressive discount capped at ten percent",()=>{expect(cityReputationBuyDiscount(0)).toBe(0);expect(cityReputationBuyDiscount(2)).toBe(0.04);expect(cityReputationBuyDiscount(100)).toBe(0.1);expect(reputationAdjustedPurchasePrice(1000,2)).toBe(960);expect(reputationAdjustedPurchasePrice(1000,20)).toBe(900);});it("sanitizes invalid quotes",()=>{expect(reputationAdjustedPurchasePrice(Number.NaN,3)).toBe(0);expect(reputationAdjustedPurchasePrice(-50,0)).toBe(0);});});

import { campaignRelationshipRewardBonus } from "../src/game/campaign";
describe("relationship chapter reward bonus",()=>{
 it("rewards positive relationship trust and caps the bonus at twenty-five percent",()=>{
  expect(campaignRelationshipRewardBonus(INITIAL_CAMPAIGN,1000)).toBe(0);
  expect(campaignRelationshipRewardBonus({...INITIAL_CAMPAIGN,relationships:{"U Ba Than":3,"မေသဇင်":2}},1000)).toBe(50);
  expect(campaignRelationshipRewardBonus({...INITIAL_CAMPAIGN,relationships:{"U Ba Than":10,"မေသဇင်":10,"Captain Aung Kyaw":10,"Ko Zaw Min":10}},1000)).toBe(250);
 });
 it("ignores negative trust and malformed reward inputs",()=>{
  expect(campaignRelationshipRewardBonus({...INITIAL_CAMPAIGN,relationships:{"U Ba Than":-5}},1000)).toBe(0);
  expect(campaignRelationshipRewardBonus(INITIAL_CAMPAIGN,Number.NaN)).toBe(0);
 });
});

describe("contract partner reward bonus", () => {
  it("adds partner trust bonus to completed-contract payouts with a 20% cap", () => {
    const contract = TRADE_CONTRACTS[0];
    expect(contractRelationshipBonus(INITIAL_CAMPAIGN, contract)).toBe(0);
    expect(contractRelationshipBonus({ ...INITIAL_CAMPAIGN, relationships: { ...INITIAL_CAMPAIGN.relationships, [contract.relationship]: 3 } }, contract)).toBe(Math.floor(contract.reward * 0.06));
    expect(contractRelationshipBonus({ ...INITIAL_CAMPAIGN, relationships: { ...INITIAL_CAMPAIGN.relationships, [contract.relationship]: 10 } }, contract)).toBe(Math.floor(contract.reward * 0.2));
  });
  it("ignores negative trust and safely handles malformed rewards", () => {
    const contract = { ...TRADE_CONTRACTS[0], reward: -500 };
    expect(contractRelationshipBonus({ ...INITIAL_CAMPAIGN, relationships: { ...INITIAL_CAMPAIGN.relationships, [contract.relationship]: -5 } }, contract)).toBe(0);
    expect(contractRelationshipBonus(INITIAL_CAMPAIGN, { ...contract, reward: Number.NaN })).toBe(0);
  });
});

describe("relationship-gated contracts", () => { it("requires partner trust and keeps base contracts open", () => { const c = TRADE_CONTRACTS.find(x => x.relationshipRequired === 3)!; expect(contractUnlocked(INITIAL_CAMPAIGN, c)).toBe(false); expect(contractUnlocked({ ...INITIAL_CAMPAIGN, relationships: { ...INITIAL_CAMPAIGN.relationships, [c.relationship]: 3 } }, c)).toBe(true); expect(contractUnlocked(INITIAL_CAMPAIGN, TRADE_CONTRACTS[0])).toBe(true); }); });


import { validateImportedSave } from "../src/game/saveValidation";
describe("save import validation", () => {
  const valid = { traderName: "Trader", companyName: "Company", worldDay: 3, visitedCities: ["Yangon"], market: { wallet: 500, inventory: { rice: 2 }, costBasis: { rice: 120 } } };
  it("accepts valid saves and optional older fields", () => { expect(validateImportedSave(valid)).toBe(true); expect(validateImportedSave({ traderName: "Old trader", companyName: "Old company", market: { wallet: 0, inventory: {} } })).toBe(true); });
  it("rejects malformed fields and unreasonable values", () => { expect(validateImportedSave(null)).toBe(false); expect(validateImportedSave({ ...valid, traderName: " " })).toBe(false); expect(validateImportedSave({ ...valid, companyName: "x".repeat(101) })).toBe(false); expect(validateImportedSave({ ...valid, worldDay: Number.NaN })).toBe(false); expect(validateImportedSave({ ...valid, visitedCities: [4] })).toBe(false); expect(validateImportedSave({ ...valid, market: { wallet: -1, inventory: {} } })).toBe(false); expect(validateImportedSave({ ...valid, market: { wallet: 10, inventory: { rice: Number.NaN } } })).toBe(false); expect(validateImportedSave({ ...valid, market: { wallet: 10, inventory: { rice: 1000001 } } })).toBe(false); expect(validateImportedSave({ ...valid, market: { wallet: 10, inventory: {}, costBasis: { rice: -1 } } })).toBe(false); });
});


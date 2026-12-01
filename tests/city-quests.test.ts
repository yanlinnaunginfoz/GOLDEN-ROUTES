import { describe, expect, it } from "vitest";
import { CITY_QUESTS, INITIAL_CITY_QUEST_STATE, cityQuestsFor, cityQuestProgress, cityQuestReady, claimCityQuest, cityReputationLevel, cityReputationBuyDiscount, reputationAdjustedPurchasePrice } from "../src/game/cityQuests";
import { CITY_STOPS, stopsForCity } from "../src/game/cityExplore";

describe("city exploration and reputation quests", () => {
  it("provides three distinct local stops for all nine trading cities", () => {
    expect(CITY_STOPS).toHaveLength(27);
    expect(new Set(CITY_STOPS.map(stop => stop.id)).size).toBe(27);
    for (const city of ["Yangon", "Mandalay", "Bagan", "Pathein", "Taunggyi", "Mawlamyine", "Dawei", "Sittwe", "Inle"]) expect(stopsForCity(city)).toHaveLength(3);
  });
  it("progress is city-specific, deduplicated, and capped at the objective", () => {
    const quest = cityQuestsFor("Yangon")[0];
    expect(cityQuestProgress(quest, ["yangon-0"])).toBe(1);
    expect(cityQuestProgress(quest, ["yangon-0", "yangon-0", "yangon-1", "bagan-6"])).toBe(2);
    expect(cityQuestProgress(quest, ["bagan-6", "bagan-7"])).toBe(0);
  });
  it("only allows ready quests to be claimed once", () => {
    const quest = cityQuestsFor("Yangon")[0], explored = ["yangon-0", "yangon-1"];
    expect(cityQuestReady(quest, explored, INITIAL_CITY_QUEST_STATE)).toBe(true);
    const claimed = claimCityQuest(quest, INITIAL_CITY_QUEST_STATE, explored);
    expect(claimed.claimed).toContain(quest.id);
    expect(claimed.reputation.Yangon).toBe(quest.reputation);
    expect(claimCityQuest(quest, claimed, explored)).toBe(claimed);
    expect(cityQuestReady(quest, explored, claimed)).toBe(false);
  });
  it("awards reputation tiers and caps the purchase discount at ten percent", () => {
    expect(cityReputationLevel(0)).toBe("Newcomer");
    expect(cityReputationLevel(2)).toBe("Friendly");
    expect(cityReputationLevel(4)).toBe("Trusted Visitor");
    expect(cityReputationLevel(8)).toBe("Community Champion");
    expect(cityReputationLevel(Number.NaN)).toBe("Newcomer");
    expect(cityReputationBuyDiscount(3)).toBe(0.06);
    expect(cityReputationBuyDiscount(99)).toBe(0.1);
    expect(cityReputationBuyDiscount(Number.NaN)).toBe(0);
    expect(cityReputationBuyDiscount(-10)).toBe(0);
    expect(reputationAdjustedPurchasePrice(1000, 3)).toBe(940);
    expect(reputationAdjustedPurchasePrice(1000, 99)).toBe(900);
    expect(reputationAdjustedPurchasePrice(1000, Number.NaN)).toBe(1000);
    expect(reputationAdjustedPurchasePrice(-1, 4)).toBe(0);
  });
  it("contains one quest per city and positive rewards", () => {
    expect(CITY_QUESTS).toHaveLength(9);
    expect(new Set(CITY_QUESTS.map(q => q.city)).size).toBe(9);
    expect(CITY_QUESTS.every(q => q.reward > 0 && q.objective > 0 && q.reputation > 0)).toBe(true);
  });
});

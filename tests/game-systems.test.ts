import { describe, expect, it } from "vitest";
import { GOODS, INITIAL_MARKET, cityPrice } from "../src/game/economy";
import { INITIAL_FLEET, cargoUnits, loadCargo, unloadCargo } from "../src/game/fleet";
import { INITIAL_BUSINESS, advanceBusinessDay, businessDailyExpenses, businessDailyIncome } from "../src/game/business";
import { CAMPAIGN_CHAPTERS, campaignComplete, campaignProgress } from "../src/game/campaign";
import { INITIAL_RIVALS, simulateRivalDays } from "../src/game/rivals";
import { marketEventForDay, marketEventMultiplier } from "../src/game/marketEvents";
import { journeyQuote } from "../src/game/transport";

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
  it("starts with the intended player funds and stock", () => {
    expect(INITIAL_MARKET.wallet).toBe(10000);
    expect(INITIAL_MARKET.inventory.rice).toBe(5);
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
  it("returns positive transport quotes with the selected mode capacity", () => {
    const quote = journeyQuote("Yangon", "Mandalay", "truck");
    expect(quote.km).toBeGreaterThan(0);
    expect(quote.fare).toBeGreaterThan(0);
    expect(quote.capacity).toBe(300);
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
  it("upgrades older saves without rival inventory fields", () => {
    const legacy = {
      lastSimulatedDay: 1,
      traders: INITIAL_RIVALS.traders.map(({ inventory, goodsBought, goodsSold, lastTrade, ...trader }) => trader)
    };
    const advanced = simulateRivalDays(legacy, 3);
    expect(advanced.traders.every(r => r.inventory && typeof r.goodsBought === "number" && typeof r.goodsSold === "number")).toBe(true);
  });
});

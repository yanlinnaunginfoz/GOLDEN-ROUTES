import { describe, expect, it } from "vitest";
import { validateImportedSave } from "../src/game/saveValidation";

const validSave = () => ({ traderName: "Trader", companyName: "Company", market: { wallet: 10000, totalProfit: 0, transactions: 0, inventory: { rice: 5 }, costBasis: { rice: 120 } }, worldDay: 1, visitedCities: ["Yangon"] });

describe("imported save validation", () => {
  it("accepts valid current and legacy saves", () => {
    expect(validateImportedSave(validSave())).toBe(true);
    expect(validateImportedSave({ traderName: "Old trader", companyName: "Old company", market: { wallet: 0, inventory: {} } })).toBe(true);
  });
  it("rejects fractional, negative, or unsafe wallet values", () => {
    for (const wallet of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN]) expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, wallet } })).toBe(false);
  });
  it("rejects malformed inventory quantities and container types", () => {
    for (const quantity of [-1, 1.5, 1_000_001, Infinity]) expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, inventory: { rice: quantity } } })).toBe(false);
    expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, inventory: [] } })).toBe(false);
    expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, inventory: Object.fromEntries(Array.from({length:1001},(_,i)=>["item"+i,1])) } })).toBe(false);
  });
  it("rejects invalid profit or transaction counter", () => {
    expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, totalProfit: Infinity } })).toBe(false);
    expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, transactions: -1 } })).toBe(false);
    expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, transactions: 2.5 } })).toBe(false);
  });
  it("rejects malformed cost basis maps and values", () => {
    expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, costBasis: [] } })).toBe(false);
    for (const basis of [-1, Infinity, "120"]) expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, costBasis: { rice: basis } } })).toBe(false);
    expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, costBasis: Object.fromEntries(Array.from({length:1001},(_,i)=>["item"+i,1])) } })).toBe(false);
  });
  it("rejects malformed or excessively long optional arrays", () => {
    expect(validateImportedSave({ ...validSave(), visitedCities: "Yangon" })).toBe(false);
    expect(validateImportedSave({ ...validSave(), exploredStops: Array(1001).fill("stop") })).toBe(false);
    expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, history: Array(1001).fill({}) } })).toBe(false);
  });
  it("bounds optional fleet, business and logistics save containers", () => {
    expect(validateImportedSave({ ...validSave(), fleet: { vehicles: Array(101).fill({}) } })).toBe(false);
    expect(validateImportedSave({ ...validSave(), business: { employees: Array(201).fill({}) } })).toBe(false);
    expect(validateImportedSave({ ...validSave(), logistics: { routes: Array(201).fill({}) } })).toBe(false);
    expect(validateImportedSave({ ...validSave(), logistics: { warehouses: { Yangon: Object.fromEntries(Array.from({length:1001},(_,i)=>["item"+i,1])) } } })).toBe(false);
    expect(validateImportedSave({ ...validSave(), fleet: { vehicles: [], cargo: {} }, business: { buildings: [], employees: [] }, logistics: { routes: [], shipments: [], warehouses: {} } })).toBe(true);
  });
  it("accepts fractional weighted-average cost basis", () => expect(validateImportedSave({ ...validSave(), market: { ...validSave().market, costBasis: { rice: 123.45 } } })).toBe(true));
});

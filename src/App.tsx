import { useEffect, useState, type ChangeEvent } from "react";
import { recoverSaveCandidate } from "./game/saveRecovery";
import PhaserWorldMap from "./game/PhaserWorldMap";
import CityScene from "./game/CityScene";
import { stopsForCity } from "./game/cityExplore";
import { cityQuestsFor, cityQuestProgress, cityQuestReady, claimCityQuest, cityReputationLevel, cityReputationBuyDiscount, reputationAdjustedPurchasePrice, INITIAL_CITY_QUEST_STATE, type CityQuestState } from "./game/cityQuests";
import { GOODS, INITIAL_MARKET, cityPrice, recordMarketTransaction, applyPurchaseCostBasis, applySaleCostBasis, saleProfitAtAverageCost, migrateMarketState, formatMMK, inventoryCostValue, summarizeMarketLedger, type MarketState } from "./game/economy";
import { TRANSPORTS, journeyQuote, journeyEvent, type TransportMode } from "./game/transport";
import { INITIAL_FLEET, VEHICLE_CATALOG, cargoUnits, loadCargo, unloadCargo, selectedVehicle, type FleetState } from "./game/fleet";
import { INITIAL_BUSINESS, BUSINESS_CATALOG, EMPLOYEE_CATALOG, businessDailyIncome, businessDailyExpenses, advanceBusinessDay, type BusinessState, type BusinessType, type EmployeeRole } from "./game/business";
import { CAMPAIGN_CHAPTERS, INITIAL_CAMPAIGN, campaignComplete, campaignProgress, recordStoryChoice, campaignEnding, completeCampaignChapter, relationshipStatus, campaignRelationshipRewardBonus, type CampaignState, type CampaignStats } from "./game/campaign";
import { marketEventForDay, marketEventMultiplier } from "./game/marketEvents";
import { INITIAL_RIVALS, rivalMarketMultiplier, simulateRivalDays, type RivalState } from "./game/rivals";
import { GAME_CHARACTERS } from "./game/characters";
import { getChapterDialogue, getDialogueNode } from "./game/dialogue";
import { CHARACTER_MISSIONS, characterMissionAvailable, characterMissionProgress, claimCharacterMission } from "./game/missions";
import { missionEventForDay, missionEventProgress, missionEventClaimed, claimMissionEvent, missionEventPriceMultiplier, missionEventJourneyMultiplier } from "./game/missionEvents";
import { TRADE_CONTRACTS, activeTradeContract, acceptTradeContract, recordContractSale, tradeContractProgress, tradeContractClaimed, claimTradeContract, contractRelationshipBonus, contractUnlocked } from "./game/contracts";
import { INITIAL_LOGISTICS, dispatchShipment, advanceLogisticsOperations, totalWarehouseUnits, warehouseCapacity, withdrawWarehouseGoods, createRecurringRoute, setRecurringRouteActive, type LogisticsState } from "./game/logistics";
import { validateImportedSave } from "./game/saveValidation";

type Profile = { cityQuestState?: CityQuestState; exploredStops?: string[]; traderName: string; companyName: string; avatar?: string; selectedCity?: string; currentCity?: string; market?: MarketState; fleet?: FleetState; business?: BusinessState; worldDay?: number; visitedCities?: string[]; campaign?: CampaignState; rivals?: RivalState; logistics?: LogisticsState; saveVersion?: number };
const PROFILE_KEY = "golden-routes-profile";
const slotKey = (slot: number) => `golden-routes-save-slot-${slot}`;
const AVATAR_CHOICES = ["🧑‍💼", "👩‍💼", "🧔🏻", "👩🏻‍💼", "🧑🏻‍✈️", "👨🏻‍✈️"];
const cities = [
  { name: "Yangon", region: "Lower Myanmar", specialty: "Port • Textiles", description: "Your starting trading hub and gateway to the sea." },
  { name: "Mandalay", region: "Central Myanmar", specialty: "Silk • Handicrafts", description: "A central market known for traditional crafts." },
  { name: "Bagan", region: "Dry Zone", specialty: "Lacquerware • Crafts", description: "Discover handcrafted goods and a historic trade town." },
  { name: "Taunggyi", region: "Shan Highlands", specialty: "Tea • Coffee", description: "Highland produce brings new opportunities." },
  { name: "Mawlamyine", region: "Southern Coast", specialty: "Seafood • Rubber", description: "A coastal market with southern trade goods." },
  { name: "Dawei", region: "Tanintharyi Coast", specialty: "Cashew • Fishery", description: "A southern coastal port with regional produce." },
  { name: "Sittwe", region: "Rakhine Coast", specialty: "Rice • Marine trade", description: "A western gateway for coastal commerce." },
  { name: "Inle", region: "Shan Highlands", specialty: "Tomato • Handicrafts", description: "Floating gardens and highland craft markets." },
];
function readProfile(slot = 1): Profile | null {
  const saved = recoverSaveCandidate<Profile>([localStorage.getItem(slotKey(slot)), slot === 1 ? localStorage.getItem(PROFILE_KEY) : null, localStorage.getItem(slotKey(slot) + "-backup")], (value): value is Profile => !!value && typeof value === "object" && !Array.isArray(value) && !!(value as Profile).market && Number.isFinite((value as Profile).market?.wallet) && ((value as Profile).market?.wallet ?? -1) >= 0);
  if (!saved) return null;
  const market = migrateMarketState(saved.market);
  const vehicles = saved.fleet?.vehicles?.length ? saved.fleet.vehicles : INITIAL_FLEET.vehicles;
  const selectedVehicleId = vehicles.some(vehicle => vehicle.id === saved.fleet?.selectedVehicleId) ? saved.fleet!.selectedVehicleId : vehicles[0].id;
  return { ...saved, logistics: { ...INITIAL_LOGISTICS, ...(saved.logistics ?? {}), routes: saved.logistics?.routes ?? [], shipments: saved.logistics?.shipments ?? [], warehouses: saved.logistics?.warehouses ?? {}, warehouseCostBasis: saved.logistics?.warehouseCostBasis ?? {} }, saveVersion: 10, business: { ...INITIAL_BUSINESS, ...(saved.business ?? {}), buildings: saved.business?.buildings ?? [], employees: saved.business?.employees ?? [] }, worldDay: saved.worldDay ?? 1, visitedCities: saved.visitedCities?.length ? saved.visitedCities : [saved.currentCity ?? "Yangon"], campaign: { ...INITIAL_CAMPAIGN, ...(saved.campaign ?? {}), completed: saved.campaign?.completed ?? [] }, rivals: { ...INITIAL_RIVALS, ...(saved.rivals ?? {}), traders: (saved.rivals?.traders ?? INITIAL_RIVALS.traders).map(trader => ({ ...trader, inventory: trader.inventory ?? {}, goodsBought: trader.goodsBought ?? 0, goodsSold: trader.goodsSold ?? 0, lastTrade: trader.lastTrade ?? "No recent trade" })) }, fleet: { ...INITIAL_FLEET, ...(saved.fleet ?? {}), vehicles: vehicles.map(vehicle => ({ ...vehicle, level: vehicle.level ?? 1 })), selectedVehicleId, cargo: { ...INITIAL_FLEET.cargo, ...(saved.fleet?.cargo ?? {}) } }, market };
}
function persist(profile: Profile, slot = 1) {
  const key = slotKey(slot);
  const serialized = JSON.stringify({ ...profile, saveVersion: 10 });
  try {
    const previous = localStorage.getItem(key);
    if (previous) localStorage.setItem(key + "-backup", previous);
    localStorage.setItem(key, serialized);
    if (slot === 1) localStorage.setItem(PROFILE_KEY, serialized);
  } catch (error) {
    // Restore the previous known-good save if the primary write was interrupted.
    if (!localStorage.getItem(key) && localStorage.getItem(key + "-backup")) localStorage.setItem(key, localStorage.getItem(key + "-backup")!);
    throw error;
  }
}

export default function App() {
  const [screen, setScreen] = useState<"menu" | "new-game" | "map" | "market" | "journey" | "garage" | "business" | "campaign" | "travel" | "arrival" | "rivals" | "codex" | "explore">("menu");
  const [activeSlot, setActiveSlot] = useState(1);
  const [profile, setProfile] = useState<Profile | null>(() => readProfile(1));
  const [traderName, setTraderName] = useState(profile?.traderName ?? "");
  const [companyName, setCompanyName] = useState(profile?.companyName ?? "");
  const [avatar, setAvatar] = useState(profile?.avatar ?? AVATAR_CHOICES[0]);
  const [selectedCity, setSelectedCity] = useState<string | null>(profile?.selectedCity ?? "Yangon");
  const [currentCity, setCurrentCity] = useState(profile?.currentCity ?? "Yangon");
  const [market, setMarket] = useState<MarketState>(profile?.market ?? INITIAL_MARKET);
  const [fleet, setFleet] = useState<FleetState>(profile?.fleet ?? INITIAL_FLEET);
  const [business, setBusiness] = useState<BusinessState>(profile?.business ?? INITIAL_BUSINESS);
  const [worldDay, setWorldDay] = useState(profile?.worldDay ?? 1);
  const [visitedCities, setVisitedCities] = useState<string[]>(profile?.visitedCities ?? ["Yangon"]);
  const [campaign, setCampaign] = useState<CampaignState>(profile?.campaign ?? INITIAL_CAMPAIGN);
  const [rivals, setRivals] = useState<RivalState>(profile?.rivals ?? INITIAL_RIVALS);
  const [logistics, setLogistics] = useState<LogisticsState>(profile?.logistics ?? INITIAL_LOGISTICS);
  const [cityQuestState, setCityQuestState] = useState<CityQuestState>(profile?.cityQuestState ?? INITIAL_CITY_QUEST_STATE);
  const [notice, setNotice] = useState("Your trading journey begins with 10,000 ကျပ်.");
  const [travelReport, setTravelReport] = useState<{ from: string; to: string; mode: TransportMode; hours: number; fare: number; eventTitle: string; eventDescription: string } | null>(null);
  const [travelProgress, setTravelProgress] = useState(0);
  const [dialogueNodeId, setDialogueNodeId] = useState<string | null>(null);

  useEffect(() => {
    if (!travelReport) { setTravelProgress(0); return; }
    setTravelProgress(0);
    const duration = Math.max(5000, Math.min(16000, travelReport.hours * 180));
    const started = Date.now();
    const timer = window.setInterval(() => {
      const progress = Math.min(1, (Date.now() - started) / duration);
      setTravelProgress(progress);
      if (progress >= 1) {
        window.clearInterval(timer);
        const nextVisited = Array.from(new Set([...visitedCities, travelReport.to]));
        setCurrentCity(travelReport.to); setSelectedCity(travelReport.to); setVisitedCities(nextVisited);
        if (profile) {
          const next = { ...profile, currentCity: travelReport.to, selectedCity: travelReport.to, visitedCities: nextVisited, market, fleet, logistics, saveVersion: 10 };
          persist(next, activeSlot); setProfile(next);
        }
        setNotice(travelReport.eventTitle + ": " + travelReport.eventDescription + " Journey complete — " + travelReport.hours + " game hours, " + travelReport.fare.toLocaleString() + " ကျပ်.");
        setScreen("arrival");
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [travelReport]);
  function updateSave(nextMarket: MarketState, city = selectedCity ?? "Yangon", currentProfile = profile, currentRivals = rivals) {
    setMarket(nextMarket); setRivals(currentRivals);
    if (currentProfile) {
      const next = { ...currentProfile, selectedCity: city, market: nextMarket, fleet, business, worldDay, visitedCities, campaign, rivals: currentRivals, logistics, cityQuestState, saveVersion: 10 };
      persist(next, activeSlot); setProfile(next);
    }
  }
  function beginAdventure() {
    if (!traderName.trim() || !companyName.trim()) return;
    const next: Profile = { traderName: traderName.trim(), companyName: companyName.trim(), avatar, selectedCity: "Yangon", currentCity: "Yangon", market: INITIAL_MARKET, fleet: INITIAL_FLEET, business: INITIAL_BUSINESS, worldDay: 1, visitedCities: ["Yangon"], campaign: INITIAL_CAMPAIGN, rivals: INITIAL_RIVALS, logistics: INITIAL_LOGISTICS, cityQuestState: INITIAL_CITY_QUEST_STATE, saveVersion: 10 };
    persist(next, activeSlot); setProfile(next); setMarket(INITIAL_MARKET); setFleet(INITIAL_FLEET); setBusiness(INITIAL_BUSINESS); setWorldDay(1); setVisitedCities(["Yangon"]); setCampaign(INITIAL_CAMPAIGN); setRivals(INITIAL_RIVALS); setLogistics(INITIAL_LOGISTICS); setCityQuestState(INITIAL_CITY_QUEST_STATE); setSelectedCity("Yangon"); setCurrentCity("Yangon"); setNotice("Welcome! Your first stock is ready to trade."); setScreen("map");
  }
  function exportSave() {
    if (!profile) { setNotice("There is no save data in this slot yet."); return; }
    const blob = new Blob([JSON.stringify({ ...profile, saveVersion: 10 }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "golden-routes-slot-" + activeSlot + ".json";
    anchor.click(); URL.revokeObjectURL(url);
    setNotice("Save slot " + activeSlot + " exported.");
  }
  function importSave(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) { setNotice("Save file is too large (maximum 1 MB)."); event.target.value = ""; return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result)) as Profile;
        if (!validateImportedSave(imported)) throw new Error("Invalid save file");
        imported.market = migrateMarketState(imported.market);
        persist(imported, activeSlot);
        const saved = readProfile(activeSlot);
        if (!saved) throw new Error("Could not read imported save");
        persist(saved, activeSlot);
        setProfile(saved); setTraderName(saved.traderName); setCompanyName(saved.companyName); setAvatar(saved.avatar ?? AVATAR_CHOICES[0]);
        setMarket(saved.market ?? INITIAL_MARKET); setFleet(saved.fleet ?? INITIAL_FLEET);
        setBusiness(saved.business ?? INITIAL_BUSINESS); setWorldDay(saved.worldDay ?? 1);
        setVisitedCities(saved.visitedCities ?? [saved.currentCity ?? "Yangon"]);
        setCampaign(saved.campaign ?? INITIAL_CAMPAIGN); setRivals(saved.rivals ?? INITIAL_RIVALS); setLogistics(saved.logistics ?? INITIAL_LOGISTICS); setCityQuestState(saved.cityQuestState ?? INITIAL_CITY_QUEST_STATE);
        setCurrentCity(saved.currentCity ?? "Yangon"); setSelectedCity(saved.selectedCity ?? saved.currentCity ?? "Yangon");
        setNotice("Save imported into slot " + activeSlot + ".");
      } catch { setNotice("Import failed. Please choose a valid GOLDEN ROUTES save file."); }
      event.target.value = "";
    };
    reader.readAsText(file);
  }
  function continueGame() {
    const saved = readProfile(activeSlot);
    if (saved) { setProfile(saved); setMarket(saved.market ?? INITIAL_MARKET); setFleet(saved.fleet ?? INITIAL_FLEET); setBusiness(saved.business ?? INITIAL_BUSINESS); setWorldDay(saved.worldDay ?? 1); setVisitedCities(saved.visitedCities ?? [saved.currentCity ?? "Yangon"]); setCampaign(saved.campaign ?? INITIAL_CAMPAIGN); setRivals(saved.rivals ?? INITIAL_RIVALS); setLogistics(saved.logistics ?? INITIAL_LOGISTICS); setCityQuestState(saved.cityQuestState ?? INITIAL_CITY_QUEST_STATE); setTraderName(saved.traderName); setCompanyName(saved.companyName); setAvatar(saved.avatar ?? AVATAR_CHOICES[0]); setSelectedCity(saved.selectedCity ?? saved.currentCity ?? "Yangon"); setCurrentCity(saved.currentCity ?? "Yangon"); setScreen("map"); }
    else setScreen("new-game");
  }
  function chooseCity(city: string) {
    setSelectedCity(city);
    // Clear the previous completed journey so the map cannot keep rendering an old route.
    setTravelReport(null);
    if (profile) { const next = { ...profile, selectedCity: city, market, fleet, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); }
  }
  function startJourney() {
    if (!selectedCity || selectedCity === currentCity) { setNotice("You are already in this city."); setScreen("map"); return; }
    const vehicle = selectedVehicle(fleet);
    const quote = journeyQuote(currentCity, selectedCity, vehicle.mode);
    const event = journeyEvent(market.transactions + quote.km);
    const campaignEvent = missionEventForDay(worldDay);
    const weatherMultiplier = missionEventJourneyMultiplier(campaignEvent, selectedCity);
    const finalFare = Math.ceil(quote.fare * event.fareMultiplier * weatherMultiplier);
    if (market.wallet < finalFare) { setNotice("Not enough ကျပ် to pay this journey fare and event cost."); return; }
    const nextMarket = { ...market, wallet: market.wallet - finalFare, transactions: market.transactions + 1 };
    const nextFleet = { ...fleet, vehicles: fleet.vehicles.map(item => item.id === vehicle.id ? { ...item, condition: Math.max(0, item.condition - 1) } : item) };
    setMarket(nextMarket); setFleet(nextFleet);
    if (profile) {
      const next = { ...profile, market: nextMarket, fleet: nextFleet, saveVersion: 10 };
      persist(next, activeSlot); setProfile(next);
    }
    setTravelReport({ from: currentCity, to: selectedCity, mode: vehicle.mode, hours: quote.hours, fare: finalFare, eventTitle: event.title, eventDescription: event.description });
    setScreen("travel");
  }
  function dispatchLogistics(goodId: string) {
    if (!selectedCity || selectedCity === currentCity) { setNotice("Choose a destination city on the map before dispatching."); return; }
    const vehicle = selectedVehicle(fleet);
    const quote = journeyQuote(currentCity, selectedCity, vehicle.mode);
    const cost = Math.max(25, Math.round(quote.fare * 0.18));
    const result = dispatchShipment(logistics, fleet, market.inventory, {
      id: "shipment-" + worldDay + "-" + (logistics.shipments.length + 1) + "-" + goodId,
      from: currentCity, to: selectedCity, goodId, quantity: 1, day: worldDay,
      durationDays: Math.max(1, Math.ceil(quote.hours / 24)), operatingCost: cost,
      capacity: vehicle.capacity, wallet: market.wallet, unitCostBasis: market.costBasis?.[goodId] ?? GOODS.find(g => g.id === goodId)?.basePrice ?? 0
    });
    if (!result) { setNotice("Dispatch failed: check stock, vehicle condition, route, and wallet."); return; }
    const nextMarket = { ...market, inventory: result.inventory, wallet: result.wallet };
    const nextFleet = { ...fleet, vehicles: fleet.vehicles.map(item => item.id === vehicle.id ? { ...item, condition: Math.max(0, item.condition - 1) } : item) };
    setLogistics(result.state); setMarket(nextMarket); setFleet(nextFleet);
    if (profile) { const next = { ...profile, logistics: result.state, market: nextMarket, fleet: nextFleet, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); }
    setNotice("Shipment dispatched to " + selectedCity + ". Operating cost: " + cost.toLocaleString() + " ကျပ်.");
  }
  function createLogisticsRoute(from: string, goodId: string) {
    if (!selectedCity || selectedCity === from) { setNotice("Select a different destination city on the map first."); return; }
    const vehicle = selectedVehicle(fleet);
    const stock = logistics.warehouses[from]?.[goodId] ?? 0;
    if (stock < 1) { setNotice("Store at least one unit of this good at the route origin first."); return; }
    const quote = journeyQuote(from, selectedCity, vehicle.mode);
    const route = {
      id: "route-" + worldDay + "-" + logistics.routes.length + "-" + goodId,
      from, to: selectedCity, goodId, quantity: 1, vehicleId: vehicle.id,
      intervalDays: 3, durationDays: Math.max(1, Math.ceil(quote.hours / 24)),
      operatingCost: Math.max(25, Math.round(quote.fare * 0.18)),
      unitCostBasis: logistics.warehouseCostBasis?.[from]?.[goodId] ?? GOODS.find(g => g.id === goodId)?.basePrice ?? 0,
      nextDispatchDay: worldDay + 1, active: true
    };
    const next = createRecurringRoute({ ...logistics, routes: logistics.routes ?? [] }, route);
    if (!next) { setNotice("Could not create this recurring route."); return; }
    setLogistics(next);
    if (profile) { const saved = { ...profile, logistics: next, saveVersion: 10 }; persist(saved, activeSlot); setProfile(saved); }
    setNotice("Recurring route created: " + from + " → " + selectedCity + ", one unit every 3 days.");
  }
  function toggleLogisticsRoute(id: string, active: boolean) {
    const next = setRecurringRouteActive(logistics, id, active);
    setLogistics(next);
    if (profile) { const saved = { ...profile, logistics: next, saveVersion: 10 }; persist(saved, activeSlot); setProfile(saved); }
  }
  function storeLogistics(city: string, goodId: string, requested = 1) {
    const level = business.buildings.find(item => item.type === "warehouse")?.level ?? 0;
    const capacity = warehouseCapacity(level);
    const total = totalWarehouseUnits(logistics);
    const stock = market.inventory[goodId] ?? 0;
    if (level < 1) { setNotice("Establish a Warehouse business first to unlock storage."); return; }
    if (stock < 1) { setNotice("No inventory stock to store."); return; }
    const free = Math.max(0, capacity - total);
    const quantity = Math.min(stock, free, Math.max(1, Math.floor(requested)));
    if (quantity < 1) { setNotice("Warehouse storage is full. Upgrade your Warehouse to expand capacity."); return; }
    const oldWarehouseQty = logistics.warehouses[city]?.[goodId] ?? 0;
    const oldWarehouseBasis = logistics.warehouseCostBasis?.[city]?.[goodId] ?? 0;
    const marketBasis = market.costBasis?.[goodId] ?? GOODS.find(item => item.id === goodId)?.basePrice ?? 0;
    const nextWarehouseBasis = oldWarehouseQty > 0 ? ((oldWarehouseQty * oldWarehouseBasis) + (quantity * marketBasis)) / (oldWarehouseQty + quantity) : marketBasis;
    const cityStock = { ...(logistics.warehouses[city] ?? {}), [goodId]: oldWarehouseQty + quantity };
    const cityBasis = { ...(logistics.warehouseCostBasis?.[city] ?? {}), [goodId]: nextWarehouseBasis };
    const nextLogistics = { ...logistics, warehouses: { ...logistics.warehouses, [city]: cityStock }, warehouseCostBasis: { ...(logistics.warehouseCostBasis ?? {}), [city]: cityBasis } };
    const nextMarketInventory = { ...market.inventory, [goodId]: stock - quantity };
    const nextMarketBasis = { ...(market.costBasis ?? {}) };
    if (stock - quantity <= 0) delete nextMarketBasis[goodId];
    const nextMarket = { ...market, inventory: nextMarketInventory, costBasis: nextMarketBasis };
    setLogistics(nextLogistics); setMarket(nextMarket);
    if (profile) { const saved = { ...profile, logistics: nextLogistics, market: nextMarket, saveVersion: 10 }; persist(saved, activeSlot); setProfile(saved); }
    setNotice("Stored " + quantity + " unit(s) of " + (GOODS.find(g => g.id === goodId)?.name ?? goodId) + " in " + city + " warehouse.");
  }
  function sellWarehouseStock(city: string, goodId: string, requested: number) {
    const stock = logistics.warehouses[city]?.[goodId] ?? 0;
    const quantity = Math.min(stock, Math.max(0, Math.floor(requested)));
    const good = GOODS.find(item => item.id === goodId);
    if (!good || quantity <= 0) { setNotice("No valid warehouse stock to sell."); return; }
    const unitBasis = logistics.warehouseCostBasis?.[city]?.[goodId] ?? good.basePrice;
    const unitRevenue = Math.max(1, Math.round(cityPrice(good, city, worldDay) * 0.9));
    const revenue = unitRevenue * quantity;
    const cost = unitBasis * quantity;
    if (![unitBasis, unitRevenue, revenue, cost].every(Number.isFinite) || unitBasis < 0 || !Number.isSafeInteger(revenue) || revenue < 0) { setNotice("Warehouse sale rejected: invalid accounting values."); return; }
    const wallet = market.wallet + revenue;
    if (!Number.isSafeInteger(wallet) || wallet < market.wallet) { setNotice("Warehouse sale rejected: wallet limit reached."); return; }
    const cityStock = { ...(logistics.warehouses[city] ?? {}), [goodId]: stock - quantity };
    const warehouses = { ...logistics.warehouses, [city]: cityStock };
    const basisMap = { ...(logistics.warehouseCostBasis ?? {}) };
    const cityBasis = { ...(basisMap[city] ?? {}) };
    if (stock - quantity <= 0) delete cityBasis[goodId]; else cityBasis[goodId] = unitBasis;
    basisMap[city] = cityBasis;
    const nextLogistics = { ...logistics, warehouses, warehouseCostBasis: basisMap };
    const profit = revenue - cost;
    const entry = { id: `warehouse-${worldDay}-${market.transactions+1}-${city}-${goodId}-sell`, day: worldDay, city, goodId, goodName: good.name, action: "sell" as const, quantity, unitPrice: unitRevenue, total: revenue, walletAfter: wallet };
    const nextMarket = recordMarketTransaction({ ...market, wallet, totalProfit: market.totalProfit + profit }, entry);
    setLogistics(nextLogistics); setMarket(nextMarket);
    if (profile) { const saved = { ...profile, logistics: nextLogistics, market: nextMarket, saveVersion: 10 }; persist(saved, activeSlot); setProfile(saved); }
    setNotice(`Sold ${quantity} ${good.name} directly from ${city} warehouse for ${formatMMK(revenue)}. Realized profit: ${formatMMK(profit)}.`);
  }
  function withdrawLogistics(city: string, goodId: string, requested = 999999) {
    const result = withdrawWarehouseGoods(logistics, city, goodId, requested);
    if (!result) return;
    const existingBag = market.inventory[goodId] ?? 0;
    const bagBasis = market.costBasis?.[goodId] ?? GOODS.find(item => item.id === goodId)?.basePrice ?? 0;
    const storedBasis = logistics.warehouseCostBasis?.[city]?.[goodId] ?? GOODS.find(item => item.id === goodId)?.basePrice ?? 0;
    const nextBagQty = existingBag + result.quantity;
    const nextBagBasis = nextBagQty > 0 ? ((existingBag * bagBasis) + (result.quantity * storedBasis)) / nextBagQty : bagBasis;
    const nextMarket = { ...market, inventory: { ...market.inventory, [goodId]: nextBagQty }, costBasis: { ...(market.costBasis ?? {}), [goodId]: nextBagBasis } };
    const remainingStored = result.state.warehouses[city]?.[goodId] ?? 0;
    const nextLogistics = { ...result.state, warehouseCostBasis: { ...(result.state.warehouseCostBasis ?? {}), [city]: { ...(result.state.warehouseCostBasis?.[city] ?? {}), ...(remainingStored > 0 ? { [goodId]: storedBasis } : {}) } } };
    if (remainingStored <= 0) delete nextLogistics.warehouseCostBasis?.[city]?.[goodId];
    setLogistics(nextLogistics); setMarket(nextMarket);
    if (profile) { const saved = { ...profile, logistics: nextLogistics, market: nextMarket, saveVersion: 10 }; persist(saved, activeSlot); setProfile(saved); }
    setNotice("Transferred " + result.quantity + " units of " + (GOODS.find(g => g.id === goodId)?.name ?? goodId) + " from " + city + " warehouse to inventory.");
  }
  function upgradeVehicle(id: string) {
    const vehicle = fleet.vehicles.find(item => item.id === id);
    if (!vehicle || vehicle.level >= 5) return;
    const cost = 2500 * vehicle.level;
    if (market.wallet < cost) { setNotice("Not enough ကျပ် for this vehicle upgrade."); return; }
    const nextFleet = { ...fleet, vehicles: fleet.vehicles.map(item => item.id === id ? { ...item, level: item.level + 1, capacity: item.capacity + 100 } : item) };
    const nextMarket = { ...market, wallet: market.wallet - cost };
    setFleet(nextFleet); setMarket(nextMarket);
    if (profile) { const next = { ...profile, fleet: nextFleet, market: nextMarket, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); }
    setNotice(vehicle.name + " upgraded to level " + (vehicle.level + 1) + ".");
  }
  function saveBusiness(nextBusiness: BusinessState, nextWallet = market.wallet, nextDay = worldDay, nextRivals = rivals, nextLogistics = logistics) {
    setBusiness(nextBusiness); setRivals(nextRivals); setLogistics(nextLogistics);
    const nextMarket = { ...market, wallet: nextWallet };
    setMarket(nextMarket);
    if (profile) {
      const next = { ...profile, business: nextBusiness, rivals: nextRivals, logistics: nextLogistics, market: nextMarket, worldDay: nextDay, saveVersion: 10 };
      persist(next, activeSlot); setProfile(next);
    }
  }
  function buyBusiness(type: BusinessType) {
    const item = BUSINESS_CATALOG[type];
    if (business.buildings.some(building => building.type === type)) { setNotice("You already own this business."); return; }
    if (market.wallet < item.price) { setNotice("Not enough ကျပ် to establish this business."); return; }
    const location = selectedCity ?? currentCity;
    const next = { ...business, buildings: [...business.buildings, { id: type, type, name: item.name, level: 1, city: location }] };
    saveBusiness(next, market.wallet - item.price);
    setNotice(item.name + " established.");
  }
  function upgradeBusiness(id: string) {
    const building = business.buildings.find(item => item.id === id);
    if (!building || building.level >= 5) return;
    const cost = Math.round(BUSINESS_CATALOG[building.type].price * (0.55 + building.level * 0.45));
    if (market.wallet < cost) { setNotice("Not enough ကျပ် for this upgrade."); return; }
    const next = { ...business, buildings: business.buildings.map(item => item.id === id ? { ...item, level: item.level + 1 } : item) };
    saveBusiness(next, market.wallet - cost);
    setNotice(building.name + " upgraded to level " + (building.level + 1) + ".");
  }
  function hireEmployee(role: EmployeeRole) {
    const item = EMPLOYEE_CATALOG[role];
    if (business.employees.some(employee => employee.role === role)) { setNotice("This role is already filled."); return; }
    const hiringFee = item.salary * 5;
    if (market.wallet < hiringFee) { setNotice("Not enough ကျပ် for the hiring fee."); return; }
    const next = { ...business, employees: [...business.employees, { id: role, role, name: item.name, salary: item.salary }] };
    saveBusiness(next, market.wallet - hiringFee);
    setNotice(item.name + " hired. Daily salary: " + item.salary + " ကျပ်.");
  }
  function withdrawBusinessFunds() {
    if (business.treasury <= 0) { setNotice("There are no positive business funds to withdraw."); return; }
    const amount = business.treasury;
    const nextBusiness = { ...business, treasury: 0 };
    const nextMarket = { ...market, wallet: market.wallet + amount };
    setBusiness(nextBusiness); setMarket(nextMarket);
    if (profile) {
      const next = { ...profile, business: nextBusiness, market: nextMarket, saveVersion: 10 };
      persist(next, activeSlot); setProfile(next);
    }
    setNotice("Transferred " + amount.toLocaleString() + " ကျပ် from company treasury to your wallet.");
  }
  function fireEmployee(id: string) {
    const employee = business.employees.find(item => item.id === id);
    if (!employee) return;
    const next = { ...business, employees: business.employees.filter(item => item.id !== id) };
    saveBusiness(next);
    setNotice(employee.name + " has left the company. Daily expenses reduced.");
  }
  function advanceDay() {
    const nextDay = worldDay + 1;
    const nextBusiness = advanceBusinessDay(business, nextDay);
    const nextRivals = simulateRivalDays(rivals, nextDay);
    const operations = advanceLogisticsOperations(logistics, nextDay, warehouseCapacity(business.buildings.find(item => item.type === "warehouse")?.level ?? 0), fleet, market.wallet);
    setWorldDay(nextDay);
    saveBusiness(nextBusiness, operations.wallet, nextDay, nextRivals, operations.state);
    setNotice("Day " + nextDay + " begins. " + operations.dispatched.length + " scheduled shipment(s) dispatched. Business net: " + (businessDailyIncome(business) - businessDailyExpenses(business)).toLocaleString() + " ကျပ်.");
  }
  const currentMarketEvent = marketEventForDay(worldDay);
  const currentMissionEvent = missionEventForDay(worldDay);
  function marketPrice(good: (typeof GOODS)[number], city: string) { return Math.max(1, Math.round(cityPrice(good, city, worldDay) * marketEventMultiplier(currentMarketEvent, good, city) * rivalMarketMultiplier(rivals, good.id, city, worldDay) * missionEventPriceMultiplier(currentMissionEvent, city, good.id))); }
  function trade(goodId: string, action: "buy" | "sell", requestedQuantity = 1) {
    const good = GOODS.find(item => item.id === goodId);
    if (!good || !selectedCity) return;
    const quote = marketPrice(good, selectedCity);
    const price = action === "buy" ? reputationAdjustedPurchasePrice(quote, cityQuestState.reputation[selectedCity] ?? 0) : quote;
    const owned = market.inventory[goodId] ?? 0;
    if (action === "buy") {
      const quantity = Math.min(Math.max(1, Math.floor(requestedQuantity)), Math.floor(market.wallet / price));
      if (quantity < 1) { setNotice("Not enough ကျပ် for this purchase."); return; }
      const total = price * quantity;
      const nextWallet = market.wallet - total;
      const entry = { id: `${worldDay}-${market.transactions + 1}-${goodId}-buy`, day: worldDay, city: selectedCity, goodId, goodName: good.name, action: "buy" as const, quantity, unitPrice: price, total, walletAfter: nextWallet };
      const purchaseState = applyPurchaseCostBasis(market, goodId, quantity, price); const next = recordMarketTransaction({ ...purchaseState, wallet: nextWallet, inventory: { ...market.inventory, [goodId]: owned + quantity } }, entry);
      const nextRivals = { ...rivals, activity: [...(rivals.activity ?? []), { day: worldDay, city: selectedCity, goodId, action: "buy" as const, quantity }].filter(entry => entry.day > worldDay - 7).slice(-300) }; updateSave(next, selectedCity, profile, nextRivals); setNotice(`Bought ${quantity} ${good.name} for ${total.toLocaleString()} ကျပ်.`);
    } else {
      const quantity = Math.min(owned, Math.max(1, Math.floor(requestedQuantity)));
      if (quantity < 1) { setNotice("You do not have this item in your inventory."); return; }
      const revenue = Math.round(price * 0.9) * quantity;
      const unitRevenue = Math.round(price * 0.9);
      const nextWallet = market.wallet + revenue;
      const entry = { id: `${worldDay}-${market.transactions + 1}-${goodId}-sell`, day: worldDay, city: selectedCity, goodId, goodName: good.name, action: "sell" as const, quantity, unitPrice: unitRevenue, total: revenue, walletAfter: nextWallet };
      const saleState = applySaleCostBasis(market, goodId, quantity); const next = recordMarketTransaction({ ...saleState, wallet: nextWallet, totalProfit: market.totalProfit + saleProfitAtAverageCost(market, goodId, quantity, revenue) }, entry);
      const nextRivals = { ...rivals, activity: [...(rivals.activity ?? []), { day: worldDay, city: selectedCity, goodId, action: "sell" as const, quantity }].filter(entry => entry.day > worldDay - 7).slice(-300) }; const nextCampaign = recordContractSale(campaign, selectedCity, goodId, quantity); setCampaign(nextCampaign); if (profile && nextCampaign !== campaign) { const saved = { ...profile, campaign: nextCampaign, market: next, selectedCity, rivals: nextRivals, saveVersion: 10 }; persist(saved, activeSlot); setProfile(saved); } else updateSave(next, selectedCity, profile, nextRivals); setNotice(`Sold ${quantity} ${good.name} for ${revenue.toLocaleString()} ကျပ်.` + (nextCampaign !== campaign ? " Contract delivery progress updated." : ""));
    }
  }
  const destination = cities.find(city => city.name === selectedCity);
  const totalItems = Object.values(market.inventory).reduce((sum, count) => sum + count, 0);
  const campaignStats: CampaignStats = { trades: market.transactions, wallet: market.wallet, visitedCities: visitedCities.length, businesses: business.buildings.length, employees: business.employees.length, vehicles: fleet.vehicles.length, cargo: cargoUnits(fleet.cargo) };
  const activeChapter = CAMPAIGN_CHAPTERS[campaign.chapterIndex];
  const chapterDialogue = activeChapter ? getChapterDialogue(activeChapter.id) : undefined;
  const activeDialogueNode = chapterDialogue && dialogueNodeId ? getDialogueNode(chapterDialogue, dialogueNodeId) : undefined;
  function openChapterDialogue() { if (chapterDialogue) setDialogueNodeId(chapterDialogue.opening); }
  function advanceDialogue(nextId?: string, choiceId?: string) {
    if (choiceId && activeChapter) {
      const nextCampaign = recordStoryChoice(campaign, activeChapter.id, choiceId);
      setCampaign(nextCampaign);
      if (profile) { const next = { ...profile, campaign: nextCampaign, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); }
    }
    if (nextId) setDialogueNodeId(nextId); else setDialogueNodeId(null);
  }
  function claimMission(missionId: string) {
    const mission = CHARACTER_MISSIONS.find(item => item.id === missionId);
    if (!mission || !characterMissionAvailable(mission, campaign) || characterMissionProgress(mission, campaignStats) < 1) return;
    const nextCampaign = claimCharacterMission(campaign, mission);
    const nextMarket = { ...market, wallet: market.wallet + mission.reward };
    setCampaign(nextCampaign); setMarket(nextMarket);
    if (profile) { const next = { ...profile, campaign: nextCampaign, market: nextMarket, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); }
    setNotice(`Mission complete: ${mission.title}. ${mission.reward.toLocaleString()} ကျပ် and relationship improved.`);
  }
  function claimDailyMissionEvent() {
    if (missionEventClaimed(campaign, currentMissionEvent) || missionEventProgress(currentMissionEvent, campaignStats) < 1) return;
    const nextCampaign = claimMissionEvent(campaign, currentMissionEvent, campaignStats);
    const nextMarket = { ...market, wallet: market.wallet + currentMissionEvent.reward };
    setCampaign(nextCampaign); setMarket(nextMarket);
    if (profile) { const next = { ...profile, campaign: nextCampaign, market: nextMarket, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); }
    setNotice(currentMissionEvent.title + " completed! " + currentMissionEvent.reward.toLocaleString() + " ကျပ် and relationship improved.");
  }
  function acceptContract(contractId: string) {
    const nextCampaign = acceptTradeContract(campaign, contractId, worldDay);
    if (nextCampaign === campaign) return;
    setCampaign(nextCampaign);
    if (profile) { const next = { ...profile, campaign: nextCampaign, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); }
    const contract = TRADE_CONTRACTS.find(item => item.id === contractId);
    setNotice(contract ? "Contract accepted: " + contract.title + ". Sell the requested goods in " + contract.city + "." : "Contract accepted.");
  }
  function claimActiveContract() {
    const contract = activeTradeContract(campaign);
    if (!contract || tradeContractProgress(campaign) < 1) return;
    const bonus = contractRelationshipBonus(campaign, contract);
    const totalReward = contract.reward + bonus;
    const nextCampaign = claimTradeContract(campaign);
    const nextMarket = { ...market, wallet: market.wallet + totalReward };
    setCampaign(nextCampaign); setMarket(nextMarket);
    if (profile) { const next = { ...profile, campaign: nextCampaign, market: nextMarket, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); }
    setNotice("Contract completed: " + contract.title + ". " + totalReward.toLocaleString() + " ကျပ် (" + bonus.toLocaleString() + " partner bonus), reputation and relationship earned.");
  }
  function claimCampaignReward() {
    if (!activeChapter || !campaignComplete(activeChapter, campaignStats)) return;
    const nextCampaign = completeCampaignChapter(campaign, activeChapter.id);
    const bonus = campaignRelationshipRewardBonus(campaign, activeChapter.reward);
    const totalReward = activeChapter.reward + bonus;
    const nextMarket = { ...market, wallet: market.wallet + totalReward };
    setCampaign(nextCampaign); setMarket(nextMarket);
    if (profile) { const next = { ...profile, campaign: nextCampaign, market: nextMarket, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); }
    setNotice("Chapter complete! " + totalReward.toLocaleString() + " ကျပ် awarded (" + bonus.toLocaleString() + " relationship bonus).");
  }


  return (
    <main className="game-shell">
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <header className="topbar"><span className="brand-mark">GR</span><span className="topbar-label">MYANMAR • TRADING • ADVENTURE</span><span className="build-tag">PROTOTYPE 0.12 • OFFLINE CORE</span></header>
      {screen === "menu" && <section className="hero-panel">
        <div className="eyebrow">A JOURNEY THROUGH THE GOLDEN LAND</div><h1>GOLDEN <span>ROUTES</span></h1><p className="subtitle">THE MYANMAR TRADING ADVENTURE</p>
        <p className="intro">Begin with a small trade. Build a network. Create your legacy across Myanmar.</p>
        <div className="save-slot-picker"><div className="eyebrow">SELECT SAVE SLOT</div><div className="save-slot-list">{[1,2,3].map(slot => <button key={slot} className={activeSlot === slot ? "save-slot active" : "save-slot"} onClick={() => { const saved = readProfile(slot); setActiveSlot(slot); setProfile(saved); setTraderName(saved?.traderName ?? ""); setCompanyName(saved?.companyName ?? ""); setAvatar(saved?.avatar ?? AVATAR_CHOICES[0]); setMarket(saved?.market ?? INITIAL_MARKET); setFleet(saved?.fleet ?? INITIAL_FLEET); setBusiness(saved?.business ?? INITIAL_BUSINESS); setWorldDay(saved?.worldDay ?? 1); setVisitedCities(saved?.visitedCities ?? [saved?.currentCity ?? "Yangon"]); setCampaign(saved?.campaign ?? INITIAL_CAMPAIGN); setRivals(saved?.rivals ?? INITIAL_RIVALS); setLogistics(saved?.logistics ?? INITIAL_LOGISTICS); setCityQuestState(saved?.cityQuestState ?? INITIAL_CITY_QUEST_STATE); setCurrentCity(saved?.currentCity ?? "Yangon"); setSelectedCity(saved?.selectedCity ?? saved?.currentCity ?? "Yangon"); }}>{`SLOT ${slot}`}<small>{readProfile(slot)?.traderName ?? "EMPTY"}</small></button>)}</div></div><div className="menu-actions"><button className="primary-button" onClick={() => setScreen("new-game")}>NEW GAME <span>→</span></button><button className="secondary-button" onClick={continueGame}>CONTINUE SLOT {activeSlot}</button></div>
        <div className="save-tools"><button className="save-tool-button" onClick={exportSave} disabled={!profile}>EXPORT SLOT {activeSlot}</button><label className="save-tool-button">IMPORT SAVE<input type="file" accept="application/json,.json" onChange={importSave}/></label></div><div className="feature-row"><span>✦ OFFLINE FIRST</span><span>✦ SIX STARTING CITIES</span><span>✦ BUILD YOUR EMPIRE</span></div>
      </section>}
      {screen === "new-game" && <section className="setup-panel">
        <button className="back-button" onClick={() => setScreen("menu")}>← BACK</button><div className="eyebrow">YOUR STORY STARTS HERE</div><h2>Create Your Trader</h2><p className="intro">Choose your trader and company identity before entering the world.</p>
        <div className="avatar-picker"><span>CHOOSE YOUR TRADER PORTRAIT</span><div>{AVATAR_CHOICES.map(choice => <button type="button" key={choice} className={avatar === choice ? "avatar-choice active" : "avatar-choice"} onClick={() => setAvatar(choice)}>{choice}</button>)}</div></div>
        <label>TRADER NAME<input value={traderName} onChange={e => setTraderName(e.target.value)} placeholder="Enter your trader name" maxLength={24}/></label>
        <label>COMPANY NAME<input value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Enter your trading company" maxLength={32}/></label>
        <button className="primary-button full-button" onClick={beginAdventure} disabled={!traderName.trim() || !companyName.trim()}>START ADVENTURE →</button>
      </section>}
      {screen === "explore" && <section className="market-panel city-explore-panel"><button className="back-button" onClick={()=>setScreen("map")}>← WORLD MAP</button><div className="eyebrow">LOCAL EXPLORATION • NPC & QUESTS</div><h2>{currentCity} • Meet the locals</h2><p className="intro market-intro">Discover places, speak with residents, earn ကျပ် and build your reputation in each city.</p><div className="explore-progress"><strong>{(profile?.exploredStops??[]).filter(id=>stopsForCity(currentCity).some(s=>s.id===id)).length} / {stopsForCity(currentCity).length}</strong><span>DISCOVERED</span></div><div className="city-reputation-card"><span>LOCAL REPUTATION</span><strong>{cityQuestState.reputation[currentCity]??0} • {cityReputationLevel(cityQuestState.reputation[currentCity]??0)}</strong></div><div className="goods-grid explore-grid">{stopsForCity(currentCity).map(stop=>{const done=(profile?.exploredStops??[]).includes(stop.id);return <article className="good-card explore-card" key={stop.id}><div className="good-top"><span className="good-icon">{stop.icon}</span><span className="good-category">{done?"VISITED":"LOCAL STOP"}</span></div><strong className="good-name">{stop.name}</strong><p className="business-description">{stop.description}</p>{done?<div className="good-owned">DISCOVERY COMPLETE</div>:<button className="fleet-select" onClick={()=>{const ids=[...(profile?.exploredStops??[]),stop.id];const m={...market,wallet:market.wallet+stop.reward};const next={...(profile??{traderName:"Trader",companyName:"Trading Company"}),exploredStops:ids,currentCity,selectedCity:currentCity,market:m,fleet,business,worldDay,visitedCities,campaign,rivals,logistics,cityQuestState,saveVersion:10};persist(next,activeSlot);setProfile(next);setMarket(m);const quest=cityQuestsFor(currentCity)[0];const wasReady=quest?cityQuestReady(quest,profile?.exploredStops??[],cityQuestState):false;const nowReady=quest?cityQuestReady(quest,ids,cityQuestState):false;setNotice(stop.dialogue+" +"+stop.reward+" ကျပ်"+(!wasReady&&nowReady&&quest?" • "+quest.title+" QUEST READY!":""));}}>VISIT • +{stop.reward} ကျပ်</button>}</article>})}</div><div className="eyebrow city-quest-heading">PEOPLE & COMMUNITY TASKS</div><div className="goods-grid city-quest-grid">{cityQuestsFor(currentCity).map(quest=>{const explored=profile?.exploredStops??[];const done=cityQuestState.claimed.includes(quest.id);const ready=cityQuestReady(quest,explored,cityQuestState);const progress=cityQuestProgress(quest,explored);return <article className="good-card city-quest-card" key={quest.id}><div className="quest-npc"><span>{quest.portrait}</span><div><small>LOCAL RESIDENT</small><strong>{quest.npc}</strong></div></div><strong className="good-name">{quest.title}</strong><p className="business-description">{quest.description}</p><div className="quest-progress-label">{progress}/{quest.objective} discoveries</div><div className="quest-progress-track"><i style={{width:(progress/quest.objective*100)+"%"}}/></div><small className="quest-hint">{quest.hint}</small>{done?<div className="good-owned">QUEST COMPLETED • REPUTATION +{quest.reputation}</div>:<button className="fleet-select" disabled={!ready} onClick={()=>{const nextState=claimCityQuest(quest,cityQuestState,explored);if(nextState===cityQuestState)return;const nextMarket={...market,wallet:market.wallet+quest.reward};const next={...(profile??{traderName:"Trader",companyName:"Trading Company"}),cityQuestState:nextState,market:nextMarket,campaign,fleet,business,worldDay,visitedCities,currentCity,selectedCity:currentCity,rivals,logistics,exploredStops:explored,saveVersion:10};persist(next,activeSlot);setCityQuestState(nextState);setMarket(nextMarket);setProfile(next);setNotice("Quest completed: "+quest.title+" • +"+quest.reward+" ကျပ် • reputation +"+quest.reputation);}}> {ready?"CLAIM • +"+quest.reward+" ကျပ်":"QUEST IN PROGRESS"} </button>}</article>})}</div><button className="secondary-button" onClick={()=>setScreen("map")}>RETURN TO MAP</button></section>}{screen === "map" && <section className="map-panel world-panel">
        <div className="eyebrow">YOUR TRADING NETWORK</div><h2><span className="player-avatar">{profile?.avatar ?? avatar}</span> Welcome, {profile?.traderName ?? "Trader"}</h2><p className="map-company">COMPANY: {profile?.companyName ?? "Your Trading Company"}</p>
        <div className="economy-strip"><div><span>WALLET</span><strong>{formatMMK(market.wallet)}</strong></div><div><span>GOODS IN HOLD</span><strong>{totalItems} units</strong></div><div><span>TRADES</span><strong>{market.transactions}</strong></div></div>
        <CityScene city={destination?.name ?? currentCity} specialty={destination?.specialty ?? "Regional trade"} region={destination?.region ?? "Myanmar"} onExplore={()=>setScreen("explore")} onMarket={()=>setScreen("market")} onGarage={()=>setScreen("garage")} />
        <div className="map-layout"><div className="map-stage"><PhaserWorldMap selectedCity={selectedCity} currentCity={currentCity} travel={travelReport ? { from: travelReport.from, to: travelReport.to, mode: travelReport.mode, progress: travelProgress } : null} onSelectCity={chooseCity}/><div className="map-hint">SELECT A CITY MARKER TO EXPLORE</div></div>
          <aside className="destination-panel"><div className="eyebrow">DESTINATION INTEL</div>{destination ? <><h3>{destination.name}</h3><p className="destination-region">{destination.region}</p><div className="destination-specialty">{destination.specialty}</div><p className="destination-description">{destination.description}</p><div className="route-status"><span>CURRENT CITY</span><strong>{currentCity}</strong></div><button className="primary-button market-open" onClick={() => selectedCity === currentCity ? setScreen("market") : setScreen("journey")}>{selectedCity === currentCity ? "OPEN CITY MARKET →" : "PLAN JOURNEY →"}</button></> : <p className="destination-description">Choose a city on the map.</p>}
            <button className="secondary-button destination-back" onClick={() => setScreen("explore")}>EXPLORE CITY</button><button className="secondary-button destination-back" onClick={() => setScreen("garage")}>GARAGE & CARGO</button><button className="secondary-button destination-back" onClick={() => setScreen("business")}>COMPANY MANAGEMENT</button><button className="secondary-button destination-back" onClick={() => setScreen("campaign")}>STORY CAMPAIGN</button><button className="secondary-button destination-back" onClick={() => setScreen("rivals")}>RIVAL TRADERS</button><button className="secondary-button destination-back" onClick={() => setScreen("codex")}>CHARACTER CODEX</button><button className="secondary-button destination-back" onClick={() => setScreen("menu")}>MAIN MENU</button></aside></div>
        <div className="eyebrow garage-subhead">ALL DESTINATIONS • QUICK SELECT</div>
        <p className="market-footnote">မြေပုံပေါ် Marker ကိုနှိပ်ရန်မလွယ်ကူပါက အောက်ပါမြို့ခလုတ်မှ တိုက်ရိုက်ရွေးချယ်နိုင်ပါသည်။ လက်ရှိမြို့မှ မြို့တိုင်းသို့ ခရီးစဉ်စီစဉ်နိုင်သည်။</p>
        <div className="goods-grid destination-city-grid">{cities.filter(city => city.name !== currentCity).map(city => <article className="good-card destination-city-card" key={city.name}><div className="good-top"><span className="good-icon">📍</span><span className="good-category">{city.region}</span></div><strong className="good-name">{city.name}</strong><p className="business-description">{city.specialty}</p><button className="fleet-select" onClick={() => { chooseCity(city.name); setScreen("journey"); }}>ခရီးစဉ်ရွေးမည် →</button></article>)}</div>
      </section>}
      {screen === "journey" && selectedCity && <section className="market-panel journey-panel">
        <button className="back-button" onClick={() => setScreen("map")}>← WORLD MAP</button>
        <div className="eyebrow">TRANSPORT DISPATCH</div><h2>{currentCity} → {selectedCity}</h2>
        <p className="intro market-intro">Your active vehicle determines route capacity and operating cost. These route figures are game-balance estimates.</p>
        <div className="transport-grid">{TRANSPORTS.filter(option => fleet.vehicles.some(vehicle => vehicle.mode === option.id)).map(option => { const quote = journeyQuote(currentCity,selectedCity,option.id); return <button key={option.id} className={selectedVehicle(fleet).mode === option.id ? "transport-card selected" : "transport-card"} onClick={() => { const found = fleet.vehicles.find(vehicle => vehicle.mode === option.id); if (found) { const nextFleet = { ...fleet, selectedVehicleId: found.id }; setFleet(nextFleet); if (profile) { const next = { ...profile, fleet: nextFleet, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); } } }}>
          <span className="transport-icon">{option.icon}</span><strong>{option.name}</strong><small>{option.label}</small><span className="transport-stat">{quote.hours} game hrs • {quote.km} km</span><b>{quote.fare.toLocaleString()} ကျပ်</b><small>Capacity: {fleet.vehicles.find(vehicle => vehicle.mode === option.id)?.capacity ?? option.capacity} units</small>
        </button>; })}</div>
        <div className="journey-summary"><span>AVAILABLE WALLET</span><strong>{formatMMK(market.wallet)}</strong></div>
        <button className="primary-button full-button" disabled={cargoUnits(fleet.cargo) > selectedVehicle(fleet).capacity || selectedVehicle(fleet).condition <= 0} onClick={startJourney}>DEPART FOR {selectedCity.toUpperCase()} →</button>
        <p className="market-footnote">Journey events may add operating costs. Only owned vehicles can dispatch. Cargo remains in the vehicle between cities; unload it at the garage before selling.</p>
      </section>}
      {screen === "garage" && <section className="market-panel garage-panel">
        <button className="back-button" onClick={() => setScreen("map")}>← WORLD MAP</button>
        <div className="eyebrow">FLEET MANAGEMENT</div><h2>Your Garage & Cargo</h2>
        <p className="intro market-intro">Own vehicles, choose your active carrier, and load goods before dispatch.</p>
        <div className="economy-strip"><div><span>OWNED VEHICLES</span><strong>{fleet.vehicles.length}</strong></div><div><span>CARGO LOAD</span><strong>{cargoUnits(fleet.cargo)} / {selectedVehicle(fleet).capacity}</strong></div><div><span>ACTIVE VEHICLE</span><strong>{selectedVehicle(fleet).name}</strong></div></div>
        <div className="goods-grid">{fleet.vehicles.map(vehicle => <article className="good-card" key={vehicle.id}>
          <div className="good-top"><span className="good-icon">{TRANSPORTS.find(x => x.id === vehicle.mode)?.icon}</span><span className="good-category">{vehicle.mode.toUpperCase()}</span></div>
          <strong className="good-name">{vehicle.name}</strong><div className="good-price">Capacity: {vehicle.capacity} units</div><div className="good-owned">LEVEL {vehicle.level}/5 • CONDITION: {vehicle.condition}%</div>
          <button className="fleet-select" disabled={fleet.selectedVehicleId === vehicle.id || cargoUnits(fleet.cargo) > vehicle.capacity} onClick={() => { const nextFleet = { ...fleet, selectedVehicleId: vehicle.id }; setFleet(nextFleet); if (profile) { const next = { ...profile, fleet: nextFleet, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); } }}> {fleet.selectedVehicleId === vehicle.id ? "ACTIVE VEHICLE" : cargoUnits(fleet.cargo) > vehicle.capacity ? "CARGO TOO HEAVY" : "SELECT VEHICLE"} </button>
          <button className="fleet-select" style={{ marginTop: 7 }} disabled={vehicle.level >= 5 || market.wallet < 2500 * vehicle.level} onClick={() => upgradeVehicle(vehicle.id)}>{vehicle.level >= 5 ? "MAX LEVEL" : "UPGRADE • " + (2500 * vehicle.level).toLocaleString() + " ကျပ်"}</button>
          <button className="fleet-select" style={{ marginTop: 7 }} disabled={vehicle.condition >= 100 || market.wallet < (100 - vehicle.condition) * 20} onClick={() => { const cost = (100 - vehicle.condition) * 20; const nextFleet = { ...fleet, vehicles: fleet.vehicles.map(v => v.id === vehicle.id ? { ...v, condition: 100 } : v) }; const nextMarket = { ...market, wallet: market.wallet - cost }; setFleet(nextFleet); setMarket(nextMarket); if (profile) { const next = { ...profile, fleet: nextFleet, market: nextMarket, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); } setNotice(vehicle.name + " repaired for " + cost.toLocaleString() + " ကျပ်."); }}> {vehicle.condition >= 100 ? "FULL CONDITION" : "REPAIR • " + ((100 - vehicle.condition) * 20).toLocaleString() + " ကျပ်"} </button>
        </article>)}</div>
        <div className="eyebrow garage-subhead">WAREHOUSE & AUTOMATED LOGISTICS</div>
        <p className="market-footnote">Dispatch one unit of any stock item from {currentCity} to {selectedCity && selectedCity !== currentCity ? selectedCity : "a destination selected on the world map"}. Your active vehicle carries it automatically; arrival waits for the next world-day advance. A Warehouse building provides 500 storage units per level.</p>
        <div className="economy-strip"><div><span>WAREHOUSE CAPACITY</span><strong>{totalWarehouseUnits(logistics)} / {warehouseCapacity(business.buildings.find(item => item.type === "warehouse")?.level ?? 0)}</strong></div><div><span>IN TRANSIT</span><strong>{logistics.shipments.filter(item => item.status === "in-transit").length}</strong></div><div><span>AWAITING SPACE</span><strong>{logistics.shipments.filter(item => item.status === "awaiting-storage").length}</strong></div></div>
        <div className="goods-grid">{GOODS.filter(good => (market.inventory[good.id] ?? 0) > 0).map(good => { const quote = selectedCity && selectedCity !== currentCity ? journeyQuote(currentCity, selectedCity, selectedVehicle(fleet).mode) : null; const cost = quote ? Math.max(25, Math.round(quote.fare * 0.18)) : 0; return <article className="good-card" key={good.id}><span className="good-icon">{good.icon}</span><strong className="good-name">{good.name}</strong><div className="good-owned">AVAILABLE: {market.inventory[good.id]} • DISPATCH COST: {cost.toLocaleString()}</div><button className="fleet-select" disabled={!quote || market.wallet < cost || selectedVehicle(fleet).condition <= 0 || selectedVehicle(fleet).capacity < 1} onClick={() => dispatchLogistics(good.id)}>DISPATCH 1 UNIT →</button></article>; })}</div>
        <div className="eyebrow garage-subhead">LOGISTICS COST AUDIT • OPERATING EXPENSES</div><div className="economy-strip"><div><span>SHIPPING EXPENSES PAID</span><strong>{formatMMK(logistics.shipments.reduce((sum, shipment) => sum + Math.max(0, shipment.operatingCost), 0))}</strong></div><div><span>AVERAGE FREIGHT / UNIT</span><strong>{formatMMK(logistics.shipments.reduce((sum, shipment) => sum + Math.max(0, shipment.operatingCost), 0) / Math.max(1, logistics.shipments.reduce((sum, shipment) => sum + Math.max(0, shipment.quantity), 0)))}</strong></div><div><span>IN TRANSIT UNITS</span><strong>{logistics.shipments.filter(item => item.status === "in-transit").reduce((sum, shipment) => sum + Math.max(0, shipment.remaining), 0)}</strong></div></div><div className="economy-strip"><div><span>ROUTE COST / RUN</span><strong>{formatMMK(logistics.routes.reduce((sum, route) => sum + Math.max(0, route.operatingCost), 0))}</strong></div><div><span>SHIPMENT COUNT</span><strong>{logistics.shipments.length}</strong></div><div><span>DELIVERED SHIPMENTS</span><strong>{logistics.shipments.filter(shipment => shipment.status === "delivered").length}</strong></div></div><p className="market-footnote">Freight costs are tracked separately from acquisition cost basis. Average freight per unit is a historical planning estimate; it is not automatically added to warehouse inventory cost or realized trading profit.</p><div className="transaction-history">{logistics.shipments.slice(-8).reverse().map(shipment => <article className="transaction-row" key={"audit-"+shipment.id}><span className={shipment.status === "delivered" ? "transaction-sell" : "transaction-buy"}>{shipment.status.toUpperCase()}</span><div><strong>{shipment.from} → {shipment.to}</strong><small>{GOODS.find(g => g.id === shipment.goodId)?.name ?? shipment.goodId} • {shipment.quantity} units • DAY {shipment.dispatchDay} • {formatMMK(shipment.operatingCost / Math.max(1, shipment.quantity))}/unit freight</small></div><b>{formatMMK(shipment.operatingCost)}</b></article>)}{!logistics.shipments.length && <p className="market-footnote">Shipment operating-cost audit will appear after logistics activity.</p>}</div><div className="eyebrow garage-subhead">WAREHOUSE VALUE REPORT</div>
        <p className="market-footnote">Estimated value is based on today's simulated market quote in each storage city; it is a planning estimate, not realized profit.</p>
        <div className="economy-strip"><div><span>WAREHOUSE UNITS</span><strong>{totalWarehouseUnits(logistics)}</strong></div><div><span>EST. MARKET VALUE</span><strong>{formatMMK(Object.entries(logistics.warehouses).reduce((sum, [city, stock]) => sum + Object.entries(stock).reduce((citySum, [goodId, qty]) => { const good = GOODS.find(item => item.id === goodId); return citySum + (good && Number.isFinite(qty) && qty > 0 ? cityPrice(good, city, worldDay) * qty : 0); }, 0), 0))}</strong></div><div><span>WAREHOUSE CITIES</span><strong>{Object.keys(logistics.warehouses).filter(city => totalWarehouseUnits({ ...logistics, warehouses: { [city]: logistics.warehouses[city] } }) > 0).length}</strong></div></div>
        <div className="eyebrow garage-subhead">WAREHOUSE STOCK BY CITY</div>
        {Object.entries(logistics.warehouses).map(([city, stock]) => <article className="mission-card" key={city}><h3>{city} Warehouse • {Object.values(stock).reduce((sum, count) => sum + Math.max(0, count), 0)} units</h3><div className="contract-details">{Object.entries(stock).filter(([, quantity]) => quantity > 0).map(([goodId, quantity]) => <span key={goodId}>{GOODS.find(g => g.id === goodId)?.name ?? goodId}: {quantity} <div className="trade-actions"><button className="save-tool-button" disabled={quantity < 1} onClick={() => withdrawLogistics(city, goodId, 1)}>TAKE 1</button><button className="save-tool-button" disabled={quantity < 5} onClick={() => withdrawLogistics(city, goodId, 5)}>TAKE 5</button><button className="save-tool-button" onClick={() => withdrawLogistics(city, goodId)}>TAKE ALL</button><button className="save-tool-button" disabled={!selectedCity || selectedCity === city} onClick={() => createLogisticsRoute(city, goodId)}>CREATE 3-DAY ROUTE</button></div></span>)}</div></article>)}
        {(logistics.routes ?? []).length > 0 && <><div className="eyebrow garage-subhead">RECURRING TRADE ROUTES</div><div className="transaction-history">{logistics.routes.map(route => <article className="transaction-row" key={route.id}><span className={route.active ? "transaction-buy" : "transaction-sell"}>{route.active ? "ACTIVE" : "PAUSED"}</span><div><strong>{GOODS.find(g => g.id === route.goodId)?.name ?? route.goodId} × {route.quantity}</strong><small>{route.from} → {route.to} • EVERY {route.intervalDays} DAYS • NEXT DAY {route.nextDispatchDay}</small></div><button className="save-tool-button" onClick={() => toggleLogisticsRoute(route.id, !route.active)}>{route.active ? "PAUSE" : "RESUME"}</button></article>)}</div></>}
        {logistics.shipments.length > 0 && <><div className="eyebrow garage-subhead">SHIPMENT TRACKER</div><div className="transaction-history">{[...logistics.shipments].reverse().map(shipment => <article className="transaction-row" key={shipment.id}><span className="transaction-buy">{shipment.status.toUpperCase()}</span><div><strong>{GOODS.find(g => g.id === shipment.goodId)?.name ?? shipment.goodId} × {shipment.remaining || shipment.quantity}</strong><small>{shipment.from} → {shipment.to} • ARRIVAL DAY {shipment.arrivalDay}</small></div><b>{shipment.operatingCost.toLocaleString()} ကျပ်</b></article>)}</div></>}
        <div className="eyebrow garage-subhead">PURCHASE VEHICLES</div>
        <div className="goods-grid">{(["boat","truck","train"] as TransportMode[]).map(mode => { const item = VEHICLE_CATALOG[mode]; const owned = fleet.vehicles.some(v => v.mode === mode); return <article className="good-card" key={mode}>
          <strong className="good-name">{item.name}</strong><div className="good-price">{item.price.toLocaleString()} ကျပ်</div><div className="good-owned">CAPACITY: {item.capacity}</div>
          <button className="fleet-select" disabled={owned || market.wallet < item.price} onClick={() => { const nextFleet = { ...fleet, vehicles: [...fleet.vehicles, { id: mode + "-" + Date.now(), mode, name: item.name, purchasePrice: item.price, capacity: item.capacity, condition: 100, level: 1 }] }; const nextMarket = { ...market, wallet: market.wallet - item.price }; setFleet(nextFleet); setMarket(nextMarket); if (profile) { const next = { ...profile, fleet: nextFleet, market: nextMarket, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); } setNotice("Purchased " + item.name + "."); }}>{owned ? "ALREADY OWNED" : "BUY VEHICLE"}</button>
        </article>; })}</div>
        <div className="eyebrow garage-subhead">CITY WAREHOUSE PROFITABILITY ESTIMATE</div><p className="market-footnote">This city-level snapshot compares stored goods acquisition value against simulated market quotes and separately tracks freight costs charged to shipments arriving in each city. Unsold stock is not realized profit.</p><div className="transaction-history">{Array.from(new Set([...Object.keys(logistics.warehouses), ...logistics.shipments.map(item => item.to)])).map(city => { const stock = logistics.warehouses[city] ?? {}; const units = Object.values(stock).reduce((sum, qty) => sum + Math.max(0, qty), 0); const cost = Object.entries(stock).reduce((sum, [goodId, qty]) => sum + Math.max(0, qty) * (logistics.warehouseCostBasis?.[city]?.[goodId] ?? GOODS.find(g => g.id === goodId)?.basePrice ?? 0), 0); const marketValue = Object.entries(stock).reduce((sum, [goodId, qty]) => { const good = GOODS.find(g => g.id === goodId); return sum + (good && qty > 0 ? cityPrice(good, city, worldDay) * qty : 0); }, 0); const freight = logistics.shipments.filter(item => item.to === city).reduce((sum, item) => sum + Math.max(0, item.operatingCost), 0); return <article className="mission-card" key={"city-profit-"+city}><h3>{city}</h3><div className="contract-details"><span>STOCK: {units} units</span><span>ACQUISITION VALUE: {formatMMK(cost)}</span><span>QUOTE VALUE: {formatMMK(marketValue)}</span><span>UNREALIZED MARK: {formatMMK(marketValue-cost)}</span><span>INBOUND FREIGHT PAID: {formatMMK(freight)}</span></div></article>; })}{!Object.keys(logistics.warehouses).length && !logistics.shipments.length && <p className="market-footnote">City financial snapshots will appear as your logistics network grows.</p>}</div><div className="eyebrow garage-subhead">WAREHOUSE INVENTORY COST BASIS</div>
        <div className="transaction-history">{Object.entries(logistics.warehouses).flatMap(([city, stock]) => Object.entries(stock).filter(([,qty]) => qty > 0).map(([goodId, qty]) => { const basis = logistics.warehouseCostBasis?.[city]?.[goodId] ?? GOODS.find(g => g.id === goodId)?.basePrice ?? 0; const good = GOODS.find(g => g.id === goodId); return <article className="transaction-row" key={"basis-"+city+"-"+goodId}><div><strong>{city} • {good?.name ?? goodId}</strong><small>{qty} units • avg. cost {formatMMK(basis)}/unit</small></div><b>{formatMMK(qty * basis)}</b></article>; }))}{!totalWarehouseUnits(logistics) && <p className="market-footnote">Warehouse acquisition costs will be tracked as you store goods.</p>}</div>
        <div className="eyebrow garage-subhead">DIRECT WAREHOUSE SALES</div>
        <p className="market-footnote">Sell stored stock without transferring it into your bag. Realized profit uses the warehouse weighted-average acquisition cost; sale proceeds and profit are recorded in the market ledger.</p>
        <div className="goods-grid">{GOODS.map(good => { const qty = logistics.warehouses[currentCity]?.[good.id] ?? 0; const basis = logistics.warehouseCostBasis?.[currentCity]?.[good.id] ?? good.basePrice; const quote = Math.round(cityPrice(good, currentCity, worldDay) * 0.9); return <article className="good-card" key={"direct-sale-"+good.id}><div className="good-top"><span className="good-icon">{good.icon}</span><span className="good-category">{good.category}</span></div><strong className="good-name">{good.name}</strong><div className="good-owned">STOCK: {qty} • BASIS: {formatMMK(basis)}/unit • SELL: {formatMMK(quote)}/unit</div><div className="trade-actions"><button className="fleet-select" disabled={qty<1} onClick={() => sellWarehouseStock(currentCity,good.id,1)}>SELL 1</button><button className="fleet-select" disabled={qty<5} onClick={() => sellWarehouseStock(currentCity,good.id,5)}>SELL 5</button><button className="fleet-select" disabled={qty<1} onClick={() => sellWarehouseStock(currentCity,good.id,qty)}>SELL ALL</button></div></article>; })}</div>
        <div className="eyebrow garage-subhead">WAREHOUSE STORAGE TRANSFER</div>
        <p className="market-footnote">Store stock in batches at your current city. Storage is shared across city warehouses and grows by 500 units per Warehouse level.</p>
        <div className="goods-grid">{GOODS.map(good => { const stock = market.inventory[good.id] ?? 0; const cityStock = logistics.warehouses[currentCity]?.[good.id] ?? 0; const free = Math.max(0, warehouseCapacity(business.buildings.find(item => item.type === "warehouse")?.level ?? 0) - totalWarehouseUnits(logistics)); return <article className="good-card" key={"storage-"+good.id}><div className="good-top"><span className="good-icon">{good.icon}</span><span className="good-category">{good.category}</span></div><strong className="good-name">{good.name}</strong><div className="good-owned">BAG: {stock} • STORED HERE: {cityStock}</div><div className="trade-actions"><button className="fleet-select" disabled={stock < 1 || free < 1} onClick={() => storeLogistics(currentCity, good.id, 1)}>STORE 1</button><button className="fleet-select" disabled={stock < 5 || free < 5} onClick={() => storeLogistics(currentCity, good.id, 5)}>STORE 5</button><button className="fleet-select" disabled={stock < 1 || free < 1} onClick={() => storeLogistics(currentCity, good.id, stock)}>STORE ALL</button></div></article>; })}</div>
        <div className="eyebrow garage-subhead">CARGO LOADING BAY</div>
        <p className="market-footnote">Load or unload goods from your shared inventory. Capacity is measured in units; each good currently occupies one unit.</p>
        <div className="goods-grid">{GOODS.map(good => { const stock = market.inventory[good.id] ?? 0; const carried = fleet.cargo[good.id] ?? 0; return <article className="good-card" key={good.id}>
          <div className="good-top"><span className="good-icon">{good.icon}</span><span className="good-category">{good.category}</span></div><strong className="good-name">{good.name}</strong><div className="good-owned">WAREHOUSE: {stock} • ON VEHICLE: {carried}</div>
          <div className="trade-actions"><button disabled={stock < 1 || cargoUnits(fleet.cargo) >= selectedVehicle(fleet).capacity} onClick={() => { const result = loadCargo(fleet, market.inventory, good.id, 1); if (!result) return; setFleet(result.fleet); const nextMarket = { ...market, inventory: result.inventory }; setMarket(nextMarket); if (profile) { const next = { ...profile, fleet: result.fleet, market: nextMarket, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); } }}>LOAD 1</button><button disabled={carried < 1} onClick={() => { const result = unloadCargo(fleet, market.inventory, good.id, 1); if (!result) return; setFleet(result.fleet); const nextMarket = { ...market, inventory: result.inventory }; setMarket(nextMarket); if (profile) { const next = { ...profile, fleet: result.fleet, market: nextMarket, saveVersion: 10 }; persist(next, activeSlot); setProfile(next); } }}>UNLOAD 1</button></div>
        </article>; })}</div>
        <button className="secondary-button" onClick={() => setScreen("map")}>RETURN TO WORLD MAP</button>
      </section>}
      {screen === "codex" && <section className="market-panel codex-panel">
        <button className="back-button" onClick={() => setScreen("map")}>← WORLD MAP</button>
        <div className="eyebrow">PEOPLE OF THE GOLDEN ROUTES</div><h2>Character Codex</h2>
        <p className="intro market-intro">Meet the traders, guides, and rivals shaping your journey across the six market cities.</p>
        <div className="character-grid">{GAME_CHARACTERS.map(character => <article className="character-card" key={character.id}><div className="character-portrait">{character.portraitAsset ? <img src={character.portraitAsset} alt={character.name} loading="lazy" /> : avatar}</div><div className="eyebrow">{character.role}</div><h3>{character.id === "player" ? (profile?.traderName ?? "Your Trader") : character.name}</h3><p className="character-hometown">FROM {character.hometown.toUpperCase()}</p><strong>{character.personality}</strong><p>{character.biography}</p></article>)}</div>
        <button className="secondary-button" onClick={() => setScreen("map")}>RETURN TO WORLD MAP</button>
      </section>}
      {screen === "rivals" && <section className="market-panel rivals-panel">
        <button className="back-button" onClick={() => setScreen("map")}>← WORLD MAP</button>
        <div className="eyebrow">THE COMPETITION • DAY {worldDay}</div><h2>Rival Traders</h2>
        <p className="intro market-intro">Independent rival companies continue trading while your world day advances. Their standings and recent market orders are simulated offline.</p>
        <div className="rival-list">
          <article className="rival-card player-rival"><div className="rival-rank">YOU</div><div><strong>{profile?.traderName ?? "Your Trader"}</strong><small>{profile?.companyName ?? "Your Company"} • {currentCity}</small></div><b>{formatMMK(market.wallet + business.treasury)}</b></article>
          {[...rivals.traders].sort((a,b) => b.wallet - a.wallet).map((rival,index) => <article className="rival-card" key={rival.id}><div className="rival-rank">#{index+1}</div><div><strong>{rival.name}</strong><small>{rival.company} • {rival.currentCity}</small><small>REPUTATION {rival.reputation} • {rival.trades} DEALS</small><small>GOODS BOUGHT {rival.goodsBought ?? 0} • SOLD {rival.goodsSold ?? 0}</small><small>{rival.lastTrade ?? "No recent trade"}</small><small>CARGO {Object.values(rival.inventory ?? {}).reduce((sum, count) => sum + count, 0)} UNITS</small></div><b>{formatMMK(rival.wallet)}</b></article>)}
        </div>
        <p className="market-footnote">Each rival now buys and sells actual goods using the same city prices and daily market events as the player. Their stock, cash, trade history, and travel are saved separately. Recent rival purchases raise matching local quotes; sales ease them for seven game days.</p>
        <button className="secondary-button" onClick={() => setScreen("map")}>RETURN TO WORLD MAP</button>
      </section>}
      {screen === "travel" && travelReport && <section className="travel-scene">
        <div className="eyebrow">GOLDEN ROUTES • IN TRANSIT</div>
        <h2>{travelReport.from} <span>→</span> {travelReport.to}</h2>
        <div className="travel-landscape"><div className="travel-sun"/><div className="travel-hills"/><div className="travel-track"/><div className="travel-vehicle">{travelReport.mode === "boat" ? "🚢" : travelReport.mode === "train" ? "🚆" : "🚚"}</div></div>
        <p className="travel-status">YOUR CARGO IS ON THE WAY</p>
        <div className="journey-summary"><span>ခရီးတိုးတက်မှု</span><strong>{Math.round(travelProgress * 100)}%</strong></div>
        <div role="progressbar" aria-label="Journey progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(travelProgress * 100)} style={{ width: "100%", height: 14, borderRadius: 99, overflow: "hidden", background: "rgba(255,255,255,.14)", border: "1px solid rgba(255,255,255,.2)" }}>
          <div style={{ width: `${Math.round(travelProgress * 100)}%`, height: "100%", borderRadius: 99, background: "linear-gradient(90deg,#d6a64b,#f4d58b)", transition: "width 80ms linear" }} />
        </div>
        <p className="market-footnote">ခန့်မှန်းကျန်ချိန် {Math.ceil((Math.max(5000, Math.min(16000, travelReport.hours * 180)) * (1 - travelProgress)) / 1000)} စက္ကန့်</p>
        <div className="journey-summary"><span>ESTIMATED GAME TIME</span><strong>{travelReport.hours} HOURS</strong></div>
        <div className="journey-summary"><span>JOURNEY COST PAID</span><strong>💰 {travelReport.fare.toLocaleString()} ကျပ်</strong></div>
        <p className="market-footnote">Travel event: {travelReport.eventTitle} — {travelReport.eventDescription}</p>
      </section>}
      {screen === "arrival" && travelReport && <section className="travel-scene arrival-scene">
        <div className="eyebrow">GOLDEN ROUTES • ARRIVAL</div>
        <h2>{travelReport.to} ကို ရောက်ရှိပါပြီ</h2>
        <p className="travel-status">{travelReport.eventTitle} — {travelReport.eventDescription}</p>
        <div className="journey-summary"><span>လက်ရှိမြို့</span><strong>{currentCity}</strong></div>
        <button className="primary-button full-button" onClick={() => { setSelectedCity(currentCity); setScreen("explore"); }}>မြို့ထဲဝင်မည် →</button>
        <button className="secondary-button full-button" onClick={() => { setSelectedCity(currentCity); setScreen("map"); }}>ခရီးဆက်ရန် / မြေပုံသို့ပြန်မည်</button>
      </section>}
      {screen === "campaign" && <section className="market-panel campaign-panel">
        <button className="back-button" onClick={() => setScreen("map")}>← WORLD MAP</button>
        <div className="eyebrow">STORY CAMPAIGN • {campaign.completed.length}/8 CHAPTERS COMPLETE</div>
        <h2>{activeChapter ? activeChapter.title : "Free Trading Mode"}</h2>
        {activeChapter ? <>
          <div className="campaign-mentor">GUIDED BY {activeChapter.mentor.toUpperCase()} · STORY REPUTATION {campaign.storyReputation ?? 0}</div>
          <div className="relationship-grid">{["U Ba Than", "မေသဇင်", "Captain Aung Kyaw", "Ko Zaw Min"].map(name => { const score = campaign.relationships?.[name] ?? 0; return <div className="journey-summary" key={name}><span>{name.toUpperCase()}</span><strong>{relationshipStatus(score)}</strong><small>{score > 0 ? "+" : ""}{score} RELATIONSHIP</small></div>; })}</div>
          <p className="campaign-story">{activeChapter.story}</p>
          <div className="eyebrow garage-subhead">DAILY WORLD EVENTS · DAY {worldDay}</div>
          <article className="mission-card mission-event-card">
            <div className="mission-topline"><span>{currentMissionEvent.kind.replace("-", " ").toUpperCase()} · {currentMissionEvent.city.toUpperCase()}</span><strong>{missionEventClaimed(campaign, currentMissionEvent) ? "REWARD CLAIMED" : "ACTIVE"}</strong></div>
            <h3>{currentMissionEvent.title}</h3><p>{currentMissionEvent.description}</p>
            <div className="campaign-progress"><span style={{ width: (missionEventProgress(currentMissionEvent, campaignStats) * 100) + "%" }} /></div>
            <small>{Math.round(missionEventProgress(currentMissionEvent, campaignStats) * 100)}% OBJECTIVE COMPLETE · {currentMissionEvent.metric.toUpperCase()} {currentMissionEvent.target}</small>
            <div className="mission-reward">💰 {currentMissionEvent.reward.toLocaleString()} ကျပ် · +{currentMissionEvent.relationshipReward} {currentMissionEvent.relationship.toUpperCase()} RELATIONSHIP</div>
            {currentMissionEvent.kind === "shortage" && <small>SHORTAGE PRICE BONUS: +25% for {currentMissionEvent.goodId} in {currentMissionEvent.city}</small>}
            {currentMissionEvent.kind === "weather" && <small>WEATHER EFFECT: +15% journey fare when travelling to {currentMissionEvent.city}</small>}
            <button className="fleet-select" disabled={missionEventClaimed(campaign, currentMissionEvent) || missionEventProgress(currentMissionEvent, campaignStats) < 1} onClick={claimDailyMissionEvent}>{missionEventClaimed(campaign, currentMissionEvent) ? "EVENT REWARD CLAIMED" : missionEventProgress(currentMissionEvent, campaignStats) >= 1 ? "CLAIM EVENT REWARD" : "EVENT IN PROGRESS"}</button>
          </article>
          <div className="eyebrow garage-subhead">TRADE CONTRACTS · RIVAL COMPETITION</div>
          {activeTradeContract(campaign) ? (() => {
            const contract = activeTradeContract(campaign)!;
            const progress = tradeContractProgress(campaign);
            return <article className="mission-card contract-active-card">
              <div className="mission-topline"><span>ACTIVE CONTRACT · DAY {campaign.activeContract?.acceptedDay}</span><strong>{Math.round(progress * 100)}% DELIVERED</strong></div>
              <h3>{contract.title}</h3><p>{contract.description}</p>
              <div className="contract-details"><span>📍 {contract.city}</span><span>📦 {contract.goodName} · {campaign.activeContract?.delivered ?? 0}/{contract.target}</span><span>⚔️ Rival: {contract.rival}</span></div>
              <div className="campaign-progress"><span style={{ width: (progress * 100) + "%" }} /></div>
              <div className="mission-reward">💰 {contract.reward.toLocaleString()} ကျပ် · +1 REPUTATION · +1 {contract.relationship.toUpperCase()}</div>
              <button className="fleet-select" disabled={progress < 1} onClick={claimActiveContract}>{progress >= 1 ? "CLAIM CONTRACT REWARD" : "DELIVER GOODS TO " + contract.city.toUpperCase()}</button>
            </article>;
          })() : <div className="contract-grid">{TRADE_CONTRACTS.filter(contract => !tradeContractClaimed(campaign, contract.id)).map(contract => <article className="mission-card" key={contract.id}>
            <div className="mission-topline"><span>{contractUnlocked(campaign, contract) ? "OPEN BID" : "LOCKED CONTRACT"} · {contract.city.toUpperCase()}</span><strong>RIVAL: {contract.rival.toUpperCase()}</strong></div>
            <h3>{contract.title}</h3><p>{contract.description}</p>
            <div className="contract-details"><span>📦 {contract.goodName} × {contract.target}</span><span>📍 Sell in {contract.city}</span></div>
            <div className="mission-reward">💰 {contract.reward.toLocaleString()} · +1 REPUTATION</div>
            <button className="fleet-select" disabled={!!campaign.activeContract} onClick={() => acceptContract(contract.id)}>ACCEPT CONTRACT</button>
          </article>)}</div>}
          <div className="eyebrow garage-subhead">CHARACTER MISSIONS</div>
          <div className="mission-grid">{CHARACTER_MISSIONS.map(mission => {
            const completed = (campaign.completedMissions ?? []).includes(mission.id);
            const unlocked = characterMissionAvailable(mission, campaign);
            const progress = characterMissionProgress(mission, campaignStats);
            return <article className={completed ? "mission-card mission-complete" : "mission-card"} key={mission.id}>
              <div className="mission-topline"><span>{mission.character.toUpperCase()}</span><strong>{completed ? "COMPLETED" : unlocked ? "AVAILABLE" : "LOCKED"}</strong></div>
              <h3>{mission.title}</h3><p>{mission.description}</p>
              <div className="campaign-progress"><span style={{ width: (completed ? 100 : progress * 100) + "%" }} /></div>
              <small>{completed ? "MISSION REWARD CLAIMED" : unlocked ? Math.round(progress * 100) + "% COMPLETE" : "UNLOCKS AFTER CHAPTER " + mission.unlockChapter}</small>
              <div className="mission-reward">💰 {mission.reward.toLocaleString()} ကျပ် · +{mission.relationshipReward} RELATIONSHIP</div>
              <button className="fleet-select" disabled={!unlocked || progress < 1 || completed} onClick={() => claimMission(mission.id)}>{completed ? "REWARD CLAIMED" : progress >= 1 && unlocked ? "CLAIM MISSION REWARD" : "MISSION IN PROGRESS"}</button>
            </article>;
          })}</div>
          {!dialogueNodeId && <button className="secondary-button" onClick={openChapterDialogue}>TALK TO {activeChapter.mentor.toUpperCase()} · STORY BRIEFING</button>}
          {activeDialogueNode && <div className="dialogue-panel" role="region" aria-label="Campaign character dialogue"><div className="dialogue-character"><span className="dialogue-portrait">{activeDialogueNode.portrait}</span><div><span className="eyebrow">CAMPAIGN CONVERSATION</span><strong>{activeDialogueNode.speaker}</strong></div></div><p className="dialogue-text">{activeDialogueNode.text}</p>{activeDialogueNode.choices ? <div className="dialogue-choices">{activeDialogueNode.choices.map(choice => <button className="secondary-button" key={choice.id} onClick={() => advanceDialogue(choice.next, choice.id)}>{choice.label}</button>)}</div> : <button className="primary-button full-button" onClick={() => advanceDialogue(activeDialogueNode.next)}>{activeDialogueNode.next ? "CONTINUE CONVERSATION →" : "CLOSE CONVERSATION"}</button>}</div>}
          <div className="campaign-objective"><span>CHAPTER {activeChapter.id} OBJECTIVE</span><strong>{activeChapter.objective}</strong><div className="campaign-progress"><span style={{ width: (campaignProgress(activeChapter, campaignStats) * 100) + "%" }} /></div><small>{Math.round(campaignProgress(activeChapter, campaignStats) * 100)}% COMPLETE</small></div>
          <div className="journey-summary"><span>CHAPTER REWARD</span><strong>💰 {(activeChapter.reward + campaignRelationshipRewardBonus(campaign, activeChapter.reward)).toLocaleString()} ကျပ်</strong><small>BASE {activeChapter.reward.toLocaleString()} + TRUST BONUS {campaignRelationshipRewardBonus(campaign, activeChapter.reward).toLocaleString()}</small></div>
          <button className="primary-button full-button" disabled={!campaignComplete(activeChapter, campaignStats)} onClick={claimCampaignReward}>CLAIM REWARD & CONTINUE →</button>
        </> : <><p className="campaign-story">You have completed the eight-chapter campaign. Your company is free to trade across all six cities and grow without story restrictions.</p><div className="campaign-objective"><span>YOUR STORY ENDING</span><strong>{campaignEnding(campaign).title}</strong><p>{campaignEnding(campaign).description}</p></div><div className="mission-grid">{Object.entries(campaign.relationships ?? {}).map(([character, score]) => <article className="mission-card" key={character}><div className="mission-topline"><span>PARTNER</span><strong>{relationshipStatus(score)}</strong></div><h3>{character}</h3><div className="campaign-progress"><span style={{ width: (Math.max(0, Math.min(10, score)) * 10) + "%" }} /></div><small>TRUST {score}/10</small></article>)}</div><div className="campaign-objective"><strong>FREE TRADING MODE UNLOCKED</strong><small>All chapters completed</small></div></>}
        <div className="eyebrow garage-subhead">CHAPTER JOURNAL</div>
        <div className="chapter-list">{CAMPAIGN_CHAPTERS.map(chapter => <div className="chapter-row" key={chapter.id}><span>{String(chapter.id).padStart(2,"0")}</span><div><strong>{chapter.title}</strong><small>{chapter.objective}</small></div><b>{campaign.completed.includes(chapter.id) ? "✓ COMPLETE" : chapter.id === campaign.chapterIndex + 1 ? "CURRENT" : "LOCKED"}</b></div>)}</div>
        <button className="secondary-button" onClick={() => setScreen("map")}>RETURN TO WORLD MAP</button>
      </section>}
      {screen === "business" && <section className="market-panel business-panel">
        <button className="back-button" onClick={() => setScreen("map")}>← WORLD MAP</button>
        <div className="eyebrow">COMPANY HEADQUARTERS</div><h2>{profile?.companyName ?? "Trading Company"}</h2>
        <p className="intro market-intro">Build your business network, hire staff, and manage daily operating results.</p>
        <div className="economy-strip"><div><span>WORLD DAY</span><strong>{worldDay}</strong></div><div><span>DAILY INCOME</span><strong>{businessDailyIncome(business).toLocaleString()}</strong></div><div><span>DAILY EXPENSES</span><strong>{businessDailyExpenses(business).toLocaleString()}</strong></div></div>
        <div className="business-finance"><span>BUSINESS TREASURY</span><strong>{business.treasury.toLocaleString()} ကျပ်</strong><button className="save-tool-button" disabled={business.treasury <= 0} onClick={withdrawBusinessFunds}>WITHDRAW FUNDS</button><span>NET PER DAY: { (businessDailyIncome(business)-businessDailyExpenses(business)).toLocaleString() } ကျပ်</span><button className="primary-button" onClick={advanceDay}>ADVANCE TO NEXT DAY →</button></div>
        <div className="eyebrow garage-subhead">YOUR BUSINESSES</div>
        <div className="goods-grid">{business.buildings.map(building => { const item = BUSINESS_CATALOG[building.type]; const cost = Math.round(item.price * (0.55 + building.level * 0.45)); return <article className="good-card" key={building.id}><div className="good-top"><span className="good-icon">🏢</span><span className="good-category">LEVEL {building.level}/5</span></div><strong className="good-name">{building.name}</strong><p className="business-description">{item.description}</p><div className="good-price">{(item.baseIncome * building.level).toLocaleString()} <small>ကျပ်/day</small></div><button className="fleet-select" disabled={building.level >= 5 || market.wallet < cost} onClick={() => upgradeBusiness(building.id)}>{building.level >= 5 ? "MAX LEVEL" : "UPGRADE • " + cost.toLocaleString() + " ကျပ်"}</button></article>; })}</div>
        {business.buildings.length === 0 && <p className="market-footnote">You have not established a business yet. Start with a Trading Post to create daily income.</p>}
        <div className="eyebrow garage-subhead">ESTABLISH A BUSINESS</div>
        <div className="goods-grid">{(Object.keys(BUSINESS_CATALOG) as BusinessType[]).map(type => { const item = BUSINESS_CATALOG[type]; const owned = business.buildings.some(b => b.type === type); return <article className="good-card" key={type}><strong className="good-name">{item.name}</strong><p className="business-description">{item.description}</p><div className="good-price">{item.price.toLocaleString()} <small>ကျပ်</small></div><div className="good-owned">BASE INCOME: {item.baseIncome}/DAY</div><button className="fleet-select" disabled={owned || market.wallet < item.price} onClick={() => buyBusiness(type)}>{owned ? "ALREADY ESTABLISHED" : "ESTABLISH BUSINESS"}</button></article>; })}</div>
        <div className="eyebrow garage-subhead">EMPLOYEE MANAGEMENT</div>
        <div className="goods-grid">{(Object.keys(EMPLOYEE_CATALOG) as EmployeeRole[]).map(role => { const item = EMPLOYEE_CATALOG[role]; const hired = business.employees.some(e => e.role === role); return <article className="good-card" key={role}><div className="good-top"><span className="good-icon">👤</span><span className="good-category">STAFF</span></div><strong className="good-name">{item.name}</strong><div className="good-price">{item.salary} <small>ကျပ်/day salary</small></div><div className="good-owned">HIRING FEE: {item.salary * 5} ကျပ်</div><button className="fleet-select" disabled={hired || market.wallet < item.salary * 5} onClick={() => hireEmployee(role)}>{hired ? "HIRED" : "HIRE EMPLOYEE"}</button></article>; })}</div>
        <div className="eyebrow garage-subhead">YOUR TEAM</div><div className="goods-grid">{business.employees.length ? business.employees.map(employee => <article className="good-card" key={employee.id}><span className="good-icon">👤</span><strong className="good-name">{employee.name}</strong><div className="good-owned">SALARY: {employee.salary} ကျပ် / DAY</div><button className="fleet-select" onClick={() => fireEmployee(employee.id)}>RELEASE EMPLOYEE</button></article>) : <p className="market-footnote">No employees hired yet.</p>}</div>
        <button className="secondary-button" onClick={() => setScreen("map")}>RETURN TO WORLD MAP</button>
      </section>}
      {screen === "market" && <section className="market-panel">
        <button className="back-button" onClick={() => setScreen("map")}>← WORLD MAP</button>
        <div className="eyebrow">LOCAL TRADING EXCHANGE</div><h2>{selectedCity} Market</h2><p className="market-footnote">WORLD DAY {worldDay} • PRICES UPDATE EACH DAY</p><div className="market-event-banner"><span>TODAY'S MARKET EVENT • {currentMarketEvent.title.toUpperCase()}</span><p>{currentMarketEvent.description}</p>{currentMarketEvent.multiplier > 1 && <small>DEMAND BONUS: +{Math.round((currentMarketEvent.multiplier - 1) * 100)}% in {currentMarketEvent.city} for {currentMarketEvent.category}</small>}{(cityQuestState.reputation[selectedCity ?? currentCity] ?? 0)>0 && <small className="reputation-market-bonus">LOCAL TRUST: {Math.round(cityReputationBuyDiscount(cityQuestState.reputation[selectedCity ?? currentCity] ?? 0)*100)}% BUYING DISCOUNT</small>}</div><p className="intro market-intro">Buy goods at local prices. Carry them to another city and sell for a different price.</p>
        <div className="economy-strip"><div><span>AVAILABLE ကျပ်</span><strong>{formatMMK(market.wallet)}</strong></div><div><span>INVENTORY</span><strong>{totalItems} units</strong></div><div><span>REALIZED PROFIT*</span><strong>{market.totalProfit.toLocaleString()}</strong></div></div><div className="economy-strip"><div><span>INVENTORY COST BASIS</span><strong>{formatMMK(inventoryCostValue(market))}</strong></div><div><span>COMPANY TREASURY</span><strong>{formatMMK(business.treasury)}</strong></div><div><span>LIQUID + COMPANY FUNDS</span><strong>{formatMMK(market.wallet + business.treasury)}</strong></div></div>
        <div className="market-notice">{notice}</div>
        <div className="goods-grid">{GOODS.map(good => { const price = marketPrice(good, selectedCity ?? "Yangon"); const pressure = rivalMarketMultiplier(rivals, good.id, selectedCity ?? "Yangon", worldDay); const owned = market.inventory[good.id] ?? 0; return <article className="good-card" key={good.id}>
          <div className="good-top"><span className="good-icon">{good.icon}</span><span className="good-category">{good.category}</span></div><strong className="good-name">{good.name}</strong><div className="good-price">{price.toLocaleString()} <small>ကျပ် / unit</small></div><div className="good-owned">{pressure > 1 ? "LOCAL DEMAND +" + Math.round((pressure - 1) * 100) + "%" : pressure < 1 ? "LOCAL SUPPLY -" + Math.round((1 - pressure) * 100) + "%" : "MARKET BALANCED"}</div><div className="good-owned">IN STOCK: {owned}</div>
          <div className="trade-actions"><button onClick={() => trade(good.id,"buy",1)} disabled={market.wallet < price}>BUY 1</button><button onClick={() => trade(good.id,"buy",5)} disabled={market.wallet < price}>BUY 5</button><button onClick={() => trade(good.id,"sell",1)} disabled={owned < 1}>SELL 1</button><button onClick={() => trade(good.id,"sell",owned)} disabled={owned < 1}>SELL ALL</button></div>
        </article>; })}</div>
        <div className="economy-strip"><div><span>LEDGER BUY ORDERS</span><strong>{summarizeMarketLedger(market.history).buyCount}</strong></div><div><span>LEDGER SALES</span><strong>{summarizeMarketLedger(market.history).sellCount}</strong></div><div><span>LEDGER TURNOVER</span><strong>{formatMMK(summarizeMarketLedger(market.history).buyValue + summarizeMarketLedger(market.history).sellValue)}</strong></div></div><div className="eyebrow garage-subhead">TRADE ACCOUNTING • RECENT LEDGER</div><div className="economy-strip"><div><span>RECENT NET CASH FLOW</span><strong>{formatMMK((market.history ?? []).reduce((sum, entry) => sum + (entry.action === "sell" ? entry.total : -entry.total), 0))}</strong></div><div><span>RECENT BUY SPEND</span><strong>{formatMMK((market.history ?? []).filter(entry => entry.action === "buy").reduce((sum, entry) => sum + entry.total, 0))}</strong></div><div><span>RECENT SALES REVENUE</span><strong>{formatMMK((market.history ?? []).filter(entry => entry.action === "sell").reduce((sum, entry) => sum + entry.total, 0))}</strong></div></div><div className="transaction-history">{Object.entries((market.history ?? []).reduce((acc, entry) => { const row = acc[entry.city] ?? { buys: 0, sells: 0, spend: 0, revenue: 0 }; if (entry.action === "buy") { row.buys += entry.quantity; row.spend += entry.total; } else { row.sells += entry.quantity; row.revenue += entry.total; } acc[entry.city] = row; return acc; }, {} as Record<string, { buys: number; sells: number; spend: number; revenue: number }>)).sort((a,b) => b[1].revenue + b[1].spend - a[1].revenue - a[1].spend).map(([city, row]) => <article className="transaction-row" key={city}><div><strong>{city}</strong><small>BUY {row.buys} units • SELL {row.sells} units</small></div><span>Spend {formatMMK(row.spend)}</span><b>Sales {formatMMK(row.revenue)}</b></article>)}{!(market.history?.length) && <p className="market-footnote">City accounting will appear after trading.</p>}</div><div className="eyebrow garage-subhead">RECENT TRANSACTIONS</div>
        <div className="transaction-history">{(market.history ?? []).slice(0, 12).map(entry => <article className="transaction-row" key={entry.id}><span className={entry.action === "buy" ? "transaction-buy" : "transaction-sell"}>{entry.action.toUpperCase()}</span><div><strong>{entry.goodName} × {entry.quantity}</strong><small>DAY {entry.day} • {entry.city}</small></div><b>{entry.action === "buy" ? "−" : "+"}{entry.total.toLocaleString()} ကျပ်</b></article>)}{!(market.history?.length) && <p className="market-footnote">Your completed buy and sell orders will appear here.</p>}</div>
        <p className="market-footnote">*Realized profit uses actual weighted-average purchase cost. Inventory cost basis shows the acquisition value of goods still held. All prices are fictional game values.</p>
        <button className="secondary-button" onClick={() => setScreen("map")}>RETURN TO WORLD MAP</button>
      </section>}
      {screen !== "market" && notice && <div className="global-notice" role="status">{notice}</div>}
      <footer>GOLDEN ROUTES <span>•</span> A WORLD OF TRADE AWAITS</footer>
    </main>
  );
}
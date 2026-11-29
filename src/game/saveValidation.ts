/** Strict validation for externally imported player save files; preserves compatibility with legacy saves. */
function boundedRecord(value: unknown, maxEntries: number): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length <= maxEntries;
}
function boundedArray(value: unknown, maxEntries: number): value is unknown[] {
  return Array.isArray(value) && value.length <= maxEntries;
}

export function validateImportedSave(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const save = value as Record<string, unknown>;
  if (typeof save.traderName !== "string" || !save.traderName.trim() || save.traderName.length > 80) return false;
  if (typeof save.companyName !== "string" || !save.companyName.trim() || save.companyName.length > 100) return false;
  const market = save.market;
  if (!market || typeof market !== "object" || Array.isArray(market)) return false;
  const data = market as Record<string, unknown>;
  if (!Number.isSafeInteger(data.wallet) || (data.wallet as number) < 0 || !boundedRecord(data.inventory, 1000)) return false;
  const inventoryEntries = Object.entries(data.inventory);
  if (data.totalProfit !== undefined && (typeof data.totalProfit !== "number" || !Number.isFinite(data.totalProfit))) return false;
  if (data.transactions !== undefined && (!Number.isSafeInteger(data.transactions) || (data.transactions as number) < 0)) return false;
  for (const [id, quantity] of inventoryEntries) if (!id || id.length > 100 || typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 0 || quantity > 1_000_000) return false;
  if (data.costBasis !== undefined) {
    if (!boundedRecord(data.costBasis, 1000)) return false;
    for (const [id, basis] of Object.entries(data.costBasis)) if (!id || id.length > 100 || typeof basis !== "number" || !Number.isFinite(basis) || basis < 0 || basis > 1_000_000_000) return false;
  }
  if (data.history !== undefined && !boundedArray(data.history, 1000)) return false;
  if (save.worldDay !== undefined && (typeof save.worldDay !== "number" || !Number.isSafeInteger(save.worldDay) || save.worldDay < 1 || save.worldDay > 10_000_000)) return false;
  if (save.visitedCities !== undefined && (!boundedArray(save.visitedCities, 100) || save.visitedCities.some(city => typeof city !== "string" || city.length > 80))) return false;
  if (save.exploredStops !== undefined && (!boundedArray(save.exploredStops, 1000) || save.exploredStops.some(stop => typeof stop !== "string" || stop.length > 100))) return false;
  // Bound the large optional subsystems while leaving legacy and future fields flexible.
  if (save.fleet !== undefined) {
    if (!boundedRecord(save.fleet, 20)) return false;
    const fleet = save.fleet;
    if (fleet.vehicles !== undefined && !boundedArray(fleet.vehicles, 100)) return false;
    if (fleet.cargo !== undefined && !boundedRecord(fleet.cargo, 1000)) return false;
  }
  if (save.business !== undefined) {
    if (!boundedRecord(save.business, 20)) return false;
    const business = save.business;
    if (business.buildings !== undefined && !boundedArray(business.buildings, 100)) return false;
    if (business.employees !== undefined && !boundedArray(business.employees, 200)) return false;
  }
  if (save.logistics !== undefined) {
    if (!boundedRecord(save.logistics, 20)) return false;
    const logistics = save.logistics;
    if (logistics.shipments !== undefined && !boundedArray(logistics.shipments, 500)) return false;
    if (logistics.routes !== undefined && !boundedArray(logistics.routes, 200)) return false;
    if (logistics.warehouses !== undefined) {
      if (!boundedRecord(logistics.warehouses, 100)) return false;
      for (const stock of Object.values(logistics.warehouses)) if (!boundedRecord(stock, 1000)) return false;
    }
  }
  return true;
}

/** Strict validation for externally imported player save files; preserves compatibility with legacy saves. */
export function validateImportedSave(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const save = value as Record<string, unknown>;
  if (typeof save.traderName !== "string" || !save.traderName.trim() || save.traderName.length > 80) return false;
  if (typeof save.companyName !== "string" || !save.companyName.trim() || save.companyName.length > 100) return false;
  const market = save.market;
  if (!market || typeof market !== "object" || Array.isArray(market)) return false;
  const data = market as Record<string, unknown>;
  if (!Number.isSafeInteger(data.wallet) || (data.wallet as number) < 0 || !data.inventory || typeof data.inventory !== "object" || Array.isArray(data.inventory)) return false;
  const inventory = data.inventory as Record<string, unknown>;
  const inventoryEntries = Object.entries(inventory);
  if (inventoryEntries.length > 1000) return false;
  if (data.totalProfit !== undefined && (typeof data.totalProfit !== "number" || !Number.isFinite(data.totalProfit))) return false;
  if (data.transactions !== undefined && (!Number.isSafeInteger(data.transactions) || (data.transactions as number) < 0)) return false;
  for (const [id, quantity] of inventoryEntries) if (!id || id.length > 100 || typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 0 || quantity > 1_000_000) return false;
  if (data.costBasis !== undefined) {
    if (!data.costBasis || typeof data.costBasis !== "object" || Array.isArray(data.costBasis)) return false;
    const basisEntries = Object.entries(data.costBasis as Record<string, unknown>);
    if (basisEntries.length > 1000) return false;
    for (const [id, basis] of basisEntries) if (!id || id.length > 100 || typeof basis !== "number" || !Number.isFinite(basis) || basis < 0 || basis > 1_000_000_000) return false;
  }
  if (data.history !== undefined && (!Array.isArray(data.history) || data.history.length > 1000)) return false;
  if (save.worldDay !== undefined && (typeof save.worldDay !== "number" || !Number.isSafeInteger(save.worldDay) || save.worldDay < 1 || save.worldDay > 10_000_000)) return false;
  if (save.visitedCities !== undefined && (!Array.isArray(save.visitedCities) || save.visitedCities.length > 100 || save.visitedCities.some(city => typeof city !== "string" || city.length > 80))) return false;
  if (save.exploredStops !== undefined && (!Array.isArray(save.exploredStops) || save.exploredStops.length > 1000 || save.exploredStops.some(stop => typeof stop !== "string" || stop.length > 100))) return false;
  return true;
}

import type { TransportMode } from "./transport";

export type OwnedVehicle = {
  id: string;
  mode: TransportMode;
  name: string;
  purchasePrice: number;
  capacity: number;
  condition: number;
  level: number;
};

export type FleetState = {
  vehicles: OwnedVehicle[];
  selectedVehicleId: string;
  cargo: Record<string, number>;
};

export const VEHICLE_CATALOG: Record<TransportMode, { name: string; price: number; capacity: number }> = {
  truck: { name: "Starter Cargo Truck", price: 0, capacity: 300 },
  boat: { name: "River Cargo Boat", price: 18000, capacity: 800 },
  train: { name: "Freight Train", price: 30000, capacity: 600 }
};

export const INITIAL_FLEET: FleetState = {
  vehicles: [{ id: "starter-truck", mode: "truck", name: "Starter Cargo Truck", purchasePrice: 0, capacity: 300, condition: 100, level: 1 }],
  selectedVehicleId: "starter-truck",
  cargo: {}
};

/** Safely resolves a selected vehicle, including malformed/empty legacy fleet data. */
export function selectedVehicle(fleet: FleetState): OwnedVehicle {
  return fleet.vehicles.find(vehicle => vehicle.id === fleet.selectedVehicleId) ?? fleet.vehicles[0] ?? INITIAL_FLEET.vehicles[0];
}

/** Counts only finite, positive, whole-number cargo entries. */
export function cargoUnits(cargo: Record<string, number>): number {
  return Object.values(cargo).reduce((total, count) => total + (Number.isFinite(count) && count > 0 ? Math.floor(count) : 0), 0);
}

export function loadCargo(fleet: FleetState, inventory: Record<string, number>, goodId: string, amount: number) {
  if (!goodId || !Number.isFinite(amount) || amount <= 0) return null;
  const vehicle = selectedVehicle(fleet);
  if (!Number.isFinite(vehicle.capacity) || vehicle.capacity <= 0) return null;
  const rawAvailable = inventory[goodId] ?? 0;
  const available = Number.isFinite(rawAvailable) && rawAvailable > 0 ? Math.floor(rawAvailable) : 0;
  const carried = fleet.cargo[goodId] ?? 0;
  const safeCarried = Number.isFinite(carried) && carried > 0 ? Math.floor(carried) : 0;
  const room = Math.floor(vehicle.capacity) - cargoUnits(fleet.cargo);
  const quantity = Math.max(0, Math.min(Math.floor(amount), available, room));
  if (!quantity) return null;
  return {
    fleet: { ...fleet, cargo: { ...fleet.cargo, [goodId]: safeCarried + quantity } },
    inventory: { ...inventory, [goodId]: available - quantity }
  };
}

export function unloadCargo(fleet: FleetState, inventory: Record<string, number>, goodId: string, amount: number) {
  if (!goodId || !Number.isFinite(amount) || amount <= 0) return null;
  const rawCarried = fleet.cargo[goodId] ?? 0;
  const carried = Number.isFinite(rawCarried) && rawCarried > 0 ? Math.floor(rawCarried) : 0;
  const quantity = Math.max(0, Math.min(Math.floor(amount), carried));
  if (!quantity) return null;
  const rawInventory = inventory[goodId] ?? 0;
  const available = Number.isFinite(rawInventory) && rawInventory > 0 ? Math.floor(rawInventory) : 0;
  return {
    fleet: { ...fleet, cargo: { ...fleet.cargo, [goodId]: carried - quantity } },
    inventory: { ...inventory, [goodId]: available + quantity }
  };
}

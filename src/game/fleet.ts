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

export function selectedVehicle(fleet: FleetState): OwnedVehicle {
  return fleet.vehicles.find(vehicle => vehicle.id === fleet.selectedVehicleId) ?? fleet.vehicles[0];
}

export function cargoUnits(cargo: Record<string, number>): number {
  return Object.values(cargo).reduce((total, count) => total + count, 0);
}

export function loadCargo(fleet: FleetState, inventory: Record<string, number>, goodId: string, amount: number) {
  const vehicle = selectedVehicle(fleet);
  const available = inventory[goodId] ?? 0;
  const room = vehicle.capacity - cargoUnits(fleet.cargo);
  const quantity = Math.max(0, Math.min(Math.floor(amount), available, room));
  if (!quantity) return null;
  return {
    fleet: { ...fleet, cargo: { ...fleet.cargo, [goodId]: (fleet.cargo[goodId] ?? 0) + quantity } },
    inventory: { ...inventory, [goodId]: available - quantity }
  };
}

export function unloadCargo(fleet: FleetState, inventory: Record<string, number>, goodId: string, amount: number) {
  const carried = fleet.cargo[goodId] ?? 0;
  const quantity = Math.max(0, Math.min(Math.floor(amount), carried));
  if (!quantity) return null;
  return {
    fleet: { ...fleet, cargo: { ...fleet.cargo, [goodId]: carried - quantity } },
    inventory: { ...inventory, [goodId]: (inventory[goodId] ?? 0) + quantity }
  };
}

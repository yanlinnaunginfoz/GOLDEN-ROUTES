import type { FleetState } from "./fleet";

export type LogisticsShipment = {
  id: string;
  from: string;
  to: string;
  goodId: string;
  quantity: number;
  remaining: number;
  vehicleId: string;
  dispatchDay: number;
  arrivalDay: number;
  operatingCost: number;
  /** Cost per unit captured at dispatch, for accounting on delivery. */
  unitCostBasis?: number;
  status: "in-transit" | "awaiting-storage" | "delivered";
};
export type RecurringLogisticsRoute = {
  id: string;
  from: string;
  to: string;
  goodId: string;
  quantity: number;
  vehicleId: string;
  intervalDays: number;
  durationDays: number;
  operatingCost: number;
  /** Unit acquisition basis captured when this recurring route is configured. */
  unitCostBasis?: number;
  nextDispatchDay: number;
  active: boolean;
};
export type LogisticsState = {
  shipments: LogisticsShipment[];
  routes: RecurringLogisticsRoute[];
  warehouses: Record<string, Record<string, number>>;
  /** Weighted-average acquisition cost per stored good, keyed by city then good id. */
  warehouseCostBasis?: Record<string, Record<string, number>>;
  lastProcessedDay: number;
};
export const INITIAL_LOGISTICS: LogisticsState = { shipments: [], routes: [], warehouses: {}, warehouseCostBasis: {}, lastProcessedDay: 1 };

export function warehouseCapacity(levels: number): number {
  return Number.isFinite(levels) ? Math.max(0, Math.floor(levels)) * 500 : 0;
}
export function warehouseUnits(stock: Record<string, number>): number {
  return Object.values(stock).reduce((sum, count) => sum + (Number.isFinite(count) ? Math.max(0, count) : 0), 0);
}
export function totalWarehouseUnits(state: LogisticsState): number {
  return Object.values(state.warehouses).reduce((sum, stock) => sum + warehouseUnits(stock), 0);
}
export function dispatchShipment(
  state: LogisticsState,
  fleet: FleetState,
  inventory: Record<string, number>,
  request: { id: string; from: string; to: string; goodId: string; quantity: number; day: number; durationDays: number; operatingCost: number; capacity: number; wallet: number; unitCostBasis?: number }
): { state: LogisticsState; inventory: Record<string, number>; wallet: number } | null {
  const vehicle = fleet.vehicles.find(item => item.id === fleet.selectedVehicleId);
  const quantity = Math.floor(request.quantity);
  const stock = inventory[request.goodId] ?? 0;
  const numericInputs = [request.quantity, request.day, request.durationDays, request.operatingCost, request.capacity, request.wallet, stock];
  if (!vehicle || !numericInputs.every(Number.isFinite) ||
      !Number.isInteger(request.day) || request.day < 1 ||
      !Number.isInteger(request.durationDays) || request.durationDays < 1 ||
      !Number.isFinite(vehicle.condition) || vehicle.condition <= 0 ||
      !Number.isFinite(vehicle.capacity) || vehicle.capacity < 1 ||
      !request.id || !request.from || !request.to || !request.goodId || request.from === request.to ||
      quantity <= 0 || quantity > Math.min(vehicle.capacity, request.capacity) || quantity > stock ||
      request.capacity <= 0 || stock < 0 || request.operatingCost < 0 ||
      request.wallet < 0 || request.wallet < request.operatingCost) return null;
  const shipment: LogisticsShipment = {
    id: request.id, from: request.from, to: request.to, goodId: request.goodId,
    quantity, remaining: quantity, vehicleId: vehicle.id, dispatchDay: request.day,
    arrivalDay: request.day + request.durationDays, operatingCost: request.operatingCost,
    status: "in-transit", unitCostBasis: Number.isFinite(request.unitCostBasis) && (request.unitCostBasis ?? 0) >= 0 ? request.unitCostBasis : 0
  };
  return {
    state: { ...state, shipments: [...state.shipments, shipment] },
    inventory: { ...inventory, [request.goodId]: (inventory[request.goodId] ?? 0) - quantity },
    wallet: request.wallet - request.operatingCost
  };
}

/** Advances arrivals once per world day; storage limits are shared across owned warehouses. */
export function advanceLogisticsDay(state: LogisticsState, day: number, capacity: number): LogisticsState {
  if (!Number.isFinite(day) || !Number.isInteger(day) || !Number.isFinite(capacity) || !Number.isFinite(state.lastProcessedDay)) return state;
  const settledDay = Math.max(day, state.lastProcessedDay);
  if (settledDay === state.lastProcessedDay) return state;
  let remainingCapacity = Math.max(0, capacity - totalWarehouseUnits(state));
  const warehouseCostBasis = { ...(state.warehouseCostBasis ?? {}) };
  let changed = false;
  const warehouses = { ...state.warehouses };
  const shipments = state.shipments.map(shipment => {
    if (shipment.status === "delivered" || shipment.arrivalDay > settledDay) return shipment;
    const available = Math.min(shipment.remaining, remainingCapacity);
    if (available > 0) {
      const cityStock = { ...(warehouses[shipment.to] ?? {}) };
      cityStock[shipment.goodId] = (cityStock[shipment.goodId] ?? 0) + available;
      warehouses[shipment.to] = cityStock;
      const basisCity = { ...(warehouseCostBasis[shipment.to] ?? {}) };
      const oldQty = (warehouses[shipment.to]?.[shipment.goodId] ?? 0) - available;
      const oldBasis = basisCity[shipment.goodId] ?? 0;
      const incomingBasis = shipment.unitCostBasis ?? 0;
      basisCity[shipment.goodId] = oldQty > 0 ? ((oldQty * oldBasis) + (available * incomingBasis)) / (oldQty + available) : incomingBasis;
      warehouseCostBasis[shipment.to] = basisCity;
      remainingCapacity -= available;
      changed = true;
    }
    const remaining = shipment.remaining - available;
    const status = remaining === 0 ? "delivered" as const : "awaiting-storage" as const;
    if (status !== shipment.status || remaining !== shipment.remaining) changed = true;
    return { ...shipment, remaining, status };
  });
  return { ...state, warehouses: changed ? warehouses : state.warehouses, warehouseCostBasis: changed ? warehouseCostBasis : state.warehouseCostBasis, shipments: changed ? shipments : state.shipments, lastProcessedDay: settledDay };
}

export function withdrawWarehouseGoods(state: LogisticsState, city: string, goodId: string, amount: number): { state: LogisticsState; quantity: number } | null {
  const stock = state.warehouses[city]?.[goodId] ?? 0;
  if (!Number.isFinite(amount) || !Number.isFinite(stock) || amount <= 0 || stock <= 0) return null;
  const quantity = Math.min(stock, Math.max(0, Math.floor(amount)));
  if (!quantity) return null;
  const cityStock = { ...state.warehouses[city], [goodId]: stock - quantity };
  return { state: { ...state, warehouses: { ...state.warehouses, [city]: cityStock } }, quantity };
}

export function createRecurringRoute(
  state: LogisticsState,
  route: RecurringLogisticsRoute
): LogisticsState | null {
  const numericInputs = [route.quantity, route.intervalDays, route.durationDays, route.operatingCost, route.nextDispatchDay];
  if (!route.id || !route.from || !route.to || route.from === route.to ||
      !route.goodId || !numericInputs.every(Number.isFinite) ||
      !Number.isInteger(route.quantity) || route.quantity <= 0 ||
      !Number.isInteger(route.intervalDays) || route.intervalDays < 1 ||
      !Number.isInteger(route.durationDays) || route.durationDays < 1 ||
      !Number.isInteger(route.nextDispatchDay) || route.nextDispatchDay < 1 ||
      route.operatingCost < 0 || typeof route.active !== "boolean" ||
      state.routes.some(item => item.id === route.id)) return null;
  return { ...state, routes: [...(state.routes ?? []), route] };
}

export function setRecurringRouteActive(state: LogisticsState, routeId: string, active: boolean): LogisticsState {
  return { ...state, routes: (state.routes ?? []).map(route => route.id === routeId ? { ...route, active } : route) };
}

/** Processes arrivals, then dispatches due recurring routes once for each world day. */
export function advanceLogisticsOperations(
  state: LogisticsState,
  day: number,
  capacity: number,
  fleet: FleetState,
  wallet: number
): { state: LogisticsState; wallet: number; dispatched: string[] } {
  if (!Number.isFinite(day) || !Number.isInteger(day) || !Number.isFinite(capacity) ||
      !Number.isFinite(wallet) || !Number.isFinite(state.lastProcessedDay) || day <= state.lastProcessedDay) {
    return { state, wallet, dispatched: [] };
  }
  const arrived = advanceLogisticsDay(state, day, capacity);
  let nextWallet = wallet;
  const dispatched: string[] = [];
  const warehouses = { ...arrived.warehouses };
  const shipments = [...arrived.shipments];
  // A vehicle can carry only one shipment at a time. Track reservations made
  // in this same daily pass as well as shipments that were already in transit.
  const busyVehicleIds = new Set(arrived.shipments
    .filter(item => item.status !== "delivered")
    .map(item => item.vehicleId));
  const routes = (arrived.routes ?? []).map(route => {
    if (!route.active || route.nextDispatchDay > day) return route;
    const vehicle = fleet.vehicles.find(item => item.id === route.vehicleId);
    const stock = warehouses[route.from]?.[route.goodId] ?? 0;
    const validRoute = Number.isFinite(route.quantity) && Number.isInteger(route.quantity) && route.quantity > 0 &&
      Number.isFinite(route.durationDays) && Number.isInteger(route.durationDays) && route.durationDays > 0 &&
      Number.isFinite(route.operatingCost) && route.operatingCost >= 0 &&
      Number.isFinite(stock) && stock >= route.quantity;
    if (!vehicle || !Number.isFinite(vehicle.condition) || vehicle.condition <= 0 ||
        !Number.isFinite(vehicle.capacity) || vehicle.capacity < route.quantity ||
        !validRoute || busyVehicleIds.has(route.vehicleId) || nextWallet < route.operatingCost) {
      return { ...route, nextDispatchDay: day + 1 };
    }
    const sourceStock = { ...(warehouses[route.from] ?? {}), [route.goodId]: stock - route.quantity };
    warehouses[route.from] = sourceStock;
    // Use the source warehouse's current weighted-average basis at dispatch,
    // not the stale value from when the route was originally configured.
    const dispatchBasis = arrived.warehouseCostBasis?.[route.from]?.[route.goodId] ?? route.unitCostBasis ?? 0;
    shipments.push({
      id: route.id + "-day-" + day, from: route.from, to: route.to, goodId: route.goodId,
      quantity: route.quantity, remaining: route.quantity, vehicleId: route.vehicleId,
      dispatchDay: day, arrivalDay: day + route.durationDays, operatingCost: route.operatingCost,
      unitCostBasis: dispatchBasis, status: "in-transit"
    });
    busyVehicleIds.add(route.vehicleId);
    nextWallet -= route.operatingCost;
    dispatched.push(route.id);
    return { ...route, nextDispatchDay: day + route.intervalDays };
  });
  return { state: { ...arrived, warehouses, shipments, routes }, wallet: nextWallet, dispatched };
}

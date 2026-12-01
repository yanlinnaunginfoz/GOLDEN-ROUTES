export type BusinessType = "trading-post" | "warehouse" | "workshop" | "transport-office" | "port-office";
export type EmployeeRole = "manager" | "accountant" | "warehouse-worker" | "driver" | "salesperson";
export type OwnedBusiness = { id: string; type: BusinessType; name: string; level: number; city?: string };
export type Employee = { id: string; role: EmployeeRole; name: string; salary: number };
export type BusinessState = { buildings: OwnedBusiness[]; employees: Employee[]; treasury: number; lastCollectedDay: number };

export const BUSINESS_CATALOG: Record<BusinessType, { name: string; price: number; baseIncome: number; description: string }> = {
  "trading-post": { name: "Trading Post", price: 6000, baseIncome: 180, description: "Creates daily income from your growing trade network." },
  warehouse: { name: "Warehouse", price: 4500, baseIncome: 110, description: "Stores goods and improves your logistics income." },
  workshop: { name: "Workshop", price: 8000, baseIncome: 240, description: "Processes local goods into higher-value products." },
  "transport-office": { name: "Transport Company", price: 10000, baseIncome: 300, description: "Coordinates deliveries and transport contracts." },
  "port-office": { name: "Port Office", price: 12500, baseIncome: 360, description: "Builds trade connections and port service income." }
};
export const EMPLOYEE_CATALOG: Record<EmployeeRole, { name: string; salary: number; bonus: number }> = {
  manager: { name: "Manager", salary: 90, bonus: 0.12 },
  accountant: { name: "Accountant", salary: 70, bonus: 0.08 },
  "warehouse-worker": { name: "Warehouse Worker", salary: 45, bonus: 0.04 },
  driver: { name: "Driver", salary: 65, bonus: 0.07 },
  salesperson: { name: "Salesperson", salary: 60, bonus: 0.1 }
};
export const INITIAL_BUSINESS: BusinessState = { buildings: [], employees: [], treasury: 0, lastCollectedDay: 1 };

export function businessCitySpecialtyBonus(type: BusinessType, city?: string): number {
  const specialties: Partial<Record<string, BusinessType[]>> = {
    Yangon: ["trading-post", "port-office"], Mandalay: ["trading-post", "workshop"],
    Bagan: ["workshop"], Taunggyi: ["workshop"], Mawlamyine: ["warehouse", "port-office"],
    Dawei: ["warehouse", "workshop"], Sittwe: ["warehouse", "port-office"], Inle: ["workshop", "warehouse"]
  };
  return city && specialties[city]?.includes(type) ? 0.15 : 0;
}
export function businessDailyIncome(state: BusinessState): number {
  const buildingIncome = state.buildings.reduce((sum, building) => sum + BUSINESS_CATALOG[building.type].baseIncome * building.level * (1 + businessCitySpecialtyBonus(building.type, building.city)), 0);
  const employeeBonus = state.employees.reduce((sum, employee) => sum + (EMPLOYEE_CATALOG[employee.role]?.bonus ?? 0), 0);
  return Math.round(buildingIncome * (1 + employeeBonus));
}
export function businessDailyExpenses(state: BusinessState): number {
  return state.employees.reduce((sum, employee) => sum + employee.salary, 0) +
    state.buildings.reduce((sum, building) => sum + 20 * building.level, 0);
}
export function advanceBusinessDay(state: BusinessState, day: number) {
  // World time must be monotonic: loading an older save/day must never move the
  // settlement cursor backwards and allow the same operating days to be paid twice.
  const settledDay = Math.max(day, state.lastCollectedDay);
  const elapsed = settledDay - state.lastCollectedDay;
  const net = (businessDailyIncome(state) - businessDailyExpenses(state)) * elapsed;
  return { ...state, treasury: state.treasury + net, lastCollectedDay: settledDay, lastNet: net };
}

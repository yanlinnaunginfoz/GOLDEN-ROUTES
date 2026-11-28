import { useState } from "react";
import PhaserWorldMap from "./game/PhaserWorldMap";
import { GOODS, INITIAL_MARKET, cityPrice, type MarketState } from "./game/economy";
import { TRANSPORTS, journeyQuote, journeyEvent, type TransportMode } from "./game/transport";
import { INITIAL_FLEET, VEHICLE_CATALOG, cargoUnits, loadCargo, unloadCargo, selectedVehicle, type FleetState } from "./game/fleet";

type Profile = { traderName: string; companyName: string; selectedCity?: string; currentCity?: string; market?: MarketState; fleet?: FleetState; saveVersion?: number };
const PROFILE_KEY = "golden-routes-profile";
const slotKey = (slot: number) => `golden-routes-save-slot-${slot}`;
const cities = [
  { name: "Yangon", region: "Lower Myanmar", specialty: "Port • Textiles", description: "Your starting trading hub and gateway to the sea." },
  { name: "Mandalay", region: "Central Myanmar", specialty: "Silk • Handicrafts", description: "A central market known for traditional crafts." },
  { name: "Bagan", region: "Dry Zone", specialty: "Lacquerware • Crafts", description: "Discover handcrafted goods and a historic trade town." },
  { name: "Pathein", region: "Ayeyarwady Delta", specialty: "Rice • Umbrellas", description: "Delta goods and famous handmade umbrellas." },
  { name: "Taunggyi", region: "Shan Highlands", specialty: "Tea • Coffee", description: "Highland produce brings new opportunities." },
  { name: "Mawlamyine", region: "Southern Coast", specialty: "Seafood • Rubber", description: "A coastal market with southern trade goods." },
];
function readProfile(slot = 1): Profile | null {
  try {
    const raw = localStorage.getItem(slotKey(slot)) ?? (slot === 1 ? localStorage.getItem(PROFILE_KEY) : null);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Profile;
    const vehicles = saved.fleet?.vehicles?.length ? saved.fleet.vehicles : INITIAL_FLEET.vehicles;
    const selectedVehicleId = vehicles.some(vehicle => vehicle.id === saved.fleet?.selectedVehicleId) ? saved.fleet!.selectedVehicleId : vehicles[0].id;
    return { ...saved, saveVersion: 6, fleet: { ...INITIAL_FLEET, ...(saved.fleet ?? {}), vehicles, selectedVehicleId, cargo: { ...INITIAL_FLEET.cargo, ...(saved.fleet?.cargo ?? {}) } }, market: { ...INITIAL_MARKET, ...(saved.market ?? {}), inventory: { ...INITIAL_MARKET.inventory, ...(saved.market?.inventory ?? {}) } } };
  } catch { return null; }
}
function persist(profile: Profile, slot = 1) { localStorage.setItem(slotKey(slot), JSON.stringify({ ...profile, saveVersion: 6 })); }

export default function App() {
  const [screen, setScreen] = useState<"menu" | "new-game" | "map" | "market" | "journey" | "garage">("menu");
  const [activeSlot, setActiveSlot] = useState(1);
  const [profile, setProfile] = useState<Profile | null>(() => readProfile(1));
  const [traderName, setTraderName] = useState(profile?.traderName ?? "");
  const [companyName, setCompanyName] = useState(profile?.companyName ?? "");
  const [selectedCity, setSelectedCity] = useState<string | null>(profile?.selectedCity ?? "Yangon");
  const [currentCity, setCurrentCity] = useState(profile?.currentCity ?? "Yangon");
  const [market, setMarket] = useState<MarketState>(profile?.market ?? INITIAL_MARKET);
  const [fleet, setFleet] = useState<FleetState>(profile?.fleet ?? INITIAL_FLEET);
  const [notice, setNotice] = useState("Your trading journey begins with 10,000 coins.");

  function updateSave(nextMarket: MarketState, city = selectedCity ?? "Yangon", currentProfile = profile) {
    setMarket(nextMarket);
    if (currentProfile) {
      const next = { ...currentProfile, selectedCity: city, market: nextMarket, fleet, saveVersion: 6 };
      persist(next, activeSlot); setProfile(next);
    }
  }
  function beginAdventure() {
    if (!traderName.trim() || !companyName.trim()) return;
    const next: Profile = { traderName: traderName.trim(), companyName: companyName.trim(), selectedCity: "Yangon", currentCity: "Yangon", market: INITIAL_MARKET, fleet: INITIAL_FLEET, saveVersion: 6 };
    persist(next, activeSlot); setProfile(next); setMarket(INITIAL_MARKET); setFleet(INITIAL_FLEET); setSelectedCity("Yangon"); setCurrentCity("Yangon"); setNotice("Welcome! Your first stock is ready to trade."); setScreen("map");
  }
  function continueGame() {
    const saved = readProfile(activeSlot);
    if (saved) { setProfile(saved); setMarket(saved.market ?? INITIAL_MARKET); setFleet(saved.fleet ?? INITIAL_FLEET); setSelectedCity(saved.selectedCity ?? saved.currentCity ?? "Yangon"); setCurrentCity(saved.currentCity ?? "Yangon"); setScreen("map"); }
    else setScreen("new-game");
  }
  function chooseCity(city: string) {
    setSelectedCity(city);
    if (profile) { const next = { ...profile, selectedCity: city, market, fleet, saveVersion: 6 }; persist(next, activeSlot); setProfile(next); }
  }
  function startJourney() {
    if (!selectedCity || selectedCity === currentCity) { setNotice("You are already in this city."); setScreen("map"); return; }
    const vehicle = selectedVehicle(fleet);
    const quote = journeyQuote(currentCity, selectedCity, vehicle.mode);
    const event = journeyEvent(market.transactions + quote.km);
    const finalFare = Math.ceil(quote.fare * event.fareMultiplier);
    if (market.wallet < finalFare) { setNotice("Not enough coins to pay this journey fare and event cost."); return; }
    const nextMarket = { ...market, wallet: market.wallet - finalFare, transactions: market.transactions + 1 };
    const nextFleet = { ...fleet, vehicles: fleet.vehicles.map(item => item.id === vehicle.id ? { ...item, condition: Math.max(0, item.condition - 1) } : item) };
    setFleet(nextFleet);
    const nextProfile = profile ? { ...profile, currentCity: selectedCity, selectedCity, market: nextMarket, fleet: nextFleet, saveVersion: 6 } : null;
    setMarket(nextMarket); setCurrentCity(selectedCity);
    if (nextProfile) { persist(nextProfile, activeSlot); setProfile(nextProfile); }
    setNotice(event.title + ": " + event.description + " Journey complete — " + quote.hours + " game hours, " + finalFare.toLocaleString() + " coins.");
    setScreen("map");
  }
  function trade(goodId: string, action: "buy" | "sell") {
    const good = GOODS.find(item => item.id === goodId);
    if (!good || !selectedCity) return;
    const price = cityPrice(good, selectedCity);
    const owned = market.inventory[goodId] ?? 0;
    if (action === "buy") {
      if (market.wallet < price) { setNotice("Not enough coins for this purchase."); return; }
      const next = { ...market, wallet: market.wallet - price, inventory: { ...market.inventory, [goodId]: owned + 1 }, transactions: market.transactions + 1 };
      updateSave(next); setNotice(`Bought 1 ${good.name} for ${price.toLocaleString()} coins.`);
    } else {
      if (owned < 1) { setNotice("You do not have this item in your inventory."); return; }
      const revenue = Math.round(price * 0.9);
      const next = { ...market, wallet: market.wallet + revenue, inventory: { ...market.inventory, [goodId]: owned - 1 }, totalProfit: market.totalProfit + revenue - good.basePrice, transactions: market.transactions + 1 };
      updateSave(next); setNotice(`Sold 1 ${good.name} for ${revenue.toLocaleString()} coins.`);
    }
  }
  const destination = cities.find(city => city.name === selectedCity);
  const totalItems = Object.values(market.inventory).reduce((sum, count) => sum + count, 0);

  return (
    <main className="game-shell">
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <header className="topbar"><span className="brand-mark">GR</span><span className="topbar-label">MYANMAR • TRADING • ADVENTURE</span><span className="build-tag">PROTOTYPE 0.6 • SAVE SLOTS</span></header>
      {screen === "menu" && <section className="hero-panel">
        <div className="eyebrow">A JOURNEY THROUGH THE GOLDEN LAND</div><h1>GOLDEN <span>ROUTES</span></h1><p className="subtitle">THE MYANMAR TRADING ADVENTURE</p>
        <p className="intro">Begin with a small trade. Build a network. Create your legacy across Myanmar.</p>
        <div className="save-slot-picker"><div className="eyebrow">SELECT SAVE SLOT</div><div className="save-slot-list">{[1,2,3].map(slot => <button key={slot} className={activeSlot === slot ? "save-slot active" : "save-slot"} onClick={() => { setActiveSlot(slot); setProfile(readProfile(slot)); }}>{`SLOT ${slot}`}<small>{readProfile(slot)?.traderName ?? "EMPTY"}</small></button>)}</div></div><div className="menu-actions"><button className="primary-button" onClick={() => setScreen("new-game")}>NEW GAME <span>→</span></button><button className="secondary-button" onClick={continueGame}>CONTINUE SLOT {activeSlot}</button></div>
        <div className="feature-row"><span>✦ OFFLINE FIRST</span><span>✦ SIX STARTING CITIES</span><span>✦ BUILD YOUR EMPIRE</span></div>
      </section>}
      {screen === "new-game" && <section className="setup-panel">
        <button className="back-button" onClick={() => setScreen("menu")}>← BACK</button><div className="eyebrow">YOUR STORY STARTS HERE</div><h2>Create Your Trader</h2><p className="intro">Choose your trader and company identity before entering the world.</p>
        <label>TRADER NAME<input value={traderName} onChange={e => setTraderName(e.target.value)} placeholder="Enter your trader name" maxLength={24}/></label>
        <label>COMPANY NAME<input value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Enter your trading company" maxLength={32}/></label>
        <button className="primary-button full-button" onClick={beginAdventure} disabled={!traderName.trim() || !companyName.trim()}>START ADVENTURE →</button>
      </section>}
      {screen === "map" && <section className="map-panel world-panel">
        <div className="eyebrow">YOUR TRADING NETWORK</div><h2>Welcome, {profile?.traderName ?? "Trader"}</h2><p className="map-company">COMPANY: {profile?.companyName ?? "Your Trading Company"}</p>
        <div className="economy-strip"><div><span>WALLET</span><strong>🪙 {market.wallet.toLocaleString()}</strong></div><div><span>GOODS IN HOLD</span><strong>{totalItems} units</strong></div><div><span>TRADES</span><strong>{market.transactions}</strong></div></div>
        <div className="map-layout"><div className="map-stage"><PhaserWorldMap selectedCity={selectedCity} onSelectCity={chooseCity}/><div className="map-hint">SELECT A CITY MARKER TO EXPLORE</div></div>
          <aside className="destination-panel"><div className="eyebrow">DESTINATION INTEL</div>{destination ? <><h3>{destination.name}</h3><p className="destination-region">{destination.region}</p><div className="destination-specialty">{destination.specialty}</div><p className="destination-description">{destination.description}</p><div className="route-status"><span>CURRENT CITY</span><strong>{currentCity}</strong></div><button className="primary-button market-open" onClick={() => selectedCity === currentCity ? setScreen("market") : setScreen("journey")}>{selectedCity === currentCity ? "OPEN CITY MARKET →" : "PLAN JOURNEY →"}</button></> : <p className="destination-description">Choose a city on the map.</p>}
            <button className="secondary-button destination-back" onClick={() => setScreen("garage")}>GARAGE & CARGO</button><button className="secondary-button destination-back" onClick={() => setScreen("menu")}>MAIN MENU</button></aside></div>
      </section>}
      {screen === "journey" && selectedCity && <section className="market-panel journey-panel">
        <button className="back-button" onClick={() => setScreen("map")}>← WORLD MAP</button>
        <div className="eyebrow">TRANSPORT DISPATCH</div><h2>{currentCity} → {selectedCity}</h2>
        <p className="intro market-intro">Your active vehicle determines route capacity and operating cost. These route figures are game-balance estimates.</p>
        <div className="transport-grid">{TRANSPORTS.filter(option => fleet.vehicles.some(vehicle => vehicle.mode === option.id)).map(option => { const quote = journeyQuote(currentCity,selectedCity,option.id); return <button key={option.id} className={selectedVehicle(fleet).mode === option.id ? "transport-card selected" : "transport-card"} onClick={() => { const found = fleet.vehicles.find(vehicle => vehicle.mode === option.id); if (found) { const nextFleet = { ...fleet, selectedVehicleId: found.id }; setFleet(nextFleet); if (profile) { const next = { ...profile, fleet: nextFleet, saveVersion: 6 }; persist(next, activeSlot); setProfile(next); } } }}>
          <span className="transport-icon">{option.icon}</span><strong>{option.name}</strong><small>{option.label}</small><span className="transport-stat">{quote.hours} game hrs • {quote.km} km</span><b>{quote.fare.toLocaleString()} coins</b><small>Capacity: {option.capacity} units</small>
        </button>; })}</div>
        <div className="journey-summary"><span>AVAILABLE WALLET</span><strong>🪙 {market.wallet.toLocaleString()}</strong></div>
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
          <strong className="good-name">{vehicle.name}</strong><div className="good-price">Capacity: {vehicle.capacity} units</div><div className="good-owned">CONDITION: {vehicle.condition}%</div>
          <button className="fleet-select" disabled={fleet.selectedVehicleId === vehicle.id || cargoUnits(fleet.cargo) > vehicle.capacity} onClick={() => { const nextFleet = { ...fleet, selectedVehicleId: vehicle.id }; setFleet(nextFleet); if (profile) { const next = { ...profile, fleet: nextFleet, saveVersion: 6 }; persist(next, activeSlot); setProfile(next); } }}> {fleet.selectedVehicleId === vehicle.id ? "ACTIVE VEHICLE" : cargoUnits(fleet.cargo) > vehicle.capacity ? "CARGO TOO HEAVY" : "SELECT VEHICLE"} </button>
          <button className="fleet-select" style={{ marginTop: 7 }} disabled={vehicle.condition >= 100 || market.wallet < (100 - vehicle.condition) * 20} onClick={() => { const cost = (100 - vehicle.condition) * 20; const nextFleet = { ...fleet, vehicles: fleet.vehicles.map(v => v.id === vehicle.id ? { ...v, condition: 100 } : v) }; const nextMarket = { ...market, wallet: market.wallet - cost }; setFleet(nextFleet); setMarket(nextMarket); if (profile) { const next = { ...profile, fleet: nextFleet, market: nextMarket, saveVersion: 6 }; persist(next, activeSlot); setProfile(next); } setNotice(vehicle.name + " repaired for " + cost.toLocaleString() + " coins."); }}> {vehicle.condition >= 100 ? "FULL CONDITION" : "REPAIR • " + ((100 - vehicle.condition) * 20).toLocaleString() + " COINS"} </button>
        </article>)}</div>
        <div className="eyebrow garage-subhead">PURCHASE VEHICLES</div>
        <div className="goods-grid">{(["boat","truck","train"] as TransportMode[]).map(mode => { const item = VEHICLE_CATALOG[mode]; const owned = fleet.vehicles.some(v => v.mode === mode); return <article className="good-card" key={mode}>
          <strong className="good-name">{item.name}</strong><div className="good-price">{item.price.toLocaleString()} coins</div><div className="good-owned">CAPACITY: {item.capacity}</div>
          <button className="fleet-select" disabled={owned || market.wallet < item.price} onClick={() => { const nextFleet = { ...fleet, vehicles: [...fleet.vehicles, { id: mode + "-" + Date.now(), mode, name: item.name, purchasePrice: item.price, capacity: item.capacity, condition: 100 }] }; const nextMarket = { ...market, wallet: market.wallet - item.price }; setFleet(nextFleet); setMarket(nextMarket); if (profile) { const next = { ...profile, fleet: nextFleet, market: nextMarket, saveVersion: 6 }; persist(next, activeSlot); setProfile(next); } setNotice("Purchased " + item.name + "."); }}>{owned ? "ALREADY OWNED" : "BUY VEHICLE"}</button>
        </article>; })}</div>
        <div className="eyebrow garage-subhead">CARGO LOADING BAY</div>
        <p className="market-footnote">Load or unload goods from your shared inventory. Capacity is measured in units; each good currently occupies one unit.</p>
        <div className="goods-grid">{GOODS.map(good => { const stock = market.inventory[good.id] ?? 0; const carried = fleet.cargo[good.id] ?? 0; return <article className="good-card" key={good.id}>
          <div className="good-top"><span className="good-icon">{good.icon}</span><span className="good-category">{good.category}</span></div><strong className="good-name">{good.name}</strong><div className="good-owned">WAREHOUSE: {stock} • ON VEHICLE: {carried}</div>
          <div className="trade-actions"><button disabled={stock < 1 || cargoUnits(fleet.cargo) >= selectedVehicle(fleet).capacity} onClick={() => { const result = loadCargo(fleet, market.inventory, good.id, 1); if (!result) return; setFleet(result.fleet); const nextMarket = { ...market, inventory: result.inventory }; setMarket(nextMarket); if (profile) { const next = { ...profile, fleet: result.fleet, market: nextMarket, saveVersion: 6 }; persist(next, activeSlot); setProfile(next); } }}>LOAD 1</button><button disabled={carried < 1} onClick={() => { const result = unloadCargo(fleet, market.inventory, good.id, 1); if (!result) return; setFleet(result.fleet); const nextMarket = { ...market, inventory: result.inventory }; setMarket(nextMarket); if (profile) { const next = { ...profile, fleet: result.fleet, market: nextMarket, saveVersion: 6 }; persist(next, activeSlot); setProfile(next); } }}>UNLOAD 1</button></div>
        </article>; })}</div>
        <button className="secondary-button" onClick={() => setScreen("map")}>RETURN TO WORLD MAP</button>
      </section>}
      {screen === "market" && <section className="market-panel">
        <button className="back-button" onClick={() => setScreen("map")}>← WORLD MAP</button>
        <div className="eyebrow">LOCAL TRADING EXCHANGE</div><h2>{selectedCity} Market</h2><p className="intro market-intro">Buy goods at local prices. Carry them to another city and sell for a different price.</p>
        <div className="economy-strip"><div><span>AVAILABLE COINS</span><strong>🪙 {market.wallet.toLocaleString()}</strong></div><div><span>INVENTORY</span><strong>{totalItems} units</strong></div><div><span>REALIZED PROFIT*</span><strong>{market.totalProfit.toLocaleString()}</strong></div></div>
        <div className="market-notice">{notice}</div>
        <div className="goods-grid">{GOODS.map(good => { const price = cityPrice(good, selectedCity ?? "Yangon"); const owned = market.inventory[good.id] ?? 0; return <article className="good-card" key={good.id}>
          <div className="good-top"><span className="good-icon">{good.icon}</span><span className="good-category">{good.category}</span></div><strong className="good-name">{good.name}</strong><div className="good-price">{price.toLocaleString()} <small>coins / unit</small></div><div className="good-owned">IN STOCK: {owned}</div>
          <div className="trade-actions"><button onClick={() => trade(good.id,"buy")} disabled={market.wallet < price}>BUY 1</button><button onClick={() => trade(good.id,"sell")} disabled={owned < 1}>SELL 1</button></div>
        </article>; })}</div>
        <p className="market-footnote">*Profit is an approximate realized margin against each item's base game price. All prices are fictional game-balance values, not real-world market prices.</p>
        <button className="secondary-button" onClick={() => setScreen("map")}>RETURN TO WORLD MAP</button>
      </section>}
      <footer>GOLDEN ROUTES <span>•</span> A WORLD OF TRADE AWAITS</footer>
    </main>
  );
}
import { useState } from "react";
import PhaserWorldMap from "./game/PhaserWorldMap";

type Profile = { traderName: string; companyName: string; selectedCity?: string };
const PROFILE_KEY = "golden-routes-profile";

const cities = [
  { name: "Yangon", region: "Lower Myanmar", specialty: "Port • Textiles", description: "Your starting trading hub and gateway to the sea." },
  { name: "Mandalay", region: "Central Myanmar", specialty: "Silk • Handicrafts", description: "A central market known for traditional crafts." },
  { name: "Bagan", region: "Dry Zone", specialty: "Lacquerware • Crafts", description: "Discover handcrafted goods and a historic trade town." },
  { name: "Pathein", region: "Ayeyarwady Delta", specialty: "Rice • Umbrellas", description: "Delta goods and famous handmade umbrellas." },
  { name: "Taunggyi", region: "Shan Highlands", specialty: "Tea • Coffee", description: "Highland produce brings new opportunities." },
  { name: "Mawlamyine", region: "Southern Coast", specialty: "Seafood • Rubber", description: "A coastal market with southern trade goods." },
];

function readProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? JSON.parse(raw) as Profile : null;
  } catch { return null; }
}

export default function App() {
  const [screen, setScreen] = useState<"menu" | "new-game" | "map">("menu");
  const [profile, setProfile] = useState<Profile | null>(readProfile);
  const [traderName, setTraderName] = useState(profile?.traderName ?? "");
  const [companyName, setCompanyName] = useState(profile?.companyName ?? "");
  const [selectedCity, setSelectedCity] = useState<string | null>(profile?.selectedCity ?? null);

  function beginAdventure() {
    if (!traderName.trim() || !companyName.trim()) return;
    const next = { traderName: traderName.trim(), companyName: companyName.trim(), selectedCity: "Yangon" };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    setProfile(next);
    setSelectedCity("Yangon");
    setScreen("map");
  }

  function continueGame() {
    const saved = readProfile();
    if (saved) {
      setProfile(saved);
      setSelectedCity(saved.selectedCity ?? "Yangon");
      setScreen("map");
    } else setScreen("new-game");
  }

  function chooseCity(city: string) {
    setSelectedCity(city);
    if (profile) {
      const next = { ...profile, selectedCity: city };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
      setProfile(next);
    }
  }

  const destination = cities.find((city) => city.name === selectedCity);

  return (
    <main className="game-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <span className="brand-mark">GR</span>
        <span className="topbar-label">MYANMAR • TRADING • ADVENTURE</span>
        <span className="build-tag">PROTOTYPE 0.2 • WORLD MAP</span>
      </header>

      {screen === "menu" && (
        <section className="hero-panel">
          <div className="eyebrow">A JOURNEY THROUGH THE GOLDEN LAND</div>
          <h1>GOLDEN <span>ROUTES</span></h1>
          <p className="subtitle">THE MYANMAR TRADING ADVENTURE</p>
          <p className="intro">Begin with a small trade. Build a network. Create your legacy across Myanmar.</p>
          <div className="menu-actions">
            <button className="primary-button" onClick={() => setScreen("new-game")}>NEW GAME <span>→</span></button>
            <button className="secondary-button" onClick={continueGame}>CONTINUE</button>
          </div>
          <div className="feature-row">
            <span>✦ OFFLINE FIRST</span><span>✦ SIX STARTING CITIES</span><span>✦ BUILD YOUR EMPIRE</span>
          </div>
        </section>
      )}

      {screen === "new-game" && (
        <section className="setup-panel">
          <button className="back-button" onClick={() => setScreen("menu")}>← BACK</button>
          <div className="eyebrow">YOUR STORY STARTS HERE</div>
          <h2>Create Your Trader</h2>
          <p className="intro">Choose your trader and company identity before entering the world.</p>
          <label>TRADER NAME
            <input value={traderName} onChange={e => setTraderName(e.target.value)} placeholder="Enter your trader name" maxLength={24} />
          </label>
          <label>COMPANY NAME
            <input value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Enter your trading company" maxLength={32} />
          </label>
          <button className="primary-button full-button" onClick={beginAdventure} disabled={!traderName.trim() || !companyName.trim()}>START ADVENTURE →</button>
        </section>
      )}

      {screen === "map" && (
        <section className="map-panel world-panel">
          <div className="eyebrow">YOUR TRADING NETWORK</div>
          <h2>{profile?.traderName ? `Welcome, ${profile.traderName}` : "Myanmar Trade Network"}</h2>
          <p className="map-company">COMPANY: {profile?.companyName ?? "Your Trading Company"}</p>
          <div className="map-layout">
            <div className="map-stage">
              <PhaserWorldMap selectedCity={selectedCity} onSelectCity={chooseCity} />
              <div className="map-hint">SELECT A CITY MARKER TO EXPLORE</div>
            </div>
            <aside className="destination-panel">
              <div className="eyebrow">DESTINATION INTEL</div>
              {destination ? <>
                <h3>{destination.name}</h3>
                <p className="destination-region">{destination.region}</p>
                <div className="destination-specialty">{destination.specialty}</div>
                <p className="destination-description">{destination.description}</p>
                <div className="route-status"><span>HOME PORT</span><strong>Yangon</strong></div>
                <p className="prototype-note">Trade routes, vehicle travel and market prices are the next gameplay systems to be implemented.</p>
              </> : <p className="destination-description">Choose a city on the map to see its trading opportunities.</p>}
              <button className="secondary-button destination-back" onClick={() => setScreen("menu")}>MAIN MENU</button>
            </aside>
          </div>
        </section>
      )}
      <footer>GOLDEN ROUTES <span>•</span> A WORLD OF TRADE AWAITS</footer>
    </main>
  );
}
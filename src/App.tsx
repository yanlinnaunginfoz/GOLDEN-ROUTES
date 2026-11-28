import { useState } from "react";

const cities = ["Yangon", "Mandalay", "Bagan", "Pathein", "Taunggyi", "Mawlamyine"];

export default function App() {
  const [screen, setScreen] = useState<"menu" | "new-game" | "map">("menu");
  const [traderName, setTraderName] = useState("");
  const [companyName, setCompanyName] = useState("");

  function beginAdventure() {
    if (!traderName.trim() || !companyName.trim()) return;
    localStorage.setItem("golden-routes-profile", JSON.stringify({
      traderName: traderName.trim(),
      companyName: companyName.trim(),
    }));
    setScreen("map");
  }

  return (
    <main className="game-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <span className="brand-mark">GR</span>
        <span className="topbar-label">MYANMAR • TRADING • ADVENTURE</span>
        <span className="build-tag">EARLY PROTOTYPE 0.1</span>
      </header>

      {screen === "menu" && (
        <section className="hero-panel">
          <div className="eyebrow">A JOURNEY THROUGH THE GOLDEN LAND</div>
          <h1>GOLDEN <span>ROUTES</span></h1>
          <p className="subtitle">THE MYANMAR TRADING ADVENTURE</p>
          <p className="intro">Begin with a small trade. Build a network. Create your legacy across Myanmar.</p>
          <div className="menu-actions">
            <button className="primary-button" onClick={() => setScreen("new-game")}>NEW GAME <span>→</span></button>
            <button className="secondary-button" onClick={() => {
              const saved = localStorage.getItem("golden-routes-profile");
              if (saved) setScreen("map");
              else setScreen("new-game");
            }}>CONTINUE</button>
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
        <section className="map-panel">
          <div className="eyebrow">YOUR TRADING NETWORK</div>
          <h2>Choose Your First Destination</h2>
          <p className="intro">Your first routes are waiting. More cities and journeys will unlock as the prototype grows.</p>
          <div className="city-grid">{cities.map((city, index) => (
            <button className="city-card" key={city} onClick={() => alert(`Journey to ${city} will be added in the next build.`)}>
              <span className="city-number">0{index + 1}</span><strong>{city}</strong><span className="city-link">SELECT ROUTE ↗</span>
            </button>
          ))}</div>
          <button className="secondary-button" onClick={() => setScreen("menu")}>MAIN MENU</button>
        </section>
      )}
      <footer>GOLDEN ROUTES <span>•</span> A WORLD OF TRADE AWAITS</footer>
    </main>
  );
}
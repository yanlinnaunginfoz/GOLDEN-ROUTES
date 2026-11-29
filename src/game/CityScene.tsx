import type { ReactNode } from "react";

type CitySceneProps = { city: string; specialty: string; region: string };
const motifs: Record<string, { icon: string; title: string; sky: string; detail: string; caption: string }> = {
  Yangon: { icon: "🏛️", title: "RIVERSIDE PORT", sky: "city-yangon", detail: "Cargo cranes, river ferries and busy market lanes", caption: "The southern gateway" },
  Mandalay: { icon: "🏯", title: "ROYAL MARKET DISTRICT", sky: "city-mandalay", detail: "Craft workshops and bustling merchant stalls", caption: "The craft capital" },
  Bagan: { icon: "🛕", title: "ANCIENT TRADE PLAIN", sky: "city-bagan", detail: "Brick pagodas rising above dusty trade paths", caption: "The historic heartland" },
  Pathein: { icon: "☂️", title: "DELTA BAZAAR", sky: "city-pathein", detail: "Rice boats and colorful umbrella workshops", caption: "The river delta" },
  Taunggyi: { icon: "⛰️", title: "HIGHLAND MARKET", sky: "city-taunggyi", detail: "Tea gardens, cool hills and mountain produce", caption: "The Shan highlands" },
  Mawlamyine: { icon: "🌊", title: "COASTAL EXCHANGE", sky: "city-mawlamyine", detail: "Fishing boats, seafood stalls and coastal cargo", caption: "The southern coast" },
};
export default function CityScene({ city, specialty, region }: CitySceneProps) {
  const scene = motifs[city] ?? motifs.Yangon;
  return <section className={`city-scene ${scene.sky}`} aria-label={city + " city scenery"}>
    <div className="scene-sun"/><div className="scene-hills"/><div className="scene-river"/>
    <div className="scene-buildings"><i/><i/><i/><i/><i/></div>
    <div className="scene-feature"><span>{scene.icon}</span><strong>{scene.title}</strong><small>{scene.detail}</small></div>
    <div className="scene-foreground"><span>✦</span><span>✦</span><span>✦</span><span>✦</span></div>
    <div className="scene-caption"><strong>{city}</strong><small>{region} · {scene.caption}</small></div>
    <div className="scene-trade-label">{specialty}</div>
  </section>;
}

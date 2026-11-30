type CitySceneProps = { city: string; specialty: string; region: string };
const motifs: Record<string, { icon: string; title: string; detail: string; caption: string; asset: string }> = {
  Yangon: { icon: "🏛️", title: "RIVERSIDE PORT", detail: "Cargo cranes, river ferries and busy market lanes", caption: "The southern gateway", asset: "/assets/cities/city-yangon.svg" },
  Mandalay: { icon: "🏯", title: "ROYAL MARKET DISTRICT", detail: "Craft workshops and bustling merchant stalls", caption: "The craft capital", asset: "/assets/cities/city-mandalay.svg" },
  Bagan: { icon: "🛕", title: "ANCIENT TRADE PLAIN", detail: "Brick pagodas rising above dusty trade paths", caption: "The historic heartland", asset: "/assets/cities/city-bagan.svg" },
  Pathein: { icon: "☂️", title: "DELTA BAZAAR", detail: "Rice boats and colorful umbrella workshops", caption: "The river delta", asset: "/assets/cities/city-pathein.svg" },
  Taunggyi: { icon: "⛰️", title: "HIGHLAND MARKET", detail: "Tea gardens, cool hills and mountain produce", caption: "The Shan highlands", asset: "/assets/cities/city-taunggyi.svg" },
  Mawlamyine: { icon: "🌊", title: "COASTAL EXCHANGE", detail: "Fishing boats, seafood stalls and coastal cargo", caption: "The southern coast", asset: "/assets/cities/city-mawlamyine.svg" },
};
export default function CityScene({ city, specialty, region }: CitySceneProps) {
  const scene = motifs[city] ?? motifs.Yangon;
  return <section className="city-scene" aria-label={city + " city scenery"}>
    <img className="city-scene-art" src={scene.asset} alt={city + " city scene artwork"} loading="lazy" />
    <div className="city-scene-shade" aria-hidden="true" />
    <div className="scene-feature"><span>{scene.icon}</span><strong>{scene.title}</strong><small>{scene.detail}</small></div>
    <div className="scene-caption"><strong>{city}</strong><small>{region} · {scene.caption}</small></div>
    <div className="scene-trade-label">{specialty}</div>
  </section>;
}
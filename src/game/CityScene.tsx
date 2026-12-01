import { useState } from "react";
import { stopsForCity } from "./cityExplore";
type CitySceneProps = { city: string; specialty: string; region: string; onExplore: () => void; onMarket: () => void; onGarage: () => void };
type SceneMotif = { icon: string; title: string; detail: string; caption: string; asset: string; props: string[] };
const motifs: Record<string, SceneMotif> = {
  Yangon: { icon: "🏛️", title: "RIVERSIDE PORT", detail: "Cargo cranes, river ferries and busy market lanes", caption: "The southern gateway", asset: "/assets/myanmar_game_assets_hd_all16/locations/01_yangon_port_shwedagon.webp", props: ["road","warehouse","shop","house"] },
  Mandalay: { icon: "🏯", title: "ROYAL MARKET DISTRICT", detail: "Craft workshops and bustling merchant stalls", caption: "The craft capital", asset: "/assets/myanmar_game_assets_hd_all16/locations/02_mandalay_palace.webp", props: ["road","house","shop","warehouse"] },
  Bagan: { icon: "🛕", title: "ANCIENT TRADE PLAIN", detail: "Brick pagodas rising above dusty trade paths", caption: "The historic heartland", asset: "/assets/myanmar_game_assets_hd_all16/locations/03_bagan_temples.webp", props: ["road","house","warehouse","shop"] },
  Pathein: { icon: "☂️", title: "DELTA BAZAAR", detail: "Rice boats and colorful umbrella workshops", caption: "The river delta", asset: "/assets/myanmar_game_assets_hd_all16/locations/07_riverside_trading_post.webp", props: ["road","shop","warehouse","house"] },
  Taunggyi: { icon: "⛰️", title: "HIGHLAND MARKET", detail: "Tea gardens, cool hills and mountain produce", caption: "The Shan highlands", asset: "/assets/myanmar_game_assets_hd_all16/locations/06_hillside_market_town.webp", props: ["road","house","shop","warehouse"] },
  Mawlamyine: { icon: "🌊", title: "COASTAL EXCHANGE", detail: "Fishing boats, seafood stalls and coastal cargo", caption: "The southern coast", asset: "/assets/myanmar_game_assets_hd_all16/locations/05_river_bridge_town.webp", props: ["road","warehouse","house","shop"] },
  Dawei: { icon: "🐚", title: "SOUTHERN COASTAL PORT", detail: "Cashew traders, fishing boats and coastal cargo", caption: "The Tanintharyi coast", asset: "/assets/myanmar_game_assets_hd_all16/locations/04_coastal_lighthouse_port.webp", props: ["road","warehouse","house","shop"] },
  Sittwe: { icon: "⚓", title: "WESTERN HARBOR MARKET", detail: "Coastal warehouses, rice merchants and fishing craft", caption: "The Rakhine gateway", asset: "/assets/myanmar_game_assets_hd_all16/locations/08_pagoda_hill_village.webp", props: ["road","warehouse","shop","house"] },
  Inle: { icon: "🛶", title: "FLOATING GARDEN EXCHANGE", detail: "Lake boats, tomato gardens and highland craft stalls", caption: "The Shan lake district", asset: "/assets/myanmar_game_assets_hd_all16/locations/07_riverside_trading_post.webp", props: ["road","shop","house","warehouse"] },
};
const propLabels: Record<string,string> = { road: "ROAD", house: "HOME", shop: "MARKET", warehouse: "WAREHOUSE" };
const cityTips:Record<string,string>={Yangon:"Textiles and imported goods move through the port. Compare inland prices with the waterfront before filling your warehouse.",Mandalay:"Handicrafts and silk are local strengths. Smaller loads and careful bargaining can protect your margin.",Bagan:"Lacquerware is the region's specialty. Look for craft goods and plan transport before buying fragile stock.",Pathein:"Rice and handmade umbrellas are well-known local goods. Watch cargo space and avoid buying more than your route can carry.",Taunggyi:"Tea and coffee come from the highlands. Check transport costs before moving bulky agricultural cargo.",Mawlamyine:"Seafood and rubber feature in coastal trade. Timing and storage can matter when handling perishable goods.",Dawei:"Cashew and fishery products are key coastal opportunities. Compare freight rates before sending cargo north.",Sittwe:"Rice and marine trade shape the western harbor. Plan carefully for longer coastal routes.",Inle:"Tomatoes and traditional handicrafts are local strengths. Protect delicate goods and watch cargo capacity."};
const npcs = [
{id:"merchant",label:"MERCHANT",portrait:"🧑🏽‍💼",portraitAsset:"/assets/myanmar_game_assets_hd_all16/characters/10_merchant_scholar_man.webp",role:"MARKET ADVICE",text:"Market prices change from city to city. Buy local goods when supply is plentiful and sell where demand is stronger."},
{id:"worker",label:"WORKER",portrait:"👷🏽",portraitAsset:"/assets/myanmar_game_assets_hd_all16/characters/12_elder_villager_man.webp",role:"LOGISTICS ADVICE",text:"Keep your vehicles maintained and plan shipments carefully. Freight expenses can eat into a trading margin."},
{id:"traveler",label:"TRAVELER",portrait:"🧳",portraitAsset:"/assets/myanmar_game_assets_hd_all16/characters/11_adventurer_woman_scarf.webp",role:"LOCAL KNOWLEDGE",text:"I've visited many towns. Explore their local stops to build reputation and unlock community rewards."}
];
export default function CityScene({ city, specialty, region, onExplore, onMarket, onGarage }: CitySceneProps) {
  const [talkingTo,setTalkingTo]=useState<string|null>(null);
  const scene = motifs[city] ?? motifs.Yangon;
  const npc=npcs.find(item=>item.id===talkingTo);
  const advice=npc?.id==="merchant"?cityTips[city]??cityTips.Yangon:npc?.id==="worker"?npc.text:npc?.id==="traveler"?`Explore ${stopsForCity(city).length} local stops: ${stopsForCity(city).slice(0,2).map(stop=>stop.name).join(" and ")}. Discoveries help complete community quests, earn ကျပ် and build reputation.`:undefined;
  return <section className="city-scene" aria-label={city + " city scenery"}>
    <img className="city-scene-art" src={scene.asset} alt={city + " city scene artwork"} loading="lazy" />
    <div className="city-scene-shade" aria-hidden="true" />
    <div className="city-scene-props" aria-label="Replaceable scene props">
      {scene.props.map((prop) => <div className="city-prop" key={prop}><img src={"/assets/props/" + prop + ".svg"} alt="" loading="lazy"/><span>{propLabels[prop]}</span></div>)}
    </div>
    <div className="city-scene-npcs" aria-label="Tap a local character to talk">
      {npcs.map((item) => <button type="button" className="city-scene-npc city-scene-npc-button" key={item.id} onClick={()=>setTalkingTo(item.id)} aria-label={"Talk to "+item.label}><img src={item.portraitAsset} alt={item.label.toLowerCase()} loading="lazy"/><span>{item.label} · TALK</span></button>)}
    </div>
    {npc&&<div className="city-npc-dialogue" role="dialog" aria-label={"Dialogue with "+npc.label}><button className="city-npc-close" onClick={()=>setTalkingTo(null)} aria-label="Close dialogue">×</button><strong><img className="city-dialogue-portrait" src={npc.portraitAsset} alt="" /> {npc.label}</strong><p>{advice}</p><small>{city} · {npc.role}</small><div className="npc-dialogue-actions">{npc.id==="merchant"&&<button type="button" onClick={()=>{setTalkingTo(null);onMarket();}}>OPEN MARKET</button>}{npc.id==="worker"&&<button type="button" onClick={()=>{setTalkingTo(null);onGarage();}}>OPEN GARAGE</button>}{npc.id==="traveler"&&<button type="button" onClick={()=>{setTalkingTo(null);onExplore();}}>EXPLORE & QUESTS</button>}{npc.id==="merchant"&&<button type="button" onClick={()=>{setTalkingTo(null);onExplore();}}>LOCAL STOPS</button>}</div></div>}
    <div className="scene-feature"><span>{scene.icon}</span><strong>{scene.title}</strong><small>{scene.detail}</small></div>
    <div className="scene-caption"><strong>{city}</strong><small>{region} · {scene.caption}</small></div>
    <div className="scene-trade-label">{specialty}</div>
  </section>;
}

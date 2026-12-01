export type CityQuest = { id:string; city:string; npc:string; portrait:string; title:string; description:string; objective:number; reward:number; reputation:number; hint:string };
export const CITY_QUESTS:CityQuest[]=[
{id:"yangon-market",city:"Yangon",npc:"Ko Nyi",portrait:"🧑🏻‍🌾",title:"Market Basket",description:"Help a small stall prepare for a busy trading day.",objective:2,reward:650,reputation:2,hint:"Visit any two local places in Yangon."},
{id:"mandalay-craft",city:"Mandalay",npc:"Daw Hnin",portrait:"👩🏻‍🎨",title:"Craftsman's Errand",description:"Show respect for the workshop community by exploring nearby craft stops.",objective:2,reward:750,reputation:2,hint:"Discover two local places in Mandalay."},
{id:"bagan-lacquer",city:"Bagan",npc:"Ko Min Thu",portrait:"🧑🏻‍🏺",title:"Lacquer Legacy",description:"Visit the local workshops and learn how lacquerware reaches distant markets.",objective:2,reward:700,reputation:2,hint:"Explore two stops in Bagan."},
{id:"pathein-delta",city:"Pathein",npc:"Ma Su",portrait:"👩🏻‍🌾",title:"Delta Connections",description:"Build a connection with the delta's small producers.",objective:2,reward:700,reputation:2,hint:"Discover two local places in Pathein."},
{id:"taunggyi-tea",city:"Taunggyi",npc:"U Sai",portrait:"🧔🏻",title:"Highland Harvest",description:"Visit the tea and coffee community to learn about their trade.",objective:2,reward:800,reputation:2,hint:"Explore two stops in Taunggyi."},
{id:"mawlamyine-coast",city:"Mawlamyine",npc:"Ma Kyi",portrait:"👩🏻‍🦱",title:"Coastal Supply",description:"Help coastal merchants connect their local trade network.",objective:2,reward:750,reputation:2,hint:"Discover two local places in Mawlamyine."},
{id:"dawei-cashew",city:"Dawei",npc:"Ko Htet",portrait:"🧑🏽‍🌾",title:"Southern Cashew Run",description:"Connect cashew growers with the town produce traders.",objective:2,reward:850,reputation:2,hint:"Discover two local places in Dawei."},
{id:"sittwe-rice",city:"Sittwe",npc:"Ma Thida",portrait:"👩🏽‍🌾",title:"Bay of Bengal Buyers",description:"Help rice and seafood merchants prepare a coastal supply deal.",objective:2,reward:850,reputation:2,hint:"Discover two local places in Sittwe."},
{id:"inle-floating",city:"Inle",npc:"U Paw",portrait:"🧑🏻‍🌾",title:"Floating Garden Trade",description:"Meet lake growers and craft sellers to build a highland supply network.",objective:2,reward:900,reputation:2,hint:"Discover two local places in Inle."}
];
export type CityQuestState={claimed:string[]; reputation:Record<string,number>};
export const INITIAL_CITY_QUEST_STATE:CityQuestState={claimed:[],reputation:{}};
export function cityQuestsFor(city:string){return CITY_QUESTS.filter(q=>q.city===city)}
export function cityQuestProgress(quest:CityQuest,explored:string[]){const cityPrefix=quest.city.toLowerCase()+"-";return Math.min(quest.objective,new Set(explored.filter(id=>id.startsWith(cityPrefix))).size)}
export function cityQuestReady(quest:CityQuest,explored:string[],state:CityQuestState){return !state.claimed.includes(quest.id)&&cityQuestProgress(quest,explored)>=quest.objective}
export function claimCityQuest(quest:CityQuest,state:CityQuestState,explored:string[]):CityQuestState{if(!cityQuestReady(quest,explored,state))return state;return {claimed:[...state.claimed,quest.id],reputation:{...state.reputation,[quest.city]:Math.max(0,state.reputation[quest.city]??0)+quest.reputation}}}
export function cityReputationLevel(score:number){const safeScore=Number.isFinite(score)?Math.max(0,score):0;if(safeScore>=8)return "Community Champion";if(safeScore>=4)return "Trusted Visitor";if(safeScore>=1)return "Friendly";return "Newcomer"}
export function cityReputationBuyDiscount(score:number){const safeScore=Number.isFinite(score)?Math.max(0,Math.floor(score)):0;return Math.min(0.1,safeScore*0.02)}
export function reputationAdjustedPurchasePrice(price:number,score:number){if(!Number.isFinite(price)||price<=0)return 0;return Math.max(1,Math.round(price*(1-cityReputationBuyDiscount(score))))}

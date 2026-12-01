import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const read = (path: string) => readFileSync(resolve(root, path), "utf8");

describe("illustrated game assets", () => {
  it("ships a dedicated environment illustration for all eight trading cities", () => {
    const cities = ["yangon", "mawlamyine", "dawei", "sittwe", "mandalay", "taunggyi", "inle", "bagan"];
    for (const city of cities) {
      const path = `assets/cities/${city}.svg`;
      expect(existsSync(resolve(root, path)), path).toBe(true);
      expect(read(path)).toContain("<svg");
    }
  });

  it("ships all six illustrated market goods used by the trading screen", () => {
    const goods = ["rice", "textile", "tea", "timber", "salt", "beans"];
    for (const good of goods) {
      const path = `assets/goods/${good}.svg`;
      expect(existsSync(resolve(root, path)), path).toBe(true);
      expect(read(path)).toContain("<svg");
    }
    expect(read("index.html")).toContain("assets/goods/");
  });

  it("ships the NPC portrait and dedicated bank and depot backgrounds", () => {
    for (const path of [
      "assets/portraits/may-thazin.svg",
      "assets/portraits/banker-u-ba.svg",
      "assets/portraits/adventurer-thiri.svg",
      "assets/portraits/elder-merchant.svg",
      "assets/scenes/bank-interior.svg",
      "assets/scenes/transport-depot.svg",
    ]) {
      expect(existsSync(resolve(root, path)), path).toBe(true);
      expect(read(path)).toContain("<svg");
    }
    const html = read("index.html");
    expect(html).toContain("assets/portraits/may-thazin.svg");
    expect(html).toContain("assets/scenes/bank-interior.svg");
    expect(html).toContain("assets/scenes/transport-depot.svg");
  });

  it("renders travel movement with direction-aware vehicle motion", () => {
    const html = read("index.html");
    expect(html).toContain("function animateRoute(now)");
    expect(html).toContain("function drawVehicle(x,y,v)");
    expect(html).toContain("Math.atan2((b.y-a.y)*H,(b.x-a.x)*W)");
    expect(html).toContain("requestAnimationFrame(animateRoute)");
  });
});

describe("dedicated business scenes and NPC interactions", () => {
  it("ships separate market, bank and transport depot interiors", () => {
    for (const path of [
      "assets/scenes/market-hall.svg",
      "assets/scenes/bank-hall.svg",
      "assets/scenes/depot-yard.svg",
    ]) {
      expect(existsSync(resolve(root, path)), path).toBe(true);
      expect(read(path)).toContain("<svg");
    }
    const html = read("index.html");
    expect(html).toContain("scene-market");
    expect(html).toContain("scene-bank");
    expect(html).toContain("scene-depot");
  });

  it("provides banker and travel-adviser portrait dialogue actions", () => {
    const html = read("index.html");
    expect(html).toContain("function npcAdvice(type)");
    expect(html).toContain("assets/portraits/banker-u-ba.svg");
    expect(html).toContain("assets/portraits/adventurer-thiri.svg");
  });

  it("makes bank and vehicle depot buildings directly tappable in city scenes", () => {
    const html = read("index.html");
    expect(html).toContain("label:'ဘဏ်'");
    expect(html).toContain("label:'ယာဉ်စခန်း'");
    expect(html).toContain("else if(hit.label==='ဘဏ်')bank()");
    expect(html).toContain("else if(hit.label==='ယာဉ်စခန်း')dealer()");
  });
});

describe("eight-city world map and mobile navigation", () => {
  it("uses exactly the eight available city illustrations", () => {
    const app = read("src/App.tsx");
    const map = read("src/game/PhaserWorldMap.tsx");
    for (const city of ["Yangon", "Mandalay", "Bagan", "Taunggyi", "Mawlamyine", "Dawei", "Sittwe", "Inle"]) {
      expect(app).toContain('name: "' + city + '"');
      expect(map).toContain('name: "' + city + '"');
      expect(existsSync(resolve(root, "assets/cities/" + city.toLowerCase() + ".svg"))).toBe(true);
    }
    expect(map).not.toContain('name: "Pathein"');
  });

  it("supports one-finger map panning and two-finger pinch zoom", () => {
    const map = read("src/game/PhaserWorldMap.tsx");
    expect(map).toContain('this.input.on("pointermove"');
    expect(map).toContain('this.input.pointer1.isDown && this.input.pointer2.isDown');
    expect(map).toContain("camera.setZoom");
    expect(map).toContain("camera.scrollX");
    expect(map).toContain("camera.scrollY");
  });

  it("uses a dedicated HD location illustration for each selectable city", () => {
    const scene = read("src/game/CityScene.tsx");
    for (const asset of ["01_yangon_port_shwedagon.webp","02_mandalay_palace.webp","03_bagan_temples.webp","04_coastal_lighthouse_port.webp","05_river_bridge_town.webp","06_hillside_market_town.webp","07_riverside_trading_post.webp","08_pagoda_hill_village.webp"]) {
      expect(scene).toContain(asset);
    }
    expect(scene).toContain("<img src={item.portraitAsset}");
    expect(scene).not.toContain("/assets/characters/npc-");
  });
});

  it("keeps exactly eight selectable cities in the React game profile", () => {
    const app = read("src/App.tsx");
    const start = app.indexOf("const cities = [");
    const end = app.indexOf("\n];", start);
    const catalog = app.slice(start, end);
    expect((catalog.match(/name: "/g) ?? []).length).toBe(8);
    expect(catalog).not.toContain('name: "Pathein"');
  });

  it("ships a separate native Android application without WebView", () => {
    const manifest = read("android/app/src/main/AndroidManifest.xml");
    const gradle = read("android/app/build.gradle");
    const activity = read("android/app/src/main/java/com/goldenroutes/nativegame/MainActivity.kt");
    expect(manifest).toContain('screenOrientation="landscape"');
    expect(gradle).toContain("com.android.application");
    expect(activity).toContain("setContent");
    expect(activity).not.toContain("WebView");
    expect(activity).toContain("detectTransformGestures");
    expect(activity).toContain("View.SYSTEM_UI_FLAG_FULLSCREEN");
    expect(activity).toContain("View.SYSTEM_UI_FLAG_HIDE_NAVIGATION");
  });

describe("Myanmar game asset pack integration", () => {
  it("copies the complete HD artwork pack into web and native runtime assets", () => {
    const files = [
      "characters/09_woman_pink_traditional.webp",
      "characters/10_merchant_scholar_man.webp",
      "characters/11_adventurer_woman_scarf.webp",
      "characters/12_elder_villager_man.webp",
      "locations/01_yangon_port_shwedagon.webp",
      "locations/02_mandalay_palace.webp",
      "locations/03_bagan_temples.webp",
      "locations/04_coastal_lighthouse_port.webp",
      "locations/05_river_bridge_town.webp",
      "locations/06_hillside_market_town.webp",
      "locations/07_riverside_trading_post.webp",
      "locations/08_pagoda_hill_village.webp",
      "scenes/13_bank_office_counter.webp",
      "scenes/14_traditional_market_stall.webp",
      "scenes/15_river_cargo_dock.webp",
      "scenes/16_oxcart_truck_warehouse.webp",
    ];
    for (const file of files) {
      expect(existsSync(resolve(root, "public/assets/myanmar_game_assets_hd_all16/" + file)), file).toBe(true);
      expect(existsSync(resolve(root, "android/app/src/main/assets/myanmar_game_assets_hd_all16/" + file)), file).toBe(true);
    }
    const scene = read("src/game/CityScene.tsx");
    expect(scene).toContain("01_yangon_port_shwedagon.webp");
    expect(scene).toContain("10_merchant_scholar_man.webp");
    const native = read("android/app/src/main/java/com/goldenroutes/nativegame/MainActivity.kt");
    expect(native).toContain("14_traditional_market_stall.webp");
    expect(native).toContain("13_bank_office_counter.webp");
    expect(native).toContain("08_pagoda_hill_village.webp");
    expect(native).toContain("07_riverside_trading_post.webp");
    expect(native).toContain("ContentScale.Fit");
    expect(native).toContain("scale:ContentScale=ContentScale.Fit");
    expect(native).toContain('speaker+" portrait",ContentScale.Crop');
    expect(read("src/style.css")).toContain("object-fit:contain");
    expect(read("src/style.css")).toContain("aspect-ratio:16/9");
    expect(native).not.toContain("contentScale=ContentScale.Crop");
    expect(native).toContain("AssetArt(cityArtwork(city.name),Modifier.fillMaxWidth().weight(1f)");
    expect(native).toContain('title.contains("ဈေး")');
    const cityScene = native.slice(native.indexOf("@Composable private fun NativeCityScene"), native.indexOf("@Composable private fun Business"));
    expect(cityScene.match(/AssetArt\(cityArtwork\(city.name\)/g)?.length).toBe(1);
    expect(native).toContain("CircleShape");
  });
});

describe("native map journey route", () => {
 it("uses a curved route and shows destination arrival choices", () => {
  const native = read("android/app/src/main/java/com/goldenroutes/nativegame/MainActivity.kt");
  expect(native).toContain("travelRoutePath(w,h,current,selected)");
  expect(native).toContain("quadraticTo(control.x,control.y,width*to.x,height*to.y)");
  expect(native).toContain('screen="arrival"');
  expect(native).toContain('Text("မြို့ထဲဝင်မည်")');
  expect(native).toContain('Text("ခရီးဆက်မည်")');
  expect(native).toContain("travelPosition(current.x,current.y,selected.x,selected.y,progress)");
 });
});

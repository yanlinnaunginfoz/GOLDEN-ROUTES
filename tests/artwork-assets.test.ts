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

  it("uses the actual eight city SVG asset paths in city scenes", () => {
    const scene = read("src/game/CityScene.tsx");
    for (const city of ["yangon", "mandalay", "bagan", "taunggyi", "mawlamyine", "dawei", "sittwe", "inle"]) {
      expect(scene).toContain('/assets/cities/' + city + '.svg');
    }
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
  });

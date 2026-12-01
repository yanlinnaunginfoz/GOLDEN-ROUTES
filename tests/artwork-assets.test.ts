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

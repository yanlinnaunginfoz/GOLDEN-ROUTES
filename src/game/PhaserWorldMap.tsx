import { useEffect, useRef } from "react";
import Phaser from "phaser";

type TransportMode = "road" | "rail" | "boat" | string;
type TravelState = { from: string; to: string; mode: TransportMode; progress: number } | null;
type Props = {
  selectedCity: string | null;
  currentCity: string;
  travel: TravelState;
  onSelectCity: (city: string) => void;
};

const CITY_POINTS = [
  { name: "Yangon", x: 0.37, y: 0.78, goods: "Port • Textiles" },
  { name: "Mandalay", x: 0.55, y: 0.35, goods: "Silk • Handicrafts" },
  { name: "Bagan", x: 0.39, y: 0.48, goods: "Lacquerware • Crafts" },
  { name: "Taunggyi", x: 0.73, y: 0.47, goods: "Tea • Coffee" },
  { name: "Mawlamyine", x: 0.63, y: 0.88, goods: "Seafood • Rubber" },
  { name: "Dawei", x: 0.55, y: 0.94, goods: "Cashew • Fishery" },
  { name: "Sittwe", x: 0.15, y: 0.51, goods: "Rice • Marine trade" },
  { name: "Inle", x: 0.77, y: 0.55, goods: "Tomato • Handicrafts" },
];

class MyanmarMapScene extends Phaser.Scene {
  private selectedCity: string | null = null;
  private currentCity = "Yangon";
  private travel: TravelState = null;
  private selectCity: (city: string) => void = () => {};
  private markers: Phaser.GameObjects.Arc[] = [];
  private routeGraphics?: Phaser.GameObjects.Graphics;
  private vehicle?: Phaser.GameObjects.Text;
  private cityInfo?: Phaser.GameObjects.Text;
  private lastDrag = { x: 0, y: 0 };
  private pinchDistance = 0;

  constructor(initialCity: string | null, currentCity: string, travel: TravelState, onSelect: (city: string) => void) {
    super("MyanmarMap");
    this.selectedCity = initialCity;
    this.currentCity = currentCity;
    this.travel = travel;
    this.selectCity = onSelect;
  }

  create() {
    const { width, height } = this.scale;
    const g = this.add.graphics();
    g.fillStyle(0x183b3b, 1);
    g.fillPoints([
      new Phaser.Geom.Point(width * 0.16, height * 0.13), new Phaser.Geom.Point(width * 0.43, height * 0.08),
      new Phaser.Geom.Point(width * 0.66, height * 0.18), new Phaser.Geom.Point(width * 0.82, height * 0.37),
      new Phaser.Geom.Point(width * 0.77, height * 0.58), new Phaser.Geom.Point(width * 0.68, height * 0.72),
      new Phaser.Geom.Point(width * 0.65, height * 0.96), new Phaser.Geom.Point(width * 0.52, height * 0.91),
      new Phaser.Geom.Point(width * 0.47, height * 0.73), new Phaser.Geom.Point(width * 0.31, height * 0.83),
      new Phaser.Geom.Point(width * 0.17, height * 0.69), new Phaser.Geom.Point(width * 0.11, height * 0.42),
    ], true);
    g.lineStyle(2, 0x5b9b8c, 0.45);
    g.beginPath(); g.moveTo(width * 0.48, height * 0.18); g.lineTo(width * 0.45, height * 0.38);
    g.lineTo(width * 0.40, height * 0.56); g.lineTo(width * 0.37, height * 0.78); g.strokePath();
    g.lineStyle(1, 0xd7b66a, 0.12);
    for (let i = 0; i < 7; i++) g.strokeLineShape(new Phaser.Geom.Line(width * (0.13 + i * 0.11), height * 0.16, width * (0.13 + i * 0.11), height * 0.88));
    for (let i = 0; i < 5; i++) g.strokeLineShape(new Phaser.Geom.Line(width * 0.14, height * (0.22 + i * 0.14), width * 0.83, height * (0.22 + i * 0.14)));
    this.add.text(20, 18, "MYANMAR  /  TRADE NETWORK", { fontFamily: "Manrope, sans-serif", fontSize: "10px", color: "#d7b66a", fontStyle: "bold", letterSpacing: 2 });
    const terrain = this.add.graphics();
    terrain.lineStyle(2, 0x9bb99a, 0.14);
    for (let i = 0; i < 8; i++) {
      const x = width * (0.22 + i * 0.065);
      terrain.beginPath(); terrain.moveTo(x, height * 0.22); terrain.lineTo(x - width * 0.025, height * 0.34);
      terrain.lineTo(x + width * 0.015, height * 0.45); terrain.lineTo(x - width * 0.02, height * 0.56); terrain.strokePath();
    }
    this.routeGraphics = this.add.graphics();
    this.markers = [];
    CITY_POINTS.forEach(city => {
      const x = width * city.x, y = height * city.y;
      const halo = this.add.circle(x, y, 19, 0xe3bf68, 0.12);
      const marker = this.add.circle(x, y, 13, 0xe3bf68, 1).setStrokeStyle(3, 0x102a2b, 1).setInteractive({ useHandCursor: true });
      marker.setData("halo", halo);
      marker.on("pointerover", () => { marker.setScale(1.5); halo.setAlpha(0.35); this.showCityInfo(city.name, city.goods, x, y); });
      marker.on("pointerout", () => { this.cityInfo?.setVisible(false); this.drawRoute(); });
      marker.on("pointerdown", (pointer: Phaser.Input.Pointer) => { this.lastDrag = { x: pointer.x, y: pointer.y }; });
      marker.on("pointerup", (pointer: Phaser.Input.Pointer) => { if (Phaser.Math.Distance.Between(this.lastDrag.x, this.lastDrag.y, pointer.x, pointer.y) < 14) this.selectCity(city.name); });
      this.markers.push(marker);
      this.add.text(x + 18, y - 13, city.name, { fontFamily: "Manrope, sans-serif", fontSize: "13px", color: "#fff1cf", fontStyle: "bold", stroke: "#102321", strokeThickness: 4 });
    });
    this.vehicle = this.add.text(0, 0, "🚚", { fontSize: "25px" }).setOrigin(0.5).setDepth(20).setVisible(false);
    this.cityInfo = this.add.text(0, 0, "", { fontFamily: "Manrope, sans-serif", fontSize: "11px", color: "#f4dfad", backgroundColor: "#07151c", padding: { x: 9, y: 7 }, stroke: "#d7b66a", strokeThickness: 1 }).setDepth(30).setVisible(false);
    const camera = this.cameras.main;
    camera.setBounds(-width * 0.45, -height * 0.45, width * 1.9, height * 1.9);
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => { this.lastDrag = { x: pointer.x, y: pointer.y }; if (this.input.pointer1.isDown && this.input.pointer2.isDown) this.pinchDistance = Phaser.Math.Distance.Between(this.input.pointer1.x, this.input.pointer1.y, this.input.pointer2.x, this.input.pointer2.y); });
    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (this.input.pointer1.isDown && this.input.pointer2.isDown) {
        const distance = Phaser.Math.Distance.Between(this.input.pointer1.x, this.input.pointer1.y, this.input.pointer2.x, this.input.pointer2.y);
        if (this.pinchDistance > 0 && distance > 0) camera.setZoom(Phaser.Math.Clamp(camera.zoom * distance / this.pinchDistance, 0.8, 2.4));
        this.pinchDistance = distance;
      } else if (pointer.isDown && pointer.getDistance() > 8) {
        camera.scrollX -= (pointer.x - this.lastDrag.x) / camera.zoom;
        camera.scrollY -= (pointer.y - this.lastDrag.y) / camera.zoom;
        this.lastDrag = { x: pointer.x, y: pointer.y };
      }
    });
    this.input.on("pointerup", () => { this.pinchDistance = 0; });
    this.drawRoute();
    this.scale.on("resize", () => this.scene.restart());
  }

  private showCityInfo(name: string, goods: string, x: number, y: number) {
    this.cityInfo?.setText(name + "\n" + goods).setPosition(Math.min(x + 22, this.scale.width - 150), Math.max(y - 48, 38)).setVisible(true);
  }

  setMapState(city: string | null, currentCity: string, travel: TravelState, callback: (city: string) => void) {
    this.selectedCity = city; this.currentCity = currentCity; this.travel = travel; this.selectCity = callback;
    if (this.scene.isActive()) this.drawRoute();
  }

  private drawRoute() {
    if (!this.routeGraphics) return;
    const width = this.scale.width, height = this.scale.height;
    this.routeGraphics.clear();
    this.markers.forEach((marker, index) => {
      const active = CITY_POINTS[index].name === this.selectedCity;
      const current = CITY_POINTS[index].name === this.currentCity;
      marker.setFillStyle(current ? 0x79d6a1 : active ? 0xffe49a : 0xd7b66a);
      marker.setScale(active || current ? 1.45 : 1);
      (marker.getData("halo") as Phaser.GameObjects.Arc | undefined)?.setAlpha(active || current ? 0.35 : 0.12);
    });
    const route = this.travel;
    const origin = CITY_POINTS.find(city => city.name === (route?.from ?? this.currentCity));
    const destination = CITY_POINTS.find(city => city.name === (route?.to ?? this.selectedCity));
    if (!origin || !destination || origin.name === destination.name || !route) {
      this.vehicle?.setVisible(false);
      return;
    }
    const sx = width * origin.x, sy = height * origin.y, ex = width * destination.x, ey = height * destination.y;
    const cx = (sx + ex) / 2 + (ey - sy) * 0.18, cy = (sy + ey) / 2 - (ex - sx) * 0.18;
    const drawCurve = (lineWidth: number, color: number, alpha: number) => {
      this.routeGraphics!.lineStyle(lineWidth, color, alpha);
      this.routeGraphics!.beginPath();
      this.routeGraphics!.moveTo(sx, sy);
      for (let step = 1; step <= 32; step++) {
        const t = step / 32, inv = 1 - t;
        this.routeGraphics!.lineTo(inv * inv * sx + 2 * inv * t * cx + t * t * ex, inv * inv * sy + 2 * inv * t * cy + t * t * ey);
      }
      this.routeGraphics!.strokePath();
    };
    drawCurve(7, 0x2c2112, 0.6);
    drawCurve(3, 0xf0cb72, 1);
    const t = Phaser.Math.Clamp(route.progress, 0, 1), inv = 1 - t;
    const x = inv * inv * sx + 2 * inv * t * cx + t * t * ex;
    const y = inv * inv * sy + 2 * inv * t * cy + t * t * ey;
    const icon = route.mode === "boat" ? "🚢" : route.mode === "train" ? "🚆" : "🚚";
    this.vehicle?.setText(icon).setPosition(x, y).setVisible(true);
  }
}

export default function PhaserWorldMap({ selectedCity, currentCity, travel, onSelectCity }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<MyanmarMapScene | null>(null);
  const callbackRef = useRef(onSelectCity);
  const stateRef = useRef({ selectedCity, currentCity, travel });
  useEffect(() => { callbackRef.current = onSelectCity; }, [onSelectCity]);
  useEffect(() => { stateRef.current = { selectedCity, currentCity, travel }; sceneRef.current?.setMapState(selectedCity, currentCity, travel, city => callbackRef.current(city)); }, [selectedCity, currentCity, travel]);
  useEffect(() => {
    if (!hostRef.current) return;
    const scene = new MyanmarMapScene(stateRef.current.selectedCity, stateRef.current.currentCity, stateRef.current.travel, city => callbackRef.current(city));
    sceneRef.current = scene;
    const game = new Phaser.Game({ type: Phaser.AUTO, parent: hostRef.current, width: 900, height: 540, backgroundColor: "#10272b", scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, render: { antialias: true }, scene });
    gameRef.current = game;
    return () => { game.destroy(true); gameRef.current = null; sceneRef.current = null; };
  }, []);
  return <div className="phaser-map" ref={hostRef} aria-label="Interactive Myanmar trading map with live journey route" />;
}

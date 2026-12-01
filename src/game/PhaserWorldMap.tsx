import { useEffect, useRef } from "react";
import Phaser from "phaser";

type Props = {
  selectedCity: string | null;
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
  private selectCity: (city: string) => void = () => {};
  private markers: Phaser.GameObjects.Arc[] = [];
  private labels: Phaser.GameObjects.Text[] = [];
  private routeGraphics?: Phaser.GameObjects.Graphics;
  private boat?: Phaser.GameObjects.Text;
  private cityInfo?: Phaser.GameObjects.Text;
  private lastDrag = { x: 0, y: 0 };\n  private pointerStart = { x: 0, y: 0 };
  private pinchDistance = 0;

  constructor(initialCity: string | null, onSelect: (city: string) => void) {
    super("MyanmarMap");
    this.selectedCity = initialCity;
    this.selectCity = onSelect;
  }

  create() {
    const { width, height } = this.scale;
    const g = this.add.graphics();

    // Stylized map backdrop: landmass, coastline, rivers and trade corridors.
    g.fillStyle(0x183b3b, 1);
    g.fillPoints([
      new Phaser.Geom.Point(width * 0.16, height * 0.13),
      new Phaser.Geom.Point(width * 0.43, height * 0.08),
      new Phaser.Geom.Point(width * 0.66, height * 0.18),
      new Phaser.Geom.Point(width * 0.82, height * 0.37),
      new Phaser.Geom.Point(width * 0.77, height * 0.58),
      new Phaser.Geom.Point(width * 0.68, height * 0.72),
      new Phaser.Geom.Point(width * 0.65, height * 0.96),
      new Phaser.Geom.Point(width * 0.52, height * 0.91),
      new Phaser.Geom.Point(width * 0.47, height * 0.73),
      new Phaser.Geom.Point(width * 0.31, height * 0.83),
      new Phaser.Geom.Point(width * 0.17, height * 0.69),
      new Phaser.Geom.Point(width * 0.11, height * 0.42),
    ], true);

    g.lineStyle(2, 0x5b9b8c, 0.45);
    g.beginPath();
    g.moveTo(width * 0.48, height * 0.18);
    g.lineTo(width * 0.45, height * 0.38);
    g.lineTo(width * 0.40, height * 0.56);
    g.lineTo(width * 0.37, height * 0.78);
    g.strokePath();

    g.lineStyle(1, 0xd7b66a, 0.12);
    for (let i = 0; i < 7; i++) {
      g.strokeLineShape(new Phaser.Geom.Line(width * (0.13 + i * 0.11), height * 0.16, width * (0.13 + i * 0.11), height * 0.88));
    }
    for (let i = 0; i < 5; i++) {
      g.strokeLineShape(new Phaser.Geom.Line(width * 0.14, height * (0.22 + i * 0.14), width * 0.83, height * (0.22 + i * 0.14)));
    }

    this.add.text(20, 18, "MYANMAR  /  TRADE NETWORK", {
      fontFamily: "Manrope, sans-serif", fontSize: "10px", color: "#d7b66a",
      fontStyle: "bold", letterSpacing: 2,
    });

    // Subtle terrain accents add depth to the regional map.
    const terrain = this.add.graphics();
    terrain.lineStyle(2, 0x9bb99a, 0.14);
    for (let i = 0; i < 8; i++) {
      const x = width * (0.22 + i * 0.065);
      terrain.beginPath();
      terrain.moveTo(x, height * 0.22);
      terrain.lineTo(x - width * 0.025, height * 0.34);
      terrain.lineTo(x + width * 0.015, height * 0.45);
      terrain.lineTo(x - width * 0.02, height * 0.56);
      terrain.strokePath();
    }
    this.add.text(width * 0.18, height * 0.30, "WESTERN\
HILLS", {
      fontFamily: "Manrope, sans-serif", fontSize: "9px", color: "#b7c8a0",
      align: "center", letterSpacing: 2,
    }).setAlpha(0.45);
    this.add.text(width * 0.65, height * 0.25, "SHAN\
PLATEAU", {
      fontFamily: "Manrope, sans-serif", fontSize: "9px", color: "#b7c8a0",
      align: "center", letterSpacing: 2,
    }).setAlpha(0.45);

    this.routeGraphics = this.add.graphics();
    this.markers = [];
    this.labels = [];

    CITY_POINTS.forEach((city) => {
      const x = width * city.x;
      const y = height * city.y;

      const halo = this.add.circle(x, y, 19, 0xe3bf68, 0.12);
      const marker = this.add.circle(x, y, 13, 0xe3bf68, 1)
        .setStrokeStyle(3, 0x102a2b, 1)
        .setInteractive({ useHandCursor: true });
      marker.setData("halo", halo);
      marker.on("pointerover", () => { marker.setScale(1.5); halo.setAlpha(0.35); this.showCityInfo(city.name, city.goods, x, y); });
      marker.on("pointerout", () => { marker.setScale(this.selectedCity === city.name ? 1.5 : 1); halo.setAlpha(this.selectedCity === city.name ? 0.35 : 0.12); this.cityInfo?.setVisible(false); });
      marker.on("pointerdown", (pointer: Phaser.Input.Pointer) => { this.lastDrag = { x: pointer.x, y: pointer.y }; });
      marker.on("pointerup", (pointer: Phaser.Input.Pointer) => { if (Phaser.Math.Distance.Between(this.lastDrag.x, this.lastDrag.y, pointer.x, pointer.y) < 14) this.selectCity(city.name); });

      const label = this.add.text(x + 18, y - 13, city.name, {
        fontFamily: "Manrope, sans-serif", fontSize: "13px",
        color: "#fff1cf", fontStyle: "bold",
        stroke: "#102321", strokeThickness: 4,
      });
      this.markers.push(marker);
      this.labels.push(label);
    });

    this.boat = this.add.text(width * 0.37, height * 0.78, "⛵", { fontSize: "22px" })
      .setOrigin(0.5).setVisible(false);

    this.cityInfo = this.add.text(0, 0, "", {
      fontFamily: "Manrope, sans-serif", fontSize: "11px", color: "#f4dfad",
      backgroundColor: "#07151c", padding: { x: 9, y: 7 }, stroke: "#d7b66a", strokeThickness: 1,
    }).setDepth(10).setVisible(false);

    const camera = this.cameras.main;
    camera.setBounds(-width * 0.45, -height * 0.45, width * 1.9, height * 1.9);
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => { this.lastDrag = { x: pointer.x, y: pointer.y }; this.pointerStart = { x: pointer.x, y: pointer.y }; if (this.input.pointer1.isDown && this.input.pointer2.isDown) this.pinchDistance = Phaser.Math.Distance.Between(this.input.pointer1.x, this.input.pointer1.y, this.input.pointer2.x, this.input.pointer2.y); });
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
    this.cityInfo?.setText(name + "\
" + goods).setPosition(Math.min(x + 22, this.scale.width - 150), Math.max(y - 48, 38)).setVisible(true);
  }

  setSelection(city: string | null, callback: (city: string) => void) {
    this.selectedCity = city;
    this.selectCity = callback;
    if (this.scene.isActive()) this.drawRoute();
  }

  private drawRoute() {
    if (!this.routeGraphics) return;
    const width = this.scale.width;
    const height = this.scale.height;
    this.routeGraphics.clear();
    this.markers.forEach((marker, index) => {
      const active = CITY_POINTS[index].name === this.selectedCity;
      marker.setFillStyle(active ? 0xffe49a : 0xd7b66a);
      marker.setScale(active ? 1.5 : 1);
      const halo = marker.getData("halo") as Phaser.GameObjects.Arc | undefined;
      halo?.setAlpha(active ? 0.35 : 0.12);
    });
    if (!this.selectedCity) {
      this.boat?.setVisible(false);
      return;
    }
    const destination = CITY_POINTS.find((city) => city.name === this.selectedCity);
    const origin = CITY_POINTS[0];
    if (!destination || !this.boat) return;

    this.routeGraphics.lineStyle(4, 0xf0cb72, 0.9);
    this.routeGraphics.lineBetween(width * origin.x, height * origin.y, width * destination.x, height * destination.y);
    this.routeGraphics.lineStyle(1, 0xffffff, 0.55);
    this.routeGraphics.lineBetween(width * origin.x, height * origin.y, width * destination.x, height * destination.y);

    this.boat.setPosition(width * origin.x, height * origin.y).setVisible(true);
    this.tweens.killTweensOf(this.boat);
    this.tweens.add({
      targets: this.boat,
      x: width * destination.x,
      y: height * destination.y,
      duration: 1500,
      ease: "Sine.easeInOut",
    });
  }
}

export default function PhaserWorldMap({ selectedCity, onSelectCity }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<MyanmarMapScene | null>(null);
  const callbackRef = useRef(onSelectCity);

  useEffect(() => { callbackRef.current = onSelectCity; }, [onSelectCity]);

  useEffect(() => {
    if (!hostRef.current) return;
    const scene = new MyanmarMapScene(selectedCity, (city) => callbackRef.current(city));
    sceneRef.current = scene;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,
      width: 900,
      height: 540,
      backgroundColor: "#10272b",
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      render: { antialias: true },
      scene,
    });
    gameRef.current = game;
        return () => {
      game.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setSelection(selectedCity, (city) => callbackRef.current(city));
  }, [selectedCity]);

  return <div className="phaser-map" ref={hostRef} aria-label="Interactive map of Myanmar trading cities" />;
}

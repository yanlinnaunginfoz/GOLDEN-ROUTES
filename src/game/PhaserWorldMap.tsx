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
  { name: "Pathein", x: 0.22, y: 0.70, goods: "Rice • Umbrellas" },
  { name: "Taunggyi", x: 0.73, y: 0.47, goods: "Tea • Coffee" },
  { name: "Mawlamyine", x: 0.63, y: 0.88, goods: "Seafood • Rubber" },
];

class MyanmarMapScene extends Phaser.Scene {
  private selectedCity: string | null = null;
  private selectCity: (city: string) => void = () => {};
  private markers: Phaser.GameObjects.Arc[] = [];
  private labels: Phaser.GameObjects.Text[] = [];
  private routeGraphics?: Phaser.GameObjects.Graphics;
  private boat?: Phaser.GameObjects.Text;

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

    this.routeGraphics = this.add.graphics();
    this.markers = [];
    this.labels = [];

    CITY_POINTS.forEach((city) => {
      const x = width * city.x;
      const y = height * city.y;

      const marker = this.add.circle(x, y, 10, 0xe3bf68, 1)
        .setStrokeStyle(3, 0x102a2b, 1)
        .setInteractive({ useHandCursor: true });
      marker.on("pointerover", () => marker.setScale(1.35));
      marker.on("pointerout", () => marker.setScale(this.selectedCity === city.name ? 1.35 : 1));
      marker.on("pointerdown", () => this.selectCity(city.name));

      const label = this.add.text(x + 14, y - 10, city.name, {
        fontFamily: "Manrope, sans-serif", fontSize: "12px",
        color: "#fff1cf", fontStyle: "bold",
        stroke: "#102321", strokeThickness: 4,
      });
      this.markers.push(marker);
      this.labels.push(label);
    });

    this.boat = this.add.text(width * 0.37, height * 0.78, "⛵", { fontSize: "22px" })
      .setOrigin(0.5).setVisible(false);

    this.drawRoute();
    this.scale.on("resize", () => this.scene.restart());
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
      marker.setScale(active ? 1.35 : 1);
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

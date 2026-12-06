// The natal wheel: a flat, colourful chart drawn in a 3D scene that the user
// can rotate (drag), zoom (scroll wheel or pinch) and pan (right-drag or two fingers).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { SIGNS, ELEMENT_COLORS, BODIES, STARS, DEEP_SKY, ANGLES } from "./points.js";
import { LOTS } from "./lots.js";
import { ASPECTS, findAspects } from "./aspects.js";
import { splitLon, houseOf } from "./engine.js";

export const GLYPH_FONT = "'Noto Sans Symbols', 'Noto Sans Symbols 2', 'Segoe UI Symbol', system-ui, sans-serif";
const TEXT_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

// Radii, in scene units. The wheel is 20 units across.
export const PALETTES = {
  night: {
    strong: "#ffffff", ticks: "#c9d3ff", tickDim: "#5b6aa8", tickBand: "#0e1433",
    house: ["#1f2a6e", "#18205a"], inner: ["#131a49", "#10163f"], innerOpacity: 0.55,
    houseNum: "#aab6ff", cusp: "#8d9be0", degText: "#d6ddff", lot: "#e0b0ff",
    star: "#ffe28a", deep: "#7fe7ff", shell: "#4a5cff", shellOpacity: 0.045, grid: "#8d9be0",
    axis: "#9fb3ff", dateText: "#cfd8ff", now: "#7fe7ff", starfield: "#aab4ff", starfieldOpacity: 0.7,
    halo: "rgba(10,14,40,0.82)", shadow: "rgba(0,0,0,0.85)", bandScale: 0.55, lineScale: 1, bg: "#0b1026",
  },
  day: {
    strong: "#1d2433", ticks: "#5a6478", tickDim: "#9aa3b5", tickBand: "#f1f3f7",
    house: ["#e6e9f0", "#dadfe8"], inner: ["#ffffff", "#f6f7fa"], innerOpacity: 1,
    houseNum: "#5a6478", cusp: "#9aa3b5", degText: "#3a4255", lot: "#8a3fc7",
    star: "#a86b00", deep: "#0a7f9e", shell: "#6f82ff", shellOpacity: 0.06, grid: "#8a94aa",
    axis: "#5a6478", dateText: "#3a4255", now: "#0a7f9e", starfield: "#c5cbe0", starfieldOpacity: 0,
    halo: "rgba(255,255,255,0.94)", shadow: "rgba(255,255,255,0)", bandScale: 0.92, lineScale: 0.8, bg: "#ffffff",
  },
  // Dark green.
  forest: {
    strong: "#ffffff", ticks: "#cdebd8", tickDim: "#4f8a6a", tickBand: "#0b1a13",
    house: ["#1d4a35", "#173d2c"], inner: ["#123224", "#0f2a1e"], innerOpacity: 0.6,
    houseNum: "#a7dcbc", cusp: "#7fbf9a", degText: "#dff3e6", lot: "#f0b8ff",
    star: "#ffe28a", deep: "#7fe7ff", shell: "#3fbf7f", shellOpacity: 0.05, grid: "#7fbf9a",
    axis: "#a7dcbc", dateText: "#cdebd8", now: "#b8e986", starfield: "#9fd9b5", starfieldOpacity: 0.6,
    halo: "rgba(10,30,20,0.85)", shadow: "rgba(0,0,0,0.85)", bandScale: 0.55, lineScale: 1, bg: "#0d1f17",
  },
  // Light green.
  meadow: {
    strong: "#1e3326", ticks: "#4f6b5a", tickDim: "#9dbba7", tickBand: "#eef6f0",
    house: ["#d9ecdd", "#cbe3d0"], inner: ["#ffffff", "#f3f9f4"], innerOpacity: 1,
    houseNum: "#4f6b5a", cusp: "#9dbba7", degText: "#2c4635", lot: "#8a3fc7",
    star: "#a86b00", deep: "#0a7f9e", shell: "#3fae6a", shellOpacity: 0.07, grid: "#86a592",
    axis: "#4f6b5a", dateText: "#2c4635", now: "#2e8b57", starfield: "#c5dccb", starfieldOpacity: 0,
    halo: "rgba(255,255,255,0.94)", shadow: "rgba(255,255,255,0)", bandScale: 0.9, lineScale: 0.8, bg: "#f4faf5",
  },
  // Deep blue and teal.
  ocean: {
    strong: "#ffffff", ticks: "#cfe8fb", tickDim: "#3f78a5", tickBand: "#03131f",
    house: ["#0e4166", "#0b3556"], inner: ["#082b45", "#06233a"], innerOpacity: 0.6,
    houseNum: "#9fd0f5", cusp: "#6aa9d8", degText: "#dbeeff", lot: "#ffb3e6",
    star: "#ffe28a", deep: "#6ff7e6", shell: "#2f8fff", shellOpacity: 0.05, grid: "#6aa9d8",
    axis: "#9fd0f5", dateText: "#cfe8fb", now: "#34e0d0", starfield: "#9cc9ef", starfieldOpacity: 0.65,
    halo: "rgba(4,25,43,0.85)", shadow: "rgba(0,0,0,0.85)", bandScale: 0.55, lineScale: 1, bg: "#04192b",
  },
  // Light blue.
  sky: {
    strong: "#13283d", ticks: "#4a6580", tickDim: "#9ab4cf", tickBand: "#edf4fb",
    house: ["#d6e6f6", "#c8dcf1"], inner: ["#ffffff", "#f2f7fd"], innerOpacity: 1,
    houseNum: "#4a6580", cusp: "#9ab4cf", degText: "#22384f", lot: "#8a3fc7",
    star: "#a86b00", deep: "#0a7f9e", shell: "#4f8ef0", shellOpacity: 0.07, grid: "#86a0bd",
    axis: "#4a6580", dateText: "#22384f", now: "#2563eb", starfield: "#c5d6ea", starfieldOpacity: 0,
    halo: "rgba(255,255,255,0.94)", shadow: "rgba(255,255,255,0)", bandScale: 0.9, lineScale: 0.8, bg: "#f3f8fd",
  },
  // Violet and plum.
  twilight: {
    strong: "#ffffff", ticks: "#e6dcff", tickDim: "#6e52a3", tickBand: "#140b24",
    house: ["#3a2266", "#2f1b54"], inner: ["#24143f", "#1e1035"], innerOpacity: 0.6,
    houseNum: "#d2bdf5", cusp: "#a68bd6", degText: "#efe6ff", lot: "#ffd27a",
    star: "#ffe28a", deep: "#7fe7ff", shell: "#b26bff", shellOpacity: 0.05, grid: "#a68bd6",
    axis: "#d2bdf5", dateText: "#e6dcff", now: "#f472b6", starfield: "#c9b5f0", starfieldOpacity: 0.65,
    halo: "rgba(26,15,46,0.85)", shadow: "rgba(0,0,0,0.85)", bandScale: 0.55, lineScale: 1, bg: "#1a0f2e",
  },
  // Warm sand and terracotta.
  desert: {
    strong: "#3a2a1c", ticks: "#6b5440", tickDim: "#b59a7a", tickBand: "#f6ecdd",
    house: ["#efdcc0", "#e6cfae"], inner: ["#fffaf3", "#f8efe2"], innerOpacity: 1,
    houseNum: "#6b5440", cusp: "#b59a7a", degText: "#4a3828", lot: "#8a3f7a",
    star: "#a35a00", deep: "#1f6f78", shell: "#d08a4a", shellOpacity: 0.07, grid: "#a88c6c",
    axis: "#6b5440", dateText: "#4a3828", now: "#c2562f", starfield: "#e0cfb5", starfieldOpacity: 0,
    halo: "rgba(255,250,242,0.94)", shadow: "rgba(255,255,255,0)", bandScale: 0.85, lineScale: 0.8, bg: "#fbf5ec",
  },
};

export const SHELL_R = 15;
const SPIRAL = { r: 12.3, z0: 0.6, h: 16 };
const R = {
  zodiacOut: 10,
  zodiacIn: 8.5,
  tickIn: 8.0,
  houseIn: 7.25,
  planet: 6.45,
  planetDeg: 5.7,
  lot: 5.05,
  aspect: 4.55,
  starDot: 10.15,
  starLabel: 11.0,
  angleOut: 11.2,
};
const DEG = Math.PI / 180;

export class ChartScene {
  constructor(container, tooltip) {
    this.container = container;
    this.tooltip = tooltip;
    this.options = {
      aspects: true,
      aspectKinds: new Set(ASPECTS.filter((a) => a.major).map((a) => a.key)),
      orb: 7,
      layers: { asteroids: true, lots: false, stars: false, deepsky: true },
      shell: true,
      transitAspects: true,
      transitOrb: 3,
      aspectPhase: "all", // "all", "applying" or "separating"
      starAspects: false,
      spiral: false,
      spiralAllAspects: false,
    };
    this.spiralData = null;
    this.theme = "night";
    this.pal = PALETTES.night;
    this.transits = null;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.append(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 120;
    this.controls.zoomToCursor = true;
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

    this.root = new THREE.Group();
    this.starfield = makeStarfield();
    this.scene.add(this.root, this.starfield);
    this.lineMaterials = [];
    this.hoverables = [];
    this.textures = new Map();

    this.resize = this.resize.bind(this);
    new ResizeObserver(this.resize).observe(container);
    this.resize();
    this.resetView();
    this.bindHover();
    this.spin = 0; // degrees the wheel is turned in its own plane; positive is counter-clockwise
    this.renderer.setAnimationLoop(() => {
      // Ease the wheel toward its target turn.
      const want = this.spin * DEG;
      this.root.rotation.z += (want - this.root.rotation.z) * 0.18;
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    });
  }

  resize() {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    for (const m of this.lineMaterials) m.resolution.set(w, h);
  }

  /** Fit the whole wheel on screen, tilted a little so the 3D is visible. */
  resetView(tilt = 22, keepSpin = false) {
    if (!keepSpin) this.resetSpin?.();
    const spiral = this.options?.spiral && this.spiralData;
    if (spiral && tilt === 22) tilt = 62; // show the spiral from the side
    const fitR = spiral ? 15.5 : this.options?.shell && this.transits ? SHELL_R + 1.6 : 11.6;
    const zc = spiral ? SPIRAL.z0 + SPIRAL.h / 2 - 2 : 0;
    const vFov = this.camera.fov * DEG;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
    const dist = fitR / Math.sin(Math.min(vFov, hFov) / 2);
    this.camera.position.set(0, -dist * Math.sin(tilt * DEG), zc + dist * Math.cos(tilt * DEG));
    this.camera.up.set(0, 1, 0);
    this.controls.target.set(0, 0, zc);
    this.controls.update();
  }

  /** Turn the wheel in its own plane. Positive degrees turn it counter-clockwise. */
  rotateBy(deg) {
    this.spin += deg;
  }

  /** Put the Ascendant back at 9 o'clock. */
  resetSpin() {
    // Take the shortest way back to zero.
    this.spin = 0;
    const r = this.root.rotation.z % (2 * Math.PI);
    this.root.rotation.z = r > Math.PI ? r - 2 * Math.PI : r < -Math.PI ? r + 2 * Math.PI : r;
  }

  setTheme(name) {
    this.theme = PALETTES[name] ? name : "night";
    this.pal = PALETTES[this.theme];
    this.starfield.material.color.set(this.pal.starfield);
    this.starfield.material.opacity = this.pal.starfieldOpacity;
    this.starfield.visible = this.pal.starfieldOpacity > 0;
    this.rebuild();
  }

  /** Aspect line colour, darkened a little on light themes so it shows on white. */
  lineColor(c) {
    return this.pal.lineScale === 1 ? c : "#" + new THREE.Color(c).multiplyScalar(this.pal.lineScale).getHexString();
  }

  /** Should an aspect be drawn under the applying/separating filter? */
  phaseOK(x) {
    const ph = this.options.aspectPhase;
    return ph === "all" || (ph === "applying") === x.applying;
  }

  /**
   * Render the current view at high resolution onto a canvas, with a title above and
   * notes below, ready to save as a picture.
   */
  snapshot({ title = "", subtitle = "", footer = [] } = {}) {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const scale = Math.min(3, Math.max(2, 2400 / w));
    const prev = this.renderer.getPixelRatio();
    this.renderer.setPixelRatio(scale);
    this.renderer.setSize(w, h, false);
    this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement;
    const head = 90 * scale;
    const foot = (24 + 22 * footer.length) * scale;
    const out = document.createElement("canvas");
    out.width = src.width;
    out.height = src.height + head + foot;
    const ctx = out.getContext("2d");
    ctx.fillStyle = this.pal.bg;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, head);
    ctx.fillStyle = this.pal.strong;
    ctx.font = `700 ${30 * scale}px ${TEXT_FONT}`;
    ctx.fillText(title, 24 * scale, 44 * scale);
    ctx.font = `${16 * scale}px ${TEXT_FONT}`;
    ctx.fillStyle = this.pal.degText;
    ctx.fillText(subtitle, 24 * scale, 74 * scale);
    footer.forEach((line, i) => {
      ctx.fillText(line, 24 * scale, src.height + head + (28 + 22 * i) * scale);
    });
    this.renderer.setPixelRatio(prev);
    this.resize();
    return out;
  }

  setChart(chart) {
    this.chart = chart;
    this.rebuild();
  }

  /** Positions of the sky at another moment (usually now), drawn on the shell. */
  setTransits(points, date) {
    const first = !this.transits;
    this.transits = { points, date };
    this.rebuild();
    if (first) this.resetView(22, true);
  }

  /** Future positions and exact-aspect moments for the time spiral. */
  setSpiral(span, crossings) {
    this.spiralData = { span, crossings };
    this.rebuild();
  }

  setOptions(patch) {
    Object.assign(this.options, patch);
    this.rebuild();
  }

  /** Screen angle (radians) of a zodiac longitude: Ascendant at 9 o'clock, signs counter-clockwise. */
  angle(lon) {
    return (180 + lon - this.chart.angles.asc) * DEG;
  }

  at(lon, r, z = 0) {
    const a = this.angle(lon);
    return new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), z);
  }

  rebuild() {
    if (!this.chart) return;
    disposeTree(this.root);
    this.root.clear();
    this.lineMaterials = [];
    this.hoverables = [];
    this.natalAnchor = {};
    this.transitAspectList = [];
    this.drawZodiac();
    this.drawHouses();
    this.drawPoints();
    if (this.options.aspects) this.drawAspects();
    this.starAnchor = {};
    if (this.options.layers.stars) this.drawStars(STARS, this.pal.star, "✶");
    if (this.options.layers.deepsky) this.drawStars(DEEP_SKY, this.pal.deep, "✺");
    this.starAspectList = [];
    if (this.options.starAspects) this.drawStarAspects();
    if (this.options.shell && this.transits) this.drawShell();
    if (this.options.spiral && this.spiralData) this.drawSpiral();
    this.resize();
    this.onRebuild?.();
  }

  // ---------- drawing ----------

  drawZodiac() {
    for (let i = 0; i < 12; i++) {
      const s = SIGNS[i];
      const col = new THREE.Color(ELEMENT_COLORS[s.element]);
      const band = ring(R.zodiacIn, R.zodiacOut, this.angle(i * 30), 30 * DEG, col.clone().multiplyScalar(this.pal.bandScale), 0.92);
      this.root.add(band);
      const g = this.label(s.glyph, { color: "#ffffff", size: 1.45, font: GLYPH_FONT, shadow: this.theme === "night" });
      g.position.copy(this.at(i * 30 + 15, (R.zodiacIn + R.zodiacOut) / 2, 0.05));
      this.hover(g, s.name, `${s.element[0].toUpperCase() + s.element.slice(1)} sign`);
      this.root.add(g);
    }
    // Tick band, with marks every degree, longer every 5° and longest every 10°.
    this.root.add(ring(R.tickIn, R.zodiacIn, 0, 2 * Math.PI, new THREE.Color(this.pal.tickBand), 0.95));
    const pts = [];
    for (let d = 0; d < 360; d++) {
      const len = d % 10 === 0 ? 0.42 : d % 5 === 0 ? 0.3 : 0.13;
      pts.push(this.at(d, R.zodiacIn, 0.01), this.at(d, R.zodiacIn - len, 0.01));
    }
    for (let i = 0; i < 12; i++) pts.push(this.at(i * 30, R.tickIn, 0.01), this.at(i * 30, R.zodiacOut, 0.01));
    this.root.add(thinLines(pts, this.pal.ticks, 0.85));
    this.root.add(circle(R.zodiacOut, this.pal.ticks, 0.9), circle(R.zodiacIn, this.pal.ticks, 0.9), circle(R.tickIn, this.pal.tickDim, 0.8));
  }

  drawHouses() {
    const { cusps, angles } = this.chart;
    for (let i = 0; i < 12; i++) {
      const start = cusps[i];
      const span = ((cusps[(i + 1) % 12] - start) % 360 + 360) % 360;
      const shade = this.pal.house[i % 2];
      this.root.add(ring(R.houseIn, R.tickIn, this.angle(start), span * DEG, new THREE.Color(shade), 0.9));
      this.root.add(ring(R.aspect, R.houseIn, this.angle(start), span * DEG, new THREE.Color(this.pal.inner[i % 2]), this.pal.innerOpacity));
      const n = this.label(String(i + 1), { color: this.pal.houseNum, size: 0.62, font: TEXT_FONT });
      n.position.copy(this.at(start + span / 2, (R.houseIn + R.tickIn) / 2, 0.05));
      this.hover(n, `House ${i + 1}`, `Cusp ${fmtLon(start)}`);
      this.root.add(n);
    }
    // Cusp lines.
    const pts = [];
    cusps.forEach((c) => pts.push(this.at(c, R.aspect, 0.015), this.at(c, R.tickIn, 0.015)));
    this.root.add(thinLines(pts, this.pal.cusp, 0.6));
    circle(R.houseIn, this.pal.tickDim, 0.8, this.root);
    circle(R.aspect, this.pal.cusp, 0.9, this.root);

    // The four angles, as bold axes that reach outside the wheel.
    const axes = [];
    for (const [lon, color] of [[angles.asc, this.pal.strong], [angles.mc, this.pal.strong]]) {
      axes.push({ a: this.at(lon, R.aspect, 0.02), b: this.at(lon, R.angleOut, 0.02), color });
      axes.push({ a: this.at(lon + 180, R.aspect, 0.02), b: this.at(lon + 180, R.angleOut - 0.4, 0.02), color });
    }
    this.root.add(this.fatLines(axes, 3));
    for (const [key, lon, text] of [["asc", angles.asc, "AC"], ["mc", angles.mc, "MC"], [null, angles.asc + 180, "DC"], [null, angles.mc + 180, "IC"]]) {
      const l = this.label(text, { color: this.pal.strong, size: 0.75, font: TEXT_FONT, bold: true, shadow: true });
      l.position.copy(this.at(lon, R.angleOut + 0.5, 0.05));
      if (key) this.natalAnchor[key] = { pos: l.position.clone(), name: key === "asc" ? "Ascendant" : "Midheaven", lon };
      const name = { AC: "Ascendant", MC: "Midheaven", DC: "Descendant", IC: "Imum Coeli" }[text];
      this.hover(l, name, fmtLon(lon));
      this.root.add(l);
    }
  }

  /** Points shown on the wheel, in the order they are drawn. */
  visiblePoints() {
    const L = this.options.layers;
    // Chiron always shows; the four main asteroids follow the Asteroids switch.
    const list = BODIES.filter((b) => !b.optional && (b.group !== "asteroid" || L.asteroids || b.key === "chiron"));
    return list.map((b) => ({ ...b, ...this.chart.points[b.key] }));
  }

  drawPoints() {
    const pts = this.visiblePoints();
    placeWithoutOverlap(pts, 10.5);
    const leaders = [];
    for (const p of pts) {
      const g = this.label(p.glyph, { color: p.color, size: 1.35, font: GLYPH_FONT, shadow: true, halo: true });
      g.position.copy(this.at(p.display, R.planet, 0.08));
      const { deg, min } = splitLon(p.lon);
      const d = this.label(`${deg}°${String(min).padStart(2, "0")}${p.retro ? " ℞" : ""}`, { color: this.pal.degText, size: 0.46, font: TEXT_FONT });
      d.position.copy(this.at(p.display, R.planetDeg, 0.08));
      this.natalAnchor[p.key] = { pos: g.position.clone(), name: p.name, lon: p.lon };
      const info = [`${fmtLon(p.lon)}${p.retro ? ", retrograde" : ""}`, `House ${p.house}`];
      this.hover(g, p.name, ...info);
      this.root.add(g, d);
      // A dot at the exact degree, and a leader line when the glyph had to move aside.
      leaders.push(this.at(p.lon, R.tickIn, 0.02), this.at(p.lon, R.tickIn - 0.28, 0.02));
      leaders.push(this.at(p.lon, R.tickIn - 0.28, 0.02), this.at(p.display, R.planet + 0.5, 0.02));
      const dot = disc(0.09, p.color);
      dot.position.copy(this.at(p.lon, R.aspect, 0.03));
      this.root.add(dot);
    }
    this.root.add(thinLines(leaders, this.pal.ticks, 0.55));

    if (this.options.layers.lots) {
      const lots = LOTS.map((l) => ({ ...l, ...this.chart.points[l.key] }));
      placeWithoutOverlap(lots, 6.5);
      const lead = [];
      for (const l of lots) {
        const t = this.label(l.glyph || abbreviation(l.name), { color: this.pal.lot, size: l.glyph ? 0.8 : 0.48, font: l.glyph ? GLYPH_FONT : TEXT_FONT, bold: !l.glyph });
        t.position.copy(this.at(l.display, R.lot, 0.08));
        this.hover(t, `Part of ${l.name}`, fmtLon(l.lon), `House ${l.house}`);
        this.root.add(t);
        lead.push(this.at(l.lon, R.aspect, 0.02), this.at(l.display, R.lot - 0.25, 0.02));
      }
      this.root.add(thinLines(lead, this.pal.lot, 0.45));
    }
  }

  /** Aspects between natal points, as coloured chords across the centre. */
  drawAspects() {
    const pts = this.visiblePoints();
    const angles = ANGLES.filter((a) => a.key !== "vertex").map((a) => ({ key: a.key, name: a.name, lon: this.chart.angles[a.key] }));
    const list = [...pts.map((p) => ({ key: p.key, lon: p.lon, speed: p.speed, name: p.name })), ...angles];
    // The Ascendant–Midheaven pair always makes some angle; skip it.
    const skip = (a, b) => (a.key === "asc" && b.key === "mc") || (a.key === "mc" && b.key === "asc");
    this.aspectList = findAspects(list, list, this.options.orb, this.options.aspectKinds, skip).filter((x) => this.phaseOK(x));
    const byKey = Object.fromEntries(list.map((p) => [p.key, p]));
    const segs = this.aspectList.map((x) => ({
      a: this.at(byKey[x.a].lon, R.aspect, 0.04),
      b: this.at(byKey[x.b].lon, R.aspect, 0.04),
      color: this.lineColor(x.aspect.color),
      // With both shown, separating aspects are drawn thinner and fainter.
      width: (x.aspect.major ? 1.4 + 2.2 * x.strength : 1.2) * (x.applying || this.options.aspectPhase !== "all" ? 1 : 0.6),
      opacity: (0.35 + 0.65 * x.strength) * (x.applying || this.options.aspectPhase !== "all" ? 1 : 0.5),
      dashed: !x.aspect.major,
      info: [byKey[x.a].name, x.aspect.name, byKey[x.b].name, x.orb],
    }));
    for (const s of segs) {
      const line = this.fatLines([s], s.width, s.opacity, s.dashed);
      this.root.add(line);
    }
  }

  drawStars(list, color, glyph) {
    const pts = list.map((s) => ({ ...s, ...this.chart.points[s.key] })).filter((s) => s.lon !== undefined);
    placeWithoutOverlap(pts, 4.2);
    const lead = [];
    for (const s of pts) {
      const dot = disc(0.11, color);
      dot.position.copy(this.at(s.lon, R.starDot, 0.03));
      this.root.add(dot);
      this.starAnchor[s.key] = { pos: dot.position.clone(), name: s.name, lon: s.lon, color };
      const t = this.label(s.glyph && s.glyph.length > 1 ? s.glyph : s.name, { color, size: 0.46, font: TEXT_FONT, bold: true });
      t.position.copy(this.at(s.display, R.starLabel + (s.glyph ? 0 : 0.35), 0.06));
      this.hover(t, s.name, `${fmtLon(s.lon)}, latitude ${s.lat.toFixed(1)}°`, `House ${s.house}`);
      this.root.add(t);
      lead.push(this.at(s.lon, R.starDot, 0.02), this.at(s.display, R.starLabel - 0.35, 0.02));
    }
    this.root.add(thinLines(lead, color, 0.4));
  }

  /** Natal points that make an aspect within 1° to a fixed star or galactic point. */
  drawStarAspects() {
    const natal = [
      ...this.visiblePoints().map((p) => ({ key: p.key, lon: p.lon, speed: p.speed })),
      { key: "asc", lon: this.chart.angles.asc },
      { key: "mc", lon: this.chart.angles.mc },
    ];
    const stars = Object.entries(this.starAnchor).map(([key, v]) => ({ key, lon: v.lon }));
    this.starAspectList = findAspects(natal, stars, 1, this.options.aspectKinds, null, { fixedOrb: true })
      .filter((x) => this.phaseOK(x));
    const dots = Object.fromEntries(this.visiblePoints().map((p) => [p.key, this.at(p.lon, R.aspect, 0.05)]));
    dots.asc = this.at(this.chart.angles.asc, R.aspect, 0.05);
    dots.mc = this.at(this.chart.angles.mc, R.aspect, 0.05);
    for (const x of this.starAspectList) {
      const a = x.aspect.angle === 0 ? this.natalAnchor[x.a]?.pos || dots[x.a] : dots[x.a];
      const b = this.starAnchor[x.b].pos;
      this.root.add(this.fatLines([{ a, b, color: this.lineColor(x.aspect.color) }], 2.4, 0.9, false));
    }
  }

  /** Point on the sky shell for an ecliptic longitude and latitude. */
  sky(lon, lat, r = SHELL_R) {
    const a = this.angle(lon);
    const b = lat * DEG;
    return new THREE.Vector3(r * Math.cos(b) * Math.cos(a), r * Math.cos(b) * Math.sin(a), r * Math.sin(b));
  }

  /**
   * The sky shell: a see-through sphere around the wheel. Its equator is the ecliptic,
   * so the wheel sits in the same plane, and the sky's bodies are placed on it at their
   * real ecliptic longitude and latitude.
   */
  drawShell() {
    const S = SHELL_R;
    const sphereGeo = new THREE.SphereGeometry(S, 72, 36);
    sphereGeo.rotateX(Math.PI / 2);
    const sphere = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({
      color: this.pal.shell, transparent: true, opacity: this.pal.shellOpacity, side: THREE.DoubleSide, depthWrite: false,
    }));
    this.root.add(sphere);

    // Ecliptic on the shell, coloured by sign element, with sign glyphs.
    for (let i = 0; i < 12; i++) {
      const col = ELEMENT_COLORS[SIGNS[i].element];
      const arc = [];
      for (let d = 0; d <= 30; d += 2) arc.push(this.sky(i * 30 + d, 0));
      this.root.add(this.fatLines(arc.slice(1).map((b, k) => ({ a: arc[k], b, color: col })), 2.5, 0.9));
      // Sign boundary meridians, pole to pole.
      const mer = [];
      for (let lat = -90; lat <= 90; lat += 5) mer.push(this.sky(i * 30, lat));
      this.root.add(polyline(mer, col, 0.28));
      const g = this.label(SIGNS[i].glyph, { color: col, size: 0.9, font: GLYPH_FONT, shadow: true });
      g.position.copy(this.sky(i * 30 + 15, -3.5));
      this.hover(g, SIGNS[i].name, "On the sky shell's ecliptic");
      this.root.add(g);
    }
    // Latitude rings.
    for (const lat of [-60, -30, -10, 10, 30, 60]) {
      const ring = [];
      for (let d = 0; d <= 360; d += 3) ring.push(this.sky(d, lat));
      this.root.add(polyline(ring, this.pal.grid, Math.abs(lat) === 10 ? 0.3 : 0.2));
    }
    for (const [lat, t] of [[90, "Ecliptic north"], [-90, "Ecliptic south"]]) {
      const l = this.label(t, { color: this.pal.grid, size: 0.45, font: TEXT_FONT });
      l.position.copy(this.sky(0, lat, S + 0.8));
      this.root.add(l);
    }

    // Bodies in the sky at the chosen moment.
    const L = this.options.layers;
    const pts = this.transits.points;
    const bodies = BODIES.filter((b) => !b.optional && (b.group !== "asteroid" || L.asteroids || b.key === "chiron"))
      .map((b) => ({ ...b, ...pts[b.key] }))
      .filter((b) => b.lon !== undefined);
    const rays = [];
    const drops = [];
    this.shellAnchor = {};
    for (const b of bodies) {
      const pos = this.sky(b.lon, b.lat);
      const g = this.label(b.glyph, { color: b.color, size: 1.15, font: GLYPH_FONT, shadow: true, halo: true, ring: true });
      g.position.copy(pos);
      const { deg, min } = splitLon(b.lon);
      const t = this.label(`${deg}°${String(min).padStart(2, "0")}${b.retro ? " ℞" : ""}`, { color: this.pal.degText, size: 0.38, font: TEXT_FONT });
      t.position.copy(this.sky(b.lon, b.lat - 2.6));
      this.hover(g, `${b.name} (sky)`, `${fmtLon(b.lon)}${b.retro ? ", retrograde" : ""}`,
        `Latitude ${b.lat >= 0 ? "+" : ""}${b.lat.toFixed(2)}°`, `In natal house ${houseOf(b.lon, this.chart.cusps)}`);
      this.root.add(g, t);
      this.shellAnchor[b.key] = { pos, name: b.name, lon: b.lon };
      // A drop line from the body to the ecliptic, and a faint ray from there to the wheel.
      const foot = this.sky(b.lon, 0);
      drops.push(pos, foot);
      rays.push({ a: foot, b: this.at(b.lon, R.zodiacOut, 0), color: b.color });
    }
    this.root.add(thinLines(drops, this.pal.ticks, 0.5));
    this.root.add(this.fatLines(rays, 1, 0.3, true));

    // Stars and galactic points at their real positions on the shell.
    const starSets = [];
    if (L.stars) starSets.push([STARS, this.pal.star, 0.13]);
    if (L.deepsky) starSets.push([DEEP_SKY, this.pal.deep, 0.2]);
    for (const [list, color, r] of starSets) {
      for (const st of list) {
        const p = pts[st.key];
        if (!p) continue;
        const dot = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color }));
        dot.position.copy(this.sky(p.lon, p.lat));
        const n = this.label(st.glyph && st.glyph.length > 1 ? st.name : st.name, { color, size: 0.36, font: TEXT_FONT });
        n.position.copy(this.sky(p.lon, p.lat + 1.6));
        this.hover(n, st.name, fmtLon(p.lon), `Latitude ${p.lat >= 0 ? "+" : ""}${p.lat.toFixed(1)}°`);
        this.root.add(dot, n);
      }
    }

    if (this.options.transitAspects && this.options.aspects) this.drawTransitAspects(bodies);
  }

  /** Lines from bodies on the shell to the natal points they aspect. */
  drawTransitAspects(bodies) {
    const natal = Object.entries(this.natalAnchor).map(([key, v]) => ({ key, lon: v.lon }));
    const sky = bodies.map((b) => ({ key: b.key, lon: b.lon, speed: b.speed }));
    this.transitAspectList = findAspects(sky, natal, this.options.transitOrb, this.options.aspectKinds).filter((x) => this.phaseOK(x));
    const both = this.options.aspectPhase === "all";
    for (const x of this.transitAspectList) {
      const a = this.shellAnchor[x.a].pos;
      const b = this.natalAnchor[x.b].pos;
      const k = x.applying || !both ? 1 : 0.55;
      this.root.add(this.fatLines([{ a, b, color: this.lineColor(x.aspect.color) }],
        (x.aspect.major ? 1.2 + 2.4 * x.strength : 1.1) * k, (0.4 + 0.6 * x.strength) * k, !x.aspect.major));
    }
  }

  /**
   * The time spiral. Each body's path climbs above the wheel as time passes: its angle is
   * its zodiac longitude and its height is the date. Fast bodies wind round in a spiral,
   * slow ones rise almost straight up, and retrograde loops show as switch-backs.
   */
  drawSpiral() {
    const { span, crossings } = this.spiralData;
    const { r, z0, h } = SPIRAL;
    const zAt = (t) => z0 + t * h;
    const keys = Object.keys(span.samples[0].pos);
    const L = this.options.layers;
    const bodies = BODIES.filter((b) => keys.includes(b.key) && (b.group !== "asteroid" || L.asteroids || b.key === "chiron"));

    // Paths.
    for (const b of bodies) {
      const pts = span.samples.map((s) => {
        const v = this.at(s.pos[b.key], r);
        v.z = zAt(s.t);
        return v;
      });
      const segs = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, color: b.color }));
      this.root.add(this.fatLines(segs, 2.2, 0.95));
      const g = this.label(b.glyph, { color: b.color, size: 0.8, font: GLYPH_FONT, shadow: true, halo: true });
      g.position.copy(pts[pts.length - 1]).add(new THREE.Vector3(0, 0, 0.6));
      const last = span.samples[span.samples.length - 1];
      this.hover(g, `${b.name} on ${last.date.toLocaleDateString()}`, fmtLon(last.pos[b.key]));
      this.root.add(g);
    }

    // Natal degrees as faint upright guide lines on the cylinder.
    const guides = [];
    for (const [key, a] of Object.entries(this.natalAnchor)) {
      const body = BODIES.find((x) => x.key === key);
      const color = body?.color || this.pal.strong;
      const lo = this.at(a.lon, r, z0);
      const hi = this.at(a.lon, r, zAt(1));
      guides.push({ a: lo, b: hi, color });
    }
    this.root.add(this.fatLines(guides, 1, 0.28, true));

    // Date rings and labels up the central axis.
    const axis = [new THREE.Vector3(0, 0, z0), new THREE.Vector3(0, 0, zAt(1))];
    this.root.add(this.fatLines([{ a: axis[0], b: axis[1], color: this.pal.axis }], 1.5, 0.7));
    const ticks = dateTicks(span.start, span.days);
    for (const tk of ticks) {
      const z = zAt(tk.t);
      const ring = [];
      for (let d = 0; d <= 360; d += 4) ring.push(new THREE.Vector3(r * Math.cos(d * DEG), r * Math.sin(d * DEG), z));
      this.root.add(polyline(ring, tk.t === 0 ? this.pal.now : this.pal.grid, tk.t === 0 ? 0.8 : 0.3));
      const l = this.label(tk.label, { color: tk.t === 0 ? this.pal.now : this.pal.dateText, size: 0.5, font: TEXT_FONT, bold: tk.t === 0 });
      l.position.set(0, 0, z);
      this.root.add(l);
    }

    // Exact aspects to natal points, as dots on the paths.
    const natalNames = Object.fromEntries(Object.entries(this.natalAnchor).map(([k, v]) => [k, v.name]));
    for (const c of crossings) {
      const body = BODIES.find((x) => x.key === c.body);
      if (!bodies.includes(body) || !natalNames[c.natal]) continue;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshBasicMaterial({ color: c.aspect.color }));
      const p = this.at(c.lon, r);
      p.z = zAt(c.t);
      dot.position.copy(p);
      this.hover(dot, `${body.name} ${c.aspect.name.toLowerCase()} natal ${natalNames[c.natal]}`,
        c.date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }));
      this.root.add(dot);
    }
    this.spiralCrossings = crossings.filter((c) => natalNames[c.natal] && bodies.some((b) => b.key === c.body));
  }

  // ---------- building blocks ----------

  fatLines(segs, width, opacity = 1, dashed = false) {
    const pos = [];
    const col = [];
    for (const s of segs) {
      pos.push(s.a.x, s.a.y, s.a.z, s.b.x, s.b.y, s.b.z);
      const c = new THREE.Color(s.color);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    }
    const geo = new LineSegmentsGeometry();
    geo.setPositions(pos);
    geo.setColors(col);
    const mat = new LineMaterial({
      vertexColors: true, linewidth: width, transparent: opacity < 1, opacity,
      dashed, dashSize: 0.25, gapSize: 0.15, worldUnits: false,
    });
    mat.resolution.set(this.container.clientWidth, this.container.clientHeight);
    this.lineMaterials.push(mat);
    const line = new LineSegments2(geo, mat);
    if (dashed) line.computeLineDistances();
    return line;
  }

  /** A text or glyph sprite that always faces the camera. `size` is its height in scene units. */
  label(text, { color = "#fff", size = 0.6, font = TEXT_FONT, bold = false, shadow = false, halo = false, ring = false } = {}) {
    const key = [text, color, font, bold, shadow, halo, ring, this.theme].join("|");
    let tex = this.textures.get(key);
    if (!tex) {
      tex = textTexture(text, { color, font, bold, shadow, halo, ring, pal: this.pal });
      this.textures.set(key, tex);
    }
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const s = new THREE.Sprite(mat);
    s.scale.set(size * tex.userData.aspect, size, 1);
    s.renderOrder = 10;
    return s;
  }

  hover(obj, title, ...lines) {
    obj.userData.tip = { title, lines };
    this.hoverables.push(obj);
  }

  bindHover() {
    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const el = this.renderer.domElement;
    el.addEventListener("pointermove", (e) => {
      if (e.buttons) return this.hideTip();
      const r = el.getBoundingClientRect();
      mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mouse, this.camera);
      const hit = ray.intersectObjects(this.hoverables, false)[0];
      if (!hit) return this.hideTip();
      const { title, lines } = hit.object.userData.tip;
      this.tooltip.replaceChildren();
      const b = document.createElement("b");
      b.textContent = title;
      this.tooltip.append(b);
      for (const l of lines) {
        const d = document.createElement("div");
        d.textContent = l;
        this.tooltip.append(d);
      }
      this.tooltip.style.left = `${e.clientX - r.left + 14}px`;
      this.tooltip.style.top = `${e.clientY - r.top + 14}px`;
      this.tooltip.hidden = false;
    });
    el.addEventListener("pointerleave", () => this.hideTip());
  }

  hideTip() {
    this.tooltip.hidden = true;
  }
}

// ---------- helpers ----------

/** Spread labels apart so none are closer than `minSep` degrees. Sets p.display. */
export function placeWithoutOverlap(points, minSep) {
  const list = [...points].sort((a, b) => a.lon - b.lon);
  list.forEach((p) => (p.display = p.lon));
  const n = list.length;
  if (n < 2 || n * minSep > 360) minSep = Math.min(minSep, 360 / Math.max(n, 1));
  for (let iter = 0; iter < 200; iter++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      const p = list[i];
      const q = list[(i + 1) % n];
      if (p === q) continue;
      const gap = (((q.display - p.display) % 360) + 360) % 360;
      if (gap < minSep - 1e-6) {
        const push = (minSep - gap) / 2 + 0.01;
        p.display -= push;
        q.display += push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  list.forEach((p) => (p.display = ((p.display % 360) + 360) % 360));
  return points;
}

function textTexture(text, { color, font, bold, shadow, halo, ring, pal }) {
  const px = 128;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  const f = `${bold ? "700 " : ""}${px}px ${font}`;
  ctx.font = f;
  const w = Math.ceil(ctx.measureText(text).width) + px * 0.4;
  c.width = Math.max(w, px);
  c.height = px * 1.4;
  ctx.font = f;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (halo) {
    ctx.fillStyle = pal.halo;
    ctx.beginPath();
    ctx.arc(c.width / 2, c.height / 2, px * 0.62, 0, Math.PI * 2);
    ctx.fill();
    if (ring) {
      // Sky bodies get a coloured outline so they read apart from natal glyphs.
      ctx.strokeStyle = color;
      ctx.lineWidth = px * 0.05;
      ctx.stroke();
    }
  }
  if (shadow) {
    ctx.shadowColor = pal.shadow;
    ctx.shadowBlur = px * 0.12;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, c.width / 2, c.height / 2 + px * 0.04);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData.aspect = c.width / c.height;
  return tex;
}

function ring(inner, outer, start, length, color, opacity = 1) {
  const geo = new THREE.RingGeometry(inner, outer, Math.max(8, Math.ceil(length / DEG / 2)), 1, start, length);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide, depthWrite: false });
  return new THREE.Mesh(geo, mat);
}

function disc(r, color) {
  return new THREE.Mesh(new THREE.CircleGeometry(r, 16), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
}

function circle(r, color, opacity, parent) {
  const pts = [];
  for (let i = 0; i <= 256; i++) {
    const a = (i / 256) * Math.PI * 2;
    pts.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 0.012));
  }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  if (parent) parent.add(line);
  return line;
}

/** About eight evenly spaced, nicely rounded date marks across a span. */
function dateTicks(start, days) {
  const end = new Date(start.getTime() + days * 86400000);
  const ticks = [{ t: 0, label: start.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) }];
  let step, fmt;
  if (days <= 45) [step, fmt] = ["week", { month: "short", day: "numeric" }];
  else if (days <= 120) [step, fmt] = ["month", { month: "short", day: "numeric" }];
  else if (days <= 400) [step, fmt] = ["month2", { month: "short", year: "numeric" }];
  else if (days <= 1200) [step, fmt] = ["quarter", { month: "short", year: "numeric" }];
  else [step, fmt] = ["year", { year: "numeric" }];
  const d = new Date(start);
  d.setHours(0, 0, 0, 0);
  if (step === "week") d.setDate(d.getDate() + 7);
  else if (step === "year") d.setFullYear(d.getFullYear() + 1, 0, 1);
  else d.setMonth(d.getMonth() + 1, 1);
  while (d < end) {
    const t = (d - start) / (days * 86400000);
    if (t > 0.04 && t < 0.96) ticks.push({ t, label: d.toLocaleDateString(undefined, fmt) });
    if (step === "week") d.setDate(d.getDate() + 7);
    else if (step === "month") d.setMonth(d.getMonth() + 1);
    else if (step === "month2") d.setMonth(d.getMonth() + 2);
    else if (step === "quarter") d.setMonth(d.getMonth() + 6);
    else d.setFullYear(d.getFullYear() + 1);
  }
  ticks.push({ t: 1, label: end.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) });
  return ticks;
}

function polyline(points, color, opacity = 1) {
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
}

function thinLines(points, color, opacity = 1) {
  return new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }),
  );
}

function makeStarfield() {
  const n = 1500;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const r = 150 + Math.random() * 80;
    const s = Math.sqrt(1 - u * u);
    pos.set([r * s * Math.cos(t), r * s * Math.sin(t), r * u], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: "#aab4ff", size: 0.6, transparent: true, opacity: 0.7 }));
}

function disposeTree(obj) {
  obj.traverse((o) => {
    o.geometry?.dispose();
    if (o.material && !o.material.map) o.material.dispose();
    else if (o.material) o.material.dispose(); // textures are cached and reused
  });
}

function abbreviation(name) {
  return name.split(/[\s(]/)[0];
}

function fmtLon(lon) {
  const { sign, deg, min } = splitLon(lon);
  return `${deg}°${String(min).padStart(2, "0")}′ ${SIGNS[sign].name}`;
}

// Sets for "The Telescope That Needed Glasses": space (Earth + Hubble), lab (control desk + giant mirror + test
// tool) and museum (the glasses on a pedestal). Everything is built from primitives + Canvas2D painted textures and
// shaded with the world two-tone shader (shade.ts) so toys, sets and ink match the house style.
import * as THREE from "three";
import { twoTone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { vinyl } from "../../toys/rig";

const TAU = Math.PI * 2;
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
const lam = (opts: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(opts));
const phong = (opts: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(opts), 0.6);
const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, shadow = true) => {
  const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
};
/** Set colours. V1 = the first (toy) look; THEME_C = the Comic Hybrid palette (paper / ink blue / comic red / pop yellow). */
export type SetPal = { ocean: string; land: string[]; cloud: string; atm: string; silver: string; gold: string; band: string; ink: string;
  panel: string; panelLine: string; floorA: string; floorB: string; wall: string; side: string; stripe: string; wood: string[]; monitor: string;
  rim: string; stand: string; tube: string; lensRim: string; lens: string; mWall: string; mSkirt: string; frame: string; ped: string; pedTop: string;
  rope: string; brass: string; glassFrame: string };
export const V1: SetPal = { ocean: "#2f86d6", land: ["#62b04c", "#d9b464"], cloud: "rgba(255,255,255,0.85)", atm: "#8fd0ff", silver: "#e3e7ee",
  gold: "#d9a948", band: "#9aa3b2", ink: "#1c2233", panel: "#24407e", panelLine: "#6f8fd0", floorA: "#f1e6cf", floorB: "#7fbcb4", wall: "#9fd1c9",
  side: "#f3d9a4", stripe: "#e3735e", wood: ["#b97a45", "#c4864e", "#ae7040", "#bf8049"], monitor: "#3a3f4e", rim: "#5d6b82", stand: "#e0a640",
  tube: "#c84e4e", lensRim: "#e0a640", lens: "#9fe0ff", mWall: "#f2e6cf", mSkirt: "#7b5ac9", frame: "#c99a3c", ped: "#ffffff", pedTop: "#2f3a5c",
  rope: "#c0353a", brass: "#d8b04a", glassFrame: "#1f1b2e" };
export const THEME_C: SetPal = { ocean: "#1D4E89", land: ["#F5C400", "#FFD60A"], cloud: "rgba(255,244,220,0.95)", atm: "#FFF4DC", silver: "#FFF4DC",
  gold: "#FFD60A", band: "#1D4E89", ink: "#121212", panel: "#1D4E89", panelLine: "#FFF4DC", floorA: "#FFF4DC", floorB: "#9fb7d6", wall: "#FFF4DC",
  side: "#f3e2bd", stripe: "#D62839", wood: ["#F5C400", "#FFD60A", "#ecbc00", "#f7cc1a"], monitor: "#121212", rim: "#1D4E89", stand: "#FFD60A",
  tube: "#D62839", lensRim: "#FFD60A", lens: "#bfe6ff", mWall: "#FFF4DC", mSkirt: "#1D4E89", frame: "#FFD60A", ped: "#FFF4DC", pedTop: "#1D4E89",
  rope: "#D62839", brass: "#FFD60A", glassFrame: "#121212" };

const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 48), BALL = new THREE.SphereGeometry(1, 32, 20);

// ---------------- painted textures ----------------
export function galaxyTexture(blur: number) {
  return canvas(512, 512, (g) => {
    g.fillStyle = "#0d1230"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * rnd(i, 3)})`; g.fillRect(rnd(i, 1) * 512, rnd(i, 2) * 512, 2, 2); }
    g.filter = `blur(${blur}px)`;
    g.translate(256, 256); g.rotate(-0.5);
    for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 260; k++) {
      const t = k / 260, a = arm * Math.PI + t * 3.4 * Math.PI / 2 * 2, r = 12 + t * 190;
      g.fillStyle = `rgba(${200 + 55 * t | 0},${170 + 60 * t | 0},255,${0.55 * (1 - t) + 0.1})`;
      g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r * 0.62, 10 - 6 * t, 8 - 5 * t, 0, 0, TAU); g.fill();
    }
    const core = g.createRadialGradient(0, 0, 0, 0, 0, 60); core.addColorStop(0, "#fff6d8"); core.addColorStop(1, "rgba(255,220,160,0)");
    g.fillStyle = core; g.beginPath(); g.arc(0, 0, 60, 0, TAU); g.fill();
  });
}

const earthTexture = (P: SetPal) => canvas(2048, 1024, (g) => {
  g.fillStyle = P.ocean; g.fillRect(0, 0, 2048, 1024);
  const blob = (x: number, y: number, r: number, col: string, seed: number) => {
    g.fillStyle = col; g.beginPath();
    for (let k = 0; k <= 40; k++) { const a = (k / 40) * TAU, rr = r * (0.7 + 0.45 * rnd(seed, k)); g.lineTo(x + Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr); }
    g.fill();
  };
  for (let i = 0; i < 9; i++) blob(150 + rnd(i, 1) * 1750, 250 + rnd(i, 2) * 520, 90 + rnd(i, 3) * 140, rnd(i, 4) > 0.35 ? P.land[0] : P.land[1], i);
  for (let i = 0; i < 26; i++) { g.fillStyle = P.cloud; g.beginPath(); g.ellipse(rnd(i, 5) * 2048, rnd(i, 6) * 1024, 60 + rnd(i, 7) * 140, 18 + rnd(i, 8) * 30, rnd(i, 9) - 0.5, 0, TAU); g.fill(); }
});

/** star sky; comic=true draws paper dots + 4-point sparkles on a flat colour (theme C) */
export const starTexture = (top = "#151f4a", mid = "#1f2f66", comic = false) => canvas(2048, 1024, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, top); gr.addColorStop(0.5, mid); gr.addColorStop(1, top);
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 900; i++) {
    const s = rnd(i, 3) > 0.96 ? 3 : rnd(i, 3) > 0.8 ? 2 : 1.2;
    g.fillStyle = comic ? "#FFF4DC" : `rgba(255,${235 + 20 * rnd(i, 4) | 0},${210 + 45 * rnd(i, 5) | 0},${0.5 + 0.5 * rnd(i, 6)})`;
    g.beginPath(); g.arc(rnd(i, 1) * 2048, rnd(i, 2) * 1024, comic ? s * 1.3 : s, 0, TAU); g.fill();
    if (comic && rnd(i, 7) > 0.97) { // comic sparkle
      const x = rnd(i, 1) * 2048, y = rnd(i, 2) * 1024, r = 10 + 8 * rnd(i, 8);
      g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.22, y); g.lineTo(x, y + r); g.lineTo(x - r * 0.22, y); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y + r * 0.22); g.lineTo(x + r, y); g.lineTo(x, y - r * 0.22); g.closePath(); g.fill();
    }
  }
});

const solarTexture = (P: SetPal) => canvas(512, 256, (g) => {
  g.fillStyle = P.panel; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = P.panelLine; g.lineWidth = 3;
  for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = "rgba(160,200,255,0.18)"; g.fillRect(0, 0, 512, 90);
});

const tileTexture = (a: string, b: string) => canvas(256, 256, (g) => {
  g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
  g.strokeStyle = "rgba(40,30,40,0.35)"; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128);
}, [6, 6]);

const woodTexture = (P: SetPal) => canvas(512, 512, (g) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = P.wood[i % 4]; g.fillRect(0, i * 64, 512, 64);
    g.strokeStyle = "rgba(60,30,20,0.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke();
    for (let k = 0; k < 6; k++) { g.strokeStyle = "rgba(90,50,25,0.25)"; g.lineWidth = 2; g.beginPath(); const y = i * 64 + 10 + rnd(i, k) * 44; g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y); g.stroke(); }
  }
}, [3, 3]);

const mirrorTexture = () => canvas(512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, "#f4fbff"); gr.addColorStop(0.45, "#a9c9e6"); gr.addColorStop(0.55, "#d8ecfa"); gr.addColorStop(1, "#7fa4cc");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 16; g.beginPath(); g.moveTo(120, 90); g.lineTo(200, 170); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.moveTo(230, 120); g.lineTo(260, 150); g.stroke();
});

// ---------------- space ----------------
export type Space = { root: THREE.Group; hubble: THREE.Group; door: THREE.Object3D; glasses: THREE.Group; earth: THREE.Mesh; sky: THREE.Mesh };
export function buildSpace(P: SetPal = V1): Space {
  const root = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.MeshBasicMaterial({ map: starTexture(), side: THREE.BackSide, fog: false }));
  sky.layers.set(NOINK); root.add(sky);
  const earth = add(new THREE.SphereGeometry(80, 96, 64), lam({ map: earthTexture(P) }), root, false);
  earth.position.set(0, -92, -30); earth.rotation.set(0.4, 0.8, 0.2);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(82.5, 96, 64), new THREE.MeshBasicMaterial({ color: P.atm, transparent: true, opacity: 0.25, side: THREE.BackSide }));
  atm.position.copy(earth.position); atm.layers.set(NOINK); root.add(atm);

  // Hubble (toy scale: 6.4 m long, axis along +x, aperture at +x)
  const hubble = new THREE.Group(); root.add(hubble);
  const silver = phong({ color: P.silver, shininess: 70, specular: new THREE.Color("#666") });
  const tube = add(CYL, silver, hubble); tube.rotation.z = Math.PI / 2; tube.scale.set(1.15, 4.2, 1.15); tube.position.x = 0.9;
  const aft = add(CYL, phong({ color: P.gold, shininess: 90, specular: new THREE.Color("#886622") }), hubble); aft.rotation.z = Math.PI / 2; aft.scale.set(1.3, 2.2, 1.3); aft.position.x = -2.2;
  for (const x of [-1.15, 2.9]) { const band = add(CYL, phong({ color: P.band, shininess: 50 }), hubble); band.rotation.z = Math.PI / 2; band.scale.set(1.2, 0.12, 1.2); band.position.x = x; }
  const aperture = add(CYL, lam({ color: P.ink }), hubble); aperture.rotation.z = Math.PI / 2; aperture.scale.set(1.05, 0.02, 1.05); aperture.position.x = 3.0;
  const doorPivot = new THREE.Group(); doorPivot.position.set(3.02, 1.15, 0); hubble.add(doorPivot);
  const door = add(CYL, silver, doorPivot); door.rotation.z = Math.PI / 2; door.scale.set(1.15, 0.08, 1.15); door.position.set(0, -1.15, 0);
  doorPivot.rotation.z = 1.9; // open
  const sol = lam({ map: solarTexture(P), side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const mast = add(CYL, silver, hubble); mast.scale.set(0.06, 1.2, 0.06); mast.rotation.x = Math.PI / 2; mast.position.set(-0.6, 0, s * 1.6);
    const panel = add(BOX, sol, hubble); panel.scale.set(4.2, 0.05, 1.5); panel.position.set(-0.6, 0, s * 2.6); panel.rotation.x = s * 0.25;
  }
  const dish = add(new THREE.SphereGeometry(0.5, 24, 12, 0, TAU, 0, Math.PI / 2.5), phong({ color: "#f0f2f6", side: THREE.DoubleSide, shininess: 60 }), hubble);
  dish.position.set(-0.4, -1.75, 0.3); dish.rotation.x = Math.PI;

  // the "glasses": two big rims + bridge + arms, fitted to the aperture (rims face +x)
  const glasses = new THREE.Group(); root.add(glasses);
  const frame = phong({ color: P.glassFrame, shininess: 110, specular: new THREE.Color("#999") });
  const rimG = new THREE.TorusGeometry(0.62, 0.11, 16, 48);
  for (const s of [-1, 1]) {
    const rim = add(rimG, frame, glasses); rim.rotation.y = Math.PI / 2; rim.position.set(0, 0, s * 0.72);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.6, 40), new THREE.MeshPhongMaterial({ color: "#bfe6ff", transparent: true, opacity: 0.35, shininess: 140, specular: new THREE.Color("#fff"), side: THREE.DoubleSide, depthWrite: false }));
    lens.rotation.y = Math.PI / 2; lens.position.set(0, 0, s * 0.72); lens.layers.set(NOINK); glasses.add(lens);
    const arm = add(BOX, frame, glasses); arm.scale.set(2.2, 0.08, 0.08); arm.position.set(-1.1, 0.25, s * 1.32);
  }
  const bridge = add(new THREE.TorusGeometry(0.18, 0.08, 12, 24, Math.PI), frame, glasses); bridge.rotation.y = Math.PI / 2; bridge.position.y = 0.12;
  return { root, hubble, door: doorPivot, glasses, earth, sky };
}

// ---------------- lab ----------------
export type Lab = { root: THREE.Group; screen: THREE.Mesh; mirror: THREE.Group; lens: THREE.Object3D; buffer: THREE.Object3D };
export function buildLab(P: SetPal = V1): Lab {
  const root = new THREE.Group();
  const floor = add(BOX, lam({ map: tileTexture(P.floorA, P.floorB) }), root, false); floor.scale.set(24, 0.2, 24); floor.position.y = -0.1;
  const wall = lam({ color: P.wall });
  const back = add(BOX, wall, root, false); back.scale.set(24, 7, 0.3); back.position.set(0, 3.5, -6);
  const side = add(BOX, lam({ color: P.side }), root, false); side.scale.set(0.3, 7, 24); side.position.set(-7, 3.5, 0);
  const stripe = add(BOX, lam({ color: P.stripe }), root, false); stripe.scale.set(24, 0.35, 0.32); stripe.position.set(0, 1.2, -5.95);
  // control desk + monitor (S2)
  const wood = lam({ map: woodTexture(P) });
  const desk = add(BOX, wood, root); desk.scale.set(2.6, 0.12, 1.0); desk.position.set(-3.2, 0.9, -3.6);
  for (const x of [-1.2, 1.2]) { const leg = add(BOX, wood, root); leg.scale.set(0.12, 0.9, 0.9); leg.position.set(-3.2 + x, 0.45, -3.6); }
  const mon = add(BOX, phong({ color: P.monitor, shininess: 40 }), root); mon.scale.set(1.5, 1.0, 0.16); mon.position.set(-3.2, 1.62, -3.85);
  const neck = add(BOX, phong({ color: P.monitor }), root); neck.scale.set(0.12, 0.3, 0.12); neck.position.set(-3.2, 1.05, -3.85);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.84), new THREE.MeshBasicMaterial({ map: galaxyTexture(16) }));
  screen.position.set(-3.2, 1.62, -3.765); root.add(screen);
  // giant mirror on a stand (S3), facing +z
  const mirror = new THREE.Group(); mirror.position.set(1.8, 2.15, -3.2); root.add(mirror);
  const rimM = add(CYL, phong({ color: P.rim, shininess: 60 }), mirror); rimM.rotation.x = Math.PI / 2; rimM.scale.set(1.75, 0.3, 1.75);
  const face = add(new THREE.CircleGeometry(1.6, 64), phong({ map: mirrorTexture(), shininess: 140, specular: new THREE.Color("#ffffff") }), mirror, false); face.position.z = 0.16;
  const hole = add(new THREE.CircleGeometry(0.3, 32), lam({ color: P.ink }), mirror, false); hole.position.z = 0.17;
  for (const s of [-1, 1]) { const leg = add(BOX, phong({ color: P.stand }), root); leg.scale.set(0.16, 2.3, 0.16); leg.position.set(1.8 + s * 0.9, 1.0, -3.3); leg.rotation.z = s * 0.25; }
  // test tool (null corrector) on a tripod, aimed at the mirror; its lens slides out of place
  const tool = new THREE.Group(); tool.position.set(-0.2, 1.75, -1.2); tool.rotation.y = 0.55; root.add(tool);
  const tubeT = add(CYL, phong({ color: P.tube, shininess: 60 }), tool); tubeT.rotation.x = Math.PI / 2; tubeT.scale.set(0.16, 1.0, 0.16);
  for (const a of [0, 2.1, 4.2]) { const l = add(BOX, phong({ color: P.ink }), root); l.scale.set(0.05, 1.8, 0.05); l.position.set(-0.2 + Math.cos(a) * 0.35, 0.85, -1.2 + Math.sin(a) * 0.35); l.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2); }
  const lens = new THREE.Group(); tool.add(lens);
  const lensG = add(CYL, phong({ color: P.lens, shininess: 140, specular: new THREE.Color("#fff") }), lens); lensG.rotation.x = Math.PI / 2; lensG.scale.set(0.24, 0.05, 0.24);
  const lensR = add(new THREE.TorusGeometry(0.24, 0.035, 10, 32), phong({ color: P.lensRim, shininess: 80 }), lens);
  lens.position.z = 0.55;
  const buffer = add(CYL, phong({ color: "#f2f2f2", shininess: 20 }), root); buffer.scale.set(0.22, 0.1, 0.22); buffer.rotation.x = Math.PI / 2;
  return { root, screen, mirror, lens, buffer };
}

// ---------------- museum ----------------
export type Museum = { root: THREE.Group; specs: THREE.Group; walls: THREE.Object3D[]; floor: THREE.Mesh };
export function buildMuseum(P: SetPal = V1): Museum {
  const root = new THREE.Group();
  const walls: THREE.Object3D[] = [];
  const floor = add(BOX, lam({ map: woodTexture(P) }), root, false); floor.scale.set(24, 0.2, 24); floor.position.y = -0.1;
  const back = add(BOX, lam({ color: P.mWall }), root, false); back.scale.set(24, 7, 0.3); back.position.set(0, 3.5, -5);
  const skirt = add(BOX, lam({ color: P.mSkirt }), root, false); skirt.scale.set(24, 0.5, 0.34); skirt.position.set(0, 0.25, -4.95); walls.push(back, skirt);
  // framed space pictures
  for (const [x, blur] of [[-3.4, 0], [3.4, 0]] as const) {
    const fr = add(BOX, phong({ color: P.frame, shininess: 70 }), root, false); fr.scale.set(1.8, 2.3, 0.1); fr.position.set(x, 3.0, -4.82); walls.push(fr);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), new THREE.MeshBasicMaterial({ map: galaxyTexture(blur) })); pic.position.set(x, 3.0, -4.76); root.add(pic); walls.push(pic);
  }
  // pedestal + glass case + the famous glasses (small: a museum piece)
  const ped = add(BOX, lam({ color: P.ped }), root); ped.scale.set(1.1, 1.15, 1.1); ped.position.set(0, 0.575, -2.4);
  const top = add(BOX, lam({ color: P.pedTop }), root); top.scale.set(1.16, 0.06, 1.16); top.position.set(0, 1.18, -2.4);
  const caseM = new THREE.Mesh(BOX, new THREE.MeshPhongMaterial({ color: "#dff2ff", transparent: true, opacity: 0.16, shininess: 140, specular: new THREE.Color("#fff"), depthWrite: false }));
  caseM.scale.set(1.0, 0.9, 1.0); caseM.position.set(0, 1.66, -2.4); caseM.layers.set(NOINK); root.add(caseM);
  const specs = new THREE.Group(); specs.position.set(0, 1.5, -2.4); specs.scale.setScalar(0.32); root.add(specs);
  const frame = phong({ color: P.glassFrame, shininess: 110, specular: new THREE.Color("#999") });
  for (const s of [-1, 1]) {
    const rim = add(new THREE.TorusGeometry(0.62, 0.11, 16, 48), frame, specs); rim.position.set(s * 0.72, 0, 0);
    const arm = add(BOX, frame, specs); arm.scale.set(0.08, 0.08, 1.6); arm.position.set(s * 1.32, 0.25, -0.8);
  }
  const br = add(new THREE.TorusGeometry(0.18, 0.08, 12, 24, Math.PI), frame, specs); br.position.y = 0.12;
  // velvet rope
  const brass = phong({ color: P.brass, shininess: 90 });
  for (const x of [-1.5, 1.5]) { const post = add(CYL, brass, root); post.scale.set(0.06, 1.0, 0.06); post.position.set(x, 0.5, -1.2); const knob = add(BALL, brass, root); knob.scale.setScalar(0.1); knob.position.set(x, 1.04, -1.2); }
  const rope = add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.5, 0.98, -1.2), new THREE.Vector3(0, 0.55, -1.2), new THREE.Vector3(1.5, 0.98, -1.2)), 32, 0.045, 10), lam({ color: P.rope }), root);
  rope.castShadow = true;
  return { root, specs, walls, floor };
}

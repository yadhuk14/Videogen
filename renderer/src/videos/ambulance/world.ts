// Kerala hospital corridor for the "ambulance signal priority" episode (Theme C).
// One long main road along z (traffic drives on the LEFT: our lane x<0 heads -z, opposite lane x>0 heads +z),
// three signalled junctions J1/J2/J3 at z = JZ[i], a hospital after J3 on the left, shops + coconut palms on the verges.
// Vehicles are chunky toys: KSRTC-style red/paper bus, yellow-black auto, palette cars, white ambulance with light bar.
import * as THREE from "three";
import { C } from "../../theme/c";
import { lam, phong, BOX, CYL, BALL, mesh, grp, rnd, flat, noInk, glass, canvasTex } from "../../theme/build";
import type { V3 } from "../../theme/kit";

export const JZ = [-20, -70, -120];          // junction centres along z
export const ROAD_W = 7, LANE = 1.75;         // our lane x=-1.75 (heading -z), opposite x=+1.75 (heading +z)
export const STOP = (i: number) => JZ[i] + ROAD_W / 2 + 1.0;  // our stop line z at junction i
export const HOSP_Z = -136;

const CONE = new THREE.ConeGeometry(1, 1, 16);
const WHEEL = new THREE.CylinderGeometry(1, 1, 1, 24);

function wheels(g: THREE.Object3D, xs: number[], zs: number[], r: number, w = 0.28) {
  for (const x of xs) for (const z of zs) { const wh = mesh(WHEEL, lam({ color: C.ink }), g); wh.rotation.z = Math.PI / 2; wh.scale.set(r, w, r); wh.position.set(x, r, z); const hub = mesh(WHEEL, lam({ color: "#c9c9c9" }), g); hub.rotation.z = Math.PI / 2; hub.scale.set(r * 0.45, w + 0.02, r * 0.45); hub.position.set(x, r, z); }
}

/** vehicles are built facing -z (front at -z) */
export function makeBus(parent: THREE.Object3D) {
  const g = grp(parent);
  const L = 8, Wd = 2.5;
  const low = mesh(BOX, lam({ color: C.red }), g); low.scale.set(Wd, 1.3, L); low.position.y = 1.15;
  const top = mesh(BOX, lam({ color: C.paper }), g); top.scale.set(Wd, 1.15, L); top.position.y = 2.35;
  const roof = mesh(BOX, lam({ color: C.red }), g); roof.scale.set(Wd * 0.96, 0.18, L * 0.98); roof.position.y = 3.0;
  const stripe = mesh(BOX, lam({ color: C.yellow }), g); stripe.scale.set(Wd + 0.02, 0.16, L + 0.02); stripe.position.y = 1.72;
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const w = mesh(BOX, phong({ color: "#2d5f9a", shininess: 90 }), g); w.scale.set(0.04, 0.7, 1.2); w.position.set(sx * (Wd / 2 + 0.01), 2.4, -3 + i * 1.5); }
  const ws = mesh(BOX, phong({ color: "#2d5f9a", shininess: 90 }), g); ws.scale.set(Wd * 0.86, 0.9, 0.05); ws.position.set(0, 2.35, -L / 2 - 0.01);
  const bk = mesh(BOX, phong({ color: "#2d5f9a", shininess: 90 }), g); bk.scale.set(Wd * 0.8, 0.7, 0.05); bk.position.set(0, 2.4, L / 2 + 0.01);
  const board = mesh(BOX, flat("#ffb000"), g); board.scale.set(1.6, 0.26, 0.05); board.position.set(0, 2.88, -L / 2 - 0.03);
  for (const sx of [-0.85, 0.85]) { const hl = mesh(BALL, flat("#fff6c8"), g); hl.scale.set(0.16, 0.16, 0.05); hl.position.set(sx, 0.85, -L / 2 - 0.02); }
  for (const sx of [-0.9, 0.9]) { const tl = mesh(BOX, flat("#ff3030"), g); tl.scale.set(0.22, 0.3, 0.04); tl.position.set(sx, 0.95, L / 2 + 0.02); }
  wheels(g, [-1.15, 1.15], [-2.6, 2.6], 0.5, 0.32);
  return g;
}
export function makeCar(parent: THREE.Object3D, color: string) {
  const g = grp(parent);
  const b = mesh(BOX, lam({ color }), g); b.scale.set(1.8, 0.7, 4.0); b.position.y = 0.75;
  const c = mesh(BOX, lam({ color }), g); c.scale.set(1.6, 0.6, 2.1); c.position.set(0, 1.38, 0.2);
  const gl = mesh(BOX, phong({ color: "#2d5f9a", shininess: 90 }), g); gl.scale.set(1.62, 0.44, 2.0); gl.position.set(0, 1.38, 0.2);
  for (const sx of [-0.6, 0.6]) { const hl = mesh(BALL, flat("#fff6c8"), g); hl.scale.set(0.14, 0.11, 0.04); hl.position.set(sx, 0.85, -2.01); const tl = mesh(BOX, flat("#ff3030"), g); tl.scale.set(0.3, 0.14, 0.04); tl.position.set(sx, 0.9, 2.01); }
  wheels(g, [-0.85, 0.85], [-1.3, 1.3], 0.36);
  return g;
}
export function makeAuto(parent: THREE.Object3D) {
  const g = grp(parent);
  const b = mesh(BOX, lam({ color: C.yellow }), g); b.scale.set(1.3, 0.9, 2.4); b.position.y = 0.85;
  const canopy = mesh(BOX, lam({ color: C.ink }), g); canopy.scale.set(1.36, 0.12, 2.0); canopy.position.set(0, 1.95, 0.15);
  for (const [x, z] of [[-0.6, -0.75], [0.6, -0.75], [-0.6, 1.05], [0.6, 1.05]]) { const p = mesh(BOX, lam({ color: C.ink }), g); p.scale.set(0.06, 0.75, 0.06); p.position.set(x, 1.55, z); }
  const ws = mesh(BOX, phong({ color: "#2d5f9a", shininess: 90 }), g); ws.scale.set(1.1, 0.55, 0.04); ws.position.set(0, 1.6, -0.75);
  const nose = mesh(BALL, lam({ color: C.yellow }), g); nose.scale.set(0.62, 0.5, 0.5); nose.position.set(0, 0.8, -1.15);
  const hl = mesh(BALL, flat("#fff6c8"), g); hl.scale.set(0.13, 0.13, 0.04); hl.position.set(0, 1.0, -1.62);
  wheels(g, [0], [-1.0], 0.3); wheels(g, [-0.62, 0.62], [0.85], 0.3);
  return g;
}
export type Amb = { root: THREE.Group; bar: THREE.Mesh[]; device: THREE.Group };
export function makeAmbulance(parent: THREE.Object3D): Amb {
  const root = grp(parent);
  const b = mesh(BOX, lam({ color: "#f7f7f2" }), root); b.scale.set(2.0, 1.9, 5.0); b.position.set(0, 1.45, 0.3);
  const cab = mesh(BOX, lam({ color: "#f7f7f2" }), root); cab.scale.set(1.9, 1.0, 1.2); cab.position.set(0, 0.95, -2.6);
  const ws = mesh(BOX, phong({ color: "#2d5f9a", shininess: 90 }), root); ws.scale.set(1.7, 0.6, 0.05); ws.position.set(0, 1.75, -2.2); ws.rotation.x = -0.35;
  const stripe = mesh(BOX, lam({ color: C.red }), root); stripe.scale.set(2.02, 0.26, 6.2); stripe.position.set(0, 1.0, -0.3);
  for (const sx of [-1, 1]) {
    const v = mesh(BOX, flat(C.red), root); v.scale.set(0.03, 0.9, 0.28); v.position.set(sx * 1.01, 1.75, 0.9);
    const h = mesh(BOX, flat(C.red), root); h.scale.set(0.03, 0.28, 0.9); h.position.set(sx * 1.01, 1.75, 0.9);
  }
  const tv = mesh(BOX, flat(C.red), root); tv.scale.set(0.28, 0.03, 0.9); tv.position.set(0, 2.41, 1.2);
  const th = mesh(BOX, flat(C.red), root); th.scale.set(0.9, 0.03, 0.28); th.position.set(0, 2.41, 1.2);
  const bar: THREE.Mesh[] = [];
  for (const [x, col] of [[-0.45, "#ff2a3a"], [0.45, "#2a7bff"]] as const) { const l = mesh(BOX, flat(col), root); l.scale.set(0.6, 0.22, 0.34); l.position.set(x, 2.52, -1.2); l.userData.col = col; bar.push(l); }
  for (const sx of [-0.7, 0.7]) { const hl = mesh(BALL, flat("#fff6c8"), root); hl.scale.set(0.15, 0.13, 0.04); hl.position.set(sx, 0.75, -3.21); }
  // priority transmitter (the trial's on-board unit): small box + antenna on the roof, hidden unless needed
  const device = grp(root, [0.55, 2.4, 1.9]);
  { const bx = mesh(BOX, lam({ color: C.blue }), device); bx.scale.set(0.42, 0.22, 0.42); bx.position.y = 0.11; const an = mesh(CYL, lam({ color: C.ink }), device); an.scale.set(0.025, 0.7, 0.025); an.position.y = 0.55; const tip = mesh(BALL, flat(C.yellow), device); tip.scale.setScalar(0.07); tip.position.y = 0.92; }
  wheels(root, [-0.92, 0.92], [-2.2, 1.9], 0.42);
  return { root, bar, device };
}
export function flashBar(a: Amb, f: number, on = true) {
  a.bar.forEach((l, i) => { const lit = on && Math.floor(f / 4 + i) % 2 === 0; (l.material as THREE.MeshBasicMaterial).color.set(lit ? l.userData.col : "#3a3a3a"); if (lit) (l.material as THREE.MeshBasicMaterial).color.multiplyScalar(2.2); });
}

/** signal head on a pole. state: "r" | "a" | "g". Faces +z (toward vehicles stopped at z > pole). */
export type Signal = { root: THREE.Group; lamps: THREE.Mesh[]; box: THREE.Mesh; set: (s: "r" | "a" | "g") => void; boxOn: (on: boolean) => void };
export function makeSignal(parent: THREE.Object3D, at: V3, yaw = 0, arm = 2.2): Signal {
  const root = grp(parent, at); root.rotation.y = yaw;
  const pole = mesh(CYL, lam({ color: "#2b2b2b" }), root); pole.scale.set(0.12, 5, 0.12); pole.position.y = 2.5;
  const bands = mesh(CYL, lam({ color: C.yellow }), root); bands.scale.set(0.13, 0.3, 0.13); bands.position.y = 1.0;
  const a = mesh(BOX, lam({ color: "#2b2b2b" }), root); a.scale.set(arm, 0.12, 0.12); a.position.set(arm / 2, 4.8, 0);
  const head = mesh(BOX, lam({ color: C.ink }), root); head.scale.set(0.62, 1.75, 0.45); head.position.set(arm, 4.0, 0);
  const lamps = ["#ff2a2a", "#ffb000", "#22e06a"].map((c, i) => { const l = mesh(BALL, flat(c), root); l.scale.set(0.2, 0.2, 0.08); l.position.set(arm, 4.55 - i * 0.55, 0.23); l.userData.col = c; return l; });
  const box = mesh(BOX, lam({ color: "#9aa3ad" }), root); box.scale.set(0.5, 0.7, 0.35); box.position.set(0, 1.9, 0.2);
  const led = mesh(BALL, flat("#555555"), root); led.scale.setScalar(0.07); led.position.set(0, 2.15, 0.4);
  const set = (s: "r" | "a" | "g") => lamps.forEach((l, i) => { const on = "rag"[i] === s; const m = l.material as THREE.MeshBasicMaterial; m.color.set(on ? l.userData.col : "#2a2a2a"); if (on) m.color.multiplyScalar(2.4); });
  const boxOn = (on: boolean) => { const m = led.material as THREE.MeshBasicMaterial; m.color.set(on ? C.yellow : "#555555"); if (on) m.color.multiplyScalar(2.0); };
  set("r"); boxOn(false);
  return { root, lamps, box, set, boxOn };
}

function palm(parent: THREE.Object3D, at: V3, s = 1, seed = 0) {
  const g = grp(parent, at); g.scale.setScalar(s); g.rotation.y = rnd(seed, 3) * 6;
  const lean = 0.12 + 0.12 * rnd(seed, 1);
  for (let i = 0; i < 6; i++) { const t = mesh(CYL, lam({ color: "#8a6a45" }), g); t.scale.set(0.22 - i * 0.015, 1.25, 0.22 - i * 0.015); t.position.set(i * 1.2 * lean, 0.6 + i * 1.2, 0); t.rotation.z = -lean; }
  const top: V3 = [6 * 1.2 * lean, 7.4, 0];
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const fr = mesh(CONE, lam({ color: k % 2 ? "#3f8f3a" : "#4fa646" }), g); fr.scale.set(0.45, 3.2, 0.18); fr.position.set(top[0] + Math.cos(a) * 1.3, top[1] - 0.2, top[2] + Math.sin(a) * 1.3); fr.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); }
  for (let k = 0; k < 3; k++) { const n = mesh(BALL, lam({ color: "#6b8a2a" }), g); n.scale.setScalar(0.28); n.position.set(top[0] + (k - 1) * 0.3, top[1] - 0.5, 0.25); }
}
const SHOP = [C.red, C.blue, "#2f9e6a", "#ff8c1a", C.yellow, "#7b4fa0"];
function shop(parent: THREE.Object3D, at: V3, w: number, seed: number, face: 1 | -1) {
  const g = grp(parent, at);
  const h = 3.6 + 2.4 * rnd(seed, 2), col = ["#efe2c8", "#e8d3b0", "#f4f1ea", "#dfe9e4"][seed % 4];
  const b = mesh(BOX, lam({ color: col }), g); b.scale.set(5, h, w); b.position.y = h / 2;
  const aw = mesh(BOX, lam({ color: SHOP[seed % SHOP.length] }), g); aw.scale.set(1.2, 0.12, w * 0.9); aw.position.set(face * 3.0, 2.6, 0); aw.rotation.z = face * -0.35;
  const door = mesh(BOX, lam({ color: "#5a3a22" }), g); door.scale.set(0.05, 2.0, w * 0.45); door.position.set(face * 2.52, 1.0, 0);
  const sign = mesh(BOX, lam({ color: SHOP[(seed + 2) % SHOP.length] }), g); sign.scale.set(0.05, 0.7, w * 0.8); sign.position.set(face * 2.53, 3.3, 0);
  return g;
}
function hospital(parent: THREE.Object3D, at: V3) {
  const g = grp(parent, at);
  const b = mesh(BOX, lam({ color: "#f4f1ea" }), g); b.scale.set(10, 9, 14); b.position.y = 4.5;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const w = mesh(BOX, phong({ color: "#2d5f9a", shininess: 90 }), g); w.scale.set(0.05, 1.1, 1.6); w.position.set(5.01, 2 + r * 2.4, -5.2 + c * 2.6); }
  const cr1 = mesh(BOX, flat(C.red), g); cr1.scale.set(0.1, 3.0, 0.9); cr1.position.set(5.08, 7.2, 0);
  const cr2 = mesh(BOX, flat(C.red), g); cr2.scale.set(0.1, 0.9, 3.0); cr2.position.set(5.08, 7.2, 0);
  const can = mesh(BOX, lam({ color: C.red }), g); can.scale.set(2.4, 0.2, 5); can.position.set(6.2, 3.0, 0);
  return g;
}

/** road texture: asphalt with lane dashes (paper) along v */
function asphaltTex() {
  return canvasTex(256, 1024, (g) => {
    g.fillStyle = "#4b5160"; g.fillRect(0, 0, 256, 1024);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + 0.03 * Math.random()})`; g.fillRect(Math.random() * 256, Math.random() * 1024, 2, 2); }
  }, [1, 20]);
}

export type World = {
  root: THREE.Group; signals: Signal[][]; xsig: Signal[][]; zebra: THREE.Group[]; barrier: THREE.Group; hosp: THREE.Group;
};
/** builds the corridor; signals[i] = [ours (faces +z, for -z traffic), opposite]; xsig[i] = cross-road heads */
export function buildCorridor(parent: THREE.Object3D): World {
  const root = grp(parent);
  const ground = mesh(BOX, lam({ color: "#7fb04f" }), root); ground.scale.set(400, 0.2, 400); ground.position.set(0, -0.12, -80);
  const asph = lam({ color: "#ffffff", map: asphaltTex() });
  const road = mesh(BOX, asph, root); road.scale.set(ROAD_W, 0.06, 360); road.position.set(0, 0, -80);
  for (const sx of [-1, 1]) { const curb = mesh(BOX, lam({ color: "#d9d2c2" }), root); curb.scale.set(2.2, 0.22, 360); curb.position.set(sx * (ROAD_W / 2 + 1.1), 0.05, -80); }
  const dashM = flat("#f2ead6");
  for (let z = 60; z > -220; z -= 4) {
    if (JZ.some((j) => Math.abs(z - j) < ROAD_W / 2 + 2.5)) continue;
    const d = mesh(BOX, dashM, root); d.scale.set(0.16, 0.02, 2.0); d.position.set(0, 0.04, z); d.castShadow = false;
  }
  const zebra: THREE.Group[] = [];
  JZ.forEach((jz, i) => {
    const x = mesh(BOX, asph, root); x.scale.set(360, 0.06, ROAD_W); x.position.set(0, 0.005, jz);
    for (const sz of [-1, 1]) { const curb = mesh(BOX, lam({ color: "#d9d2c2" }), root); curb.scale.set(360, 0.22, 2.2); curb.position.set(0, 0.06, jz + sz * (ROAD_W / 2 + 1.1)); }
    // carve corners: road through the curbs at the crossing
    const box = mesh(BOX, asph, root); box.scale.set(ROAD_W + 4.4, 0.07, ROAD_W + 4.4); box.position.set(0, 0.01, jz);
    for (let k = 0; k < 400; k += 4) { if (Math.abs(k - 200) < ROAD_W / 2 + 3) continue; const d = mesh(BOX, dashM, root); d.scale.set(2.0, 0.02, 0.16); d.position.set(k - 200, 0.045, jz); d.castShadow = false; }
    // stop lines + zebra on our approach and the far side
    const sl = mesh(BOX, dashM, root); sl.scale.set(ROAD_W / 2, 0.02, 0.35); sl.position.set(-LANE, 0.05, STOP(i) - 0.4);
    const zg = grp(root, [0, 0.05, jz + ROAD_W / 2 + 2.6]);
    for (let s = 0; s < 7; s++) { const st = mesh(BOX, dashM, zg); st.scale.set(0.55, 0.02, 1.6); st.position.set(-3 + s, 0, 0); st.castShadow = false; }
    zebra.push(zg);
  });
  // signals: ours on the left corner before each junction (arm reaching over our lane), opposite on the right far corner,
  // cross-road heads on the near-right and far-left corners
  const signals: Signal[][] = JZ.map((jz, i) => [makeSignal(root, [-ROAD_W / 2 - 0.8, 0, STOP(i) + 0.3], 0, 2.6), makeSignal(root, [ROAD_W / 2 + 0.8, 0, jz - ROAD_W / 2 - 1.3], Math.PI, 2.6)]);
  const xsig: Signal[][] = JZ.map((jz) => [makeSignal(root, [ROAD_W / 2 + 0.8, 0, jz + ROAD_W / 2 + 1.3], -Math.PI / 2, 2.2), makeSignal(root, [-ROAD_W / 2 - 0.8, 0, jz - ROAD_W / 2 - 1.3], Math.PI / 2, 2.2)]);
  // verges: shops and palms, skipping junctions + hospital
  let seed = 1;
  for (const sx of [-1, 1]) for (let z = 50; z > -200; z -= 7.5) {
    if (JZ.some((j) => Math.abs(z - j) < 9)) continue;
    if (sx < 0 && z < HOSP_Z + 12 && z > HOSP_Z - 12) continue;
    seed++;
    if (rnd(seed, 9) < 0.62) shop(root, [sx * (ROAD_W / 2 + 5.2), 0, z], 6.2, seed, sx > 0 ? -1 : 1);
    if (rnd(seed, 4) < 0.55) palm(root, [sx * (ROAD_W / 2 + 2.3), 0, z - 3.5], 0.85 + 0.3 * rnd(seed, 5), seed);
  }
  for (let k = 0; k < 40; k++) palm(root, [(rnd(k, 1) < 0.5 ? -1 : 1) * (16 + 30 * rnd(k, 2)), 0, 40 - 240 * rnd(k, 3)], 1.0 + 0.4 * rnd(k, 6), k + 50);
  const hosp = hospital(root, [-(ROAD_W / 2 + 8.5), 0, HOSP_Z]);
  // road-closed barrier (red/paper stripes), shown when needed
  const barrier = grp(root, [0, 0, 0]);
  for (let s = 0; s < 4; s++) { const p = mesh(BOX, lam({ color: s % 2 ? C.paper : C.red }), barrier); p.scale.set(0.9, 0.5, 0.25); p.position.set(-1.35 + s * 0.9, 1.0, 0); }
  for (const x of [-1.6, 1.6]) { const l = mesh(BOX, lam({ color: C.ink }), barrier); l.scale.set(0.12, 1.2, 0.12); l.position.set(x, 0.6, 0); }
  barrier.visible = false;
  return { root, signals, xsig, zebra, barrier, hosp };
}

/** expanding radio rings (device talking to the junction); place under a group, call ringsAt each frame */
export function makeRings(parent: THREE.Object3D, n = 3, color: string = C.yellow) {
  const g = grp(parent);
  const rs = Array.from({ length: n }, () => { const r = noInk(new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), flat(color))); g.add(r); return r; });
  return { g, rs };
}
export function ringsAt(R: { g: THREE.Group; rs: THREE.Mesh[] }, f: number, on: boolean, maxR = 6) {
  R.g.visible = on;
  R.rs.forEach((r, i) => { const u = ((f / 30) * 0.8 + i / R.rs.length) % 1; r.scale.setScalar(0.3 + maxR * u); (r.material as THREE.MeshBasicMaterial).opacity = 1 - u; (r.material as THREE.MeshBasicMaterial).transparent = true; r.rotation.x = Math.PI / 2; });
}

/** dashed link arc between two points (signals sharing data), pulses travel along it */
export function makeLink(parent: THREE.Object3D, a: V3, b: V3, h = 6, color: string = C.yellow, dotR = 0.45) {
  const g = grp(parent);
  const n = 22, dots: THREE.Mesh[] = [];
  for (let i = 0; i < n; i++) { const d = noInk(new THREE.Mesh(BALL, flat(color))); d.scale.setScalar(0.22); g.add(d); dots.push(d); }
  const at = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + h * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];
  const update = (f: number, on: boolean, grow = 1) => { g.visible = on; dots.forEach((d, i) => { const u = i / (n - 1); d.visible = u <= grow; d.position.set(...at(u)); const pulse = ((f / 30) * 1.2 - u) % 1; d.scale.setScalar(dotR + (pulse > 0 && pulse < 0.12 ? dotR : 0)); }); };
  return { g, update };
}

export { glass };
